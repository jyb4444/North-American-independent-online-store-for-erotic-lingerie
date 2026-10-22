STATUS: FAIL

# PM Review — Round 3 (Final)

Date: 2026-10-22

The third remediation pass resolves the remaining implementation defects identified in round two: Size now has valid fieldset/legend structure, reduced-motion transitions are immediate on the reviewed overlays, collection color selections use the specified black/white state, and browser coverage now exercises focus wrapping, size-first invalid combinations, quantity caps, and combined collection filters. Lint, unit tests, type-check, Playwright discovery, and the webpack production build pass. Three THIS ROUND items still fail their explicit acceptance checks because the required render/integration fixtures do not cover all named surfaces.

## THIS ROUND acceptance review

| ID | Result | Evidence |
|---|---|---|
| B-001 | PASS | `normalizeShopifySize` preserves trimmed merchant labels and normalizes only true one-size aliases (`src/lib/products.ts:122-127`); the mapper retains distinct per-variant prices/currencies (`src/lib/products.ts:169-184`). Both the direct and mapper fixtures for `34B`, `36B`, `1X`, and `One Size` pass (`tests/unit/seo.test.ts:16-43`). |
| B-002 | PASS | PDP resolution emits a variant only for an exact in-stock size/color combination (`src/components/product/VariantSelector.tsx:32-59`), and Quick View applies the same rule (`src/components/ui/QuickViewModal.tsx:52-83`). The browser case covers size-first incompatible choices on both surfaces, Fit Advisor synchronization, matching disabled CTA state, and an unchanged empty bag (`tests/e2e/remediation.spec.ts:124-155`). |
| B-003 | FAIL | PDP and Quick View correctly display/store selected variant price and currency (`src/app/(shop)/products/[handle]/ProductPageClient.tsx:67-110,165-168`; `src/components/ui/QuickViewModal.tsx:86-109,184-192`), and the bag formats line/subtotal currency (`src/components/cart/CartDrawer.tsx:519-524,619-625`). The only browser case injects an already-persisted CAD line directly into local storage (`tests/e2e/remediation.spec.ts:171-182`); it does not provide the required two-price, non-USD product fixture or prove selection/display through PDP and Quick View before the bag and checkout merchandise-ID assertions. |
| B-004 | PASS | Checkout rejects partial item resolution before Shopify cart creation (`src/app/api/shopify/cart/route.ts:63-81`), and the API test asserts a 422 response plus zero cart creations (`tests/api/gift-card.spec.ts:159-172`). |
| B-008 | PASS | Root layout no longer renders the unsupported promotion (`src/app/layout.tsx:73-86`), signup metadata contains no reservation flag (`src/app/(account)/login/page.tsx:52-63`), and the public regression test verifies the offer is absent (`tests/e2e/fixes.spec.ts:134-142`). |
| UX-001 | PASS | The shared hook traps both Tab directions, restores focus, and safely coordinates scroll locking (`src/components/ui/useAccessibleDialog.ts:15-60`). Search, Size Guide, Quick View, Cart, and the collection sheet use labelled dialog semantics and zero-duration reduced-motion transitions; the browser cases verify initial focus, both wrap endpoints, backdrop close, focus return, body lock, reduced motion, and Quick View-to-bag single-overlay handoff (`tests/e2e/remediation.spec.ts:8-78,157-169`). Global focus/reduced-motion rules are present (`src/app/globals.css:3-21`). |
| B-005 | PASS | New and updated cart lines clamp to known stock/99 (`src/store/cart.ts:43-78`); PDP and bag controls expose limits (`src/app/(shop)/products/[handle]/ProductPageClient.tsx:216-223`; `src/components/cart/CartDrawer.tsx:497-535`), and checkout focuses an actionable error for invalid persisted quantities (`src/components/cart/CartDrawer.tsx:41-51,87-96`). Browser coverage verifies stock caps, decrement/removal, the 99 cap, and no request for an invalid persisted line (`tests/e2e/remediation.spec.ts:185-229`). |
| B-006 | PASS | Bag recommendations only navigate to a product choice flow and never add a variant directly (`src/components/cart/CartDrawer.tsx:573-607`). |
| B-007 | FAIL | Shared fallbacks are correctly used by Product Card, Search, Quick View, PDP gallery, and bag (`src/lib/product-display.ts:3-10`; `src/components/product/ProductCard.tsx:35-43`; `src/components/ui/SearchModal.tsx:95-100`; `src/components/ui/QuickViewModal.tsx:145-151`; `src/components/product/ProductGallery.tsx:22-25,77-84`; `src/components/cart/CartDrawer.tsx:463-467`). The required empty-image catalog fixture is still incomplete: the new rendered fixture exercises Search only (`tests/e2e/remediation.spec.ts:231-248`), while the separate persisted-cart case covers bag fallback (`tests/e2e/remediation.spec.ts:185-198`). It does not render the same `images: []` fixture through collection, Quick View, and PDP or assert no browser errors across all five named surfaces. |
| B-009 | PASS | Footer success is gated on `response.ok`, errors retain input, and pending/error/success states are accessible (`src/components/layout/Footer.tsx:13-60`). The 500/retry/200 browser case passes discovery (`tests/e2e/remediation.spec.ts:106-122`). |
| F-001 | PASS | Shipping metadata and body consistently describe hosted checkout, variable shipping/tax, returns, contact, and tracking without unsupported packaging or billing guarantees (`src/app/pages/shipping/layout.tsx:3-9`; `src/app/pages/shipping/page.tsx:10-29`). Cart copy is consistent (`src/components/cart/CartDrawer.tsx:684-688`). |
| SEO-001 | PASS | Any non-preview, non-E2E production environment requires a valid public HTTPS URL (`src/lib/seo.ts:7-24`), and the unit matrix covers Vercel production, ordinary production, preview, development, and isolated E2E (`tests/unit/seo.test.ts:45-51`). |
| UX-002 | PASS | Color/size groups have direct fieldset legends, named 44px controls, exact-combination status, synchronized Fit Advisor state, selected price/CTA copy, quantity limits, and verified trust links (`src/components/product/VariantSelector.tsx:111-192`; `src/app/(shop)/products/[handle]/ProductPageClient.tsx:99-111,210-253,261-295`). Merchant-specific labels are explicitly excluded from the general conversion chart (`src/components/ui/SizeGuideContent.tsx:10-16,63-65`). The size-first/Fit Advisor browser case verifies incomplete choices leave both PDP CTAs disabled and the bag empty (`tests/e2e/remediation.spec.ts:124-155`). |
| UX-003 | PASS | Collection filters derive from in-stock catalog variants and require one exact variant for combined size/color matches (`src/app/(shop)/collections/[handle]/CollectionPageClient.tsx:42-76`); desktop and mobile controls include selected black/white state, chips, announced counts, sort persistence, and zero-result recovery (`src/app/(shop)/collections/[handle]/CollectionPageClient.tsx:87-150`). Desktop and mobile browser cases cover the required combined merchant size/color flow (`tests/e2e/remediation.spec.ts:80-104`; `tests/e2e/mobile.spec.ts:30-52`), and cards persistently summarize in-stock options (`src/components/product/ProductCard.tsx:17-19,119-135`). |
| SEO-002 | FAIL | Product Card and Search correctly call the shared merchant-alt/fallback helper, and PDP thumbnail images are decorative within labelled buttons (`src/components/product/ProductCard.tsx:35-43`; `src/components/ui/SearchModal.tsx:95-100`; `src/components/product/ProductGallery.tsx:122-137`). Search authored/fallback alt and decorative PDP thumbnails now have browser assertions (`tests/e2e/remediation.spec.ts:231-256`), but the acceptance check explicitly requires a Product Card render test as well; the remaining Product Card evidence is helper-only (`tests/unit/commerce.test.ts:33-37`) and does not render that component. |

