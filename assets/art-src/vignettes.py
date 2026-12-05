"""One big illustration per map region (#rv-<terrain>-<n>), the lost-tribe token (#mk-tribe-1/2)
and a big glowing magic crystal (#mk-magic-big). 64x64, same low-poly layer system as the portraits."""
import math
from shapely import affinity
from geo import P, L, B, U, D, I, star
from portraits import Pt, O, right, below, mir, ln, INK, GOLD, STEEL, LEATHER, BONE
from colourart import NG, EL, WOOD, PARCH, WAX, GREEN, WATER

ROCK = ("#c9c2b6", "#8f887d", "#6a645b")
SNOW = ("#fbf8f0", "#dcdde2", "#b4b8c0")
GRASS = ("#b4c674", "#8fa356", "#6b7e3c")
SWAMPW = ("#6f9488", "#4f6c63", "#3b544c")


def ground(p, cx=32, y=57, rx=26, ry=4.6, col=None):
    p.s(EL(cx, y, rx, ry, 16), col or "#00000022")


def pine(p, x, y, s, tones=(("#5c9150", "#3c6b38", "#2c5228"))):
    p.tone(B(x - .12 * s, y - .25 * s, .24 * s, .28 * s), WOOD, rx=x)
    for top, bot, w in ((-1.0, -.42, .36), (-.74, -.12, .48), (-.48, .02, .6)):
        p.tone(P((x, y + top * s), (x + w * s, y + bot * s - .25 * s), (x - w * s, y + bot * s - .25 * s)), tones, rx=x, slant=0)


def oak(p, x, y, s, tones=("#86b56a", "#5d8f4c", "#456b38")):
    p.tone(P((x - .09 * s, y), (x + .09 * s, y), (x + .07 * s, y - .4 * s), (x - .07 * s, y - .4 * s)), WOOD, rx=x)
    can = U(NG(x, y - .72 * s, .4 * s, 9), NG(x - .3 * s, y - .5 * s, .27 * s, 8), NG(x + .3 * s, y - .5 * s, .27 * s, 8))
    p.tone(can, tones, rx=x + .08 * s, by=y - .42 * s, slant=0)
    p.s(NG(x - .14 * s, y - .86 * s, .1 * s, 6), "#b2d98f")


# ---------------------------------------------------------------- mountain: always ONE mountain
def mountain(v):
    p = Pt(); ground(p, rx=29)
    if v == 1:
        tip = (31, 5); base = [(3, 57), (61, 57)]
        body = P((3, 57), (18, 30), (24, 26), (31, 5), (40, 20), (47, 30), (61, 57))
    elif v == 2:
        tip = (36, 6)
        body = P((2, 57), (14, 34), (21, 22), (27, 26), (36, 6), (46, 24), (52, 36), (62, 57))
    else:
        tip = (30, 9)
        body = P((4, 57), (12, 40), (20, 30), (30, 9), (37, 18), (42, 16), (50, 32), (60, 57))
    p.f(body, ROCK[0])
    shadow = I(body, P((tip[0], 0), (70, 0), (70, 70), (tip[0] + 6, 70)))
    p.s(shadow, ROCK[1])
    p.s(I(body, B(0, 48, 64, 20)), ROCK[2])
    cap = I(body, P((0, 0), (64, 0), (64, tip[1] + 13), (tip[0] + 6, tip[1] + 10), (tip[0] + 2, tip[1] + 15), (tip[0] - 3, tip[1] + 11),
                    (tip[0] - 8, tip[1] + 16), (0, tip[1] + 13)))
    p.f(cap, SNOW[0]); p.s(I(cap, P((tip[0], 0), (70, 0), (70, 70), (tip[0] + 4, 70))), SNOW[1])
    for a, b in (((tip[0] - 12, 36), (tip[0] - 6, 46)), ((tip[0] + 8, 32), (tip[0] + 14, 44)), ((tip[0] - 3, 26), (tip[0] + 1, 34))):
        p.c(ln([a, b], .7), ROCK[2])
    if v == 3:
        pine(p, 10, 57, 12); pine(p, 16, 58, 10)
    if v == 2:
        p.tone(P((44, 57), (48, 50), (53, 52), (56, 57)), ROCK)
    return p


