"""Carved frame of the paintings on the landings: two drops, the crown with its garlands, and the leaf edge.

    python fresh/ship/props/picture-frame-landing.py [--look]     writes _picture-frame-landing.json
    draw()                                                        the drawn sheets, for the bench

Height and normal maps: picture-frame-landing/, painted by Codex from the photograph of the frame of the landscape
with a ruin (sheets.py there lays it out and gives the scale: canvas 36 in. high). They do not know the depth: DEEP
is ours. The leaf edge is worked out here after the same photograph.
"""
import json
import os
import sys
from functools import lru_cache

import cv2 as cv
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, 'picture-frame-landing'))
from _relief import Carving, blur, grey, read, settle, store  # noqa: E402
from sheets import BOX, take  # noqa: E402

MAPS = os.path.join(HERE, 'picture-frame-landing')
DEEP = {'left': .045, 'right': .045, 'crown': .045}           # inferred
CUTS = {'left': [(0, 192), (40, 164), (75, 158), (210, 158)], 'right': [(0, 0), (40, 38), (75, 28), (110, 26), (210, 26)]}   # y, x
NEAR = {'left': 4000, 'right': 4000, 'crown': 6400}           # triangles
FAR = {'left': 400, 'right': 400, 'crown': 700}
MM = 1.8                                                      # to a pixel of the sheet: 512 x 512 in all; the photograph has 1.38
CALM = 3.2                                                    # finer than this the mesh crumples
PITCH, BAND = 50., 24.                                        # mm: a leaf of the edge, and the breadth of its hollow, unrolled


def strays(h, name):
    """What belongs to the neighbour: the ends of the garlands beside the rosettes of the drops, bits of the drops
    at both ends of the crown."""
    H, W = h.shape
    on = np.uint8(h > .07)
    out = np.zeros_like(h, bool)
    y, x = np.indices(h.shape)
    if name == 'crown':
        n, lab, st, mid = cv.connectedComponentsWithStats(on, connectivity=8)
        for i in range(1, n):
            a, b, w, t, _ = st[i]
            if (a < 4 or a + w > W - 4) and mid[i][1] > .55 * H and w < .1 * W:
                out |= lab == i
        return out
    x0, y0, x1, y1 = BOX[name]
    mx, my = x / W * (x1 - x0), y / H * (y1 - y0)             # mm: a line between rosette and garland, read off the map
    line = np.interp(my, *zip(*CUTS[name]))
    return (my < 210) & (mx > line if name == 'left' else mx < line)


@lru_cache
def maps(name):
    x0, y0, x1, y1 = BOX[name]
    size = (round((x1 - x0) * 2.2), round((y1 - y0) * 2.2) // 2 * 2)
    photo = cv.resize(grey(read(os.path.join(MAPS, f'photo-{name}.png'))), size, interpolation=cv.INTER_AREA)
    sheet = 'crown' if name == 'crown' else 'drops'
    h = take(name, grey(read(os.path.join(MAPS, f'height-{sheet}.png'))), size)
    n = take(name, read(os.path.join(MAPS, f'normal-{sheet}.png')), size)
    tiles = (9, 4) if name == 'crown' else (3, 14)
    h = settle(h, photo, tiles)
    n = settle(n, h, tiles)
    s = strays(h, name)
    h = np.clip(h, 0, 1)
    h[s] = 0
    n[s] = (.5, .5, 1)
    return np.float32(h), np.float32(n), photo


@lru_cache
def carving(name, far=False):
    """`far`: small gaps closed, so that the outline costs less."""
    h, n, _ = maps(name)
    x0, y0, x1, y1 = BOX[name]
    m = np.float32(h > .06)
    if far:
        m = blur(cv.morphologyEx(m, cv.MORPH_CLOSE, cv.getStructuringElement(cv.MORPH_ELLIPSE, (15, 15))), 5)
    return Carving(h, n, m, wide=(x1 - x0) / 1000, tall=(y1 - y0) / 1000, deep=DEEP[name], floor=0, curve=.9, edge=4., px=.5, fine=.3, broad=.9, cuts=1., least=1600 if far else 150)


@lru_cache
def leaf():
    """One leaf of the edge: an eye in two bold blades that open toward the picture, a dart to the next. 3 mm deep."""
    k = 8
    y, x = np.indices((round(BAND * k), round(PITCH * k))) / k
    u, v = x - PITCH / 2, y - BAND * .60                      # the eye sits low, toward the picture
    r, a = np.hypot(u * .74, v), np.abs(np.arctan2(u, -v)) / np.pi       # a: 0 away from the picture, 1 toward it
    dome = lambda q, w: np.sqrt(np.clip(1 - (q / w) ** 2, 0, 1))
    z = 3. * dome(r, 4.2)
    for at, w, up in ((7.9, 2.9, 2.6), (14.2, 3.2, 2.3)):                # the blades, sharp on the side of the eye
        z = np.maximum(z, up * dome(r - at, w) * np.clip((.80 - a) / .16, 0, 1) ** .5)
    z = np.maximum(z, 2.2 * dome(np.abs(np.abs(u) - PITCH / 2), .9 + 2.4 * np.clip(1 - y / BAND, 0, 1)))    # the dart
    z *= np.clip(np.minimum(y, BAND - y) / 1.2, 0, 1)
    z = blur(np.float32(z), .25 * k)
    return Carving(z, wide=PITCH / 1000, tall=BAND / 1000, deep=.003, mm=True, ground=.0, px=.125, fine=0, runs=True, steps=(1, 1))


def draw():
    out = {n: (carving(n).piece(carving(n).mesh(NEAR[n], calm=CALM, rim=.52), MM), None) for n in BOX}
    out['leaf'] = (leaf().piece(leaf().mesh(20, calm=9, rim=1), .9), None)
    return out


if __name__ == '__main__':
    form = {}
    for n, (x0, y0, x1, y1) in BOX.items():
        c = carving(n)
        m, f = c.mesh(NEAR[n], calm=CALM, rim=.52), carving(n, True).mesh(FAR[n], calm=3, rim=.62)
        form[n] = dict(at=[x0, y0, x1, y1], near=store(m), far=store(f, 1))
        print(n, len(m['f']), len(f['f']), 'outline off', m['tol'], f['tol'], {k: round(v, 2) for k, v in m['error'].items()}, c.report)
        if '--look' in sys.argv:
            h, nn, p = maps(n)
            s = np.hstack([p, h, p * .5 + .5 * (h > .07)])
            cv.imwrite(os.path.join(HERE, '../../out/art', f'frame-{n}.png'), np.uint8(np.clip(s, 0, 1) * 255))
    form['leaf'] = [PITCH, BAND]
    with open(os.path.join(HERE, '_picture-frame-landing.json'), 'w') as f:
        json.dump(form, f, separators=(',', ':'))
