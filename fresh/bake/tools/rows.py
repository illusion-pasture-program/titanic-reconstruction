"""Like pieces set in a row, end to end: how far does the light of one leap from
that of the next? (#1610, #1699)

  python rows.py <copy of a pack> <light.bin> [<light.bin> ...]

For every piece with a neighbour on both sides, on every face along the row:
its light against the mean of the two neighbours. An even run gives nothing, a
single piece that shines among dark ones gives much. The parts of 1.
"""
import json
import sys

import numpy as np

pack, lights = sys.argv[1], sys.argv[2:]
ship = json.load(open(pack + '/ship.json', encoding='utf-8'))
nv = ship['vertices']
raw = np.fromfile(pack + '/spots.bin', dtype=np.uint8)
raw = raw.reshape(ship['placed'], -1)
at = np.ascontiguousarray(raw[:, :28]).view('<f4').astype(float)
part = np.ascontiguousarray(raw[:, 28:32]).view('<u4').ravel()
part = part & 0x1fff | part >> 14 & 0xe000  # app/bits.ts
n = len(at)
cos, sin = np.cos(at[:, 3]), np.sin(at[:, 3])
where = {}
for i in range(n):
    where.setdefault((part[i], round(at[i, 2], 3), round(at[i, 3], 3)), []).append(i)
rows = []
for of in where.values():
    of = np.array(of)
    if len(of) < 3:
        continue
    c, s = cos[of[0]], sin[of[0]]
    x, y = at[of, 0] * c + at[of, 1] * s, -at[of, 0] * s + at[of, 1] * c
    for axis, (along, across) in enumerate(((x, y), (y, x))):
        order = np.lexsort((along, np.round(across, 2)))
        a, b, w = along[order], np.round(across[order], 2), of[order]
        d = np.diff(a)
        for k in range(1, len(w) - 1):
            if b[k - 1] == b[k] == b[k + 1] and .05 < d[k - 1] < .6 and abs(d[k] - d[k - 1]) < .02:
                rows.append((w[k - 1], w[k], w[k + 1], axis))
rows = np.array(rows)
print(f'{n} pieces, {len(rows)} with a like neighbour on both sides')
for name in lights:
    l = np.fromfile(name, dtype=np.uint8).reshape(-1, 8)[nv:nv + n * 6].astype(float)
    for part_, o in (('day', 0), ('lamp', 4)):
        v = np.where(l[:, o + 3:o + 4] > 0, l[:, o:o + 3] * 2.0 ** (l[:, o + 3:o + 4] - 136), 0) @ [.2126, .7152, .0722]
        v = v.reshape(n, 6)
        off = []
        for axis in (0, 1):
            r = rows[rows[:, 3] == axis]
            for face in range(6):
                if face // 2 == axis:
                    continue
                p, q, s = (v[r[:, k], face] for k in range(3))
                m = (p + s) / 2
                ok = m > np.median(v[v > 0]) * .3
                off.append(abs(q[ok] / m[ok] - 1))
        off = np.concatenate(off)
        print(f'{name[-28:]:28} {part_:5} {len(off):6} faces: half under {np.median(off):.2f}, nine in ten under {np.percentile(off, 90):.2f}, one in a hundred over {np.percentile(off, 99):.2f}; over .3: {(off > .3).mean() * 100:.1f} %')
