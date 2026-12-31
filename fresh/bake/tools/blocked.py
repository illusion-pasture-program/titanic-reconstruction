"""Windows with something solid close behind them, over a whole package.
     python fresh/bake/tools/blocked.py <pack> [far 2.5]
For each window pane (glass that lets light through) three rays go out of each
face. A pane is named when on BOTH faces, or on the face that is not the room's,
all rays end on something opaque nearer than `far`. Printed are the pane's part,
its middle, the way of the ray and what stands there; a mirror box behind a pane
or a wardrobe before one shows up too, so read the list, do not count it."""
import json, sys
import numpy as np
P = 'public/' + sys.argv[1] + '/'; FAR = float(sys.argv[2]) if len(sys.argv) > 2 else 2.5
s = json.load(open(P + 'ship.json', encoding='utf-8')); nv, ni = s['vertices'], s['indices']
raw = np.memmap(P + 'geometry.bin', np.uint8, 'r'); v = raw[:nv * 32].reshape(nv, 32)
pos = np.ascontiguousarray(v[:, :12]).view('<f4').reshape(-1, 3); mat = np.ascontiguousarray(v[:, 24:28]).view('<u4').ravel()
part = np.ascontiguousarray(v[:, 28:32]).view('<u4').ravel()
part = part & 0x1fff | part >> 14 & 0xe000  # app/bits.ts
idx = np.ascontiguousarray(raw[nv * 32:nv * 32 + ni * 4]).view('<u4').reshape(-1, 3)
M = s['materials']; name = {p['index']: p['id'] for p in s['parts']}
clear = np.array([bool(m.get('pass')) for m in M]); tri = pos[idx]; lo, hi = tri.min(1), tri.max(1); mid = tri.mean(1)
pane = np.where(clear[mat[idx[:, 0]]])[0]
w = np.cross(tri[pane, 1] - tri[pane, 0], tri[pane, 2] - tri[pane, 0]); area = np.linalg.norm(w, axis=1) / 2; ok = area > 1e-6
pane, w, area = pane[ok], w[ok] / (2 * area[ok])[:, None], area[ok]; up = np.abs(w[:, 2]) < .2; pane, w, area = pane[up], w[up], area[up]
w *= np.where((np.abs(w[:, 1]) > .5) & (w[:, 1] < 0) | (np.abs(w[:, 1]) <= .5) & (w[:, 0] < 0), -1, 1)[:, None]
# One group for each pane: same part, same .7 m of the ship.
key = {}
for k, c, n, a in zip(pane, mid[pane], w, area): key.setdefault((part[idx[k, 0]], *np.round(c / .7).astype(int)), []).append((k, c, n, a))
solid = ~clear[mat[idx[:, 0]]]
# Solid triangles by the cubes of 2 m that they touch, for a quick look.
CUBE = 2.0; which = np.where(solid)[0]; a0 = np.floor(lo[which] / CUBE).astype(np.int32); b0 = np.floor(hi[which] / CUBE).astype(np.int32)
code = lambda x, y, z: (x.astype(np.int64) + 512) * 1048576 + (y.astype(np.int64) + 512) * 1024 + z + 512
ids, codes = [], []; span = b0 - a0
for x in range(span[:, 0].max() + 1):
    for y in range(span[:, 1].max() + 1):
        for z in range(span[:, 2].max() + 1):
            k = (span[:, 0] >= x) & (span[:, 1] >= y) & (span[:, 2] >= z)
            if k.any(): ids.append(which[k]); codes.append(code(a0[k, 0] + x, a0[k, 1] + y, a0[k, 2] + z))
ids, codes = np.concatenate(ids), np.concatenate(codes); order = np.argsort(codes, kind='stable'); ids, codes = ids[order], codes[order]
def first(o, d):
    e = o + d * FAR; a, b = np.minimum(o, e) - .01, np.maximum(o, e) + .01
    p, q = np.floor(a / CUBE).astype(int), np.floor(b / CUBE).astype(int); got = []
    for x in range(p[0], q[0] + 1):
        for y in range(p[1], q[1] + 1):
            for z in range(p[2], q[2] + 1):
                k = (x + 512) * 1048576 + (y + 512) * 1024 + z + 512; got.append(ids[np.searchsorted(codes, k):np.searchsorted(codes, k, 'right')])
    c = np.unique(np.concatenate(got)); c = c[np.all(hi[c] >= a, 1) & np.all(lo[c] <= b, 1)]
    if not len(c): return None
    A = tri[c, 0]; e1, e2 = tri[c, 1] - A, tri[c, 2] - A; h = np.cross(d, e2); det = (e1 * h).sum(1)
    with np.errstate(all='ignore'):
        f = 1 / det; q0 = o - A; u = f * (q0 * h).sum(1); q = np.cross(q0, e1); g = f * (q * d).sum(1); t = f * (e2 * q).sum(1)
        hit = (np.abs(det) > 1e-12) & (u >= 0) & (g >= 0) & (u + g <= 1) & (t > .03) & (t < FAR)
    if not hit.any(): return None
    j = np.argmin(np.where(hit, t, 9)); return t[j], name.get(part[idx[c[j], 0]], '?') + ' ' + M[mat[idx[c[j], 0]]]['name']
rows = {}
for (p, *_), list_ in key.items():
    if sum(l[3] for l in list_) < .1: continue
    list_.sort(key=lambda l: -l[3])
    for way in (1, -1):
        got = [first(l[1], l[2] * way) for l in list_[:3]]
        if all(got): rows.setdefault((name.get(p, '?'), got[0][1], tuple((list_[0][2] * way).round(1) + 0.)), []).append((list_[0][1], min(g[0] for g in got)))
for (p, what, way), l in sorted(rows.items()):
    c = np.array([a for a, _ in l]); print(f'{len(l):3d} {p} -> {what} way {way} at {min(b for _, b in l):.2f} m, x {c[:, 0].min():.1f}..{c[:, 0].max():.1f} y {c[:, 1].min():.1f}..{c[:, 1].max():.1f} z {c[:, 2].mean():.1f}')
print(len(key), 'panes')
