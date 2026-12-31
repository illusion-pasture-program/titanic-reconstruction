"""Cameras for photographs of the shell, and the shell laid flat from them.

  node fresh/crew/tools/shell-form.mjs <form.json>      first: the form as numbers
  python fresh/crew/tools/shell-cam.py fit  <photo.json> <form.json>
  python fresh/crew/tools/shell-cam.py flat <photo.json> <form.json> x0 x1 z0 z1 <pixels per metre> <out.png>
  python fresh/crew/tools/shell-cam.py over <photo.json> <form.json> <out.jpg> [shell.json]

photo.json: {file, side: 1 port | -1 starboard, marks: [[row, x, u, v], ...], shift, snap}
A mark is a side light named by its row (C D E F G) and station; its height comes
from the plan. Row 'stem' takes a height in place of x; row 'at' takes [x, z].
No plate edge is ever a mark: seams and butts are read afterwards.
"""
import json, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.optimize import least_squares
Image.MAX_IMAGE_PIXELS = None

class Form:
    def __init__(s, path):
        f = s.f = json.load(open(path)); s.xs = np.array(f['xs']); s.zs = np.array(f['zs']); s.h = np.array(f['half'])
        s.ports = f['ports']; s.fore = np.array([np.nan if v is None else v for v in f['foreEnd']]); s.aft = np.array([np.nan if v is None else v for v in f['aftEnd']])
    def half(s, x, z):
        x, z = np.asarray(x, float), np.asarray(z, float)
        i = np.clip((x - s.xs[0]) / .25, 0, len(s.xs) - 1.001); k = np.clip(z / .1, 0, len(s.zs) - 1.001)
        a, b = i.astype(int), k.astype(int); p, q = i - a, k - b
        return (s.h[b, a] * (1 - p) + s.h[b, a + 1] * p) * (1 - q) + (s.h[b + 1, a] * (1 - p) + s.h[b + 1, a + 1] * p) * q
    def outline(s, name):
        if name == 'stem': return [[x, 0, z] for x, z in zip(s.fore, s.zs) if np.isfinite(x) and 1 <= z <= 26][::-1] + [[x, 0, s.keel(x)] for x in np.arange(252, 200, -1.)]
        if name == 'keel': return [[x, 0, s.keel(x)] for x in np.arange(250, 5, -2.)]
        if name[:3] == 'row':      # rowEp: the line on which the lights of E stand, port
            side = 1 if name[4] == 'p' else -1; r = sorted([p['x'], p['z']] for p in s.ports if p['d'] == name[3] and p['side'] == side and not (name[3] == 'D' and p['z'] < 18.6 and 80 < p['x'] < 163))
            r = np.array([a for a, b in zip(r, [[-99, 0]] + r) if a[0] - b[0] > .2]); x = np.arange(r[0, 0], r[-1, 0] + 3, 1.); z = np.interp(x, r[:, 0], r[:, 1]); return [[a, side * float(s.half(a, b)), b] for a, b in zip(x, z)]
        if name == 'post': return [[0, 0, z] for z in np.arange(1, 14, .5)]
        raise ValueError(name)
    def keel(s, x): return float(np.interp(x, s.xs, [v or 0 for v in s.f['keel']]))
    def light(s, row, x, side):
        near = min((p for p in s.ports if p['d'] == row[0] and p['side'] == side and not (len(row) > 1 and row[1] == 'u' and p['z'] < 18.6)), key=lambda p: abs(p['x'] - x) + (.01 * p['z'] if row != 'Du' else 0))
        return near['x'], near['z']

def axes(q):
    a, b, r = q[3:6]; f = np.array([np.cos(b) * np.cos(a), np.cos(b) * np.sin(a), np.sin(b)])
    x = np.cross(f, [0, 0, 1.]); x /= np.linalg.norm(x); y = np.cross(x, f)
    return f, x * np.cos(r) + y * np.sin(r), y * np.cos(r) - x * np.sin(r)

