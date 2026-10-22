# UX Audit

UX pass: 2026-10-22  
Authority: `.ai-team/TASK.md`  
Scope: B-107 only — desktop Search backdrop close and opener-focus restoration

## Scope guardrail

This run explicitly authorizes one remediation and says not to change anything else. The broader storefront was inspected only to understand the established visual system and overlay conventions. No unrelated home, collection, product, cart, checkout, account, navigation, merchandising, policy, or brand recommendation is introduced here.

## Current design summary

The storefront uses a restrained monochrome presentation that is already consistent with a calm, discreet, premium intimate-apparel experience. Semantic class names retain the earlier wine/gold naming, but `src/app/globals.css` maps them to neutral values:

| Role | Existing token/value | Current use |
|---|---|---|
| Primary surface | `wine-950` / `#ffffff` | Page, header, overlay backdrop base |
| Raised surface | `wine-900` / `#f7f7f7` | Search panel, cards, drawers |
| Subtle surface | `wine-800` / `#eeeeee` | Image placeholders, hover surfaces |
| Border | `wine-700` / `#d9d9d9` | Fields and cards |
| Primary text/action | `ivory`, `gold-400` / `#111111` | Body text, headings, active actions |
| Secondary text | `ivory-muted` / `#333333` | Supporting copy and inactive header actions |
| Tertiary text | `ivory-dim` / `#737373` | Metadata and placeholders |
| Sale/error accent | `crimson-400` / `#d92d20` | Sales and destructive/error emphasis |

- Typography: Inter/system sans for interface copy and Cormorant/Georgia serif for headings, configured in `src/app/globals.css`; common live sizes are 12px (`text-xs`), 14px (`text-sm`), 16px (`text-base`), 20px (`text-xl`), 30px (`text-3xl`), and 36px (`text-4xl`). Uppercase labels use `tracking-widest` or explicit `0.2em`–`0.3em` tracking.
- Spacing: Tailwind's 4px base rhythm is consistently visible in `px-4`, `gap-3`, `p-4`, `p-5`, `sm:px-6`, `space-y-20`, and 44–48px minimum controls (`h-11`, `min-h-11`, `min-h-12`). Content commonly uses `max-w-7xl`; Search uses `max-w-2xl`.
- Shape: the interface is predominantly square-edged. Circular treatment is reserved for identity imagery, badges, and swatches (`rounded-full`). The Search panel and category cards intentionally have no corner radius.
- Components in use: sticky desktop header, mobile bottom navigation, Search modal, hero and product carousels, product cards/Quick View, product gallery, variant selector, size guide, fit advisor, trust bar, shopping-bag drawer, account cards, and a shared accessible-dialog hook. Evidence: `src/components/**`, `src/app/page.tsx`, and the shop/account route clients listed in `.ai-team/PROJECT_MAP.md`.

## Finding by page and flow

### Global desktop Search — affects home, collection, product, cart-context, checkout entry, and account routes

**Problem.** The visible area below the Search panel is not an operative modal backdrop when Search is launched from the desktop header. A click at viewport coordinate `(4, 700)` lands on the page rather than the backdrop, so the modal stays open, body scrolling stays locked, and focus cannot return to the Search opener.

**Evidence.** `src/components/layout/Header.tsx:76` gives the ancestor header `sticky`, `z-50`, and `backdrop-blur-md`; `Header.tsx:118-121` mounts the trigger and `SearchModal` inside that header. `src/components/ui/SearchModal.tsx:47-63` correctly declares a `fixed inset-0` backdrop and fixed panel, but both are descendants of that containing/stacking context. The 1280×720 artifact at `test-results/e2e-remediation-search-siz-f8e01-backdrops-and-restore-focus-e2e-chrome/test-failed-1.png` shows the Search panel ending around y=479 while the hero from y=480 to y=719 remains undimmed; the dialog is still present after the y=700 click. `error-context.md` reports the inactive opener. The supplied trace additionally retains `body.style.overflow = 'hidden'`.

