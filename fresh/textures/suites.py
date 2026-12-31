"""Layers for the photographed staterooms of B deck, for ship/palette/suites.mjs,
and suites.json beside this file: where each piece lies on them.

    python fresh/textures/suites.py            # the layers
    python fresh/textures/suites.py --look     # also pictures in out/suites-b
    python fresh/textures/suites.py --cloth    # the three cloths only

The outlines of the cloths of B-59 and B-60 come from suites_trace.py.

suiteOrn (2,048). Bands that run the whole width and repeat along u, then single
pieces. Drawn by eye, in millimetres, from Harland & Wolff's pictures of Titanic:
B-57 H1724 (st0219), B-59 H1725 and H1732 (st0223), B-60 H1726 (st0227), B-63
st0228, B-64 H1729 (st0229). Nothing of a photograph is in a layer.
suiteTrellis B-64, suiteDamask B-60, suiteFloral B-59: one repeat of each wall
cloth. The figures are simplified, their sizes are those of the pictures; no
picture tells a hue, so every hue is chosen.
"""
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..'))
import numpy as np
from PIL import Image, ImageDraw
from PIL.PngImagePlugin import PngInfo

from strokes import Sheet, dome, prof, tone
from texlib import OUT, remember

PI = math.pi
PAINT, GILT, DARK, PALE, OAK, OAKUP, EBONY, BRAID, GAP, FIELD, INK, FPALE, DULL = range(13)
# Oak is that of the store, lab 43, 10, 26, in its polish; the crossbanding is the same wood stained.
# GILT is the shaded side of the white relief: H1729 shows no gilding, only shadow, and nobody describes any.
MATS = [dict(colour=(.70, .68, .61), rough=.36), dict(colour=(.40, .38, .33), rough=.42), dict(colour=(.05, .036, .022), rough=.5), dict(colour=(.50, .475, .41), rough=.4),
        dict(colour=(.223, .113, .0434), rough=.42), dict(colour=(.250, .132, .055), rough=.42), dict(colour=(.060, .031, .016), rough=.40),
        dict(colour=(.36, .31, .205), rough=.85), dict(colour=(.020, .024, .019), rough=.95),
        # Toned plaster of the oak rooms, its stencil, and the greyer relief on the white of B-64.
        dict(colour=(.45, .405, .305), rough=.6), dict(colour=(.215, .175, .110), rough=.6), dict(colour=(.55, .505, .40), rough=.6), dict(colour=(.52, .50, .44), rough=.45)]
FLATW = lambda w, h: prof(('line', .4, h), ('flat', w, 0))


def grain(s, turn=0, amp=.10):
    """Grain of oak along x (turn 0) or y, in the tone alone."""
    a = s.noise(90, 1.6) + .6 * s.noise(40, .8) if not turn else s.noise(1.6, 90) + .6 * s.noise(.8, 40)
    return 1 + amp * .6 * a


# --- bands: 2,048 pixels wide, repeating ------------------------------------------------
N2 = 2048


def band(repeat, high, want):
    """A sheet as wide as the layer that holds a whole number of repeats, near `want` mm a pixel."""
    n = max(1, round(N2 * want / repeat))
    px = n * repeat / N2
    return Sheet(N2 * px, round(high / px) * px, px, over=3), n


def braid():
    """Open braid round the cloth of B-57 and B-63: two cords crossing between two
    edges, .052 broad, one knot in 45 mm."""
    s, n = band(45, 52, .4)
    s.M[:] = GAP
    q, m = 45, s.h / 2
    for y in (4, s.h - 4):
        s.rect(-9, y - 4, s.w + 9, y + 4, prof(('ovolo', 2.4, 1.8), ('flat', 9, 0)), mat=BRAID)
    x = np.linspace(-q, s.w + q, 60 * n)
    for k in (-1, 1):
        s.path(np.stack([x, m + k * 17 * np.sin(x / q * PI)], 1), 2.7, prof(('ovolo', 1.4, 1.5), ('flat', 3, 0)), mat=BRAID)
    for i in range(-1, n + 1):
        s.disc(i * q, m, 5.5, dome(5.5, 2.2), mat=BRAID)
        for k in (-1, 1):
            s.disc((i + .5) * q, m + k * 14, 4, dome(4, 1.8), mat=BRAID)
    s.H += s.noise(.9, 2.2) * .12
    return s


def chequer():
    """Inlaid line of small dark and light squares under and over the frieze board of the dado."""
    s, n = band(9, 9, .45)
    s.M[:] = OAK
    for i in range(n):
        s.rect(i * 9, 1.4, i * 9 + 4.5, s.h - 1.4, prof(('line', .2, .02)), mat=EBONY)
        s.rect(i * 9 + 4.5, 1.4, i * 9 + 9, s.h - 1.4, prof(('line', .2, .02)), mat=OAKUP)
    for y in (0, s.h - 1.4):
        s.rect(-9, y, s.w + 9, y + 1.4, prof(('line', .2, .02)), mat=EBONY)
    return s


