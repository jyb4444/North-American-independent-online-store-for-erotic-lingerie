# Design Specification

Date: 2026-10-22  
Implementation posture: extend the existing components and monochrome brand system. Do not rebuild the storefront or rename legacy color tokens in this round.

## Current-run disposition

This document is a preserved specification from the prior storefront-improvement run. The current `.ai-team/TASK.md` authorizes only test-suite remediation, explicitly forbids new UX work, and says not to re-audit the project.

- **THIS ROUND design changes: none.** Do not implement S-01 through S-03, UX-001 through UX-003, or N-01 through N-04 as part of B-101–B-106.
- The developer may consult current behavior descriptions only to avoid regressing intended semantics while repairing tests. This does not authorize adjacent styling, component, content, navigation, or feature changes.
- All specifications below are deferred until a later task authorizes UX work. They must be checked against the then-current code before implementation.

## Standardized design tokens

Define semantic aliases in `src/app/globals.css` while retaining existing Tailwind token names for compatibility.

### Color

| Semantic role | Exact value | Existing equivalent / rule |
|---|---:|---|
| Canvas | `#FFFFFF` | `wine-950` |
| Surface | `#F7F7F7` | `wine-900` |
| Surface strong | `#EEEEEE` | `wine-800` |
| Border | `#D9D9D9` | `wine-700` |
| Border strong | `#B8B8B8` | `wine-600` |
| Text primary | `#111111` | `ivory`, `gold-400` |
| Text secondary | `#333333` | `ivory-muted` |
| Text tertiary | `#737373` | `ivory-dim`; use at 12px minimum, no opacity reduction for essential copy |
| Sale/error | `#D92D20` | `crimson-400` |
| Error strong | `#A61B13` | `crimson-600` |
| Success text | `#166534` | replace ad hoc `green-400` text on light surfaces |
| Success surface | `#F0FDF4` | replace dark translucent green surfaces on the light theme |
| Focus on light | `#111111` | 2px ring, 2px `#FFFFFF` offset |
| Hero scrim | `rgba(0,0,0,0.56)` | use literal/semantic token, not `wine-950/60` |
| Hero text | `#FFFFFF` | hero-only foreground |

### Typography

- UI family: existing system sans stack.
- Display family: existing Georgia / Times New Roman serif stack.
- 11px / 16px: metadata only; never essential instructions.
- 12px / 18px: uppercase labels; tracking `0.12em` to `0.20em` (avoid `0.30em+` on long labels).
- 14px / 20px: compact body and card titles.
- 16px / 24px: default body and form controls.
- 20px / 28px: section heading.
- 30px / 36px: page heading on mobile.
- 36px / 44px: page heading on desktop.
- 48px / 52px mobile and 72px / 76px desktop: hero display only.

### Spacing, sizing, and radius

- Base spacing unit: 4px.
- Component gaps: 8, 12, 16, 24px.
- Section gaps: 40px mobile, 64–80px desktop.
- Page gutters: 16px mobile, 24px tablet/desktop, matching current `px-4 sm:px-6`.
- Minimum tap target: 44×44px.
- Form-control minimum height: 44px; primary CTA minimum height: 48px.
- Radius: 0 for buttons/panels, 2px (`rounded-sm`) for cards, 8px for thumbnails/small popovers, 16px for primary product media, full circle for avatars/swatches.
- Fixed mobile bar: 64px content height plus `env(safe-area-inset-bottom)`.
- Focus transition: 120ms color/border only. Standard motion: 180–220ms. Respect `prefers-reduced-motion: reduce` by removing transforms/autoplay.

## Shared component specifications

### S-01 — Focus-visible baseline

**File:** `src/app/globals.css`.

- Add a global `:focus-visible` outline: `2px solid #111111`, `outline-offset: 2px`.
- Add a `.focus-on-media` utility or equivalent for photo/dark surfaces: white 2px outline with black 2px box-shadow offset.
- Do not remove outlines unless the component supplies an equal or stronger visible ring.
- Add `@media (prefers-reduced-motion: reduce)` to disable smooth scrolling, autoplay-triggered motion where CSS-controlled, and nonessential transforms/transitions.
- **States:** default no forced outline; keyboard focus visible; pointer focus unchanged; disabled controls keep no focus and expose `disabled`/`aria-disabled`.

### S-02 — Shared accessible dialog behavior

**Files/components:** `src/components/ui/SearchModal.tsx`, `src/components/ui/QuickViewModal.tsx`, `src/components/ui/SizeGuideModal.tsx`, `src/components/cart/CartDrawer.tsx`; add a small hook/component under `src/components/ui/` if useful.

