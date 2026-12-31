"""Drawn pieces of the chaise longue of B-58: its cover, its gimp, and the loose
cushion with a white flowered silk of its own.

The cushion is drawn after H1728, laid flat from its four corners. There, in
shares of its breadth and height from the upper left corner, bows lie at
(.170 .150) (.700 .175) (.420 .450) (.160 .770) (.690 .765), bunches of flowers
at (.440 .160) (.170 .460) (.690 .460) (.420 .770). So it is one rectangular
repeat of .530 x .610: laurel runs from bow to bow, fine sprays from bunch to
bunch, and they cross half way.

Hues of the cushion are inferred: the plate shows a white ground, laurel and
flowers of a middle tone.
"""
import math

import numpy as np

from _trellis_b58 import SILK, fringe_gimp, trellis
from strokes import Sheet, dome

W, H, PX = 430.0, 450.0, 1.12
WHITE, LAUREL, PALE, ROSE, DARK, BRAID, SHADE = range(7)
CUSHION = [
    dict(colour=(.720, .680, .590), rough=.42), dict(colour=(.235, .250, .135), rough=.46), dict(colour=(.430, .420, .290), rough=.50),
    dict(colour=(.450, .245, .200), rough=.48), dict(colour=(.140, .145, .078), rough=.46), dict(colour=(.560, .430, .275), rough=.60), dict(colour=(.250, .175, .095), rough=.60)]
P, Q = .530 * W, .610 * H                       # one repeat
X0, Y0 = .170 * W, H - .150 * H                 # a bow


def laurel(s, a, b, rng):
    """Bow to bow: leaves in pairs, all pointing up the cloth, none where the sprays cross."""
    a, b = np.array(a, float), np.array(b, float)
    d = b - a
    l = np.hypot(*d)
    c = d / l
    n = np.array([-c[1], c[0]])
    turn = math.atan2(c[1], c[0])
    s.path(np.stack([a + c * 12, b - c * 12]), .7, dome(.7, .10), mat=LAUREL)
    for i in range(13):
        t = .11 + .75 * i / 12
        if abs(t - .47) < .05:
            continue
        for side in (-1, 1):
            p = a + c * (l * t + side * 1.8) + n * side * 1.2
            s.leaf(p[0], p[1], 14.5 * rng.uniform(.8, 1.15), 4.0 * rng.uniform(.75, 1.15), turn + side * rng.uniform(.40, .72), h=.22, bend=-side * .07, mat=(PALE, LAUREL, LAUREL, LAUREL, DARK)[rng.integers(5)])
            if rng.random() < .5:   # berries and small shoots beside the leaves
                e = p + n * side * rng.uniform(5.5, 8) + c * 5
                s.leaf(e[0], e[1], 5.5, 2.4, turn + side * .9, h=.12, vein=False, mat=PALE)


def spray(s, a, b, rng):
    """Bunch to bunch: a thin branch with little leaves and buds."""
    a, b = np.array(a, float), np.array(b, float)
    d = b - a
    l = np.hypot(*d)
    c = d / l
    n = np.array([-c[1], c[0]])
    for lo, hi in ((.14, .455), (.545, .86)):
        t = np.linspace(lo, hi, 20)
        wave = 2.6 * np.sin(np.pi * 6 * t)
        s.path(a + d * t[:, None] + n * wave[:, None], .45, dome(.45, .08), mat=PALE)
        for q in np.linspace(lo, hi, 11):
            p = a + d * q + n * 2.6 * math.sin(np.pi * 6 * q)
            for side in (-1, 1):
                turn = math.atan2(c[1], c[0]) + side * rng.uniform(.6, 1.2)
                r = rng.uniform(5, 9.5)
                e = p + r * np.array([math.cos(turn), math.sin(turn)])
                s.path(np.stack([p, e]), .32, dome(.32, .06), mat=PALE)
                s.leaf(e[0], e[1], 4.6, 2.1, turn + side * .2, h=.12, vein=False, mat=PALE)
                if rng.random() < .45:
                    m = (p + e) / 2
                    s.leaf(m[0], m[1], 4.2, 1.8, turn - side * .8, h=.11, vein=False, mat=PALE)


def knot(s, x, y):
    """Ribbon tied where the laurels cross: loops up, tails down, all very fine."""
    t = np.linspace(0, 1, 26)
    for side in (-1, 1):
        a = 2 * np.pi * t
        s.path(np.stack([x + side * (7.5 * (1 - np.cos(a)) * .62 + 1.5 * np.sin(a)), y + 10 * np.sin(a) * .55 + 11 * (1 - np.cos(a)) * .55], 1), .7, dome(.7, .13), mat=PALE)
        s.path(np.stack([x + side * (2 + 9 * t + 1.6 * np.sin(7 * t)), y - 3 - 17 * t], 1), .65, dome(.65, .12), mat=PALE)
        for k in range(3):
            s.leaf(x + side * 3, y - 1 + k, 8.5, 3.0, math.pi / 2 - side * (.9 + .55 * k), h=.16, vein=False, mat=LAUREL)
    s.disc(x, y, 3.0, dome(3.0, .25), mat=PALE)