def leaves():
    """Frame of the silk in B-64: a chain of small upright leaves between fillets, a white bead within."""
    s, n = band(16.5, 34, .42)
    for y0, y1, h, m in ((27, 34, 2.6, PAINT), (12, 14, 1.0, GILT), (2, 9, 4.2, PAINT), (9.4, 11.2, -.5, PALE)):
        s.rect(-9, y0, s.w + 9, y1, prof(('ovolo', (y1 - y0) / 2, h)) if h > 0 else prof(('line', .3, h)), mat=m)
    for i in range(-1, n + 1):
        x = (i + .5) * 16.5
        s.rect(x - 8.2, 14, x + 8.2, 27, prof(('line', .3, .1)), mat=PALE)
        s.leaf(x - 5, 15, 12, 6.5, PI / 2 - .35, h=2.2, mat=GILT)
        s.leaf(x + 3, 15, 12, 6, PI / 2 + .35, h=2.8, mat=PAINT)
    return s


def reel():
    """Bead line under the friezes: a long reel, two pearls, 45 mm from reel to reel, all white in a shaded groove."""
    s, n = band(45, 11, .42)
    m = s.h / 2
    s.rect(-9, .6, s.w + 9, s.h - .6, prof(('line', .4, -.9)), mat=GILT)
    for i in range(-1, n + 1):
        s.rect(i * 45 + 9, m - 3.4, i * 45 + 36, m + 3.4, dome(3.4, 2.6), r=3.2, mat=PALE)
        for x in (-3.4, 3.4):
            s.disc(i * 45 + x, m, 2.8, dome(2.8, 2.6), ry=3.4, mat=PAINT)
    return s


def dentil():
    """Dentils of B-64: broad white blocks, 29.5 mm from one to the next, narrow dark gaps."""
    s, n = band(29.5, 38, .9)
    for i in range(-1, n + 1):
        s.rect(i * 29.5, 4, i * 29.5 + 7.6, s.h - 3, prof(('line', 1, -4)), mat=DARK)
    s.rect(-9, 0, s.w + 9, 3, prof(('line', .5, -2)), mat=DARK)
    return s


def flute():
    """Frieze of B-64: upright flutes round at both ends, 42 mm apart, with a thin rib between."""
    s, n = band(42, 126, 1.0)
    for i in range(-1, n + 1):
        x = (i + .5) * 42
        s.rect(x - 15, 8, x + 15, s.h - 8, prof(('ovolo', 2, 1.8), ('ovolo', 2, -1.8), ('cavetto', 9, -5)), r=14)
        s.rect(x + 19, 12, x + 23, s.h - 12, prof(('ovolo', 2, 1.8)), r=2)
        s.disc(x + 21, 9, 3, dome(3, 2))
    return s


def oakflute():
    """Three-reeded shaft of the casings of B-57 and B-63, laid lengthwise."""
    s, n = band(500, 100, 1.0)
    s.M[:] = OAK
    for y0, y1, h in ((4, 14, 5), (22, 34, 5), (38, 50, 5), (54, 66, 5), (76, 84, 4), (88, 95, 5)):
        s.rect(-9, y0, s.w + 9, y1, prof(('ovolo', (y1 - y0) / 2, h)), mat=OAK)
    s.tone *= grain(s)
    return s


def vine():
    """Leaf border of the ceiling of B-60, .09 broad: a waving stem with white leaves, dark beads below."""
    s, n = band(256, 90, 1.0)
    x = np.linspace(-9, s.w + 9, 1600)
    s.path(np.stack([x, 52 + 16 * np.sin(x / 128 * PI)], 1), 3, mat=PAINT)
    for i in range(-1, 2 * n + 1):
        c, up = (i + .5) * 128, 1 if i % 2 else -1
        for k, l in ((-1, 66), (-.35, 52), (.45, 58), (1.1, 44)):
            s.leaf(c - 40, 52 - up * 4, l, 22, up * -.35 * k + (.3 * up), h=4.5, bend=.12 * up, mat=PAINT if k > 0 else PALE)
        s.rosette(c + 22, 52 + up * 10, 13, 5, 5, i, mat=PAINT)
    for i in range(int(s.w / 32) + 1):
        s.rect(i * 32 + 5, 3, i * 32 + 27, 9, dome(3, 2.4), r=3, mat=DARK)
        s.disc(i * 32, 6, 2.6, dome(2.6, 2.2), mat=PAINT)
    s.rect(-9, 84, s.w + 9, 90, prof(('ovolo', 3, 3)), mat=PAINT)
    return s


def scroll():
    """Stencil round the ceiling field of B-57, .052 broad, one round in 58 mm. All three stencils of
    this ceiling are read in H1724 laid flat on the level of the ceiling (out/photos/b57/ceil.png)."""
    s, n = band(58, 52, .5)
    s.M[:] = FIELD
    ink = prof(('line', .3, .05))
    for y in (2, 50):
        s.rect(-9, y - 1.6, s.w + 9, y + 1.6, ink, mat=INK)
    for i in range(-1, n + 1):
        c = (i + .5) * 58
        s.rect(c - 29, 4, c + 29, 48, ink, mat=FPALE)
        for k in (-1, 1):
            a = np.linspace(-.2 * PI, 1.25 * PI, 24)
            r = np.linspace(17, 7, 24)
            s.path(np.stack([c + k * 2 + k * r * np.cos(a), 26 + k * r * np.sin(a)], 1), [2.4] * 20 + [3.4] * 4, ink, mat=INK)
        for y in (8, 26, 44):
            s.disc(c + 29, y, 4.4, ink, mat=INK)
        for k in (-1, 1):
            s.poly([(c + 29 - 6, 26 + k * 24), (c + 29 + 6, 26 + k * 24), (c + 29, 26 + k * 12)], ink, mat=INK)
    s.H *= .1
    return s


