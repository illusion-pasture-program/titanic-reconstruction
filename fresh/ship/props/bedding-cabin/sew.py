"""Sews, fills and lays down the pillows of the ordinary first-class cabin, once; what comes of it
is kept in forms.npz beside this file, and bedding-cabin.py makes meshes and sheet of it.

    python fresh/ship/props/bedding-cabin/sew.py [pile] [made]

The cloth is that of ../bedding-b58/sew.py: two sheets sewn at the rim, filled, let fall. Here are
only the beds it falls on. pile: three pillows one on the other, as in A-37 (st0375, st0376), on the
2 ft 6 bed. made: one, leaning on the headboard, as in H1485 (Olympic), on the 2 ft 10 bed.
Axes of the bed: +x foot, the open side at -y, z up. Sizes from measure.py.
"""
import importlib.util
import os
import sys

import numpy as np
from scipy.ndimage import gaussian_filter

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('sew58', os.path.join(HERE, '..', 'bedding-b58', 'sew.py'))
S = importlib.util.module_from_spec(spec)
spec.loader.exec_module(S)
S.PW, S.PD, S.HEAD = .800, .520, -.930       # the case laid flat; the face of the headboard
COVER = {'pile': .732, 'made': .705}         # top of what they lie on


def bed(kind):
    """Heights of cover, guard and wall board, 5 mm apart."""
    d = .005
    x, y = np.arange(-1.1, 1.1, d), np.arange(-.75, .75, d)
    X, Y = np.meshgrid(x, y, indexing='ij')
    half, end = (.346, -.02) if kind == 'pile' else (.397, -.28)
    H = np.where(np.abs(Y) < half - .02, COVER[kind], .30)
    if kind == 'made':        # the sheet, drawn up over the lower part of the pillow (bedding-cabin.py, DRAWN)
        q = np.clip((-.44 - X) / .26, 0, 1)
        H += np.where(np.abs(Y) < half - .03, .066 * q * q * (3 - 2 * q), 0)
    H = np.where((np.abs(Y + half) < .021) & (X < end), .806 + .087 * np.clip((-.78 - X) / .14, 0, 1), H)
    H = np.where(np.abs(Y - half) < .014, .815, H)
    return gaussian_filter(H, .8), x[0], y[0], d


# [middle x, y, z], tilt (its head end up), roll (its open side up), turn, how hard it is filled, how thick, breadth of the case
# The lowest lies between guard and wall board (its right end at .31, a corner of it seen behind the
# guard at -.33), so it is shorter; pressed flat by the others.
PILE = [((-.650, -.004, .79), .00, .00, .01, 80., .115, .680),
        ((-.650, .020, .90), .01, .00, -.03, 135., .240, .690),      # the ends of these two after st0375, whose camera is the better one
        ((-.665, .005, 1.06), .02, .02, .025, 130., .290, .715)]
ENDS = {('pile', 1): (.52, .85, .0), ('pile', 2): (.80, .75, .040)}      # how much of its length beyond .24 m is kept, open side and wall side; lift
# In H1485 the pillow ends .23 m from the headboard in a sharp line, too near for a whole pillow, and the
# sheet rises to that line: it is drawn up over the pillow's lower part. Only what shows is sewn, SHOWN deep.
SHOWN = .335
MADE = [((-.785, .010, .91), .66, -.01, .02, 110., .225, .790)]


def lay(kind, rows, seed):
    rng, floor, out = np.random.default_rng(seed), bed(kind), {}
    S.PD = SHOWN if kind == 'made' else .520
    for k, (mid, tilt, roll, turn, press, thick, S.PW) in enumerate(rows):
        A, B = S.pillow(rng, mid, tilt, roll, turn, floor, f'{kind} {k}', press=press, thick=thick, tops_=False)
        if (kind, k) in ENDS:     # st0375 shows the ends pushed in and blunt, the top one's open end held up; the sewing leaves them pointed
            for q in (A, B):
                for side, keep in zip((-1, 1), ENDS[kind, k][:2]):
                    over = np.maximum(q[..., 1] * side - .24, 0)
                    q[..., 1] -= side * over * (1 - keep)
                q[..., 2] += ENDS[kind, k][2] * np.clip((-q[..., 1] - .10) / .24, 0, 1) ** 1.5
        if kind == 'made':        # its upper corners are empty and hang: the outline in H1485 falls .07 m from the crown to either end
            for q in (A, B):
                q[..., 2] -= .062 * np.clip(np.abs(q[..., 1] + .03) / .42, 0, 1.1) ** 2.2 * np.clip((q[..., 2] - .775) / .14, 0, 1)
        out[f'{kind}{k}_a'], out[f'{kind}{k}_b'] = A.astype(np.float32), B.astype(np.float32)
        floor = S.tops(A, floor)
        floor = (np.maximum(floor[0], gaussian_filter(floor[0], 1)),) + floor[1:]
    return out


if __name__ == '__main__':
    path, what = os.path.join(HERE, 'forms.npz'), sys.argv[1:] or ['pile', 'made']
    have = dict(np.load(path)) if os.path.exists(path) else {}
    for w in what:
        have.update(lay(w, {'pile': PILE, 'made': MADE}[w], {'pile': 37, 'made': 1485}[w]))
    np.savez_compressed(path, **have)
    print({k: v.shape for k, v in have.items()})
