"""Art for the content added after the original kit: Amazons and Sorcerers portraits, seven power
seals, six map markers. Same 64x64 low-poly layer system as portraits.py / colourart.py."""
import math
from shapely import affinity
from shapely.geometry import Polygon
from geo import P, L, B, U, D, I, E, star
from portraits import Pt, O, headpoly, right, below, mir, ln, INK, GOLD, STEEL, LEATHER, BONE, SCLERA
from portraits_f import lashes, chain, flower, lips
from colourart import NG, EL, seal, WOOD, PARCH, WAX, GREEN, WATER, FLAME, STONE, INNER

BRONZE = ("#e8b65c", "#c48a34", "#8f5e1c")
ARC = ("#9af5dc", "#3fd1b0", "#1f8f78")          # sorcerers' arcane glow: teal, unlike the wizards' blue and gold


# ======================================================================= RACES
def amazons():
    """Spear-maiden: bronze crested helm pushed back, red cloak, bronze scale shoulders, leaf-bladed spear."""
    p = Pt(); SK = ("#d8a47a", "#b98258", "#8e5f3c"); HAIR = ("#3a2418", "#2b1a10", "#1a0f08")
    p.tone(P((18, 22), (22, 12), (32, 9), (42, 12), (46, 22), (48, 46), (43, 52), (21, 52), (16, 46)), HAIR, rx=40, by=44)
    p.tone(P((5, 64), (9, 53), (21, 47), (43, 47), (55, 53), (59, 64)), WAX, rx=40)
    sc = P((9, 55), (20, 48), (27, 50), (24, 58), (12, 61))
    for g in (sc, mir(sc)):
        p.tone(g, BRONZE, by=56)
    for x, y in ((13, 55), (17, 52), (21, 54), (16, 58)):
        p.c(ln([(x - 1.6, y), (x, y + 1.2), (x + 1.6, y)], .55), BRONZE[2]); p.c(mir(ln([(x - 1.6, y), (x, y + 1.2), (x + 1.6, y)], .55)), BRONZE[2])
    p.tone(P((25, 47), (32, 52), (39, 47), (38, 44), (32, 48), (26, 44)), BRONZE, rx=33)
    p.tone(B(28, 37, 8, 10), (SK[1], SK[2], SK[2]))
    p.tone(headpoly(32, 16, 21, 26, jaw=.64, chin=.3), SK, rx=36)
    p.s(O(25.4, 34, 2), "#d98a74"); p.s(O(38.6, 34, 2), "#c47a64")
    p.eye(27, 28.4, w=3.4, h=2.4, sclera="#f6eedb"); p.eye(37, 28.4, w=3.4, h=2.4, look=-.3); lashes(p, 27, 37, 28, 3.4)
    p.c(P((23.6, 25.4), (29.8, 24.2), (29.8, 25.6), (24, 26.8)), HAIR[1]); p.c(mir(P((23.6, 25.4), (29.8, 24.2), (29.8, 25.6), (24, 26.8))), HAIR[1])
    p.tone(P((31.6, 27.4), (34, 33.4), (31, 34.2)), (SK[1], SK[2], SK[2]))
    lips(p, 32, 37.6, 4.8, "#b8544c")
    p.c(ln([(24.6, 31.6), (28, 30.6)], .9), "#b8443c"); p.c(ln([(39.4, 31.6), (36, 30.6)], .9), "#b8443c")
    helm = P((19.5, 22), (21, 13), (27, 8.5), (37, 8.5), (43, 13), (44.5, 22), (40, 19.6), (32, 18.6), (24, 19.6))
    p.tone(helm, BRONZE, rx=37, slant=4)
    p.tone(P((19.5, 22), (24, 19.6), (23.6, 30), (20.4, 29)), BRONZE, rx=None, by=26)
    p.tone(mir(P((19.5, 22), (24, 19.6), (23.6, 30), (20.4, 29))), BRONZE, rx=None, by=26)
    crest = P((24, 10), (27, 3), (33, 1), (40, 3), (44, 8), (41, 10), (36, 6), (29, 6.4))
    p.tone(crest, WAX, rx=36)
    for x in (29, 33, 37):
        p.c(ln([(x, 2.6), (x + .6, 6)], .5), WAX[2])
    spear = I(L([(54, 64), (54, 14)], 2, "flat"), B(0, 0, 64, 64))
    p.tone(spear, WOOD, rx=54.2)
    p.tone(P((54, 2), (57.4, 9), (54, 16), (50.6, 9)), ("#e8e2d4", "#b8b2a4", "#8a8478"), rx=54)
    p.f(P((52.2, 16), (55.8, 16), (55.4, 18.6), (52.6, 18.6)), WAX[1])
    return p