def arcs():
    """Stencil at the ends of the small panels of B-57: rings with a lozenge, .125 broad, 115 mm apart."""
    s, n = band(115, 125, 1.0)
    s.M[:] = INK
    f = prof(('line', .3, .05))
    t = np.linspace(0, 2 * PI, 60)
    for i in range(-1, n + 1):
        c = (i + .5) * 115
        s.path(np.stack([c + 48 * np.cos(t), 62 + 48 * np.sin(t)], 1), 5, f, mat=FPALE)
        s.poly([(c - 37, 62), (c, 88), (c + 37, 62), (c, 36)], f, mat=FPALE)
        for y, k in ((0, 1), (125, -1)):
            s.path([(c + 57 - 22, y + k * 5), (c + 57 + 22, y + k * 5)], 4, f, mat=FPALE)
            s.disc(c + 57, y + k * 22, 8, f, mat=FPALE)
            s.disc(c + 57, y + k * 22, 3.5, f, mat=INK)
    s.H *= .1
    return s


def wave():
    """Stencil along the sides of the small panels: pale scallops, .040 broad, 48 mm apart."""
    s, n = band(48, 40, 1.0)
    s.M[:] = FIELD
    f = prof(('line', .3, .05))
    s.rect(-9, 0, s.w + 9, 12, f, mat=FPALE)
    s.rect(-9, 12, s.w + 9, 14.4, f, mat=INK)
    for i in range(-1, n + 1):
        c = (i + .5) * 48
        s.disc(c, 18, 20, f, mat=FPALE)
        a = np.linspace(.1 * PI, 1.7 * PI, 20)
        s.path(np.stack([c + 15 + (6 - a * .5) * np.cos(a), 21 + (6 - a * .5) * np.sin(a)], 1), 1.8, f, mat=INK)
    s.H *= .1
    return s


def wheel():
    """Roundel over both stencils of the field of B-57, .155 across."""
    s = Sheet(160, 160, 1.0, over=4, mat=FIELD)
    f = prof(('line', .3, .05))
    s.disc(80, 80, 78, f, mat=INK)
    s.disc(80, 80, 74, f, mat=FPALE)
    for i in range(12):
        a = i * PI / 6
        s.leaf(80 + 44 * math.cos(a), 80 + 44 * math.sin(a), 28, 17, a, h=.1, vein=False, mat=INK)
    s.disc(80, 80, 41, f, mat=INK)
    s.disc(80, 80, 37, f, mat=FPALE)
    for i in range(16):
        s.disc(80 + 30 * math.cos(i * PI / 8), 80 + 30 * math.sin(i * PI / 8), 3.6, f, mat=INK)
    s.disc(80, 80, 23, f, mat=INK)
    s.disc(80, 80, 19, f, mat=FPALE)
    for i in range(6):
        s.leaf(80, 80, 18, 8, i * PI / 3, h=.1, vein=False, mat=INK)
    s.H *= .1
    return s


def dentiloak():
    """Row of small oak dentils over the doors of B-59."""
    s, n = band(24, 22, .9)
    s.M[:] = OAK
    for i in range(-1, n + 1):
        s.rect(i * 24, 2, i * 24 + 9, s.h - 4, prof(('line', .8, -4)), mat=EBONY)
    s.tone *= grain(s)
    return s


# --- single pieces ------------------------------------------------------------------------
def veneer(w, h, rise):
    """Panel of the oak dado: a dark crossband round four veneers that meet in the middle as a low
    pyramid, with a narrow flat ridge when it is taller than broad."""
    s = Sheet(w, h, 1.0, over=3, mat=EBONY)
    b = 15
    s.rect(0, 0, w, h, prof(('ovolo', 2, 1.4), ('line', b - 2, -.4)), mat=EBONY)
    s.rect(b, b, w - b, h - b, prof(('line', min(w, h) / 2 - b, rise)), mat=OAKUP)
    Y, X = np.mgrid[0:s.H.shape[0], 0:s.H.shape[1]] * s.px
    dx, dy = np.minimum(X, w - X), np.minimum(Y, h - Y)
    side = dx < dy
    up, along = grain(s, 1, .12), grain(s, 0, .12)
    # A tall panel has a flat strip up its middle, .05 broad: suite-kit.mjs lengthens it there.
    mid = (np.abs(X - w / 2) < 25) & (dy > w / 2 - 25) if h > w else np.zeros_like(side)
    s.H[mid] = s.H[mid].min() if mid.any() else 0
    k = np.where(mid, .93 * up, 1)
    k = np.where(mid, k, np.where(side, np.where(X < w / 2, .90, 1.06) * along, np.where(Y < h / 2, 1.16, .96) * up))
    k = np.where((np.minimum(dx, dy) > b) & (np.minimum(dx, dy) < b + 2.4) & ((X + Y) % 5 < 2.5), .45, k)    # a dotted line inside the band, 5 mm from dot to dot (st0219)
    band_ = np.minimum(dx, dy) < b
    k[band_] = (1 + .22 * s.noise(3.2, 3.2))[band_]
    s.tone = k.astype(np.float32)
    return s


