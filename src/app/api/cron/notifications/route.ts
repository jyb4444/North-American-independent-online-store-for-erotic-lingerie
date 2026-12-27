import { NextResponse } from 'next/server';
import { isAuthorizedCronRequest } from '@/lib/cron-auth';
import { createAdminClient } from '@/lib/supabase/server';
import { retryAt } from '@/lib/notification-jobs';
import { getProductByHandle } from '@/lib/products';
import { sendRestockAlertEmail, sendReturnRequestConfirmation, sendReturnRequestNotification, sendReturnStatusEmail, sendShipmentCreatedEmail } from '@/lib/email';
import { replayPendingFulfillments } from '@/lib/shopify/webhook-inbox';

export const runtime = 'nodejs';
export const maxDuration = 60;

// The job runs once a day, so one run has to drain the queue. Stop early enough to finish the
// current batch within maxDuration, and stay under the email provider's 2 requests per second.
const BATCH_SIZE = 10;
const LAST_BATCH_START_MS = 40_000;
const SEND_INTERVAL_MS = 550;

type Job = { id: string; kind: string; payload: Record<string, unknown>; attempts: number; lease_token: string };
const text = (value: unknown) => typeof value === 'string' ? value : '';

async function deliverJob(job: Job) {
  const p = job.payload;
  switch (job.kind) {
    case 'return_customer': return sendReturnRequestConfirmation({ to: text(p.to), requestNumber: text(p.requestNumber), orderNumber: text(p.orderNumber) });
    case 'return_merchant': return sendReturnRequestNotification({
      requestNumber: text(p.requestNumber), orderNumber: text(p.orderNumber), customerEmail: text(p.customerEmail),
      reason: text(p.reason), note: text(p.note) || null,
      items: Array.isArray(p.items) ? p.items as Array<{ title: string; quantity: number }> : [],
      photoUrls: Array.isArray(p.photoUrls) ? p.photoUrls.filter((v): v is string => typeof v === 'string') : [],
    });
    case 'return_status': return sendReturnStatusEmail({
      to: text(p.to), requestNumber: text(p.requestNumber), orderNumber: text(p.orderNumber),
      status: text(p.status), note: text(p.note) || null,
    });
    case 'restock': return sendRestockAlertEmail(text(p.email), text(p.productTitle), text(p.size), text(p.color), text(p.productHandle));
    case 'shipment_created': return sendShipmentCreatedEmail({
      to: text(p.to), orderNumber: text(p.orderNumber), carrier: text(p.carrier) || null,
      trackingNumber: text(p.trackingNumber), trackingUrl: text(p.trackingUrl) || null,
      lookupToken: text(p.lookupToken),
    });
    default: throw new Error('Unsupported notification kind');
  }
}

async function queueAvailableRestock() {
  if (process.env.RESTOCK_ALERTS_ENABLED !== 'true') return;
  const db = createAdminClient();
  const { data } = await db.from('restock_alerts').select('*').eq('notified', false).lte('next_attempt_at', new Date().toISOString()).order('next_attempt_at').limit(1000);
  // Alerts for the same product share one lookup, so sold-out items cannot crowd out the rest.
  const products = new Map<string, ReturnType<typeof getProductByHandle>>();
  for (const alert of data ?? []) {
    try {
      const lookup = products.get(alert.product_handle) ?? getProductByHandle(alert.product_handle);
      products.set(alert.product_handle, lookup);
      const product = await lookup;
      const available = product?.variants.some((v) => v.size === alert.size && v.color === alert.color && v.stock > 0);
      if (!product || !available) continue;
      const { error } = await db.from('notification_jobs' as never).upsert({
        kind: 'restock', identity: `restock:${alert.id}`, payload: { alertId: alert.id, email: alert.email, productTitle: product.title, productHandle: product.handle, size: alert.size, color: alert.color },
      } as never, { onConflict: 'identity', ignoreDuplicates: true } as never);
      if (error) throw new Error(error.message);
    } catch (error) {
      await db.from('restock_alerts').update({ attempts: (alert.attempts ?? 0) + 1, next_attempt_at: retryAt((alert.attempts ?? 0) + 1), last_error: error instanceof Error ? error.message.slice(0, 500) : 'Availability check failed' }).eq('id', alert.id);
    }
  }
}

export async function GET(req: Request) {
  const startedAt = Date.now();
  if (!isAuthorizedCronRequest(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  await queueAvailableRestock();
  const fulfillmentReplay = await replayPendingFulfillments();
  const db = createAdminClient();
  let processed = 0; let sent = 0; let failed = 0; let lastSendAt = 0;
  // Failed jobs are rescheduled into the future, so they are not leased again by this loop.
  while (Date.now() - startedAt < LAST_BATCH_START_MS) {
    const { data, error } = await db.rpc('lease_notification_jobs' as never, { p_limit: BATCH_SIZE } as never) as { data: Job[] | null; error: { message: string } | null };
    if (error) return NextResponse.json({ error: error.message, processed, sent, failed }, { status: 500 });
    if (!data?.length) break;
    processed += data.length;
    for (const job of data) {
      if (job.kind === 'newsletter_confirmation' || job.kind === 'newsletter_welcome') {
        await db.from('notification_jobs' as never).update({
          status: 'manual_review', lease_token: null, lease_until: null,
          last_error: 'Newsletter delivery retired; message not sent',
          payload: {},
        } as never).eq('id', job.id).eq('lease_token', job.lease_token);
        continue;
      }
      try {
        const wait = lastSendAt + SEND_INTERVAL_MS - Date.now();
        if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
        lastSendAt = Date.now();
        const result = await deliverJob(job);
        await db.from('notification_jobs' as never).update({ status: 'sent', provider_message_id: result.id, sent_at: new Date().toISOString(), lease_token: null, lease_until: null, last_error: null } as never).eq('id', job.id).eq('lease_token', job.lease_token);
        if (job.kind === 'shipment_created') {
          await db.from('notification_logs').insert({
            order_id: text(job.payload.orderId), shipment_id: text(job.payload.shipmentId), channel: 'email',
            event_type: 'shipment_created', recipient: text(job.payload.to), provider_message_id: result.id,
          });
        }
        const alertId = text(job.payload.alertId);
        if (alertId) await db.from('restock_alerts').update({ notified: true, last_error: null }).eq('id', alertId);
        sent++;
      } catch (error) {
        const exhausted = job.attempts >= 8;
        await db.from('notification_jobs' as never).update({ status: exhausted ? 'manual_review' : 'failed', next_attempt_at: retryAt(job.attempts), last_error: error instanceof Error ? error.message.slice(0, 500) : 'Delivery failed', lease_token: null, lease_until: null } as never).eq('id', job.id).eq('lease_token', job.lease_token);
        failed++;
      }
    }
  }
  return NextResponse.json({ processed, sent, failed, fulfillmentReplay });
}
