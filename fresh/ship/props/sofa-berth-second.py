"""The figured moquette of Olympic's second-class sofa berths, read from E 89
(Greenwich 20503) laid flat with the camera of that plate: once on the long back,
once on the seat, once on the loose cushion, and compared with one another.

  across    368 mm from pagoda to pagoda. The figure is its own mirror about the
            pagoda and again half way between two of them, so half of it, 184 mm,
            is drawn and the sofa turns every other copy over.
  along     686 mm, 27 inches: INFERRED. 690 mm of cloth can be followed on the
            seat, from under the back to the front edge, and nothing comes twice;
            so the repeat is not shorter, and how much longer the plate does not show.

Here u runs across from the pagoda's axis, v down the cloth from the three bars
under the pagoda, both in mm; what is written in u and v below was read, to about
4 mm. The broad dark things and the scrolls beside them were read one by one. The
many fine pale curls between them are drawn in their manner, not one by one.

Colours: the White Star colour plate of about 1911 shows this sofa with a blue
green ground, cream scrolls, dull red and dark lines. E 89, blind to red, shows
leaves and flowers near black and the ground a middle grey, which agrees. The
hues are inferred from that print. How light the ground is lies between the two:
the print has it at a seventh of its white wall, the plate nearer to two fifths.

The sheet is a pile: the sofa gives it the roughness of the store's velvets, so
.5 below stands for all of that.
"""
import math

import numpy as np

from strokes import Sheet, blur, dome, prof

PX = 184 / 256
W, H = 184.0, 954 * PX
LOW = 406.0                                    # v at the foot of the sheet
GROUND, RED, NAVY, CREAM, FAINT, STEM = range(6)
PILE = [
    dict(colour=(.110, .172, .178), rough=.50), dict(colour=(.122, .028, .025), rough=.50), dict(colour=(.021, .025, .038), rough=.50),
    dict(colour=(.360, .325, .235), rough=.50), dict(colour=(.195, .238, .222), rough=.50),
    dict(colour=(.110, .105, .098), rough=.50)]


def smooth(pts, n=7):
    """Through all points, without corners."""
    p = np.asarray(pts, float)
    if len(p) < 3:
        return p
    q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    t = np.arange(n)[:, None] / n
    out = [.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(q, q[1:], q[2:], q[3:])]
    return np.vstack(out + [p[-1:]])


class Cloth(Sheet):
    """Drawn in two rounds: first the pale rims (`rims` true), then the figure over them."""
    rims, low = False, LOW

    def go(self, pts, w, mat, rim=None, ends=.35, n=7):
        """A line through places (u, v), w mm wide, thinner at its ends. `rim`: a pale thread each side."""
        q = smooth([(u, self.low - v) for u, v in pts], n)
        t = np.linspace(0, 1, len(q))
        k = ends + (1 - ends) * np.sin(math.pi * np.clip(t, .04, .96)) ** .6 if np.isscalar(w) else np.interp(t, np.linspace(0, 1, len(w)), w) / max(w)
        r = (w if np.isscalar(w) else max(w)) / 2 * k
        if self.rims:
            return rim is not None and self.path(q, r + 1.0, dome(r.max() + 1.0, .10), mat=rim, mode='set', level=0)
        return self.path(q, r, dome(r.max(), .16), mat=mat, mode='set', level=0)

    def blot(self, u, v, a, b=None, turn=0, mat=RED, rim=None):
        if self.rims:
            return rim is not None and self.disc(u, self.low - v, a + 1, dome(a, .1), ry=(b or a) + 1, turn=-turn, mat=rim, mode='set', level=0)
        return self.disc(u, self.low - v, a, dome(a, .16), ry=b or a, turn=-turn, mat=mat, mode='set', level=0)

    def fill(self, pts, mat, rim=None, n=5):
        q = [(u, self.low - v) for u, v in smooth(list(pts) + [pts[0]], n)[:-1]]
        if self.rims:
            return rim is not None and self.path(q + [q[0]], 1.3, dome(1.3, .1), mat=rim, mode='set', level=0)
        return self.poly(q, prof(('ovolo', 1.2, .16)), mat=mat, mode='set', level=0)

    def curl(self, u, v, r, start, turns=1.3, w=1.7, mat=CREAM, tail=0):
        """A scroll that winds inward; turns < 0: the other way about."""
        if self.rims:
            return
        t = np.linspace(0, 1, 22)
        a = math.radians(start) + 2 * math.pi * turns * t
        R = r * (1 - .80 * t)
        p = np.stack([u + R * np.cos(a), self.low - v - R * np.sin(a)], 1)
        if tail:
            d = p[0] - p[1]
            p = np.vstack([p[0] + d / np.hypot(*d) * tail, p])
        rr = np.linspace(.75, .5, len(p)) * w
        self.path(p, rr, dome(rr.max(), .12), mat=mat, mode='set', level=0)
        self.blot(u + r * .1, v, w * .7, mat=mat)


