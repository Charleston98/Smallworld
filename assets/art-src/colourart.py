"""Full-colour powers (on wax seals), map markers and terrain icons. 64x64, same layer system as the portraits."""
import math
from shapely.geometry import Polygon
from shapely import affinity
from geo import P, L, B, U, D, I, E, star, wave, hexagon
from portraits import Pt, O, right, below, mir, ln, INK, GOLD, STEEL, LEATHER, BONE

WOOD = ("#b07e4e", "#855936", "#5c3c22")
PARCH = ("#f6edd6", "#dccca0", "#b8a57a")
WAX = ("#b8443c", "#8c2b2b", "#6a1f1f")
GREEN = ("#7fb062", "#5f8a4f", "#456b38")
WATER = ("#6fa3c4", "#4f86a8", "#376683")
FLAME = ("#f2a03a", "#e4572e", "#b8401f")
STONE = ("#a9a6a1", "#8d8a86", "#6b6864")


def NG(x, y, r, n=16, rot=0):
    return Polygon([(x + r * math.cos(math.radians(rot + 360 * k / n)), y + r * math.sin(math.radians(rot + 360 * k / n)))
                    for k in range(n)])


def EL(x, y, rx, ry, n=14):
    return affinity.translate(affinity.scale(NG(0, 0, 1, n), rx, ry, origin=(0, 0)), x, y)


INNER = NG(32, 32, 19.6)


def seal(p):
    bumps = [NG(32 + 25.4 * math.cos(math.radians(a)), 32 + 25.4 * math.sin(math.radians(a)), 4.4, 8) for a in range(0, 360, 30)]
    blob = U(NG(32, 32, 26.4), *bumps)
    p.tone(blob, WAX, rx=38, by=50, slant=6)
    p.s(I(D(blob, NG(32, 32, 22)), P((0, 0), (36, 0), (0, 36))), "#c95a50")
    p.tone(INNER, ("#a23a34", "#86292a", "#6a1f1f"), rx=40, slant=6)
    return blob


def sword(blade=STEEL, guard=GOLD):
    p = Pt()
    return p


# ======================================================== POWERS
def pw_alchemist():
    p = Pt(); seal(p)
    GLASS = ("#e6f3f2", "#b9d8d8", "#8fb4b5"); LIQ = ("#a8de78", "#64a843", "#447a2c")
    flask = U(NG(32, 37.5, 10, 12), B(28.4, 18.5, 7.2, 12))
    p.tone(flask, GLASS, rx=35)
    liq = I(NG(32, 37.5, 8.2, 12), B(0, 34.6, 64, 30))
    p.tone(liq, LIQ, rx=34, by=42)
    p.a(O(29.6, 40, 1.2), "#d4f4a8"); p.a(O(34.6, 38.4, .9), "#d4f4a8"); p.a(O(31.6, 43.6, .8), "#d4f4a8")
    p.s(P((24.6, 33.6), (26.2, 31.6), (26, 40), (24.4, 39)), "#ffffff")
    p.tone(P((27.6, 14.4), (36.4, 14.4), (35.8, 19.6), (28.2, 19.6)), WOOD, rx=33.5)
    p.f(P((27, 26.2), (37, 26.2), (37, 29.8), (27, 29.8)), PARCH[0]); p.c(ln([(29, 28), (35, 28)], .6), WAX[1])
    p.a(O(38.2, 11.4, 1.5), LIQ[0]); p.a(O(41.4, 7.8, 1.1), LIQ[0])
    return p


def pw_berserk():
    p = Pt(); seal(p)
    p.tone(L([(32, 14), (32, 51.6)], 3.6, "flat"), WOOD, rx=32.4)
    p.f(B(30.2, 40, 3.6, 10), LEATHER[1])
    for y in (41.5, 44.5, 47.5):
        p.c(ln([(30.2, y + 1.4), (33.8, y)], .5), LEATHER[2])
    blade = P((30.4, 18), (21, 13.6), (15.6, 21.6), (16, 30.4), (21, 35.4), (30.4, 30.6))
    for b in (blade, mir(blade)):
        p.tone(b, STEEL, rx=24, by=30)
    p.s(I(blade, B(0, 0, 18.4, 64)), "#eef1f4"); p.s(I(mir(blade), B(45.6, 0, 20, 64)), "#e2e6ea")
    p.tone(P((30.4, 15.2), (32, 9.4), (33.6, 15.2)), STEEL, rx=32.2)
    p.tone(B(29, 14.6, 6, 4), GOLD, rx=33)
    p.tone(O(32, 53.4, 2.4), GOLD, rx=32.4)
    return p


