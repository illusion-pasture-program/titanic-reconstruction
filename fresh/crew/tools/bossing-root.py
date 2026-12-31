"""Upper root of the port bossing in st0113 (set shell-quarter): dots of the lap over it, of
the upper edge of its bright round and of the middle of the round, column by column.

    bossing-root.py <out.json>      then  node fresh/crew/tools/bossing-root.mjs <out.json>
"""
import json
import sys

import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
S = json.load(open('fresh/crew/photos/shell-quarter.json', encoding='utf8'))
A = np.asarray(Image.open(S['file']).convert('L'), float)
# The middle of the round, set by eye in a crop 1.4 times enlarged; only the search starts there.
EYE = [(2182, 2473), (2242, 2466), (2328, 2457), (2448, 2449), (2670, 2437), (2825, 2433)]
out = []
for c in range(2170, 2840, 25):
    v = round(np.interp(c, *zip(*EYE)))
    p = np.median(A[v - 40:v + 25, c - 11:c + 12], axis=1)
    p = np.convolve(np.pad(p, 1, 'edge'), [.25, .5, .25], 'valid')
    top = int(np.argmax(p[28:55])) + 28
    base = np.median(p[:18])
    half = (p[top] + base) / 2
    e = top
    while e > 0 and p[e] > half:
        e -= 1
    edge = e + (half - p[e]) / (p[e + 1] - p[e])
    lap = int(np.argmin(p[max(0, e - 16):e + 1])) + max(0, e - 16)
    out.append({'u': c, 'middle': v - 40 + top, 'edge': round(float(v - 40 + edge), 1), 'lap': v - 40 + lap, 'light': round(float(p[top] - base), 1), 'dark': round(float(base - p[lap]), 1)})
    print(out[-1])
# The lap of M abaft the boss and close over the round: a dark line two dots broad.
for c in range(2470, 3050, 20):
    v = round(np.interp(c, [2470, 2720, 2996, 3050], [2434, 2426, 2418, 2416]))
    p = np.median(A[v - 14:v + 15, c - 14:c + 15], axis=1)
    q = np.convolve(p, [.25, .5, .25], 'same')
    d = [(q[i - 4] + q[min(i + 4, 28)]) / 2 - q[i] for i in range(5, 24)]
    i = int(np.argmax(d))
    if d[i] > 2.5:
        out.append({'u': c, 'lapM': v - 14 + 5 + i, 'dark': round(float(d[i]), 1)})
        print(out[-1])
json.dump({'camera': S['camera'], 'rows': out}, open(sys.argv[1], 'w'))