def amazons_f():
    """Archer: high braided ponytail with gold band, bow over the shoulder, quiver feathers, green tunic."""
    p = Pt(); SK = ("#c8925e", "#a8723f", "#7c5230"); HAIR = ("#c4783a", "#9a5626", "#6e3a16")
    JG = ("#5fae6a", "#3f8a4c", "#2c6638")
    bow = D(EL(36, 36, 24, 30, 20), EL(36.6, 36, 21.6, 27.6, 20), B(0, 0, 36, 64))
    bow = affinity.rotate(bow, 18, origin=(36, 36))
    p.tone(bow, WOOD, by=48)
    p.a(L([(41.6, 7.6), (55.4, 60)], .5), "#f6eedb")
    for x in (12, 15.4, 18.8):
        p.tone(P((x - 1.6, 14), (x, 8), (x + 1.6, 14), (x + 1, 22), (x - 1, 22)), ("#f6eedb", "#d9c79a", "#b8a57a") if x != 15.4 else WAX)
    p.tone(P((10, 24), (20, 20), (24, 46), (14, 50)), LEATHER, rx=18)
    chain(p, [(42 + .6 * k, 13 + 4 * k) for k in range(6)], 2.7, HAIR)
    p.tone(P((5, 64), (9, 53), (21, 47), (43, 47), (55, 53), (59, 64)), JG, rx=40)
    p.f(L([(14, 50), (40, 64)], 2.6), LEATHER[2])
    p.tone(P((24, 47), (32, 53.4), (40, 47), (38.4, 45), (32, 49.4), (25.6, 45)), GOLD, rx=33)
    p.tone(B(28, 37, 8, 10), (SK[1], SK[2], SK[2]))
    p.tone(headpoly(32, 16, 21, 26, jaw=.62, chin=.3), SK, rx=36)
    p.tone(P((21, 24), (22.6, 14), (32, 10.6), (41.4, 14), (43, 24), (39, 17.6), (32, 18.6), (25, 17.6)), HAIR, rx=38)
    p.f(P((22.6, 15.4), (41.4, 15.4), (41.8, 17.4), (22.2, 17.4)), GOLD[1])
    p.tone(O(40.6, 10.6, 3.4), HAIR)
    p.a(B(39.4, 12.4, 3.4, 1.8), GOLD[0])
    p.eye(27, 28.4, w=3.4, h=2.4); p.eye(37, 28.4, w=3.4, h=2.4, look=-.3); lashes(p, 27, 37, 28, 3.4)
    p.c(ln([(24.4, 25.2), (29.6, 24.4)], .8), HAIR[2]); p.c(ln([(39.6, 25.2), (34.4, 24.4)], .8), HAIR[2])
    p.tone(P((31.6, 27.6), (34, 33.4), (31, 34.2)), (SK[1], SK[2], SK[2]))
    p.c(B(24.6, 30.6, 14.8, 1.1), "#e8d6a8")
    lips(p, 32, 37.6, 4.6, "#a84c44")
    p.a(D(O(21, 35, 2.2), O(21, 35, 1.3)), GOLD[1]); p.a(D(O(43, 35, 2.2), O(43, 35, 1.3)), GOLD[1])
    return p


def _sorc_base(p, ROBE):
    p.s(NG(32, 24, 26, 20), "#3fd1b026")
    for k in range(10):
        a = math.radians(-90 + 36 * k)
        x, y = 32 + 23.5 * math.cos(a), 24 + 21 * math.sin(a)
        if y > 40:
            continue
        p.a(affinity.rotate(P((x - 1.3, y - 1.6), (x + 1.3, y - 1.6), (x, y + 1.6)), 36 * k, origin=(x, y)) if k % 2 else star(x, y, 1.8, .6), ARC[0])
    p.tone(P((4, 64), (8, 52), (20, 45.5), (44, 45.5), (56, 52), (60, 64)), ROBE, rx=40)
    for x in (14, 50):
        p.c(ln([(x, 52), (x, 64)], .7), "#c8962c")