def pw_commando():
    p = Pt(); seal(p)
    p.tone(P((29, 30), (35, 30), (32, 54)), STEEL, rx=32, slant=0)
    p.c(ln([(32, 33), (32, 47)], .6), STEEL[2])
    p.tone(P((20.6, 26.6), (43.4, 26.6), (41.4, 31), (22.6, 31)), GOLD, rx=34)
    p.tone(B(29.4, 15.4, 5.2, 11.6), LEATHER, rx=32.2)
    for y in (17, 20, 23):
        p.c(ln([(29.4, y + 1.6), (34.6, y)], .5), LEATHER[2])
    p.tone(O(32, 13.6, 3.2), GOLD, rx=33)
    p.a(O(32, 13.6, 1.3), WAX[0])
    return p


def pw_flying():
    p = Pt(); seal(p)
    tones = [("#f8f4ea", "#dcd2bc", "#b3a68a"), ("#eef2f4", "#ccd8e0", "#9fb2c2"), ("#dce6ee", "#b0c4d4", "#86a0b6"),
             ("#c4d4e2", "#94acc2", "#6a849c"), ("#aec2d4", "#7e98b0", "#5a748c")]
    o = (14.5, 41)
    def place(g):
        return affinity.rotate(affinity.translate(g, o[0], o[1]), -28, origin=o)
    for i in range(5):
        y = -12.5 + i * 4.8; ln_ = 35 - i * 4.4
        f = P((0, y - 2.4), (ln_ - 4, y - 2.4), (ln_, y + .2), (ln_ - 3, y + 2.4), (0, y + 2.4))
        p.tone(place(f), tones[i], by=None)
        p.s(place(B(ln_ * .45, y + .6, ln_ * .45, 1.8)), tones[i][1])
    cov = U(EL(4, -3.6, 8.4, 11.6, 12), *[NG(10.6, -10 + k * 5.6, 3, 8) for k in range(4)])
    p.tone(place(cov), ("#f8f4ea", "#dcd2bc", "#b3a68a"), by=None)
    for k in range(3):
        p.c(place(ln([(1, -10 + k * 6), (9, -9 + k * 6)], .6)), "#b3a68a")
    return p


def pw_forest():
    p = Pt(); seal(p)
    p.tone(B(30.4, 43, 3.2, 7), WOOD, rx=32)
    for (top, bot, w) in ((12, 24, 7), (17, 33, 10), (24, 44, 13)):
        p.tone(P((32, top), (32 + w, bot), (32 - w, bot)), GREEN, rx=33, slant=0)
    p.tone(NG(20.6, 47.4, 4.4, 9), GREEN, by=48)
    p.f(I(NG(42.4, 46.6, 3.6, 10), B(0, 0, 64, 46.6)), WAX[0])
    p.a(O(41.4, 44.8, .7), "#f6eedb"); p.a(O(43.6, 45.4, .6), "#f6eedb")
    p.f(B(41.4, 46.4, 2, 3.2), PARCH[0])
    return p


def pw_hill():
    p = Pt(); seal(p)
    p.tone(NG(41, 21.4, 5.2, 10), GOLD)
    back = I(NG(25, 50, 17, 14), INNER.buffer(-.6))
    p.tone(back, ("#9cc274", "#7aa45a", "#557c3c"), rx=32, slant=4)
    front = I(NG(42, 53, 14, 14), INNER.buffer(-.6))
    p.tone(front, GREEN, rx=46, slant=4)
    p.f(I(L([(36, 50), (38, 45), (34.4, 40.6), (36, 37)], 1.8), back), PARCH[1])
    for x, y in ((19, 41), (24, 37), (45, 46)):
        p.c(ln([(x, y), (x + 1, y - 2), (x + 2, y)], .6), GREEN[2])
    return p


