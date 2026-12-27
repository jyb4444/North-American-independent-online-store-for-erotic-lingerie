/** Order history, order detail, returns and package tracking. Uses Alice's seeded order #1001. */
import { admin } from '../helpers/supabase';
import { SEED, USERS, userIdFor } from '../helpers/seed';
import { expect, signIn, test } from './fixtures';
import { clearOutbox, readOutbox } from '../helpers/outbox';
import { dropReturnSyncs, resetShopifyMock } from '../helpers/shopify-mock';

async function aliceOrderId() {
  const { data } = await admin().from('orders').select('id').eq('shopify_order_id', SEED.aliceOrderShopifyId).single();
  return data!.id as string;
}

test.beforeEach(async () => {
  // Each test starts without return requests on Alice's order.
  await admin().from('return_requests').delete().eq('order_id', await aliceOrderId());
  await clearOutbox();
});

test('order history lists the order and links to its detail page', async ({ page }) => {
  await signIn(page, USERS.alice);
  await page.goto('/orders');
  const orderLink = page.locator(`a[href="/orders/${await aliceOrderId()}"]`).first();
  await expect(orderLink).toBeVisible();
  await expect(page.getByText(/#?1001/).first()).toBeVisible();
  // Other customers' orders never appear.
  await expect(page.getByText('2001')).toHaveCount(0);

  await orderLink.click();
  await expect(page.getByRole('heading', { name: 'Order #1001' })).toBeVisible();
  await expect(page.getByText('E2E Satin Robe').first()).toBeVisible();
  await expect(page.getByText('E2E Lace Thong').first()).toBeVisible();
  await expect(page.getByText('E2ETRACK1001').first()).toBeVisible();
});

test('a return can be requested, viewed and cancelled', async ({ page }) => {
  page.on('dialog', (dialog) => dialog.accept()); // "Cancel this return request?"
  await signIn(page, USERS.alice);
  await page.goto(`/orders/${await aliceOrderId()}`);

  await page.getByRole('button', { name: 'Select E2E Satin Robe' }).click();
  await page.locator('select').filter({ has: page.locator('option', { hasText: 'Quality issue' }) }).selectOption({ label: 'Size or fit' });
  await page.getByRole('button', { name: 'Submit Return Request' }).click();
  await expect(page.getByRole('heading', { name: 'Return Started' })).toBeVisible();

  const { data: request } = await admin()
    .from('return_requests')
    .select('id, request_number, status, eligibility_status')
    .eq('order_id', await aliceOrderId())
    .single();
  expect(request).toMatchObject({ status: 'submitted', eligibility_status: 'review_required' });
  await expect(page.getByText(request!.request_number).first()).toBeVisible();
  const emails = await readOutbox();
  expect(emails.some((email) => email.to === USERS.alice && email.subject.includes(request!.request_number))).toBe(true);
  expect(emails.some((email) => email.to === process.env.CONTACT_RECIPIENT_EMAIL && email.subject.includes(request!.request_number))).toBe(true);

  await page.goto('/returns');
  await page.getByText(request!.request_number).first().click();
  await expect(page).toHaveURL(new RegExp(`/returns/${request!.id}$`));
  await expect(page.getByRole('heading', { name: request!.request_number })).toBeVisible();

  await page.getByRole('button', { name: 'Cancel Request' }).click();
  await expect(page.getByText('closed').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Cancel Request' })).toHaveCount(0);
});

test('remaining items can be returned later, and cancelled items become available again', async ({ page }) => {
  page.on('dialog', (dialog) => dialog.accept());
  await signIn(page, USERS.alice);
  const orderUrl = `/orders/${await aliceOrderId()}`;
  const robe = page.getByRole('button', { name: 'Select E2E Satin Robe' });
  const thong = page.getByRole('button', { name: 'Select E2E Lace Thong' });
  const reason = page.locator('select').filter({ has: page.locator('option', { hasText: 'Quality issue' }) });

  await page.goto(orderUrl);
  await robe.click();
  await page.getByRole('spinbutton', { name: 'Qty' }).fill('2'); // the whole line
  await reason.selectOption({ label: 'Size or fit' });
  await page.getByRole('button', { name: 'Submit Return Request' }).click();
  await expect(page.getByRole('heading', { name: 'Return Started' })).toBeVisible();
  await expect(robe).toHaveCount(0);

  await thong.click();
  await reason.selectOption({ label: 'Changed mind' });
  await page.getByRole('button', { name: 'Submit Return Request' }).click();
  await expect(page.getByRole('heading', { name: 'Request a Return' })).toHaveCount(0);
  const { data: requests } = await admin().from('return_requests').select('id').eq('order_id', await aliceOrderId());
  expect(requests).toHaveLength(2);

  await page.goto(`/returns/${requests![0].id}`);
  await page.getByRole('button', { name: 'Cancel Request' }).click();
  await expect(page.getByText('closed').first()).toBeVisible();
  await page.goto(orderUrl);
  await expect(page.getByRole('heading', { name: 'Request a Return' })).toBeVisible();
  expect(await robe.count() + await thong.count()).toBe(1);
});

test('a Shopify outage does not fail a saved return or its cancellation', async ({ page }) => {
  page.on('dialog', (dialog) => dialog.accept());
  await dropReturnSyncs();
  try {
    await signIn(page, USERS.alice);
    await page.goto(`/orders/${await aliceOrderId()}`);
    await page.getByRole('button', { name: 'Select E2E Satin Robe' }).click();
    await page.locator('select').filter({ has: page.locator('option', { hasText: 'Quality issue' }) }).selectOption({ label: 'Size or fit' });
    await page.getByRole('button', { name: 'Submit Return Request' }).click();
    await expect(page.getByRole('heading', { name: 'Return Started' })).toBeVisible();

    const { data: request } = await admin().from('return_requests')
      .select('id, request_number, shopify_sync_status').eq('order_id', await aliceOrderId()).single();
    expect(request!.shopify_sync_status).toBe('failed');
    const emails = (await readOutbox()).filter((email) => email.subject.includes(request!.request_number));
    expect(emails.map((email) => email.to).sort()).toEqual([USERS.alice, process.env.CONTACT_RECIPIENT_EMAIL].sort());

    await page.goto(`/returns/${request!.id}`);
    await page.getByRole('button', { name: 'Cancel Request' }).click();
    await expect(page.getByText('closed').first()).toBeVisible();
  } finally {
    await resetShopifyMock();
  }
});

test('return photos can be selected, uploaded and stored privately', async ({ page, browser }) => {
  await signIn(page, USERS.alice);
  await page.goto(`/orders/${await aliceOrderId()}`);
  await page.getByRole('button', { name: 'Select E2E Satin Robe' }).click();

  await page.locator('input[type="file"]').setInputFiles({
    name: 'damage-proof.png',
    mimeType: 'image/png',
    buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64'),
  });
  await expect(page.getByText('1 of 6 photos selected')).toBeVisible();
  await expect(page.getByText('damage-proof.png')).toBeVisible();
  await page.getByRole('button', { name: 'Submit Return Request' }).click();
  await expect(page.getByRole('heading', { name: 'Return Started' })).toBeVisible();

  const { data } = await admin().from('return_requests').select('media_urls').eq('order_id', await aliceOrderId()).single();
  expect(data?.media_urls).toHaveLength(1);
  expect(data?.media_urls[0]).toMatch(/-damage-proof\.png$/);
  const { data: signed, error } = await admin().storage.from('returns').createSignedUrl(data!.media_urls[0], 60);
  expect(error).toBeNull();
  expect(signed?.signedUrl).toContain('/storage/v1/object/sign/returns/');

  // The merchant can look at the photo from the admin page.
  const adminId = await userIdFor(USERS.mallory);
  await admin().auth.admin.updateUserById(adminId, { app_metadata: { role: 'admin' } });
  const context = await browser.newContext({ baseURL: new URL(page.url()).origin });
  await context.addCookies([{ name: 'velour_age_verified', value: '1', url: new URL(page.url()).origin }]);
  try {
    const merchant = await context.newPage();
    await signIn(merchant, USERS.mallory);
    await merchant.goto('/admin/returns');
    const photo = merchant.getByRole('img', { name: 'Return photo 1' });
    await expect(photo).toBeVisible();
    expect(await photo.getAttribute('src')).toContain('/storage/v1/object/sign/returns/');
  } finally {
    await context.close();
    await admin().auth.admin.updateUserById(adminId, { app_metadata: { role: null } });
    await admin().storage.from('returns').remove(data!.media_urls);
  }
});

test('an underwear return is submitted for merchant review without an automated rejection', async ({ page }) => {
  await signIn(page, USERS.alice);
  await page.goto(`/orders/${await aliceOrderId()}`);

  await page.getByRole('button', { name: 'Select E2E Lace Thong' }).click();
  await page.locator('select').filter({ has: page.locator('option', { hasText: 'Quality issue' }) }).selectOption({ label: 'Changed mind' });
  await page.getByRole('button', { name: 'Submit Return Request' }).click();
  await expect(page.getByRole('heading', { name: 'Return Started' })).toBeVisible();

  const { data } = await admin().from('return_requests').select('status, policy_notes').eq('order_id', await aliceOrderId()).single();
  expect(data!.status).toBe('submitted');
  expect(data!.policy_notes.join(' ')).toMatch(/reviewed by our support team/i);
});

test.describe('package tracking', () => {
  test('lookup by order number and email shows the shipment', async ({ page }) => {
    await page.goto('/track');
    await page.getByPlaceholder('1001').fill('#1001');
    await page.getByPlaceholder('you@example.com').fill('ALICE@test.local');
    await page.locator('main').getByRole('button', { name: 'Track' }).click();
    await expect(page.getByText('E2ETRACK1001').first()).toBeVisible();
    await expect(page.getByText(/delivered/i).first()).toBeVisible();
    // Private details are not shown on the public tracking page.
    await expect(page.getByText(USERS.alice)).toHaveCount(0);
  });

  test.describe(() => {
    // The lookup API answers 404 for unknown orders; the browser logs that response.
    test.use({ expectedConsoleErrors: [/404 \(Not Found\).*\/api\/logistics\/track/] });

    test('wrong details show a friendly error', async ({ page }) => {
    await page.goto('/track');
    await page.getByPlaceholder('1001').fill('1001');
    await page.getByPlaceholder('you@example.com').fill('someone-else@test.local');
    await page.locator('main').getByRole('button', { name: 'Track' }).click();
    await expect(page.getByText('No order found for those details.')).toBeVisible();
    });
  });

  test('the private tracking link works without signing in', async ({ page }) => {
    await page.goto(`/track/${SEED.aliceTrackingToken}`);
    await expect(page.getByText('E2ETRACK1001').first()).toBeVisible();
    await expect(page.getByText(USERS.alice)).toHaveCount(0);
  });
});
