#!/usr/bin/env python3
"""Generates assets/art/sprite-extra.svg: the art for content added after the original kit
(Amazons, Sorcerers, seven powers, mines/caverns and the power markers) and then rebuilds js/sprite.js.
Everything here is a PLACEHOLDER in the kit's style (ink outline, flat shades) until the Claude Design
pass in docs/DESIGN_BRIEF_EXTRA.md replaces it.  Run from the repo root:  python3 assets/art-src/extra.py"""
import colorsys, json, math, re, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
ART = ROOT / 'assets' / 'art'
INK, CREAM, RED, RED2 = '#2b1d12', '#f4ead0', '#b8443c', '#8c2b2b'
S = ' stroke="#2b1d12" stroke-width=".9" stroke-linejoin="round"'

colour = (ART / 'sprite-colour.svg').read_text()
syms = {m.group(1): m.group(0) for m in re.finditer(r'<symbol[^>]*id="([^"]+)".*?</symbol>', colour, re.S)}


def recolour(sym_id, new_id, delta, boost=1.0):
    """hue-shift the saturated, non-skin fills of an existing portrait"""
    def fix(m):
        h = m.group(1)
        if len(h) == 4: h = '#' + ''.join(c * 2 for c in h[1:])
        r, g, b = (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
        hh, l, s = colorsys.rgb_to_hls(r, g, b)
        deg = hh * 360
        skin = 8 <= deg <= 45 and l > 0.5
        if s > 0.28 and not skin:
            hh = ((deg + delta) % 360) / 360
            s = min(1, s * boost)
        r, g, b = colorsys.hls_to_rgb(hh, l, s)
        return 'fill="#%02x%02x%02x"' % (round(r * 255), round(g * 255), round(b * 255))
    out = re.sub(r'fill="(#[0-9a-fA-F]{3,6})"', fix, syms[sym_id])
    return out.replace(f'id="{sym_id}"', f'id="{new_id}"', 1)


def sym(id_, body, vb='0 0 64 64'):
    return f'<symbol id="{id_}" viewBox="{vb}">{body}</symbol>'


# ------------------------------------------------------------------ wax seal for the new powers
def scallop(cx=32, cy=32, r=29, n=22, amp=2.2):
    pts = []
    for i in range(n * 4):
        a = 2 * math.pi * i / (n * 4)
        rr = r + amp * math.cos(a * n)
        pts.append(f'{cx + rr * math.cos(a):.1f} {cy + rr * math.sin(a):.1f}')
    return 'M' + 'L'.join(pts) + 'Z'


def seal(glyph):
    return (f'<path fill="{INK}" d="{scallop(r=31.2)}"/>'
            f'<path fill="{RED}"{S} d="{scallop(r=29)}"/>'
            f'<path fill="{RED2}" d="M32 6a26 26 0 0 1 0 52a30 30 0 0 0 0 -52z" opacity=".55"/>'
            f'<circle cx="32" cy="32" r="21" fill="none" stroke="#6a1f1f" stroke-width="1.2"/>' + glyph)


G = {
    'bivouacking': f'<path fill="{CREAM}"{S} d="M32 14L12 47h40z"/><path fill="#2b1d12" d="M32 28l-7 19h14z"/><path fill="#d9c79a" d="M32 14l20 33h-9z"/><path stroke="{INK}" stroke-width="1.6" d="M32 14V9"/><path fill="#c8962c"{S} d="M32 9l8 2.5-8 2.5z"/>',
    'diplomat': f'<path fill="{CREAM}"{S} d="M16 20h32v24H16z"/><path fill="#d9c79a" d="M16 36h32v8H16z"/><path fill="{CREAM}"{S} d="M12 18a4 4 0 0 1 8 0v28a4 4 0 0 1-8 0zM44 18a4 4 0 0 1 8 0v28a4 4 0 0 1-8 0z"/><path stroke="{INK}" stroke-width="1.3" d="M23 26h18M23 31h18"/><circle cx="32" cy="40" r="3.4" fill="{RED}"{S}/>',
    'dragon': f'<path fill="{CREAM}"{S} d="M9 40L16 18l7 9 5-12 4 7 4-7 5 12 7-9 7 22q-12-8-23 0Q21 32 9 40z"/><path fill="#d9c79a" d="M32 22l4-7 5 12 7-9 6 22q-9-4-14 1z"/><circle cx="32" cy="32" r="3.2" fill="{INK}"/><path fill="{INK}" d="M29.5 41l2.5 5 2.5-5z"/>',
    'fortified': f'<path fill="{CREAM}"{S} d="M19 22h5v-5h5v5h6v-5h5v5h5v26H19z"/><path fill="#d9c79a" d="M35 22h5v-5h5v5h0v26h-10z"/><path fill="{INK}" d="M28 48V38a4 4 0 0 1 8 0v10z"/><path stroke="{INK}" stroke-width="1.2" d="M23 28v4M41 28v4"/>',
    'heroic': f'<path fill="{CREAM}"{S} d="M30 10h4l1.6 26h-7.2z"/><path fill="#d9c79a" d="M32 10h2l1.6 26H32z"/><path fill="#c8962c"{S} d="M21 36h22v4H21z"/><path fill="#7a4a24"{S} d="M30 40h4v8h-4z"/><circle cx="32" cy="51" r="3.4" fill="#c8962c"{S}/>',
    'spirit': f'<path fill="{CREAM}"{S} d="M18 50V30a14 14 0 0 1 28 0v20l-4.7-3.6-4.6 3.6-4.7-3.6-4.7 3.6-4.6-3.6z"/><path fill="#d9c79a" d="M32 16a14 14 0 0 1 14 14v20l-4.7-3.6-4.6 3.6z"/><ellipse cx="26.5" cy="31" rx="2.6" ry="3.6" fill="{INK}"/><ellipse cx="37.5" cy="31" rx="2.6" ry="3.6" fill="{INK}"/><ellipse cx="32" cy="39" rx="2.4" ry="3" fill="{INK}"/>',
    'underworld': f'<path fill="{CREAM}"{S} d="M12 50V34a20 20 0 0 1 40 0v16z"/><path fill="{INK}" d="M20 50V36a12 12 0 0 1 24 0v14z"/><path fill="{CREAM}" d="M23 28l2.4 8 2.4-8zM30 24l2.4 9 2.4-9zM37 28l2.4 8 2.4-8z"/><path fill="#d9c79a" d="M44 20a20 20 0 0 1 8 14v16h-6V34z"/>',
}


# ------------------------------------------------------------------ map markers (64x64, full colour)
M = {
    'mine': f'<path fill="{INK}" d="M4 56l6-30 22-14 22 14 6 30z"/><path fill="#8d8d99"{S} d="M7 55l6-28 19-12 19 12 6 28z"/><path fill="#6f6f7c" d="M32 15l19 12 6 28H38z"/><path fill="#7a4a24"{S} d="M16 55V33l16-9 16 9v22z"/><path fill="{INK}" d="M21 55V36l11-6 11 6v19z"/><path fill="#a3763f" d="M16 33l16-9 16 9-3 2-13-7-13 7z"/><path stroke="#c8962c" stroke-width="2.6" stroke-linecap="round" d="M40 49l11-16M43 33q6 2 8 8"/><path fill="#6a9fc0" d="M26 49l3-3 3 3-3 3z"/>',
    'cavern': f'<path fill="{INK}" d="M3 57C5 35 17 14 32 14s27 21 29 43z"/><path fill="#8d8d99"{S} d="M6 56C9 37 19 18 32 18s23 19 26 38z"/><path fill="#6f6f7c" d="M32 18c13 0 23 19 26 38H44z"/><path fill="{INK}" d="M18 57V42a14 14 0 0 1 28 0v15z"/><path fill="#8d8d99" d="M23 34l2.6 8 2.6-8zM30 31l2.6 9 2.6-9zM37 34l2.6 8 2.6-8z"/><path fill="#6a9fc0" opacity=".7" d="M24 54h16l-2-4H26z"/>',
    'fort': f'<path fill="{INK}" d="M12 58V24h6v-6h7v6h6v-6h7v6h6v-6h7v6h6v34z"/><path fill="#d9c79a"{S} d="M14 57V26h6v-6h4v6h8v-6h4v6h8v-6h4v6h6v31z"/><path fill="#b9a574" d="M40 26h8v-6h4v6h2v31H40z"/><path fill="{INK}" d="M26 57V42a6 6 0 0 1 12 0v15z"/><path stroke="{INK}" stroke-width="2" d="M32 17V7"/><path fill="{RED}"{S} d="M32 7l12 3.5-12 3.5z"/><path fill="{INK}" d="M19 33h3v6h-3zM42 33h3v6h-3z"/>',
    'hero': f'<path fill="{INK}" d="M10 12h44v22c0 12-10 20-22 26C20 54 10 46 10 34z"/><path fill="#c8962c"{S} d="M13 15h38v19c0 10-8 17-19 22C21 51 13 44 13 34z"/><path fill="{RED}" d="M13 15h19v41C21 51 13 44 13 34z"/><path fill="#f4ead0"{S} d="M29 14h6l1.8 26h-9.6z"/><path fill="#7a4a24"{S} d="M22 40h20v4H22z"/><path fill="#7a4a24"{S} d="M30 44h4v7h-4z"/>',
    'camp': f'<path fill="{INK}" d="M4 56L32 12l28 44z"/><path fill="{RED}"{S} d="M7 54L32 15l25 39z"/><path fill="#f4ead0" d="M32 15l-8 39h8zM32 15l8 39h-8z" opacity=".95"/><path fill="{INK}" d="M25 54l7-19 7 19z"/><path stroke="{INK}" stroke-width="2" d="M32 15V5"/><path fill="#c8962c"{S} d="M32 5l11 3-11 3z"/>',
    'dragon': f'<path fill="{INK}" d="M3 30L16 12l8 12 8-14 8 14 8-12 13 18-8 6-5 20-16-8-16 8-5-20z"/><path fill="#5d9c4a"{S} d="M6 30L16 15l8 12 8-14 8 14 8-12 10 15-7 5-5 18-14-7-14 7-5-18z"/><path fill="#3f7a3a" d="M32 13l8 14 8-12 10 15-7 5-5 18-14-7z"/><circle cx="24" cy="34" r="3.4" fill="#f2d27a"{S}/><circle cx="40" cy="34" r="3.4" fill="#f2d27a"{S}/><path fill="{INK}" d="M23 32h2v5h-2zM39 32h2v5h-2zM27 46l5 4 5-4-5-2z"/><path fill="#f4ead0" d="M28 47l1.5 4 1.5-3zM33 48l1.5 3 1.5-4z"/>',
}

parts = []
# races: Amazons (jungle greens), Sorcerers (crimson/violet robes)
parts.append(recolour('pr-humans-f', 'pr-amazons', 95, 1.2))
parts.append(recolour('pr-humans-f', 'pr-amazons-f', 150, 1.1))
parts.append(recolour('pr-wizards', 'pr-sorcerers', 120, 1.1))
parts.append(recolour('pr-wizards-f', 'pr-sorcerers-f', 125, 1.1))
for k, g in G.items(): parts.append(sym(f'pw-{k}', seal(g)))
for k, g in M.items(): parts.append(sym(f'mk-{k}', g))
# single-colour (tintable) icons for buttons, derived from the same glyphs
for k, g in G.items():
    flat = re.sub(r'(fill|stroke)="#[0-9a-fA-F]{3,6}"', lambda m: f'{m.group(1)}="currentColor"', g)
    parts.append(sym(f'p-{k}', flat))

extra = '<svg xmlns="http://www.w3.org/2000/svg" style="display:none">' + ''.join(parts) + '</svg>'
(ART / 'sprite-extra.svg').write_text(extra)

# rebuild js/sprite.js (every sprite sheet, injected once at load)
sheets = [(ART / n).read_text() for n in ('sprite.svg', 'sprite-colour.svg', 'sprite-extra.svg')]
js = ("/* generated by assets/art-src/extra.py (+ the kit's sprite.svg / sprite-colour.svg) – do not edit by hand */\n"
      "(function(){var d=document,s=" + json.dumps('\n'.join(sheets)) + ";"
      "function go(){d.body.insertAdjacentHTML('afterbegin',s)}"
      "d.body?go():d.addEventListener('DOMContentLoaded',go)})();\n")
(ROOT / 'js' / 'sprite.js').write_text(js)
print('wrote sprite-extra.svg (%d bytes) and js/sprite.js (%d bytes)' % (len(extra), len(js)))