def pw_swamp():
    p = Pt(); seal(p)
    SW = ("#7a9a7c", "#5c7e62", "#41604a")
    p.tone(I(INNER.buffer(-.6), B(0, 40, 64, 30)), SW, rx=40)
    p.a(wave(16, 48, 43, .7, 7, .8), "#9ab89a")
    for (x0, x1, top) in ((26, 25, 15), (33, 34, 13), (39.5, 41.5, 20)):
        p.f(L([(x0, 42), (x1, top + 4)], 1.4), GREEN[2])
    for (x, y, r) in ((25, 18.4, 0), (34, 16.4, 4), (41.6, 23.4, 8)):
        p.tone(affinity.rotate(EL(x, y, 2, 4.4), r, origin=(x, y)), LEATHER, rx=x + .4)
    p.f(L([(29, 42), (22, 29)], 1.2), GREEN[1])
    pad = D(NG(22, 47.2, 4.6, 12), P((22, 47.2), (27, 44), (27.4, 47.8)))
    p.tone(pad, GREEN, by=48)
    for x in (40, 44):
        p.tone(O(x, 41, 1.9), GREEN)
        p.a(B(x - .5, 40.2, 1, 1.4), INK)
    return p


def pw_merchant():
    p = Pt(); seal(p)
    p.tone(B(30.6, 17, 2.8, 28.4), GOLD, rx=32)
    p.tone(P((23.4, 45), (40.6, 45), (38.6, 49.4), (25.4, 49.4)), GOLD, rx=34)
    p.f(L([(16, 21.4), (48, 21.4)], 2.2), GOLD[1])
    p.tone(O(32, 16.4, 2.4), GOLD)
    for cx in (17, 47):
        for dx in (-4.4, 4.4):
            p.a(L([(cx, 21.4), (cx + dx, 31)], .55), GOLD[2])
        p.tone(I(NG(cx, 31, 7.2, 12), B(0, 31, 64, 10)), GOLD, rx=cx + 1, by=34)
    for x, y in ((14.4, 29.4), (18.6, 29.4), (16.6, 27.2)):
        p.tone(EL(x, y, 2.4, 1.3, 8), ("#fbe39a", GOLD[0], GOLD[1]), by=y)
    p.tone(P((44, 29.6), (50, 29.6), (49, 26), (45, 26)), ("#d9c7f0", "#9b5de5", "#6b3aab"))
    return p


def pw_mounted():
    p = Pt(); seal(p)
    H = ("#b07a50", "#86562f", "#5c3a20"); MANE = ("#4a3020", "#2b1d12", "#1c120b")
    p.tone(P((39, 14), (46, 17), (50, 26), (51.6, 38), (48, 49.4), (52.4, 49.4), (55, 38), (53.6, 25), (47.6, 14)), MANE, rx=52)
    head = P((39, 15), (45.6, 19), (48.4, 28), (49.4, 40), (46, 49.6), (29.6, 49.6), (32.4, 41), (26, 37.4), (19.4, 39.4),
             (14.6, 35.4), (19, 27), (30, 19.6))
    p.tone(head, H, rx=40, by=44)
    p.tone(P((35.4, 18), (37.8, 9.4), (41.4, 17.2)), H, rx=38.6)
    p.s(P((15.6, 35), (19.6, 32), (20.4, 38.8)), H[1])
    p.eye(29.4, 27.6, w=2.6, h=2.4, sclera="#3e2c20", look=0)
    p.c(O(17.6, 35, .9))
    p.f(L([(21.4, 32.6), (36.4, 23.4)], 1.3), LEATHER[2])
    p.f(L([(33.6, 21.4), (37.4, 39)], 1.3), LEATHER[2])
    p.a(O(36.2, 23.4, 1.5), GOLD[0]); p.a(O(22.4, 32, 1.3), GOLD[0])
    return p