def _orb(p):
    p.s(NG(32, 56, 9.5, 16), "#3fd1b044")
    p.tone(NG(32, 56, 6, 14), ARC, rx=34, by=59)
    p.a(NG(30, 54, 1.6, 8), "#e8fff8")
    hand = U(P((22, 64), (24, 57), (27, 55), (28.4, 59), (27, 64)), P((42, 64), (40, 57), (37, 55), (35.6, 59), (37, 64)))
    p.tone(hand, ("#d9b28e", "#b98c66", "#8f6644"), rx=None)


def sorcerers():
    """Hooded sorcerer: deep crimson-black hood, sharp goatee, glowing teal eyes, rune halo, floating orb."""
    p = Pt(); ROBE = ("#7a2a3a", "#5a1c2a", "#3c1018"); SK = ("#e0b896", "#c49470", "#98694a")
    _sorc_base(p, ROBE)
    hood = P((13, 46), (14, 26), (20, 13), (32, 7), (44, 13), (50, 26), (51, 46), (44, 49), (20, 49))
    p.tone(hood, ROBE, rx=40, slant=5)
    p.c(P((19, 44), (19.6, 26), (24, 17), (32, 13.4), (40, 17), (44.4, 26), (45, 44)), "#1a0a10")
    p.tone(headpoly(32, 19, 19, 25, jaw=.6, chin=.24), SK, rx=35)
    p.s(P((22.6, 19), (41.4, 19), (41.4, 24.4), (22.6, 24.4)), "#3c101880")
    p.c(P((23.6, 27), (29.8, 28.4), (29.4, 30.4), (24, 29.4)), "#0c2f28"); p.c(mir(P((23.6, 27), (29.8, 28.4), (29.4, 30.4), (24, 29.4))), "#0c2f28")
    p.a(P((25, 28.2), (28.6, 29.2), (28.2, 30), (25.2, 29.2)), ARC[0]); p.a(mir(P((25, 28.2), (28.6, 29.2), (28.2, 30), (25.2, 29.2))), ARC[0])
    p.c(P((22.6, 25.4), (29.8, 26.6), (29.6, 27.8), (23, 26.8)), "#1a0f08"); p.c(mir(P((22.6, 25.4), (29.8, 26.6), (29.6, 27.8), (23, 26.8))), "#1a0f08")
    p.tone(P((31.4, 29), (33.6, 29), (34, 35), (31.2, 35.4)), (SK[1], SK[2], SK[2]))
    p.c(ln([(28.6, 38.4), (32, 37.8), (35.4, 38.4)], .8))
    p.tone(P((29.4, 40), (34.6, 40), (33.4, 46), (32, 48.6), (30.6, 46)), ("#3a2418", "#2b1a10", "#1a0f08"), rx=32)
    p.c(ln([(27, 39), (29.4, 37.6)], .7), "#2b1a10"); p.c(ln([(37, 39), (34.6, 37.6)], .7), "#2b1a10")
    p.tone(P((30, 44), (34, 44), (32, 41)), GOLD)
    _orb(p)
    return p


def sorcerers_f():
    """Sorceress: hood down over the shoulders, black hair, silver circlet, glowing brow sigil, orb."""
    p = Pt(); ROBE = ("#2f3c5a", "#222c44", "#151c2e"); SK = ("#ecc7a6", "#d0a47e", "#a67a56")
    HAIR = ("#2a2230", "#1c1622", "#100c14")
    _sorc_base(p, ROBE)
    p.tone(P((17, 22), (21, 11), (32, 7), (43, 11), (47, 22), (49, 48), (44, 52), (20, 52), (15, 48)), HAIR, rx=40, by=46)
    p.tone(P((8, 52), (20, 45), (32, 49), (44, 45), (56, 52), (50, 56), (32, 53), (14, 56)), ("#3c4a6e", "#2f3c5a", "#222c44"), by=54)
    p.tone(B(28, 37, 8, 10), (SK[1], SK[2], SK[2]))
    p.tone(headpoly(32, 15, 20, 27, jaw=.6, chin=.28), SK, rx=36)
    p.tone(P((21, 23), (23, 13), (32, 10), (32, 17), (26.6, 16.4)), HAIR); p.tone(mir(P((21, 23), (23, 13), (32, 10), (32, 17), (26.6, 16.4))), HAIR, rx=33)
    p.f(P((21.6, 18.4), (42.4, 18.4), (42.4, 19.8), (21.6, 19.8)), "#c9ccd4")
    p.a(star(32, 22.6, 2.6, .9, 4), ARC[1]); p.s(NG(32, 22.6, 3.6, 10), "#3fd1b040")
    p.eye(27.2, 28.4, w=3.4, h=2.2, sclera="#d8fff4"); p.eye(36.8, 28.4, w=3.4, h=2.2, sclera="#d8fff4", look=-.3); lashes(p, 27.2, 36.8, 28, 3.4)
    p.c(ln([(24.6, 25.4), (29.6, 25.6)], .7), HAIR[2]); p.c(ln([(39.4, 25.4), (34.4, 25.6)], .7), HAIR[2])
    p.tone(P((31.6, 28), (33.6, 33), (31, 33.8)), (SK[1], SK[2], SK[2]))
    lips(p, 32, 37.4, 4.4, "#8c3a5a")
    _orb(p)
    return p


