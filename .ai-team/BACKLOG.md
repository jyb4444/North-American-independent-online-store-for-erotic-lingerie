# Prioritized Backlog

Final PM audit: 2026-10-22. This pass reconciles the first audit with `.ai-team/UX_AUDIT.md` and `.ai-team/DESIGN_SPEC.md`. Owner priorities remain purchase blockers first, then mobile UX, then SEO. Improve the current components and monochrome system; do not rebuild the application or introduce a parallel design system.

## Selected scope

15 items are marked **THIS ROUND**, the allowed maximum. Items are ordered by priority and purchase risk. The developer should implement overlapping work together: B-001/B-002/B-003/UX-002 on product options, B-007/SEO-002/UX-003 on discovery cards, and B-004/F-001/UX-001 on bag/checkout feedback. Detailed interaction values and states are authoritative in `.ai-team/DESIGN_SPEC.md`.

1. **B-001 — Bug — Preserve real Shopify size labels — P0 — THIS ROUND**
   - **Problem:** The catalog mapper accepts only `XS` through `XXL` plus `Free Size`; every other Shopify size (for example `34B`, `1X`, `2X`, or numeric sizing) becomes `Free Size`. Distinct purchasable variants can collapse into one visible option and the wrong Shopify variant can be ordered.
   - **Evidence:** `src/types/index.ts:1-4`; `src/lib/products.ts:124-130`; `src/lib/products.ts:172-187`.
   - **Expected result:** Preserve the merchant's trimmed size label, normalizing only true one-size aliases. Existing mock sizes and fit-advisor behavior continue to work.
   - **Acceptance check:** A unit/API fixture containing distinct `34B`, `36B`, `1X`, and `One Size` variants maps to distinct visible values (`34B`, `36B`, `1X`, `Free Size`); lint, type-check/build, and relevant tests pass.

2. **B-002 — Bug — Never enable add-to-bag for an unavailable or hidden variant — P0 — THIS ROUND**
   - **Problem:** After a size is selected, changing color resolves a variant without checking `stock > 0` on both the PDP and quick view. The Fit Advisor directly injects the first size match into parent state without syncing the visible selector, checking color, or checking inventory. These paths can enable Add to Bag for an out-of-stock or invisible selection.
   - **Evidence:** `src/components/product/VariantSelector.tsx:30-63`; `src/components/ui/QuickViewModal.tsx:54-84`; `src/app/(shop)/products/[handle]/ProductPageClient.tsx:247-254`.
   - **Expected result:** The selected variant is non-null only when the currently visible size/color combination exists and is in stock. A fit recommendation guides or synchronizes selection but cannot bypass required options or stock checks.
   - **Acceptance check:** Browser/component tests cover (a) selecting an in-stock size then an out-of-stock color/size combination on PDP and quick view and (b) accepting a fit recommendation with multiple colors; every invalid/incomplete state keeps Add to Bag disabled and no cart line is created.

3. **B-003 — Bug — Use the selected variant's price and currency throughout the purchase UI — P0 — THIS ROUND**
   - **Problem:** Shopify maps per-variant price/currency, but PDP and quick-view add-to-bag store `product.price` (the minimum variant price), and all purchase UI hardcodes `$`. The bag subtotal can disagree with the selected variant and with Shopify checkout.
   - **Evidence:** `src/lib/products.ts:162-185`; `src/app/(shop)/products/[handle]/ProductPageClient.tsx:61-76`; `src/components/ui/QuickViewModal.tsx:87-102`; `src/components/cart/CartDrawer.tsx:523-525`; `src/types/index.ts:8-10,56-69`.
   - **Expected result:** Selected variant price and currency drive PDP/quick-view selected-price display, stored cart line price/currency, line totals, and subtotal. Existing persisted carts are handled safely. Use locale/currency formatting rather than assuming USD.
   - **Acceptance check:** A test product with two differently priced variants and a non-USD currency shows the chosen price on PDP/quick view and in the bag; subtotal matches the chosen line; checkout still uses Shopify variant IDs; lint/build/tests pass.

