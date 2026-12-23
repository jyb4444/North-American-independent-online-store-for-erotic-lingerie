import { NextResponse } from 'next/server';
import { isAuthorizedCronRequest } from '@/lib/cron-auth';
import { sendRestockAlertEmail } from '@/lib/email';
import { getProductByHandle } from '@/lib/products';
import { createAdminClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

type RestockAlert = {
  id: string;
  email: string;
  product_handle: string;
  size: string;
  color: string;
};

export async function GET(request: Request) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const database = createAdminClient();
  const { data, error } = await database
    .from('restock_alerts')
    .select('id,email,product_handle,size,color')
    .eq('notified', false)
    .order('created_at', { ascending: true })
    .limit(50);

  if (error) {
    console.error('Restock alert lookup failed');
    return NextResponse.json({ error: 'Unable to load restock alerts.' }, { status: 500 });
  }

  const productCache = new Map<string, Awaited<ReturnType<typeof getProductByHandle>>>();
  let sent = 0;
  let unavailable = 0;
  let failed = 0;

  for (const alert of (data ?? []) as RestockAlert[]) {
    try {
      let product = productCache.get(alert.product_handle);
      if (!productCache.has(alert.product_handle)) {
        product = await getProductByHandle(alert.product_handle);
        productCache.set(alert.product_handle, product);
      }

      const available = product?.variants.some((variant) =>
        variant.size === alert.size && variant.color === alert.color && variant.stock > 0
      );
      if (!product || !available) {
        unavailable += 1;
        continue;
      }

      await sendRestockAlertEmail(alert.email, product.title, alert.size, alert.color, product.handle);
      const { error: updateError } = await database
        .from('restock_alerts')
        .update({ notified: true })
        .eq('id', alert.id)
        .eq('notified', false);
      if (updateError) throw updateError;
      sent += 1;
    } catch {
      // Leave the row pending so a later cron run can retry it.
      failed += 1;
    }
  }

  return NextResponse.json({ processed: data?.length ?? 0, sent, unavailable, failed });
}