- Each surface uses `role="dialog"`, `aria-modal="true"`, and `aria-labelledby` pointing to a visible heading. Cart may keep `aria-label` only if no visible heading ID is practical.
- Store the invoking element before opening; move focus to the search input (Search), close button or heading (Quick View/Size Guide), and close button (Cart); return focus on close.
- Trap Tab/Shift+Tab within the open dialog; Escape closes except during a blocking async action; lock body scroll.
- Backdrop click closes Search, Quick View, Size Guide, and Cart; clicks inside do not.
- Close buttons: 44×44px hit area, `aria-label="Close [surface]"`.
- Only one commerce overlay may be open at once. Opening Quick View/Search/Cart closes any other nonblocking commerce overlay.
- **States:** opening 200ms fade/translate; open with focus contained; closing returns focus; reduced motion renders immediately; loading sets `aria-busy`; errors use `role=alert` without closing.

### S-03 — Async form feedback

**Files:** commerce/account forms including `src/components/layout/Footer.tsx`, `src/app/(account)/login/page.tsx`, `src/app/(account)/account/profile/page.tsx`, `src/components/account/AddressManager.tsx`, `src/components/product/VariantSelector.tsx`.

- Loading labels use verbs: `Joining…`, `Signing in…`, `Saving…`, `Applying…`; never a bare ellipsis.
- Disable the submit button while pending, retain its width, and set `aria-busy="true"` on the form/region.
- Errors appear directly above the submit action with `role="alert"`, red text `#A61B13`, `#FFF5F5` surface, and `#D92D20` border.
- Success uses `role="status"`, `aria-live="polite"`, `#166534` text, and `#F0FDF4` surface. Do not rely on color alone; include a check icon/text.
- Preserve user input on failure. On validation failure focus the first invalid control; on server failure focus the alert container (`tabIndex={-1}`).

## Deferred prior-run candidate fixes — not this round

### UX-001 — Accessible overlays and controls

Implement S-01 and S-02.

Additional component details:

- `src/components/ui/QuickViewModal.tsx`: heading gets an ID; swatch buttons get `aria-label="Color: Black"`, `aria-pressed`, and actual `disabled` when no stock. Size controls follow the variant-selector spec below. Limit modal height to `min(90dvh, 720px)` and keep the info pane scrollable.
- `src/components/ui/SearchModal.tsx`: retain autofocus; announce `Searching`, result count, and no-results via `aria-live="polite"`. Close button is labelled. Result links keep at least 44px row height.
- `src/components/ui/SizeGuideModal.tsx`: max height `calc(100dvh - 32px)`; content scrolls; heading labels the dialog. On mobile, use `inset-x-0 bottom-0` sheet behavior or full-height panel rather than clipping the centered table.
- `src/components/cart/CartDrawer.tsx`: close control is labelled and 44px; drawer takes `100dvh`; focus is trapped. Checkout error receives `role=alert`, `tabIndex={-1}`, and focus after failure.
- `src/components/layout/Header.tsx`: mobile menu button gets `aria-label`, `aria-expanded`, and `aria-controls`. User menu trigger gets the same; use menu semantics or a plain navigation popover consistently, not partial menu semantics.

**Acceptance:** Keyboard users can open, traverse, close, and return from every listed overlay without reaching background controls. All icon-only controls have programmatic names. Visible focus is present throughout. Reduced-motion users see no carousel autoplay or scale/spring animation.

### UX-002 — PDP options, fit context, and trust

**Primary files:** `src/components/product/VariantSelector.tsx`, `src/app/(shop)/products/[handle]/ProductPageClient.tsx`, `src/components/ui/SizeGuideContent.tsx`, `src/components/ui/PrivacyTrustBar.tsx`. Coordinate with B-001/B-002/B-003/F-001.

#### Variant selector

- Replace label `<p>` elements with two `<fieldset>` groups and visible `<legend>` labels `Color` and `Size`.
- Color row: each option is a 44px button containing a 24px swatch. Add `aria-label="Black"`, `aria-pressed`, and a visible selected-color value beside the legend. For very light swatches, retain a `#B8B8B8` inner border. For unavailable colors, set `disabled`, opacity 40%, and a diagonal strike; do not permit selection.
- Size row: minimum 44px height and 48px width; use the merchant's literal label. Selected = black fill/white text. Available hover = `#F7F7F7` fill and black border. Unavailable = disabled gray border/text plus strike; if restock notification must remain clickable, use a separate `Notify me for [size]` action rather than presenting the size as disabled and clickable simultaneously.
- Directly below the groups, render one live status (`aria-live="polite"`):
  - neither chosen: `Choose a color and size.`
  - only color: `Black selected. Choose a size.`
  - only size: `34B selected. Choose a color.`
  - valid: `Black / 34B selected. In stock.` or `Only 3 left.`
  - invalid: `Black / 34B is unavailable. Choose another combination.`
