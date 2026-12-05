# Small Realms — art kit

All original artwork. No build step needed. Open `preview.html` to see everything.

## Wiring it in

```html
<!-- once, near the top of <body> (paste the contents of sprite.svg, or fetch and inject it) -->
<svg style="display:none">…sprite.svg contents…</svg>

<svg class="sr-icon" style="color:var(--p2)"><use href="#r-elves"/></svg>
```

- Icons: `viewBox="0 0 32 32"`, a single `<path fill="currentColor" fill-rule="evenodd">`, no colours, text or rasters. Tint with CSS `color`.
- Race icons (`r-*`) are portrait busts. Power icons (`p-*`) are emblems knocked out of a scalloped wax seal, so a race + power pair never reads as two of the same kind.
- Terrain fills: `background:url(tex-forest.svg) 0 0/64px 64px` on a hex (`.sr-hex` in `chrome.css` clips it to a pointy-top hexagon). Or use it as an SVG `<pattern>` with an `<image>`.
- Tokens: `token-p1.svg`…`token-p5.svg` and `token-pN-declined.svg`. Centre roundel = race icon slot, bottom-right wax badge = count. Markup and positioning are in `chrome.css` (`.sr-token`).
- Chrome: `chrome.css` has ready-made 9-slice classes: `.sr-panel` (slice 28), `.sr-frame` (slice 32), `.sr-btn` / `.sr-btn--secondary` (slice 14), `.sr-banner` (8 44 18), `.sr-divider`, `.sr-card`.
- Fonts: `chrome.css` uses the family names `Cinzel`, `Cinzel Decorative`, `EB Garamond`, so it relies on your existing `@font-face` rules. The logos and crest are outlined, so they need no fonts inside `<img>`.
- `<head>`: `<link rel="icon" href="favicon.svg">`, `<link rel="icon" href="favicon-32.png" sizes="32x32">`, `<link rel="apple-touch-icon" href="favicon-180.png">`, `<meta property="og:image" content="…/social-card.png">`.

## Race portraits (v2)
- `portrait-<race>.svg` (male) and `portrait-<race>-f.svg` (female), 64×64, are full-colour, chunky low-poly busts with faceted three-tone shading and a heavy ink outline. Use them on cards, tokens, the race picker and the scoreboard.
- `r-<race>` is now the single-colour version, drawn from the portrait with its detail kept as hairline cut-outs. Use it at 24–48 px.
- `r-<race>-sm` is the old simple silhouette. Use it at 16–20 px, where the detailed one turns to noise.

## Full-colour set (v3)
All the colour art lives in one sprite, `sprite-colour.svg`. Each piece is also a standalone 64×64 file. Colours are baked in, so these aren't tinted with `currentColor`.
- `#pr-<race>` / `#pr-<race>-f`: race portraits, male and female
- `#pw-<power>` / `power-*.svg`: detailed emblem on a crimson wax seal
- `#mk-<marker>` / `marker-*.svg`: map markers
- `#tc-<terrain>` / `terrain-*.svg`: terrain icons
The single-colour sets (`r-*`, `p-*`, `i-*`, `t-*` in `sprite.svg`) are still there for tinting, tiny sizes and dense UI.

## Player colours and colour blindness
Every player has a colour and a heraldic ordinary: P1 chief, P2 bend, P3 chevron, P4 per pale, P5 bordure. The P1 orange and P3 green get close under deuteranopia, and the ordinary keeps them apart.

## Contrast (WCAG)
Ink on parchment 12.7:1 · ink on aged parchment 9.8:1 · parchment on walnut 12.5:1 · parchment on crimson (banner, badges) 6.5:1 · ink on brass button 6.1:1 · parchment on leather button 8.5:1 · gold on walnut 6.0:1.

## `src/`
These are the Python generators (shapely + fontTools) that produced every file. Edit the shapes in `icons.py`, then run `build.py` and `preview.py`. The paths in them point at my working folder, so change `OUT`/`FONTS` before you run them.
