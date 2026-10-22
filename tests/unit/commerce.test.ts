import assert from 'node:assert/strict';
import test from 'node:test';
import { cartTotalsByCurrency, PRODUCT_IMAGE_FALLBACK, productImage, productImageAlt } from '../../src/lib/product-display';
import { useCartStore } from '../../src/store/cart';

const item = {
  variantId: 'variant-1', productId: 'product-1', title: 'Style', image: '', price: 12,
  currency: 'CAD', stock: 3, size: 'M', color: 'Black', colorHex: '#000', quantity: 1,
};

test('cart quantity operations enforce stock and 99 caps while removal still works', () => {
  useCartStore.setState({ items: [], isOpen: false });
  useCartStore.getState().addItem({ ...item, quantity: 99 });
  assert.equal(useCartStore.getState().items[0].quantity, 3);
  useCartStore.getState().updateQuantity(item.variantId, 100);
  assert.equal(useCartStore.getState().items[0].quantity, 3);
  useCartStore.getState().updateQuantity(item.variantId, 0);
  assert.equal(useCartStore.getState().items.length, 0);

  useCartStore.getState().addItem({ ...item, variantId: 'stockless', stock: undefined, quantity: 1 });
  useCartStore.getState().updateQuantity('stockless', 100);
  assert.equal(useCartStore.getState().items[0].quantity, 99);
});

test('cart totals keep currencies separate', () => {
  assert.deepEqual(cartTotalsByCurrency([
    { price: 12, quantity: 2, currency: 'CAD' },
    { price: 10, quantity: 1, currency: 'USD' },
    { price: 3, quantity: 1, currency: 'CAD' },
  ]), { CAD: 27, USD: 10 });
});

test('empty product images and alt text use stable accessible fallbacks', () => {
  assert.equal(productImage({ images: [] }), PRODUCT_IMAGE_FALLBACK);
  assert.equal(productImageAlt({ title: 'Lace style', imageAltTexts: [] }), 'Lace style product image');
  assert.equal(productImageAlt({ title: 'Lace style', imageAltTexts: ['Merchant authored alt'] }), 'Merchant authored alt');
});
