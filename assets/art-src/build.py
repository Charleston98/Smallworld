import os, base64, io, math, subprocess, urllib.parse
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools import subset
from icons import all_icons, castle, RACES, POWERS, TERRAIN, MARKERS
from geo import to_d

OUT = "/home/claude/out/small-realms"
os.makedirs(OUT, exist_ok=True)
FONTS = "/home/claude/fonts"

PARCH, AGED, INK, WALNUT, CRIMSON, GOLD = "#efe2c2", "#d9c79a", "#2b1d12", "#2a1f17", "#8c2b2b", "#c8962c"
TERR = {"farmland": "#d9c27a", "forest": "#5f8a4f", "hill": "#b58b55", "mountain": "#8d8a86",
        "swamp": "#6f7f55", "water": "#4f86a8"}
PLAYERS = ["#e4572e", "#2e86ab", "#3fa34d", "#9b5de5", "#f2a900"]
NS = 'xmlns="http://www.w3.org/2000/svg"'


def w(name, s):
    with open(os.path.join(OUT, name), "w") as f:
        f.write(s)
    return s


# ---------------- 1. icons + sprite ----------------
from portraits import RACE_FUNCS, colour_svg_body, mono_geom
icons = all_icons()
D = {}
for k, g in icons.items():
    D[(k + "-sm") if k.startswith("r-") else k] = to_d(g)
PORTRAITS = {}
for n, fn in RACE_FUNCS.items():
    pt = fn()
    D["r-" + n] = to_d(mono_geom(pt), .15)
    PORTRAITS[n] = colour_svg_body(pt)
order = [f"r-{n}" for n in RACE_FUNCS] + [f"r-{n}-sm" for n in RACE_FUNCS]
D = {**{k: D[k] for k in order}, **{k: v for k, v in D.items() if k not in order}}
from portraits_f import FEMALE_FUNCS
from colourart import POWER_FUNCS, MARKER_FUNCS, TERRAIN_FUNCS
COLOUR = {}
for n, body in PORTRAITS.items():
    COLOUR[("portrait", n, "pr-" + n)] = body
    COLOUR[("portrait", n + "-f", "pr-" + n + "-f")] = colour_svg_body(FEMALE_FUNCS[n]())
for kind, funcs, pre in (("power", POWER_FUNCS, "pw-"), ("marker", MARKER_FUNCS, "mk-"), ("terrain", TERRAIN_FUNCS, "tc-")):
    for n, fn in funcs.items():
        COLOUR[(kind, n, pre + n)] = colour_svg_body(fn())
for (kind, n, sid), body in COLOUR.items():
    w(f"{kind}-{n}.svg", f'<svg {NS} viewBox="0 0 64 64" width="64" height="64">{body}</svg>\n')
w("sprite-colour.svg", f'<svg {NS} style="display:none">\n' + "\n".join(
    f'<symbol id="{sid}" viewBox="0 0 64 64">{body}</symbol>' for (kind, n, sid), body in COLOUR.items()) + "\n</svg>\n")
