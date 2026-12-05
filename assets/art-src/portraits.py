"""Small Realms race portraits: chunky low-poly, faceted, flat 3-tone shading, heavy ink outline.
64x64 grid. Each portrait is an ordered list of layers (kind, geometry, colour).
kinds: fill  = coloured shape, ink-stroked; in mono it is laid over with a hairline gap
       shade = flat shading facet; ignored in mono
       cut   = dark/feature shape; in mono it is XOR'd (a hole on the figure, solid off it)
       add   = small light detail; in mono it is unioned
"""
import math
from shapely.geometry import Polygon
from shapely import affinity
from geo import P, L, B, U, D, I, E, star, to_d

INK = "#2b1d12"
GOLD = ("#f2d27a", "#c8962c", "#94691c")
STEEL = ("#c3c7cc", "#959ba2", "#6c7279")
LEATHER = ("#8a5a36", "#6b4226", "#4a2c18")
BONE = ("#f1e8cf", "#d2c5a2", "#a3967a")
SCLERA = "#f6eedb"


def O(x, y, r, rot=22.5):
    """Low-poly 'circle' (octagon)."""
    return Polygon([(x + r * math.cos(math.radians(rot + 45 * k)), y + r * math.sin(math.radians(rot + 45 * k)))
                    for k in range(8)])


def headpoly(cx, top, w, h, jaw=.74, chin=.34, temple=.3, cheek=.62):
    hw = w / 2
    return P((cx - hw * .78, top), (cx + hw * .78, top), (cx + hw, top + h * temple), (cx + hw, top + h * cheek),
             (cx + hw * jaw, top + h * .88), (cx + hw * chin, top + h), (cx - hw * chin, top + h),
             (cx - hw * jaw, top + h * .88), (cx - hw, top + h * cheek), (cx - hw, top + h * temple))


def right(g, x, slant=3):
    return I(g, P((x, -20), (90, -20), (90, 90), (x - slant, 90)))


def below(g, y):
    return I(g, B(-20, y, 120, 120))


def mir(g, cx=32):
    return affinity.scale(g, -1, 1, origin=(cx, 0))


class Pt:
    def __init__(self):
        self.L = []

    def f(self, g, c):
        self.L.append(("fill", g, c)); return g

    def s(self, g, c):
        if g is not None and not g.is_empty:
            self.L.append(("shade", g, c))

    def c(self, g, c=INK):
        self.L.append(("cut", g, c))

    def a(self, g, c):
        self.L.append(("add", g, c))

    def tone(self, g, t, rx=None, by=None, slant=3):
        """Fill with light tone, right-hand facet in mid tone, underside in dark tone."""
        self.f(g, t[0])
        if rx is not None:
            self.s(right(g, rx, slant), t[1])
        if by is not None:
            self.s(below(g, by), t[2])
        return g

    def both(self, g, t, **kw):
        self.tone(g, t, **kw)
        self.tone(mir(g), t, **kw)

    def eye(self, x, y, w=3.2, h=2.6, rot=0, sclera=SCLERA, look=0.3):
        sc = P((x - w / 2, y - h / 2 + .3), (x - w / 4, y - h / 2), (x + w / 2, y - h / 2 + .2), (x + w / 2, y + h / 2 - .3),
               (x + w / 4, y + h / 2), (x - w / 2, y + h / 2))
        pu = B(x - w * .22 + look, y - h * .38, w * .44, h * .76)
        if rot:
            sc = affinity.rotate(sc, rot, origin=(x, y)); pu = affinity.rotate(pu, rot, origin=(x, y))
        self.c(sc, sclera)
        self.a(pu, INK)
        self.s(B(x - w * .22 + look + .15, y - h * .3, .6, .6), "#ffffff")


def ln(pts, w=.9):
    return L(pts, w)