def project(q, P, W, H):
    f, x, y = axes(q); d = np.asarray(P, float) - q[:3]; z = d @ f; k = np.exp(q[6]) * W
    return np.stack([W / 2 + q[7] * W + k * (d @ x) / z, H / 2 + q[8] * W - k * (d @ y) / z], -1), z

def points(job, form):
    P, U = [], []
    for row, x, u, v in job['marks']:
        if row == 'stem': z = x; x = np.interp(z, form.zs, form.fore); y = 0
        elif row == 'at': (x, z) = x; y = job['side'] * float(form.half(x, z))
        elif row == 'xyz': x, y, z = x
        else: x, z = form.light(row, x, job['side']); y = job['side'] * float(form.half(x, z))
        P.append([x, y, z]); U.append([u, v])
    return np.array(P), np.array(U, float)

def snap(im, U, r):
    """Middle of the dark spot nearest a mark."""
    out = []
    for u, v in U:
        a, b = int(max(0, u - r)), int(max(0, v - r)); w = im[b:b + 2 * r + 1, a:a + 2 * r + 1].astype(float)
        lo, hi = np.percentile(w, 2), np.percentile(w, 60)
        if hi - lo < 12: out.append([u, v]); continue
        yy, xx = np.mgrid[:w.shape[0], :w.shape[1]]; k = np.clip(((lo + hi) / 2 - w) / (hi - lo), 0, None) * np.exp(-((xx - r) ** 2 + (yy - r) ** 2) / (r * r))
        out.append([a + (k * xx).sum() / k.sum(), b + (k * yy).sum() / k.sum()] if k.sum() > 0 else [u, v])
    return np.array(out)

def fit(job, form, keep=None, start=None):
    im = Image.open(job['file']).convert('L'); W, H = im.size
    P, U = points(job, form)
    if job.get('snap'): U = snap(np.asarray(im), U, job['snap'])
    use = np.ones(len(P), bool) if keep is None else keep
    mid = P.mean(0); wide = max(20, np.linalg.norm(P - mid, axis=1).max()); s = job['side']; best = None
    sh = 1 if job.get('shift') else 0
    # The lens is held near an ordinary one, and its middle near that of the picture.
    # Points somewhere along an outline, their height unknown: stem, forefoot, stern post, keel.
    lines = [(np.array(form.outline(n)), np.array(pts, float)) for n, pts in job.get('outlines', {}).items()]
    def along(q):
        o = []
        for L, T in lines:
            p, z = project(q, L, W, H); ok = z > 1; p = p[ok]
            for t in T:
                if len(p) < 2: o.append(1e3); continue
                a, b = p[:-1], p[1:]; d = b - a; k = np.clip(((t - a) * d).sum(1) / np.maximum((d * d).sum(1), 1e-9), 0, 1); r = a + k[:, None] * d - t; i = np.argmin((r * r).sum(1)); n = np.array([-d[i][1], d[i][0]]) / max(1e-9, np.linalg.norm(d[i])); v = r[i]; o.append(np.linalg.norm(v) * (np.sign(v @ n) or 1))
        return np.array(o)
    def cost(q):
        p, z = project(q, P[use], W, H); e = np.where(z[:, None] > 1, p - U[use], 1e4).ravel()
        return np.concatenate([e, along(q), [(q[6] - np.log(1.2)) * job.get('lens', 30), q[7] * (400 if sh else 1e5), q[8] * (150 if sh else 1e5)]])
    scale = [10, 10, 5, .1, .1, .05, .2, .05, .05]
    if start is not None: best = least_squares(cost, start, loss='soft_l1', f_scale=job.get('scale', 6), max_nfev=40, x_scale=scale)
    for az in job.get('from', [20, 45, 70, 110, 135, 160]) if start is None else []:
        for el in (-10, 5):
            for d in (.7, 1.6, 4):
                a, b = s * np.radians(az), np.radians(el); e = mid + d * wide * np.array([np.cos(b) * np.cos(a), np.cos(b) * np.sin(a), np.sin(b)]); f = mid - e; f /= np.linalg.norm(f)
                q = np.array([*e, np.arctan2(f[1], f[0]), np.arcsin(f[2]), 0, np.log(1.2), 0, 0])
                try: r = least_squares(cost, q, loss='soft_l1', f_scale=job.get('scale', 6), max_nfev=60, x_scale=scale)
                except Exception: continue
                if best is None or r.cost < best.cost: best = r
    best = least_squares(cost, best.x, loss='soft_l1', f_scale=job.get('scale', 6), max_nfev=200, x_scale=scale)
    q = best.x; p, _ = project(q, P, W, H); job['outline_px'] = [round(float(v), 1) for v in along(q)]
    return q, P, U, p - U, (W, H)

