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

sprite = rd("sprite.svg")
NOTES = {
    "r-halflings": "Curls + pipe get busy at 16 px; reads as a round curly head rather than a face.",
    "r-trolls": "Profile view (nose to the right) is a deliberate silhouette break; at 16 px the nose carries it, the ear less so.",
    "r-ratmen": "Whiskers are 0.6-unit hairlines: decorative at 32 px, they vanish at 16 px (snout + round ear still carry it).",
    "r-giants": "Body is off-centre to fit the club, so it sits slightly left next to other busts.",
    "p-*": "All powers are knock-outs inside a scalloped wax seal, so they never get confused with race busts. Cost: the emblem is ~20 units wide, so at 16 px it is ~10 px of detail. Swamp, merchant and alchemist are the weakest at 16 px.",
    "p-swamp / p-wealthy": "~1.02–1.05 KB each — a touch over the ~1 KB target because of the seal's scalloped edge.",
    "i-coin": "Drawn as a side-on stack (not a flat disc) on purpose, so it can't be mistaken for a power seal.",
    "favicon": "At 16 px the castle reduces to a crenellated blob on a crimson shield; colour + shape still read as the brand. Built for 32 px as asked.",
    "tokens": "Player colours alone fail for colour-blind players (orange vs green under deuteranopia), so each player also gets a heraldic ordinary: P1 chief, P2 bend, P3 chevron, P4 per pale, P5 bordure.",
}


def grid(ids, cls=""):
    return "".join(f'<figure class="ic {cls}"><div class="sz"><svg><use href="#{i}"/></svg><svg class="s16"><use href="#{i}"/></svg></div>'
                   f'<div class="sz dk"><svg><use href="#{i}"/></svg><svg class="s16"><use href="#{i}"/></svg></div><figcaption>{i}</figcaption></figure>'
                   for i in ids)


races = ["r-" + r for r in RACES]
powers = ["p-" + p for p in POWERS]
terr = ["t-" + t for t in TERRAIN]
marks = ["i-" + m for m in MARKERS]
pairs = list(zip(races, powers))
pair_html = "".join(f'<div class="pair"><svg><use href="#{a}"/></svg><svg class="pw"><use href="#{b}"/></svg><span>{a[2:].title()} · {b[2:].title()}</span></div>' for a, b in pairs)

hexes = "".join(f'''<figure class="hx"><div class="sr-hex sr-hex--{t}"><div class="ontop"><div class="sr-token mini"><img src="{uri(f"token-p{i % 5 + 1}.svg")}"><svg><use href="#{races[i]}"/></svg><b>{i + 2}</b></div></div></div>
<figcaption><svg class="ti"><use href="#t-{t}"/></svg>tex-{t}.svg</figcaption></figure>''' for i, t in enumerate(TERRAIN))

tokens = "".join(f'''<figure><div class="sr-token"><img src="{uri(f"token-p{i + 1}.svg")}"><svg><use href="#{r}"/></svg><b>{n}</b></div>
<div class="sr-token"><img src="{uri(f"token-p{i + 1}-declined.svg")}"><svg style="opacity:.6"><use href="#{r}"/></svg></div>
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
.grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:10px}}
.ic{{margin:0;text-align:center;font:12px/1.3 ui-monospace,monospace}}
.ic .sz{{display:flex;justify-content:center;align-items:center;gap:10px;padding:8px;background:#efe2c2;border:1px solid #2b1d1222;color:#2b1d12}}
.ic .sz.dk{{background:#2a1f17;color:#efe2c2;border-color:#0000}}
.ic svg{{width:32px;height:32px;fill:currentColor}} .ic svg.s16{{width:16px;height:16px}}
.ic.p .sz:first-child{{color:#8c2b2b}} .ic.p .sz.dk{{color:#c8962c}}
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

<h2>2 · Races <small>(r-*, portrait busts)</small></h2><div class="grid">{grid(races)}</div>
<h2>3 · Powers <small>(p-*, wax-seal knock-outs)</small></h2><div class="grid">{grid(powers, "p")}</div>
<h3 style="font-family:Cinzel">Race + power side by side</h3><div class="row">{pair_html}</div>
<h2>4 · Terrain icons &amp; hex textures</h2><div class="grid">{grid(terr)}</div>
<div class="row" style="margin-top:14px">{hexes}</div>
<h2>5 · Map markers</h2><div class="grid">{grid(marks)}</div>
<h2>6 · Player tokens <small>(active + declined)</small></h2><div class="toks">{tokens}</div>

<h2>7 · UI chrome</h2>
<div class="row" style="align-items:flex-start">
<div class="sr-panel" style="max-width:420px"><span class="sr-banner">Your Turn</span>
<p>Pick a race-and-power combo, conquer what you can, then decide whether to push on or go into decline. Every region you hold earns a coin.</p>
<hr class="sr-divider"><div class="row"><button class="sr-btn"><svg><use href="#i-flag"/></svg>End turn</button><button class="sr-btn sr-btn--secondary"><svg style="fill:#efe2c2"><use href="#i-book"/></svg>Rules</button></div></div>
<div class="sr-frame" style="width:260px"><div class="sr-hex sr-hex--forest" style="height:170px;clip-path:none"></div></div></div>

<h2>8 · Race/power card</h2>
<div class="cardrow">
<div class="sr-card"><svg class="sr-card__race"><use href="#r-tritons"/></svg><div class="sr-card__title">Seafaring Tritons</div><svg class="sr-card__power" style="fill:#8c2b2b"><use href="#p-seafaring"/></svg>
<div class="sr-card__desc">Conquer coastal regions for one token fewer. Lakes are yours to hold, too.</div><div class="sr-card__count">11</div>
<div class="sr-card__coins"><svg style="fill:#c8962c"><use href="#i-coin"/></svg><svg style="fill:#c8962c"><use href="#i-coin"/></svg></div></div>
<div class="sr-card"><svg class="sr-card__race"><use href="#r-halflings"/></svg><div class="sr-card__title">Stout Halflings</div><svg class="sr-card__power" style="fill:#8c2b2b"><use href="#p-stout"/></svg>
<div class="sr-card__desc">Small, cheerful and stubborn. May go into decline at the end of a turn they also conquered in.</div><div class="sr-card__count">10</div><div class="sr-card__coins"></div></div>
<div><img src="{uri("card-frame.svg")}" width="150" alt=""><br><small>empty frame</small></div></div>

<h2>Palette</h2><div>{pal_html}</div>
<p><small>Contrast: ink on parchment 12.7:1 · ink on aged parchment 9.8:1 · parchment on walnut 12.5:1 · parchment on crimson 6.5:1 · ink on brass 6.1:1 · parchment on leather 8.5:1 · gold on walnut 6.0:1.</small></p>

<h2>Clarity vs style trade-offs</h2><ul class="notes">{notes}</ul>
<h2>Files</h2><div class="files">{"<br>".join(files)}</div>
</main></body></html>'''
open(os.path.join(OUT, "preview.html"), "w").write(html)
print(len(html) // 1024, "KB")
