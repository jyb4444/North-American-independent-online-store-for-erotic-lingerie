# UX Audit

Audit date: 2026-10-22  
Scope: improve the existing Self Love storefront; no brand reset or application rebuild.  
Inputs: `.ai-team/TASK.md`, `.ai-team/PROJECT_MAP.md`, `.ai-team/BACKLOG.md`, and the current pages/components/styles.

## Current-run disposition

`.ai-team/TASK.md` is authoritative and limits this run to repairing the recorded local test failures. It explicitly says **no new UX work** and **do not re-audit the project**. Accordingly:

- **THIS ROUND UX recommendations: none.** The six authorized items are B-101 through B-106 in `.ai-team/BACKLOG.md`; they are test/remediation correctness work, not a UX expansion.
- The audit below is preserved from the prior storefront-improvement run as deferred evidence. It must not be merged into the current THIS ROUND list or used to broaden application changes.
- Current remediation should preserve the intended accessible UI already represented by the failing tests: a user-identifiable account-menu name, native labelled collection sorting, `Choose options` for incomplete PDP selection, a named Size Guide dialog, decorative empty-alt thumbnails, and one desktop CTA plus a mobile-only sticky CTA.
- Reassess the findings below only after `.ai-team/TASK.md` authorizes UX work in a later run; verify each item against the then-current implementation before scheduling it.

## Current design summary

### Visual language already in use

Self Love currently presents as a restrained, editorial intimate-apparel store. The UI is almost entirely monochrome: white and very light gray surfaces, black/dark-gray type and controls, and red only for sale/error emphasis. The naming of legacy `wine`, `gold`, and `ivory` tokens no longer describes their rendered colors, but those names are used consistently throughout the code and should not be renamed in this round.

The exact global values in `src/app/globals.css` are:

| Role / existing token | Value | Current use |
|---|---:|---|
| `wine-950` | `#FFFFFF` | page and overlay base |
| `wine-900` | `#F7F7F7` | panels, footer, drawers |
| `wine-800` | `#EEEEEE` | inputs, muted cards, image fallback |
| `wine-700` | `#D9D9D9` | borders and disabled outlines |
| `wine-600` | `#B8B8B8` | subdued controls |
| `gold-400` | `#111111` | primary action/accent |
| `gold-500` | `#2A2A2A` | dark accent |
| `gold-300` | `#4B4B4B` | secondary dark accent |
| `gold-600` | `#757575` | secondary borders/icons |
| `crimson-400` | `#D92D20` | sale/error emphasis |
| `crimson-600` | `#A61B13` | stronger error |
| `crimson-700` | `#7A1710` | dark error surface |
| `ivory` | `#111111` | primary text |
| `ivory-muted` | `#333333` | secondary text |
| `ivory-dim` | `#737373` | tertiary text |

Typography is system sans (`system-ui`, `-apple-system`, `BlinkMacSystemFont`, `Segoe UI`) for UI and Georgia/Times for headings. Common sizes are 10–12px uppercase labels with wide tracking, 14–15px body copy, and 30–72px serif headings. Existing page widths are `max-w-7xl` (80rem) for commerce, `max-w-4xl` for account, and `max-w-2xl` for forms/modals. Spacing is predominantly the Tailwind 4 scale: 4/8/12/16/20/24/32/40/56/80px. Product imagery uses 3:4 aspect ratios. Radii are intentionally restrained: most commerce panels/buttons are square, product cards use `rounded-sm`, thumbnails `rounded-lg`, galleries `rounded-2xl`, and avatars/swatches are circular.

Reusable patterns already present include `ProductCard`, `ProductCarousel`, `VariantSelector`, `ProductGallery`, `FitConfidenceBadge`, `PrivacyTrustBar`, `Breadcrumb`, `SuccessNotice`, `Skeleton`, `QuickViewModal`, `SearchModal`, `CartDrawer`, and the fixed `MobileBottomNav`. Preserve these patterns and extend them rather than introducing a parallel component system.

## Findings by page and flow

### Home

#### H-01 — Hero controls and copy are difficult to perceive reliably (P1)

