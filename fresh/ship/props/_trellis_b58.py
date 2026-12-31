"""The trellis silk of B-58, read from H1728 at 7200 pixels: upright front of the
chaise longue, laid flat there at 5 pixels to the mm, and the front border of
the armchair. For sofa-trellis and chair-side-b58; free to chair-arm-b58.

    from _trellis_b58 import SILK, trellis
    def draw(): return {'cloth': (trellis(), SILK)}

  repeat    102.6 mm across, 75.4 mm along. On the front of the chaise the
            lattice fits a plane to 1 to 3 mm, and there it is .73 to .75 as
            long as broad.
  bands     one way (\\) a twisted garland of leaves, 5 mm, five leaves to a
            side; the other way (/) a ribbon of 2.4 mm in small steps.
  crossing  a bow: two loops to one side, a fan of four leaves along the cloth.
  diamond   two sprigs side by side across, 30 mm apart, each a flower of four
            petals with two leaves under it.

A woven silk: figure and ground have ONE dye and differ by the way of their
threads (metal 0 up the cloth, 1 across: crew/PROPS.md). So the figure is dark
on the seat and light on the upright border, as in the plate. The material that
takes this sheet needs `silk: true`. Hue inferred: old gold, after the silk of
Olympic's Louis XVI room (1935, lot 3677). Which petals and leaves are single
threads the plate does not show: the finest drawing is inferred.
"""
import math

import numpy as np

from strokes import Sheet, dome

ACROSS, ALONG, APART = 102.6, 75.4, 30.0
GROUND, FIGURE, LINE = range(3)
# silk-plain of the store is .530 .390 .240; the figure holds a little more dye
# because its threads lie closer.
SILK = [dict(colour=(.500, .365, .215), rough=.56, metal=0), dict(colour=(.330, .232, .125), rough=.40, metal=1), dict(colour=(.250, .172, .088), rough=.46, metal=1)]


def rib(s, pitch=1.15, amp=.045):
    """Ribs of the weft. They meet at the edges of the piece."""
    h, w = s.H.shape
    y, x = np.arange(h) / h, np.arange(w) / w
    n, m = round(s.h / pitch), round(s.w / (pitch * 1.3))
    wave = np.sin(2 * np.pi * n * y)[:, None] * (.7 + .3 * np.sin(2 * np.pi * m * x)[None, :])
    s.H += (amp * wave).astype(np.float32)
    s.tone *= (1 + .05 * wave).astype(np.float32)


def garland(s, a, b, flip):
    """Leaves laid over one another round a stem, from bow to bow."""
    (x0, y0), (x1, y1) = a, b
    l, turn = math.hypot(x1 - x0, y1 - y0), math.atan2(y1 - y0, x1 - x0)
    c, n = np.array([math.cos(turn), math.sin(turn)]), np.array([-math.sin(turn), math.cos(turn)])
    t = np.linspace(0, l, 60)
    way = np.array([x0, y0]) + t[:, None] * c + (1.0 * np.sin(2 * np.pi * t / l * 2.5 + flip))[:, None] * n
    s.path(way, .75, dome(.75, .10), mat=LINE)
    k = 6
    for i in range(k):
        d = l * (i + .62) / k
        for side in (-1, 1):
            at = np.array([x0, y0]) + c * (d + side * 1.7) + n * side * .5
            s.leaf(at[0], at[1], 7.8, 4.3, turn + side * .42, h=.20, bend=-side * .06, vein=False, mat=FIGURE)
        # The shaded half of each turn.
        p = np.array([x0, y0]) + c * (d + 2.6)
        s.disc(p[0], p[1], 2.5, dome(1.0, .06), ry=1.0, turn=turn + .25, mat=LINE)


