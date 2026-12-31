# Where dots of a fitted photograph lie on a plane of the ship.
#   python fresh/crew/tools/decks-read.py <pair id> <plane> u,v [u,v ...]
# Plane: y=3.16  x=55.9  z:boat+0.0 (over that deck). Prints x y and height over the deck given by --deck (boat).
# The pair is looked for in runs/decks-pairs.json, then in compare.json.
import json, os, re, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(HERE, '../../..')
M = json.load(open(os.path.join(R, 'fresh/out/steel/model.json'))); FX = np.array([f['x'] for f in M['frames']])
def Z(d, x):
    ok = [i for i, v in enumerate(M['z'][d]) if v is not None]; return float(np.interp(x, FX[ok], [M['z'][d][i] for i in ok]))
a = sys.argv[1:]; deck = 'boat'
if '--deck' in a: i = a.index('--deck'); deck = a[i + 1]; del a[i:i + 2]
P = {}
for f in ('fresh/crew/compare.json', 'fresh/crew/runs/decks-pairs.json'):
    for p in json.load(open(os.path.join(R, f), encoding='utf8'))['pairs']: P[p['id']] = p
c = P[a[0]]['camera']; e, f, u = (np.array(c[k], float) for k in ('eye', 'forward', 'up')); r = np.cross(f, u)
def ray(p): return f + r * (p[0] - c['size'][0] / 2) / c['focal'] - u * (p[1] - c['size'][1] / 2) / c['focal']
m = re.fullmatch(r'([xy])=(-?[\d.]+)', a[1]); n = re.fullmatch(r'z:(\w+)([+-][\d.]+)?', a[1])
for t in a[2:]:
    p = [float(v) for v in t.split(',')]; g = ray(p)
    if m: i = 'xy'.index(m[1]); q = e + g * (float(m[2]) - e[i]) / g[i]
    else:
        q = e + g * 5
        for _ in range(25): q = e + g * (Z(n[1], np.clip(q[0], 5, 250)) + float(n[2] or 0) - e[2]) / g[2]
    print(f'{t:>12}  x {q[0]:.2f}  y {q[1]:.2f}  over {deck} {q[2] - Z(deck, np.clip(q[0], 5, 250)):.3f}  away {np.dot(q - e, f):.1f}  1 dot {1000 * np.dot(q - e, f) / c["focal"]:.1f} mm')