# ---------------------------------------------------------------- races
def humans():
    p = Pt(); SK = ("#f2cfa6", "#dcaa80", "#b78158"); HAIR = ("#8a5530", "#6b3f22", "#4a2a16")
    RED = ("#b8443c", "#8c2b2b", "#6a1f1f")
    sh = p.tone(P((5, 64), (8, 54), (20, 48), (44, 48), (56, 54), (59, 64)), LEATHER, rx=40)
    p.c(ln([(32, 54), (32, 64)], .8))
    for y in (56, 59.5, 63):
        p.c(ln([(30, y - 1), (32, y), (34, y - 1)], .6))
    mail = p.tone(P((19, 48.5), (25, 44.5), (39, 44.5), (45, 48.5), (40, 53), (24, 53)), STEEL, rx=38)
    for i, x in enumerate(range(22, 44, 2)):
        for j, y in enumerate((47, 49.5)):
            p.s(O(x + (j % 2), y, .55), STEEL[2])
    p.tone(B(27, 37, 10, 9), SK[1:] + SK[2:])
    head = p.tone(headpoly(32, 15, 22, 27, jaw=.74, chin=.34), SK, rx=37)
    p.both(P((20.6, 25.5), (17.6, 24.6), (17.4, 31), (20.6, 33)), (SK[1], SK[2], SK[2]))
    p.both(P((21, 21), (25.5, 20), (24, 30.5), (21, 28.5)), HAIR)
    p.s(O(25.3, 34, 2.1), "#eaa18b"); p.s(O(38.7, 34, 2.1), "#d98f79")
    p.tone(P((31.5, 26.5), (34.8, 33.5), (31.4, 34.8), (29.4, 33.6)), (SK[1], SK[2], SK[2]), rx=33)
    p.eye(27, 28.4); p.eye(37, 28.4)
    p.c(P((23.6, 24.6), (29.8, 23.6), (29.8, 25.2), (24, 26.2)), HAIR[1])
    p.c(mir(P((23.6, 24.6), (29.8, 23.6), (29.8, 25.2), (24, 26.2))), HAIR[1])
    p.c(ln([(27.6, 37.6), (30.2, 38.9), (33.8, 38.9), (36.4, 37.4)], 1))
    hat = p.tone(P((13.5, 22.5), (50.5, 19), (47, 15.5), (38.5, 14), (34.5, 6.5), (27, 7.5), (21, 15), (16, 17)), RED, rx=36, slant=6)
    p.f(P((20.6, 17.4), (45.6, 15.6), (46, 18), (21, 19.8)), GOLD[1])
    fe = E(49, 9.5, 2.6, 9, 35, q=2)
    p.tone(fe, GOLD, rx=49.5)
    p.c(ln([(44.5, 16), (53.5, 3)], .6), GOLD[2])
    return p


def dwarves():
    p = Pt(); SK = ("#ecb88e", "#cc9068", "#9c6847"); BEARD = ("#e0823e", "#b85c24", "#843e16")
    BR = ("#f0c25a", "#c8962c", "#8f6418")
    p.tone(P((1, 64), (3, 52), (16, 45.5), (48, 45.5), (61, 52), (63, 64)), STEEL, rx=40, by=60)
    pa = P((2.5, 53), (15.5, 45.5), (21, 54), (8.5, 61))
    p.both(pa, STEEL, rx=None)
    for x, y in ((9, 53), (14, 50), (13, 57)):
        p.a(O(x, y, 1), GOLD[1]); p.a(mir(O(x, y, 1)), GOLD[1])
    p.tone(headpoly(32, 18, 24, 22, jaw=.9, chin=.6), SK, rx=37)
    p.eye(27, 28.6, w=3, h=2.2); p.eye(37, 28.6, w=3, h=2.2)
    beard = P((17.5, 30), (24, 35), (32, 37), (40, 35), (46.5, 30), (48.5, 40), (45, 50), (39, 57), (32, 63.5), (25, 57),
              (19, 50), (15.5, 40))
    p.tone(beard, BEARD, rx=36, by=53)
    for x0, x1 in ((24, 26), (29, 29.5), (35, 34.5), (40, 38)):
        p.c(ln([(x0, 42), (x1, 50)], .6), BEARD[2])
    p.f(P((27.5, 53.5), (36.5, 53.5), (36, 57), (28, 57)), GOLD[0])
    p.s(B(32, 53.5, 4.3, 3.5), GOLD[1])
    must = P((32, 34.6), (27, 33.6), (21, 37.6), (18.5, 42.5), (24, 39.8), (29, 39.2), (32, 38.4))
    p.tone(must, ("#f09a56", BEARD[0], BEARD[1]), by=39)
    p.tone(mir(must), ("#f09a56", BEARD[0], BEARD[1]), by=39)
    p.tone(O(32, 32, 3.6), SK, rx=33)
    p.s(O(30.8, 30.8, 1), "#f6cfaa")
    p.c(P((22.4, 26.6), (29.8, 25), (30.2, 27.2), (23, 28.8)), BEARD[1])
    p.c(mir(P((22.4, 26.6), (29.8, 25), (30.2, 27.2), (23, 28.8))), BEARD[1])
    dome = p.tone(P((17, 23), (19, 13.5), (25, 7.5), (39, 7.5), (45, 13.5), (47, 23)), BR, rx=37, slant=4)
    p.f(P((30.4, 7.2), (33.6, 7.2), (33.6, 22), (30.4, 22)), BR[0])
    p.tone(P((15, 21), (49, 21), (48.4, 25.6), (15.6, 25.6)), (BR[1], BR[2], BR[2]), rx=40)
    for x in (19, 25, 39, 45):
        p.a(O(x, 23.3, .9), BR[0])
    p.tone(P((30.6, 25), (33.4, 25), (33, 30.4), (31, 30.4)), BR, rx=32.4)
    return p