**Why it hurts conversion or trust.** Search is a high-intent discovery path. A shopper who clicks the apparent outside area to dismiss it instead remains trapped in the overlay and loses page scrolling, which reads as a frozen storefront. For an intimate-apparel store, predictable one-action dismissal also matters to discreet browsing and user control.

**Concrete fix.** In `src/components/layout/Header.tsx`, keep `searchOpen` state and the existing Search button unchanged, remove `SearchModal` from the icon row, return a fragment, and render the same `SearchModal` immediately after the closing `</header>`. This makes it a root-level sibling of the sticky/backdrop-filtered header, matching the already-safe structure in `src/components/layout/MobileBottomNav.tsx:36-39`. Do not alter the shared focus hook or the visual design.

### Home

The failing evidence is captured on `/`, so the global Search finding above is directly reproducible here. No home-specific change is authorized.

### Collection/category

The same desktop header Search instance appears on `/collections/[handle]`. Collection filters and Quick View are separate overlay implementations and the supplied suite does not identify them as failing. No collection-specific change is authorized.

### Product page

The same desktop header Search instance appears on `/products/[handle]`. Existing gallery, size guide, variant selection, fit guidance, and trust messaging are outside this run. The supplied suite proceeds to Size Guide only after the Search assertion and reports no independent size-guide failure. No product-specific change is authorized.

### Cart and checkout

The Search failure can leave body scroll locked before a shopper returns to product discovery or opens the bag. The bag uses its own root-layout drawer and the shared focus hook. Hosted Shopify checkout is not implicated. No cart- or checkout-specific change is authorized.

### Account

The global desktop header is shared with account routes, so the same Search geometry applies there. Account content itself is not implicated. No account-specific change is authorized.

### Mobile navigation

`src/components/layout/MobileBottomNav.tsx:36-39` already renders `SearchModal` before, rather than inside, the fixed blurred `<nav>`. Preserve this independent `searchOpen` instance and do not consolidate it during this fix. It provides the implementation pattern for desktop.

## Accessibility assessment for the authorized flow

- **Focus entry and trapping:** `src/components/ui/useAccessibleDialog.ts:15-49` records the opener, moves focus into the input, and traps Tab/Shift+Tab. The failing test confirms input autofocus and wrapping before the backdrop click. Preserve this behavior.
- **Focus return:** cleanup at `useAccessibleDialog.ts:50-60` restores body overflow and focuses the recorded opener. The cleanup is not reached because `open` never becomes false; there is no evidence of a hook defect.
- **Keyboard dismissal:** Escape calls the current `onClose`; preserve it.
- **Labels:** the dialog uses `role="dialog"`, `aria-modal="true"`, and `aria-labelledby="search-dialog-title"`; the input and close control have accessible labels. Preserve them.
- **Tap target:** the close button is 44×44px (`h-11 w-11`). The backdrop should become the remaining full-viewport pointer target after the structural fix.
- **Focus visibility:** global `:focus-visible` uses a 2px `#111111` outline with 2px offset. No token change is authorized.
- **Reduced motion:** Search switches its 200ms backdrop/panel transitions to zero duration through `useReducedMotion`; preserve the DOM adjacency used by `tests/e2e/remediation.spec.ts:67-77`.
- **Contrast:** on the current light surfaces, primary `#111111`, secondary `#333333`, and tertiary `#737373` text are part of the established palette. No contrast regression is introduced by the structural change.

## UX acceptance criteria

1. On desktop, opening Search focuses the search textbox and locks body scrolling.
2. The backdrop visibly and interactively covers the viewport outside the Search panel, including `(4, 700)` at the recorded 1280×720 viewport.
3. Clicking that backdrop closes Search, restores the prior body overflow value, and returns focus to the exact header Search button that opened it.
4. Close button, Escape, focus wrap, result/category navigation, loading/empty/results states, and reduced-motion behavior remain unchanged.
5. Mobile bottom-nav Search remains independent and unchanged.

