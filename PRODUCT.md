# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary users are adults (18+) shopping for intimate apparel, lingerie, and hosiery. They need to browse privately, understand fit and availability, compare products, and complete a purchase with confidence. Returning customers also manage wishlists, orders, delivery tracking, returns, rewards, and saved fit information.

## Product Purpose

Self Love is an ecommerce storefront for curated intimate apparel. It should make a sensitive purchase feel clear, respectful, discreet, and low-pressure while giving shoppers enough product, fit, delivery, and returns information to make a confident decision.

Success means shoppers can quickly find an appropriate product, understand what they are buying, choose an available variant and size, and reach checkout without losing trust or orientation.

## Positioning

The product combines an editorially curated storefront with practical fit guidance, private-shopping reassurance, and post-purchase support. The durable differentiator is not a specific visual style; it is the combination of self-directed discovery, fit confidence, and discreet service throughout the shopping journey.

## Operating Context

- First-time visitors pass an adult age confirmation before browsing.
- Shoppers discover products through the homepage, collections, search, sale, recommendations, and recently viewed items.
- Product decisions depend on imagery, price, variants, stock, size guidance, reviews, and related products.
- The purchase path includes wishlist, quick view, cart, Shopify checkout, and gift cards.
- Returning customers use account, order history, addresses, fit profile, tracking, returns, referral, membership, and rewards features.
- The experience is used heavily on mobile and must remain comfortable for one-handed touch interaction.

## Capabilities and Constraints

- Existing Next.js, React, Tailwind CSS, Shopify, Supabase, Zustand, Framer Motion, PostHog, and Playwright architecture must be preserved.
- Existing routes, commerce behavior, authentication, data integrations, SEO, analytics, and tests must continue to work.
- Product facts, prices, ratings, inventory, reviews, shipping, return terms, promotions, and social proof must come from real project data; future work must not fabricate them.
- The site currently serves English content. Broader localization requirements are an open product decision.
- The storefront uses remote catalog imagery with varied source quality and aspect ratios; layouts must tolerate that variance.

## Brand Commitments

- Preserve the product name “Self Love” and the existing logo asset unless the user explicitly requests a rebrand.
- The voice should be adult, respectful, body-positive, calm, and direct—never euphemistic, juvenile, clinical, coercive, or sensationalized.
- Privacy, discretion, fit confidence, and user autonomy should be visible through useful information and interaction design rather than unsupported claims.
- The visual identity may be refined substantially; the current white/gray/black token implementation is not treated as a binding brand system.

## Evidence on Hand

- Real catalog products, variants, availability, prices, ratings, reviews, and product imagery are available through the project’s Shopify-backed data layer.
- Existing product and commerce behavior is represented in `src/app`, `src/components`, `src/lib`, and Playwright coverage under `tests/e2e`.
- The existing logo is available at `public/logo.png`.
- No verified press, customer logos, testimonials, or performance claims were supplied; future design must not invent them.

## Product Principles

1. Protect dignity and autonomy at every step.
2. Make fit, availability, privacy, and fulfillment expectations clear before commitment.
3. Let real products and useful guidance carry the experience; avoid decorative intimacy tropes.
4. Keep discovery expressive and memorable while keeping purchase and account tasks predictable.
5. Preserve working commerce behavior and prove improvements across mobile, keyboard, and failure states.

## Accessibility & Inclusion

The experience must support keyboard navigation, visible focus, reduced motion, readable contrast, semantic controls, screen-reader labels, touch targets of at least 44px, zoom, and resilient layouts for long content. Product language and imagery should avoid assuming a single body type, gender expression, relationship status, or reason for purchase.
