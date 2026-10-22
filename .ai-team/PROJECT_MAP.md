# Project Map

Audit date: 2026-10-22  
Authority: `.ai-team/TASK.md`  
Project posture: improve the existing storefront; do not rebuild it.

## Product and stack

Self Love is an English-language intimate-apparel storefront. The application is a Next.js 16.2.7 App Router project using React 19.2.4 and TypeScript 5.9.3. Tailwind CSS 4 supplies utility styling; Framer Motion and Embla power motion/carousels; Lucide supplies icons. Product and checkout data come from Shopify Storefront/Admin APIs, customer/auth/operational data come from Supabase, the browser cart uses Zustand persistence, transactional email uses Resend, analytics use PostHog, and AI previews optionally use Hugging Face.

The installed Next.js 16 documentation was checked for App Router metadata, special metadata files, images, Server/Client Components, and Route Handlers. Dynamic `params` are correctly treated as promises in current dynamic routes.

## Run, build, and test

| Purpose | Command | Notes |
|---|---|---|
| Local development | `npm run dev` | README default is `http://localhost:3000`; E2E uses port 3100. |
| Production build | `npm run build` | Runs `next build`. Requires production configuration; do not change `.env*` in this improvement round. |
| Production preview | `npm run start` | Run after a successful build. |
| Lint | `npm run lint` | ESLint 9 / Next.js 16 config. Passed in this audit. |
| Unit tests | `npm run test:unit` | Node test runner via `tsx`; 8/8 passed in this audit. |
| Full E2E/API | `npm run test:e2e` | Playwright; requires Docker and local Supabase. It builds into `.next-e2e`, starts the app at 3100, and uses a local Shopify mock. |
| API-only | `npm run test:api` | Same Playwright/local-service prerequisites. |
| Security | `npm run test:security` | Security suite; strict form is `npm run test:security:strict`. |
| Migration verification | `npm run test:migrations` | Python verifier against isolated local database states. |

Full build and Playwright were not run during this PM audit because the role is limited to non-mutating/read-only checks and Playwright performs a build, writes reports/outbox data, and resets local test data. See `tests/README.md` before running it. Never run Supabase reset commands without `--local`; this working copy is linked to a remote project.

## Route map and primary flows

### Public shopping

- `/`: home hero, new arrivals, best sellers, recently viewed; server page in `src/app/page.tsx`, hero in `src/components/ui/HeroCarousel.tsx`.
- `/collections/[handle]`: collection metadata/JSON-LD and catalog fetch in `src/app/(shop)/collections/[handle]/page.tsx`; sorting and quick view in `CollectionPageClient.tsx`.
- `/products/[handle]`: live product, reviews, related products, Product and Breadcrumb JSON-LD in `src/app/(shop)/products/[handle]/page.tsx`; selection/add-to-bag/fit UI in `ProductPageClient.tsx`.
- `/sale`: products with a valid compare-at price, in `src/app/sale/page.tsx`.
- Search is a header/bottom-nav modal rather than a URL route: `src/components/ui/SearchModal.tsx`, backed by `/api/catalog` and `src/hooks/useCatalog.ts`.
- `/pages/gift-card`: Shopify gift-card product and direct hosted checkout.

### Bag and checkout

1. `VariantSelector.tsx`, `QuickViewModal.tsx`, or a bag recommendation chooses a variant.
2. `src/store/cart.ts` persists cart lines in local storage; `CartSyncProvider.tsx` merges/saves signed-in carts to Supabase.
3. `CartDrawer.tsx` shows quantities, subtotal, wishlist actions, recommendations, gift card verification, and checkout errors.
4. `POST /api/shopify/cart` resolves local lines to Shopify variant GIDs and calls `createShopifyCart()` in `src/lib/shopify/cart.ts`.
5. The browser redirects to Shopify's `checkoutUrl`. A pending cart ID is retained and checked by `/api/shopify/cart/status` when the shopper returns.

### Account and post-purchase

- `/login`, `/account/**`, `/orders/**`, and `/returns/**` use Supabase auth/data. `src/proxy.ts` refreshes auth and protects account/order/return prefixes.
- Order history/detail: `src/components/orders/OrderHistoryClient.tsx` and `src/app/(account)/orders/**`.
- Returns: public policy at `/pages/returns`; authenticated workflow at `/returns` and `/returns/[id]`; API logic under `src/app/api/returns/**` and policy helpers in `src/lib/returns.ts`.
- Tracking: `/track` and `/track/[token]`, UI in `src/components/logistics/TrackingLookup.tsx`, API in `/api/logistics/track`.
- Wishlist, addresses, profile, fit profile, and membership live under `/account/**`.

### Help, trust, and compliance surfaces

- Size guide: `/pages/size-guide` plus `SizeGuideModal.tsx` beside the PDP size selector.
- Return policy: `/pages/returns`; privacy: `/pages/privacy`; terms: `/pages/terms`; contact: `/pages/contact`; FAQ: `/pages/faq`.
- Age gate: `src/components/layout/AgeGate.tsx`, mounted server-side from the root layout and remembered for 30 days.
- Privacy/trust messaging: `src/components/ui/PrivacyTrustBar.tsx`, the bag footer, and help pages.
- Shipping/fulfillment: `/pages/shipping` currently contradicts the active checkout flow and is a this-round backlog item.