def drop():
    """Carved drop of the oak casings: ovals between crossed ribbons, .33 long, on a sunk ground."""
    s = Sheet(60, 330, .8, over=4, mat=OAK)
    s.rect(1, 1, 59, 329, prof(('ovolo', 3, 3), ('line', 2, -5)), mat=OAK)
    y = 296
    for i in range(4):
        s.disc(30, y, 19, dome(19, 7), ry=24, mat=OAKUP)
        s.disc(30, y, 24, prof(('ovolo', 2.5, 3.5), ('ovolo', 2.5, -3.5)), ry=30, mat=OAK)
        if i < 3:
            for k in (-1, 1):
                s.path([(30 - 20 * k, y - 26), (30 + 20 * k, y - 46)], 4, dome(4, 5), mat=OAKUP)
        y -= 72
    s.husk(30, 52, 44, 26, 3, 4, mat=OAKUP)
    s.tone *= grain(s, 1)
    return s


def rose():
    """Turned rosette in the corners of the oak casings."""
    s = Sheet(84, 84, .8, over=4, mat=OAK)
    s.rect(1, 1, 83, 83, prof(('ovolo', 3, 3), ('line', 2, -4)), mat=OAK)
    s.disc(42, 42, 32, prof(('ovolo', 5, 6), ('cavetto', 6, -5)), mat=OAKUP).on(4).rosette(42, 42, 22, 8, 6, 0, mat=OAKUP)
    s.disc(42, 42, 6, dome(6, 6), mat=OAK)
    return s


def knot():
    """Square flower where the braids of B-57 meet in the corners."""
    s = Sheet(54, 54, .5, over=4, mat=BRAID)
    s.rect(0, 0, 54, 54, prof(('ovolo', 2, 2)), mat=BRAID)
    for i in range(8):
        s.leaf(27, 27, 23, 11, i * PI / 4, h=2.4, mat=BRAID)
    s.disc(27, 27, 5, dome(5, 4), mat=BRAID)
    for x in (8, 46):
        for y in (8, 46):
            s.disc(x, y, 3.4, prof(('line', 1, -2)), mat=GAP)
    return s


def patera():
    """Round flower in the frieze of B-64: white relief like the rest, in a ring of pearls. No hole in it (H1729)."""
    s = Sheet(112, 112, .5, over=4)
    s.disc(56, 56, 52, prof(('line', 1, 1), ('flat', 9, 0)), mat=PALE)
    s.disc(56, 56, 43, prof(('ovolo', 2.5, 4), ('ovolo', 2.5, -4), ('cavetto', 6, -4)), mat=PAINT)
    s.disc(56, 56, 36, prof(('line', .5, .2)), mat=GILT)
    for i in range(52):
        a = i * 2 * PI / 52
        s.disc(56 + 51 * math.cos(a), 56 + 51 * math.sin(a), 2.4, dome(2.4, 2.4), mat=PAINT)
    for i in range(16):
        s.leaf(56 + 9 * math.cos(i * PI / 8), 56 + 9 * math.sin(i * PI / 8), 27, 10, i * PI / 8, h=3.6, mat=DULL)
    s.disc(56, 56, 9, prof(('ovolo', 3, 5), ('cavetto', 3, -3)), mat=DULL)
    s.disc(56, 56, 4, dome(4, 4), mat=PAINT)
    return s


def griffins():
    """Tablet over the door of B-64: two griffins that hold a leaf chain in their beaks, a flower over it."""
    s = Sheet(690, 118, 1.0, over=4)
    for k in (-1, 1):
        X = lambda x: 345 + k * x
        F = lambda t: t if k > 0 else PI - t
        P = lambda pts, r, h=5, m=DULL: s.path([(X(x), y) for x, y in pts], r, dome(np.max(r), h), mat=m)
        P([(318, 14), (285, 20), (255, 34), (236, 52), (226, 74)], [7, 13, 18, 16, 10], 8)          # body and breast
        P([(226, 74), (220, 90), (212, 98), (203, 94)], [10, 9, 8, 4], 7)                             # neck and head
        P([(206, 96), (198, 90)], [4, 2], 5)                                                          # beak
        P([(240, 42), (222, 26), (204, 18), (190, 12)], [9, 6, 5, 6], 6)                              # fore leg
        P([(290, 24), (276, 14), (255, 9), (238, 8)], [12, 7, 5, 6], 6)                               # hind leg
        P([(318, 14), (334, 22), (336, 38), (326, 44), (320, 36), (327, 30)], [5, 5, 5, 4, 4, 3], 5)  # tail
        for i in range(8):                                                                            # wing
            s.leaf(X(250 + i * 3), 48 + i * 1.5, 58 - i * 2, 11, F(1.35 - i * .15), h=4.5, bend=-.10 * k, mat=DULL if i % 2 else PALE)
        for i in range(12):                                                                           # chain
            t = i / 12
            x, y = 196 * (1 - t) + 2, 88 - 74 * (1 - (1 - t) ** 2) * .92
            a = math.atan2(74 * 2 * (1 - t) * .92 / 12 * -1, -16)
            for e in (-.55, .55):
                s.leaf(X(x), y, 17, 8, F(a + e), h=4, mat=DULL)
            s.disc(X(x), y, 3, dome(3, 4), mat=PALE)
    s.on(0).rosette(345, 84, 19, 8, 7, 0, mat=DULL)
    s.rosette(345, 18, 13, 6, 6, 0, mat=DULL)
    return s


