"""Carving of the first-class smoking room: garland, bow, bunch, scroll, band, capital.

    python fresh/ship/props/smoking-carving.py      writes _smoking-carving.json
    draw()                                          the drawn sheets, for the bench

Maps: smoking-carving/, painted by Codex. The bunch from the photograph of a mirror surround that survives from this
room (Olympic; found/survivors/smokingroom__mirror7.jpg), the garland and the bow from another of the same
(ro_smokingroom__mirror8.jpg), the scroll after Fig. 82, the bands after H&W H1548, the capital after H1549: refs.py.
Breadths are ours from H1548 and H1549; depths are inferred.
"""
import json
import os
import sys
from functools import lru_cache

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from _relief import Carving, grey, oak, read, settle, store  # noqa: E402

MAPS = os.path.join(HERE, 'smoking-carving')
DARK, ROUGH = (.0436, .0147, .0101), .384      # COLOUR['mahogany-dark'] of ship/palette/store.mjs
# Metres broad and deep; part of the map as rows from, to; triangles near and far; mm to a dot of the drawn sheet.
PIECES = {
    'garland': dict(wide=.60, deep=.044, near=2400, far=620, mm=.9),
    'bow': dict(wide=.17, deep=.020, near=800, far=260, mm=.7),
    'scroll': dict(wide=1.22, deep=.017, near=3400, far=1300, mm=1.1),
    'bandLong': dict(map='band', rows=(0, .5), wide=.90, deep=.014, near=3400, far=1300, mm=.8),
    'bandShort': dict(map='band', rows=(.5, 1), wide=.53, deep=.014, near=1900, far=700, mm=.8),
    'capital': dict(wide=.26, deep=.042, near=2000, far=560, mm=.8),
}
BUNCH = dict(wide=.400 * 2 / 3, tall=.400, deep=.034, near=1500, far=260, mm=.9)


def cut(p, name):
    """Height and normal of one piece, cut to where there is carving."""
    f = p.get('map', name); h = grey(read(os.path.join(MAPS, f'height-{f}.png'))); n = read(os.path.join(MAPS, f'normal-{f}.png'))
    a, b = (round(v * h.shape[0]) for v in p.get('rows', (0, 1))); h, n = h[a:b], n[a:b]
    on = h > .06; ys, xs = np.flatnonzero(on.sum(1) > 2), np.flatnonzero(on.sum(0) > 2)
    s = np.s_[max(0, ys[0] - 3):ys[-1] + 4, (xs[0] if name == 'scroll' else max(0, xs[0] - 3)):xs[-1] + 4]     # the scroll is cut in the middle of its palmette, for its mirror
    return h[s], n[s]


@lru_cache
def carving(name, far=False):
    least = 900 if far else 60
    if name == 'bunch':
        h = grey(read(os.path.join(MAPS, 'height-bunch.png')))
        # The photograph's crop, and so the map, ends in the lowest fruit: closed here to an oval. Its tip is inferred.
        H, W = h.shape; y, x = np.indices(h.shape)
        d = ((x / W - .502) / .060) ** 2 + ((y / H - .940) / .054) ** 2
        h = np.where((y > .940 * H) & (x > .425 * W) & (x < .562 * W), h * np.sqrt(np.clip(1 - d, 0, 1)), h)
        n = settle(read(os.path.join(MAPS, 'normal-bunch.png')), h, (6, 9)); size = dict(wide=BUNCH['wide'], tall=BUNCH['tall'])
        return Carving(h, n, np.float32(h > .06), **size, deep=BUNCH['deep'], floor=0, curve=.9, edge=3., px=.35, fine=.3, broad=.8, cuts=1., least=least)
    p = PIECES[name]; h, n = cut(p, name)
    return Carving(h, settle(n, h, (4, 8)), np.float32(h > .06), wide=p['wide'], tall=p['wide'] * h.shape[0] / h.shape[1], deep=p['deep'], floor=0, curve=.9, edge=2.5 if p['deep'] > .03 else 1.5, px=.35, fine=.3, broad=.6, cuts=1., least=least, runs=name == 'scroll')


ALL = {**PIECES, 'bunch': BUNCH}


@lru_cache
def mesh(name, far=False):
    p = ALL[name]
    return carving(name, True).mesh(p['far'], calm=3, rim=.6) if far else carving(name).mesh(p['near'], calm=1.4, rim=.42)


def draw():
    return {n: (carving(n).piece(mesh(n), p['mm'], oak(DARK, ROUGH, 'storeMahogany')), None) for n, p in ALL.items()}


if __name__ == '__main__':
    out = {}
    for n in ALL:
        c, m, f = carving(n), mesh(n), mesh(n, True)
        print(n, [round(c.w), round(c.h)], len(m['f']), len(f['f']), {k: round(float(v), 2) for k, v in m['error'].items()}, c.report)
        out[n] = dict(size=[c.w / 1000, c.h / 1000], near=store(m), far=store(f, 1))
    with open(os.path.join(HERE, '_smoking-carving.json'), 'w') as o:
        json.dump(out, o, separators=(',', ':'))
