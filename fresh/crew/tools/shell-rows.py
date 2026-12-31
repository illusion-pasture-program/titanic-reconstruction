"""The heavy rows of rivets in the photographs, measured from deck C.

  node fresh/crew/tools/shell-form.mjs form.json ; node fresh/crew/tools/shell-rows.mjs lines.json
  python fresh/crew/tools/shell-rows.py view form.json lines.json H1559 36 60 -2.6 2 60 160 out.png [bare]
  python fresh/crew/tools/shell-rows.py level form.json lines.json H1559 36 60 -2.6 2 [step] [out.png]

The side is laid flat with deck C (of our plan) drawn straight and level: a row that keeps
its distance from the deck is a straight level line, and the rule at the edge is that
distance in metres. `view`: x from, to, height over the deck from, to, pixels per metre
along and up. `level`: the mean brightness of level strips, `step` long (2 m), with the
dark and light lines it finds: heights over the deck. Cameras: runs/shell.json.
"""
import importlib.util, json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, gaussian_filter1d
here = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('cam', os.path.join(here, 'shell-cam.py')); cam = importlib.util.module_from_spec(spec); spec.loader.exec_module(cam)


class Side:
    """One photograph with its camera, asked by (x, height over deck C)."""
    def __init__(s, form, lines, key):
        s.c = json.load(open(os.path.join(here, '../runs/shell.json')))['cameras'][key]; s.side = 1 if s.c['side'] == 'port' else -1
        s.form = cam.Form(form); s.J = json.load(open(lines)); s.xs = np.array(s.J['xs']); s.q = np.array(s.c['camera'])
        s.im = np.asarray(Image.open(s.c['file']).convert('L')).astype(np.float32); s.H, s.W = s.im.shape
    def line(s, name, x):
        z = np.array([np.nan if v is None else v for v in s.J['lines'][name]]); return np.interp(x, s.xs, z)
    def deck(s, x): return s.line('deck C', x)
    def pixel(s, x, dz):
        z = s.deck(x) + dz; p, d = cam.project(s.q, np.stack([x, s.side * s.form.half(x, z), z], -1), s.W, s.H); return p, d
    def place(s, u, v, x, dz):
        """The (x, height) whose image is the pixel (u, v), from a first guess."""
        for _ in range(12):
            a = np.array([[x, dz], [x + .05, dz], [x, dz + .05]]); p, _ = s.pixel(a[:, 0], a[:, 1]); M = np.stack([p[1] - p[0], p[2] - p[0]], 1) / .05; d = np.linalg.solve(M, np.array([u, v]) - p[0]); x += d[0]; dz += d[1]
        return x, dz
    def flat(s, x0, x1, d0, d1, kx, kz):
        x = np.arange(x0, x1, 1 / kx); x = x[::-1] if s.side > 0 else x; X, D = np.meshgrid(x, np.arange(d1, d0, -1 / kz)); p, _ = s.pixel(X, D)
        ok = (p[..., 0] > 0) & (p[..., 0] < s.W - 2) & (p[..., 1] > 0) & (p[..., 1] < s.H - 2); u = np.where(ok, p[..., 0], 0); v = np.where(ok, p[..., 1], 0); i, j = u.astype(int), v.astype(int); a, b = u - i, v - j
        g = s.im[j, i] * (1 - a) * (1 - b) + s.im[j, i + 1] * a * (1 - b) + s.im[j + 1, i] * (1 - a) * b + s.im[j + 1, i + 1] * a * b
        return g, ok, p
    def scale(s, x, dz=0.):
        p, _ = s.pixel(np.array([x, x + .1, x]), np.array([dz, dz, dz + .1])); return np.linalg.norm(p[1] - p[0]) * 10, np.linalg.norm(p[2] - p[0]) * 10