- **Problem:** The carousel uses the same neutral tokens over three unrelated photographs. Its two overlays resolve to translucent white because `wine-950` is white, while the heading and CTA resolve to black. Contrast therefore depends on the image beneath. Previous/next controls and pagination dots are only 38px and 1px high respectively, and none has an accessible name. Autoplay has no pause affordance or reduced-motion behavior.
- **Evidence:** `src/components/ui/HeroCarousel.tsx`; token values in `src/app/globals.css`.
- **Why it hurts conversion or trust:** The value proposition and main CTA are the first purchase path. Image-dependent contrast, tiny controls, and unlabelled carousel navigation make that path feel less polished and exclude keyboard, low-vision, and motion-sensitive shoppers.
- **Concrete fix:** Keep the current slides and layout. Add a consistent left-to-right dark scrim independent of legacy token names, a quiet light text treatment on the hero only, 44px labelled arrow/dot controls, visible keyboard focus, a pause/play control, `aria-roledescription="carousel"`, slide status, and reduced-motion support. Do not replace the photography or messaging in this round.

#### H-02 — Trust is deferred until the footer or bag (P1)

- **Problem:** The home page moves directly from hero to product sections. `PrivacyTrustBar` has a home configuration, but the home page does not render it.
- **Evidence:** `src/app/page.tsx`; `src/components/ui/PrivacyTrustBar.tsx`.
- **Why it hurts conversion or trust:** Intimate-apparel shoppers need reassurance about privacy, fit, returns, and secure checkout before opening a product. The current page offers no early reassurance despite already having the component.
- **Concrete fix:** Place the existing home trust bar below the hero and above New In. Use only verified claims, and link relevant items to size guidance, returns, privacy, and shipping. Avoid inventing discreet-packaging or billing-statement promises.

### Collection/category and search

#### C-01 — Sorting alone does not help shoppers find a wearable option (P1)

- **Problem:** Collections expose a sort menu but no size, color, availability, or price filters. Product-card sizes appear only on pointer hover, so touch users cannot use that information while browsing.
- **Evidence:** `src/app/(shop)/collections/[handle]/CollectionPageClient.tsx`; `src/components/product/ProductCard.tsx`.
- **Why it hurts conversion or trust:** Fit and availability are primary selection criteria for intimate apparel. Shoppers must open many products to learn whether their size/color exists, increasing pogo-sticking and abandonment, especially on mobile.
- **Concrete fix:** Add a compact filter row/drawer derived from the current collection data: in-stock size, color, availability, and price range. Keep sort. Show active-filter chips, a result count, Clear all, and a useful no-match state. On cards, show a persistent `N colors` / `Sizes XS–XL` summary on touch layouts; keep the richer hover reveal for mouse users.

#### C-02 — Custom sort and quick-view overlays are only partially keyboard-operable (P0 accessibility)

- **Problem:** The sort menu uses `role=listbox` but does not implement listbox arrow-key/active-descendant behavior. Quick View opens a dialog without focus entry, focus containment, return focus, scroll lock, or a labelled close button. Search has the same focus-containment/return-focus gaps.
- **Evidence:** `src/app/(shop)/collections/[handle]/CollectionPageClient.tsx`; `src/components/ui/QuickViewModal.tsx`; `src/components/ui/SearchModal.tsx`.
- **Why it hurts conversion or trust:** Keyboard and assistive-technology users can lose their place behind an overlay or tab into hidden page content, making product selection unreliable.
- **Concrete fix:** Prefer a native `<select>` for sorting, styled to match the current control. Apply one shared accessible dialog behavior to Search, Quick View, Size Guide, and Cart Drawer: labelled title, initial focus, focus trap, Escape, body scroll lock, backdrop close where non-destructive, and focus return to the trigger.

#### C-03 — Color information relies on tiny swatches and hover (P1)

- **Problem:** Card color swatches are 10px non-interactive dots whose names are available only through `title`; they are too small to distinguish or use on touch. Search results show no size/color/stock summary at all.
- **Evidence:** `src/components/product/ProductCard.tsx`; `src/components/ui/SearchModal.tsx`.
- **Why it hurts conversion or trust:** Color is a required variant dimension, and shoppers with color-vision differences cannot reliably identify it from the dot alone.
- **Concrete fix:** Keep swatches decorative on cards but add visible text such as `3 colors`, with names exposed in an accessible description. Use at least 20px visual swatches wherever the control is interactive and a 44px hit area. Add a concise availability line to full search results.

### Product detail

#### P-01 — Variant choice lacks a persistent, explicit status (P0; aligns with B-001/B-002/B-003)