def pw_pillaging():
    p = Pt(); seal(p)
    p.tone(P((28.6, 52.4), (35.4, 52.4), (36.6, 33.4), (27.4, 33.4)), WOOD, rx=32.6)
    p.tone(B(26, 30, 12, 4.6), STEEL, rx=33)
    p.tone(P((32, 7.4), (41.4, 19.6), (40.6, 27), (32, 31.6), (23.4, 27), (22.8, 19), (27.6, 17.6), (29.6, 12.6)), FLAME, rx=34, slant=2)
    p.f(P((32, 15.4), (36.8, 23.4), (32, 29.4), (27.2, 23.4)), "#f6c44e")
    p.a(P((32, 21.4), (34.2, 25.4), (32, 28.4), (29.8, 25.4)), "#fff2c0")
    for x, y, r in ((43, 11, 1.1), (20.4, 13.6, .9), (45, 21, .8)):
        p.a(O(x, y, r), "#f6c44e")
    return p


def pw_seafaring():
    p = Pt(); seal(p)
    p.tone(I(INNER.buffer(-.6), B(0, 43, 64, 30)), WATER, rx=40)
    p.tone(B(31, 12.6, 2.2, 26.4), WOOD, rx=32.1)
    main = P((34.6, 14.6), (46.4, 33), (34.6, 33))
    p.tone(main, PARCH, rx=40)
    p.s(I(main, B(0, 23.4, 64, 3.2)), WAX[0])
    fore = P((29.6, 17.6), (29.6, 33), (19.4, 33))
    p.tone(fore, PARCH, rx=27); p.s(I(fore, B(0, 26.4, 64, 2.8)), WAX[0])
    p.f(P((33, 11.4), (39.6, 13), (33, 14.6)), WAX[0])
    hull = P((14.6, 37.4), (49.4, 37.4), (44.6, 46.4), (19.4, 46.4))
    p.tone(hull, WOOD, rx=40, by=43)
    p.c(ln([(17, 40.6), (47.4, 40.6)], .6), WOOD[2])
    for x in (24, 30, 36, 42):
        p.c(O(x, 43.2, .7), WOOD[2])
    p.a(wave(16, 48, 48.4, .9, 6, 1.3), "#e6f0f4")
    return p


def pw_stout():
    p = Pt(); seal(p)
    FOAM = ("#fffaf0", "#eee4cc", "#cfc2a2")
    p.f(D(NG(41.4, 35, 7.4, 10), NG(41.4, 35, 4.2, 10), B(18, 20, 21.4, 32)), STEEL[1])
    body = P((19, 24), (39, 24), (38.4, 48.4), (19.6, 48.4))
    p.tone(body, WOOD, rx=33, by=45)
    for x in (24, 29, 34):
        p.c(ln([(x, 26), (x, 46.6)], .6), WOOD[2])
    for y in (27.6, 42):
        p.tone(B(18.6, y, 21, 2.6), STEEL, rx=34)
    p.tone(U(NG(21, 22.4, 4, 9), NG(27, 19.6, 4.8, 9), NG(33.4, 20.4, 4.6, 9), NG(38, 23, 3.6, 9)), FOAM, rx=34, by=23)
    p.tone(P((35.6, 24.6), (38, 24.6), (37.6, 31.4), (36, 31.4)), FOAM)
    return p


def pw_wealthy():
    p = Pt(); seal(p)
    crown = P((16.6, 43), (16.6, 23.6), (24.4, 33), (32, 17.6), (39.6, 33), (47.4, 23.6), (47.4, 43))
    p.tone(crown, GOLD, rx=34, slant=0)
    for x, y, r in ((16.6, 22, 2.2), (32, 16, 2.4), (47.4, 22, 2.2)):
        p.tone(O(x, y, r), GOLD)
    p.tone(P((15.6, 41.6), (48.4, 41.6), (48.4, 48.4), (15.6, 48.4)), (GOLD[1], GOLD[2], GOLD[2]), rx=40)
    p.a(O(22, 45, 1.8), WAX[0]); p.a(O(32, 45, 2.1), "#3f8fc4"); p.a(O(42, 45, 1.8), "#3fa34d")
    p.a(O(32, 31, 2), WAX[0])
    return p