## Key logic locations

| Concern | Primary files |
|---|---|
| Catalog source and normalization | `src/lib/products.ts`, `src/lib/shopify/queries.ts`, `src/lib/shopify/client.ts`, `src/mock/products.ts`, `src/mock/collections.ts` |
| Catalog visibility | `src/lib/catalog-visibility.ts` |
| Product page / variants | `src/app/(shop)/products/[handle]/**`, `src/components/product/VariantSelector.tsx`, `ProductGallery.tsx`, `FitAdvisor.tsx` |
| Collections / sale | `src/app/(shop)/collections/[handle]/**`, `src/app/sale/page.tsx` |
| Cart state / UI | `src/store/cart.ts`, `src/components/cart/CartDrawer.tsx`, `CartSyncProvider.tsx` |
| Checkout / gift cards | `src/app/api/shopify/cart/**`, `src/lib/shopify/cart.ts`, `src/app/api/shopify/gift-card/route.ts`, `src/lib/shopify/gift-card.ts` |
| Search | `src/components/ui/SearchModal.tsx`, `src/hooks/useCatalog.ts`, `src/app/api/catalog/route.ts` |
| Auth / account | `src/proxy.ts`, `src/lib/supabase/**`, `src/app/(account)/**` |
| Orders / returns / logistics | `src/app/(account)/orders/**`, `src/app/(account)/returns/**`, `src/lib/returns.ts`, `src/lib/logistics.ts` |
| SEO | `src/lib/seo.ts`, `src/app/layout.tsx`, `src/app/sitemap.ts`, `src/app/robots.ts`, `src/components/seo/JsonLd.tsx` |
| Tests | `tests/e2e/**`, `tests/api/**`, `tests/unit/**`, `tests/migrations/verify.py`, `playwright.config.ts` |

## SEO baseline

- Strong existing baseline: `metadataBase`, title template, descriptions, canonicals on public pages, Open Graph/Twitter metadata, generated OG image, one visible `h1` on audited public pages, Product/Breadcrumb/Organization/WebSite/ItemList JSON-LD, dynamic product/collection sitemap entries, robots exclusions for private routes, and `noindex` on account/tracking segments.
- Product galleries use Shopify alt text when present, but listing/search cards discard it and fall back to the title.
- A non-Vercel production deployment can silently emit `localhost:3100` canonicals and sitemap URLs because production URL validation only checks `VERCEL_ENV`.
- The home page reads the complete catalog three times per request path and is forced dynamic; this is retained as a future performance/SEO item.

## Fragile areas and constraints

- `ProductVariant.size` is currently a closed apparel-size union. Shopify values such as `34B`, `1X`, or numeric sizes collapse to `Free Size`, which can merge distinct purchasable variants.
- Product-level `price` is Shopify's minimum variant price, while the selected variant also has its own price/currency. Add-to-bag currently stores the minimum product price rather than the selected price.
- Several flows assume `product.images[0]` always exists. Shopify permits products without images.
- Production deliberately does not fall back to mock catalog data if Shopify fails. Development/E2E may use mocks.
- Root layout mounts many client-side global systems (auth-aware header, cart sync, analytics, age gate, two promotions), so missing public Supabase values affect every route.
- Production SEO depends on `NEXT_PUBLIC_SITE_URL`; production catalog/checkout depends on Shopify variables; authenticated and operational flows depend on Supabase variables/service role; referral rewards also depend on Shopify Admin scopes and Upstash/cron configuration.
- Security headers are centralized in `next.config.ts`. Do not alter provider setup, API keys, `.env*`, product data/prices, or deployment configuration in this round.
- The working tree was clean at first-audit start. Both PM audit passes write only `.ai-team/PROJECT_MAP.md` and `.ai-team/BACKLOG.md`; the UX agent owns `.ai-team/UX_AUDIT.md` and `.ai-team/DESIGN_SPEC.md`.

## UX baseline and implementation guardrails

- The existing restrained monochrome UI is intentional. Retain the current `wine`/`gold`/`ivory` Tailwind names for compatibility; `.ai-team/DESIGN_SPEC.md` defines semantic aliases and exact interaction states without a brand reset.
- Existing reusable patterns (`ProductCard`, `VariantSelector`, `PrivacyTrustBar`, Search/Quick View/Size Guide/Cart overlays) should be extended, not duplicated.
- Highest-risk UX gaps are incomplete dialog/focus behavior, ambiguous variant status, undersized controls, collection discovery without fit filters, and collisions among mobile fixed surfaces.
- The selected UX work is UX-001 through UX-003. Gallery inspection, mobile-nav restructuring, account navigation, hero controls, and bag hierarchy remain documented for a later run.
- Test responsive behavior at 320, 375, 768, 1024, and 1440 CSS pixels, plus keyboard, screen-reader semantics, reduced motion, and touch targets. Commerce correctness remains the release gate.

## Audit verification

- `npm run lint`: PASS (2026-10-22).
- `npm run test:unit`: PASS, 8 tests / 8 passed (2026-10-22).
- Production build: not run in this read-only audit.
- Playwright/API/security/migration suites: not run in this read-only audit; local Docker/Supabase prerequisites apply.
