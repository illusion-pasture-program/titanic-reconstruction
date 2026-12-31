"""The one sheet of letters for every sign of the ship, in millimetres. Page: crew/props/ship-sign.md.

set     Cells of 20 by 26, twelve in a row, from the foot, the capitals 20 high on a foot
        3 over the edge of the cell. Three sets, one over the other:
        rows 0-3   black gothic capitals on white: lit boxes, enamelled plates
        rows 4-7   black plain capitals, cut in brass: plates after HOIST
        rows 8-9   white figures and a few letters on black: boards of cabin numbers
        s, n and r are the small raised ST, ND and RD of the class signs.

The strokes stand in ship-sign-letters.json; no fount of a computer is used."""
import json
import math
import os

import numpy as np
from PIL import Image, ImageDraw

from strokes import Sheet

HERE = os.path.dirname(os.path.abspath(__file__))
WHITE = dict(colour=(.75, .74, .70), rough=.22, metal=0)
BLACK = dict(colour=(.016, .015, .014), rough=.30, metal=0)
# The page takes a mirror for sharp or dull by the number of the material, not of the sheet. So
# the brass has a material of its own, of .2 where a sheet has .5 (ship-sign.mjs, pen), and its
# numbers here stand 2.5 times too high.
BRASS = dict(colour=(.908, .779, .423), rough=.19 * 2.5, metal=1)     # store/brass-polished, rubbed every morning
CUT = dict(colour=(.016, .015, .014), rough=.36 * 2.5, metal=0)
POLISH = dict(colour=(.50, .49, .41), rough=1, metal=0)               # what is left of the polish
BOARD = dict(colour=(.018, .017, .016), rough=.35, metal=0)
PAINT = dict(colour=(.70, .69, .64), rough=.45, metal=0)
MATS = [WHITE, BLACK, BRASS, BOARD, PAINT, POLISH, CUT]
WIDE, TALL, CAP, FOOT, COLS = 20., 26., 20., 3., 12            # the .mjs has the same
FULL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&’-.snr'
FEW = 'ABCDEFG0123456789TO-'
SMALL = {'s': 'ST', 'n': 'ND', 'r': 'RD'}
L = json.load(open(os.path.join(HERE, 'ship-sign-letters.json'), encoding='utf8'))


def line(stroke):
    out = []
    for p in stroke:
        if p[0] == 'a':
            _, x, y, a, b, f, t = p
            n = max(6, int(abs(t - f) * 20))
            out += [(x + a * math.cos(math.pi * (f + (t - f) * i / n)), y + b * math.sin(math.pi * (f + (t - f) * i / n))) for i in range(n + 1)]
        else:
            out.append(tuple(p))
    return out