def elves():
    p = Pt(); SK = ("#f6e0c4", "#dfc09c", "#b99470"); HAIR = ("#f4d88a", "#d6ac48", "#a37a26")
    GR = ("#7fae68", "#5f8a4f", "#456b38")
    p.tone(P((18.5, 20), (23, 10), (32, 6.5), (41, 10), (45.5, 20), (47.5, 45), (42, 50), (22, 50), (16.5, 45)), HAIR, rx=40, by=44)
    p.tone(P((7, 64), (11, 53), (22, 47), (42, 47), (53, 53), (57, 64)), GR, rx=40)
    p.tone(P((21.5, 47), (26, 41.5), (32, 46), (38, 41.5), (42.5, 47), (32, 52.5)), (GR[1], GR[2], GR[2]))
    p.tone(P((32, 48), (34.8, 51.2), (32, 54.4), (29.2, 51.2)), GOLD, rx=32.2)
    p.tone(B(28, 37, 8, 10), (SK[1], SK[2], SK[2]))
    ear = P((22.2, 27), (6.5, 15.5), (10.5, 25), (21.6, 33.5))
    p.tone(ear, SK, by=29); p.s(P((20.4, 27.6), (11, 19), (13, 25), (20.4, 31)), SK[1])
    p.tone(mir(ear), SK, by=29); p.s(mir(P((20.4, 27.6), (11, 19), (13, 25), (20.4, 31))), SK[2])
    p.tone(headpoly(32, 15, 19.5, 27, jaw=.62, chin=.26), SK, rx=36)
    p.tone(P((21, 22.5), (23.5, 13), (32, 10.2), (40.5, 13), (43, 22.5), (39.5, 17.5), (33, 19), (27, 16.5), (24, 20.5)), HAIR, rx=38)
    p.f(P((22.3, 18.8), (41.7, 18.8), (41.7, 20.4), (22.3, 20.4)), GOLD[1])
    p.tone(P((32, 17), (34, 19.6), (32, 22.2), (30, 19.6)), ("#5fc46a", "#3fa34d", "#2a7a36"), rx=32.3)
    p.eye(27.6, 28, w=3.8, h=2, rot=-10, sclera="#eaf4e0"); p.eye(36.4, 28, w=3.8, h=2, rot=10, sclera="#eaf4e0")
    p.c(ln([(24.8, 25), (29.8, 24.2)], .7), HAIR[2]); p.c(ln([(39.2, 25), (34.2, 24.2)], .7), HAIR[2])
    p.tone(P((32, 26.5), (34.2, 33), (31.4, 33.8)), (SK[1], SK[2], SK[2]))
    p.c(ln([(29.4, 37), (32, 37.8), (34.6, 37)], .8))
    return p


def orcs():
    p = Pt(); SK = ("#9cc064", "#73994a", "#4f6e2f"); HAIR = ("#3e2c20", "#2b1d12", "#1c120b")
    p.tone(P((2, 64), (5, 52), (18, 45.5), (46, 45.5), (59, 52), (62, 64)), LEATHER, rx=42)
    p.f(P((21, 52.5), (51, 64), (44, 64), (19, 56)), LEATHER[2])
    p.tone(B(23, 35, 18, 12), (SK[1], SK[2], SK[2]))
    pad = p.tone(P((2, 54), (7, 45.5), (21, 44), (23, 53), (10, 60.5)), STEEL, rx=16, by=55)
    p.tone(P((7, 46), (8.5, 37.5), (12, 45.4)), STEEL, rx=9.5)
    p.tone(P((14, 45), (16.5, 36.5), (19, 44.6)), STEEL, rx=17)
    for x, y in ((8, 52), (18, 50)):
        p.a(O(x, y, .9), STEEL[0])
    ear = P((18.6, 22), (6.5, 16.5), (9.5, 23.5), (18.6, 29.5))
    p.tone(ear, SK, by=26); p.tone(mir(ear), SK, by=26)
    p.f(D(O(10, 27.4, 3.3), O(10, 27.4, 2.3)), GOLD[1])
    head = p.tone(headpoly(32, 12.5, 28, 31, jaw=.96, chin=.6), SK, rx=38, slant=4)
    p.tone(P((24.5, 14), (26, 7), (28, 10), (30, 2.5), (32, 8), (34, 1.5), (36, 8), (38, 3.5), (39.5, 14)), HAIR, rx=34)
    p.eye(25.6, 26.6, w=3.4, h=2.4, sclera="#f2d27a"); p.eye(38.4, 26.6, w=3.4, h=2.4, sclera="#f2d27a", look=-.3)
    brow = P((19.5, 21.6), (29.6, 24.4), (29.2, 26.4), (20, 24.2))
    p.f(brow, SK[2]); p.f(mir(brow), SK[2])
    p.tone(P((28.4, 27.6), (35.6, 27.6), (37.4, 33.6), (26.6, 33.6)), (SK[1], SK[2], SK[2]), rx=33)
    p.c(O(29.8, 32, .95)); p.c(O(34.2, 32, .95))
    p.c(P((22, 37), (42, 37), (40.4, 39.6), (23.6, 39.6)))
    tusk = P((23.6, 40.6), (25.4, 32.4), (27.6, 40.6))
    p.tone(tusk, BONE, rx=25.8); p.tone(mir(tusk), BONE, rx=38.6)
    p.c(ln([(38.5, 16.5), (44.5, 29)], 1.2), "#c4dc98")
    for t in (.25, .5, .75):
        x, y = 38.5 + 6 * t, 16.5 + 12.5 * t
        p.c(ln([(x - 1.4, y + .7), (x + 1.4, y - .7)], .5))
    return p