# ======================================================================= POWER SEALS (on the kit's wax seal)
def pw_bivouacking():
    p = Pt(); seal(p)
    TENT = ("#f4ead0", "#d9c79a", "#b8a57a")
    tent = P((14, 42), (31, 15), (48, 42))
    p.tone(tent, TENT, rx=31, slant=0)
    p.c(P((26, 42), (31, 26), (36, 42)), "#2a1a10")
    p.f(L([(31, 15), (31, 10)], 1.2), WOOD[2]); p.f(P((31.6, 9.6), (37, 11.2), (31.6, 12.8)), WAX[0])
    for a, b in (((22, 49), (40, 45)), ((22, 45), (40, 49))):
        p.tone(L([a, b], 2.4, "flat"), WOOD)
    p.tone(P((26, 46), (28, 39), (31, 41.6), (32, 36), (34.4, 41), (36.6, 39.4), (37, 46)), FLAME, rx=33, slant=0)
    p.a(P((29.6, 46), (31.6, 41.4), (33.6, 46)), "#f6c44e")
    return p


def pw_diplomat():
    p = Pt(); seal(p)
    DOVE = ("#ffffff", "#dfe6ec", "#b0bcc8")
    body = P((15, 34), (20, 30), (30, 30), (38, 34), (46, 30), (50, 33), (46, 38), (36, 41), (24, 41), (18, 39))
    p.tone(body, DOVE, by=37)
    wing = P((24, 32), (21, 18), (28, 22), (30, 14), (35, 22), (40, 16), (40, 28), (34, 33))
    p.tone(wing, DOVE, rx=36, slant=0)
    for x in (27, 32, 37):
        p.c(ln([(x - 1, 22 + (x - 27) * .2), (x, 30)], .5), DOVE[2])
    p.tone(NG(15.6, 33, 4, 8), DOVE)
    p.f(P((11, 33.6), (8, 35), (11.4, 35.2)), GOLD[1])
    p.a(O(14.8, 32, .7), INK)
    p.f(L([(10.6, 35.6), (12, 44), (18, 50)], .9), "#5c7a34")
    for x, y, a in ((12, 40, -40), (13.4, 45, -60), (16, 48, -20), (11, 44, 30)):
        p.tone(affinity.rotate(EL(x, y, 1.2, 2.8, 8), a, origin=(x, y)), ("#9cc274", "#6f9a4a", "#4f7034"))
    p.f(P((46, 30), (52, 25), (51, 31)), DOVE[1]); p.f(P((46, 38), (53, 40), (49, 35)), DOVE[1])
    return p


def pw_dragon():
    p = Pt(); seal(p)
    DR = ("#7cc45c", "#4f9a3f", "#356b2a")
    head = P((47, 22), (40, 18), (30, 18), (21, 22), (14, 28), (12, 34), (18, 36), (26, 34), (32, 38), (28, 44), (36, 48), (46, 44), (50, 34))
    p.tone(head, DR, rx=40, by=38)
    p.tone(P((14, 34), (24, 36.4), (30, 40), (22, 40.6), (15, 38)), ("#e8d6a8", "#c9b080", "#9c8458"))
    for x in (17, 21):
        p.a(P((x, 34.4), (x + 1, 37.2), (x + 2, 34.4)), "#f6eedb")
    p.tone(P((40, 18), (44, 8), (46, 20)), BONE, rx=44); p.tone(P((44, 20), (52, 12), (50, 24)), BONE, rx=50)
    for k in range(4):
        x = 46 + k * 1.2
        p.tone(P((x, 26 + k * 5), (x + 6, 28 + k * 5), (x + .4, 31 + k * 5)), ("#e4572e", "#b8401f", "#8a2e14"))
    p.c(P((26, 22.6), (32, 22), (31, 25), (27, 25.2)), "#f2d27a")
    p.a(B(28.4, 22.4, 1.2, 2.8), INK)
    p.c(O(16, 28, .8))
    for a, b in (((34, 28), (38, 32)), ((38, 26), (42, 30)), ((36, 36), (40, 38))):
        p.c(ln([a, b], .6), DR[2])
    p.tone(P((12, 32), (6, 30), (2, 34), (6, 34), (4, 38), (9, 36), (12, 35)), FLAME)
    return p


