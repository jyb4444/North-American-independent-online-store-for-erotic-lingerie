/** Mobile layout (runs in the e2e-mobile project: Pixel 7 viewport, touch). */
import { MOCK_PRODUCTS } from '@/mock/products';
import { expect, test } from './fixtures';

for (const path of ['/', '/collections/all', `/products/${MOCK_PRODUCTS[0].handle}`, '/pages/contact', '/login', '/track']) {
  test(`${path} has no horizontal scrolling`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, 'pixels of horizontal overflow').toBeLessThanOrEqual(1);
  });
}

test('the bottom navigation opens the bag', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Bag', exact: true }).click();
  await expect(page.getByText('Your private bag is empty')).toBeVisible();
});

test('the product page sticky bar adds to bag', async ({ page }) => {
  const product = MOCK_PRODUCTS[0];
  await page.goto(`/products/${product.handle}`);
  const main = page.locator('main');
  await main.getByRole('button', { name: 'Black', exact: true }).click();
  await main.getByRole('button', { name: 'M', exact: true }).click();
  await main.getByRole('button', { name: /Add to bag/ }).last().click();
  await expect(page.getByRole('button', { name: 'Continue to secure checkout' })).toBeVisible();
});

test('collection filter sheet combines merchant size and color, announces results, removes chips, and clears a zero-result state', async ({ page }) => {
  await page.goto('/collections/all');
  const trigger = page.getByRole('button', { name: /^Filter/ });
  await trigger.click();
  const sheet = page.getByRole('dialog', { name: 'Filter products' });
  await expect(sheet.getByRole('button', { name: 'Close filters' })).toBeFocused();
  await sheet.getByLabel('Size').selectOption('M');
  await sheet.getByRole('button', { name: 'Black', exact: true }).click();
  await expect(sheet.getByRole('button', { name: 'Black', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(sheet.getByRole('button', { name: /Show [1-9]\d* pieces/ })).toBeVisible();
  await sheet.getByRole('button', { name: /Show [1-9]\d* pieces/ }).click();
  await expect(page.locator('p[aria-live="polite"]').first()).toHaveText(/[1-9]\d* pieces/);
  await page.getByRole('button', { name: /^Sort products:/ }).click();
  await page.getByRole('option', { name: 'Price: High to Low' }).click();
  await page.getByRole('button', { name: 'Remove Size: M filter' }).click();
  await page.getByRole('button', { name: 'Remove Color: Black filter' }).click();
  await trigger.click();
  await sheet.getByLabel(/Minimum price in/).fill('999999');
  await expect(sheet.getByRole('button', { name: 'Show 0 pieces' })).toBeVisible();
  await sheet.getByRole('button', { name: 'Clear all', exact: true }).click();
  await expect(sheet.getByRole('button', { name: /Show [1-9]\d* pieces/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});
