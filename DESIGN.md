# Self Love interface direction

## Private Edit

Self Love should feel like a mature fashion editorial made private: calm, tactile, direct, and never performative. The interface supports self-directed discovery rather than pushing urgency or fantasy. Product imagery carries the emotion; fit, privacy, fulfillment, and returns carry the trust.

## Visual foundations

- **Paper:** `#F4F0E9` for the primary canvas.
- **Soft surface:** `#EBE4DA` and `#DED5C9` for quiet separation.
- **Ink:** `#171311` for primary text and dark surfaces.
- **Muted ink:** `#4F4640` and `#776D66` for supporting copy.
- **Oxblood:** `#741F2D` for primary actions and meaningful emphasis. Use sparingly.
- **Type:** Literata, self-hosted by `next/font`. Display headings use medium weight, tight tracking, and short lines. Body copy stays at 15–17px with generous leading.
- **Shape:** predominantly square corners. Circles are reserved for the existing logo, color swatches, and compact status badges.
- **Depth:** no decorative shadows or glass cards. Use surface changes, spacing, and image scale.

## Layout and hierarchy

- The homepage hero uses a split stage: editorial copy and practical reassurance on one side, a large real product/lifestyle image on the other.
- Alternate dense product areas with spacious editorial statements so the page has rhythm instead of a stack of identical sections.
- Product cards prioritize image, name, price, availability, then secondary fit guidance.
- Navigation labels use sentence case and plain language. Keep the full catalog, hosiery, and sale paths obvious.
- On mobile, imagery leads, content follows, and all controls remain at least 44px tall.

## Interaction

- Motion is quiet and functional: slow carousel transitions and small image scale changes only.
- Respect `prefers-reduced-motion` globally.
- Every icon-only control requires an accessible name.
- Focus rings use oxblood with a clear offset.

## Content rules

- Write with dignity and autonomy. Avoid gender assumptions, pressure, euphemistic hype, and invented claims.
- State what matters: fit, materials, availability, discreet packaging, delivery, and returns.
- Use “private sale” instead of urgency language and “the edit” instead of shouting category labels.

## Implementation notes

The source of truth for tokens is `src/app/globals.css`. Shared shell and discovery components live in `src/components/layout`, `src/components/ui`, and `src/components/product`. New pages should reuse these tokens and the hierarchy above before introducing new variants.
