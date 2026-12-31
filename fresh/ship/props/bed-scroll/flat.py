"""The ends and the open side of the bedstead laid flat, 1 dot to the mm, from the solved prints (solve.py --fix first).
python flat.py <out folder>.   Head and foot: c from the middle of the wall-side post to the open side. Side: a from the head posts' middle."""
import sys
import numpy as np
from PIL import Image, ImageDraw
import solve as S
out = sys.argv[1]; x = np.load(sys.path[0] + '/solved.npy'); e, cams, spots, s37 = S.split(x)
R = '../'; M = R + 'cleanTitanic2/evidence/magazine/figures/p0289_fig_'
FILE = {'H1485': R + 'titanic-references/harland-wolff/H1485.jpg', 'Fig 108': M + '108.jpg', 'Fig 109': M + '109.jpg', 'A-37': R + 'cleanTitanic2/evidence/video-every-picture/stills/st0375.png'}
m = e['B'] / 2
def dots(name, P):
    if name == 'A-37': return np.array([S.put37((s37[0] + a, s37[1] - c, S.FLOOR + z)) for a, c, z in P])
    return np.array([S.put(cams[name], S.stand(spots[name], q), S.SHOT[name][0]) for q in P])
def flat(name, plane, u0, u1, z0, z1, k, file, at=0):
    """plane 'a' (an end, at a) or 'c' (the open side, at c)."""
    im = np.asarray(Image.open(FILE[name]).convert('L'), float); w, h = int((u1 - u0) * 1000 * k), int((z1 - z0) * 1000 * k)
    pt = lambda u, z: (at, u, z) if plane == 'a' else (u, at, z)
    src = dots(name, [pt(u0, z1), pt(u1, z1), pt(u1, z0), pt(u0, z0)]); dst = np.array([(0, 0), (w, 0), (w, h), (0, h)], float)
    rows, rhs = [], []
    for (X, Y), (px, py) in zip(dst, src): rows += [[X, Y, 1, 0, 0, 0, -px * X, -px * Y], [0, 0, 0, X, Y, 1, -py * X, -py * Y]]; rhs += [px, py]
    H = np.append(np.linalg.solve(np.array(rows), rhs), 1).reshape(3, 3); X, Y = np.meshgrid(np.arange(w) + .5, np.arange(h) + .5); q = np.einsum('ij,jkl->ikl', H, np.stack([X, Y, np.ones_like(X)])); px, py = q[0] / q[2], q[1] / q[2]
    ok = (px > 0) & (py > 0) & (px < im.shape[1] - 1) & (py < im.shape[0] - 1); i, j = np.clip(py - .5, 0, im.shape[0] - 2), np.clip(px - .5, 0, im.shape[1] - 2); a, b = i.astype(int), j.astype(int); f, g = i - a, j - b
    v = im[a, b] * (1 - f) * (1 - g) + im[a + 1, b] * f * (1 - g) + im[a, b + 1] * (1 - f) * g + im[a + 1, b + 1] * f * g; v = np.where(ok, v, 128); lo, hi = np.percentile(v[ok], [1, 98]); v = np.clip((v - lo) / (hi - lo), 0, 1) ** .6 * 255
    o = Image.fromarray(v.astype('uint8')).convert('RGB'); d = ImageDraw.Draw(o)
    for t in np.arange(np.ceil(u0 * 50) / 50, u1, .02): X = (t - u0) * 1000 * k; big = abs(t * 10 - round(t * 10)) < 1e-6; d.line([(X, 0), (X, 16 if big else 7)], fill=(255, 40, 40)); big and d.text((X + 2, 8), '%.0f' % (t * 1000), fill=(255, 40, 40)); big and d.line([(X, 0), (X, h)], fill=(255, 120, 120), width=1)
    for t in np.arange(np.ceil(z0 * 50) / 50, z1, .02): Y = (z1 - t) * 1000 * k; big = abs(t * 10 - round(t * 10)) < 1e-6; d.line([(0, Y), (16 if big else 7, Y)], fill=(255, 40, 40)); big and d.text((18, Y), '%.0f' % (t * 1000), fill=(255, 40, 40)); big and d.line([(0, Y), (w, Y)], fill=(255, 120, 120), width=1)
    o.save(out + '/' + file)
if __name__ == '__main__':
    for n in S.SHOT:
        t = n.replace(' ', ''); flat(n, 'a', -.06, .86, .70, 1.22, 1.7, 'head-%s.png' % t); flat(n, 'a', -.06, .86, .36, 1.16, 1.7, 'foot-%s.png' % t, at=e['L'])
    B = e['B']; flat('H1485', 'c', -.05, .80, .40, 1.0, 1.7, 'side-head-H1485.png', at=B); flat('H1485', 'c', e['L'] - .5, e['L'] + .05, .36, 1.0, 2, 'side-foot-H1485.png', at=B); flat('A-37', 'c', -.05, .85, .38, 1.22, 1.7, 'side-A37.png', at=B)