# ======================================================== MARKERS
def mk_magic():
    p = Pt(); MAG = ("#c9a3f2", "#9b5de5", "#6b3aab")
    p.tone(P((12, 58), (16, 49), (48, 49), (52, 58)), STONE, rx=38, by=55)
    for (x, top, w, a) in ((20, 22, 5, -18), (44, 24, 5, 16), (32, 6, 7.6, 0)):
        c = P((x, top), (x + w, top + 8), (x + w * .8, 52), (x - w * .8, 52), (x - w, top + 8))
        c = affinity.rotate(c, a, origin=(x, 52))
        p.tone(c, MAG, rx=x + (2 if a == 0 else 1), slant=0)
    p.a(star(46, 10, 4.4, 1.2), "#f6eedb"); p.a(star(14, 14, 3, .9), GOLD[0]); p.a(star(52, 34, 2.4, .7), GOLD[0])
    return p


def mk_tribe():
    p = Pt(); STRAW = ("#ecca6e", "#c9a442", "#9c7c28")
    p.tone(P((6, 60), (58, 60), (56, 55), (8, 55)), GREEN, rx=40)
    walls = P((14, 56), (14, 33), (50, 33), (50, 56))
    p.tone(walls, WOOD, rx=38)
    for x in (20, 26, 38, 44):
        p.c(ln([(x, 35), (x, 55)], .6), WOOD[2])
    p.c(U(B(27.6, 42, 8.8, 14), NG(32, 42, 4.4, 10)), "#2a1a10")
    roof = P((6, 36), (32, 10), (58, 36), (54, 39.6), (10, 39.6))
    p.tone(roof, STRAW, rx=36, slant=6)
    for a, b in (((14, 34), (24, 24)), ((22, 36), (30, 22)), ((42, 36), (34, 22)), ((50, 34), (40, 24))):
        p.c(ln([a, b], .6), STRAW[2])
    p.f(L([(32, 10.6), (32, 3)], 1.2), WOOD[2])
    p.f(P((32.6, 2.6), (41, 4.8), (32.6, 7.6)), WAX[0])
    return p


def mk_coin():
    p = Pt(); G = ("#fbe39a", "#e3b04b", "#b8862a")
    for y in (48, 38.6, 29.2):
        side = U(EL(32, y, 20, 7.4), B(12, y - 4.6, 40, 4.6), EL(32, y - 4.6, 20, 7.4))
        p.tone(side, (G[1], G[2], G[2]), rx=40)
        p.tone(EL(32, y - 4.6, 20, 7.4), G, rx=40, slant=0)
    p.c(D(EL(32, 24.6, 15.4, 5.2), EL(32, 24.6, 13.8, 4.4)), G[2])
    p.c(affinity.scale(hexagon(32, 24.6, 3.4, False), 1, .4, origin=(32, 24.6)), G[2])
    p.s(EL(22, 22.6, 3.4, 1.2), "#fff4c8")
    return p


def mk_helm():
    p = Pt()
    p.tone(U(E(48, 12, 12, 4.6, -18, q=2), E(53, 18, 7, 3.4, 30, q=2)), WAX, rx=50, by=15)
    helm = U(I(EL(32, 30, 19, 21, 16), B(0, 0, 64, 30)), P((13, 28), (51, 28), (50, 54), (14, 54)))
    p.tone(helm, STEEL, rx=38, slant=0)
    p.s(P((17, 28), (20, 16), (24, 14), (22, 30)), "#e6e9ec")
    p.c(P((17, 31), (47, 31), (47, 34.6), (17, 34.6)))
    p.c(ln([(32, 36), (32, 51)], 1.2), STEEL[2])
    for x in (24, 40):
        for y in (40, 45, 50):
            p.c(O(x, y, .9))
    p.tone(P((13, 26), (51, 26), (51, 28.6), (13, 28.6)), GOLD, rx=40)
    for x in (16, 48):
        p.a(O(x, 44, 1.2), GOLD[0])
    return p