- **Problem:** Color buttons are 28px circles labelled only through `title`; unavailable colors are not visibly disabled on the PDP. A shopper can select size before color, but there is no inline instruction that explains what remains. The sticky mobile CTA says only `Select Size` even when color is also required. Selection can become invalid after changing color, as captured in B-002.
- **Evidence:** `src/components/product/VariantSelector.tsx`; `src/app/(shop)/products/[handle]/ProductPageClient.tsx`.
- **Why it hurts conversion or trust:** Ambiguous option state is a direct add-to-bag blocker and creates fear of receiving the wrong item.
- **Concrete fix:** Make both option groups fieldsets with legends; render color name beside the swatches and `aria-pressed`/disabled states. After every change, show exactly one status line: `Choose a color`, `Choose a size`, `Black / 34B selected`, or `Black / 34B is unavailable`. Clear an invalid dependent choice. Use that same status in the desktop and sticky mobile CTA. Display the selected variant price/currency after B-003.

#### P-02 — Size guidance is nearby, but not product-specific enough (P1)

- **Problem:** The size-guide link is correctly near the size selector and model measurements appear under the gallery, but the guide contains only generic XS–XXL measurements and says Free Size is approximately XS–M. It cannot explain bra/numeric sizes that B-001 will preserve, nor does it identify whether the chart applies to the current item.
- **Evidence:** `src/components/product/VariantSelector.tsx`; `src/components/ui/SizeGuideContent.tsx`; `src/components/product/ProductGallery.tsx`.
- **Why it hurts conversion or trust:** Intimate-apparel sizing is high-risk. A generic chart next to merchant-specific labels can increase returns or give false confidence.
- **Concrete fix:** Keep the modal and Fit Advisor. Add `How this style fits` copy from existing product/model data only, identify the guide as a general body-measurement guide, and explicitly say product/brand labels may vary. When a live label is outside XS–XXL, do not translate it to this table; direct the shopper to product measurements or support. Retain the link beside the size legend.

#### P-03 — Gallery zoom is pointer-only and mobile media navigation is underspecified (P1)

- **Problem:** Desktop zoom starts on mouse movement only. The main image is not a button, thumbnails have no selected state or control labels, and mobile has no swipe/fullscreen zoom affordance. Video autoplays without consulting reduced-motion preference.
- **Evidence:** `src/components/product/ProductGallery.tsx`.
- **Why it hurts conversion or trust:** Material, opacity, seams, and coverage are decisive for intimate apparel. Touch and keyboard shoppers cannot inspect these details equivalently.
- **Concrete fix:** Preserve the 3:4 gallery. Make the main image open a fullscreen image dialog on click/Enter, support pinch/native browser zoom and previous/next controls, add swipe between media on touch, label thumbnails (`View image 2 of 5`) with `aria-current`, and stop autoplay when reduced motion is requested.

#### P-04 — Purchase reassurance is missing at the add-to-bag decision point (P1)

- **Problem:** The PDP shows product content, fit badge, options, quantity, and add-to-bag, but no returns, shipping/checkout, payment, or privacy reassurance nearby. `PrivacyTrustBar` has a product context but is not rendered here.
- **Evidence:** `src/app/(shop)/products/[handle]/ProductPageClient.tsx`; `src/components/ui/PrivacyTrustBar.tsx`; return/shipping routes under `src/app/pages/`.
- **Why it hurts conversion or trust:** Shoppers must leave the decision point to answer high-anxiety questions about returns and privacy.
- **Concrete fix:** Place a compact three-item reassurance block immediately below Add to Bag: `Secure checkout`, `Review returns policy`, and a truthful shipping/privacy statement from F-001. Link policy items. Do not claim universal discreet packaging or billing language without owner-backed evidence.

### Cart and checkout handoff

#### K-01 — The bag is visually dense and its key controls are undersized (P1)

- **Problem:** The drawer combines item details, fit nudges, wishlist actions, recommendations, gift card, two trust paragraphs, a trust bar, checkout, and continue action in a 448px panel. Quantity, remove, close, gift-card remove, and recommendation actions often have hit areas below 44px.
- **Evidence:** `src/components/cart/CartDrawer.tsx`.
- **Why it hurts conversion or trust:** The checkout CTA competes with secondary content; small controls increase accidental removal/quantity errors on mobile.
- **Concrete fix:** Preserve features but establish hierarchy: item list first; collapsible `Saved / recommended` and `Gift card` sections; sticky order summary/checkout footer. Give icon buttons 44px hit targets. Keep subtotal, checkout error, verified trust copy, and checkout CTA always visible when possible.

#### K-02 — Checkout destination and costs are not explained precisely (P0/P1; aligns with B-003/B-004/F-001)

