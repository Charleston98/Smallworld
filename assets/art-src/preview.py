import os, base64, io, urllib.parse
from fontTools import subset
from fontTools.ttLib import TTFont
from icons import RACES, POWERS, TERRAIN, MARKERS

OUT = "/home/claude/out/small-realms"
F = "/home/claude/fonts"


def rd(n):
    return open(os.path.join(OUT, n)).read()


def uri(n):
    if n.endswith(".png"):
        return "data:image/png;base64," + base64.b64encode(open(os.path.join(OUT, n), "rb").read()).decode()
    return "data:image/svg+xml," + urllib.parse.quote(rd(n), safe=" =:/;,'-.")


def font(file, fam, style="normal", weight="400"):
    f = TTFont(os.path.join(F, file))
    o = subset.Options()
    o.flavor = "woff"
    o.layout_features = ["kern", "liga"]
    s = subset.Subsetter(o)
    s.populate(text="".join(chr(c) for c in range(32, 127)) + "’–—·×é")
    s.subset(f)
    b = io.BytesIO()
    f.flavor = "woff"
    f.save(b)
    return (f"@font-face{{font-family:'{fam}';font-style:{style};font-weight:{weight};"
            f"src:url(data:font/woff;base64,{base64.b64encode(b.getvalue()).decode()}) format('woff')}}")


fonts = (font("Cinzel[wght].ttf", "Cinzel", weight="400 900") + font("CinzelDecorative-Bold.ttf", "Cinzel Decorative", weight="700")
         + font("EBGaramond[wght].ttf", "EB Garamond", weight="400 800") + font("EBGaramond-Italic[wght].ttf", "EB Garamond", "italic", "400 800"))

css = rd("chrome.css")
for n in ["panel.svg", "frame-wood.svg", "btn-primary.svg", "btn-secondary.svg", "banner.svg", "divider.svg", "card-frame.svg"] + [f"tex-{t}.svg" for t in TERRAIN]:
    css = css.replace(f"url({n})", f'url("{uri(n)}")')

sprite = rd("sprite.svg") + rd("sprite-colour.svg")
NOTES = {
    "r-* (detailed)": "These are drawn from the colour portraits, so the internal facet and feature lines are kept as hairline cut-outs. They're great at 24–48 px and noisy below 20 px, which is what the r-*-sm silhouettes are for. Most are 1.0–1.6 KB (halflings is the biggest at 1.6 KB) because of the extra detail.",
    "female portraits": "One per race. They share the silhouette language of the male portrait (same headgear family, colours and gear), so a race still reads at a glance whichever version is on the token.",
    "pw-flying": "Wings are hard to read inside a circle. This one is a stacked-feather wing angled upwards, and it's the weakest colour power at 24 px.",
    "portraits": "Colour is baked in (it isn't tinted with currentColor), because that's the whole point. Each one is ~2.6–6 KB. Very thin details (ratmen whiskers, spectacle rims) drop out below ~32 px.",
                    "p-*": "All powers are knock-outs inside a scalloped wax seal, so they never get confused with race busts. Cost: the emblem is ~20 units wide, so at 16 px it is ~10 px of detail. Swamp, merchant and alchemist are the weakest at 16 px.",
    "p-swamp / p-wealthy": "~1.02–1.05 KB each — a touch over the ~1 KB target because of the seal's scalloped edge.",
    "i-coin": "Drawn as a side-on stack (not a flat disc) on purpose, so it can't be mistaken for a power seal.",
    "favicon": "At 16 px the castle reduces to a crenellated blob on a crimson shield; colour + shape still read as the brand. Built for 32 px as asked.",
    "tokens": "Player colours alone fail for colour-blind players (orange vs green under deuteranopia), so each player also gets a heraldic ordinary: P1 chief, P2 bend, P3 chevron, P4 per pale, P5 bordure.",
}


def grid(ids, cls="", cpre=None):
    return "".join(f'<figure class="ic {cls}">' + (f'<svg class="col"><use href="#{cpre}{i[2:]}"/></svg>' if cpre else "") + f'<div class="sz"><svg><use href="#{i}"/></svg><svg class="s16"><use href="#{i}"/></svg></div>'
                   f'<div class="sz dk"><svg><use href="#{i}"/></svg><svg class="s16"><use href="#{i}"/></svg></div><figcaption>{i}</figcaption></figure>'
                   for i in ids)