def mk_die():
    p = Pt()
    top = P((32, 8), (55, 18.6), (32, 29.4), (9, 18.6))
    lf = P((9, 18.6), (32, 29.4), (32, 57), (9, 45))
    rt = P((32, 29.4), (55, 18.6), (55, 45), (32, 57))
    p.f(top, BONE[0]); p.f(lf, BONE[1]); p.f(rt, BONE[2])
    p.c(EL(32, 18.6, 3, 1.5, 10))
    for (x, y) in ((16, 30), (25, 46)):
        p.c(affinity.skew(EL(x, y, 1.6, 2.2, 10), 0, 25, origin=(x, y)))
    for (x, y) in ((38.6, 33), (43.5, 40), (48.4, 47)):
        p.c(affinity.skew(EL(x, y, 1.6, 2.2, 10), 0, -25, origin=(x, y)))
    return p


def _sword_layers(p, ang):
    def r(g): return affinity.rotate(g, ang, origin=(32, 32))
    p.tone(r(P((29.8, 43), (34.2, 43), (34.2, 11), (32, 5), (29.8, 11))), STEEL, rx=None)
    p.c(r(ln([(32, 12), (32, 40)], .6)), STEEL[2])
    p.tone(r(P((21, 42.4), (43, 42.4), (43, 46.8), (21, 46.8))), GOLD)
    p.tone(r(B(30.2, 46.6, 3.6, 8)), LEATHER)
    p.tone(r(O(32, 57.6, 3.2)), GOLD)


def mk_swords():
    p = Pt(); _sword_layers(p, 42); _sword_layers(p, -42)
    return p


def mk_moon():
    p = Pt(); M = ("#f6e7b0", "#e3c66a", "#b8973e")
    p.tone(D(NG(27, 34, 23, 18), NG(38.6, 25.4, 19, 18)), M, rx=None, by=48)
    p.c(ln([(13.6, 34), (16.2, 36.2), (18.8, 34.6)], .9))
    p.c(ln([(17, 43.4), (19.6, 45), (22, 44)], .8))
    p.s(NG(14.6, 39.6, 1.8, 8), "#f2b49a")
    p.a(star(46, 44, 5, 1.4), GOLD[0]); p.a(star(52, 18, 3.6, 1), "#f6eedb"); p.a(star(39, 8, 2.6, .8), GOLD[0])
    return p


def mk_book():
    p = Pt(); CV = ("#a8463c", "#8c2b2b", "#6a1f1f")
    p.tone(P((3, 16), (32, 19.6), (61, 16), (61, 52), (32, 56), (3, 52)), CV, rx=None, by=52)
    lp = P((6, 14), (17, 11.4), (31, 16), (31, 51.6), (17, 48), (6, 50))
    rp = mir(lp)
    p.tone(lp, PARCH, by=48); p.tone(rp, (PARCH[1], PARCH[2], PARCH[2]))
    p.tone(P((10, 18), (16.6, 16.8), (16.6, 24), (10, 25)), GOLD)
    p.c(ln([(11.6, 22.6), (13.4, 19), (15, 22.4)], .7), WAX[1])
    for y in (19, 23, 27):
        p.c(ln([(18.6, y - .5), (28, y + 1)], .6), "#a08f68")
    for y in (31, 35, 39, 43):
        p.c(ln([(9.6, y - 1.6), (28, y + 1)], .6), "#a08f68")
    for y in (20, 24, 28, 32, 36, 40, 44):
        p.c(ln([(36, y + 1), (54.6, y - 1.6)], .6), "#968560")
    p.tone(P((44, 15.6), (49, 14.6), (49, 4), (46.6, 6.6), (44, 4)), WAX)
    return p


def mk_flag():
    p = Pt()
    p.tone(L([(13, 6), (13, 58)], 3.6, "flat"), WOOD, rx=13.4)
    p.tone(O(13, 5, 3.4), GOLD)
    p.tone(P((8, 57), (18, 57), (19.6, 61), (6.4, 61)), WOOD, rx=14)
    flag = P((15, 9), (34, 7), (55, 11), (46, 21), (55, 31), (34, 30), (15, 32))
    p.tone(flag, WAX, rx=38, slant=0)
    p.s(I(flag, B(0, 26.4, 64, 2.6)), GOLD[1])
    p.tone(hexagon(30.4, 19.2, 6), GOLD, rx=31)
    p.c(ln([(27.6, 21), (30.4, 17.2), (33.2, 21)], .8), WAX[1])
    return p