4. **B-004 — Bug — Reject checkout when any cart line cannot be resolved — P0 — THIS ROUND**
   - **Problem:** The checkout API filters unresolved items. If at least one item resolves, it creates a Shopify cart with only those lines, silently dropping the others while redirecting the shopper to checkout.
   - **Evidence:** `src/app/api/shopify/cart/route.ts:45-55`; `src/app/api/shopify/cart/route.ts:62-73`.
   - **Expected result:** Checkout is all-or-nothing: every submitted item resolves to a valid Shopify merchandise ID and valid quantity, otherwise the API returns a clear 4xx error and does not call Shopify cart creation.
   - **Acceptance check:** An API test posts one valid and one unresolvable line, asserts a 4xx response with actionable copy, and asserts that zero Shopify carts were created; the all-valid case still redirects successfully.

5. **B-008 — Bug — Stop advertising an unenforced "first style free" offer — P0 — THIS ROUND**
   - **Problem:** A global popup promises a free first style and signup only writes a user metadata flag. No checkout, discount, fulfillment, or redemption logic reads that flag, so the customer is promised a price the purchase flow cannot honor. The popup also says ordering is not open although Shopify checkout is active.
   - **Evidence:** `src/components/promotion/FirstFreeSignupModal.tsx:77-96`; `src/app/(account)/login/page.tsx:52-63`; repository search finds no consumer of `first_free_offer_reserved`.
   - **Expected result:** No visitor sees or reserves the unfulfilled offer. For this round, disable/remove the promotional entry point and its misleading visible promise without changing payment/provider configuration. A properly specified promotion can return in a future owner-approved project.
   - **Acceptance check:** Root layout no longer renders the popup; no public/signup UI promises a free product; the age-gate/popup E2E test is updated to the truthful behavior; lint/build/tests pass.

6. **UX-001 — UX — Add an accessible overlay and focus foundation — P0 — THIS ROUND**
   - **Problem:** Search, Quick View, Size Guide, and Cart have inconsistent dialog semantics and do not consistently trap focus, restore it to the trigger, lock background scroll, or name icon controls. The site also lacks a global visible `:focus-visible` treatment, while animated overlays do not consistently honor reduced-motion preferences.
   - **Evidence:** `src/app/globals.css:32-61`; `src/components/ui/SearchModal.tsx:51-80`; `src/components/ui/QuickViewModal.tsx:108-129`; `src/components/ui/SizeGuideModal.tsx:9-33`; `src/components/cart/CartDrawer.tsx:356-397`.
   - **Expected result:** Extend the existing overlays with the shared S-01/S-02 behavior in `.ai-team/DESIGN_SPEC.md`: labelled modal semantics, initial focus, Tab/Shift+Tab containment, Escape/backdrop close, body scroll lock, trigger focus return, 44px labelled close controls, visible focus, and reduced-motion behavior. Header menu/user controls expose their expanded state. Do not replace the overlays or add a new UI framework.
   - **Acceptance check:** Keyboard tests open, traverse, close, and return focus from Search, Quick View, Size Guide, and Cart without reaching background controls; icon-only controls have accessible names; global focus is visibly rendered; reduced-motion emulation removes nonessential overlay transforms/autoplay; lint/build/tests pass.

7. **B-005 — Bug — Enforce purchasable quantity limits before checkout — P1 — THIS ROUND**
   - **Problem:** PDP and bag increment controls are unbounded, while the checkout API rejects quantities above 99. The UI also allows a shopper to exceed known selected-variant inventory, causing a late checkout failure.
   - **Evidence:** `src/app/(shop)/products/[handle]/ProductPageClient.tsx:186-192`; `src/store/cart.ts:64-73`; `src/components/cart/CartDrawer.tsx:504-520`; API limit at `src/app/api/shopify/cart/route.ts:32-35`.
   - **Expected result:** Quantity is constrained to 1–99 and, when a trustworthy finite stock count is known, to available stock. Buttons expose disabled state and accessible explanation at the limit; persisted invalid quantities cannot proceed silently.
   - **Acceptance check:** Tests cannot increment above 99 or known stock on PDP/bag; decrement/removal still works; an invalid persisted quantity produces a clear correction/error instead of a generic checkout failure.

