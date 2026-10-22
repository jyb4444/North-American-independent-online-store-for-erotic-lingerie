# Prioritized Backlog

Final second-pass audit: 2026-10-22  
Authority: `.ai-team/TASK.md`  
UX inputs merged: `.ai-team/UX_AUDIT.md` and `.ai-team/DESIGN_SPEC.md`

This run is intentionally restricted to the one failing local test. The UX audit and design specification independently confirm the first-pass diagnosis and narrow the implementation to one structural correction in `Header.tsx`. No unrelated feature, UX, SEO, merchandising, test, policy-copy, or visual-restyling work is authorized.

## THIS ROUND

1. **B-107 — Bug — Make the desktop Search backdrop a real viewport click target and preserve opener focus — P0 — THIS ROUND**
   - **Problem:** At the recorded 1280×720 viewport, clicking the apparent Search backdrop at `(4, 700)` does not close the desktop dialog. The failed focus assertion is downstream: the dialog remains open, body scrolling remains locked, and the focus-restoration cleanup never runs. The fixed overlay is currently nested inside the sticky, backdrop-filtered header's containing/stacking context rather than participating at the viewport level.
   - **Evidence:** The sticky, `z-50`, backdrop-filtered ancestor is at `src/components/layout/Header.tsx:76`; the desktop trigger and nested `SearchModal` are at `src/components/layout/Header.tsx:118-121`; the overlay already supplies a `fixed inset-0` backdrop and click handler at `src/components/ui/SearchModal.tsx:47-58`; opener capture, body-lock cleanup, and focus restoration already exist at `src/components/ui/useAccessibleDialog.ts:15-60`. The real pointer click and failed focus assertion are at `tests/e2e/remediation.spec.ts:28-35`. The supplied `test-failed-1.png` shows the page from about y=480 through y=719 undimmed while Search remains visible; `error-context.md` reports the opener inactive, and the trace retains `body.style.overflow = 'hidden'`. The correct sibling-placement precedent is `src/components/layout/MobileBottomNav.tsx:36-39`.
   - **UX impact:** Search is a high-intent discovery path. An apparent outside click that leaves the shopper in a scroll-locked dialog feels like a frozen storefront and undermines predictable, discreet dismissal.
   - **Expected result:** Preserve the trigger, visuals, copy, and `searchOpen` ownership, but return a fragment from `Header` and render its existing `<SearchModal open={searchOpen} ... />` immediately after the closing `</header>`. The modal must be a sibling of, not a descendant of, the sticky/backdrop-filtered header. Its existing backdrop then covers exposed viewport space, a genuine click at `(4, 700)` closes Search, the existing cleanup restores the prior body overflow value, and focus returns to the exact header Search button that opened it.
   - **Implementation guardrails:** Do not restyle Search or add wrapper geometry. Do not change `SearchModal.tsx`, `useAccessibleDialog.ts`, `MobileBottomNav.tsx`, or `tests/e2e/remediation.spec.ts` unless new implementation evidence proves the specified `Header.tsx` move insufficient. Never replace the pointer click with a forced click, direct handler invocation, DOM removal, skipped assertion, or weakened expectation. Preserve input autofocus, Tab/Shift+Tab wrapping, close-button and Escape dismissal, loading/empty/results states, reduced-motion behavior, result navigation, and independent mobile Search state.
   - **Acceptance check:**
     1. Code inspection shows one desktop Search trigger with unchanged accessible name and one `SearchModal` controlled by the same `searchOpen` state; the modal is the fragment sibling immediately after `</header>`, with no new transformed, filtered, contained, or overflow-clipped ancestor.
     2. `src/components/ui/SearchModal.tsx` still provides the real `fixed inset-0` backdrop and `onClick={onClose}`; `src/components/ui/useAccessibleDialog.ts`, the mobile Search placement, and the existing test click semantics remain unchanged.
     3. `tests/e2e/remediation.spec.ts:25-65` passes locally in `e2e-chrome`: Search focuses its textbox and locks scrolling, `page.mouse.click(4, 700)` closes it, body overflow is ultimately restored, the exact desktop opener regains focus, and the subsequent Size Guide, Quick View, and bag checks complete. The reduced-motion check at lines 67-77 also passes unchanged.
     4. `npm run lint`, `npx tsc --noEmit`, `npm run test:unit`, and `npm run build` pass in the sandbox. Per `.ai-team/TASK.md`, E2E is not run in the sandbox; the owner reruns exactly `npx playwright test tests/e2e/remediation.spec.ts --project=e2e-chrome` locally.

## Deferred / not selected

None added. The owner explicitly said to fix only the recorded Search scenario and change nothing else. The UX pass likewise found no authorized home, collection, product, cart, checkout, account, mobile, branding, or policy follow-up. The existing SEO and adult-store compliance foundations remain summarized in `PROJECT_MAP.md`; no evidence connects the sole failing test to those areas.

## Counts

| Area | Total | THIS ROUND | IDs |
|---|---:|---:|---|
| Bug | 1 | 1 | B-107 |
| Feature | 0 | 0 | — |
| UX | 0 | 0 | — |
| SEO | 0 | 0 | — |
| **All** | **1** | **1** | **B-107** |

**THIS ROUND IDs:** B-107.
