# Developer Changelog

## 2026-10-22 — THIS ROUND

- **B-001** — `src/types/index.ts`, `src/lib/products.ts`, `tests/unit/seo.test.ts`: preserved trimmed merchant size labels and normalized only true one-size aliases.
- **B-002** — `src/components/product/VariantSelector.tsx`, `src/components/ui/QuickViewModal.tsx`, `src/app/(shop)/products/[handle]/ProductPageClient.tsx`: only emit in-stock exact size/color variants; Fit Advisor now recommends into the selector without bypassing color or stock.
- **B-003** — `src/lib/product-display.ts`, `src/types/index.ts`, PDP, Quick View, Product Card, Search, Cart: selected variant price/currency now persists and uses locale currency formatting; old carts safely default to USD.
- **B-004** — `src/app/api/shopify/cart/route.ts`, `tests/api/gift-card.spec.ts`: checkout is all-or-nothing and returns actionable 422 copy before Shopify cart creation if any line is unresolved.
- **B-005** — `src/store/cart.ts`, PDP, Cart: quantity is capped at 99 and known inventory; controls expose disabled limit states and the API still rejects invalid persisted quantities.
- **B-006** — `src/components/cart/CartDrawer.tsx`: recommendation cards now link to `Choose options` instead of adding an arbitrary first variant.
- **B-007** — `src/lib/product-display.ts`, Product Card, Product Gallery, Search, Quick View, Cart: missing product media uses the local logo fallback with meaningful alt text.
- **B-008** — `src/app/layout.tsx`, `src/app/(account)/login/page.tsx`, `tests/e2e/fixes.spec.ts`: removed the unsupported first-free popup entry point and reservation metadata.
- **B-009** — `src/components/layout/Footer.tsx`: newsletter success requires an OK response; failure preserves input, announces an error, and supports retry.
- **F-001** — shipping page/layout and Cart: replaced pre-launch and unsupported billing/packaging claims with accurate hosted-checkout, shipping/tax, returns, contact, and tracking guidance.
- **SEO-001** — `src/lib/seo.ts`, `tests/unit/seo.test.ts`: non-Vercel production now also requires a public HTTPS site URL, while preview/development/isolated E2E remain supported.
- **SEO-002** — `src/lib/product-display.ts`, Product Card, Search, Quick View: discovery images use merchant alt text with a concise title fallback.
- **UX-001** — `src/components/ui/useAccessibleDialog.ts`, global CSS, Search, Quick View, Size Guide, Cart, Header: added focus trap/return, Escape close, scroll lock, labelled 44px close controls, modal semantics, global focus-visible and reduced-motion styles, and expanded-state attributes.
- **UX-002** — Variant Selector, PDP, Size Guide: added fieldset/legend semantics, named 44px controls, live option status, synchronized price/CTA copy, merchant-label guidance, quantity limits, and verified trust links.
- **UX-003** — Collection client and Product Card: added catalog-derived in-stock, size, color and price filters, native sort, active state/clear action, announced result count, filter-specific empty state, and persistent availability summaries.

### Verification

- `npm run lint`: pass.
- `npx tsc --noEmit`: pass before Next generated route types; after the build attempt, generated `.next/types` exposes a pre-existing invalid `FAQS` page export in `src/app/pages/faq/page.tsx`.
- `npm run test:unit`: pass, 10/10.
- `npm run build`: Turbopack cannot bind its internal local port in this sandbox. `npx next build --webpack` compiles successfully, then stops on the same pre-existing `FAQS` page-export type error.
- `npm run test:migrations`: blocked because this sandbox cannot access the Docker socket. Playwright/API suites require that same local Docker/Supabase stack and were not run.

### Skipped

- No THIS ROUND backlog item was intentionally skipped. Full Docker-backed integration verification was unavailable for the reasons above.

## 2026-10-22 — Review remediation round 2