def bunch(s, x, y, rng, turned):
    """A rose, a second flower half open, leaves and sprigs round them."""
    f = -1 if turned else 1
    for i in range(15):
        a = 2 * np.pi * i / 15 + rng.uniform(-.15, .15)
        r = rng.uniform(22, 38)
        q = np.linspace(0, 1, 8)
        bend = rng.uniform(-3, 3)
        px, py = x + r * q * math.cos(a) - bend * np.sin(np.pi * q) * math.sin(a), y + r * q * math.sin(a) + bend * np.sin(np.pi * q) * math.cos(a)
        s.path(np.stack([px, py], 1), .45, dome(.45, .08), mat=PALE)
        for u in (.55, .78, 1.0):
            e = rng.choice((-1, 1))
            s.leaf(np.interp(u, q, px), np.interp(u, q, py), rng.uniform(5, 8), 2.4, a + e * rng.uniform(.3, .9), h=.13, vein=False, mat=LAUREL if rng.random() < .4 else PALE)
    for a, r in ((2.7, 11), (3.5, 10), (.2, 14), (-.5, 12), (-1.7, 10), (1.4, 12), (2.1, 9)):
        s.leaf(x + f * 9 * math.cos(a), y + 9 * math.sin(a), r + 1, 4.2, a if f > 0 else math.pi - a, h=.28, bend=.08, mat=LAUREL if r > 11 else DARK)
    # Many small blossoms: the plate has them as a scatter of dots, not one head.
    for dx, dy, r, k in ((-10, 5, 6.2, 6), (1, -6, 5.4, 5), (3, 9, 4.6, 5), (-17, -6, 4.2, 5), (15, 3, 4.4, 5), (-4, -16, 3.8, 5), (9, 18, 3.4, 5), (-12, 17, 3.6, 5), (20, -11, 3.2, 5)):
        s.rosette(x + f * dx, y + dy, r, k, .42, dx * .3, mat=ROSE if (dx + dy) % 3 else PALE)
        s.disc(x + f * dx, y + dy, r * .28, dome(r * .28, .1), mat=DARK)
    # The tulip that hangs out at the side, dark in the plate.
    for a in (-.55, -.15, .25):
        s.leaf(x + f * 14, y - 7, 11, 4.4, a if f > 0 else math.pi - a, h=.26, mat=ROSE)
    s.path(np.stack([x + f * np.linspace(3, 14, 8), y - 3 - 4 * np.linspace(0, 1, 8) ** 2], 1), .5, dome(.5, .1), mat=LAUREL)


def creases(s, rng):
    """Folds of the slack, places read from the plate: fans out of the lower
    left corner, along the foot, across the upper left and the left edge."""
    seen = [((.02, .93), (.20, .83), 7), ((.05, .97), (.29, .90), 6), ((.10, .84), (.27, .985), 9), ((.17, .90), (.28, .99), 7), ((.34, .985), (.44, .93), 7), ((.42, .93), (.55, .985), 10),
            ((.46, .90), (.57, .97), 7), ((.05, .57), (.13, .62), 10), ((.045, .66), (.12, .72), 7), ((.04, .77), (.10, .86), 9), ((.03, .50), (.12, .53), 7), ((.12, .05), (.03, .19), 7),
            ((.17, .02), (.06, .26), 8), ((.46, .055), (.34, .035), 6), ((.60, .05), (.75, .025), 7), ((.68, .085), (.80, .03), 5), ((.72, .985), (.66, .92), 7), ((.97, .95), (.84, .88), 8), ((.96, .06), (.86, .13), 7)]
    M = s.M.copy()
    for (x0, y0), (x1, y1), w in seen:
        t = np.linspace(0, 1, 24)
        bow_ = rng.uniform(-.012, .012)
        x, y = x0 + (x1 - x0) * t + bow_ * np.sin(np.pi * t), y0 + (y1 - y0) * t
        s.path(np.stack([x * W, H - y * H], 1), w * np.sin(np.pi * np.clip(t * .94 + .03, 0, 1)) ** .7 + .3, dome(w, w * .16))
    s.M[:] = M
    s.H += (.35 * s.noise(38, 60, octaves=2)).astype(np.float32)


def cushion():
    s = Sheet(W, H, PX, over=3, seed=1728)
    rng = np.random.default_rng(1728)
    bows = [(X0 + (i + o) * P, Y0 - (j + o) * Q) for i in range(-1, 3) for j in range(-1, 3) for o in (0, .5)]
    bunches = [(X0 + (i + o + .5) * P, Y0 - (j + o) * Q) for i in range(-1, 3) for j in range(-1, 3) for o in (0, .5)]
    for x, y in bunches:
        for k in (-1, 1):
            spray(s, (x, y), (x + k * P / 2, y + Q / 2), rng)
    for x, y in bows:
        for k in (-1, 1):
            laurel(s, (x, y), (x + k * P / 2, y + Q / 2), rng)
    for i, (x, y) in enumerate(bunches):
        bunch(s, x, y, rng, i % 2)
    for x, y in bows:
        knot(s, x, y)
    s.H = s.H.astype(np.float32)
    creases(s, rng)
    return s


def braid(length=48.0, high=12.0):
    """Edge of the cushion: a flat braid with a dark zigzag on a pale ground."""
    s = Sheet(length, high, .3, over=3, seed=9)
    n = round(length / 12)
    t = np.linspace(-1, n + 1, (n + 2) * 16)
    for y in (1.0, high - 1.0):
        s.path([(-2, y), (length + 2, y)], 1.0, dome(1.0, .6), twist=1.8, mat=0)
    for k in (-1, 1):
        s.path(np.stack([t * 12, high / 2 + k * 3.0 * np.sin(2 * np.pi * t)], 1), 1.1, dome(1.1, .7), twist=2.0, mat=1 if k > 0 else 0)
    return s


def draw():
    white, line, shade = CUSHION[WHITE], CUSHION[BRAID], CUSHION[SHADE]
    return {'cloth': (trellis(), SILK), 'gimp': (fringe_gimp(), [line, shade]), 'cushion': (cushion(), CUSHION), 'braid': (braid(), [white, shade])}
