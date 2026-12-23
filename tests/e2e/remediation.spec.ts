import { MOCK_PRODUCTS } from '@/mock/products';
import type { Locator } from '@playwright/test';
import { REGULAR_VARIANT, recordedCartCreates, resetShopifyMock } from '../helpers/shopify-mock';
import { expect, test } from './fixtures';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

async function expectTabWrap(dialog: Locator) {
  await dialog.evaluate((element, selector) => {
    const controls = [...element.querySelectorAll<HTMLElement>(selector)].filter((control) => control.offsetParent !== null);
    controls.at(-1)?.focus();
  }, FOCUSABLE);
  await dialog.page().keyboard.press('Tab');
  await expect.poll(() => dialog.evaluate((element, selector) => {
    const controls = [...element.querySelectorAll<HTMLElement>(selector)].filter((control) => control.offsetParent !== null);
    return document.activeElement === controls[0];
  }, FOCUSABLE)).toBe(true);
  await dialog.page().keyboard.press('Shift+Tab');
  await expect.poll(() => dialog.evaluate((element, selector) => {
    const controls = [...element.querySelectorAll<HTMLElement>(selector)].filter((control) => control.offsetParent !== null);
    return document.activeElement === controls.at(-1);
  }, FOCUSABLE)).toBe(true);
}

test('search, size guide, quick view, and bag trap focus, close from their backdrops, and restore focus', async ({ page }) => {
  await page.goto('/');

  const searchTrigger = page.getByRole('banner').getByRole('button', { name: 'Search', exact: true });
  await searchTrigger.click();
  const search = page.getByRole('dialog', { name: 'Search' });
  await expect(search.getByRole('textbox')).toBeFocused();
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe('hidden');
  await expectTabWrap(search);
  await page.mouse.click(4, 700);
  await expect(searchTrigger).toBeFocused();

  await page.goto(`/products/${MOCK_PRODUCTS[0].handle}`);
  const sizeGuideTrigger = page.locator('main').getByRole('button', { name: 'Size Guide', exact: true });
  await sizeGuideTrigger.click();
  const sizeGuide = page.getByRole('dialog', { name: 'Size Guide' });
  await expect(sizeGuide.getByRole('button', { name: 'Close size guide' })).toBeFocused();
  await expectTabWrap(sizeGuide);
  await page.mouse.click(4, 4);
  await expect(sizeGuideTrigger).toBeFocused();

  await page.goto('/collections/all');
  const firstCard = page.locator('main .group').first();
  await firstCard.hover();
  const quickViewTrigger = firstCard.getByRole('button', { name: 'Quick View' });
  await quickViewTrigger.click();
  const quickView = page.getByRole('dialog').filter({ has: page.getByRole('button', { name: 'Close quick view' }) });
  await expect(quickView.getByRole('button', { name: 'Close quick view' })).toBeFocused();
  await expectTabWrap(quickView);
  await page.mouse.click(4, 4);
  await expect(quickViewTrigger).toBeFocused();

  const bagTrigger = page.getByRole('button', { name: /Open bag|Bag/ }).first();
  await bagTrigger.click();
  const bag = page.getByRole('dialog', { name: 'Shopping bag' });
  await expect(bag.getByRole('button', { name: 'Close shopping bag' })).toBeFocused();
  await expectTabWrap(bag);
  await page.mouse.click(4, 4);
  await expect(bagTrigger).toBeFocused();
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe('');
});

test('reduced motion makes overlay backdrop and panel animations immediate', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('banner').getByRole('button', { name: 'Search', exact: true }).click();
  const search = page.getByRole('dialog', { name: 'Search' });
  await expect(search).toBeVisible();
  const durations = await search.evaluate((dialog) => [
    ...dialog.getAnimations({ subtree: true }),
    ...(dialog.previousElementSibling?.getAnimations({ subtree: true }) ?? []),
  ].map((animation) => animation.effect?.getTiming().duration));
  // Chromium may expose Framer Motion's zero-duration keyframes as a 0.01 ms
  // implementation detail; anything at or below 1 ms is still effectively immediate.
  expect(durations.filter((duration) => typeof duration === 'number' && duration > 1)).toEqual([]);
});

