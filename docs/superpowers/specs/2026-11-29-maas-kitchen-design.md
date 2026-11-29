# Maa's Kitchen: home page wow layer (design)

## Why
Visitor should feel "walked into Maa's kitchen" in 10 seconds, then try more than one snack. Motion must point at products, not decorate.

## Goals
- Intro: existing diya intro grows into a ~3s kitchen scene. Tap to skip. Shown once per session.
- Dabba lid opens, snacks spill into the shop section on scroll.
- Touch reactive: snack cards wobble/lean toward finger; steam follows scroll; Mathu greets by time of day.
- Cross-sell: after add-to-jhola, Mathu points to a snack that pairs with it (links to its card / `?add=` on Dabba page).
- Magic Glyphs free (MIT) animated icons for jhola, ghee drop, WhatsApp, allergy marks (only if license/offline-safe; else inline SVG).

## Non-goals
Separate welcome page, scroll-story rewrite, new dependencies beyond Magic Glyphs icons, dark-glass style.

## Anti-goals
Slower first product view, broken tests, motion on reduce-motion or low-end phones, busy page.

## Approach (chosen: A)
Extend existing `anim.js` / `anim.css` / `mascot.js` / `fx.js`. No rewrite. B (welcome page) adds a tap before products; C (scroll story) is a rewrite and breaks tests.

## Constraints
Tailwind build globs; Hindi/English `data-hi`; `prefers-reduced-motion` gets static/light version; keep 42 API + 43 UI tests passing; add UI tests for skip, pairing hint, reduced motion.

## Builder's calls
Pairing map: Swali↔Chai-time Chakli, Chakli↔Chiwda, Chiwda↔Swali. Intro once per session via sessionStorage. Touch lean uses pointer events, capped tilt ~8deg.
