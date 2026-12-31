"""Side lights of D read from photographs of Titanic, against the lights of C and the frames.

  python fresh/crew/tools/shell-lights.py form.json lines.json [H1559 ...]

form.json, lines.json: shell-form.mjs, shell-rows.mjs. Each light was found by eye on the
side laid flat (shell-rows.py view); the numbers below are those places, (x, height over
deck C). The script finds the middle of the dark spot, then takes away what the camera has
wrong, learnt in the same picture from lights whose place is known: C, and between x 113
and 163 the pairs of D (H1501, st0406 and the builders' sheets). Printed: the place, its
height, the nearest middle of a frame space and how far off it is in frame spaces.
"""
import json, os, sys
import numpy as np
import importlib.util
from scipy.ndimage import gaussian_filter
here = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('rows', os.path.join(here, 'shell-rows.py')); rows = importlib.util.module_from_spec(spec); spec.loader.exec_module(rows)

SEEN = {
 'H1559': {'one': [(2.2, -.53), (4.15, -.65), (5.4, -.7), (7.35, -.77), (8.6, -.8), (9.95, -.85), (12.05, -.9), (13.55, -.95), (14.35, -.97), (16.7, -1.), (18.2, -1.), (19.75, -.97), (21.5, -1.03), (23.1, -1.05), (24.65, -1.1), (26.35, -1.1), (28.9, -1.1), (30.75, -1.13), (32.55, -1.15), (34.4, -1.15), (37.2, -1.2), (39.15, -1.22), (41.1, -1.22), (43.05, -1.25), (46.0, -1.3), (47.9, -1.3), (48.8, -1.3), (50.75, -1.3), (51.7, -1.3), (53.6, -1.3), (56.4, -1.32), (58.4, -1.32), (59.35, -1.32), (61.2, -1.32), (62.2, -1.32), (64.1, -1.33), (66.1, -1.37), (68., -1.37), (69.9, -1.38)],
           'upper': [(71.5, -.78), (72.5, -.8), (75.4, -.82), (78.3, -.83)], 'lower': [(71.7, -1.5), (72.7, -1.52), (75.55, -1.5), (78.5, -1.5)]},
 'H1569': {'one': [(57.9, -1.25), (58.7, -1.25), (60.5, -1.22), (61.4, -1.22), (63.3, -1.22), (65.3, -1.2), (67.1, -1.27), (69.1, -1.3), (206.4, -1.42), (208.2, -1.42), (210., -1.42), (211.8, -1.42), (213.7, -1.42), (215.5, -1.4), (217.2, -1.38), (218.9, -1.37), (220.5, -1.35), (222.15, -1.35), (224.75, -1.28), (226.4, -1.25), (228.7, -1.18), (230.9, -1.15), (232.5, -1.13), (234., -1.1), (236.1, -1.07), (238.2, -1.), (242.4, -.93), (244.5, -.87), (246.4, -.85), (248.1, -.78)],
           'upper': [(71., -.65), (72., -.72), (75.1, -.72), (77.8, -.75), (79.6, -.73), (83.3, -.75), (86.05, -.72), (87.75, -.75), (88.7, -.7), (91.4, -.75), (93.2, -.75), (95.1, -.7), (96.8, -.7), (98.75, -.7), (100.6, -.75), (102.45, -.7), (104.35, -.7), (106.1, -.75), (107.95, -.75), (109.8, -.75), (111.7, -.75), (114.35, -.7), (115.3, -.7), (118., -.7), (118.95, -.7), (119.9, -.75), (122.5, -.7), (123.45, -.7), (126.1, -.7), (127.1, -.7), (128., -.7), (129.7, -.75), (130.7, -.7), (132.6, -.7), (133.5, -.7)],
           'lower': [(70.9, -1.37), (72., -1.35), (74.8, -1.38), (77.7, -1.3), (79.4, -1.35), (83.3, -1.4), (86.05, -1.4), (91.4, -1.4), (93.2, -1.4), (94.95, -1.4), (96.75, -1.38), (98.6, -1.4), (100.5, -1.35), (102.35, -1.4), (104.3, -1.4), (106.1, -1.4), (107.9, -1.4), (109.7, -1.4), (111.7, -1.4), (114.3, -1.35), (115.2, -1.35), (117.8, -1.42), (118.8, -1.35), (119.8, -1.35), (122.4, -1.4), (123.4, -1.4), (126.1, -1.4), (127., -1.4), (128., -1.4), (129.5, -1.42), (130.6, -1.42), (132.5, -1.4), (133.4, -1.4)]},
 'H1560': {'one': [(231.2, -1.3), (232.75, -1.23), (234.2, -1.2), (236.4, -1.17), (238.45, -1.1), (240.5, -1.07), (242.55, -1.), (244.6, -.93), (248.35, -.82)]},
 'H1561': {'one': [(213.7, -1.48), (215.55, -1.5), (217.2, -1.45), (218.95, -1.45), (238.4, -1.12), (240.4, -1.05), (242.5, -1.), (244.6, -.94), (246.5, -.88), (248.35, -.83)]},
}
KNOWN = (113, 163)   # D, both rows


