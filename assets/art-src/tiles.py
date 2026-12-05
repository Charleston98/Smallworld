"""Illustrated fantasy-map hex tiles for Small Realms.
Pointy-top hex, circumradius R=48 -> viewBox 83.14 x 96, centre (41.57, 48).
The middle (token zone) stays calm; features crowd the rim, like a hand-drawn board."""
import math, random
from shapely.geometry import Polygon, Point, LineString, MultiPolygon
from shapely.ops import voronoi_diagram, unary_union
from shapely import affinity
from geo import P, L, B, U, D, I, star, to_d

R = 48.0
W = math.sqrt(3) * R
H = 2 * R
CX, CY = W / 2, H / 2
INK = "#2b1d12"


def hexp(r=R, cx=CX, cy=CY):
    return Polygon([(cx + r * math.cos(math.radians(60 * k - 30)), cy + r * math.sin(math.radians(60 * k - 30))) for k in range(6)])


HEX = hexp()
INNER = hexp(R - 4)
TOKEN_ZONE = P((CX - 17, CY - 29), (CX + 17, CY - 29), (CX + 17, CY + 15), (CX - 17, CY + 15))


def NG(x, y, r, n=8, rot=22.5):
    return Polygon([(x + r * math.cos(math.radians(rot + 360 * k / n)), y + r * math.sin(math.radians(rot + 360 * k / n))) for k in range(n)])


def EL(x, y, rx, ry, n=12, rot=0):
    g = affinity.scale(NG(0, 0, 1, n, 0), rx, ry, origin=(0, 0))
    if rot:
        g = affinity.rotate(g, rot, origin=(0, 0))
    return affinity.translate(g, x, y)


def blob(rng, x, y, r, n=9, jit=.3):
    pts = []
    for k in range(n):
        a = 2 * math.pi * k / n
        rr = r * (1 + rng.uniform(-jit, jit))
        pts.append((x + rr * math.cos(a), y + rr * .8 * math.sin(a)))
    return Polygon(pts).buffer(0)


class Tile:
    def __init__(self):
        self.out = []

    def base(self, g, col, op=None):
        self._p(g, col, None, 0, op)

    def f(self, g, col, sw=.65):
        self._p(g, col, INK, sw, None)

    def s(self, g, col, op=None):
        self._p(g, col, None, 0, op)

    def line(self, pts, col, w=.8, op=None, dash=None, cap="round"):
        d = "M" + " ".join(f"{x:.1f} {y:.1f}" for x, y in pts)
        a = f' stroke-opacity="{op}"' if op else ""
        a += f' stroke-dasharray="{dash}"' if dash else ""
        self.out.append(f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{w}" stroke-linecap="{cap}" stroke-linejoin="round"{a}/>')

    def lines(self, segs, col, w=.8, op=None):
        d = "".join("M" + " ".join(f"{x:.1f} {y:.1f}" for x, y in pts) for pts in segs if len(pts) > 1)
        if d:
            a = f' stroke-opacity="{op}"' if op else ""
            self.out.append(f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{w}" stroke-linecap="round"{a}/>')

    def _p(self, g, col, stroke, sw, op):
        if g is None or g.is_empty:
            return
        g = g.intersection(HEX.buffer(2))
        d = to_d(g, .05)
        if not d:
            return
        a = f' stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round"' if stroke else ""
        a += f' fill-opacity="{op}"' if op is not None else ""
        self.out.append(f'<path fill="{col}" fill-rule="evenodd"{a} d="{d}"/>')

    def svg(self, uid):
        hp = " ".join(f"{x:.2f},{y:.2f}" for x, y in list(HEX.exterior.coords)[:-1])
        return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.2f} {H:.0f}" width="{W:.2f}" height="{H:.0f}">'
                f'<defs><clipPath id="{uid}"><polygon points="{hp}"/></clipPath></defs>'
                f'<g clip-path="url(#{uid})">{"".join(self.out)}</g></svg>\n')


def scatter(rng, n, mind, avoid=TOKEN_ZONE, area=None, tries=4000, bias_rim=0.0):
    area = area or INNER
    minx, miny, maxx, maxy = area.bounds
    pts = []
    t = 0
    while len(pts) < n and t < tries:
        t += 1
        x, y = rng.uniform(minx, maxx), rng.uniform(miny, maxy)
        p = Point(x, y)
        if not area.contains(p) or (avoid is not None and avoid.buffer(1).contains(p)):
            continue
        if bias_rim and rng.random() < bias_rim and p.distance(Point(CX, CY)) < 26:
            continue
        if any(math.hypot(x - a, y - b) < mind for a, b in pts):
            continue
        pts.append((x, y))
    return pts