8. **B-006 — Bug — Do not add an arbitrary recommendation variant — P1 — THIS ROUND**
   - **Problem:** The bag recommendation action adds `variants[0]` without checking stock and without asking the shopper to choose intimate-apparel size/color. It can add an unavailable or unwanted option.
   - **Evidence:** `src/components/cart/CartDrawer.tsx:335-353`; recommendation rendering uses the same first variant at `src/components/cart/CartDrawer.tsx:573-610`.
   - **Expected result:** Recommendation cards route the shopper to choose options (or open a selector) instead of silently choosing the first variant. No unavailable variant can be added.
   - **Acceptance check:** With a product whose first variant is out of stock and later variants are available, the recommendation does not create a cart line without explicit option choice; the CTA opens/navigates to a valid choice flow.

9. **B-007 — Bug — Render live products safely when Shopify has no image — P1 — THIS ROUND**
   - **Problem:** Shopify images are optional, but product cards, search, galleries, bag recommendations, and cart lines assume `images[0]` is a valid `next/image` source. A published product without media can crash or produce an invalid image request across core routes.
   - **Evidence:** Mapping permits an empty array at `src/lib/products.ts:162-167`; assumptions at `src/components/product/ProductCard.tsx:32-40`, `src/components/product/ProductGallery.tsx:21-27,75-81`, and `src/components/ui/SearchModal.tsx:95-105`.
   - **Expected result:** A tasteful, brand-safe local placeholder/fallback is used wherever product media is missing; gallery controls remain valid; the product remains purchasable.
   - **Acceptance check:** A catalog fixture with `images: []` renders collection, search, quick view, PDP, and bag without console/page errors or broken `Image` sources; meaningful fallback alt text is present.

10. **B-009 — Bug — Footer newsletter must not report failed subscriptions as success — P1 — THIS ROUND**
   - **Problem:** The footer ignores HTTP status and swallows network errors, then always displays “You're on the list.” This conflicts with the correctly handled newsletter slide and gives false confirmation.
   - **Evidence:** `src/components/layout/Footer.tsx:8-29`; the API returns validation/rate-limit/server errors at `src/app/api/newsletter/route.ts:7-34`; correct handling exists at `src/components/ui/NewsletterSlide.tsx:63-84`.
   - **Expected result:** Footer checks `res.ok`, shows an accessible error without clearing the form, prevents duplicate submits while sending, and shows success only after an OK response.
   - **Acceptance check:** Browser tests stub 500 and 200 responses; 500 renders an alert and no success copy, retry remains possible, and 200 renders success.

11. **F-001 — Feature — Make shipping/privacy guidance consistent with the active store — P1 — THIS ROUND**
   - **Problem:** The public fulfillment page says checkout is still being prepared and ordering is disabled, while the bag and gift-card flows actively redirect to Shopify checkout. The page metadata promises delivery/discreet-packaging information that the body does not provide, while the bag makes an unverified universal billing-statement claim.
   - **Evidence:** `src/app/pages/shipping/page.tsx:8-27`; metadata at `src/app/pages/shipping/layout.tsx:3-8`; active redirect at `src/components/cart/CartDrawer.tsx:38-66`; billing claim at `src/components/cart/CartDrawer.tsx:688-693`.
   - **Expected result:** Public copy truthfully describes the current hosted checkout and what is shown there, links to contact/returns where useful, and makes only packaging/billing privacy claims supported by the implemented process. Do not invent delivery regions, prices, times, or alter provider setup.
   - **Acceptance check:** No public page says ordering is unavailable; no absolute discreet-packaging/billing claim remains unless backed by explicit in-repo configuration/content; shipping page title/description/body agree and relevant internal links resolve.

