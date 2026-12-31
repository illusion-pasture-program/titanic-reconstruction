# Seams of the deck planks: finds where they vanish and gives numbered pixels for steel-cam.py.
#   python steel-planks.py <picture> u0 u1 v0 v1 uvanish vvanish [reach px]
# Seams run fore and aft, evenly spaced, so in m = (u - U) / (v - V) they are a comb. The U, V
# with the sharpest comb wins; the comb gives each seam its number.
import sys, json, numpy as np, cv2
im = cv2.imdecode(np.fromfile(sys.argv[1], np.uint8), 0).astype(np.float32); u0, u1, v0, v1, U, V = map(float, sys.argv[2:8]); R = float(sys.argv[8]) if len(sys.argv) > 8 else 12
g = cv2.GaussianBlur(im, (0, 0), .8) - cv2.GaussianBlur(im, (0, 0), 6); vs = np.arange(v0, v1, 3.); us = np.arange(u0, u1, 1.)
def comb(U, V, fine=1500):
    lo, hi = (u0 - U) / (v1 - V), (u1 - U) / (v1 - V); m = np.linspace(lo, hi, fine)
    X = U + m[None] * (vs[:, None] - V); Y = np.repeat(vs[:, None], fine, 1); s = cv2.remap(g, X.astype(np.float32), Y.astype(np.float32), 1); s[(X < u0) | (X > u1)] = np.nan
    return m, np.nanmean(s, 0)
best = None
for step, r in ((R / 4, R), (R / 16, R / 3), (R / 60, R / 12)):
    c = (U, V) if best is None else best[1:]; best = None
    for a in np.arange(-r, r + 1e-9, step):
        for b in np.arange(-r, r + 1e-9, step):
            m, p = comb(c[0] + a, c[1] + b); q = float(np.nanvar(p))
            if best is None or q > best[0]: best = (q, c[0] + a, c[1] + b)
q, U, V = best; m, p = comb(U, V, 3000); p = np.nan_to_num(p - np.nanmean(p)); dm = m[1] - m[0]
W = np.linspace(12 * dm, 400 * dm, 4000); F = [abs(np.sum(p * np.exp(-2j * np.pi * m / w))) for w in W]; w = W[int(np.argmax(F))]; ph = np.angle(np.sum(p * np.exp(-2j * np.pi * m / w))); m0 = (np.pi - ph) / 2 / np.pi * w
print('vanish', round(U, 2), round(V, 2), 'step m', round(w, 5), 'phase', round(m0 % w, 5), 'strength', round(max(F) / np.median(F), 1))
n0 = int(np.ceil((m[0] - m0) / w)); out = []
for v in np.linspace(v0 + 6, v1 - 6, 4):
    for n in range(n0, int((m[-1] - m0) / w) + 1):
        u = U + (m0 + n * w) * (v - V)
        if u0 < u < u1: out.append([n - n0, round(float(u), 1), round(float(v), 1)])
print(json.dumps(out))