# ---------------------------------------------------------------- hills: one big rolling hill
def hill(v):
    p = Pt(); ground(p, rx=30)
    pts = [(2 + 60 * k / 20, 57 - (30 if v != 3 else 24) * math.sin(math.pi * k / 20) ** 1.1) for k in range(21)]
    if v == 3:
        pts = [(2 + 60 * k / 24, 57 - (22 * math.sin(math.pi * k / 12) ** 1.4 if k <= 12 else 16 * math.sin(math.pi * (k - 12) / 12) ** 1.4) - 2) for k in range(25)]
    body = P(*(pts + [(62, 57.5), (2, 57.5)]))
    p.tone(body, GRASS, rx=34, by=52, slant=-4)
    for k in range(4):
        x = 36 + k * 5
        top = max(y for xx, y in pts if abs(xx - x) < 2.6) if v != 3 else 40
        p.c(ln([(x, 57 - (57 - top) * .62), (x - 3, 55)], .6), GRASS[2])
    path = [(22, 58), (26, 50), (22, 42), (27, 34)] if v != 3 else [(20, 58), (23, 48), (19, 40)]
    p.f(L(path, 3), "#d9c49a")
    if v == 2:
        oak(p, 40, 30, 20)
    if v == 3:
        for x, y in ((40, 47), (45, 49)):
            p.f(U(NG(x, y, 2.6, 8), NG(x + 2, y - .8, 2, 7)), "#fbf7ec")
            p.a(NG(x - 2.4, y, 1, 6), INK)
    if v == 1:
        for x, y in ((16, 38), (44, 40)):
            p.c(ln([(x - 1.4, y), (x - .6, y - 2), (x, y), (x + .6, y - 2.2), (x + 1.4, y)], .6), GRASS[2])
    return p


# ---------------------------------------------------------------- forest: one copse
def forest(v):
    p = Pt(); ground(p, rx=28)
    if v == 1:
        for x, y, s in ((20, 50, 26), (44, 50, 26), (32, 54, 32), (12, 58, 18), (52, 58, 18)):
            pine(p, x, y, s)
    elif v == 2:
        oak(p, 32, 52, 46)
        oak(p, 12, 58, 24, ("#9ac478", "#6f9a58", "#527a40")); pine(p, 52, 59, 20)
    else:
        oak(p, 18, 52, 32); pine(p, 40, 50, 30); oak(p, 50, 58, 22, ("#9ac478", "#6f9a58", "#527a40")); pine(p, 28, 59, 20)
    return p


# ---------------------------------------------------------------- farmland: one farm scene
def farmland(v):
    p = Pt(); ground(p, rx=28)
    field = P((4, 57), (12, 44), (52, 44), (60, 57))
    p.tone(field, ("#ecd27a", "#d4b04e", "#a7822a"), rx=40)
    for k in range(1, 6):
        x0 = 4 + 56 * k / 6; x1 = 12 + 40 * k / 6
        p.c(ln([(x0, 57), (x1, 44)], .6), "#a7822a")
    if v == 1:
        x, y = 34, 46
        tw = P((x - 6, y), (x + 6, y), (x + 4, y - 22), (x - 4, y - 22))
        p.tone(tw, PARCH, rx=x + 1)
        p.f(P((x - 2, y), (x + 2, y), (x + 2, y - 6), (x - 2, y - 6)), WOOD[2])
        p.tone(P((x - 5.4, y - 21), (x + 5.4, y - 21), (x, y - 28)), WAX, rx=x)
        hub = (x, y - 22)
        for a in (40, 130, 220, 310):
            ra = math.radians(a); dx, dy = math.cos(ra), math.sin(ra); nx, ny = -dy, dx
            p0 = (hub[0] + dx * 2, hub[1] + dy * 2); p1 = (hub[0] + dx * 17, hub[1] + dy * 17)
            p.f(P(p0, p1, (p1[0] + nx * 5, p1[1] + ny * 5), (p0[0] + nx * 2.6, p0[1] + ny * 2.6)), "#f6edd6")
        p.f(O(hub[0], hub[1], 2), WOOD[2])
    elif v == 2:
        for x, y, s in ((18, 52, 1), (32, 48, 1.15), (46, 52, 1)):
            st = P((x - 5 * s, y), (x + 5 * s, y), (x + 2 * s, y - 13 * s), (x, y - 15 * s), (x - 2 * s, y - 13 * s))
            p.tone(st, ("#f2d27a", "#d6ac48", "#a37a26"), rx=x)
            p.f(P((x - 3.4 * s, y - 7 * s), (x + 3.4 * s, y - 7 * s), (x + 3.4 * s, y - 5.6 * s), (x - 3.4 * s, y - 5.6 * s)), WAX[1])
    else:
        hs = U(I(EL(22, 46, 10, 16, 14), B(0, 0, 64, 46)), EL(22, 46, 10.6, 3, 12))
        p.tone(hs, ("#f2d27a", "#d6ac48", "#a37a26"), rx=23)
        for y in (36, 41):
            p.c(ln([(15, y), (29, y - 1)], .6), "#a37a26")
        for x in (38, 46, 54):
            p.tone(B(x - .9, 40, 1.8, 10), WOOD)
        p.f(B(36, 42, 20, 1.6), WOOD[0]); p.f(B(36, 46, 20, 1.6), WOOD[0])
    return p


