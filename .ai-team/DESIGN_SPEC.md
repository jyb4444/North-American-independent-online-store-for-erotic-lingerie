# Design Specification

Spec date: 2026-10-22  
Authority: `.ai-team/TASK.md`  
Implementation scope: B-107 only

## Direction

Make one structural correction to the desktop Search overlay. Do not restyle Search, change copy, add tokens, modify shared dialog behavior, touch mobile Search, or alter any other storefront flow.

## Tokens to retain

No new design tokens are required. Continue using the exact values already defined in `src/app/globals.css`:

### Color

| Token | Hex |
|---|---|
| `wine-950` | `#ffffff` |
| `wine-900` | `#f7f7f7` |
| `wine-800` | `#eeeeee` |
| `wine-700` | `#d9d9d9` |
| `wine-600` | `#b8b8b8` |
| `gold-300` | `#4b4b4b` |
| `gold-400` | `#111111` |
| `gold-500` | `#2a2a2a` |
| `gold-600` | `#757575` |
| `crimson-400` | `#d92d20` |
| `crimson-600` | `#a61b13` |
| `crimson-700` | `#7a1710` |
| `ivory` | `#111111` |
| `ivory-muted` | `#333333` |
| `ivory-dim` | `#737373` |

The Search backdrop remains `bg-wine-950/70` plus `backdrop-blur-sm`; the panel remains `bg-wine-900` with `border-gold-600/20`.

### Type

- Interface family: `var(--font-inter), system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`.
- Heading family: `var(--font-cormorant), Georgia, "Times New Roman", serif`.
- Retain Search's existing 16px input (`text-base`), 12px labels/results (`text-xs`), 14px status copy (`text-sm`), uppercase `tracking-widest`, and existing weights.

### Spacing and sizing

- Base rhythm: 4px.
- Search panel: horizontal 16px (`px-4`), top 16px (`pt-4`), bottom 24px (`pb-6`).
- Input row/results width: `max-w-2xl` (672px).
- Input-row gap: 12px (`gap-3`); results top gap: 20px (`mt-5`).
- Close target: 44×44px (`h-11 w-11`).

### Radius and elevation

- Panel/category cards: 0px radius; retain square edges.
- Product imagery: 0px radius.
- Avatar, swatch, and count-badge circles remain `rounded-full`; none are touched here.
- Search panel elevation remains `shadow-2xl`.

## B-107 implementation

### File: `src/components/layout/Header.tsx`

1. Keep `const [searchOpen, setSearchOpen] = useState(false)` exactly in `Header` so the trigger and overlay retain the same ownership.
2. Keep the header Search trigger at the current location and preserve its `onClick`, `aria-label="Search"`, icon, and classes.
3. Remove `<SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />` from inside the header icon row.
4. Change the component's single-root return to a fragment. Close the existing `<header>` exactly where it currently closes, then render `<SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />` as the fragment's next child.
5. Do not add wrappers with `transform`, `filter`, `backdrop-filter`, `perspective`, `contain`, or overflow clipping around the modal.

Required resulting hierarchy:

```tsx
return (
  <>
    <header className="sticky ... backdrop-blur-md">
      {/* Existing header content, including the Search trigger */}
    </header>
    <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
  </>
);
```

This sibling hierarchy is the entire visual/interaction fix. It releases `SearchModal`'s existing `fixed inset-0` backdrop from the sticky blurred header's containing and stacking context.

### Files explicitly unchanged

- `src/components/ui/SearchModal.tsx`: retain markup, z-index, animation, labels, content states, and backdrop click handler.
- `src/components/ui/useAccessibleDialog.ts`: retain opener capture, focus trap, Escape handler, body-scroll lock count, cleanup, and focus restoration.
- `src/components/layout/MobileBottomNav.tsx`: retain its separate Search state and already-correct sibling modal placement.
- `tests/e2e/remediation.spec.ts`: do not replace the real pointer click with a forced click, direct handler invocation, DOM removal, or test skip.

## State specification

| State | Required behavior and appearance |
|---|---|
| Closed | No Search backdrop or dialog in the accessibility tree; body overflow has its prior value; header trigger works normally. |
| Opening | Existing 200ms opacity/backdrop and opacity/vertical panel animation runs; search query resets; body overflow becomes `hidden`; input receives focus. |
| Open / idle | Existing category cards display. Backdrop covers all viewport space outside the panel and receives pointer events. Tab and Shift+Tab remain inside the dialog. |
| Query under 2 characters | Existing category state remains; no new validation state. |
| Loading | Existing `Searching…` copy remains in the `aria-live`/`aria-busy` results region. |
| Results | Existing result grid, imagery, price, and inventory copy remain unchanged; choosing a link closes Search. |
| Empty | Existing `No results for “{query}”` copy remains. |
| Hover | Existing close/result/category hover color and image scale states remain; backdrop itself gains no hover treatment. |
| Focus | Input focus remains programmatic on open. Global 2px `#111111` focus-visible outline with 2px offset remains. Focus must not reach the obscured page. |
| Backdrop close | A genuine pointer click anywhere on exposed backdrop, including `(4, 700)` at 1280×720, calls `onClose`; exit runs; body overflow restores; focus returns to the desktop header Search opener. |
| Close button / Escape | Both call the same `onClose` path and restore focus to the opener. |
| Reduced motion | Existing Framer Motion transitions resolve to 0ms; keep backdrop immediately before panel in the rendered modal subtree because the test inspects that adjacency. |
| Error | Search has no separate fetch-error UI today and this task does not add one. Structural movement must not introduce an error state. |
| Disabled | Search trigger and dialog controls have no disabled state in this flow; do not add one. |

## Verification

- Code inspection: desktop `SearchModal` is a sibling immediately after `</header>`, not a descendant of any element with sticky positioning or backdrop filtering.
- Existing E2E behavior: `tests/e2e/remediation.spec.ts:25-65` still uses a real `page.mouse.click(4, 700)`, Search closes, the header trigger becomes focused, subsequent Size Guide/Quick View/bag assertions run, and body overflow ends as an empty string.
- Existing reduced-motion assertion at `tests/e2e/remediation.spec.ts:67-77` continues to pass.
- Required sandbox checks from `.ai-team/TASK.md`: `npm run lint`, `npx tsc --noEmit`, `npm run test:unit`, and `npm run build`.
- Required owner rerun, because E2E cannot run in the sandbox: `npx playwright test tests/e2e/remediation.spec.ts --project=e2e-chrome`.
