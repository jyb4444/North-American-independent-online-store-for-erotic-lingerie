# Project Map

PM remediation audit: 2026-10-22

Authority: `.ai-team/TASK.md`

Project posture: improve the existing storefront; do not rebuild it. This run is only for making the local test suite green.

## Current run

The previous AI-team run implemented its storefront backlog and added remediation coverage. The owner then ran the full Playwright suite locally. `.ai-team/LOCAL_TEST_RESULTS.txt` is the evidence source for this run; its final summary is **222 passed, 12 failed, 4 skipped**, despite `.ai-team/TASK.md` summarizing **223 passed, 11 failed**. Eleven failures match the owner's named categories. The twelfth is a successful return request whose transient form-local success message is unmounted by `router.refresh()` before the test observes it; the resulting page already displays the durable RMA state.

No broad functionality, SEO, compliance, or UX re-audit is authorized. The second PM pass reviewed `.ai-team/UX_AUDIT.md` and `.ai-team/DESIGN_SPEC.md`; both explicitly preserve prior-run recommendations as deferred and authorize no new UX work. Their current-behavior guidance is used only to keep B-101–B-106 from regressing intentional accessible UI.

## Product and stack

Self Love is an English-language intimate-apparel storefront built with Next.js 16.2.7 App Router, React 19.2.4, TypeScript 5.9.3, and Tailwind CSS 4. Framer Motion and Embla provide motion/carousels; Lucide provides icons. Shopify supplies catalog, cart/checkout, and gift-card behavior. Supabase supplies authentication and operational customer data. The client bag is persisted with Zustand. Resend, PostHog, and optional Hugging Face integration support email, analytics, and fit previews.

The repository-level `AGENTS.md` warns that this Next.js version has breaking changes. Any application-code change must be checked against the relevant installed guide under `node_modules/next/dist/docs/`; PM did not edit application code.

## Run, build, and test

| Purpose | Command | Current evidence |
|---|---|---|
| Development | `npm run dev` | README default is `http://localhost:3000`; Playwright uses 3100. |
| Lint | `npm run lint` | PASS in this PM pass. |
| Type-check | `npx tsc --noEmit` | PASS in this PM pass. |
| Unit tests | `npm run test:unit` | PASS, 14/14 in this PM pass. |
| Production build | `npm run build` | Not run by PM; required after implementation. |
| Full E2E/API | `npm run test:e2e` | Cannot run in the sandbox per owner. Latest local result: 222 passed, 12 failed, 4 skipped. |
| API-only | `npm run test:api` | Uses the Playwright/local-service harness. |
| Security | `npm run test:security` | Strict form: `npm run test:security:strict`. |
| Migration verification | `npm run test:migrations` | Python verifier against isolated local database states. |

The owner should rerun these exact files locally after remediation:

- `tests/api/gift-card.spec.ts`
- `tests/e2e/account.spec.ts`
- `tests/e2e/remediation.spec.ts`
- `tests/e2e/shopping.spec.ts`
- `tests/e2e/orders.spec.ts` (recorded twelfth failure)

Then rerun the full `npm run test:e2e` suite to catch cross-file regressions.

## Route map and primary flows

### Public shopping

- `/`: home hero, new arrivals, best sellers, recently viewed (`src/app/page.tsx`).
- `/collections/[handle]`: catalog filtering, native labelled sorting, cards, quick view (`src/app/(shop)/collections/[handle]/**`).
- `/products/[handle]`: live product data, gallery, variant selection, fit guidance, add-to-bag, reviews, related products (`src/app/(shop)/products/[handle]/**`).
- `/sale`: products with a valid compare-at price (`src/app/sale/page.tsx`).
- Search is a header/bottom-nav dialog backed by `/api/catalog` (`src/components/ui/SearchModal.tsx`).
- `/pages/gift-card`: Shopify gift-card checkout.

### Bag and checkout

1. PDP or Quick View resolves an in-stock variant.
2. `src/store/cart.ts` persists bag lines; `CartSyncProvider.tsx` syncs signed-in carts.
3. `CartDrawer.tsx` validates quantities and submits to `POST /api/shopify/cart`.
4. The route validates lines/items and calls Shopify cart creation (`src/app/api/shopify/cart/route.ts`, `src/lib/shopify/cart.ts`).
5. The shopper is redirected to Shopify's checkout URL.

### Account and post-purchase

- `/login`, `/account/**`, `/orders/**`, and `/returns/**` use Supabase auth and data; `src/proxy.ts` protects private prefixes.
- The global signed-in account menu is in `src/components/layout/Header.tsx`.
- Order detail and return creation are in `src/app/(account)/orders/[id]/page.tsx` and `src/components/returns/ReturnRequestForm.tsx`.
- Tracking is exposed through `/track` and `/track/[token]`.

## Test architecture and failure clusters

- `tests/e2e/fixtures.ts` installs popup suppression and fails tests on unexpected console errors, page errors, and local 5xx responses. Expected errors must be narrowly declared; disabling page-issue checks for a whole test would weaken coverage.
- `tests/e2e/remediation.spec.ts` was added in the prior run but had not been executed locally. Four failures are locator/fixture mistakes: exact Search naming, framework route-announcer alert collisions, decorative `alt=""` images having no image role, and one intentional newsletter 500.
- `tests/e2e/shopping.spec.ts` still targets the pre-change custom sort menu, old PDP CTA copy, and an ambiguous Size Guide locator.
- `tests/e2e/account.spec.ts` exposes a real accessible-name regression introduced by `aria-label="Account menu"`.
- `tests/api/gift-card.spec.ts` exposes inconsistent 400/422 validation between `lines` and `items` cart payloads.
- `tests/e2e/orders.spec.ts` waits for transient UI even though the successful refresh replaces it with durable RMA UI.

## Fragile areas and constraints

- Do not weaken, skip, or delete tests merely to get green output.
- The signed-in header control needs both descriptive menu semantics and the user's name in its accessible name.
- Direct cart lines are client input. Validate all entries before filtering or Shopify cart creation; malformed quantities are 400, while valid-but-unresolvable commerce state is 422.
- `#__next-route-announcer__` legitimately has `role="alert"`; app-error assertions must be scoped to their owning region/dialog.
- Decorative images with `alt=""` are deliberately absent from the accessibility tree and must be located structurally in tests.
- Responsive PDP rendering intentionally has one normal desktop CTA and a `md:hidden` sticky mobile CTA. Default-desktop tests should not demand both.
- `router.refresh()` may replace the client return form once the server observes the new request. Durable rendered RMA state is a more reliable completion signal than the form's transient local message.
- Do not change promotions, prices, shipping/return/privacy policy text, provider setup, environment files, or unrelated application behavior in this run.

## Baseline verification

- `npm run lint`: PASS.
- `npx tsc --noEmit`: PASS.
- `npm run test:unit`: PASS, 14/14.
- Build: deferred to developer/review after implementation.
- Playwright: not rerun in the sandbox by owner instruction; latest committed local output remains 222 passed / 12 failed / 4 skipped.
