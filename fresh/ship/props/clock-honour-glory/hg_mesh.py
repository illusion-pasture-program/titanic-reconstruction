"""The surface of hg_solve.py to triangles and to the drawn sheet, piece by piece,
with the crew's own tool (_relief.py: fixed outline, points where the error is
greatest, the rest baked). Run after hg_solve.py:

    python hg_mesh.py 112000           writes mesh.json and sheet.npz beside this file
    python hg_mesh.py 38000 plain      the form for the hall: mesh-plain.json, sheet-plain.npz
    python hg_mesh.py 5500 far         the form for the far side of it: mesh-far.json, sheet-far.npz

What the triangles of a form leave out is drawn against that very form, so each has
a sheet of its own, as coarse as its distance allows.

Where one piece stands before another the lower one runs on under it, so that no
slit opens between two outlines that were made simple each by itself. The ground
is a piece too: its points keep clear of the outlines, or the dark under a figure
would be drawn across the open board, and its sheet holds the shade beside them.
"""
import json
import os
import sys

import cv2
import numpy as np
from scipy import ndimage as nd
from scipy.spatial import Delaunay

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(HERE, '..'), os.path.join(HERE, '../../..')]
import _relief as R  # noqa: E402
from hg_solve import OUT, MM, S, W, H, NAMES, LOW, WING_L, WING_R, HONOUR, GLORY, BASE, BALL, WREATH, CLOCK, TABLET  # noqa: E402

FORM = sys.argv[2] if len(sys.argv) > 2 else ''
SHEET = {'': .52, 'plain': 1.04, 'far': 2.6}[FORM]   # mm to a pixel of the drawn sheet; all three and the dial share one of 2048
# share of the triangles, undercut in mm
PLAN = {LOW: (.15, .8), WING_L: (.07, 4), WING_R: (.075, 4), HONOUR: (.24, 9), GLORY: (.245, 9), BASE: (.11, 4), BALL: (.01, 8), WREATH: (.095, 6), TABLET: (.004, 2)}
NICHE, FAR = 95., 3280.                            # depth of the niche; the plate's camera, mm
CX, CY = (1229 - 100) / S * MM, (900 - 96) / S * MM   # what that camera looked at square, in mm of the map
WIDE, TALL = W * MM, H * MM


def stand(v):
    """From mm of the map to mm of the panel: the perspective of the plate undone."""
    v = v.copy()
    k = 1 + (NICHE - v[:, 2]) / FAR
    v[:, 0] = CX + (v[:, 0] - CX) * k - WIDE / 2
    v[:, 1] = (TALL - CY) + (v[:, 1] - (TALL - CY)) * k - TALL / 2
    return v