def giants():
    p = Pt(); SK = ("#d8ad86", "#b08562", "#845e40"); FUR = ("#a5845f", "#7d6043", "#5a422c")
    WOOD = ("#b07e4e", "#855936", "#5c3c22"); HAIR = ("#8a7a66", "#66584a", "#463c32")
    fur = P((0, 64), (0.5, 50), (5, 47.5), (8, 51), (12, 44.5), (16, 49), (20, 43.5), (26, 47.5), (32, 44.5), (38, 48),
            (44, 43.5), (48, 49), (52, 45), (56, 50), (60, 46.5), (63.5, 51), (63.5, 64))
    p.tone(fur, FUR, rx=40, by=58)
    for x, y in ((8, 56), (15, 53), (22, 58), (48, 55), (55, 59), (30, 55)):
        p.c(ln([(x, y), (x + 1.2, y + 3)], .6), FUR[2])
    p.tone(B(21, 35, 14, 11), (SK[1], SK[2], SK[2]))
    ear = P((16.2, 25), (13, 24), (13, 30.5), (16.2, 31.5))
    p.tone(ear, (SK[1], SK[2], SK[2])); p.tone(mir(ear, 28), (SK[1], SK[2], SK[2]))
    p.tone(headpoly(28, 12, 24, 28, jaw=.9, chin=.6), SK, rx=33)
    p.tone(P((16.5, 17), (17.5, 8.5), (21, 12), (23, 5.5), (26, 10), (29, 4.5), (31, 10), (34, 6.5), (35, 12), (38.5, 9.5),
             (39.5, 17.5), (28, 13)), HAIR, rx=33)
    p.f(P((18.6, 20.6), (37.4, 20.6), (36.6, 23.6), (28, 22.4), (19.4, 23.6)), HAIR[2])
    p.eye(23.4, 25.6, w=2.4, h=1.8); p.eye(32.6, 25.6, w=2.4, h=1.8)
    p.tone(P((25.6, 24.5), (30.4, 24.5), (32.6, 30.8), (30.8, 33.4), (25.2, 33.4), (23.4, 30.8)), (SK[1], SK[2], SK[2]), rx=29)
    for x, y in ((20, 34), (23, 36.5), (33, 36.5), (36, 34), (28, 39), (25, 39), (31, 39)):
        p.s(O(x, y, .45), SK[2])
    p.c(P((21, 35.2), (35, 34.6), (34, 37), (28, 38.4), (22, 37)))
    p.a(B(26.6, 35, 2.2, 2), BONE[0])
    club = U(L([(40.5, 64), (53, 21)], 4.6, "flat"), P((47.5, 18), (50.5, 6), (56.5, 2.5), (62, 7.5), (61.5, 17.5), (55, 24)))
    club = I(club, B(0, 0, 63.5, 64))
    p.tone(club, WOOD, rx=55, slant=5)
    for x, y in ((53, 9), (58.5, 11.5), (55, 17), (59.5, 4.5)):
        p.a(O(x, y, 1.2), STEEL[0])
    p.c(ln([(46, 44), (47.5, 41)], .6), WOOD[2]); p.c(ln([(48.6, 33), (49.4, 30.6)], .6), WOOD[2])
    return p