- **UX-001** — `src/components/cart/CartDrawer.tsx`, `src/components/ui/QuickViewModal.tsx`, `src/components/ui/SearchModal.tsx`, `src/components/ui/SizeGuideModal.tsx`, `src/components/ui/useAccessibleDialog.ts`, `tests/e2e/remediation.spec.ts`: moved the cart focus-trap ref from the backdrop to the actual dialog; made nested scroll locking safe; coordinated Quick View closure before the bag takes focus; enlarged and named media dots; added reduced-motion overlay behavior and keyboard/focus-return coverage.
- **UX-003 / B-007 / SEO-002** — `src/app/(shop)/collections/[handle]/CollectionPageClient.tsx`, `tests/e2e/remediation.spec.ts`, `tests/e2e/mobile.spec.ts`, `tests/unit/commerce.test.ts`: replaced the inline mobile/tablet filter grid with a labelled, focus-managed bottom sheet through `<lg`; added result CTA/clear footer, named color swatches, currency-labelled price fields, exact size+color matching, and desktop/mobile/empty-image/alt fallback coverage.
- **B-002 / UX-002** — `src/components/product/VariantSelector.tsx`, `src/app/(shop)/products/[handle]/ProductPageClient.tsx`, `src/components/product/ProductGallery.tsx`: made unavailable size choices truly disabled with separate named restock actions, exposed incomplete/unavailable/available selection state to CTA copy, added a visible `Adding…` state and safe-area padding, and led model copy with the worn size.
- **B-001** — `src/lib/products.ts`, `tests/unit/seo.test.ts`: color-only Shopify variants now map to `Free Size` instead of treating the variant title as a size; added a mapper-level fixture covering `34B`, `36B`, `1X`, `One Size`, and color-only data.
- **B-003 / B-005** — `src/lib/product-display.ts`, `src/store/cart.ts`, `src/components/cart/CartDrawer.tsx`, `src/app/(shop)/products/[handle]/ProductPageClient.tsx`, `tests/unit/commerce.test.ts`: split mixed-currency subtotals by currency, clamped new and updated cart lines to inventory/99, added announced quantity-limit descriptions, and added pre-checkout correction feedback for invalid persisted quantities.
- **B-009** — `tests/e2e/remediation.spec.ts`: added 500/retry/200 newsletter coverage, including retained input and announced states.
- **Build gate** — `src/app/pages/faq/page.tsx`: made `FAQS` module-private so the Next 16 page module exports only supported fields.

### Verification

- `npm run lint`: pass.
- `npm run test:unit`: pass, 14/14.
- `npx tsc --noEmit`: pass.
- `npx next build --webpack`: expected configuration stop when `NEXT_PUBLIC_SITE_URL` is absent; pass with a command-scoped `NEXT_PUBLIC_SITE_URL=https://example.com` placeholder (no environment file changed).
- `npm run build`: blocked by the sandbox when Turbopack/PostCSS attempts to bind an internal port (`Operation not permitted`); the webpack production build above verifies the application build path.
- `npx playwright test --list`: pass, 231 tests discovered, including the new remediation cases.
- Targeted Playwright execution: blocked before tests because the sandbox denies TSX's IPC/listen endpoint (`EPERM`).
- `git diff --check`: pass.

### Remaining limitations

- Browser coverage was added for the review's overlay, collection, newsletter, and empty-image regressions, but could not execute in this sandbox. Docker-backed migration/API suites remain unavailable here.

## 2026-10-22 — Review remediation round 3

- **B-002 / UX-002** — `src/components/product/VariantSelector.tsx`, `tests/e2e/remediation.spec.ts`: made the Size `legend` a direct `fieldset` child; added size-first incompatible-color coverage on PDP and Quick View, visible Fit Advisor size synchronization, live status, matching desktop/mobile CTA disabled states, and empty-bag verification.
- **B-003** — `tests/e2e/remediation.spec.ts`: added a persisted non-USD, differently priced line integration case covering formatted line/subtotal values and the unchanged Shopify merchandise ID sent to checkout.
- **UX-001** — `src/components/ui/SearchModal.tsx`, `src/components/ui/QuickViewModal.tsx`, `src/components/ui/SizeGuideModal.tsx`, `src/components/cart/CartDrawer.tsx`, `src/app/(shop)/collections/[handle]/CollectionPageClient.tsx`, `tests/e2e/remediation.spec.ts`: made every overlay backdrop transition immediate under reduced motion; expanded browser checks to both Tab-loop endpoints, backdrop close, scroll lock, trigger focus restoration, reduced-motion animation duration, and Quick View-to-bag single-overlay handoff.
- **B-005** — `tests/e2e/remediation.spec.ts`: added PDP and bag stock-cap UI coverage, the bag's absolute 99 cap, disabled limit descriptions, decrement/removal, and a focused invalid-persisted-quantity error that proves checkout is not requested.
- **B-007 / SEO-002** — `tests/e2e/remediation.spec.ts`: added rendered Search coverage for merchant-authored alt, empty/null fallback alt and local fallback source, bag fallback rendering, browser errors, and decorative PDP thumbnail alt behavior.
- **UX-003** — `src/app/(shop)/collections/[handle]/CollectionPageClient.tsx`, `tests/e2e/remediation.spec.ts`, `tests/e2e/mobile.spec.ts`: corrected selected color controls to black fill/white text; added desktop/mobile combined size+color filtering, count announcements, individual chip removal, sort persistence, clear-all, and zero-result recovery coverage.

### Verification