12. **SEO-001 — SEO — Prevent localhost canonicals on non-Vercel production — P1 — THIS ROUND**
   - **Problem:** `NEXT_PUBLIC_SITE_URL` validation runs only when `VERCEL_ENV === 'production'`. A self-hosted production with `NODE_ENV=production` and no/invalid site URL is indexable and emits `http://localhost:3100` in canonicals, Open Graph, JSON-LD, robots, and sitemap.
   - **Evidence:** `src/lib/seo.ts:3-19,21-38`; indexing decision at `src/app/layout.tsx:19-37`; sitemap/robots consume `absoluteUrl` in `src/app/sitemap.ts:27-46` and `src/app/robots.ts:9-17`.
   - **Expected result:** Any real production runtime/build requires a valid public HTTPS site URL (or safely noindexes/fails closed). The explicitly isolated E2E build may continue using localhost:3100.
   - **Acceptance check:** Unit tests cover Vercel production, non-Vercel `NODE_ENV=production`, preview, development, and the explicit E2E exception; real production rejects missing/localhost/non-HTTPS URLs, while local E2E build remains functional.

13. **UX-002 — UX — Make PDP option state, fit context, and trust explicit — P1 — THIS ROUND**
   - **Problem:** Color/size controls are undersized and rely on `title`, the current incomplete or invalid combination is not announced, the sticky CTA can ask only for size when color is also required, the generic chart can imply unsupported conversions for merchant-specific labels, and purchase reassurance is absent at Add to Bag.
   - **Evidence:** `src/components/product/VariantSelector.tsx:64-151`; `src/app/(shop)/products/[handle]/ProductPageClient.tsx:168-221,247-254`; `src/components/ui/SizeGuideContent.tsx:1-55`; `src/components/ui/PrivacyTrustBar.tsx:1-62`.
   - **Expected result:** In coordination with B-001/B-002/B-003/F-001, use fieldset/legend semantics and named 44px controls; expose one live selection/availability message; keep desktop and sticky mobile CTA state/copy aligned; show the chosen variant price; identify the chart as general guidance without translating bra/numeric labels; and render the existing trust pattern below the CTA with only verified checkout, returns, and shipping language. Follow UX-002 in `.ai-team/DESIGN_SPEC.md`.
   - **Acceptance check:** Keyboard and screen-reader checks expose named color/size state; incomplete, unavailable, and Fit Advisor-driven states never enable Add to Bag; desktop/mobile CTA and live status agree; merchant-specific labels are not mapped to the general chart; selected price matches the bag; the nearby returns/shipping links resolve and contain no unsupported privacy claim; lint/build/tests pass.

14. **UX-003 — UX — Add fit-first collection filters and persistent availability summaries — P1 — THIS ROUND**
   - **Problem:** Collections provide sorting only, while sizes appear primarily on pointer hover. Mobile shoppers cannot narrow to an in-stock size/color or understand basic card availability without opening each product.
   - **Evidence:** `src/app/(shop)/collections/[handle]/CollectionPageClient.tsx:35-157`; `src/components/product/ProductCard.tsx:18-124`.
   - **Expected result:** Extend the existing collection client with local, catalog-derived in-stock, size, color, and price filters; accessible desktop controls and a mobile dialog/drawer; removable active chips; result count and no-match recovery; filters preserved while sorting; and a concise in-stock size/color summary on cards. Use merchant labels from B-001 and the shared dialog behavior from UX-001. Follow UX-003 in `.ai-team/DESIGN_SPEC.md`; do not change product data.
   - **Acceptance check:** Tests filter by an in-stock merchant size and color on mobile and desktop, remove one filter, clear all, and change sort without losing filter state; the result count is announced; zero matches show a recovery action; cards expose availability without hover and name colors accessibly; lint/build/tests pass.

