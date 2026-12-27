'use client';

import { useEffect, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useCartStore } from '@/store/cart';
import type { CartItem } from '@/types';

export default function CartSyncProvider() {
  const items = useCartStore((s) => s.items);
  const setItems = useCartStore((s) => s.setItems);
  const userIdRef = useRef<string | null>(null);
  const emailRef = useRef<string | null>(null);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const restoredForRef = useRef<string | null>(null);
  const restoringRef = useRef<{ userId: string; promise: Promise<boolean> } | null>(null);
  const completedCheckoutRef = useRef(false);

  function enterCartScope(nextOwner: string | 'guest', preserveGuestCart: boolean) {
    const state = useCartStore.getState();
    const mayPreserve = preserveGuestCart && state.cartOwner === 'guest';
    state.setCartOwner(nextOwner, mayPreserve);
  }

  /**
   * Merges the saved bag into this device's bag. Resolves to true once the saved bag is known,
   * and only then may this device overwrite or delete it. Concurrent calls share one request.
   */
  function restoreCartFromSupabase(userId: string): Promise<boolean> {
    if (restoredForRef.current === userId) return Promise.resolve(true);
    if (restoringRef.current?.userId === userId) return restoringRef.current.promise;

    const promise = (async () => {
      const { data, error } = await createClient()
        .from('cart_snapshots')
        .select('items')
        .eq('user_id', userId)
        .maybeSingle(); // most users have no saved cart yet

      // Signed out or switched account while loading: this bag belongs to someone else now.
      if (error || userIdRef.current !== userId) return false;
      restoredForRef.current = userId;

      const savedItems = data?.items as CartItem[] | undefined;
      if (completedCheckoutRef.current || !Array.isArray(savedItems) || savedItems.length === 0) return true;

      // Local items take priority for quantity; add any saved items not already in the bag.
      const currentItems = useCartStore.getState().items;
      const missing = savedItems.filter((saved) => !currentItems.some((item) => item.variantId === saved.variantId));
      if (missing.length > 0) setItems([...currentItems, ...missing]);
      return true;
    })().catch(() => false).finally(() => {
      if (restoringRef.current?.promise === promise) restoringRef.current = null;
    });
    restoringRef.current = { userId, promise };
    return promise;
  }

  useEffect(() => {
    const supabase = createClient();

    // Get initial session and restore cart if logged in
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        enterCartScope(user.id, true);
        userIdRef.current = user.id;
        emailRef.current = user.email ?? null;
        void restoreCartFromSupabase(user.id);
      } else {
        enterCartScope('guest', false);
      }
    });

    // Listen for auth changes (login → restore cart)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      const prevUserId = userIdRef.current;
      userIdRef.current = session?.user?.id ?? null;
      emailRef.current = session?.user?.email ?? null;

      // Restore cart when a user logs in (not already restored for this user)
      if (event === 'SIGNED_IN' && session?.user && session.user.id !== prevUserId) {
        enterCartScope(session.user.id, prevUserId === null);
        restoredForRef.current = null;
        void restoreCartFromSupabase(session.user.id);
      }

      // On sign out, forget the bag on this device so the next person using it cannot see it.
      // The signed-in user's copy stays in cart_snapshots and is restored at their next sign-in
      // (the sync effect skips writes while nobody is signed in).
      if (event === 'SIGNED_OUT') {
        restoredForRef.current = null;
        restoringRef.current = null;
        completedCheckoutRef.current = false;
        useCartStore.getState().setCartOwner('guest');
      }
    });

    return () => subscription.unsubscribe();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // After returning from Shopify checkout, clear only when Shopify Admin confirms that this
  // exact cart token produced an order. A readable/missing Storefront cart alone is not a
  // reliable payment signal. Retry briefly because the new order can take a few seconds to
  // become queryable after the buyer returns.
  useEffect(() => {
    const pending = useCartStore.getState().pendingCheckout;
    if (!pending) return;
    const ORDER_WINDOW_MS = 9 * 24 * 60 * 60 * 1000;
    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let attempts = 0;

    const check = async () => {
      attempts += 1;
      try {
        const res = await fetch('/api/shopify/cart/status', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ cartId: pending.cartId }),
        });
        const status = res.ok ? await res.json() as { completed?: boolean } : null;
        if (cancelled) return;
        if (status?.completed) {
          completedCheckoutRef.current = true;
          useCartStore.getState().completeCheckout();
          const userId = userIdRef.current;
          if (userId && useCartStore.getState().items.length === 0) {
            await createClient().from('cart_snapshots').delete().eq('user_id', userId);
          }
          return;
        }
        if (Date.now() - pending.startedAt >= ORDER_WINDOW_MS) {
          useCartStore.getState().setPendingCheckout(null);
          return;
        }
        if (attempts < 6) retryTimer = setTimeout(check, 5_000);
      } catch {
        // Keep the bag and retry on this page or the next visit.
        if (!cancelled && attempts < 6) retryTimer = setTimeout(check, 5_000);
      }
    };

    void check();
    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, []);

  // Save cart to Supabase for logged-in users (debounced 2s)
  useEffect(() => {
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);

    syncTimerRef.current = setTimeout(async () => {
      const userId = userIdRef.current;
      const email = emailRef.current;
      if (!userId || !email) return;

      // Never write before the saved bag was read: a failed or slow restore would erase it.
      if (!await restoreCartFromSupabase(userId) || userIdRef.current !== userId) return;
      const items = useCartStore.getState().items;

      const supabase = createClient();

      if (items.length === 0) {
        await supabase.from('cart_snapshots').delete().eq('user_id', userId);
        return;
      }

      await supabase
        .from('cart_snapshots')
        .upsert(
          {
            user_id: userId,
            email,
            items,
            reminder_sent: false,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' }
        );
    }, 2000);

    return () => {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);

  return null;
}
