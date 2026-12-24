/** Order ownership across late Shopify updates, and draining of the daily notification queue. */
import crypto from 'node:crypto';
import { expect, test } from '@playwright/test';
import { createOrderAttribution } from '@/lib/shopify/order-attribution';
import { admin, signShopifyWebhook } from '../helpers/supabase';
import { USERS, userIdFor } from '../helpers/seed';
import { clearOutbox, readOutbox } from '../helpers/outbox';

const DAY = 24 * 60 * 60 * 1000;

test('a late order update keeps the order in the account that placed it', async ({ request }) => {
  const orderId = `late-update-${Date.now()}`;
  const aliceId = await userIdFor(USERS.alice);
  const createdAt = Date.now() - 10 * DAY;
  const attribute = createOrderAttribution(aliceId, createdAt - 60_000)!;

  async function send(topic: string, updatedAt: number, attributes: unknown[], email: string = USERS.bob) {
    const body = JSON.stringify({
      id: `gid://shopify/Order/${orderId}`, name: `#${orderId}`,
      email,
      financial_status: 'pending', total_price: '30.00', currency: 'USD', line_items: [],
      created_at: new Date(createdAt).toISOString(), updated_at: new Date(updatedAt).toISOString(),
      note_attributes: attributes,
    });
    const response = await request.post('/api/shopify/webhook', {
      headers: {
        'content-type': 'application/json', 'x-shopify-shop-domain': 'e2e-store.myshopify.com',
        'x-shopify-event-id': crypto.randomUUID(), 'x-shopify-topic': topic,
        'x-shopify-hmac-sha256': signShopifyWebhook(body),
      },
      data: body,
    });
    expect(response.status(), await response.text()).toBe(200);
    return (await admin().from('orders').select('user_id').eq('shopify_order_id', orderId).single()).data!.user_id;
  }

  try {
    const signed = [{ name: attribute.key, value: attribute.value }];
    // Alice typed an address that belongs to Bob's account.
    expect(await send('orders/create', createdAt, signed)).toBe(aliceId);
    expect(await send('orders/updated', Date.now() - DAY, signed)).toBe(aliceId);

    // Without an attribution: the owner stays while the order email is unchanged and unknown...
    const unknown = `nobody-${orderId}@example.test`;
    expect(await send('orders/updated', Date.now() - 3000, signed, unknown)).toBe(aliceId);
    expect(await send('orders/updated', Date.now() - 2000, [], unknown)).toBe(aliceId);
    // ...but a corrected email moves or releases the order.
    expect(await send('orders/updated', Date.now() - 1000, [], USERS.bob)).toBe(await userIdFor(USERS.bob));
    expect(await send('orders/updated', Date.now(), [], unknown)).toBeNull();
  } finally {
    await admin().from('orders').delete().eq('shopify_order_id', orderId);
  }
});

test('one notification run delivers more than a single batch', async ({ request }) => {
  const prefix = `drain-test-${Date.now()}`;
  const count = 28; // above the former limit of 25 per day
  await clearOutbox();
  try {
    const { error } = await admin().from('notification_jobs' as never).insert(Array.from({ length: count }, (_, index) => ({
      kind: 'return_status', identity: `${prefix}:${index}`,
      payload: { to: USERS.alice, requestNumber: `${prefix}-${index}`, orderNumber: '1001', status: 'approved' },
    })) as never);
    expect(error).toBeNull();
    const response = await request.get('/api/cron/notifications', {
      headers: { authorization: `Bearer ${process.env.CRON_SECRET}` }, timeout: 55_000,
    });
    expect(response.status(), await response.text()).toBe(200);
    expect((await response.json()).sent).toBeGreaterThanOrEqual(count);
    expect((await readOutbox()).filter((email) => email.subject.includes(prefix))).toHaveLength(count);
  } finally {
    await admin().from('notification_jobs' as never).delete().like('identity', `${prefix}:%`);
  }
});