def snap(S, x, dz, w=.42, h=.42):
    """Middle of the dark spot within w, h of a place."""
    k = 60
    for r in (1., .8, .8, .8):
        X = np.arange(x - w * r, x + w * r, 1 / k); Z = np.arange(dz - h * r, dz + h * r, 1 / k); A, B = np.meshgrid(X, Z); p, _ = S.pixel(A, B); u, v = p[..., 0], p[..., 1]
        if u.min() < 1 or v.min() < 1 or u.max() > S.W - 3 or v.max() > S.H - 3: return None
        i, j = u.astype(int), v.astype(int); a, b = u - i, v - j; g = gaussian_filter(S.im[j, i] * (1 - a) * (1 - b) + S.im[j, i + 1] * a * (1 - b) + S.im[j + 1, i] * (1 - a) * b + S.im[j + 1, i + 1] * a * b, .02 * k)
        lo, hi = np.percentile(g, 3), np.percentile(g, 75); d = np.clip(lo + .55 * (hi - lo) - g, 0, None) * np.exp(-(((A - x) / w) ** 2 + ((B - dz) / h) ** 2)); x, dz = float((d * A).sum() / d.sum()), float((d * B).sum() / d.sum())
    return x, dz, float(hi - lo)


def rim(S, x, dz, d, far=.6):
    """Middle of a hole of breadth d by its rim. In dock the glass shines and only a sickle
    of the hole is dark: its middle lies .05 too high, so the dark spot does not do there."""
    k = 80; r = far + d / 2 + .08; xs = np.arange(x - r, x + r, 1 / k); zs = np.arange(dz - .75, dz + .75, 1 / k); A, B = np.meshgrid(xs, zs); p, _ = S.pixel(A, B); u, v = p[..., 0], p[..., 1]
    if u.min() < 1 or v.min() < 1 or u.max() > S.W - 3 or v.max() > S.H - 3: return None
    i, j = u.astype(int), v.astype(int); a, b = u - i, v - j; g = gaussian_filter(S.im[j, i] * (1 - a) * (1 - b) + S.im[j, i + 1] * a * (1 - b) + S.im[j + 1, i] * (1 - a) * b + S.im[j + 1, i + 1] * a * b, .015 * k)
    t = np.linspace(0, 2 * np.pi, 48, endpoint=False); best = None; w = .05
    def at(X, Z): return g[np.clip(((Z - zs[0]) * k).round().astype(int), 0, len(zs) - 1), np.clip(((X - xs[0]) * k).round().astype(int), 0, len(xs) - 1)]
    S0 = []
    for ox in np.arange(-far, far + .001, .02):
        for oz in np.arange(-.2, .201, .01):
            e = np.abs(at(x + ox + (d / 2 + w) * np.cos(t), dz + oz + (d / 2 + w) * np.sin(t)) - at(x + ox + (d / 2 - w) * np.cos(t), dz + oz + (d / 2 - w) * np.sin(t))); S0.append((float(np.sqrt(e).mean()), ox, oz))
    S0.sort(reverse=True); top = np.array([s for s in S0 if s[0] > S0[0][0] * .97 and abs(s[1] - S0[0][1]) < .15]); return x + float(top[:, 1].mean()), dz + float(top[:, 2].mean()), float(g.max() - g.min())


