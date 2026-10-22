import assert from 'node:assert/strict';
import test from 'node:test';
import { isPublicCollectionHandle, isPublicProductHandle } from '../../src/lib/catalog-visibility';
import { conciseDescription, productionSiteUrlError, safeJsonLd } from '../../src/lib/seo';
import { mapShopifyProduct, normalizeShopifySize } from '../../src/lib/products';

test('catalog visibility keeps products awaiting manual review out of public routes', () => {
  assert.equal(isPublicProductHandle('fishnet-halter-bodystocking'), false);
  assert.equal(isPublicProductHandle('half-cup-underwire-lace-bodysuit-waist-cinching-lingerie'), false);
  assert.equal(isPublicProductHandle('leopard-jacquard-pearl-bodysuit-mesh-lingerie-set'), false);
  assert.equal(isPublicProductHandle('bow-corset-garter-set'), true);
  assert.equal(isPublicCollectionHandle('frontpage'), false);
  assert.equal(isPublicCollectionHandle('all'), true);
});

test('Shopify merchant size labels are preserved and true one-size aliases are normalized', () => {
  assert.deepEqual(['34B', '36B', '1X', 'One Size'].map(normalizeShopifySize), ['34B', '36B', '1X', 'Free Size']);
});

test('Shopify mapper preserves merchant sizes and never treats a color-only title as size', () => {
  const variants = [
    ['1', '34B', 'Black'],
    ['2', '36B', 'Black'],
    ['3', '1X', 'Black'],
    ['4', 'One Size', 'Black'],
  ].map(([id, size, color], index) => ({
    node: { id: `gid://shopify/ProductVariant/${id}`, title: `${size} / ${color}`, sku: null, quantityAvailable: 2, availableForSale: true, selectedOptions: [{ name: 'Size', value: size }, { name: 'Color', value: color }], price: { amount: String(24 + index), currencyCode: 'CAD' }, image: null },
  }));
  const base = {
    id: 'gid://shopify/Product/1', handle: 'mapped-product', title: 'Mapped product', description: '', productType: 'lingerie', vendor: 'Self Love', createdAt: '2024-01-01T00:00:00Z', updatedAt: '2024-01-01T00:00:00Z', priceRange: { minVariantPrice: { amount: '24.00', currencyCode: 'CAD' } }, compareAtPriceRange: { minVariantPrice: { amount: '0', currencyCode: 'CAD' } }, images: { edges: [] }, tags: [], variants: { edges: variants },
  };
  const mapped = mapShopifyProduct(base);
  assert.deepEqual(mapped.variants.map((variant) => variant.size), ['34B', '36B', '1X', 'Free Size']);
  assert.deepEqual(mapped.variants.map((variant) => [variant.id, variant.price, variant.currency]), [
    ['gid://shopify/ProductVariant/1', 24, 'CAD'],
    ['gid://shopify/ProductVariant/2', 25, 'CAD'],
    ['gid://shopify/ProductVariant/3', 26, 'CAD'],
    ['gid://shopify/ProductVariant/4', 27, 'CAD'],
  ]);

  const colorOnly = mapShopifyProduct({ ...base, variants: { edges: [{ node: { ...variants[0].node, title: 'Black', selectedOptions: [{ name: 'Color', value: 'Black' }] } }] } });
  assert.equal(colorOnly.variants[0].size, 'Free Size');
});

test('production storefront URLs fail closed while preview, development and isolated E2E remain local-safe', () => {
  assert.match(productionSiteUrlError(undefined, { NODE_ENV: 'production' }) || '', /required/);
  assert.match(productionSiteUrlError('http://localhost:3000', { VERCEL_ENV: 'production' }) || '', /public HTTPS/);
  assert.equal(productionSiteUrlError('https://shop.example.com', { NODE_ENV: 'production' }), undefined);
  assert.equal(productionSiteUrlError(undefined, { NODE_ENV: 'production', VERCEL_ENV: 'preview' }), undefined);
  assert.equal(productionSiteUrlError(undefined, { NODE_ENV: 'development' }), undefined);
  assert.equal(productionSiteUrlError(undefined, { NODE_ENV: 'production', E2E_SHOPIFY_STOREFRONT_URL: 'http://127.0.0.1:3199' }), undefined);
});

test('SEO text is plain, bounded and safe inside JSON-LD script tags', () => {
  const description = conciseDescription('<p>A carefully selected <strong>style</strong>.</p>');
  assert.equal(description, 'A carefully selected style.');
  assert.ok(description.length <= 160);
  assert.equal(safeJsonLd({ value: '</script><script>alert(1)</script>' }).includes('<'), false);
});
