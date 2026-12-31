"""Carved drop of the newels: four drops of Rau's plates as fields of height,
two of them shortened and one lengthened for panels of other proportions.

    python fresh/ship/props/newel-drop.py            writes _newel-drop.json
    draw()                                           the drawn sheets, for the bench

Height and normal maps: newel-drop/, made from the photograph beside them (see
maps.json there). Which rows are Rau's and which joint is ours: DROPS, below.
Depth is set here; the maps do not know it.
"""
import json
import os
import sys
from functools import lru_cache

import cv2 as cv
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from _relief import Carving, blur, grey, read, settle, slopes, store, unit  # noqa: E402

MAPS = os.path.join(HERE, 'newel-drop')
ROWS = 1800                   # rows are counted on pictures of this height
# Breadth of the panel in the picture, in the same measure: left, right.
FRAME = {1: (0, 375), 2: (0, 405), 3: (22, 400), 4: (0, 400)}
WIDE = {1: 151, 2: 112, 3: 160, 4: 164}        # mm across the picture
# The parts of each that have a normal map of their own, from the top.
PARTS = {1: [(0, .30), (.20, .50), (.41, .71), (.69, 1)], 2: [(0, .37), (.32, .69), (.63, 1)], 3: [(0, .30), (.24, .54), (.47, .77), (.70, 1)], 4: [(0, .30), (.24, .54), (.47, .77), (.70, 1)]}
FULL = {1: [(1, 0, ROWS, 1)], 2: [(2, 0, ROWS, 1)], 3: [(3, 0, ROWS, 1)]}

# name: pieces from the top [(which of Rau's, from row, to row, size)], metres wide,
# tall and deep, mm to a pixel of the sheet, triangles near and far.
DROPS = {
    'a': (FULL[1], .151, .725, .025, .5),
    'b': (FULL[3], .151, .725, .026, .5),
    'c': (FULL[2], .112, .470, .021, .5),
    # Shortened: the middle of the drop is left out, stem set on stem.
    'd': ([(1, 0, 668, 1), (1, 1322, ROWS, 1)], .176, .485, .027, .5),
    'e': ([(4, 0, 800, 1), (4, 1090, 1572, 1)], .176, .485, .028, .5),      # down to the apple, then the pears
    # Lengthened for the slim posts: two drops, one set in the other.
    'f': ([(1, 0, 1338, 1), (2, 452, 1352, .90), (1, 1330, ROWS, 1)], .082, .620, .0175, .5),
}
NEAR, FAR = 1600, 360
CALM = 1.3                    # mm of edge the mesh leaves to the drawn layer


def sections(k, photo):
    """The cuts of the carver. A map of the whole drop at once has 4 pixels to the
    mm and turns ribbed leaves into fruit; these were made of close parts of the
    plate, three times as large, and are laid over it and into each other."""
    h, w = photo.shape
    S, W = np.zeros((h, w, 2), np.float32), np.zeros((h, w, 1), np.float32)
    for i, (a, b) in enumerate(PARTS[k]):
        r0, r1 = round(a * h), round(b * h)
        q = cv.resize(read(os.path.join(MAPS, f'normal-{k}-{i + 1}.jpg')), (w, r1 - r0), interpolation=cv.INTER_AREA)
        q = slopes(settle(q, photo[r0:r1], (3, 6)))
        y = np.arange(r1 - r0) + .5
        run = .04 * h                                                     # the middle of an overlap belongs half to each
        v = np.minimum(1 if a == 0 else y / run, 1 if b == 1 else (r1 - r0 - y) / run)
        v = np.float32(np.broadcast_to(np.clip(v, 0, 1), r1 - r0))[:, None, None] + 1e-4
        S[r0:r1] += q * v
        W[r0:r1] += v
    S /= W
    # Round fruit came out cut like gems. Where the plate shows a face well lit
    # and without a cut, the facets are taken back to a trace.
    mm = w / WIDE[k]
    lit = blur(photo, .5 * mm)
    cut = blur(np.abs(lit - blur(photo, 2.2 * mm)), 1.6 * mm) / (blur(photo, 3 * mm) + .04)
    calm = np.clip((lit - .22) / .12, 0, 1) * np.clip((.115 - cut) / .05, 0, 1)
    calm = blur(np.float32(calm), 1. * mm)[..., None] * .7
    S = S * (1 - calm) + np.dstack([blur(S[..., j], 2.6 * mm) for j in (0, 1)]) * calm
    n = np.dstack([-S[..., 0], S[..., 1], np.ones((h, w), np.float32)])
    return unit(n) * .5 + .5