def pw_fortified():
    p = Pt(); seal(p)
    wall = P((16, 50), (16, 30), (48, 30), (48, 50))
    p.tone(wall, STONE, rx=36, by=46)
    for k in range(5):
        p.tone(B(16 + k * 7, 25.6, 4.4, 4.6), STONE, rx=None)
    tower = P((25, 50), (25, 18), (39, 18), (39, 50))
    p.tone(tower, ("#c4c0b8", "#9a968e", "#76726b"), rx=34)
    for k in range(3):
        p.tone(B(25 + k * 5, 13.6, 4, 4.6), ("#c4c0b8", "#9a968e", "#76726b"), rx=None)
    p.c(U(B(29, 41, 6, 9), I(NG(32, 41, 3, 10), B(0, 0, 64, 41))), "#2a1a10")
    p.c(B(31, 24, 2, 4.4), "#2a1a10")
    for y in (35, 44):
        p.c(ln([(16, y), (25, y)], .55), STONE[2]); p.c(ln([(39, y), (48, y)], .55), STONE[2])
    p.f(L([(32, 13.6), (32, 6)], 1), WOOD[2]); p.f(P((32.5, 6), (40, 8), (32.5, 10.4)), GOLD[1])
    return p


def pw_heroic():
    p = Pt(); seal(p)
    for side in (1, -1):
        for k in range(6):
            a = math.radians(115 + k * 22)
            x = 32 + side * 17 * math.cos(a) * -1
            y = 34 + 17 * math.sin(a)
            leaf = affinity.rotate(EL(x, y, 1.6, 3.6, 8), (-30 - k * 22) * side, origin=(x, y))
            p.tone(leaf, ("#9cc274", "#6f9a4a", "#4f7034"))
    p.tone(P((30.6, 37), (33.4, 37), (33.4, 11), (32, 7.4), (30.6, 11)), STEEL, rx=32, slant=0)
    p.tone(P((24, 36.4), (40, 36.4), (40, 39.6), (24, 39.6)), GOLD, rx=34)
    p.tone(B(30.6, 39.6, 2.8, 6.4), LEATHER)
    p.tone(O(32, 47.6, 2.4), GOLD)
    return p


def pw_spirit():
    p = Pt(); seal(p)
    GH = ("#eefbff", "#bfe2ee", "#8cbccc")
    p.s(NG(32, 28, 16, 16), "#d6f6ff30")
    body = P((22, 28), (24, 19), (32, 14), (40, 19), (42, 28), (42, 38), (44, 44), (40, 42), (38, 47), (34, 43), (30, 48), (27, 43), (23, 46), (22, 38))
    p.tone(body, GH, rx=36)
    p.c(EL(28, 27, 1.8, 2.6, 8), "#2a3a48"); p.c(EL(36, 27, 1.8, 2.6, 8), "#2a3a48")
    p.c(EL(32, 34, 2, 2.4, 8), "#2a3a48")
    for x, y, r in ((17, 22, 1.2), (47, 20, 1), (46, 34, 1.3), (16, 38, .9)):
        p.a(NG(x, y, r, 8), "#d6f6ff")
    p.a(L([(20, 46), (24, 50), (30, 51), (36, 50)], 1), "#d6f6ff")
    return p