def pagoda(s):
    for x, y in ((0, -58), (13, -50), (26, -58), (8, -36), (20, -33), (0, -20)):      # pale scallops under it
        s.go([(x - 7, y - 3), (x, y + 5), (x + 7, y - 3)], 1.5, CREAM)
    s.go([(-2, -80), (4, -84), (12, -93), (18, -89), (23, -79), (30, -74), (37, -72)], [7, 8, 9, 8, 7, 6, 4], RED, CREAM)
    s.go([(36, -72), (46, -75), (53, -83)], 2.2, NAVY)
    for a in range(0, 360, 60):
        s.blot(57 + 5.5 * math.cos(math.radians(a)), -92 + 5.5 * math.sin(math.radians(a)), 2.4, mat=CREAM if a % 120 else NAVY)
    s.go([(-3, -103), (12, -103), (26, -101)], 2.6, NAVY, CREAM)
    for x in (4, 12, 20):
        s.go([(x, -127), (x, -107)], 2.4, NAVY if x != 12 else CREAM, ends=.9)
    s.go([(-3, -132), (14, -132), (30, -129)], 3.0, NAVY, CREAM)
    s.go([(28, -122), (36, -124), (43, -131)], [3, 4.5, 2], RED)
    s.go([(-3, -141), (17, -141), (34, -138)], 1.6, CREAM)
    s.go([(-3, -150), (18, -149), (38, -144)], 1.8, NAVY)
    s.go([(-3, -156), (20, -154), (42, -147)], 3.2, NAVY, CREAM)
    # What stands on the roof: a knob between two rising hooks.
    s.fill([(-4, -163), (3, -164), (8, -178), (4, -181), (0, -174), (-4, -178)], RED, NAVY)
    s.go([(2, -182), (6, -194), (15, -203), (20, -215)], [3, 3.5, 3, 1.4], NAVY, CREAM)
    s.go([(50, -196), (57, -184), (64, -170)], [2, 6, 5], RED, CREAM)
    s.go([(63, -175), (72, -169), (84, -168), (95, -174), (97, -183), (90, -188), (84, -184)], [4, 5, 5, 4.5, 4, 3, 2], NAVY, CREAM)
    s.curl(88, -180, 7, 90, 1)


