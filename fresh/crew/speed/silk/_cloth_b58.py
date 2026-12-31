"""The cover of chairs and sofa in B-58, shared by chair-arm-b58, and free to
chair-side-b58 and sofa-trellis: a trellis of small leaves, two sprigs side by
side in each diamond. Laid flat from H1728, seat of the armchair, where 17
sprigs fit within half a pixel: a repeat is 102.6 mm across the seat and 86.5 mm
from front to back, the sprigs of a pair stand 29.6 mm apart.

One weave, two faces. On the top of the seat the figure is darker than the
ground, on the upright front, where it mirrors the window, it is lighter. So
the figure is glossy silk on a duller ground of nearly the same hue. Hue
inferred: old gold, as the silk of Olympic's Louis XVI room (lot 3677).
"""
import math

import numpy as np

from strokes import Sheet, dome, prof

ACROSS, ALONG, PX = 102.6, 86.5, .42
GROUND, FIGURE, HEART, LIGHT = range(4)
# TRIAL of `speed`, woven silk (#1313): one dye, two ways of the thread. For a
# piece asked for as silk `metal` says how the threads run: 0 up it, 1 across.
CLOTH = [dict(colour=(.430, .310, .185), rough=.40, metal=0), dict(colour=(.300, .213, .122), rough=.36, metal=1), dict(colour=(.370, .265, .155), rough=.40, metal=.5), dict(colour=(.300, .213, .122), rough=.38, metal=1)]
BRAID = [dict(colour=(.560, .430, .275), rough=.60), dict(colour=(.330, .230, .120), rough=.50)]


def weave(s, amp=.05, pitch=1.6):
    """Fine ribs of the weft that meet at the edges of the piece."""
    h, w = s.H.shape
    y, x = np.arange(h) / h, np.arange(w) / w
    n, m = round(s.h / pitch), round(s.w / pitch)
    s.H += (amp * np.sin(2 * np.pi * n * y)[:, None] * (.75 + .25 * np.sin(2 * np.pi * m * x)[None, :])).astype(np.float32)
    s.tone *= (1 + .035 * np.sin(2 * np.pi * n * y)[:, None] * np.sin(2 * np.pi * m * x)[None, :]).astype(np.float32)


def trellis(across=2, along=2):
    """`across` by `along` repeats. Its edges meet, so it can be laid side by side."""
    s = Sheet(across * ACROSS, along * ALONG, PX, over=3, seed=58)
    A, B, a = ACROSS, ALONG, math.atan2(ALONG, ACROSS)
    # Stems from crossing to crossing, bent a little, with a leaf to each side by turns.
    for i in range(-1, across + 1):
        for j in range(-1, along + 1):
            for ox, oy in ((0, 0), (.5, .5)):
                x0, y0 = (i + ox) * A, (j + oy) * B
                for k in (-1, 1):
                    t = np.linspace(0, 1, 40)
                    n = np.array([-math.sin(a) * k, math.cos(a)])        # across the stem
                    bow = 1.5 * np.sin(2 * np.pi * t)
                    x = x0 + k * t * A / 2 + n[0] * bow
                    y = y0 + t * B / 2 + n[1] * bow
                    s.path(np.stack([x, y], 1), 2.1, dome(2.1, .20), mat=FIGURE)
                    m = 10
                    for q in range(m):
                        u = (q + .5) / m
                        side = 1 if (q + i) % 2 else -1
                        turn = math.atan2(B, k * A) + side * .80
                        px = float(np.interp(u, t, x))
                        py = float(np.interp(u, t, y))
                        s.leaf(px, py, 7.6, 5.4, turn, h=.22, vein=False, mat=FIGURE)
                # A knot where they cross.
                s.rosette(x0, y0, 5.2, 4, .26, .785, mat=FIGURE)
                # Two sprigs in the diamond above this crossing.
                for e in (-1, 1):
                    cx, cy = x0 + e * 14.8, y0 + B / 2
                    for w in (-1, 1):
                        s.leaf(cx, cy - 2.6, 8.2, 3.2, -math.pi / 2 + w * .95, h=.16, vein=False, mat=LIGHT)
                    s.disc(cx, cy, 4.3, dome(4.3, .16), mat=FIGURE)
                    s.rosette(cx, cy, 6.4, 6, .25, .3 + e, mat=FIGURE)
                    s.disc(cx, cy, 1.4, dome(1.4, .16), mat=HEART)
    weave(s)
    return s


def braid(length=64.0, high=11.0):
    """Gimp: a flat silk braid of scrolls between two cords, 16 mm to a scroll."""
    s = Sheet(length, high, .25, over=3, seed=5)
    for y in (1.0, high - 1.0):
        s.path([(-2, y), (length + 2, y)], 1.0, dome(1.0, .8), mat=0)
    n = round(length / 8)
    t = np.linspace(-1, n + 1, (n + 2) * 14)
    for k in (-1, 1):
        s.path(np.stack([t * 8, high / 2 + k * 2.9 * np.sin(np.pi * t)], 1), 1.05, dome(1.05, .9), mat=0)
    for i in range(-1, n + 1):
        s.disc((i + .5) * 8, high / 2, 1.0, dome(1.0, .5), mat=1)
    weave(s, .04, 1.0)
    return s