def anthemion():
    """Palmette over the pilasters of B-64."""
    s = Sheet(84, 118, 1.0, over=4)
    s.bars(1, 1, 83, 117, 2, .8, PAINT)
    for i in range(9):
        a = (i - 4) * .33
        s.leaf(42 + 5 * math.sin(a), 38 + 4 * math.cos(a), 62 - abs(i - 4) * 6, 12, PI / 2 - a, h=5, mat=DULL)
    for k in (-1, 1):
        t = np.linspace(0, 1.6 * PI, 24)
        s.path(np.stack([42 + k * (20 + (13 - t * 1.6) * np.cos(t)), 22 + (13 - t * 1.6) * np.sin(t)], 1), 3.4, mat=PALE)
    s.disc(42, 34, 8, dome(8, 6), mat=PAINT)
    return s


def candelabrum():
    """Drop on the pilasters of B-64, .52 long: a flower, two scrolls, husks between, a palmette below."""
    s = Sheet(64, 540, 1.0, over=4)
    s.on(0).rosette(32, 508, 22, 10, 7, 0, mat=PALE)
    s.disc(32, 508, 26, prof(('ovolo', 2, 3), ('ovolo', 2, -3)), mat=PALE)
    for y in (430, 372, 64):
        for k in (-1, 1):
            t = np.linspace(0, 1.7 * PI, 26)
            s.path(np.stack([32 + k * (14 - (11 - t) * np.cos(t)), y + (11 - t) * np.sin(t)], 1), 2.6, mat=PALE)
        s.leaf(32, y + 2, 26, 10, PI / 2, h=4, mat=PALE)
    s.husk(32, 478, 44, 22, 3, 4, mat=PALE)
    for i in range(12):
        y = 350 - i * 22
        for a in (-.6, .6, 0):
            s.leaf(32, y, 19, 7, -PI / 2 + a, h=3.4, mat=DULL)
        s.disc(32, y, 3.4, dome(3.4, 4), mat=GILT)
    for i in range(5):
        s.leaf(32, 34, 26, 8, -PI / 2 + (i - 2) * .55, h=4, mat=PALE)
    return s


def arch():
    """White relief in the upper panel of the leaf in B-64: a medallion with scrolls on four sides,
    under an arch of husks whose ends hang down."""
    s = Sheet(420, 640, 1.0, over=3)
    cx, cy = 210, 390
    t = np.linspace(PI, 0, 26)
    for i, a in enumerate(t):
        x, y = cx + 176 * math.cos(a), cy + 196 * math.sin(a)
        d = a - PI / 2
        for e in (-.5, .5):
            s.leaf(x, y, 20, 8, d + e if a > PI / 2 else d + PI + e, h=2.6)
    for k in (-1, 1):
        for i in range(17):
            y = cy - 6 - i * 20
            w = 1 - i * .035
            for e in (-.5, .5):
                s.leaf(cx + k * 176, y, 20 * w, 8 * w, -PI / 2 + e, h=2.6)
        for i in range(4):
            s.leaf(cx + k * (92 + i * 17), cy, 16, 8, 0 if k > 0 else PI, h=2.4)
    s.disc(cx, cy, 54, prof(('ovolo', 4, 5), ('ovolo', 4, -4), ('line', 2, -1)))
    for i in range(34):
        s.disc(cx + 46 * math.cos(i * PI / 17), cy + 46 * math.sin(i * PI / 17), 2.4, dome(2.4, 2.4))
    for k in (-1, 1):                                                                                 # lyre
        s.path([(cx + k * 6, cy - 20), (cx + k * 17, cy - 8), (cx + k * 12, cy + 10), (cx + k * 19, cy + 22)], 3)
    s.rect(cx - 14, cy + 12, cx + 14, cy + 15, dome(1.5, 2))
    for q in range(4):                                                                                # scrolls on four sides
        a = q * PI / 2
        for k in (-1, 1):
            u = np.linspace(0, 1.7 * PI, 26)
            r = 17 - u * 1.9
            px, py = 78 + r * np.sin(u) * .8, k * (20 - r * np.cos(u))
            s.path(np.stack([cx + px * math.cos(a) - py * math.sin(a), cy + px * math.sin(a) + py * math.cos(a)], 1), 3)
        s.leaf(cx + 60 * math.cos(a), cy + 60 * math.sin(a), 34, 13, a, h=3)
    for i in range(6):
        for e in (-.5, .5):
            s.leaf(cx, cy + 106 + i * 15, 15, 7, PI / 2 + e, h=2.4)
    for k in (-1, 0, 1):
        s.husk(cx + k * 26, cy - 106, 74 if k == 0 else 58, 20, 4, 3)
    s.path([(cx - 40, cy - 110), (cx - 15, cy - 122), (cx, cy - 112), (cx + 15, cy - 122), (cx + 40, cy - 110)], 2.4)
    return s


def tablet():
    """Long relief beside the lock of that leaf: a flower between two sprays."""
    s = Sheet(290, 64, 1.0, over=4)
    s.on(0).rosette(145, 32, 17, 8, 5, 0)
    s.disc(145, 32, 23, prof(('ovolo', 2, 2.5), ('ovolo', 2, -2.5)))
    for k in (-1, 1):
        for i in range(8):
            x = 145 + k * (30 + i * 12)
            for e in (-1, 0, 1):
                s.leaf(x, 32, 20 - i, 8 - i * .5, (0 if k > 0 else PI) + e * .7, h=2.6)
    return s


