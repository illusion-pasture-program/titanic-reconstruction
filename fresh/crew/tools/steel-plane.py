# A solved photograph (steel-cam.py) against the numbered frames, two ways.
#   python steel-plane.py flat <shot.json> <out> <deck> <h> <x0> <x1> <y0> <y1> [px per m]   the plane h over a deck laid flat, frames ruled
#   python steel-plane.py over <shot.json> <out> <steel.json>                                 lines in ship metres drawn over the picture
# steel.json: [{"p": [[x,y,z],...], "c": [b,g,r], "w": 2, "t": "label"}]
import importlib.util, json, os, sys, numpy as np, cv2
here = os.path.dirname(os.path.abspath(__file__)); sp = importlib.util.spec_from_file_location('cam', os.path.join(here, 'steel-cam.py')); cam = importlib.util.module_from_spec(sp); sp.loader.exec_module(cam)
how, shot, out = sys.argv[1:4]; s = cam.Shot(shot); c = json.load(open(shot.replace('.json', '.cam.json'))); q = np.array(c['q']); s.names = c['names']
def many(P):
    f, x, y = s.cam(q); d = P - q[:3]; z = d @ f; k = np.exp(q[6]) * s.W; return np.stack([s.W / 2 + q[7] * s.W + k * (d @ x) / z, s.H / 2 + q[8] * s.W - k * (d @ y) / z], -1), z
if how == 'flat':
    deck = sys.argv[4]; h, x0, x1, y0, y1 = map(float, sys.argv[5:10]); S = float(sys.argv[10]) if len(sys.argv) > 10 else 90
    X, Y = np.meshgrid(np.arange(x0, x1, 1 / S), np.arange(y1, y0, -1 / S)); ok = [i for i, v in enumerate(cam.M['z'][deck]) if v is not None]
    P = np.stack([X, Y, np.interp(X, cam.FX[ok], [cam.M['z'][deck][i] for i in ok]) + h], -1); uv, z = many(P); uv[z < .1] = -9
    g = cv2.remap(cv2.cvtColor(s.im, cv2.COLOR_BGR2GRAY), uv[..., 0].astype(np.float32), uv[..., 1].astype(np.float32), cv2.INTER_CUBIC); g = cv2.createCLAHE(3, (4, 8)).apply(g); o = cv2.cvtColor(g, cv2.COLOR_GRAY2BGR)
    for n, a in zip(cam.FN, cam.FX):
        if x0 < a < x1: k = int((a - x0) * S); cv2.line(o, (k, 0), (k, 16), (0, 255, 255), 2); cv2.line(o, (k, o.shape[0] - 16), (k, o.shape[0]), (0, 255, 255), 2); cv2.putText(o, n, (k - 14, 30), 0, .42, (0, 255, 255), 1)
    for y in range(int(np.ceil(y0)), int(y1) + 1): k = int((y1 - y) * S); cv2.line(o, (0, k), (12, k), (255, 200, 0), 2); cv2.putText(o, f'y{y}', (14, k + 4), 0, .42, (255, 200, 0), 1)
else:
    o = s.im.copy()
    for l in json.load(open(sys.argv[4])):
        p = np.array(l['p'], float); m = np.concatenate([np.linspace(a, b, 40) for a, b in zip(p[:-1], p[1:])]); uv, z = many(m)
        for a, b, za, zb in zip(uv[:-1], uv[1:], z[:-1], z[1:]):
            if min(za, zb) > .3 and max(abs(a).max(), abs(b).max()) < 2e4: cv2.line(o, tuple(int(v) for v in a), tuple(int(v) for v in b), l.get('c', [0, 0, 255]), l.get('w', 2), cv2.LINE_AA)
        if l.get('t'):
            i = [j for j in range(len(m)) if z[j] > .3 and 30 < uv[j][0] < s.W - 60 and 20 < uv[j][1] < s.H - 10]
            if i: j = i[int(len(i) * l.get('at', .5))]; cv2.putText(o, l['t'], (int(uv[j][0]), int(uv[j][1]) - 4), 0, s.W / 2600, l.get('c', [0, 0, 255]), max(1, s.W // 1200), cv2.LINE_AA)
    if s.W > 1800: o = cv2.resize(o, None, fx=1800 / s.W, fy=1800 / s.W, interpolation=cv2.INTER_AREA)
cv2.imencode('.jpg', o, [cv2.IMWRITE_JPEG_QUALITY, 90])[1].tofile(out); print(o.shape)