def below(s):
    """From the bars to the two flowering branches."""
    for y in (-6, 0, 6):
        s.go([(-3, y), (14, y)], 2.8, NAVY, CREAM, ends=1)
    s.go([(3, 8), (11, 18), (20, 28), (31, 33), (40, 32), (46, 25), (47, 17), (42, 14)], [2, 3.4, 4.2, 4.6, 4.6, 4, 3, 1.6], NAVY, CREAM)
    s.go([(2, 10), (6, 21), (13, 32)], 2.2, NAVY)
    s.curl(35, 21, 8, 60, 1.1)
    s.go([(66, 5), (76, 7), (83, 15), (85, 25), (80, 36), (72, 42), (62, 45)], [1.6, 2.6, 4, 5, 4.6, 3.4, 1.6], NAVY, CREAM)
    s.curl(69, 23, 13, 100, 1.4, tail=4)
    s.go([(48, -4), (51, -12), (56, -22), (63, -29), (71, -29), (77, -21)], [2, 3, 4, 5, 5, 3], RED, CREAM)
    s.go([(45, -26), (49, -16), (50, -6)], 3.2, RED)
    # The knot on the shoulder of the wreath.
    s.go([(120, -2), (117, 8), (113, 18), (110, 24)], 4.6, NAVY, CREAM)
    s.go([(115, 13), (122, 13), (129, 15)], 4.2, NAVY)
    s.go([(135, 2), (129, 12), (130, 20), (125, 29), (116, 34), (104, 37)], [3, 4.4, 4.6, 4.4, 3, 1.6], NAVY, CREAM)
    s.go([(88, 18), (97, 20), (106, 28)], 3, CREAM)
    s.go([(89, 33), (94, 39), (101, 43)], 5, RED, CREAM)
    s.go([(107, 49), (114, 43), (122, 43), (129, 49)], 4.6, RED, CREAM)
    s.go([(109, 56), (114, 52), (120, 50)], 3.4, RED)
    # Fan of the shell.
    s.fill([(-6, 74), (0, 70), (6, 74), (9, 92), (0, 96), (-9, 92)], CREAM)
    for x, y, a in ((0, 44, 90), (6, 49, 35), (0, 55, 90), (10, 56, 45)):
        s.blot(x, y, 4.6, 2.2, math.radians(a), RED if y > 50 else NAVY)
    for x, y in ((18, 62), (25, 71), (32, 80), (41, 87)):
        s.blot(x, y, 5.4, 3.3, math.radians(62), RED, CREAM)
    s.go([(-3, 112), (6, 110), (13, 104), (20, 99), (30, 98), (39, 103)], [3, 3.4, 3, 3, 2.6, 1.4], NAVY, CREAM)
    s.go([(-3, 105), (4, 104), (9, 100)], 2.4, NAVY)
    s.go([(-4, 122), (0, 126), (6, 121)], 2.4, NAVY, CREAM)
    # A branch.
    s.go([(21, 107), (15, 117), (17, 130), (25, 140), (37, 144), (49, 142), (57, 138), (62, 130)], [2, 3.6, 5, 7, 6.5, 5, 4, 1.8], RED, CREAM)
    s.go([(22, 138), (26, 150), (25, 161), (17, 167)], [6, 5, 5, 4], RED, CREAM)
    s.fill([(36, 145), (43, 152), (48, 163), (57, 175), (46, 177), (39, 166), (36, 155)], RED, NAVY)
    s.fill([(45, 144), (54, 149), (62, 158), (54, 158), (47, 152)], RED, NAVY)
    for y in (150, 172, 192):
        s.go([(-7, y - 4), (0, y + 4), (7, y - 4)], 1.5, CREAM)


def wreath(s):
    for pts in ([(92, 50), (99, 57)], [(83, 63), (91, 71)], [(94, 66), (99, 76)], [(85, 78), (94, 86)], [(90, 91), (98, 100)], [(88, 106), (95, 116)], [(84, 119), (93, 126)]):
        s.go([pts[0], ((pts[0][0] + pts[1][0]) / 2 + 1.5, (pts[0][1] + pts[1][1]) / 2 - 1), pts[1]], 4.6, RED, CREAM)
    s.go([(92, 133), (99, 143), (110, 153)], 6, RED, CREAM)
    s.go([(89, 141), (98, 151), (106, 156)], 1.6, NAVY)
    s.go([(93, 159), (102, 167), (115, 168), (128, 166), (142, 167), (156, 160)], [2, 4, 4.6, 5, 5, 2], NAVY, CREAM)
    s.curl(166, 146, 15, 200, 1.5, w=2.1, tail=6)
    s.blot(165, 147, 2.2, mat=NAVY)
    # The jewel in its middle, a sprig under it, two small drops.
    s.go([(177, 35), (180, 28), (187, 28)], 3.6, NAVY, CREAM)
    s.blot(184, 62, 13, 17, 0, CREAM)
    s.blot(184, 62, 10.5, 14, 0, GROUND)
    s.blot(184, 65, 5.6, 8.5, 0, RED, NAVY)
    for x, y, a in ((174, 53, -60), (170, 64, 80), (177, 46, 20), (172, 76, 30), (180, 80, 0)):
        s.blot(x, y, 4.0, 1.9, math.radians(a), NAVY)
    s.go([(154, 103), (162, 108), (173, 108), (186, 107)], 2.6, NAVY, CREAM)
    for x in (160, 167, 174):
        s.blot(x, 105, 2.8, 1.5, math.radians(60), RED)
    s.blot(184, 105, 4.4, 5.4, 0, RED, NAVY)
    s.fill([(178, 132), (184, 127), (190, 132), (184, 143)], RED, NAVY)
    s.go([(184, 162), (184, 174)], 5, RED, CREAM)
    s.go([(176, 174), (184, 172), (192, 174)], 3, RED)
    # Jewels beside the shell.
    s.blot(60, 86, 6.5, 7.5, 0, CREAM)
    s.blot(60, 86, 4.0, 5, 0, NAVY)
    s.blot(60, 86, 2.0, 2.6, 0, CREAM)
    s.go([(66, 101), (69, 109), (73, 108)], 4.2, NAVY, CREAM)


