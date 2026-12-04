"""Tiny geometry kit: build icons from shapes with shapely, emit one compact evenodd path."""
import math
from shapely.geometry import Point, Polygon, LineString, box, MultiPolygon
from shapely.ops import unary_union
from shapely import affinity


def C(x, y, r, q=5):
    return Point(x, y).buffer(r, quad_segs=q)


def E(x, y, rx, ry, rot=0, q=6):
    g = affinity.scale(Point(0, 0).buffer(1, quad_segs=q), rx, ry, origin=(0, 0))
    if rot:
        g = affinity.rotate(g, rot, origin=(0, 0))
    return affinity.translate(g, x, y)


def P(*pts):
    return Polygon(pts).buffer(0)


def L(pts, w, cap="round"):
    caps = {"round": 1, "flat": 2, "square": 3}
    return LineString(pts).buffer(w / 2, quad_segs=4, cap_style=caps[cap], join_style=1)


def B(x, y, w, h):
    return box(x, y, x + w, y + h)


def RR(x, y, w, h, r):
    return box(x + r, y + r, x + w - r, y + h - r).buffer(r, quad_segs=4)


def U(*g):
    return unary_union([x for x in g if x is not None and not x.is_empty])


def D(a, *b):
    return a.difference(U(*b))


def I(a, b):
    return a.intersection(b)


def over(base, top, gap=0.8):
    """Lay `top` over `base` with a hairline gap so the two read as separate parts."""
    return U(D(base, top.buffer(gap, quad_segs=3)), top)


def rot(g, a, o=(16, 16)):
    return affinity.rotate(g, a, origin=o)


def mx(g, cx=16):
    """Mirror horizontally around x=cx."""
    return affinity.scale(g, -1, 1, origin=(cx, 0))


def sym(g, cx=16):
    return U(g, mx(g, cx))


def star(cx, cy, R, r, n=4, a0=-90):
    pts = []
    for i in range(n * 2):
        rr = R if i % 2 == 0 else r
        a = math.radians(a0 + i * 180 / n)
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    return Polygon(pts)


def hexagon(cx, cy, r, pointy=True):
    off = -90 if pointy else 0
    return Polygon([(cx + r * math.cos(math.radians(off + 60 * k)),
                     cy + r * math.sin(math.radians(off + 60 * k))) for k in range(6)])


def arc(cx, cy, r, a0, a1, w, n=12):
    pts = [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)),
            cy + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
    return L(pts, w)


def wave(x0, x1, y, amp, period, w, n=26):
    pts = [(x0 + (x1 - x0) * i / n, y + amp * math.sin(2 * math.pi * ((x0 + (x1 - x0) * i / n) / period)))
           for i in range(n + 1)]
    return L(pts, w)


# ---------- path output ----------

def _num(t):  # t is integer tenths
    v = t / 10
    s = ("%.1f" % v).rstrip("0").rstrip(".")
    if s in ("-0", ""):
        s = "0"
    if s.startswith("0."):
        s = s[1:]
    elif s.startswith("-0."):
        s = "-" + s[2:]
    return s


def _join(nums):
    out = ""
    prev = ""
    for n in nums:
        if not out:
            out = n
        elif n.startswith("-"):
            out += n
        elif n.startswith(".") and "." in prev:
            out += n
        else:
            out += " " + n
        prev = n
    return out


def _ring(coords):
    pts = [(round(x * 10), round(y * 10)) for x, y in coords[:-1]]
    clean = []
    for p in pts:
        if not clean or p != clean[-1]:
            clean.append(p)
    if len(clean) > 1 and clean[0] == clean[-1]:
        clean.pop()
    if len(clean) < 3:
        return ""
    x0, y0 = clean[0]
    s = "M" + _join([_num(x0), _num(y0)]) + "l"
    rel = []
    px, py = x0, y0
    for x, y in clean[1:]:
        rel += [_num(x - px), _num(y - py)]
        px, py = x, y
    return s + _join(rel) + "z"


def to_d(g, tol=0.2):
    g = g.simplify(tol, preserve_topology=True).buffer(0)
    polys = [g] if isinstance(g, Polygon) else list(getattr(g, "geoms", []))
    parts = []
    for p in polys:
        if p.is_empty or p.area < 0.3:
            continue
        parts.append(_ring(list(p.exterior.coords)))
        for h in p.interiors:
            if Polygon(h).area >= 0.25:
                parts.append(_ring(list(h.coords)))
    return "".join(parts)
