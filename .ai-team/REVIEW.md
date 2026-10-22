STATUS: PASS

# PM Review — Local-suite remediation, round 1

Date: 2026-10-22

The implementation addresses all six THIS ROUND items without adding product or UX scope. The application changes are limited to the two confirmed regressions/API defects; the remaining changes correct stale or previously unexecuted tests while preserving their behavioral assertions. The in-sandbox release gates pass through the documented webpack build path. Playwright execution remains intentionally deferred to the owner's local environment under `.ai-team/TASK.md` and is not treated as a review failure.

## THIS ROUND acceptance review

| ID | Result | Evidence |
|---|---|---|
| B-101 | PASS | The signed-in menu now has the user-identifiable accessible name ``${displayName} account menu`` while retaining `aria-expanded` and `aria-controls` (`src/components/layout/Header.tsx:134-148`). The existing account tests still open the menu by `alice`/`mallory`, sign out, verify `Sign In`, and check the shared-device bag/local-storage cleanup (`tests/e2e/account.spec.ts:27-56`). |
| B-102 | PASS | Every direct line is rejected with 400 before Shopify work when its object shape, merchandise GID, or 1–99 quantity is invalid; valid but unresolved bag items still take the separate 422 path (`src/app/api/shopify/cart/route.ts:45-84`). The API test asserts 400 for zero/huge quantities, no cart creations, and retains the unresolved-item 422 assertion (`tests/api/gift-card.spec.ts:149-172`). The 400-versus-422 decision is recorded in `.ai-team/CHANGELOG.md:86`. |
| B-103 | PASS | Search uses exact accessible-name matching, footer/bag alerts are scoped to their owning regions, and decorative thumbnails are located structurally (`tests/e2e/remediation.spec.ts:25-35,112-129,192-205,257-262`). The fixture allowlist is test-local and filters only matching console/response errors; all page errors and unrelated local 5xx/console errors remain failures (`tests/e2e/fixtures.ts:19-77`). The newsletter assertions still prove retained input and success only after retry. |
| B-104 | PASS | The desktop test now expects the one rendered disabled `Choose options` CTA and retains unavailable-color, Fit Advisor, Quick View, and empty-bag checks (`tests/e2e/remediation.spec.ts:132-162`). The application keeps its desktop CTA and `md:hidden` mobile sticky CTA unchanged (`src/app/(shop)/products/[handle]/ProductPageClient.tsx:234-281`), and the mobile add-to-bag flow remains covered (`tests/e2e/mobile.spec.ts:20-28`). The rationale is recorded in `.ai-team/CHANGELOG.md:88`. |
| B-105 | PASS | Shopping tests now drive the labelled native sort select in both directions, assert the disabled current `Choose options` copy, and target the named Size Guide dialog through open and Escape-close (`tests/e2e/shopping.spec.ts:31-43,71-82`). The original shopper outcomes remain asserted and no application behavior was rolled back. |
| B-106 | PASS | The successful return test waits for the durable server-rendered `Return Started` panel and `View Latest Request` link before its database query, then preserves eligible/submitted state, request navigation, cancellation, closed-state, and removed-button checks (`tests/e2e/orders.spec.ts:32-57`). This matches the post-refresh branch in `src/app/(account)/orders/[id]/page.tsx:123-142` and adds no sleep or relaxed status assertion. |

## Build and test results

| Check | Result | Notes |
|---|---|---|
| `npm run lint` | PASS | Exit 0. |
| `npx tsc --noEmit` | PASS | Exit 0. |
| `npm run test:unit` | PASS | 14/14 tests passed. |
| `VERCEL_ENV=preview npx next build --webpack` | PASS | Production compile, TypeScript validation, and all 46 static pages completed. |
| `npm run build` | BLOCKED | Turbopack/PostCSS attempted to bind an internal process port and failed with sandbox `EPERM`; this is the known sandbox restriction, while the webpack production build passes. |
| `npx playwright test --list` | PASS | 238 tests discovered, including all corrected cases. |
| Playwright execution | NOT RUN | `.ai-team/TASK.md` states E2E cannot run in this sandbox. The owner should rerun `tests/api/gift-card.spec.ts`, `tests/e2e/account.spec.ts`, `tests/e2e/remediation.spec.ts`, `tests/e2e/shopping.spec.ts`, and `tests/e2e/orders.spec.ts`, then the full suite locally. |
| `git diff --check` | PASS | No whitespace errors. |

## Review disposition

No THIS ROUND item failed code review or the available verification gates. No follow-up developer pass is required before the owner reruns the five named Playwright files and the full local suite.