## Build and test results

| Check | Result | Notes |
|---|---|---|
| `npm run lint` | PASS | Exit 0. |
| `npm run test:unit` | PASS | 14/14 tests passed. |
| `npx tsc --noEmit` | PASS | Exit 0. |
| `NEXT_PUBLIC_SITE_URL=https://example.com npx next build --webpack` | PASS | Production compile, route type generation, and all 46 static pages completed. No environment file was changed. |
| `NEXT_PUBLIC_SITE_URL=https://example.com npm run build` | BLOCKED | Turbopack/PostCSS attempted to create a process bound to a local port and failed with sandbox `EPERM`. The webpack production build passed. |
| `npx playwright test --list` | PASS | 238 tests discovered. |
| `npx playwright test tests/e2e/remediation.spec.ts --project=e2e-chrome` | BLOCKED | The Playwright web server could not create TSX's IPC/listen endpoint (`EPERM`) before test execution. |
| `npm run test:migrations` | BLOCKED | The sandbox cannot access the Docker socket. |
| `git diff --check` | PASS | No whitespace errors. |

## Remaining concrete fixes after the final review round

1. Complete B-003's exact acceptance fixture: render a product with at least two differently priced variants in a non-USD currency, select the higher-priced variant on PDP and Quick View, and assert the selected display, stored bag line, subtotal, and unchanged Shopify merchandise ID at checkout.
2. Complete B-007's empty-media fixture across collection Product Card, Search, Quick View, PDP, and bag. Assert the local fallback source, meaningful fallback alt, purchasability, and zero console/page errors on every named surface.
3. Complete SEO-002's Product Card render coverage for merchant-authored alt and empty/null fallback. Keep the existing Search and decorative-thumbnail assertions.

Because this is review round 3 of 3, these failures remain documented for the next run rather than triggering another remediation cycle.
