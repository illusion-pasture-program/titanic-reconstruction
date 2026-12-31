# Stanchions of the open A deck promenade of Titanic, read in the broadside st0386.
#   python fresh/crew/tools/steel-posts.py
# Posts are bright against the dark deck between bulwark and boat deck. The camera of compare.json does not
# hold along the ship (its author says the print is skewed), so stations are carried over by the large side
# lights of C, which side.mjs has from Stuart: matched here one by one, then set midway between two frames.
import json, os, re, numpy as np, cv2
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
M = json.load(open(ROOT + '/fresh/out/steel/model.json')); FX = np.array([f['x'] for f in M['frames']]); FN = [f['name'] for f in M['frames']]
def Z(d, x): ok = [i for i, v in enumerate(M['z'][d]) if v is not None]; return np.interp(x, FX[ok], [M['z'][d][i] for i in ok])
c = next(p for p in json.load(open(ROOT + '/fresh/crew/compare.json', encoding='utf8'))['pairs'] if p['id'] == 'broadside'); cam = c['camera']
im = cv2.imdecode(np.fromfile(c['file'], np.uint8), 0).astype(np.float32)
f = np.array(cam['forward']); f /= np.linalg.norm(f); r = np.cross(f, cam['up']); r /= np.linalg.norm(r); u = np.cross(r, f); eye = np.array(cam['eye'])
def sample(x, y, deck, h):
    P = np.stack([x, np.full_like(x, y), Z(deck, x) + h], -1) - eye; z = P @ f
    return cv2.remap(im, (cam['size'][0] / 2 + cam['focal'] * (P @ r) / z - cam['crop'][0]).astype(np.float32)[None], (cam['size'][1] / 2 - cam['focal'] * (P @ u) / z - cam['crop'][1]).astype(np.float32)[None], cv2.INTER_CUBIC)[0]
def peaks(v, x, sign, gap):
    d = x[1] - x[0]; g = lambda a, s: cv2.GaussianBlur(a[None].astype(np.float32), (0, 0), s / d)[0]; s = g(sign * (v - g(v, 1.3)), .08); n = int(gap / d); t = .35 * np.percentile(s, 98); out = []
    for i in range(n, len(x) - n):
        if s[i] == s[i - n:i + n + 1].max() and s[i] > t: w = np.clip(s[i - n // 3:i + n // 3 + 1], 0, None); out.append(float((x[i - n // 3:i + n // 3 + 1] * w).sum() / w.sum()))
    return np.array(out)
def mid(x): i = np.searchsorted(FX, x); return (FX[i - 1] + FX[i]) / 2
def near(x): i = int(np.argmin(abs(FX - x))); return i, x - FX[i]
x = np.arange(52, 134, .02)
seen = peaks(np.mean([sample(x, -14.05, 'C', h) for h in (1.8, 1.9, 2.0)], 0), x, -1, .6)
src = open(ROOT + '/fresh/ship/side.mjs', encoding='utf8').read(); large = [float(v) for v in re.search(r'large: \[([^\]]+)\]', src).group(1).split(',')]; large = np.array([v for v in large if v < 137])
# C_LIGHTS are given before `placed`; only their order and rough place is used here.
best = max(np.arange(-4, 4.01, .02), key=lambda s: sum(np.exp(-(np.abs(seen - (L - s)).min() / .15) ** 2) for L in large)); print('light pattern: broadside reads', round(-best, 2), 'm from Stuart')
pairs = [(seen[np.abs(seen - (L - best)).argmin()], L) for L in large if np.abs(seen - (L - best)).min() < .3]
true = np.array([mid(L) for _, L in pairs]); got = np.array([p for p, _ in pairs]); fit = np.polyfit(got, true, 2); print(len(pairs), 'lights matched; laid midway between frames they fit a smooth curve to', round(float(np.std(true - np.polyval(fit, got))), 3), 'm')
res = []
for h in ((1.45, 1.6, 1.75), (1.9, 2.05, 2.2)):
    P = np.polyval(fit, peaks(np.mean([sample(x, -14.2, 'A', k) for k in h], 0), x, 1, 1.2)); res.append(P)
P = res[1]; o = [near(p) for p in P]
for p, (i, d) in zip(P, o): print(f'  {p:7.2f}  {FN[i]:>4} {d:+.2f}  low row {res[0][np.abs(res[0] - p).argmin()] - p:+.2f}')
i = np.array([k for k, _ in o]); fore = [k for k, _ in o if FX[k] > 104.5]; aft = [k for k, _ in o if 64 < FX[k] < 103.5]
print('steps forward of the joint', np.diff(fore), 'aft', np.diff(aft), '| off a frame, rms', round(float(np.sqrt(np.mean([d * d for p, (k, d) in zip(P, o) if 64 < p < 131]))), 3), 'by chance .264')
json.dump({'x': [round(float(p), 2) for p in P], 'frame': [FN[k] for k, _ in o], 'off': [round(float(d), 2) for _, d in o], 'curve': fit.tolist()}, open(ROOT + '/fresh/out/steel/posts.json', 'w'))
# picture: the strip with true frames ruled over it
S = 60; X = np.arange(58, 134, 1 / S); xs = np.interp(X, np.polyval(fit, x), x); H = np.arange(2.95, -2.6, -1 / S); g = np.stack([sample(xs, -14.2, 'A', h) for h in H]); g = np.clip(g, 0, 255).astype(np.uint8); o3 = cv2.cvtColor(g, cv2.COLOR_GRAY2BGR)
hit = {int(k) for k, _ in o}
for k, a in enumerate(FX):
    if 58 < a < 134: q = int((a - 58) * S); cv2.line(o3, (q, 0), (q, o3.shape[0]) if k in hit else (q, 12), (0, 90, 255) if k in hit else (0, 220, 255), 1); cv2.putText(o3, FN[k], (q + 2, o3.shape[0] - 6 if k % 2 else o3.shape[0] - 20), 0, .4, (0, 90, 255) if k in hit else (0, 160, 200), 1)
w = o3.shape[1] // 3; cv2.imencode('.jpg', np.vstack([o3[:, j * w:(j + 1) * w] for j in range(3)]))[1].tofile(ROOT + '/fresh/out/steel/titanic-a-posts-on-frames.jpg')