def ribbon(s, a, b):
    """A narrow ribbon that goes in small steps."""
    (x0, y0), (x1, y1) = a, b
    t = np.linspace(0, 1, 90)
    turn = math.atan2(y1 - y0, x1 - x0)
    saw = 1.05 * np.sin(2 * np.pi * t * 5) + .35 * np.sin(2 * np.pi * t * 10 + .8)
    q = np.stack([x0 + (x1 - x0) * t - math.sin(turn) * saw, y0 + (y1 - y0) * t + math.cos(turn) * saw], 1)
    s.path(q, 1.25 + .22 * np.sin(2 * np.pi * t * 5 + 1.2), dome(1.5, .16), mat=FIGURE)
    s.path(q + [.35, -.35], .30, dome(.30, .05), mat=LINE)


def bow(s, x, y):
    s.disc(x, y, 2.6, dome(2.6, .22), mat=FIGURE)
    # A fan of leaves along the cloth.
    for a, l, w in ((1.05, 11.5, 4.0), (1.62, 10.5, 3.6), (2.12, 10.5, 3.8), (.52, 9.0, 3.4)):
        s.leaf(x + 1.6 * math.cos(a), y + 1.6 * math.sin(a), l, w, a, h=.24, bend=.05, mat=FIGURE)
    # Two loops and two tails to the other side.
    for side, r in ((1, 4.6), (-1, 3.9)):
        t = np.linspace(0, 2 * np.pi, 30)
        cx, cy = x + side * 6.2, y - 3.2
        s.path(np.stack([cx + r * 1.05 * np.cos(t), cy + r * .74 * np.sin(t) + side * .9 * np.cos(t)], 1), .85, dome(.85, .17), mat=FIGURE)
        q = np.linspace(0, 1, 12)
        s.path(np.stack([x + side * (1.0 + 3.6 * q), y - 1.5 - 7.6 * q + .9 * np.sin(5 * q)], 1), .80, dome(.80, .15), mat=FIGURE)
    s.disc(x, y, 1.3, dome(1.3, .12), mat=LINE)


def sprig(s, x, y, side):
    t = np.linspace(0, 1, 8)
    s.path(np.stack([x + side * 1.3 * t ** 2, y - 1.0 - 4.6 * t], 1), .45, dome(.45, .10), mat=FIGURE)
    for w in (-1, 1):
        s.leaf(x + w * .3, y - 2.4, 5.6, 2.5, -math.pi / 2 + w * 1.12, h=.17, vein=False, mat=FIGURE)
    for a in (.55, 1.40, 2.25, 3.05):
        s.disc(x + 2.35 * math.cos(a), y + 1.1 + 2.2 * math.sin(a), 2.15, dome(1.5, .22), ry=1.45, turn=a, mat=FIGURE)
    s.disc(x, y + .7, 1.15, dome(1.15, .14), mat=LINE)


def trellis(across=1, along=2, px=.42):
    """`across` by `along` repeats; crossings at the corners. All edges meet."""
    A, B = ACROSS, ALONG
    s = Sheet(across * A, along * B, px, over=4, seed=58)
    knots = [((i + o) * A, (j + o) * B) for i in range(-1, across + 1) for j in range(-1, along + 1) for o in (0, .5)]
    for x, y in knots:
        ribbon(s, (x, y), (x + A / 2, y + B / 2))
    for x, y in knots:
        garland(s, (x, y), (x - A / 2, y + B / 2), 0.0)
    for x, y in knots:
        bow(s, x, y)
        for e in (-1, 1):
            sprig(s, x + e * APART / 2, y + B / 2, e)
    rib(s)
    return s


def fringe_gimp(length=64.0, high=11.0):
    """Gimp of the show wood: scrolls of cord between two edges, a row of ties
    as in H1726, where the light picks out each of them."""
    s = Sheet(length, high, .25, over=3, seed=7)
    for y in (1.1, high - 1.1):
        s.path([(-2, y), (length + 2, y)], 1.1, dome(1.1, .8), twist=1.6, mat=0)
    n = round(length / 4)
    for i in range(-1, n + 1):
        for k in (-1, 1):
            t = np.linspace(0, 1, 10)
            s.path(np.stack([(i + t) * 4, high / 2 + k * 2.7 * np.sin(np.pi * t)], 1), .72, dome(.72, .75), mat=0)
        s.disc((i + .5) * 4, high / 2, .8, dome(.8, .45), mat=1)
    return s