def feather(s):
    """The two standing leaves and the heart over them, about the half way axis."""
    m = lambda pts: [(184 - d, v) for d, v in pts]
    s.go(m([(17, -128), (12, -105), (13, -80), (22, -55), (36, -32)]), 1.6, NAVY)
    for k in range(5):
        s.go(m([(20 + k * 3.4 + 2, -112 + k * 5), (17 + k * 5, -82 + k * 5), (27 + k * 5, -52 + k * 4)]), 1.6, CREAM)
    s.go(m([(60, -122), (50, -125), (40, -118), (33, -104), (35, -90), (40, -78)]), [2, 4, 5.5, 5, 6, 5], RED, CREAM)
    s.go(m([(39, -84), (47, -72), (54, -58), (56, -45)]), [5, 6, 5, 2], RED, CREAM)
    s.go(m([(38, -56), (44, -42), (50, -27)]), [2, 5, 6], RED, CREAM)
    s.go(m([(17, -129), (23, -148), (32, -165), (36, -183), (36, -202), (29, -219), (15, -226)]), [3, 4.4, 3.8, 3.8, 4, 4, 2], NAVY, CREAM)
    s.go(m([(20, -134), (28, -139), (36, -137)]), 6, RED, CREAM)
    s.go(m([(0, -178), (2, -196), (8, -214)]), [2, 4, 5], RED, CREAM)
    s.go(m([(7, -186), (13, -196)]), 3, RED)
    s.curl(166, -196, 10, 250, 1.2)
    s.curl(160, -160, 7, 60, 1.1)
    for d, v in ((3, -92), (4, -80), (13, -66)):
        s.blot(184 - d, v, 2.8, mat=RED)
    s.blot(184, -44, 4.5, 6, 0, RED, CREAM)
    s.blot(176, -45, 5.2, 3, math.radians(10), RED, CREAM)
    s.blot(178, -55, 3.2, mat=RED)


def flower(s):
    """The crowned flower on its stem, the netted leaf, the lower branch."""
    s.go([(0, 322), (0, 360), (0, 402)], 5.5, STEM, ends=1)
    s.fill([(-4, 272), (8, 274), (20, 288), (34, 288), (37, 300), (32, 314), (20, 324), (0, 330), (-4, 330)], CREAM)
    s.fill([(-4, 276), (7, 278), (19, 292), (32, 292), (34, 301), (29, 312), (18, 321), (0, 326), (-4, 326)], FAINT)
    s.go([(38, 300), (32, 313), (21, 323)], 2.2, NAVY)
    s.fill([(-5, 254), (5, 254), (10, 259), (10, 266), (15, 268), (17, 277), (20, 283), (13, 283), (7, 275), (0, 271), (-5, 272)], RED, CREAM, 2)
    s.fill([(20, 287), (20, 272), (26, 268), (29, 263), (35, 264), (33, 270), (35, 280), (30, 284)], RED, CREAM, 2)
    s.fill([(34, 284), (40, 281), (43, 277), (50, 276), (45, 284), (44, 292), (40, 303), (36, 302), (38, 292)], RED, CREAM, 2)
    s.blot(0, 306, 4.4, 17, 0, RED)
    for x, y, a in ((6, 293, 115), (8, 303, 125), (8, 313, 150), (4, 319, 160)):
        s.blot(x, y, 7, 2.8, math.radians(a), RED)
    s.go([(78, 268), (69, 270), (62, 280), (58, 290), (56, 299)], [5, 4.5, 4.5, 4, 1.6], RED, CREAM)
    s.go([(-3, 378), (8, 377), (13, 369), (20, 361)], 3.2, NAVY, CREAM)
    s.go([(23, 359), (30, 357)], 3.4, RED)
    # The lower branch: a pale leaf with saw edges.
    s.fill([(28, 396), (40, 380), (56, 370), (76, 367), (88, 359), (90, 372), (74, 388), (54, 398), (38, 402)], FAINT)
    s.go([(28, 393), (36, 383), (45, 374)], 4.6, RED, CREAM)
    s.go([(49, 372), (54, 364), (58, 357)], 4.4, RED, CREAM)
    s.go([(52, 370), (64, 366), (75, 366), (86, 357)], [3, 5, 6, 3], RED, CREAM)
    s.go([(66, 365), (70, 356)], 4, RED)
    s.go([(70, 385), (80, 379), (92, 374)], 4.6, RED, CREAM)
    s.go([(38, 402), (54, 399), (66, 394), (76, 387)], 2, NAVY)
    # Upper end of the sheet, on the seat under the back: two drops in a pale ring.
    s.blot(69, -228, 12, 9, 0, CREAM)
    s.blot(69, -228, 9.5, 6.5, 0, GROUND)
    s.blot(64, -225, 3, 4, 0, NAVY)
    s.blot(71, -226, 3, 4, 0, NAVY)
    s.go([(24, -236), (31, -226), (33, -215)], 3.6, RED, CREAM)
    s.go([(70, -262), (74, -252), (74, -243)], 4, RED, CREAM)
    s.blot(0, -235, 4, 6, 0, RED, CREAM)


