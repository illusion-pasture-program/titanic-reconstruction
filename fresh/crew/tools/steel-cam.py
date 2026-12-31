# Camera of a photograph from things that are NOT beams, then where the beams of the picture fall.
#   python fresh/crew/tools/steel-cam.py <shot.json> [--draw]
# A shot names: picture, deck (heights are over it), start, constraints, readings.
#   upright: [x, y, u, v]        an upright edge at (x, y) passes the pixel (u, v)
#   level:   [y, z, u, v]        a fore and aft line at breadth y, height z over the deck passes the pixel
#   point:   [x, y, z, u, v]
#   A number may be the name of an unknown: "h1"; its first guess and spread stand in `free`.
# Readings: {name: {plane: 'z'|'y'|'x', at, px: [[u, v], ...]}} give positions on a plane.
import json, sys, os, numpy as np, cv2
from scipy.optimize import least_squares
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
M = json.load(open(os.path.join(ROOT, 'fresh/out/steel/model.json')))
FX = np.array([f['x'] for f in M['frames']]); FN = [f['name'] for f in M['frames']]
def Z(d, x):
    ok = [i for i, v in enumerate(M['z'][d]) if v is not None]
    return float(np.interp(x, FX[ok], [M['z'][d][i] for i in ok]))
def near(x):
    i = int(np.argmin(abs(FX - x))); return FN[i], float(x - FX[i])

class Shot:
    def __init__(s, path):
        s.c = json.load(open(path, encoding='utf8')); s.d = s.c['deck']; s.names = list(s.c.get('free', {}))
        im = cv2.imdecode(np.fromfile(s.c['picture'], np.uint8), 1); s.im = im; s.H, s.W = im.shape[:2]
    def cam(s, q):
        a, b, r = q[3:6]; f = np.array([np.cos(b) * np.cos(a), np.cos(b) * np.sin(a), np.sin(b)])
        x = np.cross(f, [0, 0, 1]); x /= np.linalg.norm(x); y = np.cross(x, f)
        return f, x * np.cos(r) + y * np.sin(r), y * np.cos(r) - x * np.sin(r)
    def proj(s, q, P):
        f, x, y = s.cam(q); d = np.asarray(P, float) - q[:3]; z = d @ f; k = np.exp(q[6]) * s.W
        cx, cy = s.W / 2 + q[7] * s.W, s.H / 2 + q[8] * s.W
        u, v = k * (d @ x) / z, -k * (d @ y) / z
        if s.c.get('lens'): t = 1 + q[9] * (u * u + v * v) / s.W ** 2; u, v = u * t, v * t
        return np.stack([cx + u, cy + v, z], -1)
    def ray(s, q, u, v):
        f, x, y = s.cam(q); k = np.exp(q[6]) * s.W; a, b = u - s.W / 2 - q[7] * s.W, v - s.H / 2 - q[8] * s.W
        if s.c.get('lens'):
            A, B = a, b
            for _ in range(12): t = 1 + q[9] * (a * a + b * b) / s.W ** 2; a, b = A / t, B / t
        return f + x * a / k - y * b / k
    def val(s, q, v):      # a number, an unknown, or [unknown, n, step]: unknown + n * step
        if isinstance(v, list): return s.val(q, v[0]) + v[1] * s.val(q, v[2])
        return q[10 + s.names.index(v)] if isinstance(v, str) else v
    def row(s, q, r):      # beams athwart: phase and depth (and spacing) with the camera held
        px = np.array(r['px'], float); k = np.array(r.get('k', range(len(px)))); sgn = np.sign(s.cam(q)[0][0])
        def xs(deep): return np.array([s.onplane(q, u, v, 'z', (r['deck'], -deep))[0] for u, v in px])
        def f(p, free):
            x = xs(p[1]); w = 1 / np.maximum(4, abs(x - q[0])) ** 1.5; return ((x - (p[0] + sgn * k * (p[2] if free else .9144))) * w) * 20
        out = []
        for free in (False, True):
            a = least_squares(f, [xs(.25)[0], .25, .9144][:3 if free else 2], args=(free,)); x = xs(a.x[1]); off = x - (a.x[0] + sgn * k * (a.x[2] if free else .9144))
            se = np.sqrt(np.diag(np.linalg.pinv(a.jac.T @ a.jac)) * (a.fun ** 2).sum() / max(1, len(px) - len(a.x))); out.append((a.x, se, off))
        return out
    def off(s, q, which=None):
        out = []; lab = []
        for x, y, u, v in s.c.get('upright', []):
            x, y = s.val(q, x), s.val(q, y); z0 = Z(s.d, x); p = s.proj(q, [[x, y, z0 + .5], [x, y, z0 + 2]]); out.append(s.line(p, u, v)); lab.append(('upright', x, y))
        for y, z, u, v in s.c.get('level', []):
            y, z = s.val(q, y), s.val(q, z); g = s.ray(q, u, v); k = (y - q[1]) / g[1] if abs(g[1]) > 1e-6 else 1; x0 = q[0] + g[0] * k
            x0 = float(np.clip(x0, 0, 258)); a = [[x0 - .5, y, Z(s.d, x0 - .5) + z], [x0 + .5, y, Z(s.d, x0 + .5) + z]]; out.append(s.line(s.proj(q, a), u, v)); lab.append(('level', y, z))
        for x, y, z, u, v in s.c.get('point', []):
            x, y, z = (s.val(q, t) for t in (x, y, z)); p = s.proj(q, [x, y, Z(s.d, x) + z]); out += [p[0] - u, p[1] - v] if p[2] > .05 else [1e4, 1e4]; lab += [('pu', x, y), ('pv', x, y)]
        for a, b, axis in s.c.get('along', []):      # two pixels on one line parallel to an axis
            m = s.ray(q, *a); e = np.eye(3)['xyz'.index(axis)]; X = float(np.clip(q[0] + 6 * np.sign(s.cam(q)[0][0]), 6, 250))
            if axis == 'x': e = np.array([1, 0, (Z(s.d, X + 1) - Z(s.d, X - 1)) / 2])      # the sheer
            n = np.cross(m, e); f, x, y = s.cam(q); k = np.exp(q[6]) * s.W
            g = s.ray(q, *b); nx, ny = n @ x, n @ y; t = np.hypot(nx, ny); out.append(k * (n @ g) / t if t > 1e-9 else 100.); lab.append(('along', axis, a[0]))
        out = np.array(out, float); return (out, lab) if which else out
    @staticmethod
    def line(p, u, v):
        a, b = p[0][:2], p[1][:2]; e = b - a; n = np.hypot(*e) or 1; return float(np.clip((e[0] * (v - a[1]) - e[1] * (u - a[0])) / n, -4000, 4000)) if p[0][2] > .02 and p[1][2] > .02 else 4000.
    def solve(s):
        c = s.c; st = c['start']; base = np.array([*st['eye'], *st['turn'], np.log(st['focal']), *(st.get('shift') or [0, 0]), 0] + [c['free'][n][0] for n in s.names], float)
        sd = np.array([*(st.get('spread') or [8, 4, 1]), .6, .3, .15, 1e-4 if c.get('fixf') else .5, *(c.get('shift') or [.02, .02]), .3 if c.get('lens') else 1e-6] + [c['free'][n][1] for n in s.names])
        px = c.get('px', 3)
        def cost(q): return np.concatenate([s.off(q) / px, (q - base) / sd * c.get('soft', .3)])
        best = None; rng = np.random.default_rng(1)
        for i in range(c.get('tries', 24)):
            q0 = base + (rng.normal(size=len(base)) * sd * .5 if i else 0)
            try: r = least_squares(cost, q0, x_scale=sd, loss='soft_l1' if c.get('robust') else 'linear', max_nfev=400)
            except Exception: continue
            if best is None or r.cost < best.cost: best = r
        s.q = best.x; J = best.jac; s.cov = np.linalg.pinv(J.T @ J); return s.q
    def onplane(s, q, u, v, plane, at):
        g = s.ray(q, u, v); i = 'xyz'.index(plane)
        if plane == 'z':
            p = q[:3] + g * 5
            for _ in range(20):
                k = (Z(at[0], np.clip(p[0], 5, 250)) + at[1] - q[2]) / g[2]; p = q[:3] + g * k
            return p
        return q[:3] + g * ((at - q[i]) / g[i])

