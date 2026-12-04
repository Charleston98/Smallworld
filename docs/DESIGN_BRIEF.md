# Design brief: "Small Realms" medieval art pass

## What this is
Small Realms is a free, browser-based, turn-based conquest board game for 2–5 friends (a fan-made game in the spirit of a "small world, many fantasy races, not enough land" board game). Live site: https://charleston98.github.io/Smallworld/ — code: https://github.com/Charleston98/Smallworld

It currently uses emoji and flat colours. I want a cohesive **medieval illuminated-manuscript / hand-drawn tabletop map** look with **original** artwork. Please do not imitate any existing board game's art, logos or character designs.

## Mood and style
- Warm, storybook, slightly worn: parchment, ink, wax seals, heraldry, wood and leather. Friendly and a little whimsical, not grim.
- Ink outlines with flat or lightly textured fills. Limited palette per asset, so it reads at small sizes.
- Palette (adjust if you have better ideas, but keep it warm):
  - parchment `#efe2c2`, aged parchment `#d9c79a`, ink `#2b1d12`
  - walnut `#2a1f17`, crimson `#8c2b2b`, antique gold `#c8962c`
  - farmland `#d9c27a`, forest `#5f8a4f`, hills `#b58b55`, mountains `#8d8a86`, swamp `#6f7f55`, water `#4f86a8`
  - five player colours: red `#e4572e`, blue `#2e86ab`, green `#3fa34d`, purple `#9b5de5`, amber `#f2a900` (must stay distinguishable, including for colour-blind players)
- Fonts already in use (SIL OFL, bundled): **Cinzel** and **Cinzel Decorative** for titles, **EB Garamond** for body text. Suggest alternatives only if they are free to bundle.

## Deliverables
All as **SVG** (hand-editable, tiny, crisp on every screen). Where noted, also a PNG export.

1. **Logo / crest** — a heraldic shield with a castle on a hex tile, plus a "Small Realms" wordmark lockup (horizontal and stacked). `crest.svg`, `logo-horizontal.svg`, `logo-stacked.svg`, and a 512×512 `favicon.svg` that stays legible at 32 px. Also a 1200×630 PNG social-share card.
2. **Race icons (12)** — single-colour silhouettes on a 32×32 grid that work at 16–40 px and tint with `currentColor`. Ids: `r-humans, r-dwarves, r-elves, r-orcs, r-giants, r-halflings, r-trolls, r-skeletons, r-ratmen, r-tritons, r-wizards, r-ghouls`.
3. **Power icons (13)** — same rules. Ids: `p-alchemist, p-berserk, p-commando, p-flying, p-forest, p-hill, p-swamp, p-merchant, p-mounted, p-pillaging, p-seafaring, p-stout, p-wealthy`. These should look different enough from the race icons that a pair like "Flying Elves" reads as two distinct glyphs side by side.
4. **Terrain** — for each of farmland, forest, hill, mountain, swamp and water: a small icon (`t-*`, 32×32 silhouette) **and** a seamless tileable texture/pattern (about 64×64) to fill a hexagon. Subtle, so tokens and numbers on top stay readable.
5. **Map markers** — magic source (`i-magic`), lost tribe (`i-tribe`), victory coin (`i-coin`), token/helmet (`i-helm`), reinforcement die (`i-die`), crossed swords (`i-swords`), decline moon (`i-moon`), rules book (`i-book`), end-turn flag (`i-flag`), trophy (`i-trophy`).
6. **Player tokens** — a heraldic shield-shaped token in each of the 5 player colours with a space in the centre for a race icon and a corner badge for the token count. Also a "declined" (faded, dashed outline, ghostly) variant.
7. **UI chrome** — parchment panel background with a decorative border (9-slice friendly), a wooden board frame, primary and secondary button styles (brass/leather), a scroll-style banner for headings, small divider flourishes.
8. **Race and power cards** — a card template for the "pick a combo" row (about 150×200): parchment card, race icon + power icon slots, title, short description, token count, and a spot for stacked coins.

## Technical constraints (important)
- Pure static site, no build step. SVG icons are inlined as `<symbol>` elements in one sprite and used via `<use href="#id">`, so: **one path/shape per icon**, `viewBox="0 0 32 32"`, `fill="currentColor"`, **no hard-coded colours, no embedded raster images, no `<text>` or custom fonts inside icons**. Cut-out details should use `fill-rule="evenodd"` holes, not a second colour.
- Keep every file small (icons under ~1 KB each, textures under ~4 KB).
- Textures and the crest may use gradients/patterns, but must work as a standalone `.svg` loaded via `<img>`.
- Design for dark and parchment backgrounds, and for sizes down to 16 px.
- Accessibility: icons must be distinguishable by **shape**, not only colour. Text contrast at least 4.5:1.
- Layout is responsive (the board is a hex grid inside a scalable SVG, so phones matter).

## Output format
One folder with the files named exactly as above (`r-humans.svg` etc.), plus one combined `sprite.svg` containing all `r-*`, `p-*`, `t-*` and `i-*` symbols, plus a one-page preview sheet so I can review the whole set together. Please give a short note of any icon where you had to trade clarity for style.

## Tone of the final product
"Friends around a table, a great big map, a little bit of scheming." Warm, playful, handcrafted.