def medallion():
    """Arabesque of the ceiling of B-64, .19 broad: read only in outline, so its leaves are inferred."""
    s = Sheet(190, 420, 1.0, over=3)
    cx, cy = 95, 210
    s.on(0).rosette(cx, cy, 34, 10, 6, 0, mat=PAINT)
    s.disc(cx, cy, 44, prof(('ovolo', 3, 4), ('ovolo', 3, -4)), mat=PAINT)
    for k in (-1, 1):
        for i in range(9):
            for e in (-1, 0, 1):
                s.leaf(cx, cy + k * (48 + i * 16), 26 - i * 1.6, 9, k * PI / 2 + e * .8, h=3.4, mat=PAINT)
        for j in (-1, 1):
            u = np.linspace(0, 1.8 * PI, 30)
            r = 26 - u * 2.6
            s.path(np.stack([cx + j * (56 - r * np.cos(u)), cy + k * (58 + r * np.sin(u))], 1), 3.4, mat=PAINT)
    return s


def square():
    """Dark square of the small panels of B-57, .21 with its pale border, a ring of leaves on it."""
    s = Sheet(210, 210, 1.0, over=3, mat=FPALE)
    f = prof(('line', .3, .05))
    s.rect(12, 12, 198, 198, f, mat=DARK)
    for i in range(12):
        s.disc(20 + 15.4 * i, 6, 2.2, f, mat=INK)
        s.disc(20 + 15.4 * i, 204, 2.2, f, mat=INK)
        s.disc(6, 20 + 15.4 * i, 2.2, f, mat=INK)
        s.disc(204, 20 + 15.4 * i, 2.2, f, mat=INK)
    for i in range(16):
        a = i * PI / 8
        s.leaf(105 + 38 * math.cos(a), 105 + 38 * math.sin(a), 30, 12, a + .7 * (-1) ** i, h=.1, vein=False, mat=FPALE)
        s.disc(105 + 69 * math.cos(a), 105 + 69 * math.sin(a), 2.6, f, mat=FPALE)
    for i in range(4):
        a = i * PI / 2
        s.leaf(105, 105, 30, 17, a, h=.1, vein=False, mat=FPALE)
        s.disc(105 + 21 * math.cos(a), 105 + 21 * math.sin(a), 3.4, f, mat=DARK)
    s.H *= .1
    return s


def corner():
    """Carved corner over the silk of B-60: leaves in a dark spandrel. Mahogany comes from the tint."""
    s = Sheet(150, 150, 1.0, over=3, mat=PAINT)
    t = np.linspace(0, 1, 30)
    s.path(np.stack([10 + 128 * t, 138 - 0 * t], 1), 3, mat=PAINT)
    for i, (x, y, l, a) in enumerate(((22, 128, 92, -.35), (24, 122, 86, -1.2), (30, 130, 66, .02), (18, 118, 66, -1.62), (30, 122, 74, -.78))):
        s.leaf(x, y, l, 26, a, h=7, bend=.16 * (-1) ** i, mat=PAINT)
    s.disc(24, 126, 9, dome(9, 7), mat=PAINT)
    return s


def mask():
    """Pilaster of B-59, .118 broad and .74 high: a head, a band of beads, a strapwork shield, a drop."""
    s = Sheet(118, 740, 1.0, over=3, mat=OAK)
    s.rect(0, 0, 118, 740, prof(('ovolo', 3, 2)), mat=OAK)
    s.disc(59, 668, 27, dome(27, 8), ry=40, mat=OAKUP)                                              # a small antique head
    s.path([(59, 684), (59, 667)], [2.2, 4.6], dome(4.6, 3), mat=OAKUP)
    s.disc(59, 640, 9, dome(9, 2), ry=7, mat=OAKUP)
    s.path([(52, 655), (59, 656.5), (66, 655)], 1.6, dome(1.6, -1.6), mat=OAK)
    for k in (-1, 1):
        s.path([(59 + k * 4, 687), (59 + k * 12, 690), (59 + k * 20, 685)], 2.6, dome(2.6, 2.2), mat=OAK)   # brow
        s.disc(59 + k * 11, 681, 5, dome(5, -2.2), ry=2.6, mat=OAK)
        for i in range(5):                                                                          # locks, falling from the parting
            s.path([(59 + k * 2, 712 - i * 1.5), (59 + k * (19 + i * 3), 706 - i * 5), (59 + k * (31 + i * 3), 680 - i * 9), (59 + k * (27 + i * 4), 652 - i * 6)], [3, 5, 5, 2], dome(5, 4), mat=OAK)
    for i in range(5):                                                                              # a leaf stands over the parting
        s.leaf(59, 704, 27, 9, PI / 2 + (i - 2) * .5, h=3, mat=OAKUP)
    s.rect(4, 588, 114, 606, prof(('ovolo', 3, 4)), mat=OAK)
    for x in (24, 59, 94):
        s.disc(x, 574, 7, dome(7, 5), mat=EBONY)
    s.rect(6, 546, 112, 560, prof(('ovolo', 3, 4)), mat=OAK)
    s.poly([(12, 536), (106, 536), (112, 500), (92, 458), (59, 430), (26, 458), (6, 500)], prof(('line', 1, 3)), mat=OAK)
    for k in (-1, 1):
        u = np.linspace(0, 1.6 * PI, 24)
        s.path(np.stack([59 + k * (30 - (14 - u) * np.cos(u)), 500 + (14 - u) * np.sin(u)], 1), 3.4, dome(3.4, -3), mat=EBONY)
    s.husk(59, 420, 130, 34, 5, 7, mat=EBONY)
    for i in range(5):
        x = 14 + i * 22.5
        s.rect(x - 5.5, 8, x + 5.5, 280 if i % 4 else 410, prof(('cavetto', 5, -4)), r=5.4, mat=OAK)
    s.tone *= grain(s, 1)
    return s