def shade_right(g, x, col, t):
    t.s(g.intersection(P((x, -10), (200, -10), (200, 200), (x - 2, 200))), col)


def mottle(t, rng, cols, n=14, rmin=3, rmax=8, op=.5):
    for _ in range(n):
        x, y = rng.uniform(0, W), rng.uniform(0, H)
        t.s(blob(rng, x, y, rng.uniform(rmin, rmax)), rng.choice(cols), op)


def grass(t, rng, n, col, area=None, avoid=None):
    for x, y in scatter(rng, n, 4, avoid=avoid, area=area):
        t.line([(x - 1.2, y), (x - .6, y - 1.6), (x, y), (x + .6, y - 1.8), (x + 1.2, y)], col, .55, .8)


# ------------------------------------------------------------------ features
def pine(t, x, y, s, rng, cols=(("#4f8546", "#3c6b38"), ("#5c9150", "#467a40"))):
    a, b = cols[rng.randrange(len(cols))]
    t.f(P((x - .9 * s * .25, y), (x + .9 * s * .25, y), (x + .9 * s * .25, y + 2.2 * s * .25), (x - .9 * s * .25, y + 2.2 * s * .25)), "#7a5634", .5)
    for k, (top, bot, wd) in enumerate(((-1.0, -.35, .42), (-.72, -.02, .55), (-.45, .3, .7))):
        tri = P((x, y + top * s), (x + wd * s, y + bot * s), (x - wd * s, y + bot * s))
        t.f(tri, a)
        shade_right(tri, x, b, t)


def oak(t, x, y, s, rng):
    a, b = rng.choice((("#78ac62", "#5d8f4c"), ("#86b56a", "#689a50"), ("#6aa05a", "#538545")))
    t.f(P((x - .14 * s, y - .2 * s), (x + .14 * s, y - .2 * s), (x + .18 * s, y + .3 * s), (x - .18 * s, y + .3 * s)), "#7a5634", .5)
    can = U(NG(x, y - .62 * s, .48 * s, 8), NG(x - .34 * s, y - .38 * s, .32 * s, 7), NG(x + .34 * s, y - .38 * s, .32 * s, 7))
    t.f(can, a)
    shade_right(can, x + .1 * s, b, t)
    t.s(NG(x - .18 * s, y - .8 * s, .14 * s, 6), "#a6cf88", .8)


def haystack(t, x, y, s=1):
    g = U(EL(x, y, 3.6 * s, 1.4 * s, 10), I(EL(x, y - .2, 3.4 * s, 4.4 * s, 12), B(-99, -99, 400, y + 99 - 99 + 0)))
    g = U(EL(x, y, 3.6 * s, 1.4 * s, 10), I(EL(x, y, 3.4 * s, 4.6 * s, 12), P((-99, -99), (400, -99), (400, y), (-99, y))))
    t.f(g, "#e8c25a")
    shade_right(g, x + .8, "#c99d34", t)
    t.line([(x - 2.4 * s, y - 2 * s), (x + 2.4 * s, y - 2.4 * s)], "#a87c22", .45)


def cottage(t, x, y, s=1, roof="#b8443c"):
    wall = P((x - 4 * s, y), (x + 4 * s, y), (x + 4 * s, y - 4.6 * s), (x - 4 * s, y - 4.6 * s))
    t.f(wall, "#efe2c2")
    t.s(P((x + 1.6 * s, y), (x + 4 * s, y), (x + 4 * s, y - 4.6 * s), (x + 1.6 * s, y - 4.6 * s)), "#d9c79a")
    rf = P((x - 5.2 * s, y - 4.2 * s), (x, y - 9 * s), (x + 5.2 * s, y - 4.2 * s))
    t.f(rf, roof)
    shade_right(rf, x, "#8c2b2b", t)
    t.f(P((x - 1.2 * s, y), (x + 1.2 * s, y), (x + 1.2 * s, y - 2.6 * s), (x - 1.2 * s, y - 2.6 * s)), "#6b4226", .4)
    t.f(P((x + 2 * s, y - 7.6 * s), (x + 3.2 * s, y - 7.6 * s), (x + 3.2 * s, y - 10 * s), (x + 2 * s, y - 10 * s)), "#8a7a66", .4)


