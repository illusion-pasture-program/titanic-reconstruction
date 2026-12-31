"""Heights of the rows of side lights and of the laps in a photograph, read by machine beside ours.

    light-rows.py <ports.json> <set> <side: 1 port, -1 starboard> [x0 x1]

ports.json from out/hull-2/ports.mjs. For every small light of ours that the camera sees, the dark spot next to the place
where it should fall is found (middle of the ink darker than half way between plate and spot, in a window of 2.2 lights)
and its miss is turned into metres of height. A row's median and spread are given by stretches of 8 m, then the laps: the
darkest level line within .5 m of each of ours, over 2 m of side, as height.
"""
import json
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates

Image.MAX_IMAGE_PIXELS = None
O = json.load(open(sys.argv[1]))
S = json.load(open(f'fresh/crew/photos/{sys.argv[2]}.json', encoding='utf8'))
K = int(sys.argv[3])
X0, X1 = (float(sys.argv[4]), float(sys.argv[5])) if len(sys.argv) > 5 else (-10, 260)
g = np.asarray(Image.open(S['file']).convert('L'), float)
c = S['camera']
e, f, u = (np.array(c[k], float) for k in ('eye', 'forward', 'up'))
f /= np.linalg.norm(f)
r = np.cross(f, u)
r /= np.linalg.norm(r)
u = np.cross(r, f)
mid = np.array(c.get('middle') or np.array(c['size']) / 2, float)


def put(P):
    d = np.asarray(P, float) - e
    t = d @ f
    return np.stack([mid[0] + c['focal'] * (d @ r) / t, mid[1] - c['focal'] * (d @ u) / t], -1), t


def grey(q):
    return map_coordinates(g, [q[..., 1], q[..., 0]], order=1, mode='nearest')


rows = {}
for p in O['lights']:
    if p['side'] != K or not X0 < p['x'] < X1 or p['h'] > .55:
        continue
    A = np.array([p['x'], p['y'], p['z']])
    q, t = put(A)
    if t <= 1 or not (12 < q[0] < g.shape[1] - 12 and 12 < q[1] < g.shape[0] - 12):
        continue
    n = np.linspace(-1.1, 1.1, 45)
    U, V = np.meshgrid(n * p['w'], n * p['h'])
    G = grey(put(A + np.stack([U, 0 * U, V], -1))[0])
    dot = p['h'] / np.linalg.norm(put(A + [0, 0, p['h'] / 2])[0] - put(A - [0, 0, p['h'] / 2])[0])
    edge = np.median(np.concatenate([G[0], G[-1], G[:, 0], G[:, -1]]))
    low = np.percentile(G, 4)
    if edge - low < 14 or p['h'] / dot < 4:
        continue
    W = np.clip((edge + low) / 2 - G, 0, None)
    if W.sum() == 0 or (W > 0).mean() > .45:
        continue
    dx, dz = (W * U).sum() / W.sum(), (W * V).sum() / W.sum()
    if abs(dz) > p['h'] * .8:
        continue
    level = min('CDEF', key=lambda d: abs(np.interp(p['x'], *np.array(O['decks'][d]).T) + p['over'] - p['z']))
    rows.setdefault(level, []).append((p['x'], dz, dx, dot))
for d in sorted(rows):
    R = np.array(sorted(rows[d]))
    print(f"{S['set']} row of {d}: {len(R)} lights, hers minus ours: median {np.median(R[:, 1]):+.3f} m, spread {np.median(np.abs(R[:, 1] - np.median(R[:, 1]))) * 1.48:.3f}, along {np.median(R[:, 2]):+.3f}, a dot {np.median(R[:, 3]):.3f}")
    for a in np.arange(np.floor(R[0, 0] / 8) * 8, R[-1, 0] + 8, 8):
        q = R[(R[:, 0] >= a) & (R[:, 0] < a + 8)]
        if len(q) > 1:
            print(f'     x {a:.0f} to {a + 8:.0f}: {np.median(q[:, 1]):+.3f} ({len(q)})')
raw = {'set': S['set'], 'rows': {d: [[p[0], p[1]] for p in sorted(rows[d])] for d in rows}, 'heights': {d: float(np.median([q['z'] for q in O['lights'] if q['side'] == K and X0 < q['x'] < X1 and min('CDEF', key=lambda k: abs(np.interp(q['x'], *np.array(O['decks'][k]).T) + q['over'] - q['z'])) == d])) for d in rows}, 'laps': {}}
for name, L in O['laps'].items():
    out = []
    for x, y, z in L:
        if not X0 < x < X1:
            continue
        s, w = np.linspace(-1, 1, 41), np.linspace(-.5, .5, 101)
        U, V = np.meshgrid(s, w)
        P = np.stack([x + U, 0 * U - (-K) * -1 * 0 + K * y, z + V], -1)
        slope = np.interp(x + s, [q[0] for q in L], [q[2] for q in L]) - z
        P[..., 2] += slope
        q, t = put(P)
        if t.min() <= 1 or q[..., 0].min() < 2 or q[..., 0].max() > g.shape[1] - 3 or q[..., 1].min() < 2 or q[..., 1].max() > g.shape[0] - 3:
            continue
        m = np.median(grey(q), 1)
        k = max(3, int(.12 / .01) | 1)
        dark = np.convolve(np.pad(m, 20, 'edge'), np.ones(41) / 41, 'same')[20:-20] - m
        i = int(np.argmax(dark))
        noise = np.median(np.abs(dark)) * 1.48
        if dark[i] > 4 * noise and dark[i] > 2:
            out.append(f'{x:.0f}:{w[i]:+.2f}')
            raw['laps'].setdefault(name, []).append([x, z, round(float(w[i]), 3)])
    if out:
        print(f'{S["set"]} lap {name}: ' + ' '.join(out))
json.dump(raw, open(f'fresh/out/hull-2/rows-{S["set"]}.json', 'w'))  # for laps-make.py