15. **SEO-002 — SEO — Reuse merchant-authored image alt text in product discovery — P2 — THIS ROUND**
   - **Problem:** Shopify image alt text is retained in the product model and used in the PDP gallery, but ProductCard and search/category thumbnails discard it and always use the product title.
   - **Evidence:** Alt mapping at `src/lib/products.ts:166-167,211-213`; PDP usage at `src/components/product/ProductGallery.tsx:75-81`; discarded in `src/components/product/ProductCard.tsx:35-40` and `src/components/ui/SearchModal.tsx:95-101,121-127`.
   - **Expected result:** Discovery images use the matching non-empty merchant alt text when present and a concise product-title fallback otherwise; decorative duplicate thumbnails may use empty alt where appropriate.
   - **Acceptance check:** Render tests verify authored alt is exposed on the primary product card/search image, empty/null alt data falls back safely, and repeated decorative thumbnails do not add noisy duplicate descriptions.

## Future backlog

16. **UX-004 — UX — Make product media inspection work by keyboard and touch — P1**
   - **Problem:** Gallery zoom is mouse-only, thumbnails lack selected/control semantics, mobile lacks an explicit fullscreen inspection flow, and video autoplay does not consult reduced-motion preference.
   - **Evidence:** `src/components/product/ProductGallery.tsx:37-176`.
   - **Expected result:** Implement N-01 in `.ai-team/DESIGN_SPEC.md`: labelled main-media button, accessible fullscreen gallery, previous/next and thumbnail state, touch navigation, and reduced-motion-safe video. Reuse B-007 missing-image behavior.
   - **Acceptance check:** Keyboard and touch tests can open, navigate, and close media inspection with focus returned; thumbnail state is announced; reduced-motion mode does not autoplay video; empty media remains safe.

17. **UX-005 — UX — Consolidate mobile navigation and fixed-surface coordination — P1**
   - **Problem:** Header and bottom navigation duplicate Search, Bag, and Account; bottom navigation lacks safe-area accommodation and descendant active states; independently positioned consent, promotion, cart, search, and PDP surfaces can overlap.
   - **Evidence:** `src/components/layout/Header.tsx:66-151`; `src/components/layout/MobileBottomNav.tsx:18-88`; `src/components/layout/CookieConsent.tsx:30-68`; `src/app/layout.tsx:60-87`.
   - **Expected result:** Implement N-02 plus one overlay priority policy from `.ai-team/DESIGN_SPEC.md`: distinct header/bottom-nav jobs, useful Shop tab, descendant active state, 44px targets, safe-area variables, and no fixed CTA/consent/dialog collisions.
   - **Acceptance check:** At 320px and 375px widths, primary navigation has no duplicate controls, active descendants are correct, all targets meet 44px, and opening each fixed surface leaves the active dialog/CTA unobscured.

18. **UX-006 — UX — Add shared account navigation and safer form/destructive states — P1**
   - **Problem:** Account subpages rely on one-off back links, bottom navigation does not highlight account descendants, form feedback is inconsistent, and address deletion is immediate from undersized unlabelled icon controls.
   - **Evidence:** `src/app/(account)/account/page.tsx:20-91`; `src/app/(account)/layout.tsx:1-16`; `src/components/account/AddressManager.tsx:169-278`; `src/components/layout/MobileBottomNav.tsx:29-38`.
   - **Expected result:** Implement S-03 and N-03 in `.ai-team/DESIGN_SPEC.md`: shared account navigation/current state, announced pending/error/success feedback, 44px labelled address controls, and a focus-managed deletion confirmation that preserves errors.
   - **Acceptance check:** Keyboard tests navigate account sections, identify current location, and cancel/confirm address deletion; failure keeps the confirmation open with an alert; forms retain input on failure and announce status; mobile Account remains active on descendants.

19. **UX-007 — UX — Make the home hero accessible and surface verified trust early — P1**
   - **Problem:** Hero contrast depends on each photograph, controls are undersized/unlabelled, autoplay lacks pause and reduced-motion behavior, and the existing home trust pattern is not rendered before product discovery.
   - **Evidence:** `src/components/ui/HeroCarousel.tsx:24-154`; `src/app/page.tsx:16-49`; `src/components/ui/PrivacyTrustBar.tsx:1-62`.
   - **Expected result:** Implement N-04 in `.ai-team/DESIGN_SPEC.md`: stable dark media scrim and light hero text, labelled 44px controls, slide status, pause/play and reduced-motion behavior, plus the existing trust bar with verified policy links between hero and products.
   - **Acceptance check:** Automated/manual contrast checks pass on every slide; keyboard and screen-reader users can identify and control the carousel; reduced motion stops autoplay; all home trust links resolve and make no unsupported fulfillment claim.

