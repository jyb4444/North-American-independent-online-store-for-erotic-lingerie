import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import type { CaptureResult } from 'posthog-js';
import { ANALYTICS_PRIVACY_OPTIONS, sanitizeAnalyticsEvent } from '../../src/lib/analytics';
import { remainingReturnQuantities } from '../../src/lib/returns';
import type { Product } from '../../src/types';

process.env.NEXT_PUBLIC_SUPABASE_URL ??= 'http://127.0.0.1:1';
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??= 'unit-test';
Object.assign(globalThis, { React }); // tsx compiles the components' JSX to React.createElement

async function quickViewHtml(colors: string[]) {
  const loaded = await import('../../src/components/ui/QuickViewModal');
  const QuickViewModal = ((loaded.default as unknown as { default?: typeof loaded.default }).default ?? loaded.default);
  const product = {
    id: 'p', handle: 'h', title: 'Test Bodysuit', description: '', price: 39, currency: 'USD', images: ['/logo.png'],
    category: 'bodysuit', tags: [], rating: 0, reviewCount: 0,
    variants: colors.map((color, index) => ({ id: `v${index}`, size: 'M', color, colorHex: '#000', stock: 5, sku: `s${index}` })),
  } as unknown as Product;
  return renderToStaticMarkup(React.createElement(
    AppRouterContext.Provider, { value: {} as never },
    React.createElement(QuickViewModal, { product, onClose() {} }),
  ));
}

test('quick view shows title and price for a product without colour options', async () => {
  const single = await quickViewHtml(['Default']);
  assert.match(single, /<h2 id="quick-view-title"[^>]*>Test Bodysuit</);
  assert.match(single, /\$39/);
  assert.doesNotMatch(single, /Color: Default/);
  const multiple = await quickViewHtml(['Red', 'Black']);
  assert.match(multiple, /<h2 id="quick-view-title"[^>]*>Test Bodysuit</);
  assert.match(multiple, /Color: Red/);
});

test('return quantities are held by open and refunded requests only', () => {
  const items = [{ id: 'a', quantity: 3 }, { id: 'b', quantity: 1 }];
  const request = (status: string, title = '') => ({
    status, items: [{ orderItemId: 'a', quantity: 1 }], events: title ? [{ event_type: 'merchant_update', title }] : [],
  });
  assert.equal(remainingReturnQuantities(items, [request('submitted'), request('refunded')]).get('a'), 1);
  assert.equal(remainingReturnQuantities(items, [request('rejected'), request('closed')]).get('a'), 3);
  assert.equal(remainingReturnQuantities(items, [request('closed', 'Request refunded')]).get('a'), 2);
  assert.equal(remainingReturnQuantities(items, [request('submitted')]).get('b'), 1);
});

test('analytics events carry no product address, tracking token or page title', () => {
  const event = {
    uuid: 'u', event: '$pageview',
    properties: {
      title: 'Black Lace Thong', path: '/products/:product', $lib: 'web', $referrer: '$direct',
      $current_url: 'https://shop.test/products/black-lace-thong?size=M', $pathname: '/track/SECRET',
      $session_entry_url: 'https://shop.test/track/SECRET#x', $session_entry_pathname: '/products/black-lace-thong',
    },
    $set_once: { $initial_current_url: 'https://shop.test/products/black-lace-thong' },
  } as unknown as CaptureResult;
  const result = sanitizeAnalyticsEvent(event)!;
  assert.doesNotMatch(JSON.stringify(result), /black-lace|Black Lace|SECRET|size=M/);
  assert.equal(result.properties.$current_url, 'https://shop.test/products/:product');
  assert.equal(result.properties.$pathname, '/track/:token');
  assert.equal(result.properties.$referrer, '$direct');
  assert.equal(ANALYTICS_PRIVACY_OPTIONS.autocapture, false);
  assert.equal(ANALYTICS_PRIVACY_OPTIONS.disable_session_recording, true);
});