# ---------------------------------------------------------------- swamp: one boggy pond
def swamp(v):
    p = Pt(); ground(p, rx=29)
    bank = EL(32, 50, 28, 9, 18)
    p.tone(bank, ("#8f9a5c", "#6f7f55", "#51603c"), rx=40)
    pond = EL(32, 51, 21, 6, 16)
    p.tone(pond, SWAMPW, by=52)
    p.c(ln([(22, 50), (30, 50)], .6), "#a3c4b8"); p.c(ln([(36, 53), (42, 53)], .6), "#a3c4b8")
    def cattail(x, y, h, lean=0):
        p.f(L([(x, y), (x + lean, y - h)], 1.3), "#465c26")
        p.tone(affinity.rotate(EL(x + lean * .9, y - h * .82, 1.8, 4.4, 10), lean * -4, origin=(x + lean, y - h * .8)), LEATHER, rx=x + lean + .4)
    if v == 1:
        p.f(L([(46, 48), (46, 22)], 3), "#6b5e54")
        p.f(L([(46, 34), (38, 24), (36, 18)], 1.8), "#6b5e54"); p.f(L([(46, 30), (54, 22)], 1.6), "#6b5e54"); p.f(L([(46, 22), (48, 14)], 1.4), "#6b5e54")
        cattail(14, 50, 20, -2); cattail(18, 50, 24, 1)
    elif v == 2:
        cattail(12, 50, 22, -1); cattail(16, 50, 26, 1); cattail(50, 50, 22, 2)
        for x, y in ((28, 52), (37, 50)):
            p.f(D(NG(x, y, 3, 10), P((x, y), (x + 4, y - 1.6), (x + 4, y + .6))), "#6f9a4a")
        p.a(NG(36.4, 49.4, 1.2, 6), "#f2a7b8")
        for x, y in ((24, 30), (40, 24)):
            p.s(NG(x, y, 4, 10), "#e8f5a066"); p.a(NG(x, y, 1.6, 8), "#f6ffd0")
    else:
        roots = U(*[L([(38, 40), (38 + dx, 50)], 1.4) for dx in (-6, -2, 3, 7)], L([(38, 40), (38, 24)], 3))
        p.tone(roots, ("#7a6a5a", "#5c5048", "#403830"), rx=38.6)
        p.tone(U(NG(38, 20, 8, 9), NG(31, 24, 5, 8), NG(45, 24, 5, 8)), ("#7d8f4c", "#5c6e38", "#465428"), rx=39, by=24)
        cattail(14, 50, 20, -1); cattail(19, 51, 16, 1)
    return p