LEAF = [(125, 163), (130, 172), (132, 190), (134, 208), (131, 217), (125, 226), (122, 214), (120, 202), (109, 188), (110, 182), (119, 181), (123, 173)]


def netted(s):
    """What only the cushion shows; it lies 8 mm lower on the back's ruler, so `draw` shifts it."""
    s.go([(121, 160), (110, 152), (98, 158), (96, 170), (105, 178)], 2.2, CREAM)
    s.curl(110, 166, 11, 20, 1.2, w=2)
    s.go([(122, 153), (138, 156), (147, 172), (149, 196), (149, 216), (142, 230), (128, 239)], [2.4, 3.4, 3.6, 3.4, 3.4, 3, 1.8], CREAM)
    s.fill(LEAF, RED, NAVY)
    q = np.array(LEAF, float)
    for i in range(12):
        for j in range(5):
            u, v = 109 + j * 5.6 + (i % 2) * 2.8, 168 + i * 4.7
            hit = False
            for (x0, y0), (x1, y1) in zip(q, np.roll(q, -1, 0)):
                if (y0 > v) != (y1 > v) and u < x0 + (x1 - x0) * (v - y0) / (y1 - y0):
                    hit = not hit
            if hit:
                s.blot(u, v, 1.1, mat=CREAM)
    s.fill([(147, 176), (149, 181), (145, 189), (140, 190), (141, 182)], RED, NAVY)
    s.go([(47, 173), (56, 180), (70, 182), (84, 180), (98, 176)], [2, 4, 5, 5, 2], NAVY, CREAM)
    for x in (56, 65, 74, 83, 92):
        s.blot(x, 176, 4, 1.7, math.radians(50), RED)
    for u, v, r in ((37, 206, 12), (91, 214, 9)):
        for a in range(0, 360, 45):
            s.blot(u + r * .72 * math.cos(math.radians(a)), v + r * .72 * math.sin(math.radians(a)), r * .3, mat=CREAM)
        s.blot(u, v, r * .3, mat=RED)
    s.go([(44, 198), (48, 206), (44, 214)], 3, NAVY)
    s.fill([(166, 182), (174, 186), (184, 194), (190, 194), (190, 214), (182, 210), (171, 201)], RED, CREAM)
    for y in (222, 234, 246):
        s.go([(178, y - 5), (184, y), (190, y - 5)], 3.4, RED, CREAM)
    s.blot(160, 204, 3.6, mat=RED)