- Selection rules: after either option changes, calculate the exact combination. Never emit a variant when missing or `stock <= 0`; clear the invalid dependent selection or retain it visually with the error status, but Add to Bag must remain disabled. Fit Advisor may recommend a size but must route through this same selection state.

#### Size and fit content

- Keep `Size Guide` beside the size legend, with a 44px target.
- In `SizeGuideContent.tsx`, title the table `General body measurement guide` and add: `Product labels and fit can vary. Use the size shown on the product and the model/fit notes where available.`
- Never map bra/numeric labels such as `34B` to XS–XXL in the UI. If a selected label is outside the general chart, show `This product uses its own size labels; contact us if you would like help choosing.` with a link to `/pages/contact`.
- Keep model measurements below the gallery; show `Model wears [size]` first, then the available measurements.

#### Price and CTA

- `ProductPageClient.tsx` shows selected variant price/currency once selected; before selection, use `From [formatted minimum price]` if variants differ.
- Desktop and mobile CTA share exact state copy: `Choose options`, `Combination unavailable`, `Add to bag — [formatted selected price]`, `Adding…`, `Added to bag`.
- Disabled CTA has `aria-describedby` pointing to the live status; enabled CTA is 48px minimum height. Mobile sticky bar uses bottom safe-area padding.

#### Trust block

- Immediately below Add to Bag, render a compact block based on `PrivacyTrustBar`, three rows maximum:
  1. lock icon + `Secure checkout`;
  2. rotate/return icon + link `Review returns policy` to `/pages/returns`;
  3. package/privacy icon + truthful wording finalized under F-001, linking `/pages/shipping`.
- Use `#F7F7F7`, `#D9D9D9` border, 14px text, 16px padding, 8px row gaps. Links are underlined, not identified by color alone.
- Do not use `Billing appears discreetly on all statements` or `discreet packaging` unless repository-backed owner-approved fulfillment information is supplied.

**Acceptance:** Every visible selection matches the purchasable variant; named color/size state is available to sighted and screen-reader users; unavailable/incomplete combinations never enable Add to Bag; selected price is consistent through bag; size guide does not imply unsupported conversions; verified trust information is visible without leaving the decision area.

### UX-003 — Fit-first collection filters

**Primary files:** `src/app/(shop)/collections/[handle]/CollectionPageClient.tsx`, `src/components/product/ProductCard.tsx`; optionally add `src/components/ui/CollectionFilters.tsx`.

#### Filter model and layout

- Derive options only from `baseProducts`; do not alter product data.
- Filters:
  - `Availability`: checkbox `In stock`.
  - `Size`: merchant labels, sorted with XS–XXL first then remaining labels naturally; match if any in-stock variant has the label.
  - `Color`: visible name plus 16px swatch; match if any in-stock variant has the color.
  - `Price`: two numeric fields or a small min/max preset derived from current product/variant prices; label currency.
- Desktop (`lg+`): filter popover row below collection heading; keep existing sort aligned right.
- Mobile/tablet: one 48px `Filter` button and existing sort control, each 50% width. Filter opens the shared accessible bottom sheet/dialog. Sheet footer has `Show N products` primary action and `Clear all` text action.
- Active selections appear as removable 44px chips below controls: `Size: M ×`, `Color: Black ×`; include `Clear all` when two or more filters are active.
- Update the visible result count immediately and announce it through `aria-live="polite"`. Preserve selected filters while changing sort. URL query persistence is preferred (`size`, `color`, `inStock`, `min`, `max`) so Back/share retains the state.

#### States

- Default: no chips; all products; Filter shows no badge.
- Hover: surface `#F7F7F7`, border `#111111`.
- Focus: global 2px focus ring.
- Selected: black fill/white text for checkbox/chip controls, with text label and check; never color alone.
- Disabled: options producing zero results may remain available with a count of 0 and `aria-disabled`, or be disabled visibly; behavior must be consistent.
- Loading: if filtering remains local, no spinner. If URL navigation causes pending state, preserve grid height with current product skeletons and set results region `aria-busy`.
- Empty: heading `No styles match these filters`, body `Try removing a size, color, or price filter.`, primary `Clear all filters`; do not show the generic empty-collection state.
- Error: local filtering has no expected network error; retain the server collection error behavior if upstream catalog loading fails.