def mk_trophy():
    p = Pt()
    for side in (1, -1):
        h = D(NG(32 - side * 17.6, 21, 7, 10), NG(32 - side * 17.6, 21, 4.4, 10), B(18, 8, 28, 30))
        p.tone(h, GOLD, by=24)
    cup = U(P((16, 8), (48, 8), (48, 13), (16, 13)), I(EL(32, 13, 16, 18, 16), B(0, 13, 64, 30)))
    p.tone(cup, GOLD, rx=36, slant=0)
    p.s(P((20, 14), (23, 14), (24, 26), (22, 24)), "#fff2c0")
    p.c(star(32, 20, 5.6, 2.2, 5), GOLD[2])
    p.tone(P((29, 30), (35, 30), (34, 44), (30, 44)), GOLD, rx=32.6)
    p.tone(P((22, 43.6), (42, 43.6), (43.4, 49), (20.6, 49)), GOLD, rx=36)
    p.tone(P((18, 49), (46, 49), (46, 58), (18, 58)), WOOD, rx=38)
    p.f(P((24, 51.6), (40, 51.6), (40, 55.4), (24, 55.4)), GOLD[1])
    return p


# ======================================================== TERRAIN
def tc_farmland():
    p = Pt(); W = ("#f2d27a", "#d9b24c", "#a7822a")
    for a in (-24, -12, 0, 12, 24):
        x = 32 + a * .55
        p.f(L([(32 + a * .25, 58), (x, 22)], 1.6), "#b8902e")
    for (x, y, rot) in ((32, 15, 0), (19, 19.4, -20), (45, 19.4, 20), (25.4, 13, -8), (38.6, 13, 8)):
        ear = affinity.rotate(EL(x, y, 3.6, 9.6, 10), rot, origin=(x, y))
        p.tone(ear, W, rx=x + .4, slant=0)
        for k in (-4, 0, 4):
            seg = affinity.rotate(ln([(x - 2.4, y + k), (x, y + k + 1.6), (x + 2.4, y + k)], .55), rot, origin=(x, y))
            p.c(seg, W[2])
    p.tone(P((24.6, 39.6), (39.4, 39.6), (39, 44.4), (25, 44.4)), WAX, rx=34)
    return p


def tc_forest():
    p = Pt()
    p.tone(P((2, 60), (62, 60), (60, 55), (4, 55)), ("#9cc274", "#7aa45a", "#557c3c"), rx=40)
    p.tone(B(18.8, 34, 5, 22), WOOD, rx=21.6)
    canopy = U(NG(21, 22, 13, 10), NG(12, 30, 7.6, 8), NG(29.6, 30, 7.6, 8))
    p.tone(canopy, GREEN, rx=24, by=31, slant=0)
    p.s(NG(17, 17, 3.4, 8), "#9cc274")
    p.tone(B(44, 46, 4, 10), WOOD, rx=46)
    for (top, bot, w) in ((6, 22, 8), (14, 34, 11.4), (24, 48, 14)):
        p.tone(P((46, top), (46 + w, bot), (46 - w, bot)), ("#6aa05a", "#4f7f44", "#3a6030"), rx=47, slant=0)
    for (x, y) in ((16, 25), (25, 21), (21, 31)):
        p.a(O(x, y, 1.2), WAX[0])
    return p


def tc_hill():
    p = Pt()
    back = I(NG(20, 56, 22, 16), B(0, 0, 64, 58))
    p.tone(back, ("#b6c47e", "#94a35e", "#6c7a3e"), rx=26, slant=6)
    front = I(NG(46, 60, 19, 16), B(0, 0, 64, 58))
    p.tone(front, ("#9cc274", "#7aa45a", "#557c3c"), rx=50, slant=6)
    p.f(I(L([(40, 58), (42, 52), (38, 47), (41, 42.4)], 2.2), front), PARCH[1])
    p.tone(P((2, 62), (62, 62), (62, 57), (2, 57)), GREEN, rx=40)
    p.tone(U(NG(16.6, 37.6, 3.4, 8), NG(19.6, 36, 3, 8), NG(13.6, 36.6, 2.6, 8)), ("#fbf7ec", "#e2dccc", "#bdb5a2"), by=38)
    p.a(O(12, 37.6, 1.4), INK)
    for x, y in ((28, 44), (52, 49), (8, 48)):
        p.c(ln([(x, y), (x + 1, y - 2.4), (x + 2, y)], .6), GREEN[2])
    return p


