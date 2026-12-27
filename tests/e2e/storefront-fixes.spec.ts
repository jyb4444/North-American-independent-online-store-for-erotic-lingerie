/** Regression tests for the storefront bug sweep done with the return to the white theme. */
import { MOCK_PRODUCTS } from '@/mock/products';
import { userIdFor, USERS } from '../helpers/seed';
import { admin } from '../helpers/supabase';
import { expect, signIn, test } from './fixtures';

const PRODUCT = MOCK_PRODUCTS[0];
const SAVED_ITEM = {
  variantId: 'saved-variant', productId: PRODUCT.id, title: 'Saved On Another Device', image: '',
  price: 30, size: 'M', color: 'Black', colorHex: '#000000', quantity: 1,
};

test('the bag behaves as a dialog: Escape closes it and focus returns to the button', async ({ page }) => {
  await page.goto('/');
  const open = page.getByRole('button', { name: 'Open bag' });
  await open.click();
  const bag = page.getByRole('dialog', { name: 'Shopping bag' });
  await expect(bag.getByRole('button', { name: 'Close bag' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(bag).toBeHidden();
  await expect(open).toBeFocused();
});

test('hero arrows are labelled and do not cover the headline', async ({ page }) => {
  for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    const headline = (await page.getByRole('heading', { level: 1 }).boundingBox())!;
    for (const name of ['Previous slide', 'Next slide']) {
      const arrow = (await page.getByRole('button', { name }).boundingBox())!;
      expect(arrow.y, `${name} at ${viewport.width}px`).toBeGreaterThan(headline.y + headline.height);
    }
  }
});

test('new arrivals and ?sort= links open what they promise', async ({ page }) => {
  await page.goto('/collections/new-arrivals');
  await expect(page.getByRole('heading', { level: 1, name: 'New Arrivals' })).toBeVisible();

  await page.goto('/collections/all?sort=newest');
  await expect(page.getByRole('button', { name: 'Newest', exact: true })).toBeVisible();
  await page.goto('/collections/all?sort=nonsense');
  await expect(page.getByRole('button', { name: 'Featured', exact: true })).toBeVisible();
});

test('signing in returns to the page that asked for it', async ({ page }) => {
  await page.goto('/orders?tab=returns');
  expect(new URL(page.url()).searchParams.get('redirectTo')).toBe('/orders?tab=returns');

  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Sign in to save styles' }))
    .toHaveAttribute('href', '/login?redirectTo=%2Faccount%2Fwishlist');
});

test('review totals count every published review, not only the first page', async ({ page, request }) => {
  const db = admin();
  const review = (index: number, rating: number, approved = true) => ({
    product_id: PRODUCT.id, product_handle: PRODUCT.handle, rating, approved,
    body: `Paged review number ${index}`, nickname: 'pager', email: `pager${index}@test.local`,
  });
  await db.from('reviews').delete().eq('product_id', PRODUCT.id);
  const { error } = await db.from('reviews').insert([
    ...Array.from({ length: 18 }, (_, i) => review(i, 5)),
    ...Array.from({ length: 6 }, (_, i) => review(100 + i, 1)),
    review(200, 1, false),
  ]);
  expect(error).toBeNull();
  try {
    const first = await (await request.get(`/api/reviews?product_id=${encodeURIComponent(PRODUCT.id)}`)).json();
    expect(first.reviews).toHaveLength(20);
    expect(first.ratingCounts).toEqual({ 1: 6, 2: 0, 3: 0, 4: 0, 5: 18 });

    await page.goto(`/products/${PRODUCT.handle}`);
    const summary = page.getByRole('complementary').filter({ hasText: 'Customer reviews' });
    await expect(summary.getByText('24 global ratings')).toBeVisible();
    await expect(summary.getByText('4.0', { exact: true })).toBeVisible();
  } finally {
    await db.from('reviews').delete().eq('product_id', PRODUCT.id);
  }
});

test.describe('saved bag', () => {
  test.use({ expectedConsoleErrors: [/cart_snapshots/] });

  test('a failed restore never deletes the bag saved on the account', async ({ page }) => {
    const db = admin();
    const userId = await userIdFor(USERS.mallory);
    const saved = async () => (await db.from('cart_snapshots').select('items').eq('user_id', userId).maybeSingle()).data?.items;
    await db.from('cart_snapshots').delete().eq('user_id', userId);
    await db.from('cart_snapshots').insert({ user_id: userId, email: USERS.mallory, items: [SAVED_ITEM] });
    try {
      const writes: string[] = [];
      await page.route('**/rest/v1/cart_snapshots**', (route) => {
        if (route.request().method() === 'GET') return route.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"down"}' });
        if (route.request().method() !== 'OPTIONS') writes.push(route.request().method());
        return route.continue();
      });
      await signIn(page, USERS.mallory);
      await page.waitForTimeout(3_500); // longer than the 2s save delay
      expect(writes).toEqual([]);
      expect(await saved()).toHaveLength(1);

      await page.unroute('**/rest/v1/cart_snapshots**');
      await page.reload();
      await page.getByRole('button', { name: 'Open bag' }).click();
      await expect(page.getByText('Saved On Another Device')).toBeVisible();

      // Emptying the bag on purpose still removes the saved copy.
      await page.getByRole('button', { name: 'Decrease quantity' }).click();
      await expect.poll(saved, { timeout: 8_000 }).toBeUndefined();
    } finally {
      await db.from('cart_snapshots').delete().eq('user_id', userId);
    }
  });
});