def curls(s, rng):
    """Fine pale scrolls in whatever is empty: large ones first, then smaller between them."""
    put = []
    cell = s.px
    for n in range(9000):
        r = rng.uniform(9, 15) if n < 900 else rng.uniform(5.5, 9) if n < 3500 else rng.uniform(2.6, 5)
        u, v = rng.uniform(r, W - r), rng.uniform(LOW - H + r + 2, LOW - r - 2)
        if any(math.hypot(u - a, v - b) < r + c - .6 for a, b, c in put):
            continue
        i, j, k = int((LOW - (LOW - H) - (LOW - v)) / cell), int(u / cell), int((r + 1.2) / cell)
        if (s.M[max(0, i - k):i + k, max(0, j - k):j + k] != GROUND).mean() > .03:
            continue
        put.append((u, v, r))
        a, way = rng.uniform(0, 360), rng.choice((-1, 1))
        if r < 5:                                       # a bud of two or three small leaves
            for k in range(rng.integers(2, 4)):
                q = math.radians(a + k * 70)
                s.blot(u + r * .45 * math.cos(q), v + r * .45 * math.sin(q), r * .5, r * .26, q, mat=FAINT)
            continue
        s.curl(u, v, r * .8, a, way * rng.uniform(.75, 1.15), w=1.5, mat=CREAM if r > 9 and rng.random() < .35 else FAINT, tail=r * .3)
        for k in range(3 if r > 9 else 2):              # leaves along its back
            q = math.radians(-a - way * (50 + k * 75))
            s.blot(u + r * .92 * math.cos(q), v + r * .92 * math.sin(q), min(3.4, r * .3), min(1.5, r * .16), q + way * .9, mat=FAINT)
    return len(put)


def tufts(s, rng, size=2 * PX):
    """The figure as the loom sets it: each tuft has one colour, 7 to the cm."""
    h, w = s.H.shape
    lean = blur(rng.standard_normal((h, w)).astype(np.float32), 2.0)
    lean *= .22 / lean.std()
    n = size / s.px
    y, x = np.mgrid[:h, :w]
    i = np.clip(((np.floor((y + lean / s.px) / n) + .5) * n).astype(int), 0, h - 1)
    j = np.clip(((np.floor((x + np.roll(lean, 17, 0) / s.px) / n) + .5) * n).astype(int), 0, w - 1)
    s.M, s.H = s.M[i, j], s.H[i, j] * .8


def cord():
    """The cord sewn on the edges, laid open: E 89 shows pale and dark strands in turn
    (foot of the cushion), E 90 its twist. Which dyes: inferred."""
    s = Sheet(184.0, 16 * PX, PX, over=3, seed=5)
    h, w = s.H.shape
    y, x = np.mgrid[:h, :w]
    t = (x / w * 23 + y / h) % 1 * 2               # two strands to a turn of 8 mm
    k = t % 1
    s.M[:] = np.where(t < 1, GROUND, STEM)
    s.M[(t < 1) & (abs(k - .5) < .20)] = FAINT
    s.H += (1.5 * np.sqrt(np.maximum(0, 1 - (2 * k - 1) ** 2))).astype(np.float32)
    s.tone *= (.9 + .1 * np.sin(math.pi * k)).astype(np.float32)
    return s


def draw():
    s = Cloth(W, H, PX, over=3, seed=89)
    for s.rims in (True, False):
        for f, down in ((pagoda, 0), (below, 0), (wreath, 0), (feather, 0), (flower, 0), (netted, 8)):
            s.low = LOW - down
            f(s)
    s.low = LOW
    curls(s, np.random.default_rng(89))
    tufts(s, np.random.default_rng(8))
    # Tufts stand in rows, and no two lean quite alike: fine grain in colour and height.
    h, w = s.H.shape
    y, x = np.arange(h) / h, np.arange(w) / w
    rows = -np.cos(2 * np.pi * h * s.px / (2 * PX) * y)[:, None] - np.cos(2 * np.pi * w * s.px / (2 * PX) * x)[None, :]
    grain = np.random.default_rng(7).standard_normal((h, w)).astype(np.float32)
    grain = blur(np.pad(grain, 12, 'wrap'), 1.6)[12:-12, 12:-12]
    grain /= grain.std()
    s.H += (.030 * rows + .022 * grain).astype(np.float32)
    s.tone *= (1 + .035 * rows + .045 * grain).astype(np.float32)
    return {'cloth': (s, PILE), 'cord': (cord(), PILE)}