test('desktop collection combines in-stock merchant size and color, announces results, preserves sort, and clears each filter', async ({ page }) => {
  await page.goto('/collections/all');
  const filters = page.locator('#collection-filters');
  const size = filters.getByLabel('Size');
  await size.selectOption('M');
  await filters.getByRole('button', { name: 'Black', exact: true }).click();
  await expect(filters.getByRole('button', { name: 'Black', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(filters.getByRole('button', { name: 'Black', exact: true })).toHaveCSS('background-color', 'rgb(116, 31, 45)');
  const announcedCount = page.locator('p[aria-live="polite"]').first();
  await expect(announcedCount).toHaveText(/[1-9]\d* pieces/);
  await expect(page.getByRole('button', { name: 'Remove Size: M filter' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Remove Color: Black filter' })).toBeVisible();
  await page.getByRole('button', { name: /^Sort products:/ }).click();
  await page.getByRole('option', { name: 'Price: High to Low' }).click();
  await expect(size).toHaveValue('M');
  await expect(filters.getByRole('button', { name: 'Black', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Remove Size: M filter' }).click();
  await expect(size).toHaveValue('');
  await page.getByRole('button', { name: 'Remove Color: Black filter' }).click();
  await expect(filters.getByRole('button', { name: 'Black', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await filters.getByLabel(/Minimum price in/).fill('999999');
  await expect(announcedCount).toHaveText('0 pieces');
  await expect(page.getByText('No pieces match these filters.')).toBeVisible();
  await page.getByRole('button', { name: 'Clear all filters' }).click();
  await expect(announcedCount).not.toHaveText('0 pieces');
});

test.describe('newsletter retry', () => {
  test.use({
    expectedConsoleErrors: [/500 \(Internal Server Error\).*\/api\/newsletter/],
    expectedServerErrors: [/500 POST .*\/api\/newsletter$/],
  });

  test('newsletter keeps the address on failure and succeeds on retry', async ({ page }) => {
    let attempt = 0;
    await page.route('**/api/newsletter', (route) => {
      attempt += 1;
      return route.fulfill(attempt === 1
        ? { status: 500, json: { error: 'Please try again.' } }
        : { status: 200, json: { ok: true } });
    });
    await page.goto('/');
    const footer = page.getByRole('contentinfo');
    const email = footer.getByPlaceholder('your@email.com');
    await email.fill('shopper@example.com');
    await footer.getByRole('button', { name: 'Join' }).click();
    await expect(footer.getByRole('alert')).toHaveText('Please try again.');
    await expect(email).toHaveValue('shopper@example.com');
    await footer.getByRole('button', { name: 'Join' }).click();
    await expect(footer.getByRole('status')).toContainText('Welcome to Self Love');
  });
});

test('size-first unavailable PDP and Quick View combinations stay disabled and fit guidance only selects a size', async ({ page }) => {
  const product = MOCK_PRODUCTS[1];
  await page.goto(`/products/${product.handle}`);
  const main = page.locator('main');
  await main.getByRole('button', { name: 'XL', exact: true }).click();
  await expect(main.getByRole('button', { name: 'White', exact: true })).toBeDisabled();
  await expect(main.getByText('XL selected. Choose a color.')).toBeVisible();
  const pdpCtas = main.getByRole('button', { name: 'Choose options', exact: true });
  await expect(pdpCtas).toHaveCount(1);
  await expect(pdpCtas).toBeDisabled();

  await main.getByRole('button', { name: /Fit Advisor/ }).click();
  await page.getByRole('button', { name: /Continue/ }).click();
  await page.getByRole('button', { name: /See My Results/ }).click();
  await page.getByRole('button', { name: /Use size/ }).click();
  await expect(main.locator('fieldset').filter({ hasText: 'Size' }).getByRole('button', { pressed: true })).toHaveCount(1);
  await expect(main.getByText(/selected\. Choose a color\./)).toBeVisible();
  await expect(main.getByRole('button', { name: 'Choose options', exact: true }).first()).toBeDisabled();

  await page.goto('/collections/all');
  const card = page.getByRole('link', { name: product.title, exact: true }).first().locator('xpath=ancestor::div[contains(@class,"group")][1]');
  await card.hover();
  await card.getByRole('button', { name: 'Quick View' }).click();
  const quickView = page.getByRole('dialog').filter({ has: page.getByRole('button', { name: 'Close quick view' }) });
  await quickView.getByRole('button', { name: 'XL', exact: true }).click();
  await expect(quickView.getByRole('button', { name: 'Color: White' })).toBeDisabled();
  await expect(quickView.getByRole('button', { name: 'Choose options' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Open bag' }).click();
  await expect(page.getByRole('dialog', { name: 'Shopping bag' })).toContainText('Your private bag is empty');
});

test('Quick View add-to-bag replaces the modal with one bag overlay', async ({ page }) => {
  await page.goto('/collections/all');
  const card = page.locator('main .group').first();
  await card.hover();
  await card.getByRole('button', { name: 'Quick View' }).click();
  const quickView = page.getByRole('dialog').filter({ has: page.getByRole('button', { name: 'Close quick view' }) });
  await quickView.getByRole('button', { name: /Color:/ }).first().click();
  await quickView.getByRole('button', { name: 'M', exact: true }).click();
  await quickView.getByRole('button', { name: /Add to bag/ }).click();
  await expect(quickView).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: 'Shopping bag' })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(1);
});

test('persisted non-USD variant keeps its selected price, subtotal, and Shopify merchandise ID', async ({ page }) => {
  await resetShopifyMock();
  const item = { variantId: REGULAR_VARIANT, shopifyVariantId: REGULAR_VARIANT, productId: MOCK_PRODUCTS[0].id, title: 'CAD priced selection', image: '', price: 41.5, currency: 'CAD', stock: 5, size: 'M', color: 'Black', colorHex: '#000', quantity: 2 };
  await page.addInitScript((cartItem) => localStorage.setItem('cart-storage', JSON.stringify({ state: { items: [cartItem] }, version: 0 })), item);
  await page.route('https://e2e-store.myshopify.com/**', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<h1>Checkout</h1>' }));
  await page.goto('/');
  await page.getByRole('button', { name: 'Open bag' }).click();
  const bag = page.getByRole('dialog', { name: 'Shopping bag' });
  await expect(bag.getByText('CA$83.00')).toHaveCount(2);
  await bag.getByRole('button', { name: 'Continue to secure checkout' }).click();
  await expect(page.getByRole('heading', { name: 'Checkout' })).toBeVisible();
  expect((await recordedCartCreates()).at(-1)?.lines).toEqual([{ merchandiseId: REGULAR_VARIANT, quantity: 2 }]);
});

test('invalid persisted quantity is focused and blocks checkout without a request', async ({ page }) => {
  let checkoutRequests = 0;
  const item = { variantId: REGULAR_VARIANT, shopifyVariantId: REGULAR_VARIANT, productId: MOCK_PRODUCTS[0].id, title: 'Over-limit item', image: '', price: 30, currency: 'USD', stock: 3, size: 'M', color: 'Black', colorHex: '#000', quantity: 4 };
  await page.addInitScript((cartItem) => localStorage.setItem('cart-storage', JSON.stringify({ state: { items: [cartItem] }, version: 0 })), item);
  await page.route('**/api/shopify/cart', (route) => { checkoutRequests += 1; return route.abort(); });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open bag' }).click();
  const bag = page.getByRole('dialog', { name: 'Shopping bag' });
  await expect(bag.getByRole('img', { name: 'Over-limit item' })).toHaveAttribute('src', /logo/);
  await page.getByRole('button', { name: 'Continue to secure checkout' }).click();
  const error = bag.getByRole('alert');
  await expect(error).toContainText('Correct the quantity for Over-limit item before checkout (maximum 3)');
  await expect(error).toBeFocused();
  expect(checkoutRequests).toBe(0);
});

test('PDP and bag quantity controls stop at stock, explain the limit, decrement, and remove', async ({ page }) => {
  const product = MOCK_PRODUCTS[0];
  await page.goto(`/products/${product.handle}`);
  const main = page.locator('main');
  await main.getByRole('button', { name: 'Black', exact: true }).click();
  await main.getByRole('button', { name: 'XL', exact: true }).click();
  const increase = main.getByRole('button', { name: 'Increase quantity' });
  for (let quantity = 1; quantity < 25; quantity += 1) await increase.click();
  await expect(increase).toBeDisabled();
  await expect(main.getByText('Maximum quantity reached (25).')).toBeVisible();
  await main.getByRole('button', { name: /Add to bag/ }).first().click();
  const bag = page.getByRole('dialog', { name: 'Shopping bag' });
  await expect(bag.getByRole('button', { name: 'Increase quantity' })).toBeDisabled();
  await expect(bag.getByText('Maximum quantity reached (25).')).toBeVisible();
  await bag.getByRole('button', { name: 'Decrease quantity' }).click();
  await expect(bag.getByText('Maximum 25 available.')).toBeVisible();
  await bag.getByRole('button', { name: 'Remove item' }).click();
  await expect(bag).toContainText('Your private bag is empty');
});

test('bag enforces the absolute quantity cap of 99', async ({ page }) => {
  const item = { variantId: REGULAR_VARIANT, shopifyVariantId: REGULAR_VARIANT, productId: MOCK_PRODUCTS[3].id, title: 'High-stock item', image: '', price: 12.99, currency: 'USD', size: 'S', color: 'Black', colorHex: '#000', quantity: 99 };
  await page.addInitScript((cartItem) => localStorage.setItem('cart-storage', JSON.stringify({ state: { items: [cartItem] }, version: 0 })), item);
  await page.goto('/');
  await page.getByRole('button', { name: 'Open bag' }).click();
  const bag = page.getByRole('dialog', { name: 'Shopping bag' });
  await expect(bag.getByRole('button', { name: 'Increase quantity' })).toBeDisabled();
  await expect(bag.getByText('Maximum quantity reached (99).')).toBeVisible();
});

test('search renders authored and fallback alt text while empty images use the local fallback without browser errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.route('**/api/catalog', (route) => route.fulfill({ json: { products: [
    { ...MOCK_PRODUCTS[0], id: 'empty-image', title: 'Empty Image Style', images: [], imageAltTexts: [] },
    { ...MOCK_PRODUCTS[1], id: 'authored-alt', title: 'Authored Alt Style', imageAltTexts: ['Merchant-authored lace detail'] },
  ] } }));
  await page.goto('/');
  await page.getByRole('banner').getByRole('button', { name: 'Search', exact: true }).click();
  const search = page.getByRole('dialog', { name: 'Search' });
  await search.getByRole('textbox').fill('Empty Image');
  const result = search.getByRole('link', { name: /Empty Image Style/ }).first();
  await expect(result.getByRole('img')).toHaveAttribute('src', /logo/);
  await expect(result.getByRole('img')).toHaveAttribute('alt', 'Empty Image Style product image');
  await search.getByRole('textbox').fill('Authored Alt');
  await expect(search.getByRole('img', { name: 'Merchant-authored lace detail' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('PDP repeated thumbnails are decorative because their buttons provide the accessible names', async ({ page }) => {
  const product = MOCK_PRODUCTS[0];
  await page.goto(`/products/${product.handle}`);
  const thumbnails = page.locator('main button[aria-label^="Show "]').filter({ has: page.locator('img') });
  await expect(thumbnails).toHaveCount(product.images.length);
  for (const thumbnail of await thumbnails.all()) await expect(thumbnail.locator('img')).toHaveAttribute('alt', '');
});