- **Problem:** The CTA says `Go to checkout` and redirects to Shopify. The bag does not state that taxes/shipping are calculated at hosted checkout, and it includes the unsupported absolute claim `Billing appears discreetly on all statements.` The checkout error is visual text without alert semantics.
- **Evidence:** `src/components/cart/CartDrawer.tsx`; checkout creation in `src/app/api/shopify/cart/route.ts`; conflicting shipping copy in `src/app/pages/shipping/page.tsx`.
- **Why it hurts conversion or trust:** A domain/context change and unexplained final costs can feel suspicious. Unsupported privacy claims are worse than no claim.
- **Concrete fix:** Rename CTA `Continue to secure checkout`; add `Shipping and taxes are shown before payment` only if true for the Shopify configuration, otherwise `Final shipping and taxes are shown at checkout`. Remove unsupported billing copy per F-001. Add `role=alert` to checkout failures, preserve the cart, and focus the error after failure. Keep the all-or-nothing validation in B-004.

#### K-03 — Recommendation Add to bag bypasses a considered fit choice (P0; aligns with B-006)

- **Problem:** A recommendation can add the first variant without presenting options.
- **Evidence:** `src/components/cart/CartDrawer.tsx`.
- **Why it hurts conversion or trust:** For intimate apparel, silently choosing size/color is not an acceptable shortcut.
- **Concrete fix:** Replace `Add to bag` with `Choose options`; close the drawer and navigate to the PDP or open the existing Quick View with explicit options. Never preselect an unavailable first variant.

### Account

#### A-01 — Account navigation becomes inconsistent and hard to recover on mobile (P1)

- **Problem:** The account landing page has clear shortcut cards, but subpages use individual `← Account` links and there is no shared account navigation or current-page indicator. The bottom nav highlights Account only at the exact `/account` path, not its descendants.
- **Evidence:** `src/app/(account)/account/page.tsx`; pages under `src/app/(account)/account/**`; `src/components/layout/MobileBottomNav.tsx`.
- **Why it hurts conversion or trust:** Customers managing orders, returns, addresses, and fit data can lose orientation in a privacy-sensitive area.
- **Concrete fix:** Add a shared compact account nav in `src/app/(account)/layout.tsx` or an account-only component, reusing current destinations. On mobile use a labelled select/menu; on desktop use a small sidebar/tab row. Mark descendant routes active in both account nav and bottom nav.

#### A-02 — Form feedback is inconsistent and destructive actions are too easy (P0/P1)

- **Problem:** Account forms use `...` as loading text, errors are not consistently announced, and Address Manager deletes immediately without confirmation or recovery. Edit/delete icon buttons are 13px icons with `title` but no accessible labels or minimum target size. Address loading has no text or status semantics.
- **Evidence:** `src/app/(account)/login/page.tsx`; `src/app/(account)/account/profile/page.tsx`; `src/components/account/AddressManager.tsx`.
- **Why it hurts conversion or trust:** Silent loading and immediate deletion make personal data management feel fragile; screen-reader users may never hear the result.
- **Concrete fix:** Standardize form states: `Saving…`, `Saved`, actionable inline error with `role=alert`, and focus the first invalid/error field. Require a small confirmation dialog for address deletion and expose progress/failure. Give icon controls 44px hit areas with `aria-label="Edit address for [name]"` and equivalent delete text.

### Mobile navigation

#### M-01 — Two competing mobile navigation systems consume space and split the model (P1)

- **Problem:** The sticky header contains a hamburger while a five-tab bottom nav is also present. Search, bag, and account are duplicated. The header icon buttons are approximately 17–20px without 44px wrappers; the bottom nav is 56px high and sits near browser/home gesture regions without safe-area padding.
- **Evidence:** `src/components/layout/Header.tsx`; `src/components/layout/MobileBottomNav.tsx`.
- **Why it hurts conversion or trust:** Duplicate entry points create visual noise and accidental taps; insufficient safe-area padding can make the fixed bar difficult to use on iPhones.
- **Concrete fix:** Keep both only with distinct jobs: header = brand + hamburger; bottom nav = Home, Shop, Search, Bag, Account. Remove duplicate search/bag/account icons from the mobile header, replace Track in the primary bottom nav with Shop, and keep Track inside menu/account. Use `min-height: 64px`, `padding-bottom: env(safe-area-inset-bottom)`, 44px minimum targets, descendant active states, and an accessible label on the menu toggle.