if __name__ == '__main__':
    s = Shot(sys.argv[1]); q = s.solve(); o, lab = s.off(q, 1); se = np.sqrt(np.diag(s.cov))
    print('eye', q[:3].round(3), '+-', se[:3].round(3), 'over deck', round(q[2] - Z(s.d, q[0]), 3), 'turn', q[3:6].round(4), 'focal', round(float(np.exp(q[6])), 4), 'shift', q[7:9].round(4), 'lens', round(q[9], 4), 'rms px', round(float(np.sqrt((o ** 2).mean())), 2))
    for n in s.names: print(' ', n, round(float(s.val(q, n)), 3), '+-', round(float(se[10 + s.names.index(n)]), 3))
    print('  off:', ' '.join(f'{l[0][0]}{l[1]:.1f}:{v:.1f}' if not isinstance(l[1], str) else f'{l[1]}:{v:.1f}' for l, v in zip(lab, o)))
    for name, r in s.c.get('readings', {}).items():
        P = [s.onplane(q, u, v, r['plane'], r['at']) for u, v in r['px']]
        ax = 0 if r['plane'] != 'x' else 1
        print(name, '|', '  '.join(f'{p[0]:.2f}({near(p[0])[0]} {near(p[0])[1]:+.2f}) y{p[1]:.2f} z{p[2] - Z(s.d, p[0]):.2f}' for p in P))
    for name, r in s.c.get('beams', {}).items():
        for tag, (p, se, off) in zip(('every .9144', 'spacing free'), s.row(q, r)):
            print(name, tag, '| first', p[0].round(3), near(p[0]), 'depth under', r['deck'], p[1].round(3), 'spacing', p[2].round(4) if len(p) > 2 else .9144, '+-', se.round(3), '| rms m', round(float(np.sqrt((off ** 2).mean())), 3), 'first ten', off[:10].round(2))
    json.dump({'eye': q[:3].tolist(), 'q': q.tolist(), 'names': s.names}, open(sys.argv[1].replace('.json', '.cam.json'), 'w'))
