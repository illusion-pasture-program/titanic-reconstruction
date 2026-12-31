"""Half breadths of the ship's side on the deck plans, against the lines of the hull.

    deck-breadths.py <ours.json>     ours from out/hull-2/breadths.mjs

Plans of The Shipbuilder 1911, Plates IV and V, as aligned strips of 30 dots to the metre, x -12 at the left edge.
The ship's side is a double line. Its outer one is the FIRST thin dark stroke met from the edge of the paper inward, on
both sides, if both sides agree on one middle line; our own line plays no part in finding it. Lettering and arrows
outside the ship show as a middle that jumps, and are left out. Scale athwart by the plan's own breadth x 110 to 150.
For each reading the height is given at which OUR lines have that breadth: a plan drawn at the deck gives the deck's own
height, one drawn at the lights or the beams a greater one.
"""
import json
import sys

import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
O = json.load(open(sys.argv[1]))
D = '../cleanTitanic2/evidence/plans/'


def strokes(g, x, way):
    """Every thin dark stroke in the column at x from the paper's edge inward: middles."""
    u = int(round((x + 12) * 30))
    c = g[:, max(0, u - 1):u + 2].mean(1) < 125
    v, out = (10 if way < 0 else len(c) - 11), []
    step = 1 if way < 0 else -1
    while 0 < v < len(c) - 1 and abs(v - 480) > 12:
        if c[v]:
            a = v
            while c[v] and abs(v - 480) > 12:
                v += step
            if abs(a - v) <= 9:
                out.append((a + v - step) / 2)
        else:
            v += step
    return out


def side(g, x, mid):
    a, b = strokes(g, x, -1), strokes(g, x, 1)
    # the outermost pair that is even about the middle line
    for i in range(10):
        for p in a[:i + 1]:
            for q in b[:i + 1]:
                if abs((p + q) / 2 - mid) < 5:
                    return (q - p) / 60
    return np.nan


for d in 'CDEFG':
    g = np.asarray(Image.open(D + d + '.jpg').convert('L'), float)
    best = None
    for mid in range(470, 492):
        w = np.array([side(g, x, mid) for x in O['mx']])
        n = (np.abs(w - np.nanmedian(w)) < .1).sum() if np.isfinite(w).any() else 0
        if best is None or n > best[0]:
            best = (n, mid, w)
    n, mid, w = best
    k = np.nanmedian(np.array(O['m' + d]) / w)
    P = np.array([side(g, x, mid) for x in O['xs']]) * k
    print(f'\n{d}: scale {k:.4f} from {n} of {len(w)}, middle {mid}')
    print('x     ' + ' '.join(f'{x:6.0f}' for x in O['xs']))
    print('plan  ' + ' '.join(f'{v:6.2f}' for v in P))
    for name in ('deck', 'z19' if d == 'D' else 'up1.5', 'up2.6'):
        L = O[d + name]
        print(f'{name:6s}' + ' '.join(f'{a - b:6.2f}' for a, b in zip(L, P)))
    print('z     ' + ' '.join(f'{np.interp(v, O["y" + str(i)], O["zs"]) if np.isfinite(v) else np.nan:6.2f}' for i, v in enumerate(P)))
    print('floor ' + ' '.join(f'{v:6.2f}' for v in O[d + 'z']))