def pw_underworld():
    p = Pt(); seal(p)
    rock = I(U(NG(32, 44, 19, 14), B(13, 44, 38, 8)), INNER.buffer(-1))
    p.tone(rock, STONE, rx=38, by=48)
    mouth = U(I(NG(32, 42, 11, 14), B(0, 0, 64, 42)), B(21, 42, 22, 10))
    p.c(I(mouth, INNER.buffer(-1.4)), "#140c08")
    for x, h in ((24.6, 6), (29, 9), (33.6, 7), (38.4, 5)):
        p.a(P((x - 1.6, 32 + (abs(x - 32) * .1)), (x, 32 + h), (x + 1.6, 32 + (abs(x - 32) * .1))), STONE[0])
    p.a(EL(28.4, 46, 1.3, .9, 8), "#f2d27a"); p.a(EL(35.6, 46, 1.3, .9, 8), "#f2d27a")
    for x, y in ((17, 20), (46, 22)):
        p.tone(P((x - 2, y - 6), (x + 2, y - 6), (x, y + 2)), STONE)
    return p


# ======================================================================= MAP MARKERS (bold, readable at 28-32 px)
def mk_mine():
    p = Pt()
    p.tone(P((2, 56), (8, 30), (22, 14), (42, 14), (56, 30), (62, 56)), STONE, rx=40, by=50, slant=6)
    p.c(P((20, 56), (20, 34), (44, 34), (44, 56)), "#140c08")
    for x in (17, 43):
        p.tone(B(x, 31, 4.4, 25), WOOD, rx=x + 2.6)
    p.tone(P((14, 28), (50, 28), (50, 34), (14, 34)), WOOD, rx=36)
    p.c(ln([(16, 31), (48, 31)], .6), WOOD[2])
    cart = P((22, 46), (42, 46), (39.6, 56), (24.4, 56))
    p.tone(cart, STEEL, rx=34, by=53)
    p.tone(U(NG(26, 45.6, 3, 7), NG(31, 44.4, 3.4, 7), NG(36, 45.2, 3, 7)), GOLD, rx=32)
    for x in (27, 37):
        p.tone(O(x, 57.6, 2.6), ("#5c5048", "#3e3630", "#2a2420"))
    p.f(L([(10, 60), (54, 60)], 1.4), WOOD[2])
    return p


def mk_cavern():
    p = Pt()
    mound = U(I(EL(32, 58, 30, 46, 24), B(0, 0, 64, 58)), EL(32, 58, 30, 4, 18))
    p.tone(mound, ("#a39b8c", "#7f786c", "#5e584f"), rx=38, by=52, slant=6)
    mouth = U(I(EL(32, 58, 17, 28, 20), B(0, 0, 64, 58)))
    p.c(mouth, "#140c08")
    p.s(I(EL(32, 58, 10, 18, 16), B(0, 0, 64, 58)), "#3a1f4a")
    for x, h in ((19, 7), (24, 12), (30, 9), (35.6, 13), (41, 8), (45, 5)):
        top = 58 - 28 * math.sqrt(max(0, 1 - ((x - 32) / 17) ** 2))
        p.a(P((x - 2, top - .4), (x, top + h), (x + 2, top - .4)), "#a39b8c")
    for x in (24, 31, 38):
        p.a(P((x - 1.6, 58), (x, 51), (x + 1.6, 58)), "#7f786c")
    return p


def mk_fort():
    p = Pt()
    SB = ("#d8d2c4", "#a8a294", "#7a7568")
    keep = P((14, 58), (14, 22), (50, 22), (50, 58))
    p.tone(keep, SB, rx=36, by=54)
    for k in range(5):
        p.tone(B(13 + k * 8, 14, 6, 8.6), SB, rx=None)
    p.c(U(B(26, 42, 12, 16), I(NG(32, 42, 6, 12), B(0, 0, 64, 42))), "#2a1a10")
    p.c(B(19, 30, 3, 6), "#2a1a10"); p.c(B(42, 30, 3, 6), "#2a1a10")
    for y in (28, 38, 48):
        p.c(ln([(14, y), (24, y)], .7), SB[2]); p.c(ln([(40, y), (50, y)], .7), SB[2])
    p.f(L([(32, 14), (32, 2)], 1.6), WOOD[2]); p.tone(P((33, 2), (46, 5.4), (33, 9)), WAX)
    return p


def mk_hero():
    p = Pt()
    for side in (1, -1):
        for k in range(7):
            a = math.radians(110 + k * 23)
            x = 32 - side * 24 * math.cos(a); y = 33 + 25 * math.sin(a)
            leaf = affinity.rotate(EL(x, y, 2.8, 5.6, 8), (-25 - k * 23) * side, origin=(x, y))
            p.tone(leaf, ("#f2d27a", "#c8962c", "#94691c"))
    p.tone(P((29, 44), (35, 44), (35, 11), (32, 4), (29, 11)), STEEL, rx=32, slant=0)
    p.c(ln([(32, 12), (32, 40)], .7), STEEL[2])
    p.tone(P((20, 43), (44, 43), (44, 48), (20, 48)), GOLD, rx=34)
    p.tone(B(29.6, 48, 4.8, 8), LEATHER)
    p.tone(O(32, 59, 3.6), WAX)
    return p


