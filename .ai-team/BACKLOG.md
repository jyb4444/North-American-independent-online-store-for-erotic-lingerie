# Prioritized Backlog

Final PM audit: 2026-10-22. Authority: `.ai-team/TASK.md`. This second pass reconciles `.ai-team/UX_AUDIT.md` and `.ai-team/DESIGN_SPEC.md` without broadening the owner-authorized remediation scope.

This run is restricted to making the existing local suite green. It adds no product features or UX scope and does not reopen the previous storefront audit. The owner summary says 223 passed / 11 failed, while the committed `.ai-team/LOCAL_TEST_RESULTS.txt` ends with 222 passed / 12 failed; the additional recorded failure is the return-request test in `tests/e2e/orders.spec.ts`, so it is included rather than silently ignored.

All six items below are **THIS ROUND**. Test corrections must preserve the intended behavior and must not skip, delete, or broadly disable assertions. E2E cannot run in the sandbox, so code review plus lint, type-check, unit tests, and build are the in-sandbox release gate; the owner must rerun the listed Playwright files locally.

## UX reconciliation

The UX audit specifies **no new THIS ROUND UX work** and marks its historical findings and design specifications as deferred. Its current-run guidance is incorporated here as acceptance guardrails: preserve the user-identifiable account-menu name, native labelled collection sort, disabled `Choose options` state, named Size Guide dialog, decorative empty-alt thumbnails, one desktop CTA plus a mobile-only sticky CTA, and narrowly scoped error handling. Do not implement the deferred S-01–S-03, UX-001–UX-003, or N-01–N-04 specifications in this run.

## Selected scope

1. **B-101 — Bug — Restore a user-identifiable accessible name on the signed-in header menu — P0 — THIS ROUND**
   - **Problem:** The last implementation added the fixed `aria-label="Account menu"`. Because an explicit label replaces descendant text in the accessible name, both account tests now time out looking for the signed-in user's name even though the visible `alice`/`mallory` control is present. This is an application regression, not a stale test expectation.
   - **Evidence:** Current label at `src/components/layout/Header.tsx:134-148`; failing locators at `tests/e2e/account.spec.ts:27-36` and `tests/e2e/account.spec.ts:39-56`; the failure snapshots show a visible button exposed only as `Account menu`. Before the prior AI run, the same button's descendant text supplied the user's accessible name (`git diff ab89ea8..HEAD -- src/components/layout/Header.tsx`).
   - **Expected result:** Keep the useful menu purpose and expanded/control semantics while exposing the signed-in user's display name in the button's accessible name. Sign-out must continue to clear the local device bag.
   - **Acceptance check:** In `tests/e2e/account.spec.ts`, both signed-in tests locate the header button by `alice`/`mallory`, open the menu, sign out, observe `Sign In`, and the shared-device test confirms the bag/local storage is cleared. Lint, type-check, unit tests, and build pass.

2. **B-102 — Bug — Reject malformed direct cart-line quantities as a 400 request error — P0 — THIS ROUND**
   - **Problem:** `items` with an invalid quantity are explicitly rejected as HTTP 400, but invalid direct `lines` are first filtered out and later reported as an unavailable-item 422. Quantity zero is malformed input, not a valid request that Shopify cannot fulfill; the two request shapes should use the same validation semantics.
   - **Evidence:** Direct-line mapping/filtering at `src/app/api/shopify/cart/route.ts:45-52`; explicit item validation at `src/app/api/shopify/cart/route.ts:53-56`; mismatch becomes 422 at `src/app/api/shopify/cart/route.ts:63-70`; failing expectation at `tests/api/gift-card.spec.ts:149-156` received 422 instead of 400.
   - **Expected result:** Validate every submitted direct line before resolution. Missing/invalid merchandise IDs or quantities outside 1–99 return 400 without calling Shopify. Preserve 422 for syntactically valid lines/items that cannot be resolved or applied. Record this 400-versus-422 decision in `.ai-team/CHANGELOG.md` as required by the owner.
   - **Acceptance check:** `tests/api/gift-card.spec.ts` asserts zero and huge quantities both return 400 and `recordedCartCreates()` stays empty; the unresolved-but-valid bag-item test still returns 422; lint, type-check, unit tests, and build pass.

3. **B-103 — Bug — Repair the four unexecuted remediation tests without weakening page-issue coverage — P0 — THIS ROUND**
   - **Problem:** Four tests added in the prior run fail because their locators collide with valid framework/accessibility behavior, and the newsletter test's intentional first 500 is still treated as an unexpected page issue. The product behavior visible in the screenshots is correct.
   - **Evidence:** Search trigger uses a non-exact `Search` name that also matches `Close search` at `tests/e2e/remediation.spec.ts:25-35`; newsletter and persisted-cart assertions use unscoped `getByRole('alert')`, also matching Next's `#__next-route-announcer__`, at `tests/e2e/remediation.spec.ts:106-121` and `tests/e2e/remediation.spec.ts:185-198`; decorative thumbnail images have `alt=""` and therefore no `img` role, but the test asks for that role at `tests/e2e/remediation.spec.ts:250-255`; the fixture treats every local 5xx as unexpected at `tests/e2e/fixtures.ts:38-72`.
   - **Expected result:** Use exact/scoped locators: exact `Search`, alerts scoped to the footer or bag dialog (or excluding the route announcer), and a CSS `img` locator for decorative thumbnails. Add narrowly scoped fixture support for the one intentional newsletter 500/console error while retaining failure on every unrelated console error, page error, or 5xx.
   - **Acceptance check:** The focus-restoration, newsletter retry, invalid persisted quantity, and decorative-thumbnail tests pass. The newsletter test still asserts the address survives failure and success appears only on retry. A deliberately unexpected 5xx/page error would still fail the fixture. `tests/e2e/remediation.spec.ts` passes locally.