def ground(q, P, e, size):
    """Error in metres on the ship for an error in pixels, near each mark."""
    J = []
    for p in P:
        a, _ = project(q, np.array([p, p + [.1, 0, 0], p + [0, 0, .1]]), *size); M = np.stack([a[1] - a[0], a[2] - a[0]], 1) / .1; J.append(M)
    return np.array([np.linalg.solve(M, d) for M, d in zip(J, e)]), np.array([[np.linalg.norm(M[:, 0]), np.linalg.norm(M[:, 1])] for M in J])

def flat(job, form, q, x0, x1, z0, z1, k, out=None, rule=True):
    im = np.asarray(Image.open(job['file']).convert('L')).astype(float); H, W = im.shape
    xs = np.arange(x0, x1, 1 / k); zs = np.arange(z1, z0, -1 / k); X, Z = np.meshgrid(xs, zs); Y = job['side'] * form.half(X, Z)
    if job['side'] > 0: X, Y = X[:, ::-1], Y[:, ::-1]      # port is seen with the bow to the left
    p, d = project(q, np.stack([X, Y, Z], -1).reshape(-1, 3), W, H); u, v = p[:, 0].reshape(X.shape), p[:, 1].reshape(X.shape)
    ok = (u > 1) & (u < W - 2) & (v > 1) & (v < H - 2) & (d.reshape(X.shape) > 0) & (np.abs(Y) > .02); u, v = np.where(ok, u, 1), np.where(ok, v, 1)
    a, b = u.astype(int), v.astype(int); s, t = u - a, v - b
    g = (im[b, a] * (1 - s) + im[b, a + 1] * s) * (1 - t) + (im[b + 1, a] * (1 - s) + im[b + 1, a + 1] * s) * t; g[~ok] = np.nan
    if out:
        # Even out light and shade so that a seam shows alike everywhere.
        from scipy.ndimage import uniform_filter
        w = np.where(ok, g, 0); n = max(3, int(1.6 * k)); c = uniform_filter(ok.astype(float), n) + 1e-6; m = uniform_filter(w, n) / c; sd = np.sqrt(np.maximum(uniform_filter(w * w, n) / c - m * m, 9))
        e = np.clip(128 + 48 * (w - m) / sd, 0, 255); e[~ok] = 0
        I = Image.fromarray(e.astype(np.uint8)).convert('RGB'); D = ImageDraw.Draw(I)
        if rule:
            for x in range(int(np.ceil(x0)), int(x1) + 1):
                p = (x1 - x) * k if job['side'] > 0 else (x - x0) * k; D.line([p, 0, p, 12 if x % 5 == 0 else 5], fill=(255, 90, 0))
                if x % 2 == 0: D.text((p + 2, 1), str(x), fill=(255, 220, 0))
            for z in range(int(np.ceil(z0)), int(z1) + 1): p = (z1 - z) * k; D.line([0, p, 12, p], fill=(255, 90, 0)); D.text((14, p - 6), str(z), fill=(255, 220, 0))
        I.save(out)
    return g