def mk_camp():
    p = Pt()
    TENT = ("#f4ead0", "#d9c79a", "#b8a57a")
    tent = P((4, 56), (32, 10), (60, 56))
    p.tone(tent, TENT, rx=32, slant=0)
    for x0, x1 in ((18, 26), (40, 46)):
        p.s(I(tent, P((x0, 56), (32, 10), (x1, 56))), WAX[0])
    p.c(P((22, 56), (32, 30), (42, 56)), "#2a1a10")
    p.tone(P((22, 56), (32, 30), (27, 56)), TENT)
    p.f(L([(32, 10), (32, 2)], 1.6), WOOD[2]); p.tone(P((33, 1.6), (44, 4.4), (33, 7.4)), WAX)
    p.f(L([(2, 58), (62, 58)], 1.6), "#6f8f45")
    return p


def mk_dragon():
    p = Pt(); DR = ("#f08a4a", "#d0562a", "#963a18")
    for side in (1, -1):
        wing = P((32, 30), (8, 6), (12, 18), (4, 22), (12, 30), (6, 38), (20, 38))
        if side == -1:
            wing = mir(wing)
        p.tone(wing, ("#e8a06a", "#c06a38", "#8a4420"), by=30)
    body = U(EL(32, 46, 14, 14, 16), P((22, 58), (42, 58), (40, 46), (24, 46)))
    p.tone(body, DR, rx=34, by=54)
    p.tone(P((26, 44), (38, 44), (36, 58), (28, 58)), ("#f6d89a", "#e0b468", "#b88a3c"), rx=None)
    for y in (48, 52, 56):
        p.c(ln([(27.6, y), (36.4, y)], .6), "#b88a3c")
    head = P((22, 30), (24, 20), (32, 16), (40, 20), (42, 30), (38, 36), (26, 36))
    p.tone(head, DR, rx=34)
    p.tone(P((24, 21), (20, 10), (27, 18)), BONE, rx=None); p.tone(mir(P((24, 21), (20, 10), (27, 18))), BONE, rx=None)
    p.c(P((25, 25), (30, 26.6), (29.4, 28.4), (25.6, 27.6)), "#f2d27a"); p.c(mir(P((25, 25), (30, 26.6), (29.4, 28.4), (25.6, 27.6))), "#f2d27a")
    p.a(B(27.4, 25.8, 1.1, 2.4), INK); p.a(B(35.5, 25.8, 1.1, 2.4), INK)
    p.c(O(29.6, 32.6, .8)); p.c(O(34.4, 32.6, .8))
    for x in (22, 42):
        p.tone(P((x - 4, 58), (x - 2, 52), (x + 2, 52), (x + 4, 58)), DR)
    p.f(P((44, 52), (54, 50), (60, 42), (56, 54), (44, 58)), DR[1])
    return p


RACES = {"pr-amazons": amazons, "pr-amazons-f": amazons_f, "pr-sorcerers": sorcerers, "pr-sorcerers-f": sorcerers_f}
POWERS = {"bivouacking": pw_bivouacking, "diplomat": pw_diplomat, "dragon": pw_dragon, "fortified": pw_fortified,
          "heroic": pw_heroic, "spirit": pw_spirit, "underworld": pw_underworld}
MARKERS = {"mine": mk_mine, "cavern": mk_cavern, "fort": mk_fort, "hero": mk_hero, "camp": mk_camp, "dragon": mk_dragon}


# ======================================================================= TOKEN VARIANTS (ghoul army, spirit)
PLAYERS = ["#e4572e", "#2e86ab", "#3fa34d", "#9b5de5", "#f2a900"]
TSH = "M6 6H58V30C58 50 44 62 32 68C20 62 6 50 6 30Z"
ORD = ['<rect x="0" y="0" width="64" height="18"/>', '<path d="M-4 4 8-4 72 56 60 64Z"/>',
       '<path d="M0 50 32 24 64 50V64L32 38 0 64Z"/>', '<rect x="32" y="0" width="32" height="72"/>',
       f'<path d="{TSH}" fill="none" stroke="#000" stroke-width="13"/>']