# ---------------------------------------------------------------- lake (water regions can't be held)
def water(v):
    p = Pt()
    def wv(x, y, s=1):
        p.a(L([(x - 5 * s, y), (x - 2.6 * s, y - 2.2 * s), (x, y - .3 * s), (x + 2.4 * s, y - 2.4 * s), (x + 5 * s, y)], 1.4), "#e6f2f8")
    for x, y in ((14, 46), (30, 52), (46, 46), (22, 38), (40, 58)):
        wv(x, y)
    if v == 1:
        fish = U(EL(32, 26, 9, 4, 12, ), P((40, 26), (47, 20), (46, 32)))
        fish = affinity.rotate(fish, -25, origin=(32, 26))
        p.tone(fish, ("#f2a03a", "#e4572e", "#b8401f"), by=27)
        p.a(NG(26.4, 27.8, 1, 6), INK)
        for x, y in ((22, 38), (20, 34)):
            p.a(NG(x, y, 1.1, 6), "#e6f2f8")
    elif v == 2:
        isl = EL(32, 40, 14, 5, 14)
        p.tone(isl, ("#d9c49a", "#b89a64", "#8a6a3a"), by=41)
        oak(p, 32, 40, 22)
        p.f(L([(22, 40), (21, 30)], 1), "#465c26"); p.f(L([(42, 40), (44, 31)], 1), "#465c26")
    else:
        hull = P((18, 36), (46, 36), (42, 43), (22, 43))
        p.tone(hull, WOOD, rx=34, by=40)
        p.f(L([(28, 34), (14, 46)], 1.2), WOOD[2]); p.f(L([(36, 34), (50, 46)], 1.2), WOOD[2])
        p.tone(O(32, 30, 4), ("#f2cfa6", "#dcaa80", "#b78158"))
        p.tone(P((28, 34), (36, 34), (35, 38), (29, 38)), WAX)
        p.tone(P((27, 28), (37, 28), (36, 26), (32, 24), (28, 26)), GREEN)
    return p