#### M-02 — Fixed surfaces can overlap one another (P1)

- **Problem:** Mobile bottom nav, PDP sticky CTA, cookie consent, cart, search, age gate, newsletter, and promotional modal all use fixed positioning and independent z-indexes. The PDP hides the bottom nav, but cookie/newsletter surfaces can still compete for the bottom edge.
- **Evidence:** `src/app/layout.tsx`; `src/components/layout/MobileBottomNav.tsx`; `src/components/layout/CookieConsent.tsx`; `src/app/(shop)/products/[handle]/ProductPageClient.tsx`.
- **Why it hurts conversion or trust:** Layer collisions obscure CTAs, trap focus, and make the storefront feel intrusive.
- **Concrete fix:** Define one overlay priority and coordination policy: blocking age gate first; one modal/drawer at a time; consent above navigation but never over an open commerce dialog; suppress newsletter while any modal/cart/search is open. Account for safe-area and fixed-bar heights with shared CSS variables.

## Accessibility audit

### Contrast

- Primary `#111111` on `#FFFFFF/#F7F7F7` and secondary `#333333` on those surfaces are strong.
- `#737373` on white is approximately 4.7:1 and acceptable for normal text, but `#737373` on `#F7F7F7` is close to the threshold and should not be used below 12px or at partial opacity. Many `text-ivory-dim`, `/50`, `/60`, 9–11px combinations are visually fragile.
- Disabled `#B8B8B8` on white is intentionally low contrast; pair it with `disabled`, cursor/state text, and do not use it for necessary instructions.
- Hero contrast is image-dependent due to translucent white overlays. Use a fixed contrast scrim and test all slides.
- Red `#D92D20` on white is strong enough for errors; never use red alone—retain text/icon/state labels.

### Focus and keyboard

- There is no global `:focus-visible` rule in `src/app/globals.css`. Many links/buttons remove or never define an outline, so focus is inconsistent or invisible.
- Add a 2px `#111111` focus ring with a 2px white offset on light surfaces. On dark/photo surfaces use a 2px white ring with a 2px `#111111` offset.
- Search, Quick View, Size Guide, Cart Drawer, and user-menu overlays need initial focus, containment, Escape, focus return, scroll lock, and appropriate dialog/menu semantics.
- Carousel controls, gallery thumbnails, sort, user menu, and swatches need accessible names and keyboard states.
- Honor `prefers-reduced-motion`: stop autoplay and remove spring/scale transitions while retaining immediate state changes.

### Labels and announcements

- Visible form labels are generally present, which is a strong baseline.
- Icon-only close/share/edit/delete/menu controls need `aria-label`; `title` is not a sufficient name across input modes.
- Async errors require `role=alert`; loading/results use `role=status`/`aria-live=polite`; use `aria-busy` on the affected form or region.
- Color controls need text names, not color alone. Variant selection should use fieldset/legend and `aria-pressed` or native radios.
- `SizeGuideModal` and `QuickViewModal` need `aria-labelledby`; gallery thumbnails need `aria-current` or selected state.

### Tap targets

- Standardize interactive targets to at least 44×44px. Current 28px color swatches, 13–20px icon controls, 1px carousel dots, 16px address checkbox, and narrow text actions do not meet that target.
- The visible swatch/icon can remain small inside a 44px button.
- Add safe-area padding to fixed mobile navigation and the PDP sticky purchase bar.

## Deferred prior-run recommendations — do not merge this round

The following were the highest-value additions in the prior storefront-improvement audit. They are **not authorized in the current test-remediation run**. References to prior IDs such as B-001/B-002/B-003/B-004/B-006/F-001 are historical and do not refer to the current B-101–B-106 backlog.

1. **UX-001 — Accessible overlay and focus foundation — P0:** shared dialog behavior plus visible global focus states for Search, Quick View, Size Guide, Cart Drawer, and icon controls.
2. **UX-002 — Make PDP option state and decision-point trust explicit — P1:** fieldset/radio semantics, named color swatches, precise incomplete/unavailable status, synchronized mobile CTA, and verified trust links below Add to Bag. Implement alongside B-001/B-002/B-003/F-001.
3. **UX-003 — Add fit-first collection filtering — P1:** size/color/in-stock/price filters, active chips, mobile filter drawer, and persistent card availability summary.

The larger gallery lightbox/swipe enhancement, shared account navigation, hero motion controls, and mobile-nav restructuring also remain deferred. A future PM should revalidate scope and code evidence before promoting any of these ideas.