NS = 'xmlns="http://www.w3.org/2000/svg"'


def _mix(a, b, t):
    a = [int(a[i:i + 2], 16) for i in (1, 3, 5)]; b = [int(b[i:i + 2], 16) for i in (1, 3, 5)]
    return "#" + "".join(f"{round(x + (y - x) * t):02x}" for x, y in zip(a, b))


def _bez(p0, p1, p2, p3, n=10):
    return [tuple((1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d for a, b, c, d in zip(p0, p1, p2, p3))
            for t in [k / n for k in range(1, n + 1)]]


SHIELD = Polygon([(6, 6), (58, 6), (58, 30)] + _bez((58, 30), (58, 50), (44, 62), (32, 68)) + _bez((32, 68), (20, 62), (6, 50), (6, 30)))


def token_ghoul(i):
    """Ghoul army: the player's colour soured towards grave-green, torn edges, sickly glow, bone badge."""
    from geo import to_d
    col = _mix(PLAYERS[i], "#55704c", .5)
    torn = D(SHIELD, P((6, 14), (11, 17), (6, 20)), P((58, 22), (53, 26), (58, 29)), P((14, 48), (19, 50), (16, 54)),
             P((48, 46), (44, 51), (50, 53)), P((28, 66), (32, 61), (36, 66)), P((22, 6), (25, 10.4), (28, 6)), P((40, 6), (43, 9.6), (46, 6)))
    d = to_d(torn, .05)
    return (f'<svg {NS} viewBox="0 0 64 72" width="64" height="72"><defs><clipPath id="g"><path d="{d}"/></clipPath>'
            f'<filter id="gl" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2"/></filter></defs>'
            f'<path d="{d}" fill="none" stroke="#a6f08a" stroke-width="4" opacity=".7" filter="url(#gl)"/>'
            f'<path d="{d}" fill="{col}"/><g clip-path="url(#g)" fill="#0c1a08" opacity=".32">{ORD[i]}</g>'
            f'<g clip-path="url(#g)" fill="#a6f08a" opacity=".55"><path d="M10 6h4v5a2 2 0 0 1-4 0zM30 6h3v8a1.5 1.5 0 0 1-3 0zM47 6h3v4a1.5 1.5 0 0 1-3 0z"/></g>'
            f'<path d="{d}" fill="none" stroke="#1a2a14" stroke-width="2.6" stroke-linejoin="round"/>'
            f'<circle cx="32" cy="32" r="15" fill="#dfe6cf" stroke="#1a2a14" stroke-width="1.8"/>'
            f'<circle cx="52" cy="60" r="9.5" fill="#2f4a2c" stroke="#e8dcc0" stroke-width="1.6"/>'
            f'<circle cx="52" cy="60" r="10.6" fill="none" stroke="#1a2a14" stroke-width="1.2"/></svg>\n')


def token_spirit(i):
    """Spirit army: pale, see-through, wispy cyan outline and a trailing wisp instead of a point."""
    col = _mix(PLAYERS[i], "#e8f8fc", .55)
    wisp = "M6 6H58V30C58 46 48 56 40 62C44 66 42 70 36 70C38 66 34 64 32 68C28 64 24 66 22 70C20 66 22 62 24 62C14 56 6 46 6 30Z"
    return (f'<svg {NS} viewBox="0 0 64 72" width="64" height="72"><defs><clipPath id="s"><path d="{wisp}"/></clipPath>'
            f'<filter id="sg" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.4"/></filter></defs>'
            f'<path d="{wisp}" fill="#bff0ff" opacity=".6" filter="url(#sg)"/><g opacity=".78">'
            f'<path d="{wisp}" fill="{col}"/><g clip-path="url(#s)" fill="#1c4a5a" opacity=".18">{ORD[i]}</g>'
            f'<path d="{wisp}" fill="none" stroke="#5fb8d4" stroke-width="2.2" stroke-linejoin="round" stroke-dasharray="7 2.5 2 2.5"/>'
            f'<circle cx="32" cy="32" r="15" fill="#f4fcff" stroke="#5fb8d4" stroke-width="1.8"/>'
            f'<circle cx="52" cy="60" r="9.5" fill="#4f9ab4" stroke="#e8f8fc" stroke-width="1.6"/>'
            f'<circle cx="52" cy="60" r="10.6" fill="none" stroke="#2f6f86" stroke-width="1.2"/></g></svg>\n')