if __name__ == '__main__':
    cmd, jf, ff = sys.argv[1:4]; job = json.load(open(jf)); form = Form(ff)
    if cmd == 'fit':
        q, P, U, e, size = fit(job, form); g, m = ground(q, P, e, size); r = np.linalg.norm(e, axis=1)
        for a, b, c, d in zip(job['marks'], e, g, U): print(a[0], a[1], 'at', np.round(d, 1), 'off px', np.round(b, 1), 'm', np.round(c, 2))
        print('px rms %.2f median %.2f' % (np.sqrt((r ** 2).mean()), np.median(r)), '| m rms x %.3f z %.3f' % tuple(np.sqrt((g ** 2).mean(0))), '| px per m', np.round(m.min(0), 1), np.round(m.max(0), 1))
        print('outlines px', job.get('outline_px'))
        print('eye', np.round(q[:3], 2), 'focal/width %.3f shift %.3f %.3f' % (np.exp(q[6]), q[7], q[8]))
        # Each mark in turn left out and foretold by the others.
        if len(P) > 8:
            o = []
            job2 = dict(job)
            for i in range(0, len(P), max(1, len(P) // 8)):
                k = np.ones(len(P), bool); k[i] = False
                q2, P2, _, e2, _ = fit(job2, form, k, q); o.append(ground(q2, P2[i:i + 1], e2[i:i + 1], size)[0][0])
            print('left out, m rms x %.3f z %.3f' % tuple(np.sqrt((np.array(o) ** 2).mean(0))), len(o))
        job.update(camera=[float(v) for v in q], rms_px=float(np.sqrt((r ** 2).mean())), rms_m=[float(v) for v in np.sqrt((g ** 2).mean(0))], size=list(size)); json.dump(job, open(jf, 'w'), indent=1)
    elif cmd == 'flat':
        flat(job, form, np.array(job['camera']), *map(float, sys.argv[4:9]), sys.argv[9])
    elif cmd == 'over':
        im = Image.open(job['file']).convert('RGB'); W, H = im.size; D = ImageDraw.Draw(im); q = np.array(job['camera']); w = max(1, W // 1500); s = job['side']
        f, _, _ = axes(q)
        def put(x, z):
            p, d = project(q, np.stack([x, s * form.half(x, z), z], -1), W, H); return p, d
        if len(sys.argv) > 5:
            R = json.load(open(sys.argv[5])); col = {'photograph': (255, 60, 40), 'measured': (255, 60, 40), 'sister': (60, 200, 255), 'inferred': (255, 220, 60)}
            for t in R['seams']:
                pts = np.array(t['line'], float)
                if not (t.get('side') in (None, 'both') or (t['side'] == 'port') == (s > 0)): continue
                x = np.arange(pts[0, 0], pts[-1, 0], .4); p, d = put(x, np.interp(x, pts[:, 0], pts[:, 1])); p = [tuple(a) for a, b in zip(p, d) if b > 0]; D.line(p, fill=col.get(t['status'], (255, 255, 0)), width=w)
            for b in R['butts']:
                if (b['side'] == 'port') != (s > 0) or b['status'] == 'inferred': continue
                z = np.linspace(b['z'][0], b['z'][1], 5); p, d = put(np.full(5, b['x']), z)
                if (d > 0).all(): D.line([tuple(a) for a in p], fill=col.get(b['status'], (255, 255, 0)), width=w + 1)
        else:
            for p in form.ports:
                if p['side'] != s: continue
                a, d = put(np.array([p['x']]), np.array([p['z']]));
                if d[0] > 0: u, v = a[0]; D.ellipse([u - 6 * w, v - 6 * w, u + 6 * w, v + 6 * w], outline=(255, 60, 40), width=w); D.text((u + 7 * w, v - 5), f"{p['d']}{p['x']:.0f}", fill=(255, 220, 0))
            for z in range(0, 25): x = np.arange(0, 259, 1.); p, d = put(x, np.full(len(x), float(z))); D.line([tuple(a) for a, b in zip(p, d) if b > 1], fill=(70, 200, 90), width=1)
        im.save(sys.argv[4], quality=88)