# --- cloths: one repeat each, 1,024 square ------------------------------------------------------
def tiled(w, h, draw, mats, seed, n=1024, over=2):
    """`draw(sheet, dx, dy)` strokes the figure at nine places, so the edges meet."""
    k = w / n
    s = Sheet(w, n * k * 1.0, k, over=over, seed=seed)                                              # square in pixels: y is stretched
    f = s.h / h
    for dx in (-w, 0, w):
        for dy in (-h, 0, h):
            draw(s, dx, dy, f)
    s.H *= .35
    r = np.random.default_rng(seed)
    z = r.standard_normal(s.H.shape)
    fine = np.real(np.fft.ifft2(np.fft.fft2(z) * np.exp(-((np.fft.fftfreq(z.shape[1])[None] * 30) ** 2 + (np.fft.fftfreq(z.shape[0])[:, None] * 1.4) ** 2) * 2)))
    s.tone = (1 + .035 * fine / fine.std()).astype(np.float32)
    s.H += (.02 * fine / fine.std()).astype(np.float32)
    return s


def trellis():
    """Silk of B-64: sprigs of leaves on slanting stems, a net of lozenges .125 by .130, two and two."""
    mats = [dict(colour=(.47, .425, .30), rough=.50), dict(colour=(.27, .243, .135), rough=.62), dict(colour=(.33, .30, .185), rough=.55)]

    def draw(s, dx, dy, f):
        w, h = 125, 130
        for i in range(2):
            for j in range(2):
                for k in (-1, 1):
                    x0, y0 = dx + i * w, (dy + j * h) * f
                    a = math.atan2(h * f, k * w)
                    n = 9
                    s.path([(x0, y0), (x0 + k * w, y0 + h * f)], 1.1, dome(1.1, .6), mat=1)
                    # H1729 at full size: the stems falling to the right are thick with long pointed
                    # leaves; those rising to the right carry small round flowers in pairs, with gaps.
                    # The sheet is seen turned left for right on the wall.
                    if k < 0:
                        for q in range(11):
                            t = (q + .2) / 11
                            x, y = x0 + k * w * t, y0 + h * f * t
                            for e in (-.62, .62):
                                s.leaf(x, y, 26, 8.6, a + math.pi + e, h=.8, vein=False, mat=1)
                        continue
                    for q in range(9):
                        t = (q + .3) / n
                        x, y = x0 + k * w * t, y0 + h * f * t
                        for e in (-1.25, 1.25):
                            for r in (0, 1, 2):
                                s.disc(x + 8.5 * math.cos(a + e) + 3.4 * math.cos(r * 2.1), y + 8.5 * math.sin(a + e) + 3.4 * math.sin(r * 2.1), 4.9, dome(4.9, .8), mat=1)
    return tiled(250, 260, draw, mats, 64), mats, (250, 260)


class Traced:
    """One repeat from the outlines of suites_trace.py: ground and figure of one cloth, two weaves."""

    def __init__(self, name, mats, n=1024, over=4):
        with open(os.path.join(HERE, 'suites-cloth.json')) as q:
            d = json.load(q)[name]
        self.w, self.h = d['mm']
        m = n * over
        im, todo = Image.new('L', (m, m), 0), []
        for r in d['figure']:
            p = np.asarray(r, float).reshape(-1, 2) / 50 * (m / self.w, m / self.h)
            x, y = p.T
            todo.append((float(np.dot(x, np.roll(y, -1)) - np.dot(y, np.roll(x, -1))), p))
        pen, way = ImageDraw.Draw(im), np.sign(max(todo, key=lambda t: abs(t[0]))[0])
        for area, p in sorted(todo, key=lambda t: -abs(t[0])):                   # large ones first; a hole runs the other way round
            pen.polygon([tuple(q) for q in p], fill=1 if area * way > 0 else 0)
        self.f = np.asarray(im, np.float32).reshape(n, over, n, over).mean((1, 3))
        self.mats, self.n = mats, n

    def maps(self, mats=None, dark=0):
        n, f = self.n, self.f
        r = np.random.default_rng(59)

        def thread(along, across):
            u, v = np.meshgrid(np.fft.fftfreq(n, self.w / n), np.fft.fftfreq(n, self.h / n))
            a = np.real(np.fft.ifft2(np.fft.fft2(r.standard_normal((n, n))) * np.exp(-2 * ((u * across) ** 2 + (v * along) ** 2) * PI ** 2 / 4)))
            return np.clip(a / a.std(), -2.5, 2.5)
        t = 1 + .05 * (thread(40, .9) * (1 - f) + thread(1.6, 30) * f)
        z = .35 * f + .03 * thread(3, 2)
        gx, gy = (np.roll(z, -1, 1) - np.roll(z, 1, 1)) / (2 * self.w / n), (np.roll(z, 1, 0) - np.roll(z, -1, 0)) / (2 * self.h / n)
        k = 1 / np.sqrt(1 + gx * gx + gy * gy)
        A, B = self.mats
        C = np.array(A['colour'])[None, None] * (1 - f[..., None]) + np.array(B['colour'])[None, None] * f[..., None]
        return {'colour': np.clip(C * t[..., None], 0, 1), 'normal': np.dstack([-gx * k, -gy * k, k]), 'rough': A['rough'] * (1 - f) + B['rough'] * f, 'metal': np.zeros((n, n)), 'occ': np.ones((n, n))}


