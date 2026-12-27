import assert from 'node:assert/strict';
import test from 'node:test';
import { useCartStore } from '../../src/store/cart';
import type { CartItem } from '../../src/types';

const item = (variantId: string, quantity: number) => ({
  variantId, quantity, productId: 'p', title: variantId, image: '', price: 10, size: 'M', color: 'Black', colorHex: '#000',
}) as CartItem;

test('a paid checkout removes only what was bought', () => {
  const store = useCartStore;
  store.setState({
    items: [item('bought', 1), item('more', 3), item('later', 1)],
    pendingCheckout: { cartId: 'c', startedAt: 0, lines: [{ variantId: 'bought', quantity: 1 }, { variantId: 'more', quantity: 2 }] },
  });
  store.getState().completeCheckout();
  assert.deepEqual(store.getState().items.map((i) => [i.variantId, i.quantity]), [['more', 1], ['later', 1]]);
  assert.equal(store.getState().pendingCheckout, null);
});

test('a checkout started before lines were recorded still empties the bag', () => {
  useCartStore.setState({ items: [item('a', 1)], pendingCheckout: { cartId: 'c', startedAt: 0 } });
  useCartStore.getState().completeCheckout();
  assert.deepEqual(useCartStore.getState().items, []);
});