def windmill(t, x, y, s=1):
    tw = P((x - 3 * s, y), (x + 3 * s, y), (x + 2 * s, y - 10 * s), (x - 2 * s, y - 10 * s))
    t.f(tw, "#efe2c2"); shade_right(tw, x + .6, "#d9c79a", t)
    t.f(P((x - 2.6 * s, y - 9.6 * s), (x + 2.6 * s, y - 9.6 * s), (x, y - 13 * s)), "#8c2b2b")
    hub = (x, y - 10.4 * s)
    for a in (35, 125, 215, 305):
        ra = math.radians(a)
        dx, dy = math.cos(ra), math.sin(ra)
        nx, ny = -dy, dx
        p0 = (hub[0] + dx * 1 * s, hub[1] + dy * 1 * s)
        p1 = (hub[0] + dx * 8 * s, hub[1] + dy * 8 * s)
        blade = P((p0[0], p0[1]), (p1[0], p1[1]), (p1[0] + nx * 2.2 * s, p1[1] + ny * 2.2 * s), (p0[0] + nx * 1.2 * s, p0[1] + ny * 1.2 * s))
        t.f(blade, "#f6edd6", .5)
    t.f(NG(hub[0], hub[1], .9 * s, 6), "#6b4226", .4)


def hill_hump(t, x, y, w, h, cols, hatch=True):
    pts = [(x - w + 2 * w * k / 14, y - h * math.sin(math.pi * k / 14) ** .8) for k in range(15)]
    g = Polygon(pts + [(x + w, y + .6), (x - w, y + .6)]).buffer(0)
    t.s(g.buffer(.8).difference(g), "#5f7032", .35)
    t.s(g, cols[0])
    t.s(g.intersection(P((x + w * .1, -9), (200, -9), (200, 200), (x + w * .1, 200))), cols[1])
    t.line(pts, INK, .75)
    if hatch:
        for k in range(4):
            fx = x + w * (.25 + .17 * k)
            fy = y - h * math.sin(math.pi * (fx - x + w) / (2 * w)) ** .8
            t.line([(fx, fy + 1.4), (fx - 1.2, y - .6)], INK, .45, .7)


def peak(t, x, y, w, h, rng, snow=True):
    tipx = x + rng.uniform(-.15, .15) * w
    lit = P((x - w, y), (tipx, y - h), (tipx + w * .12, y - h * .55), (x + w * .1, y))
    shd = P((tipx, y - h), (x + w, y), (x + w * .1, y), (tipx + w * .12, y - h * .55))
    whole = U(lit, shd)
    t.s(lit, "#c7c0b4"); t.s(shd, "#8a8379")
    if snow and h > 14:
        sn = P((tipx, y - h), (tipx + w * .3, y - h * .62), (tipx + w * .14, y - h * .66), (tipx + w * .02, y - h * .58),
               (tipx - w * .12, y - h * .66), (tipx - w * .3, y - h * .6))
        t.s(sn, "#fbf8f0")
        t.s(sn.intersection(P((tipx + w * .05, 0), (200, 0), (200, 200), (tipx, 200))), "#dcdde2")
    t.line(list(whole.exterior.coords), INK, .75)
    t.line([(tipx + w * .12, y - h * .55), (tipx + w * .04, y - h * .3), (x + w * .1, y)], INK, .45, .7)


def reeds(t, x, y, s=1, rng=None):
    for dx, lean, hgt in ((-1.4, -.6, 5.5), (0, .2, 7), (1.4, .7, 5)):
        t.line([(x + dx * s, y), (x + (dx + lean) * s, y - hgt * s)], "#465c26", .7)
    t.f(EL(x + .2 * s, y - 6.4 * s, .7 * s, 1.6 * s, 8), "#6b4226", .35)


def deadtree(t, x, y, s=1):
    c = "#5c5048"
    t.line([(x, y), (x, y - 8 * s)], c, 1.4 * s)
    t.line([(x, y - 5 * s), (x - 3.6 * s, y - 9 * s), (x - 4.4 * s, y - 11 * s)], c, .9 * s)
    t.line([(x, y - 6.6 * s), (x + 3 * s, y - 10 * s)], c, .9 * s)
    t.line([(x, y - 8 * s), (x + .8 * s, y - 11.6 * s)], c, .8 * s)