def halflings():
    p = Pt(); SK = ("#f4cba2", "#dba47a", "#b37c54"); HAIR = ("#9a6638", "#764a26", "#4f2f16")
    SHIRT = ("#f6edd6", "#dccca0", "#b8a57a"); VEST = ("#b8443c", "#8c2b2b", "#6a1f1f")
    p.tone(P((11, 64), (14, 55), (24, 49.5), (40, 49.5), (50, 55), (53, 64)), SHIRT, rx=40)
    vest = P((11, 64), (14, 55), (24, 49.5), (29.4, 52), (28.4, 64))
    p.tone(vest, VEST, by=60); p.tone(mir(vest), VEST, rx=38, by=60)
    p.a(O(26.6, 56.5, 1.05), GOLD[1]); p.a(O(26.6, 60.5, 1.05), GOLD[1])
    p.tone(B(28, 40, 8, 11), (SK[1], SK[2], SK[2]))
    ear = P((21.2, 28.5), (16.4, 23.5), (16.8, 31.5), (21.2, 34.5))
    p.tone(ear, SK, by=31); p.tone(mir(ear), SK, by=31)
    p.tone(headpoly(32, 19, 23, 25, jaw=.8, chin=.44), SK, rx=37)
    curls = [(20.6, 24.5), (20, 18.6), (23.8, 14), (29, 11.4), (35, 11.4), (40.2, 14), (44, 18.6), (43.4, 24.5),
             (26.4, 16.4), (32, 15.2), (37.6, 16.4)]
    for i, (x, y) in enumerate(curls):
        t = HAIR if i % 2 == 0 else (HAIR[1], HAIR[2], HAIR[2])
        p.tone(O(x, y, 3.5), t, by=y + 1.2)
    p.s(O(25.4, 35, 2.3), "#eea08a"); p.s(O(38.6, 35, 2.3), "#de9079")
    p.eye(27.4, 29.6, w=3, h=3.1); p.eye(36.6, 29.6, w=3, h=3.1)
    p.c(ln([(25.4, 25.8), (27.4, 25), (29.4, 25.8)], .8), HAIR[2]); p.c(ln([(34.6, 25.8), (36.6, 25), (38.6, 25.8)], .8), HAIR[2])
    p.tone(O(32, 33.4, 2.1), (SK[1], SK[2], SK[2]), rx=32.6)
    p.c(ln([(27.8, 37.6), (30, 39.5), (34, 39.5), (36.2, 37.6)], 1))
    p.f(L([(35.6, 38.8), (44, 41.2)], 1.4), "#5a3a22")
    p.tone(P((42.8, 37.2), (48, 37.2), (47.4, 43.4), (43.4, 43.4)), ("#7c5636", "#5a3a22", "#3e2716"), rx=46)
    for x, y, r in ((47.5, 33.5, 1.8), (50.5, 28.5, 2.4), (54.5, 22, 3)):
        p.f(O(x, y, r), "#d9d3c6")
    return p


def trolls():
    p = Pt(); SK = ("#93ad9f", "#6f8a7e", "#4f665d"); MOSS = ("#8aa652", "#66823a", "#465c26")
    SACK = ("#c2ac80", "#9c865c", "#74603e")
    p.tone(P((1, 64), (2, 50), (12, 41.5), (52, 41.5), (62, 50), (63, 64)), SK, rx=44, by=58)
    p.tone(P((10, 64), (14, 50), (50, 50), (54, 64)), SACK, rx=42)
    p.f(B(16, 54, 8, 6), SACK[2])
    for x in (17.5, 20, 22.5):
        p.c(ln([(x, 53.4), (x, 55)], .5))
    ear = P((18.6, 26), (3.5, 30.5), (8, 35), (18.6, 33.5))
    p.tone(ear, SK, by=32); p.tone(mir(ear), SK, by=32)
    p.tone(headpoly(32, 16, 28, 30, jaw=.88, chin=.55), SK, rx=38, slant=4)
    p.tone(P((19.5, 19.5), (21, 12), (25, 14), (27, 8.5), (31, 13), (34, 7.5), (37, 13), (41, 9.5), (44.5, 19), (32, 15.5)),
           MOSS, rx=35)
    for k in range(5):
        a = math.radians(-90 + 72 * k)
        p.a(O(40.5 + 1.6 * math.cos(a), 11.5 + 1.6 * math.sin(a), 1.2), "#f6eedb")
    p.a(O(40.5, 11.5, .9), GOLD[0])
    p.tone(P((19.5, 23.6), (44.5, 23.6), (43.4, 27.6), (20.6, 27.6)), (SK[1], SK[2], SK[2]), rx=40)
    p.eye(27.6, 29.6, w=2.2, h=1.9, look=.4); p.eye(36.4, 29.6, w=2.2, h=1.9, look=-.4)
    p.c(P((23.5, 42.4), (40.5, 41.8), (39.4, 44), (24.6, 44.4)))
    p.tone(P((25, 44), (26.4, 37.6), (28.2, 44)), BONE, rx=26.8)
    p.tone(P((36, 43.8), (37, 40.6), (38.4, 43.6)), BONE, rx=37.2)
    nose = P((29.4, 27), (34.6, 27), (38.8, 35.5), (37.4, 41), (31, 41.6), (27.4, 37.6))
    p.tone(nose, SK, rx=35, by=39.4)
    p.f(O(36.2, 35.4, 1.25), SK[2])
    return p


