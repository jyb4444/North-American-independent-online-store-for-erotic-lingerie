# Project Map

PM audit finalized after UX merge: 2026-10-22
Authority: `.ai-team/TASK.md`

## Run scope and baseline

This is an existing English-language intimate-apparel storefront. The owner authorized exactly one remediation: the failing backdrop-close/focus assertion at `tests/e2e/remediation.spec.ts:25-35`. No rebuild, merchandising, pricing, promotion, policy-copy, unrelated UX, or unrelated SEO work is in scope.

The owner's local full-suite evidence in `.ai-team/LOCAL_TEST_RESULTS.txt` is **233 passed, 1 failed, 4 skipped**. The only failure is:

`tests/e2e/remediation.spec.ts:25` — search, size guide, quick view, and bag trap focus, close from their backdrops, and restore focus.

The failure screenshot and trace show that the click at `(4, 700)` leaves the Search dialog mounted and `document.body.style.overflow` remains `hidden`. Therefore the assertion at line 35 does not prove a focus-restoration defect: the close transition never begins.

## Technology and integrations

- Next.js **16.2.7** App Router, React **19.2.4**, TypeScript **5.9.3**, Tailwind CSS 4.
- Framer Motion for overlays/transitions; Embla for carousels; Lucide for icons.
- Shopify Storefront API for catalog, variants, cart/checkout, and gift cards. `src/lib/products.ts` uses mock catalog data only for development and the isolated E2E environment; production failures do not silently fall back.
- Supabase for authentication and customer/account data; SQL migrations live in `supabase/migrations/`.
- Zustand persists the client bag in `src/store/cart.ts`.
- PostHog, Resend, and an optional Hugging Face image-preview route support analytics, email, and AI previews.

The repository `AGENTS.md` warns that this Next.js release differs from older conventions. Relevant installed App Router documentation was checked under `node_modules/next/dist/docs/01-app/`; developers must repeat that check before application-code changes.

## Run, build, and test

| Purpose | Command | Notes |
|---|---|---|
| Develop | `npm run dev` | README default: `http://localhost:3000`. |
| Lint | `npm run lint` | Required after implementation. |
| Type-check | `npx tsc --noEmit` | No dedicated package script. |
| Unit | `npm run test:unit` | Node test runner over `tests/unit/*.test.ts`. |
| Build | `npm run build` | Required after implementation. |
| Full Playwright | `npm run test:e2e` | Builds to `.next-e2e`, starts Shopify mock and Next on port 3100, and uses local Supabase. Cannot run in this sandbox per owner. |
| Targeted owner rerun | `npx playwright test tests/e2e/remediation.spec.ts --project=e2e-chrome` | Exact file that must be rerun locally for this task. |
| API / security | `npm run test:api`; `npm run test:security`; `npm run test:security:strict` | Playwright/local-service harness. |
| Migrations | `npm run test:migrations` | Python verifier against isolated local database states. |

This PM pass used the supplied local result and read-only inspection only. Lint, type-check, unit, and build results must be recorded by the developer/reviewer after the change.

## Routes and primary user flows

### Shopping

- `/`: hero carousel, new arrivals, best sellers, and recently viewed (`src/app/page.tsx`).
- `/collections/[handle]`: collection metadata, filters, sorting, product cards, and Quick View (`src/app/(shop)/collections/[handle]/`).
- `/products/[handle]`: live product data, gallery, variant selection, fit guidance, reviews, related products, and add-to-bag (`src/app/(shop)/products/[handle]/`).
- `/sale`: active compare-at-price products.
- Header and mobile navigation expose Search; `SearchModal.tsx` queries the catalog through `useCatalog` / `/api/catalog`.
- `/pages/gift-card`: Shopify-backed gift-card purchase flow.

### Bag and checkout

1. PDP or Quick View selects an available merchant variant.
2. `src/store/cart.ts` adds and caps quantities by known stock, persisting bag state locally.
3. `src/components/cart/CartDrawer.tsx` presents empty/error/loading states and submits checkout.
4. `src/app/api/shopify/cart/route.ts` validates client lines, resolves legacy/mock items, and calls `src/lib/shopify/cart.ts`.
5. Shopify returns the hosted checkout URL and the browser redirects there.

### Account and post-purchase

- `/login`, `/account/**`, `/orders/**`, and `/returns/**` use Supabase; `src/proxy.ts` refreshes sessions and protects private prefixes.
- Account profile, addresses, fit profile, membership, wishlist, order history/detail, return creation/detail/cancellation, and return tracking are implemented under `src/app/(account)/`.
- `/track` and `/track/[token]` expose shipment lookup.

### Supporting content and APIs

