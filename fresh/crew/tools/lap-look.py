"""Our laps drawn on a photograph, in short dashes so that hers stay visible.

    lap-look.py <ports.json> <set> <side> <u0> <v0> <u1> <v1> <times> <out.png>     red: foot of an outer strake, blue: its top
"""
import json
import sys

import numpy as np
from PIL import Image, ImageDraw

Image.MAX_IMAGE_PIXELS = None
O = json.load(open(sys.argv[1]))
S = json.load(open(f'fresh/crew/photos/{sys.argv[2]}.json', encoding='utf8'))
K = int(sys.argv[3])
u0, v0, u1, v1, n = map(float, sys.argv[4:9])
c = S['camera']
e, f, u = (np.array(c[k], float) for k in ('eye', 'forward', 'up'))
f /= np.linalg.norm(f)
r = np.cross(f, u)
r /= np.linalg.norm(r)
u = np.cross(r, f)
mid = c.get('middle') or [v / 2 for v in c['size']]
i = Image.open(S['file']).convert('RGB').crop((int(u0), int(v0), int(u1), int(v1)))
i = i.resize((int(i.width * n), int(i.height * n)), Image.LANCZOS)
d = ImageDraw.Draw(i)


def dot(p):
    w = np.array(p, float) - e
    t = w @ f
    return ((mid[0] + c['focal'] * (w @ r) / t - u0) * n, (mid[1] - c['focal'] * (w @ u) / t - v0) * n) if t > 1 else None


for name, L in O['laps'].items():
    ink = 'red' if 'foot' in name else 'deepskyblue'
    for a, b in zip(L, L[1:]):
        q = [dot([a[0] + (b[0] - a[0]) * s, K * (a[1] + (b[1] - a[1]) * s), a[2] + (b[2] - a[2]) * s]) for s in (0, .3)]
        if all(q) and 0 < q[0][0] < i.width and 0 < q[0][1] < i.height:
            d.line(q, fill=ink, width=2)
            if a[0] % 8 == 0:
                d.text((q[0][0], q[0][1] - 12), f'{name} {a[0]:.0f}', fill=ink)
i.save(sys.argv[9])