def tc_mountain():
    p = Pt(); SNOW = ("#fbf8f0", "#dcdde2", "#b4b8c0")
    big = P((2, 58), (24, 10), (42, 46), (36, 58))
    p.tone(big, STONE, rx=24, slant=-6)
    small = P((26, 58), (44, 22), (62, 58))
    p.tone(small, ("#9a978f", "#7a7770", "#5c5a54"), rx=44, slant=-4)
    p.tone(P((17.4, 24.6), (24, 10), (30.4, 23.6), (27.6, 21.4), (24.6, 25.6), (21.6, 21.6)), SNOW, rx=24)
    p.tone(P((39.4, 31.2), (44, 22), (48.8, 31.6), (46.4, 29.4), (44.2, 32.6), (41.8, 29.4)), SNOW, rx=44)
    p.c(ln([(11, 46), (16, 38)], .7), STONE[2]); p.c(ln([(50, 48), (53, 42)], .7), "#5c5a54")
    p.tone(P((2, 62), (62, 62), (62, 57), (2, 57)), GREEN, rx=40)
    return p


def tc_swamp():
    p = Pt(); SW = ("#7a9a7c", "#5c7e62", "#41604a")
    p.tone(EL(32, 52, 28, 8, 16), SW, rx=40)
    p.a(wave(10, 54, 51, .7, 8, .9), "#9ab89a")
    p.tone(I(EL(32, 50, 18, 8, 14), B(0, 0, 64, 50)), ("#8f9a5c", "#6f7f55", "#51603c"), rx=36)
    for (x0, x1, top) in ((22, 20, 10), (30, 31, 6), (40, 43, 14)):
        p.f(L([(x0, 47), (x1, top + 6)], 1.6), GREEN[2])
    for (x, y, r) in ((20, 14, -4), (31, 10, 3), (43, 18, 8)):
        p.tone(affinity.rotate(EL(x, y, 2.4, 5.6), r, origin=(x, y)), LEATHER, rx=x + .5)
    p.f(L([(34, 47), (46, 30)], 1.4), GREEN[1]); p.f(L([(26, 47), (14, 32)], 1.4), GREEN[1])
    pad = D(NG(50, 53, 5, 12), P((50, 53), (55.6, 50), (56, 54)))
    p.tone(pad, GREEN, by=54)
    p.f(D(O(12, 50, 1.8), O(12, 50, 1)), "#b4c8b0")
    return p


def tc_water():
    p = Pt(); W = ("#7ab4d4", "#4f86a8", "#376683")
    clip = EL(32, 34, 30, 24, 20)
    for i, y in enumerate((14, 27, 40)):
        pts = [(2 + 60 * k / 30, y + 3.4 * math.sin(2 * math.pi * (k / 30 * 2 + i * .3))) for k in range(31)]
        band = I(Polygon(pts + [(62, y + 14), (2, y + 14)]), clip)
        p.tone(band, W if i % 2 == 0 else ("#6aa6c8", "#447a9c", "#2f5d7c"), rx=44, by=y + 9)
        crest = I(L(pts, 1.5), clip.buffer(-1.5))
        p.a(crest, "#e6f2f8")
    return p


POWER_FUNCS = {n: globals()["pw_" + n] for n in ["alchemist", "berserk", "commando", "flying", "forest", "hill", "swamp",
                                                 "merchant", "mounted", "pillaging", "seafaring", "stout", "wealthy"]}
MARKER_FUNCS = {n: globals()["mk_" + n] for n in ["magic", "tribe", "coin", "helm", "die", "swords", "moon", "book", "flag", "trophy"]}
TERRAIN_FUNCS = {n: globals()["tc_" + n] for n in ["farmland", "forest", "hill", "mountain", "swamp", "water"]}