- Public content: about, contact, FAQ, privacy, terms, shipping, returns, size guide, referral, and gift card under `/pages/**`.
- Route handlers cover catalog, checkout, gift cards, reviews, returns, logistics, email/newsletter/contact, membership/referrals, Shopify OAuth/webhooks, and scheduled tasks.

## Key logic locations

| Concern | Primary locations |
|---|---|
| Catalog and Shopify normalization | `src/lib/products.ts`, `src/lib/shopify/client.ts`, `src/lib/shopify/queries.ts`, `src/mock/` |
| Collection filtering/sorting | `src/app/(shop)/collections/[handle]/CollectionPageClient.tsx` |
| PDP and variants | `src/app/(shop)/products/[handle]/`, `src/components/product/VariantSelector.tsx` |
| Search | `src/components/ui/SearchModal.tsx`, `src/hooks/useCatalog.ts`, `src/app/api/catalog/route.ts` |
| Accessible overlays | `src/components/ui/useAccessibleDialog.ts`, Search/Size Guide/Quick View/Cart components |
| Bag and checkout | `src/store/cart.ts`, `src/components/cart/CartDrawer.tsx`, `src/app/api/shopify/cart/route.ts`, `src/lib/shopify/cart.ts` |
| Auth/account | `src/proxy.ts`, `src/lib/supabase/`, `src/app/(account)/` |
| SEO | `src/lib/seo.ts`, `src/components/seo/JsonLd.tsx`, route metadata, `src/app/sitemap.ts`, `src/app/robots.ts` |
| Tests | `tests/e2e/`, `tests/api/`, `tests/unit/`, `tests/migrations/` |

## Focused defect analysis

- `Header.tsx:76` creates a sticky `z-50` header with `backdrop-blur-md`, and `Header.tsx:121` mounts `SearchModal` inside that header subtree.
- `SearchModal.tsx:51-58` renders a `fixed inset-0` backdrop and fixed panel. In the recorded browser artifact, the backdrop is not an exposed full-viewport target; the click at `(4, 700)` lands outside it and the dialog remains visible.
- `useAccessibleDialog.ts:17` records the active opener when the dialog opens, and its cleanup at `useAccessibleDialog.ts:54-60` restores focus. Since `open` never becomes false, that cleanup correctly does not run.
- The screenshot (`test-failed-1.png`) and post-click trace both retain the Search dialog. This distinguishes the failure from an app that closes but fails to restore focus.
- Unlike Search, the Size Guide, Quick View, and Cart overlays are mounted outside the backdrop-filtered header context or own their full-screen overlay geometry; the supplied suite reports no separate failure for them.

The minimal product correction is to mount the desktop Search overlay outside the sticky/backdrop-filtered header containing context (or portal it to `document.body`) so the existing backdrop truly spans the viewport. The existing coordinate then exercises a real backdrop click, closes the dialog, and allows the already-present focus cleanup to run. Do not change the shared focus hook without new evidence.

## SEO and adult-store compliance snapshot

No SEO or compliance change is authorized this run, but the audit confirmed the existing foundations:

- Root and public-route title/description metadata, canonical URLs, Open Graph/Twitter fields, dynamic product/collection metadata, robots, and sitemap are implemented through `src/lib/seo.ts`, route exports, `src/app/robots.ts`, and `src/app/sitemap.ts`.
- Organization/WebSite, Product, BreadcrumbList, and collection/home ItemList JSON-LD are present. Product image alt text flows from merchant data with fallbacks.
- Public routes use a single visible `h1` pattern; the home hero owns the page `h1` while later sections use `h2`.
- An 18+ gate is rendered before hydration (`AgeGate.tsx`). Size guidance and a dedicated returns policy exist. Private-bag/discreet-browsing messaging exists in product/cart trust UI.
- Shipping/return/privacy wording is explicitly recommendation-only under the owner rules and was not changed or added to the backlog.

## Fragile areas and constraints

- Keep the change to the single Search backdrop/focus scenario. Do not alter promotions, prices, policy text, or unrelated behavior.
- Do not weaken, skip, or delete the Playwright assertion. A passing test must demonstrate a real user-clickable backdrop close and focus return.
- `useAccessibleDialog` maintains a module-level open-dialog count for body scroll locking; preserve nested-dialog cleanup behavior.
- Search is instantiated independently in desktop header and mobile bottom navigation. Fix the desktop mounting context without creating simultaneous open instances or regressing mobile Search.
- E2E uses one worker and an isolated `.next-e2e` output. Local Supabase and the Shopify mock are required; never point tests at production services.
- Shopify catalog fallback is allowed only in development/isolated E2E. Production configuration failures must continue to fail closed.
