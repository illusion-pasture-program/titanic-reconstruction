"""Which sheets of a ceiling lie on one another, and which one shows?

  python sheets.py <public/pack> x0 y0 x1 y1 z [up]

Looks up (or down, with `up`) at a grid of points of the area, finds every
sheet within 40 mm of height z's nearest and says how far apart they are. Two
sheets less than a few millimetres apart cross, because each is flat between
its own points and the ship's decks are not flat.
"""
import json
import sys

import numpy as np

pack = sys.argv[1]
x0, y0, x1, y1, z = [float(v) for v in sys.argv[2:7]]
sign = 1 if 'up' in sys.argv else -1
ship = json.load(open(pack + '/ship.json', encoding='utf8'))
nv, ni = ship['vertices'], ship['indices']
raw = np.memmap(pack + '/geometry.bin', dtype=np.uint8, mode='r')
g = raw[:nv * 32].reshape(nv, 32)
pos = np.ascontiguousarray(g[:, :12]).view('<f4')
part = np.ascontiguousarray(g[:, 28:32]).view('<u4')[:, 0]
part = part & 0x1fff | part >> 14 & 0xe000  # app/bits.ts
idx = np.ascontiguousarray(raw[nv * 32:nv * 32 + ni * 4]).view('<u4').reshape(-1, 3)
p = pos[idx]
lo, hi = p.min(1), p.max(1)
m = (hi[:, 0] > x0) & (lo[:, 0] < x1) & (hi[:, 1] > y0) & (lo[:, 1] < y1) & (abs(p[:, :, 2].mean(1) - z) < .4)
n = np.cross(p[m][:, 1] - p[m][:, 0], p[m][:, 2] - p[m][:, 0])
flat = abs(n[:, 2]) > .95 * np.linalg.norm(n, axis=1)
t, who = p[m][flat], part[idx[m][flat][:, 0]]
print(len(t), 'level triangles')
seen, gaps = {}, {}
for x in np.linspace(x0, x1, 41):
    for y in np.linspace(y0, y1, 41):
        a, b, c = t[:, 0], t[:, 1], t[:, 2]
        d = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (b[:, 1] - a[:, 1])
        with np.errstate(all='ignore'):
            u = ((x - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (y - a[:, 1])) / d
            v = ((b[:, 0] - a[:, 0]) * (y - a[:, 1]) - (x - a[:, 0]) * (b[:, 1] - a[:, 1])) / d
        hit = (u >= 0) & (v >= 0) & (u + v <= 1)
        h = a[hit, 2] + u[hit] * (b[hit, 2] - a[hit, 2]) + v[hit] * (c[hit, 2] - a[hit, 2])
        if not len(h):
            continue
        o = np.argsort(h * -sign)
        h, w = h[o], who[hit][o]
        seen[w[0]] = seen.get(w[0], 0) + 1
        for k in range(1, len(h)):
            if abs(h[k] - h[0]) < .04 and w[k] != w[0]:
                gaps.setdefault((w[0], w[k]), []).append(abs(h[k] - h[0]) * 1000)
name = lambda i: ship['parts'][i]['id']
for w, c in sorted(seen.items(), key=lambda v: -v[1]):
    print(f'{c:5} times seen first: {name(w)}')
for (a, b), v in sorted(gaps.items(), key=lambda e: -len(e[1])):
    print(f'{len(v):5} times {name(a)} in front of {name(b)} by {min(v):.1f} to {max(v):.1f} mm')