print("colour sprite", sum(len(v) for v in COLOUR.values()) // 1024, "KB")
sizes = {}
for k, d in D.items():
    s = w(f"{k}.svg", f'<svg {NS} viewBox="0 0 32 32" width="32" height="32"><path fill="currentColor" fill-rule="evenodd" d="{d}"/></svg>\n')
    sizes[k] = len(s)
sprite = (f'<svg {NS} style="display:none">\n' +
          "\n".join(f'<symbol id="{k}" viewBox="0 0 32 32"><path fill="currentColor" fill-rule="evenodd" d="{d}"/></symbol>'
                    for k, d in D.items()) + "\n</svg>\n")
w("sprite.svg", sprite)

# ---------------- type to outlines ----------------
_fc = {}


def text_path(fontfile, text, size, x, y, track=0.0, anchor="start"):
    if fontfile not in _fc:
        _fc[fontfile] = TTFont(os.path.join(FONTS, fontfile))
    f = _fc[fontfile]
    gs = f.getGlyphSet()
    cmap = f.getBestCmap()
    upm = f["head"].unitsPerEm
    sc = size / upm
    hmtx = f["hmtx"]
    names = [cmap[ord(c)] for c in text]
    width = sum(hmtx[n][0] * sc for n in names) + track * size * (len(names) - 1)
    if anchor == "middle":
        x -= width / 2
    pen = SVGPathPen(gs)
    cx = x
    for n in names:
        tp = TransformPen(pen, (sc, 0, 0, -sc, cx, y))
        gs[n].draw(tp)
        cx += hmtx[n][0] * sc + track * size
    return pen.getCommands(), width


DECO = "CinzelDecorative-Bold.ttf"

# ---------------- 2. crest / logos / favicon ----------------
SHIELD = "M20 20H220V120C220 190 170 240 120 262C70 240 20 190 20 120Z"
castle_d = to_d(castle(), 0.08)


def hexpts(cx, cy, r):
    return " ".join(f"{cx + r * math.cos(math.radians(-90 + 60 * k)):.1f},{cy + r * math.sin(math.radians(-90 + 60 * k)):.1f}" for k in range(6))


def crest_body():
    return f'''<defs>
<pattern id="dp" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M10 2 18 10 10 18 2 10Z" fill="none" stroke="#7a2424" stroke-width="1.2"/><circle cx="10" cy="10" r="1.3" fill="#a8423a"/></pattern>
<clipPath id="sc"><path d="{SHIELD}"/></clipPath></defs>
<path d="{SHIELD}" fill="{CRIMSON}"/>
<g clip-path="url(#sc)"><rect width="240" height="280" fill="url(#dp)" opacity=".75"/>
<path d="M20 20H220V120C220 190 170 240 120 262C70 240 20 190 20 120Z" fill="none" stroke="{GOLD}" stroke-width="18"/>
<path d="M20 20H220V120C220 190 170 240 120 262C70 240 20 190 20 120Z" fill="none" stroke="{INK}" stroke-width="2.5" transform="translate(120 141) scale(.86) translate(-120 -141)"/></g>
<g fill="{INK}">{"".join(f'<circle cx="{x}" cy="{y}" r="3.2"/>' for x, y in ((40, 30), (200, 30), (29, 120), (211, 120), (120, 249)))}</g>
<polygon points="{hexpts(120, 138, 70)}" fill="{INK}"/>
<polygon points="{hexpts(120, 138, 64)}" fill="{TERR["farmland"]}"/>
<path d="M120 138 L175.4 170 L120 202 L64.6 170Z" fill="{TERR["forest"]}"/>
<path d="M120 138 L175.4 170 L175.4 138Z" fill="{TERR["water"]}" opacity=".0"/>
<g stroke="{INK}" stroke-width="2" stroke-linecap="round" fill="none" opacity=".55"><path d="M80 120q6-5 12 0M78 176l5-6 5 6M150 178l5-6 5 6M110 190l5-6 5 6"/></g>
<path transform="translate(120 138) scale(3.7) translate(-16 -17)" fill="{PARCH}" stroke="{INK}" stroke-width=".7" stroke-linejoin="round" fill-rule="evenodd" d="{castle_d}"/>
<path d="{SHIELD}" fill="none" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>'''


crest_svg = f'<svg {NS} viewBox="0 0 240 280" width="240" height="280">{crest_body()}</svg>\n'
w("crest.svg", crest_svg)


def wordmark(x, y, size, col, anchor="start"):
    d, wd = text_path(DECO, "Small Realms", size, x, y, 0.02, anchor)
    return f'<path fill="{col}" d="{d}"/>', wd


for theme, col, sub in (("", INK, CRIMSON), ("-dark", PARCH, GOLD)):
    # horizontal: crest 120 tall
    wm, wd = wordmark(0, 0, 64, col)
    W = int(110 + 24 + wd + 10)
    wmh, _ = wordmark(134, 92, 64, col)
    w(f"logo-horizontal{theme}.svg",
      f'<svg {NS} viewBox="0 0 {W} 140" width="{W}" height="140"><g transform="translate(6 8) scale(.44)">{crest_body()}</g>{wmh}'
      f'<path d="M136 110H{W - 20}" stroke="{sub}" stroke-width="2.5"/><path d="M{(136 + W - 20) / 2 - 6} 110l6-6 6 6-6 6z" fill="{sub}"/></svg>\n')
    wms, wd2 = wordmark(180, 332, 37, col, "middle")
    w(f"logo-stacked{theme}.svg",
      f'<svg {NS} viewBox="0 0 360 372" width="360" height="372"><g transform="translate(70 0) scale(.92)">{crest_body()}</g>{wms}'
      f'<path d="M60 356H300" stroke="{sub}" stroke-width="2"/><path d="M174 356l6-6 6 6-6 6z" fill="{sub}"/></svg>\n')

fav_castle = f'<path transform="translate(16 16.5) scale(.66) translate(-16 -17)" fill="{PARCH}" fill-rule="evenodd" d="{to_d(castle(), 0.15)}"/>'
FSH = "M3 2.5H29V14C29 22 23 27.5 16 30C9 27.5 3 22 3 14Z"
fav = (f'<svg {NS} viewBox="0 0 32 32" width="32" height="32"><path d="{FSH}" fill="{CRIMSON}" stroke="{GOLD}" stroke-width="2.4"/>'
       f'<path d="{FSH}" fill="none" stroke="{INK}" stroke-width="1"/>{fav_castle}</svg>\n')
w("favicon.svg", fav)

# ---------------- 4. textures ----------------


def tex(name, bg, defs, marks):
    body = []
    for mid, pts in marks:
        for x, y in pts:
            for dx in (-64, 0, 64):
                for dy in (-64, 0, 64):
                    X, Y = x + dx, y + dy
                    if -8 < X < 72 and -8 < Y < 72:
                        body.append(f'<use href="#{mid}" x="{X}" y="{Y}"/>')
    s = (f'<svg {NS} xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 64 64" width="64" height="64"><defs>{defs}</defs>'
         f'<rect width="64" height="64" fill="{bg}"/>{"".join(body)}</svg>\n')
    s = s.replace('<use href=', '<use xlink:href=') if False else s
    return w(f"tex-{name}.svg", s)


def furrows(col):
    return "".join(f'<path d="M-16 {y}q8-2.2 16 0t16 0 16 0 16 0 16 0" fill="none" stroke="{col}" stroke-width="1.2" opacity=".55"/>' for y in (6, 22, 38, 54))


texsz = {}
texsz["farmland"] = tex("farmland", TERR["farmland"],
    f'<g id="s"><circle r=".9" fill="#efdc9c"/><circle cx="3" cy="1" r=".7" fill="#efdc9c"/></g>',
    [("s", [(10, 14), (42, 30), (26, 46), (54, 62)])])
# furrows are full-width lines, inject after rect
p = os.path.join(OUT, "tex-farmland.svg")
s = open(p).read().replace('</defs>', '</defs>', 1)
s = s.replace(f'fill="{TERR["farmland"]}"/>', f'fill="{TERR["farmland"]}"/>' + furrows("#b39a55"), 1)
texsz["farmland"] = len(w("tex-farmland.svg", s))
texsz["forest"] = len(tex("forest", TERR["forest"],
    '<path id="t" d="M-5 1a2.5 2.5 0 0 1 5-1 2.5 2.5 0 0 1 5 1" fill="none" stroke="#486f3c" stroke-width="1.4" stroke-linecap="round"/>'
    '<circle id="h" r="1.1" fill="#76a263"/>',
    [("t", [(8, 8), (30, 18), (52, 10), (16, 36), (42, 42), (58, 30), (6, 56), (30, 58)]),
     ("h", [(20, 24), (48, 54), (4, 22), (38, 6)])]))
texsz["hill"] = len(tex("hill", TERR["hill"],
    '<path id="a" d="M-6 2q6-7 12 0" fill="none" stroke="#97713f" stroke-width="1.3" stroke-linecap="round"/>'
    '<path id="b" d="M-1.5 0h3" stroke="#caa272" stroke-width="1.2" stroke-linecap="round"/>',
    [("a", [(12, 14), (44, 10), (28, 34), (56, 42), (10, 52)]), ("b", [(36, 22), (20, 46), (50, 58), (4, 30)])]))
texsz["mountain"] = len(tex("mountain", TERR["mountain"],
    '<path id="m" d="M-5 3l5-6 5 6" fill="none" stroke="#6f6c68" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"/>'
    '<path id="n" d="M-1.5-1.5l1.5-1.6 1.5 1.6" fill="none" stroke="#b3b0ab" stroke-width="1.1" stroke-linecap="round"/>',
    [("m", [(12, 12), (44, 8), (28, 30), (58, 38), (10, 48), (38, 56)]), ("n", [(12, 12), (44, 8), (28, 30), (58, 38), (10, 48), (38, 56)])]))
texsz["swamp"] = len(tex("swamp", TERR["swamp"],
    '<path id="d" d="M-3 0h6" stroke="#58683f" stroke-width="1.3" stroke-linecap="round"/>'
    '<path id="r" d="M0 0v-5M2.2 0v-3.6" stroke="#58683f" stroke-width="1.1" stroke-linecap="round"/>'
    '<circle id="o" r="1" fill="none" stroke="#8b9a6c" stroke-width=".8"/>',
    [("d", [(8, 10), (40, 14), (22, 30), (54, 34), (12, 50), (44, 56)]), ("r", [(28, 12), (58, 22), (6, 36), (34, 48)]),
     ("o", [(18, 20), (50, 46), (30, 62)])]))
texsz["water"] = len(tex("water", TERR["water"],
    '<path id="v" d="M-6 0q3-2.6 6 0t6 0" fill="none" stroke="#7aaacb" stroke-width="1.3" stroke-linecap="round"/>'
    '<path id="u" d="M-4 0q2-1.8 4 0t4 0" fill="none" stroke="#417396" stroke-width="1.2" stroke-linecap="round"/>',
    [("v", [(10, 10), (42, 16), (24, 34), (56, 40), (8, 54)]), ("u", [(30, 6), (54, 26), (12, 28), (40, 56)])]))

# ---------------- 6. tokens ----------------
TSH = "M6 6H58V30C58 50 44 62 32 68C20 62 6 50 6 30Z"
ORD = [
    '<rect x="0" y="0" width="64" height="18"/>',
    '<path d="M-4 4 8-4 72 56 60 64Z"/>',
    '<path d="M0 50 32 24 64 50V64L32 38 0 64Z"/>',
    '<rect x="32" y="0" width="32" height="72"/>',
    f'<path d="{TSH}" fill="none" stroke="#000" stroke-width="13"/>',
]
ORD_NAMES = ["chief", "bend", "chevron", "per pale", "bordure"]


def mixhex(a, b, t):
    a = [int(a[i:i + 2], 16) for i in (1, 3, 5)]
    b = [int(b[i:i + 2], 16) for i in (1, 3, 5)]
    return "#" + "".join(f"{round(x + (y - x) * t):02x}" for x, y in zip(a, b))


def token(i, declined=False):
    col = PLAYERS[i]
    fill = mixhex(col, "#b9ae98", 0.6) if declined else col
    dash = ' stroke-dasharray="5 3.5"' if declined else ""
    op = ' opacity=".72"' if declined else ""
    badge = mixhex(CRIMSON, "#8f877a", 0.7) if declined else CRIMSON
    ring = "#a89f8e" if declined else GOLD
    moon = (f'<path d="M52.5 54.5a5 5 0 1 0 4.3 7.4 4 4 0 1 1-4.3-7.4z" fill="{PARCH}"/>' if declined else "")
    return (f'<svg {NS} viewBox="0 0 64 72" width="64" height="72"><defs><clipPath id="c"><path d="{TSH}"/></clipPath></defs><g{op}>'
            f'<path d="{TSH}" fill="{fill}"/><g clip-path="url(#c)" fill="#000" opacity=".28">{ORD[i]}</g>'
            f'<path d="{TSH}" fill="none" stroke="{ring}" stroke-width="1.6" transform="translate(32 36) scale(.84) translate(-32 -36)"/>'
            f'<path d="{TSH}" fill="none" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"{dash}/>'
            f'<circle cx="32" cy="32" r="15" fill="{PARCH}" stroke="{INK}" stroke-width="1.8"{dash}/>'
            f'<circle cx="52" cy="60" r="9.5" fill="{badge}" stroke="{ring}" stroke-width="1.6"/>'
            f'<circle cx="52" cy="60" r="10.6" fill="none" stroke="{INK}" stroke-width="1.2"/>{moon}</g></svg>\n')


for i in range(5):
    w(f"token-p{i + 1}.svg", token(i))
    w(f"token-p{i + 1}-declined.svg", token(i, True))

# ---------------- 7. chrome ----------------
NOISE = ('<filter id="n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7"/>'
         '<feColorMatrix values="0 0 0 0 .17 0 0 0 0 .11 0 0 0 0 .07 0 0 0 .11 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>')
CORNER = (f'<g id="k"><path d="M8 20V8h12" fill="none" stroke="{INK}" stroke-width="1.4"/>'
          f'<path d="M13 13l4.5 0-4.5 4.5z" fill="{CRIMSON}"/><path d="M11 23q-1 4 2 6M23 11q4-1 6 2" fill="none" stroke="{INK}" stroke-width="1.1" stroke-linecap="round"/>'
          f'<path d="M9.5 9.5l4-2.2-1.8 4z" fill="{GOLD}"/></g>')
panel = (f'<svg {NS} viewBox="0 0 96 96" width="96" height="96"><defs>{NOISE}{CORNER}</defs>'
         f'<rect x="2" y="2" width="92" height="92" rx="5" fill="{PARCH}"/><rect x="2" y="2" width="92" height="92" rx="5" fill="{AGED}" filter="url(#n)"/>'
         f'<rect x="2" y="2" width="92" height="92" rx="5" fill="none" stroke="{INK}" stroke-width="2.2"/>'
         f'<rect x="5.5" y="5.5" width="85" height="85" rx="2.5" fill="none" stroke="{GOLD}" stroke-width="1"/>'
         f'<use href="#k"/><use href="#k" transform="matrix(-1 0 0 1 96 0)"/><use href="#k" transform="matrix(1 0 0 -1 0 96)"/><use href="#k" transform="rotate(180 48 48)"/></svg>\n')
w("panel.svg", panel)

wood = (f'<svg {NS} viewBox="0 0 128 128" width="128" height="128"><defs>'
        '<filter id="g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".015 .35" numOctaves="2" seed="4"/>'
        '<feColorMatrix values="0 0 0 0 .1 0 0 0 0 .06 0 0 0 0 .03 0 0 0 .55 -.05"/><feComposite in2="SourceGraphic" operator="in"/></filter>'
        f'<linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a4130"/><stop offset="1" stop-color="{WALNUT}"/></linearGradient></defs>'
        f'<path fill-rule="evenodd" d="M2 2H126V126H2ZM26 26V102H102V26Z" fill="url(#w)"/>'
        f'<path fill-rule="evenodd" d="M2 2H126V126H2ZM26 26V102H102V26Z" fill="#000" filter="url(#g)"/>'
        f'<rect x="2" y="2" width="124" height="124" rx="3" fill="none" stroke="#120b06" stroke-width="2.5"/>'
        f'<path d="M7 121V7H121" fill="none" stroke="#7a5a40" stroke-width="1.2"/>'
        f'<rect x="25" y="25" width="78" height="78" fill="none" stroke="#120b06" stroke-width="2.5"/>'
        f'<path d="M22 106V22H106" fill="none" stroke="#120b06" stroke-width="1.5" opacity=".7"/><path d="M22 106H106V22" fill="none" stroke="#7a5a40" stroke-width="1.2"/>'
        + "".join(f'<g transform="rotate({a} 64 64)"><path d="M4 18V4h14" fill="none" stroke="{GOLD}" stroke-width="3.2" stroke-linecap="round"/>'
                  f'<circle cx="9.5" cy="9.5" r="2.3" fill="{GOLD}" stroke="#120b06" stroke-width=".8"/></g>' for a in (0, 90, 180, 270))
        + '</svg>\n')
w("frame-wood.svg", wood)

btn1 = (f'<svg {NS} viewBox="0 0 96 40" width="96" height="40"><defs><linearGradient id="b" x1="0" y1="0" x2="0" y2="1">'
        f'<stop offset="0" stop-color="#ecc568"/><stop offset=".5" stop-color="#d6a640"/><stop offset="1" stop-color="#a87a24"/></linearGradient></defs>'
        f'<rect x="1.5" y="1.5" width="93" height="37" rx="7" fill="url(#b)" stroke="{INK}" stroke-width="2"/>'
        f'<path d="M7 6.5H89" stroke="#f7e2a6" stroke-width="1.4" stroke-linecap="round" opacity=".9"/>'
        f'<rect x="4.5" y="4.5" width="87" height="31" rx="4.5" fill="none" stroke="#8a6218" stroke-width="1"/>'
        + "".join(f'<circle cx="{x}" cy="{y}" r="1.6" fill="#8a6218"/>' for x, y in ((9, 20), (87, 20))) + '</svg>\n')
w("btn-primary.svg", btn1)
btn2 = (f'<svg {NS} viewBox="0 0 96 40" width="96" height="40"><defs><linearGradient id="b" x1="0" y1="0" x2="0" y2="1">'
        f'<stop offset="0" stop-color="#6e4029"/><stop offset="1" stop-color="#4a2818"/></linearGradient></defs>'
        f'<rect x="1.5" y="1.5" width="93" height="37" rx="7" fill="url(#b)" stroke="{INK}" stroke-width="2"/>'
        f'<rect x="5.5" y="5.5" width="85" height="29" rx="4" fill="none" stroke="{AGED}" stroke-width="1.1" stroke-dasharray="3 2.2" opacity=".75"/></svg>\n')
w("btn-secondary.svg", btn2)

banner = (f'<svg {NS} viewBox="0 0 320 64" width="320" height="64">'
          f'<path d="M2 18H40V52H2L12 35Z" fill="#6a1f1f" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>'
          f'<path d="M318 18H280V52H318L308 35Z" fill="#6a1f1f" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>'
          f'<path d="M28 52 40 58V46ZM292 52 280 58V46Z" fill="#4b1515" stroke="{INK}" stroke-width="1.6" stroke-linejoin="round"/>'
          f'<rect x="28" y="8" width="264" height="38" fill="{CRIMSON}" stroke="{INK}" stroke-width="2"/>'
          f'<path d="M28 12.5H292M28 41.5H292" stroke="{GOLD}" stroke-width="1.2"/></svg>\n')
w("banner.svg", banner)

divider = (f'<svg {NS} viewBox="0 0 320 24" width="320" height="24"><g fill="none" stroke="{INK}" stroke-width="1.4" stroke-linecap="round">'
           f'<path d="M8 12H128M192 12H312"/><path d="M128 12q8-9 16-2q-6 6-12-1M192 12q-8-9-16-2q6 6 12-1"/>'
           f'<path d="M128 12q8 9 16 2M192 12q-8 9-16 2"/></g>'
           f'<path d="M160 3l9 9-9 9-9-9z" fill="{CRIMSON}" stroke="{INK}" stroke-width="1.4"/><circle cx="160" cy="12" r="2.4" fill="{GOLD}"/>'
           f'<circle cx="6" cy="12" r="2" fill="{GOLD}"/><circle cx="314" cy="12" r="2" fill="{GOLD}"/></svg>\n')
w("divider.svg", divider)

card = (f'<svg {NS} viewBox="0 0 150 200" width="150" height="200"><defs>{NOISE}</defs>'
        f'<rect x="1.5" y="1.5" width="147" height="197" rx="9" fill="{PARCH}"/><rect x="1.5" y="1.5" width="147" height="197" rx="9" fill="{AGED}" filter="url(#n)"/>'
        f'<rect x="1.5" y="1.5" width="147" height="197" rx="9" fill="none" stroke="{INK}" stroke-width="2.2"/>'
        f'<rect x="6" y="6" width="138" height="188" rx="5.5" fill="none" stroke="{GOLD}" stroke-width="1.2"/>'
        f'<path d="M40 16H140V40H40Z" fill="{AGED}" stroke="{INK}" stroke-width="1.4"/>'
        f'<path d="M134 40 140 45V40Z" fill="#b4a173" stroke="{INK}" stroke-width="1"/>'
        f'<circle cx="28" cy="28" r="18" fill="{PARCH}" stroke="{INK}" stroke-width="1.8"/><circle cx="28" cy="28" r="15.2" fill="none" stroke="{GOLD}" stroke-width="1.2"/>'
        f'<circle cx="122" cy="62" r="14" fill="{AGED}" stroke="{INK}" stroke-width="1.5" stroke-dasharray="3 2"/>'
        f'<path d="M14 56H100M14 150H136" stroke="{INK}" stroke-width=".8" opacity=".35"/>'
        f'<path d="M66 150l9-5 9 5-9 5z" fill="{CRIMSON}" stroke="{INK}" stroke-width="1"/>'
        f'<circle cx="28" cy="174" r="14" fill="{CRIMSON}" stroke="{INK}" stroke-width="1.6"/><circle cx="28" cy="174" r="11.5" fill="none" stroke="{GOLD}" stroke-width="1.2"/>'
        f'<ellipse cx="116" cy="176" rx="22" ry="12" fill="none" stroke="{INK}" stroke-width="1.2" stroke-dasharray="3 2.4" opacity=".6"/></svg>\n')
w("card-frame.svg", card)

css = """/* Small Realms UI chrome. Paths are relative to this folder; adjust to your asset dir. */
:root{--parchment:#efe2c2;--parchment-aged:#d9c79a;--ink:#2b1d12;--walnut:#2a1f17;--crimson:#8c2b2b;--gold:#c8962c;
--t-farmland:#d9c27a;--t-forest:#5f8a4f;--t-hill:#b58b55;--t-mountain:#8d8a86;--t-swamp:#6f7f55;--t-water:#4f86a8;
--p1:#e4572e;--p2:#2e86ab;--p3:#3fa34d;--p4:#9b5de5;--p5:#f2a900}
.sr-panel{border:28px solid transparent;border-image:url(panel.svg) 28 fill / 28px stretch;padding:4px;color:var(--ink);font-family:"EB Garamond",Georgia,serif}
.sr-frame{border:28px solid transparent;border-image:url(frame-wood.svg) 32 / 28px stretch}
.sr-btn{display:inline-flex;align-items:center;gap:.4em;min-height:40px;padding:0 6px;border:14px solid transparent;border-top-width:8px;border-bottom-width:8px;
 border-image:url(btn-primary.svg) 14 fill / 14px 14px stretch;color:var(--ink);background:none;font:600 1rem/1 Cinzel,serif;letter-spacing:.04em;cursor:pointer}
.sr-btn--secondary{border-image-source:url(btn-secondary.svg);color:var(--parchment)}
.sr-btn:hover{filter:brightness(1.08)} .sr-btn:active{filter:brightness(.92);transform:translateY(1px)}
.sr-btn:focus-visible{outline:3px solid var(--gold);outline-offset:3px}
.sr-btn svg{width:20px;height:20px}
.sr-banner{display:inline-block;padding:0 12px;border-style:solid;border-width:8px 44px 18px;border-color:transparent;
 border-image:url(banner.svg) 8 44 18 fill / 8px 44px 18px stretch;color:var(--parchment);font:700 1.15rem/1.6 Cinzel,serif;letter-spacing:.06em;text-align:center}
.sr-divider{height:24px;background:url(divider.svg) center/auto 24px no-repeat;border:0;margin:12px 0}
.sr-icon{width:1em;height:1em;fill:currentColor;vertical-align:-.125em}
/* Token: <div class="sr-token" style="--p:1"><img src="token-p1.svg"><svg><use href="#r-elves"/></svg><b>4</b></div> */
.sr-token{position:relative;width:64px;height:72px;color:var(--ink)}
.sr-token>img{position:absolute;inset:0;width:100%;height:100%}
.sr-token>svg{position:absolute;left:28.1%;top:24.4%;width:43.8%;height:39%}
.sr-token>b{position:absolute;left:66%;top:70.6%;width:29.7%;height:26.4%;display:grid;place-items:center;color:var(--parchment);font:700 13px/1 Cinzel,serif}
.sr-hex{clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%);background-size:64px 64px}
.sr-hex--farmland{background-image:url(tex-farmland.svg)}.sr-hex--forest{background-image:url(tex-forest.svg)}.sr-hex--hill{background-image:url(tex-hill.svg)}
.sr-hex--mountain{background-image:url(tex-mountain.svg)}.sr-hex--swamp{background-image:url(tex-swamp.svg)}.sr-hex--water{background-image:url(tex-water.svg)}
.sr-card{position:relative;width:150px;height:200px;background:url(card-frame.svg) 0 0/100% 100%;color:var(--ink);font-family:"EB Garamond",serif}
.sr-card__race{position:absolute;left:14px;top:14px;width:28px;height:28px}
.sr-card__power{position:absolute;left:110px;top:50px;width:24px;height:24px;color:var(--crimson)}
.sr-card__title{position:absolute;left:50px;right:12px;top:17px;height:22px;display:flex;align-items:center;font:700 10.5px/1.05 Cinzel,serif;letter-spacing:.02em}
.sr-card__desc{position:absolute;left:14px;right:40px;top:60px;bottom:56px;font-size:11.5px;line-height:1.25}
.sr-card__count{position:absolute;left:14px;top:160px;width:28px;height:28px;display:grid;place-items:center;color:var(--parchment);font:700 14px/1 Cinzel,serif}
.sr-card__coins{position:absolute;left:94px;top:164px;width:44px;height:24px;display:flex;justify-content:center;color:var(--gold)}
.sr-card__coins svg{width:22px;height:22px;margin-left:-12px}
"""
w("chrome.css", css)

# ---------------- social card ----------------
hexes = []
import random
random.seed(5)
terr_list = list(TERR)
for row in range(-1, 9):
    for colx in range(-1, 16):
        cx = colx * 86.6 + (43.3 if row % 2 else 0)
        cy = row * 75
        if 380 < cx < 1140 and 120 < cy < 520:
            continue
        t = random.choice(terr_list)
        hexes.append(f'<g><polygon points="{hexpts(cx, cy, 49)}" fill="url(#t-{t})" stroke="{INK}" stroke-width="2" opacity=".5"/></g>')
texdefs = "".join(
    f'<pattern id="t-{t}" width="64" height="64" patternUnits="userSpaceOnUse"><image href="tex-{t}.svg" width="64" height="64"/></pattern>' for t in TERR)
wm_big, wdb = wordmark(760, 300, 96, INK, "middle")
race_pick = ["r-elves", "r-dwarves", "r-wizards", "r-ratmen", "r-tritons"]
toks = ""
for i in range(5):
    x = 560 + i * 82
    tk = open(os.path.join(OUT, f"token-p{i + 1}.svg")).read()
    tk_in = tk.split(">", 1)[1].rsplit("</svg>", 1)[0].replace('id="c"', f'id="c{i}"').replace("url(#c)", f"url(#c{i})")
    toks += (f'<g transform="translate({x} 450) scale(1.15)">{tk_in}'
             f'<g transform="translate(18 17.5) scale(.44)">{PORTRAITS[race_pick[i][2:]]}</g>'
             f'<text x="52" y="64.5" text-anchor="middle" font-family="Cinzel" font-weight="700" font-size="12" fill="{PARCH}">{[4, 5, 3, 6, 5][i]}</text></g>')
social = (f'<svg {NS} viewBox="0 0 1200 630" width="1200" height="630"><defs>{NOISE.replace("x=\"0\" y=\"0\"", "")}{texdefs}'
          f'<radialGradient id="v" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="{AGED}" stop-opacity="0"/><stop offset="1" stop-color="#a8915c" stop-opacity=".85"/></radialGradient></defs>'
          f'<rect width="1200" height="630" fill="{PARCH}"/>{"".join(hexes)}'
          f'<rect x="360" y="96" width="800" height="440" rx="18" fill="{PARCH}" opacity=".9"/>'
          f'<rect width="1200" height="630" fill="{AGED}" filter="url(#n)"/><rect width="1200" height="630" fill="url(#v)"/>'
          f'<g transform="translate(70 120) scale(1.4)">{crest_body()}</g>{wm_big}'
          f'<g transform="translate(600 318)"><path d="M8 12H128M192 12H312" stroke="{INK}" stroke-width="1.6"/><path d="M160 3l9 9-9 9-9-9z" fill="{CRIMSON}" stroke="{INK}" stroke-width="1.4"/></g>'
          f'<text x="760" y="400" text-anchor="middle" font-family="EB Garamond" font-style="italic" font-size="34" fill="{INK}">Friends around a table, a great big map,</text>'
          f'<text x="760" y="440" text-anchor="middle" font-family="EB Garamond" font-style="italic" font-size="34" fill="{INK}">a little bit of scheming.</text>'
          f'{toks}<rect x="8" y="8" width="1184" height="614" rx="10" fill="none" stroke="{INK}" stroke-width="4"/>'
          f'<rect x="18" y="18" width="1164" height="594" rx="6" fill="none" stroke="{GOLD}" stroke-width="2"/></svg>\n')
sp = os.path.join(OUT, "_social.svg"); open(sp, "w").write(social)
subprocess.run(["rsvg-convert", sp, "-o", os.path.join(OUT, "social-card.png")], check=True)
open("/tmp/social.svg", "w").write(social); os.remove(sp)
for sz in (32, 180):
    subprocess.run(["rsvg-convert", "-w", str(sz), "-h", str(sz), os.path.join(OUT, "favicon.svg"), "-o", os.path.join(OUT, f"favicon-{sz}.png")], check=True)

print("icon sizes: max", max(sizes.values()), "avg", sum(sizes.values()) // len(sizes))
print({k: v for k, v in sizes.items() if v > 950})
print("textures", texsz)
print("sprite", len(sprite))