def skeletons():
    p = Pt(); RUST = ("#b67d52", "#8a5a34", "#5f3c20"); RED = ("#b8443c", "#8c2b2b", "#6a1f1f")
    tab = P((7, 64), (11, 53), (22, 47.5), (42, 47.5), (53, 53), (57, 64))
    p.tone(tab, RED, rx=40)
    p.c(P((17, 58), (20, 61.5), (15.5, 62.5)), "#3e1414"); p.c(P((46, 56), (48.5, 59.5), (44.5, 60)), "#3e1414")
    clav = P((13.5, 52), (27, 48.6), (27.4, 50.8), (14.4, 54.4))
    p.tone(clav, BONE, by=52); p.tone(mir(clav), BONE, by=52)
    p.tone(B(28.6, 38, 6.8, 10.5), (BONE[1], BONE[2], BONE[2]))
    p.c(ln([(28.6, 42), (35.4, 42)], .7)); p.c(ln([(28.6, 45.4), (35.4, 45.4)], .7))
    p.tone(P((22.8, 35.4), (41.2, 35.4), (40.2, 41), (36, 44.2), (28, 44.2), (23.8, 41)), BONE, rx=37, by=41.5)
    for x in (28.6, 32, 35.4):
        p.c(ln([(x, 35.6), (x, 38.2)], .7))
    skull = p.tone(headpoly(32, 10, 26.5, 24.5, jaw=.82, chin=.62), BONE, rx=38, slant=4)
    sock = P((22.4, 21.6), (29.6, 21), (30.2, 27.8), (24, 28.6))
    p.c(sock); p.c(mir(sock))
    p.a(O(26.6, 24.8, 1.15), GOLD[0]); p.a(O(37.4, 24.8, 1.15), GOLD[0])
    p.c(P((32, 27.4), (29.8, 32), (34.2, 32)))
    for x in (27.6, 30.4, 33.6, 36.4):
        p.c(ln([(x, 31.8), (x, 34.4)], .6))
    p.c(ln([(19.6, 15), (22.8, 18.6), (21.6, 21.4)], .6))
    helm = U(P((13, 14.5), (47.5, 10), (48.4, 13.6), (14, 18)), P((19, 14.4), (21, 5.5), (28, 2), (37.5, 2), (43, 6.5), (43, 12)))
    helm = affinity.rotate(helm, -9, origin=(31, 10))
    p.tone(helm, RUST, rx=36, slant=4)
    p.c(ln([(28.6, 2.6), (31, 5.6), (33.4, 2.6)], .8), RUST[2])
    for x, y in ((18, 15), (26, 13.6), (36, 12)):
        p.a(O(x, y, .8), RUST[0])
    return p


def ratmen():
    p = Pt(); FUR = ("#a8988a", "#837466", "#5e5248"); HOOD = ("#7d5c3e", "#5e4430", "#3e2c1e")
    PINK = ("#efaaa6", "#d08482", "#a8605e")
    p.tone(P((3, 64), (7, 52), (20, 45.5), (44, 45.5), (57, 52), (61, 64)), HOOD, rx=42)
    hood = P((13.5, 41), (14.5, 22), (21, 10.5), (32, 6.5), (43, 10.5), (49.5, 22), (50.5, 41), (44, 47.5), (20, 47.5))
    p.tone(hood, HOOD, rx=40, slant=5)
    p.c(P((18.8, 44.6), (19.4, 25), (24, 15.6), (32, 12.6), (40, 15.6), (44.6, 25), (45.2, 44.6)), "#22170e")
    for cx in (19.5, 44.5):
        p.tone(O(cx, 13.5, 5.6), FUR, by=16)
        p.s(O(cx, 13.5, 3.1), PINK[0] if cx < 32 else PINK[1])
    p.f(D(O(48.6, 17.6, 1.8), O(48.6, 17.6, 1)), GOLD[1])
    face = P((21.6, 21.5), (42.4, 21.5), (45.4, 29), (38.2, 41), (34.2, 46), (29.8, 46), (25.8, 41), (18.6, 29))
    p.tone(face, FUR, rx=36)
    p.s(P((27, 33), (37, 33), (35, 42), (32, 45), (29, 42)), "#c6b8aa")
    p.eye(26.4, 28.6, w=2.8, h=2.8, sclera="#c2453c"); p.eye(37.6, 28.6, w=2.8, h=2.8, sclera="#c2453c", look=-.3)
    p.c(ln([(23.6, 24.4), (28.8, 25.8)], .9)); p.c(ln([(40.4, 24.4), (35.2, 25.8)], .9))
    for (a, b) in (((28.4, 39.6), (16, 36.4)), ((28.6, 41.4), (16.6, 43.4)), ((35.6, 39.6), (48, 36.4)), ((35.4, 41.4), (47.4, 43.4))):
        p.a(L([a, b], .55), "#efe2c2")
    p.a(B(30.3, 46.2, 1.6, 3), BONE[0]); p.a(B(32.1, 46.2, 1.6, 3), BONE[0])
    p.tone(O(32, 44.6, 2.3), PINK, rx=32.4)
    return p