races = ["r-" + r for r in RACES]
powers = ["p-" + p for p in POWERS]
terr = ["t-" + t for t in TERRAIN]
marks = ["i-" + m for m in MARKERS]
pairs = list(zip(races, powers))
race_cards = "".join(f'''<figure class="pc"><div class="mf"><svg class="big"><use href="#pr-{r[2:]}"/></svg><svg class="big"><use href="#pr-{r[2:]}-f"/></svg></div>
<div class="minis"><span class="lt"><svg class="m32"><use href="#{r}"/></svg><svg class="m16"><use href="#{r}-sm"/></svg></span>
<span class="dk"><svg class="m32"><use href="#{r}"/></svg><svg class="m16"><use href="#{r}-sm"/></svg></span></div>
<figcaption>{r[2:].title()}</figcaption></figure>''' for r in races)
pair_html = "".join(f'<div class="pair"><svg><use href="#pr-{a[2:]}"/></svg><svg class="pw"><use href="#pw-{b[2:]}"/></svg><span>{a[2:].title()} · {b[2:].title()}</span></div>' for a, b in pairs)

hexes = "".join(f'''<figure class="hx"><div class="sr-hex sr-hex--{t}"><div class="ontop"><div class="sr-token mini"><img src="{uri(f"token-p{i % 5 + 1}.svg")}"><svg><use href="#pr-{races[i][2:]}{"-f" if i % 2 else ""}"/></svg><b>{i + 2}</b></div></div></div>
<figcaption><svg class="ti"><use href="#tc-{t}"/></svg>tex-{t}.svg</figcaption></figure>''' for i, t in enumerate(TERRAIN))

tokens = "".join(f'''<figure><div class="sr-token"><img src="{uri(f"token-p{i + 1}.svg")}"><svg><use href="#pr-{r[2:]}{"-f" if i % 2 else ""}"/></svg><b>{n}</b></div>
<div class="sr-token"><img src="{uri(f"token-p{i + 1}-declined.svg")}"><svg style="opacity:.55;filter:grayscale(1)"><use href="#pr-{r[2:]}{"-f" if i % 2 else ""}"/></svg></div>
<figcaption>P{i + 1} · {o}</figcaption></figure>''' for i, (r, n, o) in enumerate(zip(["r-elves", "r-dwarves", "r-wizards", "r-ratmen", "r-tritons"], [4, 5, 3, 6, 5], ["chief", "bend", "chevron", "per pale", "bordure"])))

pal = [("parchment", "#efe2c2"), ("aged", "#d9c79a"), ("ink", "#2b1d12"), ("walnut", "#2a1f17"), ("crimson", "#8c2b2b"), ("gold", "#c8962c"),
       ("farmland", "#d9c27a"), ("forest", "#5f8a4f"), ("hills", "#b58b55"), ("mountains", "#8d8a86"), ("swamp", "#6f7f55"), ("water", "#4f86a8"),
       ("P1", "#e4572e"), ("P2", "#2e86ab"), ("P3", "#3fa34d"), ("P4", "#9b5de5"), ("P5", "#f2a900")]
pal_html = "".join(f'<div class="sw"><i style="background:{c}"></i>{n}<br><code>{c}</code></div>' for n, c in pal)
notes = "".join(f"<li><b>{k}</b> — {v}</li>" for k, v in NOTES.items())

files = sorted(os.listdir(OUT))

