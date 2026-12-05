"""Sea backdrop, compass rose and sea serpent for the board."""
import math, random
from tiles import Tile, NG, EL, blob, wave_mark, shade_right, INK
from geo import P, U, D, I, B, L, star, to_d


def sea():
    rng = random.Random(7)
    S = 128
    out = [f'<rect width="{S}" height="{S}" fill="#4f86a8"/>']
    marks = []
    for _ in range(10):
        marks.append(("m", rng.uniform(0, S), rng.uniform(0, S), rng.uniform(10, 20), rng.choice(("#467a9c", "#5a90b2"))))
    for _ in range(22):
        marks.append(("w", rng.uniform(0, S), rng.uniform(0, S), rng.uniform(.8, 1.3), None))
    for kind, x, y, s, c in marks:
        for dx in (-S, 0, S):
            for dy in (-S, 0, S):
                X, Y = x + dx, y + dy
                if not (-24 < X < S + 24 and -24 < Y < S + 24):
                    continue
                if kind == "m":
                    out.append(f'<ellipse cx="{X:.1f}" cy="{Y:.1f}" rx="{s:.1f}" ry="{s * .55:.1f}" fill="{c}" fill-opacity=".6"/>')
                else:
                    pts = [(X - 3 * s, Y), (X - 1.6 * s, Y - 1.3 * s), (X, Y - .2 * s), (X + 1.4 * s, Y - 1.4 * s), (X + 3 * s, Y)]
                    out.append('<path d="M' + " ".join(f"{a:.1f} {b:.1f}" for a, b in pts) + '" fill="none" stroke="#e6f2f8" stroke-opacity=".75" stroke-width=".7" stroke-linecap="round"/>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {S} {S}" width="{S}" height="{S}">' + "".join(out) + "</svg>\n"


def compass():
    c = 48
    parts = []
    def poly(pts, fill, sw=1):
        parts.append(f'<path d="M{" L".join(f"{x:.1f} {y:.1f}" for x, y in pts)}Z" fill="{fill}" stroke="{INK}" stroke-width="{sw}" stroke-linejoin="round"/>')
    parts.append(f'<circle cx="{c}" cy="{c}" r="31" fill="#efe2c2" fill-opacity=".9" stroke="{INK}" stroke-width="1.4"/>')
    parts.append(f'<circle cx="{c}" cy="{c}" r="27.5" fill="none" stroke="#c8962c" stroke-width="1.2"/>')
    for k in range(32):
        a = math.radians(k * 11.25)
        r0 = 28.6 if k % 4 else 26.6
        parts.append(f'<path d="M{c + r0 * math.cos(a):.1f} {c + r0 * math.sin(a):.1f}L{c + 31 * math.cos(a):.1f} {c + 31 * math.sin(a):.1f}" stroke="{INK}" stroke-width=".7"/>')
    for k in range(8):
        a = math.radians(-90 + 45 * k + 22.5)
        poly([(c, c), (c + 24 * math.cos(a), c + 24 * math.sin(a)), (c + 6 * math.cos(a + .8), c + 6 * math.sin(a + .8))], "#d9c79a", .7)
    for k in range(4):
        a = math.radians(-90 + 90 * k + 45)
        poly([(c, c), (c + 30 * math.cos(a) * .72, c + 30 * math.sin(a) * .72), (c + 5 * math.cos(a + .79), c + 5 * math.sin(a + .79))], "#8c2b2b", .8)
        poly([(c, c), (c + 30 * math.cos(a) * .72, c + 30 * math.sin(a) * .72), (c + 5 * math.cos(a - .79), c + 5 * math.sin(a - .79))], "#6a1f1f", .8)
    for k in range(4):
        a = math.radians(-90 + 90 * k)
        L_ = 44 if k == 0 else 38
        tip = (c + L_ * math.cos(a), c + L_ * math.sin(a))
        poly([(c, c), tip, (c + 7 * math.cos(a + .79), c + 7 * math.sin(a + .79))], "#f2d27a", .9)
        poly([(c, c), tip, (c + 7 * math.cos(a - .79), c + 7 * math.sin(a - .79))], "#c8962c", .9)
    parts.append(f'<circle cx="{c}" cy="{c}" r="3.4" fill="#c8962c" stroke="{INK}" stroke-width=".9"/>')
    # an "N" mark drawn as a shape (no fonts inside)
    n = [(c - 3, 1.5), (c - 1.4, 1.5), (c + 1.6, 6.2), (c + 1.6, 1.5), (c + 3, 1.5), (c + 3, 9), (c + 1.5, 9), (c - 1.6, 4.3), (c - 1.6, 9), (c - 3, 9)]
    parts.append(f'<path d="M{" L".join(f"{x:.1f} {y:.1f}" for x, y in n)}Z" fill="{INK}"/>')
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96">' + "".join(parts) + "</svg>\n"


def serpent():
    t = Tile()
    G = ("#4fb59a", "#3fa38a", "#2e7e6a")
    out = []
    def path(g, fill, stroke=True):
        d = to_d(g, .05)
        a = f' stroke="{INK}" stroke-width=".9" stroke-linejoin="round"' if stroke else ""
        out.append(f'<path fill="{fill}" fill-rule="evenodd"{a} d="{d}"/>')
    y = 34
    for k, (x, w) in enumerate(((22, 9), (44, 10), (66, 8.6))):
        coil = D(I(EL(x, y, w, w * 1.1, 16), B(-99, -99, 400, y + 99)), I(EL(x, y, w - 3.6, w - 3.4, 16), B(-99, -99, 400, y + 99)))
        path(coil, G[1])
        path(coil.intersection(B(x, -99, 99, 400)), G[2], False)
        for dx in (-.55, 0, .55):
            path(NG(x + dx * w * .7, y - w * .95, .9, 5), "#e4572e", False)
    tail = P((6, y), (2, y - 7), (9, y - 3), (11, y))
    path(tail, G[1])
    hx, hy = 86, 20
    neck = U(I(EL(80, y, 6, 15, 14), B(0, 0, 80, y)), I(EL(80, y, 3, 12, 14), B(80, 0, 200, y)))
    head = P((hx - 9, hy + 6), (hx - 9, hy - 2), (hx - 4, hy - 7), (hx + 6, hy - 5.5), (hx + 9, hy - 1), (hx + 4, hy + 1.2), (hx + 7, hy + 3.4), (hx - 2, hy + 4))
    body = U(head, P((hx - 9, hy + 2), (hx - 3, hy + 3), (hx - 2, y), (hx - 10, y)))
    path(body, G[0])
    path(body.intersection(B(hx - 5, hy - 1, 30, 40)), G[1], False)
    path(P((hx - 4, hy - 7), (hx - 2, hy - 13), (hx, hy - 6.4)), "#e4572e")
    path(P((hx - 8, hy - 3), (hx - 9, hy - 10), (hx - 5, hy - 5.4)), "#e4572e")
    path(NG(hx + 1.6, hy - 2.6, 1.3, 6), "#f2d27a", False)
    path(NG(hx + 1.9, hy - 2.6, .55, 5), INK, False)
    out.append(f'<path d="M{hx + 8.6} {hy - .6}l3 -1.4M{hx + 8.6} {hy - .6}l3 1" stroke="#b8443c" stroke-width=".8" fill="none" stroke-linecap="round"/>')
    for x0 in (8, 30, 52, 72, 90):
        out.append(f'<path d="M{x0 - 7} {y + .6}q3.5 -2 7 0t7 0" fill="none" stroke="#e6f2f8" stroke-width="1.1" stroke-linecap="round"/>')
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 42" width="100" height="42">' + "".join(out) + "</svg>\n"
