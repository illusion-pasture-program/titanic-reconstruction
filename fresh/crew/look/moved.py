"""How far two walks of tour.mjs differ, picture by picture.

    python fresh/crew/look/moved.py <prefix before> <prefix after>
"""
import json
import os
import sys

import numpy as np
from PIL import Image

from wood import lab

OUT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../out'))
a, b = sys.argv[1:3]
names = [c[0][len(b):] for s in json.load(open(os.path.join(OUT, b + 'sheets.json'))) for c in s['cells']]
print('picture                        moved > 4    mean     L       C before, after')
for n in dict.fromkeys(names):
    p, q = (np.asarray(Image.open(os.path.join(OUT, k + n)).convert('RGB'), np.float64) for k in (a, b))
    d = np.abs(p - q)
    u, v = (lab(x[::4, ::4].reshape(-1, 3) / 255) for x in (p, q))
    c = [np.hypot(x[:, 1], x[:, 2]).mean() for x in (u, v)]
    print(f'{n[:-4]:30} {(d.max(-1) > 4).mean() * 100:6.2f} %  {d.mean():5.2f}  {v[:, 0].mean() - u[:, 0].mean():+5.2f}   {c[0]:5.1f} {c[1]:5.1f}')
