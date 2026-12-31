"""Edge of the forefoot dot by dot: from a rough line set by eye to where light turns to dark.

    stem-edge.py <out.json>

For every print in ROUGH the line is followed in steps of its own; square to it the grey is taken as the mean
of a short stretch along the line, and the edge is where it falls (or rises) most steeply, to a part of a dot. A place
where a post or a shore stands before or behind the edge has a weak fall and is left out (`least`).
Each edge then goes through the camera of its set to the middle plane: [set, u, v, z, x, dot].
"""
import importlib.util
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates

spec = importlib.util.spec_from_file_location('stem_read', Path(__file__).with_name('stem-read.py'))
S = importlib.util.module_from_spec(spec)
spec.loader.exec_module(S)

# set: rough line, step, half reach across, half stretch along, least fall (grey a dot), sign: +1 when it is lighter before the ship
ROUGH = {
    'shell-bow': ([[339, 640], [341, 700], [344, 760], [348, 800], [354, 834], [364, 866], [377, 890], [392, 909], [416, 930], [450, 948], [490, 971], [530, 991], [570, 1010], [610, 1029], [650, 1050], [690, 1062]], 6, 6, 3, 9, 1),
    'shell-port': ([[251, 2200], [255, 2290], [262, 2380], [269, 2460], [279, 2540], [291, 2590], [303, 2618], [322, 2645]], 12, 9, 6, 5, 1),
    'white-bow': ([[2304, 1876], [2346, 1922], [2408, 1963], [2446, 1984], [2500, 2016], [2560, 2044], [2620, 2072], [2680, 2099], [2740, 2122]], 14, 10, 6, 5, -1),
}


# st0061: over v 860 the rounded nose of the bar stands in the sun, 220 of grey against a sky of 252, and the steepest
# fall is that from the lit nose to the shaded side, 2.5 dots or .08 m abaft the fore edge. The fore edge itself, where
# the sky ends (middle between sky and nose, mean of three rows), is read by hand; the steep fall is not used there.
BY_HAND = {'shell-bow': (860, [[336.9, 650], [338.3, 700], [344.4, 790], [345.2, 800], [347.4, 815], [348.8, 825], [351.7, 835], [354.0, 843], [355.6, 850], [357.4, 856]])}


def follow(name, line, step, reach, half, least, sign):
    cam = S.camera(name)
    g = np.asarray(Image.open(cam[0]['file']).convert('L'), float)
    L = np.array(line, float)
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(L, axis=0).T))]
    t = np.arange(step / 2, s[-1], step)
    P = np.stack([np.interp(t, s, L[:, k]) for k in (0, 1)], 1)
    T = np.gradient(P, axis=0)
    T /= np.hypot(*T.T)[:, None]
    N = np.stack([-T[:, 1], T[:, 0]], 1)  # v grows down: this points out of the ship, to the left and below
    out = []
    a = np.arange(-reach, reach + .01, .25)
    b = np.arange(-half, half + .01, .5)
    until, hand = BY_HAND.get(name, (0, []))
    for c in hand:
        z, x, dot = S.meet(cam, c)
        out.append([name, *c, round(float(z), 3), round(float(x), 3), round(float(dot), 4), 0])
    for p, d, n in zip(P, T, N):
        if p[1] < until:
            continue
        q = p[None, None] + a[:, None, None] * n + b[None, :, None] * d
        m = map_coordinates(g, [q[..., 1].ravel(), q[..., 0].ravel()], order=1).reshape(len(a), len(b)).mean(1)
        f = sign * np.gradient(np.convolve(np.pad(m, 4, 'edge'), np.ones(5) / 5, 'same')[4:-4], .25)
        k = int(np.argmax(f[4:-4])) + 4
        # to a part of a step: a parabola through the three steepest
        e = 0 if k in (0, len(f) - 1) else .5 * (f[k - 1] - f[k + 1]) / min(f[k - 1] - 2 * f[k] + f[k + 1], -1e-9)
        if f[k] < least or k < 6 or k > len(f) - 7:
            continue
        c = p + (a[k] + np.clip(e, -1, 1) * .25) * n
        z, x, dot = S.meet(cam, c)
        out.append([name, round(float(c[0]), 2), round(float(c[1]), 2), round(float(z), 3), round(float(x), 3), round(float(dot), 4), round(float(f[k]), 1)])
    return out


if __name__ == '__main__':
    R = [r for k, v in ROUGH.items() for r in follow(k, *v)]
    for r in R:
        print(*r)
    json.dump(R, open(sys.argv[1], 'w'))