def letter(d, c, x, y, h, w, serif):
    """One letter with the left end of its middle line at x, its foot at y, pixels, y down."""
    k = h - w * h                                              # the strokes stand inside the height
    r = w * h / 2
    if c == '’':                                               # a wedge with a round head: RMG 20667
        u = [p for s in L[c][1] for p in line(s)]
        m, t = x + sum(p[0] for p in u) / len(u) * h, y - h
        d.ellipse([m - r, t, m + r, t + 2 * r], fill=255)
        d.polygon([(m - r, t + r), (m + r, t + r), (m - r * .35, t + h * .34), (m - r * .8, t + h * .34)], fill=255)
        return
    if c == '.':                                               # a square stop as broad as a stroke; its short line would pass for a ring below
        d.rectangle([x - r, y - 2 * r, x + r, y], fill=255)
        return
    for s in L[c][1]:
        q = [(x + u * h, y - r - v * k) for u, v in line(s)]
        for a, b in zip(q, q[1:]):
            n = math.hypot(b[0] - a[0], b[1] - a[1]) or 1
            e = (-(b[1] - a[1]) / n * r, (b[0] - a[0]) / n * r)
            d.polygon([(a[0] - e[0], a[1] - e[1]), (b[0] - e[0], b[1] - e[1]), (b[0] + e[0], b[1] + e[1]), (a[0] + e[0], a[1] + e[1])], fill=255)
        for p in q[1:-1]:
            d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=255)
        if math.hypot(q[0][0] - q[-1][0], q[0][1] - q[-1][1]) < r:
            continue                                           # a ring has no ends
        for p, o in ((q[0], q[1]), (q[-1], q[-2])):            # the ends are square and reach the line
            if not serif and c in 'AVWYMNKX' and min(abs(p[1] - y + r), abs(p[1] - y + h - r)) < .02 * h and .02 * h < abs(p[0] - o[0]) < abs(p[1] - o[1]):
                # A leaning stroke runs on along its own line and is cut level where the letter ends.
                e, t = (-r if p[1] < o[1] else r), (p[0] - o[0]) / (p[1] - o[1])
                s = r * math.hypot(p[0] - o[0], p[1] - o[1]) / abs(p[1] - o[1])        # half its breadth, measured level
                d.polygon([(p[0] - s - t * e, p[1] - e), (p[0] + s - t * e, p[1] - e), (p[0] + s + t * e, p[1] + e), (p[0] - s + t * e, p[1] + e)], fill=255)
            elif abs(p[0] - o[0]) < .6 * abs(p[1] - o[1]):
                up = p[1] < o[1]
                d.rectangle([p[0] - r, p[1] - (r if up else 0), p[0] + r, p[1] + (0 if up else r)], fill=255)
                if serif and c not in 'CGSJ&’.0123689':
                    f = p[1] - r if up else p[1] + r
                    d.rectangle([p[0] - r * 2.1, min(f, f + (r if up else -r)), p[0] + r * 2.1, max(f, f + (r if up else -r))], fill=255)
            else:
                d.rectangle([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=255)


def brush(d, c, x, y, h):
    """A letter as a sign writer lays it with a flat brush held a little aslant: broad going
    down, thin going across, the ends drawn out to a spur. How the boards of cabin numbers
    were lettered is not known; the thick and thin follow the brass letters of the landings."""
    broad, thin, lean = .088 * h, .034 * h, math.radians(-14)
    ex, ey = (math.cos(lean), math.sin(lean)), (-math.sin(lean), math.cos(lean))
    nib = [(ex[0] * broad * math.cos(t) + ey[0] * thin * math.sin(t), ex[1] * broad * math.cos(t) + ey[1] * thin * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 17)[:-1]]
    k = h - 2 * thin - .02 * h
    for s in L[c][1]:
        q = [(x + u * h, y - thin - .01 * h - v * k) for u, v in line(s)]
        for a, b in zip(q, q[1:]):
            n = max(1, int(math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5))
            for j in range(n + 1):
                p = (a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n)
                d.polygon([(p[0] + u, p[1] + v) for u, v in nib], fill=255)
        if math.hypot(q[0][0] - q[-1][0], q[0][1] - q[-1][1]) < thin or c in '0123689CG':
            continue
        for p, o in ((q[0], q[1]), (q[-1], q[-2])):
            if abs(p[0] - o[0]) < .6 * abs(p[1] - o[1]):       # head or foot of an upright
                e = 1 if p[1] > o[1] else -1
                d.polygon([(p[0] - broad * 1.75, p[1] + e * thin), (p[0] + broad * 1.75, p[1] + e * thin), (p[0] + broad * .8, p[1] - e * thin * 1.6), (p[0] - broad * .8, p[1] - e * thin * 1.6)], fill=255)


def cell(s, i, row, c, w, serif, mat):
    o = 6
    px = s.px / o
    m = Image.new('L', (round(WIDE / px), round(TALL / px)), 0)
    d = ImageDraw.Draw(m)
    y = m.size[1] - FOOT / px
    if c in SMALL:
        a, b = SMALL[c]
        h, k = .44 * CAP / px, .17
        whole = (L[a][0] + L[b][0] + .30) * h
        x = (m.size[0] - whole) / 2
        top = y - .56 * CAP / px
        letter(d, a, x, top, h, k, False)
        letter(d, b, x + (L[a][0] + .30) * h, top, h, k, False)
        d.rectangle([x, top + .09 * h * 2, x + whole, top + .09 * h * 2 + .10 * h], fill=255)
    elif mat == 4:
        brush(d, c, (m.size[0] - L[c][0] * CAP / px) / 2, y, CAP / px)
    else:
        letter(d, c, (m.size[0] - L[c][0] * CAP / px) / 2, y, CAP / px, w, serif)
    a = np.asarray(m.resize((round(WIDE / s.px), round(TALL / s.px)), Image.BOX)) > 127
    H = s.H.shape[0]
    x0, y1 = round(i % COLS * WIDE / s.px), H - round((row + i // COLS) * TALL / s.px)
    s.M[y1 - a.shape[0]:y1, x0:x0 + a.shape[1]][a] = mat
    return a, x0, y1


def draw():
    s = Sheet(COLS * WIDE, 10 * TALL, .5, over=4, seed=1912)
    H = s.H.shape[0]
    rng = np.random.default_rng(1912)
    at = lambda r: H - round(r * TALL / s.px)
    s.M[at(8):at(4)] = 2
    s.M[:at(8)] = 3
    for i, c in enumerate(FULL):
        cell(s, i, 0, c, .215, False, 1)
        a, x, y = cell(s, i, 4, c, .19, False, 6)              # H1528, HOIST: stems .19 to .21 of the height, ends plain
        s.H[y - a.shape[0]:y, x:x + a.shape[1]][a] -= .25      # cut, and filled with black
        # Polish dries in the corners of the cut and is never quite wiped out.
        near = np.zeros_like(a)
        for u, v in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            near |= np.roll(a, (u, v), (0, 1))
        patch = np.kron(rng.random((a.shape[0] // 4 + 1, a.shape[1] // 4 + 1)), np.ones((4, 4)))[:a.shape[0], :a.shape[1]]
        s.M[y - a.shape[0]:y, x:x + a.shape[1]][near & ~a & (patch < .10)] = 5
    for i, c in enumerate(FEW):
        cell(s, i, 8, c, .15, False, 4)
    return {'set': (s, MATS)}
