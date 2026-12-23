import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { rateLimit, getClientIp } from '@/lib/rate-limit';
import { getProductByHandle } from '@/lib/products';

export async function POST(req: Request) {
  const { allowed } = await rateLimit(`restock:${getClientIp(req)}`, { limit: 10, windowMs: 60 * 60_000 });
  if (!allowed) return NextResponse.json({ error: 'Too many requests.' }, { status: 429 });

  const contentLength = Number(req.headers.get('content-length') ?? 0);
  if (contentLength > 4_096) {
    return NextResponse.json({ error: 'Request is too large.' }, { status: 413 });
  }

  let body: { email?: string; product_id?: string; product_handle?: string; size?: string; color?: string };
  try {
    body = await req.json() as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  const email = body.email?.trim().toLowerCase();
  const productId = body.product_id?.trim();
  const productHandle = body.product_handle?.trim();
  const size = body.size?.trim();
  const color = body.color?.trim();
  if (!email || !productId || !productHandle || !size || !color) {
    return NextResponse.json({ error: 'All fields are required.' }, { status: 400 });
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }
  if (productHandle.length > 160 || size.length > 80 || color.length > 80) {
    return NextResponse.json({ error: 'Invalid product options.' }, { status: 400 });
  }

  const product = await getProductByHandle(productHandle);
  if (!product || product.id !== productId) {
    return NextResponse.json({ error: 'Product not found.' }, { status: 404 });
  }
  const variant = product.variants.find((candidate) => candidate.size === size && candidate.color === color);
  if (!variant) {
    return NextResponse.json({ error: 'Product option not found.' }, { status: 400 });
  }
  if (variant.stock > 0) {
    return NextResponse.json({ error: 'This option is already in stock.' }, { status: 409 });
  }

  // Use admin client — caller may be unauthenticated; RLS has no user-column to match on restock_alerts
  const supabase = createAdminClient();

  // Avoid duplicate alerts for the same email + product + size + color
  const { data: existing } = await supabase
    .from('restock_alerts')
    .select('id')
    .eq('email', email)
    .eq('product_id', product.id)
    .eq('size', size)
    .eq('color', color)
    .eq('notified', false)
    .maybeSingle();

  if (existing) {
    return NextResponse.json({ ok: true, duplicate: true });
  }

  const { error } = await supabase.from('restock_alerts').insert({
    email,
    product_id: product.id,
    product_handle: product.handle,
    size,
    color,
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