- `npm run lint`: pass.
- `npm run test:unit`: pass, 14/14.
- `npx tsc --noEmit`: pass.
- `NEXT_PUBLIC_SITE_URL=https://example.com npx next build --webpack`: pass, including all 46 static pages.
- `npx playwright test --list`: pass, 238 tests discovered.
- `git diff --check`: pass.
- `NEXT_PUBLIC_SITE_URL=https://example.com npm run build`: blocked when Turbopack/PostCSS attempts to bind an internal process port (`EPERM`); the webpack production build passes.
- Targeted remediation Playwright execution: blocked before tests because the sandbox denies TSX's IPC/listen endpoint (`EPERM`).
- `npm run test:migrations`: blocked because the sandbox cannot access the Docker socket.

### Skipped

- No remaining concrete production fix was intentionally skipped. Runtime browser and migration execution remain constrained by sandbox process/socket permissions; their suites compile and are discoverable.

## 2026-10-22 — Local-suite remediation

- **B-101** — `src/components/layout/Header.tsx`: restored the signed-in user's display name to the account-menu button's accessible name while retaining its menu purpose, `aria-expanded`, and `aria-controls`; sign-out and bag clearing are unchanged.
- **B-102** — `src/app/api/shopify/cart/route.ts`: direct cart lines now validate every merchandise ID and 1–99 quantity before Shopify resolution. Malformed client input returns 400 without cart creation; 422 remains reserved for syntactically valid but unavailable commerce state.
- **B-103** — `tests/e2e/fixtures.ts`, `tests/e2e/remediation.spec.ts`: made Search matching exact, scoped newsletter and bag alerts to their owning regions, located decorative empty-alt thumbnails structurally, and added a test-local allowlist for exactly the intentional newsletter 500 response/console error. Unrelated console errors, page errors, and local 5xx responses still fail tests.
- **B-104** — `tests/e2e/remediation.spec.ts`: corrected the desktop unavailable-variant assertion to expect its one visible disabled CTA. The application was not changed because the second CTA is intentionally `md:hidden` for the existing mobile sticky action, which remains covered by the mobile suite.
- **B-105** — `tests/e2e/shopping.spec.ts`: updated legacy shopping tests to drive the labelled native sort select, assert the disabled `Choose options` CTA, and open/close the named `Size Guide` dialog directly.
- **B-106** — `tests/e2e/orders.spec.ts`: the successful return test now waits for the durable post-refresh `Return Started` panel and request link before preserving its database, navigation, and cancellation checks.

### Verification

- `npm run lint`: pass.
- `npx tsc --noEmit`: pass.
- `npm run test:unit`: pass, 14/14.
- `VERCEL_ENV=preview npx next build --webpack`: pass, including all 46 static pages.
- `npm run build`: blocked by the sandbox when Turbopack/PostCSS attempts to bind an internal port (`Operation not permitted`); the documented webpack build path above passes.
- Playwright execution was not run, per the run constraint that E2E cannot execute in this sandbox. The owner should rerun `tests/api/gift-card.spec.ts`, `tests/e2e/account.spec.ts`, `tests/e2e/remediation.spec.ts`, `tests/e2e/shopping.spec.ts`, and `tests/e2e/orders.spec.ts` locally, then the full suite.

### Skipped

- No THIS ROUND item was skipped. Only local browser execution remains for the owner environment.

## 2026-10-22 — Search backdrop remediation

- **B-107** — `src/components/layout/Header.tsx`: kept the desktop Search trigger and `searchOpen` ownership unchanged, and moved the existing `SearchModal` from inside the sticky, backdrop-filtered header to the fragment sibling immediately after `</header>`. This lets the existing fixed backdrop cover the viewport so a real backdrop click can close Search and run the existing scroll-lock cleanup and opener-focus restoration.

### Verification

- `npm run lint`: pass.
- `npx tsc --noEmit`: pass.
- `npm run test:unit`: pass, 14/14.
- `npm run build`: blocked by the sandbox when Turbopack/PostCSS attempts to bind an internal port (`Operation not permitted`).
- `VERCEL_ENV=preview npx next build --webpack`: pass, including all 46 static pages.
- `git diff -- src/components/layout/Header.tsx`: confirms one unchanged desktop Search trigger and one `SearchModal` immediately after `</header>`; `SearchModal.tsx`, `useAccessibleDialog.ts`, `MobileBottomNav.tsx`, and `tests/e2e/remediation.spec.ts` remain unchanged this round.
- Per the run constraint, E2E was not executed in the sandbox. The owner must rerun exactly `npx playwright test tests/e2e/remediation.spec.ts --project=e2e-chrome` locally.

### Skipped

- No THIS ROUND item was skipped.