def tritons():
    p = Pt(); SK = ("#86cbc5", "#5ea7a3", "#41807d"); FIN = ("#64a0c4", "#4f86a8", "#376683")
    CORAL = ("#f4ae94", "#dc8a6e", "#b2644c")
    p.tone(P((7, 64), (10.5, 54), (22, 47.5), (42, 47.5), (53.5, 54), (57, 64)), SK, rx=40)
    for x, y in ((24, 57), (28, 60), (36, 57), (40, 60), (32, 62)):
        p.s(D(O(x, y, 2), O(x, y + 1, 2)), SK[2])
    shell = P((3, 62.5), (4, 54), (8.5, 49.5), (14, 48.5), (19.5, 50.5), (21.5, 56), (19.5, 62.5))
    for sh in (shell, mir(shell)):
        p.tone(sh, CORAL, by=59)
    for x in (6, 9.5, 13, 16.5):
        p.c(ln([(12.2, 61.5), (x, 51)], .55), CORAL[2]); p.c(mir(ln([(12.2, 61.5), (x, 51)], .55)), CORAL[2])
    p.tone(B(27, 37.5, 10, 11), (SK[1], SK[2], SK[2]))
    for k in range(7):
        t = k / 6
        x = 23.5 + 17 * t; y = 49 + 4 * math.sin(math.pi * t)
        p.a(O(x, y, 1.35), "#f6eedb")
    gill = P((20.4, 23.5), (11, 18.5), (8.5, 24), (11, 29.5), (8.5, 35), (20.4, 33.5))
    for g in (gill, mir(gill)):
        p.tone(g, FIN, by=31)
    for y in (21, 26.5, 32):
        p.c(ln([(19.6, 28.5), (11, y)], .5), FIN[2]); p.c(mir(ln([(19.6, 28.5), (11, y)], .5)), FIN[2])
    p.tone(headpoly(32, 16, 23, 27), SK, rx=37)
    crest = P((19.5, 19.5), (16.5, 8), (22, 12), (25, 2.5), (28.6, 10), (32, .8), (35.4, 10), (39, 2.5), (42, 12), (47.5, 8),
              (44.5, 19.5), (32, 16.5))
    p.tone(crest, FIN, rx=36, slant=4)
    for tip in ((17, 8.6), (25, 3.4), (32, 1.8), (39, 3.4), (47, 8.6)):
        p.c(ln([(32, 17), tip], .5), FIN[2])
    p.f(P((20.8, 18.8), (43.2, 18.8), (43.2, 20.8), (20.8, 20.8)), GOLD[1])
    p.a(O(32, 19.8, 1.8), "#f6eedb")
    p.eye(27, 28.2, w=3.8, h=3.4); p.eye(37, 28.2, w=3.8, h=3.4)
    p.tone(P((32, 29), (33.8, 33.2), (31, 33.6)), (SK[1], SK[2], SK[2]))
    p.c(ln([(28.4, 37), (32, 38.7), (35.6, 37)], .9))
    for y in (33, 35.4):
        p.c(ln([(21.8, y), (24, y + 1)], .5), SK[2]); p.c(ln([(42.2, y), (40, y + 1)], .5), SK[2])
    return p


def wizards():
    p = Pt(); SK = ("#f0c9a2", "#d6a27a", "#ad7a54"); ROBE = ("#5468ab", "#3c4f8a", "#2a3866")
    WH = ("#f2efe8", "#cfc9bd", "#a39d91")
    p.tone(P((5, 64), (9, 52), (22, 45.5), (42, 45.5), (55, 52), (59, 64)), ROBE, rx=40)
    for x, y, r in ((13.5, 58, 2.2), (50, 55.5, 1.8), (54, 62, 1.5)):
        p.s(star(x, y, r, r * .38), GOLD[0])
    p.tone(headpoly(32, 22, 19, 20, jaw=.8, chin=.5), SK, rx=35)
    beard = P((20.5, 32), (26, 35), (32, 36), (38, 35), (43.5, 32), (44.5, 40), (41.5, 50), (37, 57), (32, 64), (27, 57),
              (22.5, 50), (19.5, 40))
    p.tone(beard, WH, rx=34, by=54)
    for a, b in (((26, 43), (28, 53)), ((38, 43), (36, 53)), ((32, 46), (32, 58))):
        p.c(ln([a, b], .6), WH[2])
    must = P((32, 35.6), (27, 34.6), (21.5, 38.4), (21, 41.6), (26, 39.6), (32, 39))
    p.tone(must, WH, by=39); p.tone(mir(must), WH, by=39)
    p.tone(P((31, 27.8), (33, 27.8), (35.4, 35.6), (32, 37.6), (29.8, 35.6)), (SK[1], SK[2], SK[2]), rx=33)
    p.eye(27.2, 30.2, w=2.6, h=2); p.eye(36.8, 30.2, w=2.6, h=2, look=-.3)
    brow = P((19, 27.2), (29.6, 26.4), (29.2, 28.6), (22, 29.6), (17.4, 29.6))
    p.tone(brow, WH, by=28.6); p.tone(mir(brow), WH, by=28.6)
    for cx in (27.2, 36.8):
        p.a(D(I(O(cx, 30.6, 3.3), B(0, 30, 64, 10)), O(cx, 30.6, 2.5)), GOLD[1])
    p.a(L([(30.4, 30.6), (33.6, 30.6)], .55), GOLD[1])
    p.tone(P((18, 21), (46, 20), (38, 3)), ROBE, rx=36, slant=4)
    p.tone(P((37.4, 3.6), (47, 1.2), (52, 7), (46, 5.6), (40.6, 7.4)), ROBE, rx=46)
    p.f(P((18.6, 17.6), (45, 16.6), (45.6, 19.6), (18.2, 20.6)), GOLD[1])
    p.tone(P((8, 23.5), (14, 20.5), (32, 19), (50, 18), (56, 21), (50, 24), (32, 25.2), (14, 25.2)), (ROBE[1], ROBE[2], ROBE[2]), rx=44)
    p.a(star(30, 12.5, 2.3, .9), GOLD[0]); p.a(star(37.4, 9, 1.6, .6), GOLD[0])
    return p


