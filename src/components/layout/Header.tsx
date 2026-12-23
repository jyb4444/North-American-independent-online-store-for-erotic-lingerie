'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useCartStore } from '@/store/cart';
import { ShoppingBag, Search, Menu, X, LogIn, User, Package, LogOut, PackageSearch } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import SearchModal from '@/components/ui/SearchModal';
import HeaderWishlistLink from '@/components/wishlist/HeaderWishlistLink';

const RETIRED_PRIVATE_STORAGE_KEYS = ['velour_fit_profile_v1', 'velour_ai_lookbook_v1', 'velour_ai_preview_tried_v1'];

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  // Subscribe to the count itself so the badge re-renders when the bag changes.
  const itemCount = useCartStore((s) => s.items.reduce((sum, item) => sum + item.quantity, 0));
  const openCart = useCartStore((s) => s.openCart);
  const [mounted, setMounted] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  // Prevent Zustand localStorage hydration mismatch
  useEffect(() => {
    RETIRED_PRIVATE_STORAGE_KEYS.forEach((key) => window.localStorage.removeItem(key));
    const id = window.setTimeout(() => setMounted(true), 0);
    return () => window.clearTimeout(id);
  }, []);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const navItems = [
    { href: '/collections/all', label: 'The edit' },
    { href: '/collections/hosiery', label: 'Hosiery' },
    { href: '/sale', label: 'Private sale', highlight: true },
  ];

  useEffect(() => {
    const supabase = createClient();

    // Get initial session
    supabase.auth.getUser().then(({ data }) => setUser(data.user));

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  async function handleSignOut() {
    const supabase = createClient();
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error('Sign out failed:', error.message);
      return;
    }
    RETIRED_PRIVATE_STORAGE_KEYS.forEach((key) => window.localStorage.removeItem(key));
    setUser(null);
    setUserMenuOpen(false);
    setMobileOpen(false);
    router.replace('/');
    router.refresh();
  }

  const displayName = user?.user_metadata?.first_name
    ?? user?.email?.split('@')[0]
    ?? 'Account';

  const avatarUrl = user?.user_metadata?.avatar_url as string | undefined;

  return (
    <>
    <header className="sticky top-0 z-50 bg-wine-950">
      <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between px-4 sm:px-6 lg:px-8">

        {/* Logo */}
        <Link href="/" className="flex items-center gap-3" aria-label="Self Love home">
          <Image
            src="/logo.png"
            alt="Self Love"
            width={38}
            height={38}
            priority
            className="h-9 w-9 rounded-full object-cover"
          />
          <span className="font-serif text-lg font-medium tracking-[-0.02em] text-ivory">
            Self Love
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-8 md:flex" aria-label="Primary navigation">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={pathname === item.href ? 'page' : undefined}
              className={`relative py-2 text-sm font-medium transition-colors after:absolute after:inset-x-0 after:-bottom-1 after:h-0.5 after:origin-center after:transition-transform ${
                pathname === item.href
                  ? item.highlight
                    ? 'text-crimson-400 after:scale-x-100 after:bg-crimson-400'
                    : 'text-gold-400 after:scale-x-100 after:bg-gold-400'
                  : item.highlight
                    ? 'text-crimson-400 after:scale-x-0 after:bg-crimson-400 hover:text-crimson-300 hover:after:scale-x-100'
                    : 'text-ivory-muted after:scale-x-0 after:bg-gold-400 hover:text-gold-400 hover:after:scale-x-100'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Icons */}
        <div className="flex items-center gap-4 sm:gap-5">
          <button onClick={() => setSearchOpen(true)} aria-label="Search" className="flex min-h-11 items-center gap-2 text-sm text-ivory-muted transition hover:text-crimson-600">
            <Search size={18} /><span className="hidden lg:inline">Search</span>
          </button>
          <HeaderWishlistLink />

          {/* Not signed in */}
          {!user && (
            <Link href="/login"
              className="flex min-h-11 items-center gap-1.5 text-sm font-medium text-ivory-muted transition hover:text-crimson-600">
              <LogIn size={15} />
              <span className="hidden sm:inline">Sign In</span>
            </Link>
          )}

          {/* Signed in: avatar + dropdown */}
          {user && (
            <div ref={userMenuRef} className="relative">
              <button onClick={() => setUserMenuOpen((v) => !v)}
                aria-label={`${displayName} account menu`} aria-expanded={userMenuOpen} aria-controls="account-menu"
                className="flex min-h-11 items-center gap-2 text-ivory-muted transition hover:text-crimson-600">
                {avatarUrl ? (
                  <Image src={avatarUrl} alt={displayName} width={26} height={26}
                    className="rounded-full border border-gold-600/40" />
                ) : (
                  <div className="flex h-[26px] w-[26px] items-center justify-center rounded-full border border-gold-600/40 bg-wine-800 text-xs text-gold-400">
                    {displayName[0].toUpperCase()}
                  </div>
                )}
                <span className="hidden text-sm sm:inline">{displayName}</span>
              </button>

              {userMenuOpen && (
                <div id="account-menu" className="absolute right-0 top-full mt-3 w-56 border border-wine-700 bg-wine-950">
                  {/* User info */}
                  <div className="bg-wine-900 px-4 py-3">
                    <p className="truncate text-sm font-medium text-ivory">{displayName}</p>
                    <p className="mt-0.5 truncate text-sm text-ivory-dim">{user.email}</p>
                  </div>

                  <nav className="py-1">
                    {[
                      { href: '/account', icon: User, label: 'My Account' },
                      { href: '/account/orders', icon: Package, label: 'Order History' },
                      { href: '/track', icon: PackageSearch, label: 'Track Package' },
                    ].map(({ href, icon: Icon, label }) => (
                      <Link key={href} href={href} prefetch={false} onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-3 text-sm text-ivory-muted transition hover:bg-wine-800 hover:text-gold-400">
                        <Icon size={13} />
                        <span>{label}</span>
                      </Link>
                    ))}
                  </nav>

                  <div className="bg-wine-900 py-1">
                    <button onClick={handleSignOut}
                      className="flex w-full items-center gap-3 px-4 py-3 text-sm text-ivory-dim transition hover:bg-wine-800 hover:text-crimson-400">
                      <LogOut size={13} />
                      <span>Sign out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Cart */}
          <button
            onClick={(event) => {
              // Preserve a deterministic focus-return target for the bag dialog, including
              // browsers whose mouse-click focus behavior follows the operating system.
              event.currentTarget.focus();
              openCart();
            }}
            aria-label="Open bag"
            className="relative flex min-h-11 items-center gap-2 text-ivory-muted transition hover:text-crimson-600"
          >
            <ShoppingBag size={18} /><span className="hidden lg:inline text-sm">Bag</span>
            {mounted && itemCount > 0 && (
              <span className="absolute -right-1.5 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-crimson-600 px-1 text-[10px] font-bold text-white">
                {itemCount}
              </span>
            )}
          </button>

          {/* Mobile toggle */}
          <button className="flex h-11 w-11 items-center justify-center text-ivory-muted transition hover:text-crimson-600 md:hidden" aria-label="Main menu" aria-expanded={mobileOpen} aria-controls="mobile-navigation"
            onClick={() => setMobileOpen((v) => !v)}>
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile nav */}
      {mobileOpen && (
        <nav id="mobile-navigation" className="bg-wine-950 px-6 pb-7 pt-4 md:hidden">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href}
              aria-current={pathname === item.href ? 'page' : undefined}
              className={`block py-3 font-serif text-2xl font-medium transition hover:text-crimson-600 ${
                pathname === item.href
                  ? item.highlight ? 'text-crimson-400 underline underline-offset-8' : 'text-gold-400 underline underline-offset-8'
                  : item.highlight ? 'text-crimson-400' : 'text-ivory-muted'
              }`}
              onClick={() => setMobileOpen(false)}>
              {item.label}
            </Link>
          ))}
          <div className="mt-3 bg-wine-900 px-4 pt-3">
            {!user ? (
              <Link href="/login" className="block py-3 text-sm font-medium text-crimson-600">
                Sign In
              </Link>
            ) : (
              <>
                <Link href="/account" prefetch={false} onClick={() => setMobileOpen(false)}
                  className="block py-3 text-sm text-ivory-muted hover:text-crimson-600">
                  My Account
                </Link>
                <Link href="/account/orders" prefetch={false} onClick={() => setMobileOpen(false)}
                  className="block py-3 text-sm text-ivory-muted hover:text-crimson-600">
                  Order History
                </Link>
                <Link href="/track" onClick={() => setMobileOpen(false)}
                  className="block py-3 text-sm text-ivory-muted hover:text-crimson-600">
                  Track Package
                </Link>
                <button onClick={handleSignOut}
                  className="block py-3 text-sm text-ivory-dim hover:text-crimson-600">
                  Sign Out
                </button>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
    <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