@lru_cache
def maps(k):
    """Height and normal of one of Rau's, laid over the photograph."""
    x0, x1 = FRAME[k]
    photo = grey(read(os.path.join(MAPS, f'rau-{k}.jpg')))
    photo = photo / np.percentile(photo, 99.7)
    h = settle(grey(read(os.path.join(MAPS, f'height-{k}.png'))), photo)
    if k == 1:                                                            # the broad leaf, a fruit in the map of the whole
        a, b = (round(v * h.shape[0]) for v in PARTS[1][2])
        q = settle(cv.resize(grey(read(os.path.join(MAPS, 'height-1-3.jpg'))), (h.shape[1], b - a), interpolation=cv.INTER_AREA), photo[a:b], (3, 6))
        q = np.interp(q, *(np.percentile(v, np.arange(2, 99, 4)) for v in (q, h[a:b])))      # its greys to those of the other
        r = np.clip(np.minimum(np.arange(b - a), np.arange(b - a)[::-1]) / (.05 * h.shape[0]), 0, 1)[:, None]
        h[a:b] = h[a:b] * (1 - r) + np.float32(q) * r
    n = sections(k, photo)
    s = h.shape[0] / ROWS
    out = [a[:, round(x0 * s):round(x1 * s)] for a in (h, n)]
    h, n = out[0], out[1].copy()
    h = np.clip((h - np.percentile(h, .5)) / (np.percentile(h, 99.8) - np.percentile(h, .5)), 0, 1.1)
    # The ground of a drawn map is not quite level: its lowest parts near by, evened out.
    low = blur(cv.erode(blur(h, 2), cv.getStructuringElement(cv.MORPH_ELLIPSE, (121, 121))), 40)
    h = np.maximum(h - np.minimum(low, .1) - .008, 0)
    # The moulding of the frame, where the maps took a trace of it along.
    y, x = np.indices(h.shape) / s
    trace = (h < .12) & ((y < 34) | (y > ROWS - 50) | (x < 18) | (x > x.max() - 18)) & (k == 3)
    trace |= (h < .15) & ((x < 21) | (x > x.max() - 7) | (y < 12) | (y > ROWS - 14))
    if k == 4:                                                            # its frame shows on the right
        trace |= (h < .2) & (x > 366)
    h[trace], n[trace] = 0, (.5, .5, 1)
    h = blur(np.float32(h), .8)
    return h, n


def field(parts, wide=600):
    """Pieces of drops one under the other. Where they meet both run out, and the
    higher one lies on top."""
    laid, y = [], 0.
    for k, a, b, size in parts:
        h, n = maps(k)
        s = h.shape[0] / ROWS
        h, n = h[round(a * s):round(b * s)], n[round(a * s):round(b * s)]
        w = round(wide * size)
        t = round((b - a) * wide / (FRAME[k][1] - FRAME[k][0]) * size)
        h, n = (cv.resize(q, (w, t), interpolation=cv.INTER_AREA) for q in (h, n))
        r = np.arange(t)[:, None]
        run = .075 * wide
        if a > 0:
            h = h * np.clip(r / run, 0, 1) ** .5
            y -= .10 * wide
        if b < ROWS:
            h = h * np.clip((t - 1 - r) / run, 0, 1) ** .5
        laid.append((round(y), (wide - w) // 2, h, n))
        y += t
    H = np.zeros((round(y), wide), np.float32)
    N = np.zeros((round(y), wide, 3), np.float32) + np.float32([.5, .5, 1])
    for y0, x0, h, n in laid:
        s = np.s_[y0:y0 + h.shape[0], x0:x0 + h.shape[1]]
        m = h > H[s]
        H[s] = np.where(m, h, H[s])
        N[s] = np.where(m[..., None], n, N[s])
    return H, N


def carving(name):
    parts, wide, tall, deep, _ = DROPS[name]
    h, n = field(parts)
    c = Carving(h, n, wide=wide, tall=tall, deep=deep, floor=0, curve=1.05, ground=.6, px=.25, fine=.14, broad=.7, cuts=1., least=40)
    c.report['squeeze'] = round((wide / tall) / (h.shape[1] / h.shape[0]), 3)
    return c


class Deeper:
    """The sheet for a relief set out DEEP times as far as the maps have it
    (newel-drop.mjs, DEEP): slopes as much steeper, hollows as much darker. In every
    print the ground beside the drop is darker than the frame round it."""
    over = 1

    def __init__(self, piece, deep=1.7):
        self.piece, self.px, self.deep = piece, piece.px, deep

    def maps(self, mats=None, dark=0):
        m = self.piece.maps(mats, dark)
        n = np.array(m['normal'], np.float64)
        n[..., :2] *= self.deep
        return {**m, 'normal': n / np.linalg.norm(n, axis=2, keepdims=True), 'occ': np.clip(m['occ'], .05, 1) ** self.deep}


def draw():
    out = {}
    for name, d in DROPS.items():
        c = carving(name)
        out[name] = (Deeper(c.piece(c.mesh(NEAR, calm=CALM), d[4])), None)
    return out


if __name__ == '__main__':
    form = {}
    for name, (_, wide, tall, deep, _) in DROPS.items():
        c = carving(name)
        m, f = c.mesh(NEAR, calm=CALM), c.mesh(FAR, calm=CALM)
        form[name] = dict(size=[wide, tall, deep], near=store(m), far=store(f, 1))
        print(name, len(m['f']), len(f['f']), {k: round(v, 2) for k, v in m['error'].items()}, c.report)
    with open(os.path.join(HERE, '_newel-drop.json'), 'w') as f:
        json.dump(form, f, separators=(',', ':'))
