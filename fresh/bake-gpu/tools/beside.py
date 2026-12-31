"""Two results for the same points, side by side in numbers.

  python beside.py <bake folder> <one light.bin> <other light.bin> [x0,y0,z0,x1,y1,z1]

Points count by the area round them. Says, by day and by lamp: the light of all
together (other over one), and how far the two are apart point by point where
there is enough light to see.
"""
import sys
import numpy as np

folder, one, other = sys.argv[1:4]
_, nv, ni, lit = open(folder + '/bake.txt').readline().split()
nv, ni, lit = int(nv), int(ni), int(lit)
raw = np.memmap(folder + '/geometry.bin', dtype=np.uint8, mode='r')
pos = np.ascontiguousarray(raw[:lit * 32].reshape(lit, 32)[:, :12]).view('<f4')
idx = np.ascontiguousarray(raw[nv * 32:nv * 32 + ni * 4]).view('<u4').reshape(-1, 3)
idx = idx[np.all(idx < lit, axis=1)]
a = np.linalg.norm(np.cross(pos[idx[:, 1]] - pos[idx[:, 0]], pos[idx[:, 2]] - pos[idx[:, 0]]), axis=1) / 6
area = np.bincount(idx.ravel(), np.repeat(a, 3), lit)
if len(sys.argv) > 4:
    b = [float(v) for v in sys.argv[4].split(',')]
    area *= np.all((pos >= b[:3]) & (pos <= b[3:]), axis=1)


def light(path):
    b = np.fromfile(path, dtype=np.uint8)[:lit * 8].reshape(lit, 8).astype(float)
    return [b[:, o:o + 3].mean(1) * 2.0 ** (b[:, o + 3] - 136) for o in (0, 4)]


for name, p, q in zip(('day', 'lamp'), light(one), light(other)):
    ok = area > 0
    p, q, w = p[ok], q[ok], area[ok]
    print(f'{name:5} all together {np.sum(q * w) / max(np.sum(p * w), 1e-12):.3f}')
    for low, high in ((1e-5, 1e-3), (1e-3, .1), (.1, 1e9)) if name == 'day' else ((.01, .3), (.3, 3), (3, 1e9)):
        at = (p + q) / 2 > low
        at &= (p + q) / 2 <= high
        if at.sum() < 100:
            continue
        r = np.log(np.maximum(q[at], 1e-9) / np.maximum(p[at], 1e-9))
        o = np.argsort(np.abs(r))
        c = np.cumsum(w[at][o])
        half, most, all_ = [np.expm1(np.abs(r)[o][np.searchsorted(c, k * c[-1])]) * 100 for k in (.5, .9, .99)]
        print(f'      from {low:g} to {high:g}: {np.sum(w[at]):8.0f} m2, together {np.sum(q[at] * w[at]) / np.sum(p[at] * w[at]):.3f}, apart by {half:.1f} % (half), {most:.1f} % (nine in ten), {all_:.0f} % (99 in 100)')
