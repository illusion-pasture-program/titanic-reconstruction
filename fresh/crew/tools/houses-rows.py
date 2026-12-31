"""The windows of A and B and the lights of C read afresh in st0386 (broadside) and in Stuart.
    python fresh/crew/tools/houses-rows.py [from] [to]
Dark spots against the plate, their middles and widths at half depth. `broadside` is laid on Stuart by the
spots both show (a quadratic), then each is printed beside what side.mjs says and beside its frame.
A picture of both strips goes to fresh/out/notes/rect/rows-<deck>.png. Nothing is changed."""
import json, os, re, subprocess, sys
import cv2
import numpy as np
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..'))
LO, HI = [float(v) for v in (sys.argv[1:3] or (138, 196))]
PAIRS = {p['id']: p for p in json.load(open(ROOT + '/fresh/crew/compare.json', encoding='utf8'))['pairs']}
JS = """import('./fresh/ship/side.mjs').then(async m => { const {deckZ} = await import('./fresh/ship/plan.mjs'), {FRAMES} = await import('./fresh/ship/steel.mjs'), xs = Array.from({length: 90}, (_, i) => 30 + 2 * i), z = {};
for (const d of ['A', 'B', 'C']) z[d] = xs.map(x => { try { return deckZ(d, x) } catch { return null } });
console.log(JSON.stringify({xs, z, F: FRAMES, A: m.aWindows(), B: m.B_WINDOWS, C: [...m.C_LIGHTS.large, ...m.C_LIGHTS.small].sort((a, b) => a - b).map(x => ({x, w: .4}))})) })"""
M = json.loads(subprocess.run(['node', '-e', JS], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
def Z(d, x):
    v = [(a, b) for a, b in zip(M['xs'], M['z'][d]) if b is not None]
    return np.interp(x, *zip(*v))
def strip(pid, y, d, x, H):
    p = PAIRS[pid]; c = p['camera']; im = cv2.imdecode(np.fromfile(p['file'], np.uint8), 0).astype(np.float32); m = im.shape[1] / c['crop'][2]
    f = np.array(c['forward']); u = np.array(c['up']); r = np.cross(f, u); X, V = np.meshgrid(x, H)
    P = np.stack([X, np.full_like(X, y), Z(d, X) + V], -1) - c['eye']; z = P @ f
    return cv2.remap(im, ((c['size'][0] / 2 + c['focal'] * (P @ r) / z) * m).astype(np.float32), ((c['size'][1] / 2 - c['focal'] * (P @ u) / z) * m).astype(np.float32), cv2.INTER_CUBIC)
def spots(v, x):
    d = x[1] - x[0]; wide = cv2.GaussianBlur(cv2.morphologyEx(v[None], cv2.MORPH_CLOSE, np.ones((1, int(1.6 / d)))), (0, 0), .5 / d)[0]; s = cv2.GaussianBlur((wide - v)[None], (0, 0), .06 / d)[0]; out, i, n = [], 0, len(x)
    top = np.percentile(s, 97)
    while i < n:
        if s[i] > .3 * top:
            j = i
            while j < n and s[j] > .3 * top: j += 1
            pk = s[i:j].max(); k = np.flatnonzero(s[i:j] > pk / 2) + i; a, b = x[k[0]], x[k[-1]]
            if b - a > .15: out.append(((a + b) / 2, b - a, pk / top))
            i = j
        else: i += 1
    return out
ROWS = {'A': (-14.326, (1.4, 1.95)), 'B': (-13.87, (1.55, 2.05)), 'C': (-14.05, (1.75, 2.0))}
for d, (y, (h0, h1)) in ROWS.items():
    x = np.arange(LO, HI, .02); H = np.linspace(h1, h0, 14); seen = {p: spots(strip(p, y, d, x, H).mean(0), x) for p in ('stuart', 'broadside')}
    B, S = (np.array([q[0] for q in seen[p]]) for p in ('broadside', 'stuart'))
    best = max(np.arange(-1, 4, .02), key=lambda s: np.exp(-((B[:, None] + s - S[None]) / .12) ** 2).sum()); fit = np.array([best])
    for lim in (.45, .3, .3):
        t = B + np.polyval(fit, B); k = [(b, S[np.abs(S - q).argmin()]) for b, q in zip(B, t) if np.abs(S - q).min() < lim]; fit = np.polyfit([a for a, _ in k], [b - a for a, b in k], 2)
    rest = np.array([b - a - np.polyval(fit, a) for a, b in k]); print(f'\n{d}: {len(S)} spots in Stuart, {len(B)} in broadside, {len(k)} in both; rms {rest.std():.3f}; shift {np.polyval(fit, LO):.2f} to {np.polyval(fit, HI):.2f}')
    G = np.array([f['x'] for f in M['F']]); T = B + np.polyval(fit, B)
    for w in [w for w in M[d] if LO + .5 < w['x'] < HI - .5]:
        i, j = np.abs(S - w['x']).argmin(), np.abs(T - w['x']).argmin(); n = np.abs(G - w['x']).argmin(); g = lambda v, q: f'{v[q] - w["x"]:+.2f}' if abs(v[q] - w['x']) < .7 else '  -  '
        print(f"  ours {w['x']:7.2f} w {w['w']:.2f} | Stuart {g(S, i)} w {seen['stuart'][i][1]:.2f} | broadside {g(T, j)} w {seen['broadside'][j][1]:.2f} | {M['F'][n]['name']} {w['x'] - G[n]:+.2f}")
    for name, v in (('Stuart', S), ('broadside', T)):
        extra = [round(float(q), 2) for q in v if min(abs(q - w['x']) for w in M[d]) > .7]; print('  only in', name, extra)
    K = 40; X = np.arange(LO, HI, 1 / K); V = np.arange(2.8, -.6, -1 / K); shift = np.interp(X, T, B)
    out = [np.clip(strip('stuart', y, d, X, V), 0, 255), np.clip(strip('broadside', y, d, shift, V), 0, 255)]; o = cv2.cvtColor(np.vstack(out).astype(np.uint8), cv2.COLOR_GRAY2BGR)
    for w in M[d]:
        if LO < w['x'] < HI:
            for e in (-1, 1): q = int((w['x'] + e * w['w'] / 2 - LO) * K); cv2.line(o, (q, len(V) - 14), (q, len(V) + 14), (0, 0, 255), 1)
    for f in M['F']:
        if LO < f['x'] < HI: q = int((f['x'] - LO) * K); cv2.line(o, (q, 0), (q, 8), (0, 220, 255), 1); cv2.putText(o, f['name'], (q + 2, 10), 0, .3, (0, 220, 255), 1)
    cv2.imwrite(ROOT + f'/fresh/out/notes/rect/rows-{d}.png', o)
