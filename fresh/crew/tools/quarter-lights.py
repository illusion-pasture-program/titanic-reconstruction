"""The rows of side lights aft in every picture with a camera: what each asks of breadth, and of length instead.

    quarter-lights.py            all sets with marks named "<deck> light <x>" and x < 45

For each light the miss sideways in the picture is turned into metres athwart (dy, + = ours too wide) or, the
place athwart kept, into metres along the ship (dx, + = ours too far forward). A picture taken along the ship
cannot tell one from the other; the angle of the line of sight to the ship's side says how nearly.
"""
import glob
import json
import os
import re

import numpy as np

HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'photos')


def look(c, p):
    f, u = np.array(c['forward']), np.array(c['up'])
    r = np.cross(f, u)
    r /= np.linalg.norm(r)
    d = np.asarray(p, float) - c['eye']
    z = d @ f
    mx, my = c.get('middle', None) or (c['size'][0] / 2, c['size'][1] / 2)
    return np.array([mx + c['focal'] * (d @ r) / z, my - c['focal'] * (d @ u) / z])


for path in sorted(glob.glob(os.path.join(HERE, '*.json'))):
    try:
        s = json.load(open(path, encoding='utf8'))
    except Exception:
        continue
    c = s.get('camera')
    if not isinstance(c, dict) or 'forward' not in c:
        continue
    rows = {}
    for m in s.get('marks', []):
        k = re.match(r'([C-G]) .*?light[s]? *(-?[\d.]+)', m['what'])
        if not k or not m.get('uv') or None in m['uv'] or any(isinstance(v, str) for v in m['xyz']) or not -8 < m['xyz'][0] < 45:
            continue
        p = np.array(m['xyz'], float)
        q = look(c, p)
        J = np.array([look(c, p + e) - q for e in np.eye(3) * .01]).T / .01
        miss = np.array(m['uv']) - q
        # level first: the row's height is left free, so only what is square to the height counts
        n = np.array([-J[1, 2], J[0, 2]])
        n /= np.linalg.norm(n)
        side = np.sign(p[1]) or 1
        ay, ax = n @ J[:, 1] * side, n @ J[:, 0]
        e = np.array(c['eye']) - p
        rows.setdefault(k[1], []).append((p[0], -(n @ miss) / ay, -(n @ miss) / ax, np.degrees(np.arctan2(abs(e[1]), abs(e[0])))))
    for d, r in sorted(rows.items()):
        r = np.array(sorted(r))
        if len(r) < 3:
            continue
        print(f'{s["set"]:18s} {d}  rms {c.get("rms")}  sight {r[:, 3].min():.0f} to {r[:, 3].max():.0f} deg off the keel')
        print('   x   ' + ' '.join(f'{v:6.1f}' for v in r[:, 0]))
        print('   dy  ' + ' '.join(f'{v:6.2f}' for v in r[:, 1]))
        print('   dx  ' + ' '.join(f'{v:6.2f}' for v in r[:, 2]))
