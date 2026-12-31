# The A deck photographs read through their solved cameras, both ways.
#
#   python fresh/crew/tools/deck-a-read.py <pair> read <plane> u,v [u,v ...]     dots to metres on a plane
#   python fresh/crew/tools/deck-a-read.py <pair> at x,y,h [x,y,h ...]           metres to dots (h over A)
#   python fresh/crew/tools/deck-a-read.py <pair> crop x,y,w,h [--to 1600] [--gamma .6] [--marks file.json] --as name
#
# Planes: x=128.02  y=14.2  h=2.6 (over A, following the sheer)  f=5A (the frame's x).
# Marks: [{"line": [[x,y,h], ...], "colour": "red"}], drawn over the photograph: a guess laid
# over it, never the other way round. Crops go to fresh/out/deck-a/<name>.jpg.
import json, os, re, sys
import numpy as np
from PIL import Image, ImageDraw, ImageOps
Image.MAX_IMAGE_PIXELS = None
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..'); OUT = os.path.join(R, 'fresh/out/deck-a'); os.makedirs(OUT, exist_ok=True)
M = json.load(open(os.path.join(R, 'fresh/out/steel/model.json'))); FX = np.array([f['x'] for f in M['frames']]); NAME = {f['name']: f['x'] for f in M['frames']}
OK = [i for i, v in enumerate(M['z']['A']) if v is not None]; ZA = lambda x: float(np.interp(x, FX[OK], [M['z']['A'][i] for i in OK]))
a = sys.argv[1:]
def opt(n, d=None):
    if n not in a: return d
    i = a.index(n); v = a[i + 1]; del a[i:i + 2]; return v
to, gamma, marks, name = int(opt('--to', 1600)), float(opt('--gamma', 1)), opt('--marks'), opt('--as', 'crop')
P = {}
for f in ('fresh/crew/compare.json', 'fresh/crew/runs/decks-pairs.json'):
    for p in json.load(open(os.path.join(R, f), encoding='utf8'))['pairs']: P.setdefault(p['id'], p)
if a[0].startswith('cam:'):      # a fit of decks-cam.py that is no pair yet: cam:st0399d
    D = os.path.join(R, 'fresh/out/decks-close/shots', a[0][4:]); q = json.load(open(D + '.cam.json'))['q']; pic = json.load(open(D + '.json', encoding='utf8'))['picture']; W, H = Image.open(pic).size
    A, B, T = q[3:6]; f = np.array([np.cos(B) * np.cos(A), np.cos(B) * np.sin(A), np.sin(B)]); x = np.cross(f, [0, 0, 1]); x /= np.linalg.norm(x); y = np.cross(x, f)
    P[a[0]] = {'id': a[0], 'file': pic, 'camera': {'eye': q[:3], 'forward': f.tolist(), 'up': (y * np.cos(T) - x * np.sin(T)).tolist(), 'focal': float(np.exp(q[6]) * W), 'size': [W * (1 + 2 * q[7]), H + 2 * q[8] * W], 'crop': [0, 0, W, H]}}
pair = P[a[0]]; c = pair['camera']
if a[1] == 'pair': print(json.dumps(c)); sys.exit()
e, f, u = (np.array(c[k], float) for k in ('eye', 'forward', 'up')); r = np.cross(f, u); F = c['focal']; C = np.array(c['size'][:2]) / 2
def ray(p): return f + r * (p[0] - C[0]) / F - u * (p[1] - C[1]) / F
def dot(p):
    d = np.array(p, float) - e; w = d @ f; return (C[0] + F * (d @ r) / w, C[1] - F * (d @ u) / w, w)
def world(x, y, h): return (x, y, ZA(x) + h)
def meet(plane, p):
    g = ray(p); m = re.fullmatch(r'([xyhf])=(-?[\dAF.]+)', plane); k, v = m[1], m[2]
    if k == 'f': k, v = 'x', NAME[v]
    v = float(v)
    if k in 'xy': i = 'xy'.index(k); return e + g * (v - e[i]) / g[i]
    q = e + g * 5
    for _ in range(40): q = e + g * (ZA(np.clip(q[0], 5, 250)) + v - e[2]) / g[2]
    return q
what = a[1]
if what == 'read':
    for t in a[3:]:
        q = meet(a[2], [float(v) for v in t.split(',')]); w = (q - e) @ f; n = min(NAME, key=lambda k: abs(NAME[k] - q[0]))
        print(f'{t:>13}  x {q[0]:.3f} ({n}{q[0] - NAME[n]:+.2f})  y {q[1]:.3f}  h {q[2] - ZA(q[0]):.3f}  away {w:.1f}  1 dot {1000 * w / F:.1f} mm')
elif what == 'at':
    for t in a[2:]:
        x, y, h = t.split(','); x = NAME.get(x) or float(x); q = dot(world(x, float(y), float(h))); print(f'{t:>20}  {q[0]:.1f}, {q[1]:.1f}   away {q[2]:.1f}')
else:
    im = Image.open(pair['file'])
    if im.mode.startswith('I'): im = im.point(lambda v: v / 256).convert('L')
    im = ImageOps.exif_transpose(im).convert('L'); s = im.width / c['crop'][2]
    x, y, w, h = map(float, a[2].split(',')); k = to / max(w, h); im = im.crop([round(v * s) for v in (x, y, x + w, y + h)]).resize((round(w * k), round(h * k)), Image.LANCZOS)
    v = np.asarray(im, float); lo, hi = np.percentile(v, [.5, 99.5]); v = (np.clip((v - lo) / (hi - lo), 0, 1) ** gamma * 255).astype('uint8'); im = Image.fromarray(v).convert('RGB'); d = ImageDraw.Draw(im)
    g = next(n for n in (5, 10, 20, 50, 100, 200) if n * k >= 60)
    for t in range(int(x // g + 1) * g, int(x + w), g): d.line([((t - x) * k, 0), ((t - x) * k, 8)], fill='yellow'); d.text(((t - x) * k + 2, 0), str(t), fill='yellow')
    for t in range(int(y // g + 1) * g, int(y + h), g): d.line([(0, (t - y) * k), (8, (t - y) * k)], fill='yellow'); d.text((2, (t - y) * k), str(t), fill='yellow')
    if marks:
        for m in json.load(open(marks)):
            q = [dot(world(NAME.get(p[0]) or p[0], p[1], p[2])) for p in m['line']]; q = [((p[0] - x) * k, (p[1] - y) * k) for p in q if p[2] > .3]
            if len(q) > 1: d.line(q, fill=m.get('colour', 'red'), width=1)
    o = os.path.normpath(os.path.join(OUT, name + '.jpg')); im.save(o, quality=92); print(o)