20. **UX-008 — UX — Clarify bag hierarchy and enlarge critical controls — P1**
   - **Problem:** The 448px bag drawer gives secondary recommendations, wishlist, gift card, trust copy, and primary line/checkout actions similar visual weight; quantity/remove/close controls are often below 44px.
   - **Evidence:** `src/components/cart/CartDrawer.tsx:356-703`.
   - **Expected result:** Keep existing features but prioritize item list and a sticky summary/checkout footer, make secondary sections collapsible where appropriate, and give critical controls 44px targets. Coordinate with B-004/B-005/B-006/F-001/UX-001.
   - **Acceptance check:** At mobile widths the subtotal, checkout failure, and CTA remain reachable without overlap; all critical controls meet 44px; secondary content can be collapsed; checkout errors are announced and focused without losing cart contents.

21. **SEO-003 — SEO — Avoid three full catalog reads on the dynamic home route — P2**
   - **Problem:** Home calls `getNewArrivals()`, `getBestsellers()`, and `getAllProducts()` concurrently; the first two each call the full catalog again under Shopify. The route is forced dynamic, adding avoidable server work to the highest-traffic/SEO landing page.
   - **Evidence:** `src/app/page.tsx:16-29`; `src/lib/products.ts:323-336`.
   - **Expected result:** Read the catalog once per home render and derive new/bestseller/hot lists without changing visible ordering semantics.
   - **Acceptance check:** A request-level test/spied data source records one full catalog retrieval for `/`; rendered sections retain their expected products; build/tests pass.

22. **SEO-004 — SEO — Remove repetitive brand text from the home document title — P2**
   - **Problem:** Root title template appends `| Self Love`, while the home page title already begins with `Self Love`, producing a repetitive resolved title.
   - **Evidence:** `src/app/layout.tsx:21-24`; `src/app/page.tsx:10-14`.
   - **Expected result:** Home has a concise, unique branded title; child product/collection/help titles continue to use the global template.
   - **Acceptance check:** Metadata test asserts exactly one brand occurrence in the resolved home title and correct templating on at least one child page.

23. **F-002 — Feature — Replace the placeholder About page before indexing it — P3**
   - **Problem:** The About page is only “coming soon” copy and is intentionally `noindex`; it cannot currently add brand trust or internal-link value.
   - **Evidence:** `src/app/pages/about/page.tsx:1-10`; `src/app/pages/about/layout.tsx:3-10`; there is no About link in `src/components/layout/Footer.tsx:75-128`.
   - **Expected result:** After the owner supplies approved brand facts, publish substantive brand/story/contact trust content, add a footer link, then remove `noindex` and add the route to the sitemap.
   - **Acceptance check:** Approved non-placeholder content exists; public footer link resolves; metadata is indexable with canonical/OG tags; `/pages/about` appears once in sitemap. Do not invent brand history.

## Counts

| Area | Count | IDs |
|---|---:|---|
| Bug | 9 | B-001, B-002, B-003, B-004, B-005, B-006, B-007, B-008, B-009 |
| Feature | 2 | F-001, F-002 |
| UX | 8 | UX-001, UX-002, UX-003, UX-004, UX-005, UX-006, UX-007, UX-008 |
| SEO | 4 | SEO-001, SEO-002, SEO-003, SEO-004 |
| **Total** | **23** | **15 THIS ROUND; 8 future** |

**THIS ROUND IDs:** B-001, B-002, B-003, B-004, B-008, UX-001, B-005, B-006, B-007, B-009, F-001, SEO-001, UX-002, UX-003, SEO-002.