#### Product-card browse summary

- `ProductCard.tsx`: below price and above fit badge, add one 12px line such as `3 colors · Sizes XS–XL` or `One size · 2 colors`, derived from in-stock variants.
- On pointer devices retain the current image-hover size overlay; on touch do not rely on it. Do not make the tiny card swatches interactive. Add an accessible description listing color names.

**Acceptance:** A shopper can filter to an in-stock merchant size/color on mobile and desktop, remove filters individually, clear all, sort without losing filters, hear the updated result count, and understand card availability without hover.

## Next-run specifications

These are concrete but should remain outside THIS ROUND if the 15-item cap is reached.

### N-01 — Product gallery inspection

**File:** `src/components/product/ProductGallery.tsx`.

- Main image is a button with label `Zoom [product], image N of M` and 44px minimum target.
- Open a full-viewport shared dialog with `object-contain`, previous/next 44px controls, image counter, close control, and thumbnail strip. Arrow keys navigate; Escape closes; focus returns.
- Touch supports swipe; native pinch zoom remains possible. Thumbnail buttons use `aria-label` and `aria-current="true"`; repeated thumbnail images use empty `alt` because the button label supplies the name.
- Video does not autoplay under reduced motion; video thumbnail says `Play product video`.
- Empty-image handling must follow B-007.

### N-02 — Mobile navigation consolidation

**Files:** `src/components/layout/Header.tsx`, `src/components/layout/MobileBottomNav.tsx`, `src/app/globals.css`.

- Mobile header (`<768px`): logo + labelled menu only; hide duplicate Search/Wishlist/Sign In/Bag controls after those destinations are available in menu/bottom nav.
- Bottom tabs: Home `/`, Shop `/collections/all`, Search action, Bag action, Account `/account`. Move Track into mobile menu and account shortcuts.
- Use `pathname === href || pathname.startsWith(href + '/')` for Account/Shop descendants. Use `aria-current="page"` on active links.
- Bar height 64px plus safe area; each tab is at least 44px. Add CSS variables `--mobile-nav-height` and `--safe-bottom`; page spacer and fixed PDP CTA consume them.

### N-03 — Account navigation and safe destructive actions

**Files:** `src/app/(account)/layout.tsx`, account pages under `src/app/(account)/account/**`, `src/components/account/AddressManager.tsx`.

- Add a shared account nav: Overview, Orders, Wishlist, Fit Profile, Addresses, Profile, Membership. Desktop row/sidebar; mobile labelled select/menu. Current item uses `aria-current` and black underline/fill.
- Address edit/delete icon buttons use 44px targets and specific labels.
- Delete opens a shared confirmation dialog: title `Delete this address?`, address summary, primary destructive `Delete address`, secondary `Keep address`. Pending = `Deleting…`; failure keeps dialog open with alert; success removes card and announces `Address deleted`.
- Loading uses skeleton address cards plus visually available `Loading addresses…` status.

### N-04 — Hero accessibility and early trust

**Files:** `src/components/ui/HeroCarousel.tsx`, `src/app/page.tsx`, `src/components/ui/PrivacyTrustBar.tsx`.

- Hero uses `#0000008F` left scrim fading to `#00000026`; text/controls are `#FFFFFF` with visible white-on-black focus.
- Carousel region has accessible label and slide `N of 3`; arrows/dots have labels and 44px hit areas. Add pause/play. Pause on hover/focus, user interaction, document hidden, and reduced motion.
- Home renders verified trust links between hero and New In. Use existing `PrivacyTrustBar`; add optional `href` per item rather than creating a new visual pattern.

## Verification checklist

- Test at 320, 375, 768, 1024, and 1440 CSS pixels.
- Keyboard-only: header/menu, collection filter/sort, Quick View, variant choices, Size Guide, Add to Bag, Cart, checkout error, login/account forms.
- Screen reader: dialog names, result announcements, variant status, color names, form errors/success, quantity controls.
- Forced reduced motion: no hero autoplay, gallery/video autoplay, or essential content hidden behind animation.
- Contrast: run automated checks, then manually inspect hero photography and 9–12px metadata.
- Touch: all primary/icon controls at least 44px; fixed bars account for safe area; no overlapping cookie/cart/nav/PDP CTA.
- Commerce regression: incomplete/out-of-stock variant cannot be added; selected price/currency persists; recommendation requires options; bag lines are never silently dropped at checkout.