# ---------------------------------------------------------------- lost tribe token (character on a stone disc)
def tribe(v):
    p = Pt()
    SKIN = ("#c98f5e", "#a8724a", "#7c5234") if v == 1 else ("#b07a4e", "#8f5e3a", "#664028")
    disc = NG(32, 32, 30, 20)
    p.tone(disc, ("#8a6a4a", "#6b4f34", "#4e3824"), rx=40, by=52)
    for k in range(20):
        a = math.radians(18 * k)
        p.a(NG(32 + 27.4 * math.cos(a), 32 + 27.4 * math.sin(a), .9, 6), "#e8d6a8")
    inner = NG(32, 32, 24, 20)
    p.tone(inner, ("#e4b47a", "#d09a5c", "#a8743c"), rx=40)
    # spear behind
    p.tone(L([(47, 58), (49, 10)], 1.8, "flat"), WOOD, rx=48)
    p.tone(P((49, 4), (51.6, 11), (49, 13), (46.6, 11)), ("#e8e2d4", "#b8b2a4", "#8a8478"), rx=49)
    p.f(P((46.6, 13.4), (51, 13.4), (50.6, 16), (47, 16)), WAX[1])
    p.a(L([(50.6, 15), (54.6, 20)], .9), "#3f9e8a")
    clip = NG(32, 32, 23.4, 20)
    body = I(P((14, 64), (16, 50), (24, 44.5), (40, 44.5), (48, 50), (50, 64)), clip)
    p.tone(body, ("#b46a3c", "#8f4f2a", "#6a381c"), rx=37)
    for x in range(20, 46, 4):
        p.c(ln([(x, 48.5), (x + 2, 50.5), (x + 4, 48.5)], .7), "#f2d27a")
    p.tone(B(28.4, 37, 7.2, 9), (SKIN[1], SKIN[2], SKIN[2]))
    for k in range(7):
        t = k / 6
        p.a(P((24.6 + 14.8 * t - .7, 45.2 + 2.4 * math.sin(math.pi * t)), (24.6 + 14.8 * t + .7, 45.2 + 2.4 * math.sin(math.pi * t)),
              (24.6 + 14.8 * t, 48.4 + 2.4 * math.sin(math.pi * t))), BONE[0])
    if v == 1:
        # head with a carved, painted wooden mask
        p.tone(P((24, 26), (26, 17), (32, 14), (38, 17), (40, 26), (38, 36), (32, 40), (26, 36)), SKIN, rx=35)
        mask = P((25, 22), (39, 22), (38.6, 33), (35, 38.6), (29, 38.6), (25.4, 33))
        p.tone(mask, ("#e9d2a8", "#c9ad7c", "#9e8458"), rx=33)
        p.c(P((27, 26.6), (30.6, 25.6), (30.4, 28.2), (27.4, 28.6)), INK); p.c(P((37, 26.6), (33.4, 25.6), (33.6, 28.2), (36.6, 28.6)), INK)
        p.s(L([(26, 31), (29, 32.6)], 1), "#b8443c"); p.s(L([(38, 31), (35, 32.6)], 1), "#b8443c")
        p.s(L([(32, 22.6), (32, 30)], 1), "#3f9e8a")
        p.c(P((29.4, 34.6), (34.6, 34.6), (33.6, 36.4), (30.4, 36.4)), INK)
        for x in (30.6, 32, 33.4):
            p.a(B(x - .3, 34.6, .6, 1.2), "#f6eedb")
        # leaf crown
        for k, (x, y, a) in enumerate(((22, 18, -50), (25, 13, -30), (29, 10, -12), (35, 10, 12), (39, 13, 30), (42, 18, 50))):
            leaf = affinity.rotate(P((x, y - 6), (x + 2, y - 1), (x, y + 2), (x - 2, y - 1)), a, origin=(x, y))
            p.tone(leaf, GREEN if k % 2 else ("#9cc274", "#7aa45a", "#557c3c"), rx=x)
        p.a(B(22, 20, 20, 2), WAX[1])
    else:
        # forest-folk: round carved mask, twig-antler crown, mossy hood
        hood = P((21, 24), (24, 15), (32, 12), (40, 15), (43, 24), (44, 40), (40, 43), (24, 43), (20, 40))
        p.tone(hood, ("#7d9a4a", "#5d7a34", "#465c26"), rx=38)
        for a2, b2 in (((25, 15), (20, 6)), ((22, 10), (17, 9)), ((39, 15), (44, 6)), ((42, 10), (47, 9)), ((21, 7.6), (21, 3.6)), ((43, 7.6), (43, 3.6))):
            p.f(L([a2, b2], 1.6), "#8a6a4a")
        mask = NG(32, 29, 9.4, 12)
        p.tone(mask, ("#d9b27a", "#b98f54", "#8f6a38"), rx=34)
        sp = [(32 + .3 * k * math.cos(k * .55), 29.6 + .3 * k * math.sin(k * .55)) for k in range(22)]
        p.c(L(sp, .7), "#8c2b2b")
        p.c(P((26.6, 25.6), (30, 25), (29.8, 27.6), (27, 27.8)), INK); p.c(P((37.4, 25.6), (34, 25), (34.2, 27.6), (37, 27.8)), INK)
        p.a(O(28.4, 26.4, .55), "#f2d27a"); p.a(O(35.6, 26.4, .55), "#f2d27a")
        p.c(P((29.2, 34), (34.8, 34), (33.6, 35.8), (30.4, 35.8)), INK)
        for x in (24.4, 39.6):
            leaf = P((x, 40), (x + 2, 44), (x, 47), (x - 2, 44))
            p.tone(leaf, GREEN, rx=x)
    return p


def magic_big():
    p = Pt(); MAG = ("#d6b4fa", "#9b5de5", "#6b3aab")
    p.s(NG(32, 34, 28, 20), "#c9a3f230")
    p.s(NG(32, 34, 20, 18), "#c9a3f240")
    p.tone(P((12, 60), (16, 50), (48, 50), (52, 60)), ("#a9a6a1", "#8d8a86", "#6b6864"), rx=38, by=56)
    for (x, top, w, a) in ((19, 26, 5, -20), (45, 28, 5, 18), (26, 16, 5.6, -8), (39, 18, 5.6, 8), (32, 4, 8, 0)):
        c = P((x, top), (x + w, top + 8), (x + w * .8, 54), (x - w * .8, 54), (x - w, top + 8))
        c = affinity.rotate(c, a, origin=(x, 54))
        p.tone(c, MAG, rx=x + (2 if a == 0 else 1), slant=0)
    p.a(star(50, 10, 5, 1.4), "#fffbe8"); p.a(star(12, 14, 3.6, 1), GOLD[0]); p.a(star(56, 34, 2.6, .8), GOLD[0])
    return p


FUNCS = {"mountain": mountain, "hill": hill, "forest": forest, "farmland": farmland, "swamp": swamp, "water": water}