def board(cover):
    """The ground between the pieces, in mm of the map."""
    P = 2
    c = cv2.resize(np.uint8(cover), (W // P, H // P), interpolation=cv2.INTER_AREA) > 0
    out, under = nd.distance_transform_edt(~c) * P * MM, nd.distance_transform_edt(c) * P * MM
    gap, step, wide = {'': (3.5, 9, 24), 'plain': (4.5, 16, 34), 'far': (8, 45, 80)}[FORM]
    rows = []
    for q in cv2.findContours(np.uint8(out > gap), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)[0]:
        n = len(q) * P * MM / step
        if n >= 3:
            rows.append(q[np.linspace(0, len(q), int(n), endpoint=False).astype(int), 0])
    q = (np.vstack(rows) + .5) * P * MM
    row = np.c_[q[:, 0], TALL - q[:, 1]]
    # The rim lies a little beyond the cheeks, whatever the perspective.
    a = 344.4 / (1 + NICHE / FAR) * np.array([-1, 1]) + CX + (WIDE / 2 - CX) / (1 + NICHE / FAR)
    b = 460. / (1 + NICHE / FAR) * np.array([-1, 1]) + (TALL - CY) + (TALL / 2 - (TALL - CY)) / (1 + NICHE / FAR)
    n, m = int(round((a[1] - a[0]) / wide)), int(round((b[1] - b[0]) / wide))
    X, Y = np.meshgrid(np.linspace(*a, n + 1), np.linspace(*b, m + 1))
    g = np.c_[X.ravel(), Y.ravel()]
    edge = (np.abs(g[:, 0] - a[0]) < 1e-6) | (np.abs(g[:, 0] - a[1]) < 1e-6) | (np.abs(g[:, 1] - b[0]) < 1e-6) | (np.abs(g[:, 1] - b[1]) < 1e-6)
    at = lambda f, p: f[np.clip(((TALL - p[:, 1]) / MM / P).astype(int), 0, f.shape[0] - 1), np.clip((p[:, 0] / MM / P).astype(int), 0, f.shape[1] - 1)]
    g = g[edge | (at(out, g) > gap + wide * .35) | (at(under, g) > 12)]
    row = row[(row[:, 0] > a[0] + 3) & (row[:, 0] < a[1] - 3) & (row[:, 1] > b[0] + 3) & (row[:, 1] < b[1] - 3)]
    p = np.vstack([g, row])
    t = Delaunay(p).simplices
    e, f = p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]
    turn = e[:, 0] * f[:, 1] - e[:, 1] * f[:, 0]
    t[turn < 0] = t[turn < 0][:, ::-1]
    t = t[np.abs(turn) > 1e-3]
    v = np.c_[p, np.zeros(len(p))]
    return dict(v=stand(v), n=np.tile([0., 0, 1], (len(p), 1)), uv=p, f=t)


def main(most):
    f = np.load(OUT)
    z, ids = f['z'].astype(np.float64), f['ids']
    yy, xx = np.mgrid[0:H, 0:W]
    # Faces and hands are looked at first: an error there counts double.
    care = np.ones((H, W), np.float32)
    for x, y, r in ((455, 340, 95), (1150, 340, 95), (580, 520, 60), (1110, 610, 60), (730, 290, 50), (820, 250, 60), (1185, 1900, 60), (380, 1895, 60), (600, 1725, 45)):
        a, b = (x - 100) / S, (y - 96) / S
        care = np.maximum(care, 1 + 1.6 * np.exp(-((xx - a) ** 2 + (yy - b) ** 2) / (r / S) ** 2 / .8).astype(np.float32))
    # The clock is built, and stands where it hides the middle; let the others run on under its rim.
    cx, cy = (807 - 100) / S, (795 - 96) / S
    r = np.hypot(xx - cx, yy - cy) * S
    zone = (ids == CLOCK) & (r > 238)
    i, j = nd.distance_transform_edt(ids == CLOCK, return_distances=False, return_indices=True)
    under = zone & np.isin(ids[i, j], (LOW, BASE, GLORY, HONOUR, TABLET)) & (z[i, j] < 60)
    z = np.where(under, np.minimum(z[i, j], 44), z)
    ids = np.where(under, ids[i, j], ids)
    pieces, stat = {}, []
    h, w = round(TALL / SHEET), round(WIDE / SHEET)
    normal = np.zeros((h, w, 3))
    normal[..., 2] = 1
    best = cv2.resize(cv2.distanceTransform(np.uint8(ids != 0), cv2.DIST_L2, 5).astype(np.float32), (w, h), interpolation=cv2.INTER_AREA) + .8
    # hollows of the whole, not of each piece alone
    ground = np.where(ids == CLOCK, 50, z)
    k = 2
    a = cv2.resize(ground, None, fx=1 / k, fy=1 / k, interpolation=cv2.INTER_AREA)
    o = R._open(a / (MM * k), 45 / (MM * k), 24)
    hollow = cv2.resize(o.astype(np.float32), (w, h), interpolation=cv2.INTER_AREA)
    for i, (share, lean) in PLAN.items():
        m = ids == i
        if not m.any():
            continue
        # The surface runs on beyond the outline, and under whatever stands before it.
        a, b = nd.distance_transform_edt(~m, return_distances=False, return_indices=True)
        q = z[a, b]
        grown = cv2.dilate(np.uint8(m), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17))) > 0
        wide_ = m | grown & (ids != 0) & (z > q + 2.5)
        q = np.where(m, q, cv2.GaussianBlur(q, (0, 0), 3))
        # A cliff one pixel wide inside a piece would be combed by the triangles: give it a foot.
        gy, gx = np.gradient(q, MM)
        steep = cv2.GaussianBlur(np.clip((np.hypot(gx, gy) - 3) / 3, 0, 1).astype(np.float32), (0, 0), 2)
        q = q + (cv2.GaussianBlur(q, (0, 0), 1.6) - q) * np.clip(steep * 1.5, 0, 1)
        c = R.Carving(q, None, np.float32(wide_), wide=WIDE / 1000, tall=TALL / 1000, deep=.095, px=MM, mm=True, edge=1.6 if FORM == 'far' else .6, least=120 if FORM == 'far' else 12)
        g = c.mesh(int(most * share), tol=2.5 if FORM == 'far' else .5 if FORM else .3, sink=0, weight=care, lean=lean, apart=5 if FORM == 'far' else 1.4 if FORM else .8, spread=1.2 if FORM else .8)
        q = c.bake(g, SHEET)
        d = cv2.distanceTransform(np.uint8(~m), cv2.DIST_L2, 5).astype(np.float32)
        d = cv2.resize(d, (w, h), interpolation=cv2.INTER_AREA)
        t = d < best
        normal[t], best[t] = q[t], d[t]
        v = stand(g['v'])
        # On the right the frame hid the last of the wings: they run on to the cheek.
        # Dress and cloak keep clear of it, as the print without the clock shows.
        if i in (LOW, WING_R):
            t = v[:, 0] > 315
            # The near wing stops 11 mm short of the cheek, and the dark ground shows (clock-carving 13).
            v[t, 0] = 315 + (v[t, 0] - 315) * ((344.5 if i == LOW else 331) - 315) / max(20., v[:, 0].max() - 315)
        g['v'] = np.c_[np.clip(v[:, 0], -344., 344.), np.clip(v[:, 1], -459.5, 459.5), v[:, 2]]
        pieces[NAMES[i]] = {**R.store(g), 'front': int(g['front'])}
        stat.append((NAMES[i], len(g['f']), g['front'], g['tol'], g['error'], round(c.lost, 4)))
        print(*stat[-1], flush=True)
    g = board(ids != 0)
    pieces['ground'] = {**R.store(g), 'front': len(g['f'])}
    stat.append(('ground', len(g['f'])))
    print('triangles', sum(s[1] for s in stat), 'of which ground', len(g['f']))
    end = '-' + FORM if FORM else ''
    with open(f'{HERE}/mesh{end}.json', 'w') as fh:
        json.dump(pieces, fh, separators=(',', ':'))
    np.savez_compressed(f'{HERE}/sheet{end}.npz', normal=np.round(normal * 32767).astype(np.int16), occ=np.round(hollow * 255).clip(0, 255).astype(np.uint8), px=WIDE / w, ground=ids[::2, ::2] == 0, z=np.round(cv2.resize(z.astype(np.float32), (w, h), interpolation=cv2.INTER_AREA) * 2).clip(0, 255).astype(np.uint8))


if __name__ == '__main__':
    main(int(sys.argv[1]) if len(sys.argv) > 1 else 112000)