def wave_mark(t, x, y, s=1, col="#e6f2f8", op=.85):
    t.line([(x - 3 * s, y), (x - 1.6 * s, y - 1.3 * s), (x, y - .2 * s), (x + 1.4 * s, y - 1.4 * s), (x + 3 * s, y)], col, .7, op)


# ------------------------------------------------------------------ terrains
def farmland(v):
    rng = random.Random(100 + v); t = Tile()
    t.base(HEX.buffer(2), "#d9c27a")
    seeds = [(rng.uniform(4, W - 4), rng.uniform(6, H - 6)) for _ in range(5 + v)]
    from shapely.geometry import MultiPoint
    cells = voronoi_diagram(MultiPoint(seeds), envelope=HEX.buffer(6))
    cols = ["#e3c86c", "#d4b04e", "#b9c062", "#c9a466", "#e8d58a", "#a8b85a"]
    rng.shuffle(cols)
    for i, cell in enumerate(cells.geoms):
        c = cell.intersection(HEX.buffer(2))
        if c.is_empty:
            continue
        t.base(c, cols[i % len(cols)])
        ang = rng.uniform(0, 180)
        inner = c.buffer(-1.6)
        if inner.is_empty:
            continue
        ra = math.radians(ang)
        dx, dy = math.cos(ra), math.sin(ra)
        nx, ny = -dy, dx
        segs = []
        for k in range(-22, 23):
            o = k * 4.2
            ln = LineString([(CX + nx * o - dx * 120, CY + ny * o - dy * 120), (CX + nx * o + dx * 120, CY + ny * o + dy * 120)])
            seg = ln.intersection(inner)
            for gseg in getattr(seg, "geoms", [seg]):
                if gseg.is_empty or gseg.geom_type != "LineString":
                    continue
                segs.append([tuple(c) for c in gseg.coords])
        t.lines(segs, "#8a6a2a", .5, .35)
    for cell in cells.geoms:
        b = cell.intersection(HEX.buffer(2)).boundary
        for gseg in getattr(b, "geoms", [b]):
            if gseg.geom_type == "LineString" and gseg.length > 2:
                t.line(list(gseg.coords), "#5f7a3a", 1.5, .9)
                bush = U(*[NG(gseg.interpolate(k * 5 + 2.5).x, gseg.interpolate(k * 5 + 2.5).y, 1.1, 6) for k in range(int(gseg.length // 5))]) if gseg.length > 5 else None
                if bush is not None:
                    t.s(bush, "#6f8f45")
    feats = []
    if v == 1:
        feats.append(("windmill", CX + 22, CY - 20))
    elif v == 2:
        feats.append(("cottage", CX - 22, CY + 26))
    else:
        feats.append(("cottage", CX + 21, CY + 24))
    for x, y in scatter(rng, 3, 9, area=INNER.buffer(-2)):
        feats.append(("hay", x, y))
    for kind, x, y in sorted(feats, key=lambda f: f[2]):
        {"windmill": lambda: windmill(t, x, y, 1.1), "cottage": lambda: cottage(t, x, y, 1.1), "hay": lambda: haystack(t, x, y)}[kind]()
    return t


def forest(v):
    rng = random.Random(200 + v); t = Tile()
    t.base(HEX.buffer(2), "#5f8a4f")
    mottle(t, rng, ["#527c45", "#6c975a"], 16)
    glade = EL(CX + rng.uniform(-3, 3), CY - 6, 16, 19, 14)
    t.s(glade, "#7fab66", .85)
    if v == 3:
        path = L([(CX - 10, H + 2), (CX - 4, CY + 10), (CX + 3, CY - 6), (CX + 12, -2)], 3.6)
        t.s(path, "#b89a64", .9)
    grass(t, rng, 10, "#4a733e", area=glade)
    pts = scatter(rng, 34, 7.2, avoid=glade.buffer(-3), area=HEX.buffer(4))
    items = []
    for x, y in pts:
        kind = "pine" if rng.random() < (.55 if v != 2 else .3) else "oak"
        items.append((y, kind, x, rng.uniform(9, 12.5)))
    if v == 2:
        items.append((CY + 26, "stone", CX + 14, 0))
    for y, kind, x, s in sorted(items):
        if kind == "pine":
            pine(t, x, y, s, rng)
        elif kind == "oak":
            oak(t, x, y, s, rng)
        else:
            g = P((x - 2.4, y), (x + 2.4, y), (x + 1.8, y - 8), (x, y - 9.4), (x - 1.8, y - 8))
            t.f(g, "#a9a6a1"); shade_right(g, x + .3, "#8d8a86", t)
            t.line([(x - .8, y - 6), (x + .6, y - 4.4), (x - .4, y - 3)], "#7fc4d8", .6)
    for x, y in scatter(rng, 2, 6, area=glade.buffer(-2), avoid=None):
        t.f(I(NG(x, y, 1.6, 8), P((-9, -9), (200, -9), (200, y), (-9, y))), "#b8443c", .4)
        t.f(P((x - .4, y), (x + .4, y), (x + .4, y + 1.4), (x - .4, y + 1.4)), "#f6edd6", .3)
    return t


def hill(v):
    rng = random.Random(300 + v); t = Tile()
    t.base(HEX.buffer(2), "#a3b268")
    mottle(t, rng, ["#93a35a", "#b2bf78"], 14)
    path = [(CX - 14 + rng.uniform(-4, 4), H + 2), (CX - 4, CY + 18), (CX + 6, CY), (CX - 2, CY - 18), (CX + 8, -2)]
    t.line(path, "#c9b07a", 3.2, .9)
    t.line(path, "#a88e58", .5, .8, "1.5 2")
    grass(t, rng, 14, "#6d7e3a")
    humps = []
    for x, y in scatter(rng, 9, 15, avoid=TOKEN_ZONE.buffer(2), area=HEX.buffer(6)):
        humps.append((y, x, rng.uniform(8, 13), rng.uniform(6, 10)))
    for y, x, w, h in sorted(humps):
        hill_hump(t, x, y, w * 1.15, h * 1.2, rng.choice((("#cbd48c", "#7f9048"), ("#c0cc80", "#74863e"), ("#d4d896", "#8a9a50"))))
    if v == 1:
        for x, y in ((CX + 12, CY - 4), (CX + 16, CY + 2), (CX + 9, CY + 6)):
            t.f(U(NG(x, y, 1.9, 7), NG(x + 1.4, y - .6, 1.5, 7)), "#fbf7ec", .45)
            t.s(NG(x - 1.8, y, .8, 6), INK)
    elif v == 2:
        for k in range(6):
            a = math.radians(60 * k + 15)
            x, y = CX - 20 + 6 * math.cos(a), CY + 4 + 4 * math.sin(a)
            g = P((x - 1, y), (x + 1, y), (x + .8, y - 3.4), (x - .8, y - 3.4))
            t.f(g, "#a9a6a1", .4)
    else:
        x, y = CX + 20, CY + 18
        tw = P((x - 3.4, y), (x + 3.4, y), (x + 3, y - 11), (x - 3, y - 11))
        t.f(tw, "#c7c0b4"); shade_right(tw, x + .5, "#8a8379", t)
        for k in range(3):
            t.f(P((x - 3.4 + k * 2.6, y - 11), (x - 2 + k * 2.6, y - 11), (x - 2 + k * 2.6, y - 12.8), (x - 3.4 + k * 2.6, y - 12.8)), "#c7c0b4", .4)
        t.s(P((x - .7, y - 7.6), (x + .7, y - 7.6), (x + .7, y - 5.4), (x - .7, y - 5.4)), INK)
        t.line([(x, y - 12.8), (x, y - 17)], "#6b4226", .5)
        t.f(P((x, y - 17), (x + 3.4, y - 16), (x, y - 15)), "#8c2b2b", .3)
    return t


def mountain(v):
    rng = random.Random(400 + v); t = Tile()
    t.base(HEX.buffer(2), "#a39b8c")
    mottle(t, rng, ["#948c7d", "#b3ab9c"], 16)
    for x, y in scatter(rng, 26, 3, avoid=None):
        t.s(NG(x, y, rng.uniform(.4, .8), 5), "#6f685e", .7)
    t.line([(CX - 6, H + 2), (CX + 2, CY + 14), (CX - 4, CY - 4), (CX + 4, CY - 22), (CX - 2, -2)], "#c9bea8", 2.4, .8)
    peaks = [(CY - 26, CX - 2, 19, 26)]
    for x, y in scatter(rng, 7, 15, avoid=TOKEN_ZONE.buffer(4), area=HEX.buffer(6)):
        peaks.append((y, x, rng.uniform(10, 15), rng.uniform(13, 22)))
    for y, x, w, h in sorted(peaks):
        peak(t, x, y, w, h, rng)
    if v == 2:
        x, y = CX - 20, CY + 22
        door = U(P((x - 2.6, y), (x + 2.6, y), (x + 2.6, y - 3)), NG(x, y - 3, 2.6, 10))
        door = U(P((x - 2.6, y), (x + 2.6, y), (x + 2.6, y - 3), (x - 2.6, y - 3)), I(NG(x, y - 3, 2.6, 12), B(-9, -9, 200, y - 3 + 9)))
        t.f(door.buffer(1.4), "#8a8379", .5)
        t.f(door, "#2a1a10", .4)
        t.line([(x - 4, y + .6), (x + 4, y + .6)], "#c8962c", .9)
        t.s(NG(x, y - 4.4, .7, 6), "#f2d27a")
    elif v == 3:
        x, y = CX + 16, CY + 24
        t.line([(x - 6, y), (x - 2, y - 1.4), (x + 3, y - 1), (x + 7, y + .2)], "#efe6cf", 1.2)
        for k in range(4):
            xx = x - 3 + k * 2.6
            t.line([(xx, y - 1.2), (xx - .4, y - 4.6 + abs(k - 1.5) * .6)], "#efe6cf", .9)
        t.f(U(NG(x - 7.6, y - 1.6, 2.4, 7), P((x - 9.6, y - 1), (x - 12.6, y), (x - 9.6, y - 2.8))), "#efe6cf", .45)
        t.s(NG(x - 7.6, y - 2, .6, 5), INK)
    return t


def swamp(v):
    rng = random.Random(500 + v); t = Tile()
    t.base(HEX.buffer(2), "#76845a")
    mottle(t, rng, ["#69774e", "#86926a"], 14)
    pools = []
    for x, y in scatter(rng, 5 + v, 13, avoid=None, area=HEX.buffer(2)):
        pools.append(blob(rng, x, y, rng.uniform(6, 10), 10, .35))
    pool = U(*pools)
    t.s(pool.buffer(1.4), "#93a172")
    t.s(pool, "#4f6c63")
    t.s(pool.buffer(-2.4), "#456158")
    for g in getattr(pool, "geoms", [pool]):
        c = g.representative_point()
        t.line([(c.x - 2.6, c.y + 1), (c.x + 2.6, c.y + 1)], "#9cc0b4", .5, .8)
    if v == 2:
        for x, y in scatter(rng, 4, 8, area=INNER, avoid=None):
            t.s(NG(x, y, 3, 10), "#e8f5a0", .25)
            t.s(NG(x, y, 1.2, 8), "#f6ffd0", .95)
    items = []
    for x, y in scatter(rng, 11, 6.5, avoid=TOKEN_ZONE.buffer(-4), area=INNER):
        items.append((y, "reeds", x))
    for x, y in scatter(rng, 3, 8, avoid=None, area=pool.buffer(-1.6) if not pool.buffer(-1.6).is_empty else pool):
        items.append((y, "lily", x))
    if v in (1, 3):
        items.append((CY + 22, "dead", CX + 18))
    if v == 3:
        items.append((CY - 20, "hut", CX - 20))
    for y, kind, x in sorted(items):
        if kind == "reeds":
            reeds(t, x, y, rng.uniform(.8, 1.1))
        elif kind == "lily":
            pad = D(NG(x, y, 2.4, 10), P((x, y), (x + 3, y - 1.4), (x + 3, y + .6)))
            t.f(pad, "#6f9a4a", .4)
            if rng.random() < .5:
                t.s(NG(x - .6, y - .4, .9, 5), "#f2a7b8")
        elif kind == "dead":
            deadtree(t, x, y, 1.1)
        else:
            for dx in (-3.4, 3.4):
                t.line([(x + dx, y + 4), (x + dx, y)], "#5c3c22", .9)
            cottage(t, x, y, .9, "#6f7f55")
    for _ in range(3):
        x, y = rng.uniform(10, W - 10), rng.uniform(12, H - 12)
        t.s(EL(x, y, rng.uniform(8, 12), 1.6, 10), "#eef2e6", .28)
    return t


def water(v):
    rng = random.Random(600 + v); t = Tile()
    t.base(HEX.buffer(2), "#4f86a8")
    mottle(t, rng, ["#467a9c", "#5a90b2"], 12, 5, 11, .6)
    for x, y in scatter(rng, 16, 9, avoid=None, area=HEX.buffer(2)):
        wave_mark(t, x, y, rng.uniform(.8, 1.2))
    if v == 1:
        # sea serpent: three coils and a head
        for k, (x, w) in enumerate(((CX - 16, 6), (CX - 3, 6.6), (CX + 10, 5.6))):
            y = CY + 6
            coil = D(I(EL(x, y, w, w * 1.05, 14), B(-9, -9, 200, y + 9 - 9)), I(EL(x, y, w - 2.6, w - 2.4, 14), B(-9, -9, 200, y)))
            t.f(coil, "#3fa38a")
            t.s(coil.intersection(P((x, -9), (200, -9), (200, 200), (x, 200))), "#2e7e6a")
            for dx in (-.5, .5):
                t.s(NG(x + dx * w * .6, y - w * .8, .5, 5), "#9ad6c0")
            t.line([(x - w - .6, y + .4), (x + w + .6, y + .4)], "#e6f2f8", .7, .9)
        hx, hy = CX + 18.6, CY - 3
        head = P((hx - 3, hy + 9.4), (hx - 4.2, hy + 2), (hx - 1.6, hy - 2.4), (hx + 4.6, hy - 1.2), (hx + 5.2, hy + 1.2), (hx + .6, hy + 2.4), (hx + .6, hy + 9.4))
        t.f(head, "#3fa38a")
        t.f(P((hx - 1.6, hy - 2.4), (hx - .6, hy - 5.4), (hx + .6, hy - 2)), "#e4572e", .4)
        t.s(NG(hx + 1, hy - .3, .7, 6), "#f2d27a"); t.s(NG(hx + 1.1, hy - .3, .3, 4), INK)
        t.line([(hx - 3, hy + 9.6), (hx + .6, hy + 9.6)], "#e6f2f8", .7, .9)
    elif v == 2:
        x, y = CX + 2, CY - 2
        hull = P((x - 11, y), (x + 11, y), (x + 8, y + 5), (x - 8, y + 5))
        t.f(hull, "#9c6a3e"); t.s(P((x, y), (x + 11, y), (x + 8, y + 5), (x, y + 5)), "#7a5030")
        t.line([(x - 9.6, y + 2), (x + 9.6, y + 2)], "#5c3c22", .45)
        t.f(P((x - .6, y), (x + .6, y), (x + .6, y - 16), (x - .6, y - 16)), "#6b4226", .4)
        sail = P((x + 1.2, y - 15), (x + 9.4, y - 3), (x + 1.2, y - 3))
        t.f(sail, "#f6edd6"); t.s(sail.intersection(B(0, y - 10.2, 200, 2)), "#b8443c")
        t.f(P((x - 1.2, y - 12.4), (x - 1.2, y - 3), (x - 7.6, y - 3)), "#efe2c2")
        t.f(P((x - .4, y - 16.4), (x + 3.4, y - 15.4), (x - .4, y - 14.4)), "#8c2b2b", .3)
        t.line([(x - 13, y + 5.6), (x - 6, y + 6.4), (x + 6, y + 6.4), (x + 13, y + 5.6)], "#e6f2f8", .8, .9)
    else:
        x, y = CX - 1, CY + 1
        pts = []
        for k in range(70):
            a = k * .32; r = 1 + k * .2
            pts.append((x + r * math.cos(a), y + r * .78 * math.sin(a)))
        t.s(EL(x, y, 15, 11.6, 16), "#3f7395", .9)
        t.line(pts, "#cfe6f2", .8, .9)
        for (rx, ry) in ((CX + 22, CY + 22), (CX - 22, CY - 20)):
            g = blob(rng, rx, ry, 3.2, 7, .3)
            t.f(g, "#8d8a86", .45); shade_right(g, rx, "#6b6864", t)
            t.line([(rx - 5, ry + 2.4), (rx + 5, ry + 2.4)], "#e6f2f8", .6, .9)
    return t


TERRAINS = {"farmland": farmland, "forest": forest, "hill": hill, "mountain": mountain, "swamp": swamp, "water": water}


def build_all():
    out = {}
    for name, fn in TERRAINS.items():
        for v in (1, 2, 3):
            out[f"hex-{name}-{v}"] = fn(v).svg(f"h{name[:3]}{v}")
    return out