html = f'''<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Small Realms — art kit preview</title><link rel="icon" href="{uri("favicon.svg")}">
<style>{fonts}
{css}
body{{margin:0;background:#efe2c2;color:#2b1d12;font:17px/1.5 "EB Garamond",Georgia,serif}}
main{{max-width:1100px;margin:auto;padding:24px 16px 60px}}
h1{{font:700 clamp(28px,5vw,44px)/1.1 "Cinzel Decorative",serif;margin:8px 0}}
h2{{font:700 22px/1.2 Cinzel,serif;margin:36px 0 10px;letter-spacing:.04em}}
.lead{{font-style:italic;margin:0 0 8px}}
.row{{display:flex;flex-wrap:wrap;gap:16px;align-items:center}}
.box{{background:#d9c79a55;border:1px solid #2b1d1233;border-radius:8px;padding:14px}}
.dark{{background:#2a1f17;color:#efe2c2}}
.grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:10px}}
.ic{{margin:0;text-align:center;font:12px/1.3 ui-monospace,monospace}}
.ic .sz{{display:flex;justify-content:center;align-items:center;gap:10px;padding:8px;background:#efe2c2;border:1px solid #2b1d1222;color:#2b1d12}}
.ic .sz.dk{{background:#2a1f17;color:#efe2c2;border-color:#0000}}
.ic svg{{width:32px;height:32px;fill:currentColor}} .ic svg.col{{width:80px;height:80px;display:block;margin:0 auto 6px}} .ic svg.s16{{width:16px;height:16px}}
.ic.p .sz:first-child{{color:#8c2b2b}} .ic.p .sz.dk{{color:#c8962c}}
.pgrid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}}
.pc{{background:#d9c79a55;border:1px solid #2b1d1226;border-radius:10px;padding:10px;text-align:center}}
.pc .big{{width:104px;height:104px}} .mf{{display:flex;justify-content:center}} .pc figcaption{{font:700 14px Cinzel,serif}}
.minis{{display:flex;gap:6px;justify-content:center;margin:6px 0}} .minis span{{display:flex;gap:8px;align-items:center;padding:5px 8px;border-radius:6px}}
.minis .lt{{background:#efe2c2;color:#2b1d12}} .minis .dk{{background:#2a1f17;color:#efe2c2}}
.m32{{width:32px;height:32px;fill:currentColor}} .m16{{width:16px;height:16px;fill:currentColor}}
.pair{{display:flex;align-items:center;gap:6px;padding:6px 10px;background:#efe2c2;border:1px solid #2b1d1222;border-radius:20px;font-size:14px}}
.pair svg{{width:28px;height:28px;fill:#2b1d12}} .pair svg.pw{{fill:#8c2b2b}}
.hx{{margin:0;text-align:center;font:12px ui-monospace,monospace}}
.hx .sr-hex{{width:150px;height:172px;display:grid;place-items:center;position:relative}}
.hx .ontop{{transform:scale(.9)}} .hx figcaption{{display:flex;gap:6px;align-items:center;justify-content:center}}
.ti{{width:20px;height:20px;fill:#2b1d12}}
.sr-token svg{{fill:#2b1d12}}
figure{{margin:0}}
.toks{{display:flex;flex-wrap:wrap;gap:22px}} .toks figure{{display:grid;grid-template-columns:auto auto;gap:6px;text-align:center;font-size:14px}}
.toks figcaption{{grid-column:1/-1}}
.sw{{display:inline-block;width:92px;font-size:13px;margin:0 6px 10px 0}} .sw i{{display:block;height:36px;border-radius:6px;border:1px solid #2b1d1240}}
.brand img{{max-width:100%;height:auto}}
.cardrow{{display:flex;flex-wrap:wrap;gap:18px}}
.coinstack{{display:flex}}
code{{font-size:12px}}
ul.notes li{{margin:6px 0}}
.files{{columns:3 160px;font:12px/1.6 ui-monospace,monospace}}
</style></head><body>
{sprite}
<main>
<div class="row"><img src="{uri("crest.svg")}" width="70" alt=""><div><h1>Small Realms — art kit</h1>
<p class="lead">Friends around a table, a great big map, a little bit of scheming.</p></div></div>
<hr class="sr-divider">

<h2>1 · Crest, lockups, favicon, social card</h2>
<div class="row brand"><div class="box"><img src="{uri("logo-horizontal.svg")}" width="440" alt="Small Realms"></div>
<div class="box dark"><img src="{uri("logo-horizontal-dark.svg")}" width="440" alt="Small Realms"></div></div>
<div class="row brand" style="margin-top:12px"><div class="box"><img src="{uri("logo-stacked.svg")}" width="220" alt=""></div>
<div class="box dark"><img src="{uri("logo-stacked-dark.svg")}" width="220" alt=""></div>
<div class="box"><img src="{uri("favicon.svg")}" width="64"> <img src="{uri("favicon.svg")}" width="32"> <img src="{uri("favicon.svg")}" width="16"><br><small>favicon 64 / 32 / 16</small></div></div>
<div class="box brand" style="margin-top:12px"><img src="{uri("social-card.png")}" width="600" alt="social card"><br><small>social-card.png · 1200×630</small></div>

<h2>2 · Races</h2>
<p><b>Full-colour portraits</b> (<code>portrait-*.svg</code> / <code>#pr-*</code> in <code>sprite-portraits.svg</code>) for cards, tokens and the race picker. Underneath each one: the single-colour <code>r-*</code> drawn from the portrait (shown at 32 px on light and dark), and the simple <code>r-*-sm</code> silhouette for 16–20 px.</p>
<div class="pgrid">{race_cards}</div>
<h2>3 · Powers</h2><p>Full colour: <code>power-*.svg</code> / <code>#pw-*</code>. Single colour: <code>p-*</code>, knocked out of a wax seal.</p><div class="grid">{grid(powers, "p", "pw-")}</div>
<h3 style="font-family:Cinzel">Race + power side by side</h3><div class="row">{pair_html}</div>
<h2>4 · Terrain icons &amp; hex textures</h2><p>Full colour: <code>terrain-*.svg</code> / <code>#tc-*</code>. Single colour: <code>t-*</code>.</p><div class="grid">{grid(terr, "", "tc-")}</div>
<div class="row" style="margin-top:14px">{hexes}</div>
<h2>5 · Map markers</h2><p>Full colour: <code>marker-*.svg</code> / <code>#mk-*</code>. Single colour: <code>i-*</code>.</p><div class="grid">{grid(marks, "", "mk-")}</div>
<h2>6 · Player tokens <small>(active + declined)</small></h2><div class="toks">{tokens}</div>

<h2>7 · UI chrome</h2>
<div class="row" style="align-items:flex-start">
<div class="sr-panel" style="max-width:420px"><span class="sr-banner">Your Turn</span>
<p>Pick a race-and-power combo, conquer what you can, then decide whether to push on or go into decline. Every region you hold earns a coin.</p>
<hr class="sr-divider"><div class="row"><button class="sr-btn"><svg><use href="#i-flag"/></svg>End turn</button><button class="sr-btn sr-btn--secondary"><svg style="fill:#efe2c2"><use href="#i-book"/></svg>Rules</button></div></div>
<div class="sr-frame" style="width:260px"><div class="sr-hex sr-hex--forest" style="height:170px;clip-path:none"></div></div></div>

<h2>8 · Race/power card</h2>
<div class="cardrow">
<div class="sr-card"><svg class="sr-card__race"><use href="#pr-tritons"/></svg><div class="sr-card__title">Seafaring Tritons</div><svg class="sr-card__power"><use href="#pw-seafaring"/></svg>
<div class="sr-card__desc">Conquer coastal regions for one token fewer. Lakes are yours to hold, too.</div><div class="sr-card__count">11</div>
<div class="sr-card__coins"><svg><use href="#mk-coin"/></svg><svg><use href="#mk-coin"/></svg></div></div>
<div class="sr-card"><svg class="sr-card__race"><use href="#pr-halflings-f"/></svg><div class="sr-card__title">Stout Halflings</div><svg class="sr-card__power"><use href="#pw-stout"/></svg>
<div class="sr-card__desc">Small, cheerful and stubborn. May go into decline at the end of a turn they also conquered in.</div><div class="sr-card__count">10</div><div class="sr-card__coins"></div></div>
<div><img src="{uri("card-frame.svg")}" width="150" alt=""><br><small>empty frame</small></div></div>

<h2>Palette</h2><div>{pal_html}</div>
<p><small>Contrast: ink on parchment 12.7:1 · ink on aged parchment 9.8:1 · parchment on walnut 12.5:1 · parchment on crimson 6.5:1 · ink on brass 6.1:1 · parchment on leather 8.5:1 · gold on walnut 6.0:1.</small></p>

<h2>Clarity vs style trade-offs</h2><ul class="notes">{notes}</ul>
<h2>Files</h2><div class="files">{"<br>".join(files)}</div>
</main></body></html>'''
open(os.path.join(OUT, "preview.html"), "w").write(html)
print(len(html) // 1024, "KB")