def ghouls():
    p = Pt(); CL = ("#787a66", "#5c5e4e", "#404236"); SK = ("#c2cdaa", "#98a681", "#6c7a59")
    cloak = P((1.5, 64), (3.5, 46), (10, 30), (13.5, 16), (22, 6.5), (32, 3.5), (42, 6.5), (50.5, 16), (54, 30), (60.5, 46), (62.5, 64))
    cloak = D(cloak, P((1, 50), (6, 53), (1, 56)), P((63, 48), (58, 51.5), (63, 55)), P((9, 64), (12, 59), (15, 64)))
    p.tone(cloak, CL, rx=41, slant=6)
    for a, b in (((12, 34), (10, 44)), ((52, 34), (54, 44)), ((20, 8.5), (15, 18))):
        p.c(ln([a, b], .6), CL[2])
    p.c(P((18, 42), (18.5, 23.5), (23, 14.5), (32, 10.5), (41, 14.5), (45.5, 23.5), (46, 42), (40, 47), (24, 47)), "#1a120b")
    p.tone(headpoly(32, 16, 18, 28, jaw=.64, chin=.3), SK, rx=35)
    hol = P((23.4, 30.6), (27, 32.6), (25.4, 38.4))
    p.s(hol, SK[2]); p.s(mir(hol), SK[2])
    sock = P((24.4, 24.8), (30, 24.2), (29.6, 29), (25, 29.2))
    p.c(sock, "#1a120b"); p.c(mir(sock), "#1a120b")
    p.a(O(27.4, 26.8, 1.55), GOLD[0]); p.a(O(36.6, 26.8, 1.55), GOLD[0])
    p.s(O(27.4, 26.8, .6), "#fffbe8"); p.s(O(36.6, 26.8, .6), "#fffbe8")
    p.c(ln([(31, 31), (30.6, 33.2)], .7)); p.c(ln([(33, 31), (33.4, 33.2)], .7))
    p.c(ln([(27, 38.6), (37, 38.6)], .8))
    for x in (28.6, 31, 33.4, 35.8):
        p.c(ln([(x, 37), (x, 40.2)], .55))
    hand = U(P((10.5, 59), (19.5, 55.5), (22.5, 62), (13, 64)))
    fingers = [P((11, 59), (9.6, 50.5), (11.8, 49.8), (13.6, 58)), P((15, 57.6), (15, 48.6), (17.4, 48.6), (17.6, 57)),
               P((19, 56.8), (21.6, 49.6), (23.4, 50.6), (21.2, 58))]
    p.tone(U(hand, *fingers), SK, rx=20)
    for (x, y) in ((10.6, 50), (16.2, 48.6), (22.6, 50)):
        p.c(O(x, y - .6, .9))
    return p


RACE_FUNCS = {"humans": humans, "dwarves": dwarves, "elves": elves, "orcs": orcs, "giants": giants,
              "halflings": halflings, "trolls": trolls, "skeletons": skeletons, "ratmen": ratmen,
              "tritons": tritons, "wizards": wizards, "ghouls": ghouls}

CLIPC = B(0, 0, 64, 64)


def colour_svg_body(p):
    """Ordered SVG paths for the colour portrait (no <svg> wrapper)."""
    sil = U(*[I(g, CLIPC) for k, g, c in p.L if k in ("fill", "add")])
    out = [f'<path fill="{INK}" d="{to_d(I(sil.buffer(1.25, quad_segs=2, join_style=2), B(-2, -2, 68, 64)), .1)}"/>']
    for k, g, c in p.L:
        g = I(g, CLIPC)
        if g.is_empty:
            continue
        d = to_d(g, .08)
        if not d:
            continue
        if k == "fill":
            out.append(f'<path fill="{c}" stroke="{INK}" stroke-width=".9" stroke-linejoin="round" d="{d}"/>')
        else:
            out.append(f'<path fill="{c}" d="{d}"/>')
    return "".join(out)


def mono_geom(p, gap=1.0):
    m = Polygon()
    for k, g, c in p.L:
        g = I(g, CLIPC)
        if g.is_empty:
            continue
        if k == "fill":
            m = U(D(m, g.buffer(gap, quad_segs=2, join_style=2)), g)
        elif k == "cut":
            m = m.symmetric_difference(g).buffer(0)
        elif k == "add":
            m = U(m, g)
    return affinity.scale(m, .5, .5, origin=(0, 0))
