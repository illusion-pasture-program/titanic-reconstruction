# The ship's side laid flat: a strip of a photograph with a solved camera, resampled in ship metres, frames ruled on it.
#   python fresh/crew/tools/steel-strip.py <pair id> <out.jpg> <deck> <x0> <x1> <h0> <h1> [y] [px per metre]
# h: metres over that deck. y: breadth of the plane, minus is starboard (default -14.326).
import json, os, sys, numpy as np, cv2
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
M = json.load(open(ROOT + '/fresh/out/steel/model.json')); FX = np.array([f['x'] for f in M['frames']]); FN = [f['name'] for f in M['frames']]
def Z(d, x): ok = [i for i, v in enumerate(M['z'][d]) if v is not None]; return np.interp(x, FX[ok], [M['z'][d][i] for i in ok])
pid, out, deck = sys.argv[1:4]; x0, x1, h0, h1 = map(float, sys.argv[4:8]); y = float(sys.argv[8]) if len(sys.argv) > 8 else -14.326; S = float(sys.argv[9]) if len(sys.argv) > 9 else 80
c = next(p for p in json.load(open(ROOT + '/fresh/crew/compare.json', encoding='utf8'))['pairs'] if p['id'] == pid); cam = c['camera']; im = cv2.imdecode(np.fromfile(c['file'], np.uint8), 0)
f = np.array(cam['forward']); f /= np.linalg.norm(f); r = np.cross(f, cam['up']); r /= np.linalg.norm(r); u = np.cross(r, f); eye = np.array(cam['eye'])
X, H = np.meshgrid(np.arange(x0, x1, 1 / S), np.arange(h1, h0, -1 / S)); P = np.stack([X, np.full_like(X, y), Z(deck, X) + H], -1) - eye; z = P @ f
g = cv2.remap(im, (cam['size'][0] / 2 + cam['focal'] * (P @ r) / z - cam['crop'][0]).astype(np.float32), (cam['size'][1] / 2 - cam['focal'] * (P @ u) / z - cam['crop'][1]).astype(np.float32), cv2.INTER_CUBIC)
g = cv2.createCLAHE(2, (4, 4)).apply(g); o = cv2.cvtColor(np.vstack([np.full((26, g.shape[1]), 0, np.uint8), g]), cv2.COLOR_GRAY2BGR)
for n, a in zip(FN, FX):
    if x0 < a < x1:
        k = int((a - x0) * S); cv2.line(o, (k, 14), (k, 26), (0, 255, 255), 1); cv2.line(o, (k, o.shape[0] - 14), (k, o.shape[0]), (0, 255, 255), 1); cv2.putText(o, n, (k - 14, 11), 0, .4, (0, 255, 255), 1)
        for t in range(26, o.shape[0], 24): cv2.line(o, (k, t), (k, t + 2), (0, 255, 255), 1)
cv2.imencode('.jpg', o)[1].tofile(out); print(o.shape, 'picture', round(float(cam['focal'] / np.median(z)), 1), 'px per metre')