def camera(S, key):
    """What the camera has wrong at a place, from the known lights in the picture."""
    L = [l for l in S.J['lights'] if l['side'] == S.side and (l['d'] == 'C' and l['kind'] != 'box' or l['d'] == 'D' and KNOWN[0] < l['x'] < KNOWN[1])]; R = []
    for l in L:
        x = l['read']; h = l['z'] - float(S.deck(l['x'])); p, d = S.pixel(np.array([x]), np.array([h]))
        if not (20 < p[0, 0] < S.W - 20 and 20 < p[0, 1] < S.H - 20): continue
        along = S.scale(x, h)[0]
        if along < 7: continue
        q = rim(S, x + guess(key, x), h, l['w'], .25) if key in ('H1501', 'H1502', 'st0406') else snap(S, x + guess(key, x), h, .55 if l['w'] > .5 else .42, .45)
        if q and q[2] > 15: R.append((x, h, q[0] - x, q[1] - h, l['d']))
    return R


def guess(key, x): return {'H1569': float(np.interp(x, [60, 100, 135, 200, 228, 236, 252], [.1, .55, .6, .15, 0, .35, .4])), 'H1561': float(np.interp(x, [230, 238, 252], [0, .4, .4])), 'H1560': float(np.interp(x, [230, 236, 252], [.1, .4, .4]))}.get(key, 0.)


def wrong(R, x, h, reach=14.):
    """Local straight fit in x (and, where D is known, in height) of the camera's error."""
    A = np.array([r[:4] for r in R]); w = np.exp(-((A[:, 0] - x) / reach) ** 2) + 1e-9; M = np.stack([np.ones(len(A)), (A[:, 0] - x) / 10, A[:, 1] - h], 1); out = []
    for c in (2, 3):
        v = w.copy()
        for _ in range(8):
            N = M.T @ (M * v[:, None]) + np.diag([0, .3, .3 if c == 3 else 1.]) * .3; s = np.linalg.solve(N, M.T @ (v * A[:, c])); e = A[:, c] - M @ s; v = w / (1 + (e / .1) ** 2)
        out.append((float(s[0]), float(np.sqrt((w * e ** 2 / (1 + (e / .3) ** 2)).sum() / w.sum()))))
    return out


if __name__ == '__main__':
    form, lines, *keys = sys.argv[1:]; F = np.array(sorted(json.load(open(form))['frames'].values())); mid = (F[1:] + F[:-1]) / 2; table = {}
    for key in keys or SEEN:
        S = rows.Side(form, lines, key); R = camera(S, key); print(f'\n{key}: {len(R)} known lights; off by, x', ' '.join(f'{r[0]:.0f}{r[4]}:{r[2]:+.2f},{r[3]:+.2f}' for r in R))
        for row, P in SEEN[key].items():
            for x, h in P:
                q = snap(S, x, h, .40, .40)
                if q is None: continue
                (ex, sx), (eh, sh) = wrong(R, q[0], q[1]); a, b = q[0] - ex, q[1] - eh; i = int(np.argmin(np.abs(mid - a))); sp = F[i + 1] - F[i]
                table.setdefault(row, []).append(dict(photo=key, x=round(a, 3), over_C=round(b, 3), error=[round(sx, 2), round(sh, 2)], middle=round(float(mid[i]), 3), off=round(float((a - mid[i]) / sp), 2), dark=round(q[2])))
    for row, T in table.items():
        print('\n' + row)
        for t in sorted(T, key=lambda t: t['x']): print(f"{t['photo']} x {t['x']:7.2f}  over C {t['over_C']:+.2f}  +-{t['error'][0]:.2f},{t['error'][1]:.2f}  middle {t['middle']:7.2f}  off {t['off']:+.2f}  dark {t['dark']}")
        o = np.abs([t['off'] for t in T]); print(f'{len(o)} readings, {(o < .25).sum()} within a quarter space of a middle (chance: half)')