def view(S, x0, x1, d0, d1, kx, kz, out, bare=False):
    g, ok, _ = S.flat(x0, x1, d0, d1, kx, kz); m = gaussian_filter(g, 40); w = np.sqrt(gaussian_filter((g - m) ** 2, 40)) + 3; e = np.clip((g - m) / w * 50 + 128, 0, 255).astype('uint8'); e[~ok] = 0
    o = Image.fromarray(e).convert('RGB'); D = ImageDraw.Draw(o); W, H = o.size; Y = (255, 220, 0); fx = lambda x: (x1 - x) * kx if S.side > 0 else (x - x0) * kx; fz = lambda d: (d1 - d) * kz
    for n in range(int(np.ceil(d0 * 10)), int(d1 * 10) + 1):
        L = 14 if n % 5 == 0 else 6; y = fz(n / 10); D.line([(0, y), (L, y)], fill=Y); D.line([(W - L, y), (W, y)], fill=Y)
        if n % 5 == 0: D.text((16, y - 6), f'{n / 10:+.1f}', fill=Y); D.text((W - 44, y - 6), f'{n / 10:+.1f}', fill=Y)
    for x in range(int(np.ceil(x0)), int(x1) + 1, 1): D.line([(fx(x), 0), (fx(x), 8 if x % 2 == 0 else 4)], fill=Y); x % 2 == 0 and D.text((fx(x) + 2, 8), str(x), fill=Y)
    if not bare:
        X = np.arange(x0, x1, .05); dash = lambda d, c: [D.point([(fx(x), fz(h)), (fx(x), fz(h) + 1)], fill=c) for x, h in zip(X, d) if np.isfinite(h) and int(x * 2) % 2 == 0]
        for n, c in (('deck C', (255, 0, 255)), ('paint', (0, 200, 255)), ('foot Y', (255, 220, 0)), ('foot X', (0, 255, 120))): dash(S.line(n, X) - S.deck(X), c)
        for r in S.J['rows']:
            z = np.interp(X, S.xs, [np.nan if v is None else v for v in r['z']]) - S.deck(X)
            for n in range(r['n']): dash(z + r.get('pitch', .117) * (n + .5), (255, 60, 40))
        for l in S.J['lights']:
            if l['side'] == S.side and x0 < l['x'] < x1: d = l['z'] - float(S.deck(l['x'])); a, b = fx(l['x']), fz(d); D.ellipse([a - l['w'] / 2 * kx, b - l['h'] / 2 * kz, a + l['w'] / 2 * kx, b + l['h'] / 2 * kz], outline=(80, 160, 255))
    o.save(out); print(out, o.size, 'photograph gives px per metre, along and up:', [tuple(round(float(v), 1) for v in S.scale(x)) for x in (x0, (x0 + x1) / 2, x1)])


def level(S, x0, x1, d0, d1, step=2., out=None):
    """Level lines, strip by strip. A row of heads two to four pixels apart is a light or dark line."""
    kz, res = 200, []
    for x in np.arange(x0, x1 - step + 1e-6, step):
        g, ok, _ = S.flat(x, x + step, d0, d1, 60, kz); g = np.where(ok, g, np.nan); m = np.nanmedian(g, 1); dz = d1 - np.arange(len(m)) / kz
        c = gaussian_filter1d(m, .012 * kz) - gaussian_filter1d(m, .10 * kz); n = np.median(np.abs(c)) + 1e-6
        P = [(round(float(dz[i]), 3), round(float(c[i] / n), 1)) for i in range(2, len(c) - 2) if (c[i] - c[i - 1]) * (c[i + 1] - c[i]) <= 0 and abs(c[i]) > 1.5 * n]; res.append((x + step / 2, P)); print(f'{x + step / 2:7.1f}', ' '.join(f"{'+' if s > 0 else '-'}{d:+.2f}({abs(s):.0f})" for d, s in P))
    return res


if __name__ == '__main__':
    cmd, form, lines, key, *a = sys.argv[1:]; S = Side(form, lines, key)
    if cmd == 'view': view(S, *map(float, a[:6]), a[6], len(a) > 7)
    elif cmd == 'level': level(S, *map(float, a[:5]))