4. **B-104 — Bug — Correct the desktop CTA-count expectation in the unavailable-variant remediation test — P0 — THIS ROUND**
   - **Problem:** The test expects two visible `Choose options` buttons at the default desktop viewport, but the second CTA is intentionally the `md:hidden` mobile sticky bar. The screenshot shows the single desktop CTA disabled and the unavailable color correctly disabled, so changing application rendering to expose two desktop CTAs would be a regression.
   - **Evidence:** Count assertion at `tests/e2e/remediation.spec.ts:124-143`; normal desktop CTA at `src/app/(shop)/products/[handle]/ProductPageClient.tsx:234-248`; mobile-only CTA at `src/app/(shop)/products/[handle]/ProductPageClient.tsx:261-281`. The same responsive split existed before the prior AI run at `ab89ea8`, so the expectation was never correct for desktop.
   - **Expected result:** Assert the one desktop CTA is disabled after size-only/fit-guidance selection, while retaining the Quick View and empty-bag assertions. Explain in `.ai-team/CHANGELOG.md` why the test, rather than the application, changed. Do not remove coverage of the mobile sticky CTA from the existing mobile suite.
   - **Acceptance check:** The test proves unavailable colors are disabled, size-only fit guidance cannot add a product, the desktop CTA is disabled, Quick View remains disabled for the unavailable combination, and the bag remains empty. The relevant remediation and mobile tests pass locally.

5. **B-105 — Bug — Update three older shopping tests to the intentionally changed controls — P1 — THIS ROUND**
   - **Problem:** The prior run intentionally replaced the custom collection sort listbox with a native labelled select, renamed the incomplete PDP CTA to `Choose options`, and made Size Guide a named accessible dialog. Three older tests still query the removed controls/copy or use an ambiguous OR locator.
   - **Evidence:** Stale button/listbox sort interaction at `tests/e2e/shopping.spec.ts:31-46` versus the native `select` at `src/app/(shop)/collections/[handle]/CollectionPageClient.tsx:111-116`; stale `Select Size & Color` at `tests/e2e/shopping.spec.ts:73-76` versus CTA copy at `src/app/(shop)/products/[handle]/ProductPageClient.tsx:103-111`; ambiguous dialog/text union at `tests/e2e/shopping.spec.ts:78-83` despite the named dialog rendered by `src/components/ui/SizeGuideModal.tsx`.
   - **Expected result:** Drive sorting through the `Sort products` select, assert the current disabled `Choose options` CTA, and assert/open/close the named `Size Guide` dialog directly. Preserve the behavioral assertions for ascending/descending order, required options, and Escape close.
   - **Acceptance check:** All tests in `tests/e2e/shopping.spec.ts` pass locally and still validate the same shopper outcomes; no application behavior is rolled back merely to satisfy stale locators.

6. **B-106 — Bug — Make the return-flow test wait on the durable post-refresh confirmation — P1 — THIS ROUND**
   - **Problem:** The owner summary omitted this failure, but the committed result records it. The API succeeds and the RMA is rendered; `router.refresh()` immediately replaces `ReturnRequestForm` with the server-rendered `Return Started` panel, unmounting the form-local success message before Playwright can observe it. Waiting on that transient message is inherently racy.
   - **Evidence:** Failure at `tests/e2e/orders.spec.ts:32-57`; local success state is set immediately before refresh at `src/components/returns/ReturnRequestForm.tsx:139-150` and rendered at `src/components/returns/ReturnRequestForm.tsx:322-327`; the refreshed page replaces the form when a request exists at `src/app/(account)/orders/[id]/page.tsx:123-142`. The failure snapshot already shows `Return Started`, the new `RMA-20261022-812263`, and `View Return Request`.
   - **Expected result:** Keep the successful application flow and make the test wait for the durable post-refresh UI (for example `Return Started` plus an RMA number/link) before querying the database and continuing through view/cancel. Do not add sleeps or relax the database/status assertions.
   - **Acceptance check:** `tests/e2e/orders.spec.ts` passes locally; the test still proves request creation, eligible/submitted database state, navigation to its detail, cancellation, closed status, and removal of the Cancel button.

## Deferred backlog

The prior storefront backlog and all historical recommendations in `.ai-team/UX_AUDIT.md` and `.ai-team/DESIGN_SPEC.md` are intentionally deferred unchanged by owner direction. No feature, UX, SEO, merchandising, promotion, price, shipping, returns-policy, or privacy-copy work is authorized in this test-remediation run. Reassess those items against the then-current code only in a later run with a new `.ai-team/TASK.md`.

## Counts

| Area | Count | IDs |
|---|---:|---|
| Bug | 6 | B-101, B-102, B-103, B-104, B-105, B-106 |
| Feature | 0 | — |
| UX | 0 | — |
| SEO | 0 | — |
| **Total** | **6** | **6 THIS ROUND** |

**THIS ROUND IDs:** B-101, B-102, B-103, B-104, B-105, B-106.