# B-60: a pale figure on a middle ground. B-59: a dark figure on a pale ground that shows as flakes.
DAMASK = [dict(colour=(.150, .165, .125), rough=.62), dict(colour=(.34, .35, .275), rough=.45)]
FLORAL = [dict(colour=(.40, .345, .215), rough=.55), dict(colour=(.080, .074, .042), rough=.60)]


class Layer:
    def __init__(self, name, n):
        self.name, self.n, self.at = name, n, {}
        self.a = dict(colour=np.tile(np.float32([.70, .68, .61]), (n, n, 1)), normal=np.tile(np.float32([0., 0, 1]), (n, n, 1)), rough=np.full((n, n), .36, np.float32), metal=np.zeros((n, n), np.float32), occ=np.ones((n, n), np.float32))

    def put(self, piece, s, mats, col, row, mm=None):
        m, N = s.maps(mats, dark=0), self.n
        h, w = m['rough'].shape
        assert row + h <= N and col + w <= N, f'{piece}: {col + w} x {row + h}'
        for k, b in self.at.items():
            assert col >= b['px'][2] or col + w <= b['px'][0] or row >= b['px'][3] or row + h <= b['px'][1], f'{piece} lies over {k}'
        for k, v in self.a.items():
            v[row:row + h, col:col + w] = m[k]
        # a rim of the same, so that a neighbour does not show from afar
        for q in range(1, 5):
            for v in self.a.values():
                if row + h + q <= N: v[row + h + q - 1, col:col + w] = v[row + h - 1, col:col + w]
                if row - q >= 0: v[row - q, col:col + w] = v[row, col:col + w]
                if col + w + q <= N: v[row:row + h, col + w + q - 1] = v[row:row + h, col + w - 1]
                if col - q >= 0 and w < N: v[row:row + h, col - q] = v[row:row + h, col]
        e = 0 if w == N else .5
        mm = mm or (s.w, s.h)
        self.at[piece] = dict(layer=self.name, px=[col, row, col + w, row + h], mm=[round(mm[0], 2), round(mm[1], 2)], u=[(col + e) / N, (col + w - e) / N], v=[1 - (row + h - .5) / N, 1 - (row + .5) / N])
        return row + h

    def save(self):
        says = PngInfo()
        says.add_text('maps', 'occlusion metal')
        a = self.a
        for kind, planes in (('color', (a['colour'], a['rough'] * .5)), ('normal', (a['normal'][..., :2] * .5 + .5, a['occ'], a['metal']))):
            Image.fromarray((np.clip(np.dstack(planes), 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{self.name}.{kind}.png', pnginfo=says)
        remember({self.name: a['colour'].mean((0, 1))})
        if '--look' in sys.argv:
            lit = a['colour'] * np.clip(.35 + .65 * a['normal'][..., 2:] + .9 * a['normal'][..., 1:2] * .7 + .3 * a['normal'][..., :1], 0, 2) * a['occ'][..., None]
            Image.fromarray(tone(lit, 1.6)).save(os.path.join(HERE, '..', 'out', 'suites-b', f'look-{self.name}.png'))


def ornament():
    orn = Layer('suiteOrn', N2)
    row = 6
    for f in (braid, chequer, leaves, reel, dentil, flute, oakflute, vine, scroll, arcs, wave, dentiloak):
        row = orn.put(f.__name__, f(), MATS, 0, row) + 10
    # the pieces, in shelves
    shelf = [[('mask', mask()), ('arch', arch()), ('candelabrum', candelabrum()), ('medallion', medallion()), ('drop', drop()), ('veneerLow', veneer(230, 310, 5)), ('veneerUp', veneer(230, 200, 5)), ('square', square()), ('corner', corner()), ('wheel', wheel())],
             [('griffins', griffins()), ('tablet', tablet()), ('patera', patera()), ('anthemion', anthemion()), ('rose', rose()), ('knot', knot())]]
    for line in shelf:
        col, low = 8, row
        for n, s in line:
            low = max(low, orn.put(n, s, MATS, col, row))
            col = orn.at[n]['px'][2] + 12
        row = low + 10
    print('rows used', row, 'of', N2)
    return orn


def main():
    layers, cloth = [], {}
    if '--cloth' in sys.argv:
        with open(os.path.join(HERE, 'suites.json')) as q:
            at = json.load(q)['at']
    else:
        layers.append(ornament())
        at = layers[0].at
    for name, f in (('suiteTrellis', trellis), ('suiteDamask', lambda: (Traced('damask', DAMASK), None, None)), ('suiteFloral', lambda: (Traced('floral', FLORAL), None, None))):
        s, mats, mm = f()
        mm = mm or (s.w, s.h)
        l = Layer(name, 1024)
        l.put(name, s, mats, 0, 0, mm)
        cloth[name] = [mm[0] / 1000, mm[1] / 1000]
        layers.append(l)
    for l in layers:
        l.save()
    with open(os.path.join(HERE, 'suites.json'), 'w') as q:
        json.dump({'cloth': cloth, 'at': at}, q, indent=1)


if __name__ == '__main__':
    main()
