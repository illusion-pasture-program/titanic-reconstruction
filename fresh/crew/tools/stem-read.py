"""The fore edge of stem and forefoot, read in photographs that have a camera.

    stem-read.py crop <set> <u0> <v0> <u1> <v1> <times> <out.png> [profile.json ...]
        a piece of the print, enlarged, with profiles [[z, x], ...] drawn on it (first red, second green, third blue)
    stem-read.py on <set> <u,v> ...
        where rays through these dots meet the middle plane y = 0: z, x, and metres a dot there

The dots are placed by eye on the edge of the bar; both ways use the camera of crew/photos/<set>.json.
"""
import json
import sys

import numpy as np
from PIL import Image, ImageDraw

Image.MAX_IMAGE_PIXELS = None
R = 'fresh/crew/'


def camera(name):
    p = json.load(open(f'{R}photos/{name}.json', encoding='utf8'))
    c = p['camera']
    f, u = np.array(c['forward']), np.array(c['up'])
    f /= np.linalg.norm(f)
    r = np.cross(f, u)
    r /= np.linalg.norm(r)
    return p, np.array(c['eye']), f, r, np.cross(r, f), c['focal'], np.array(c['size']) / 2


def put(cam, X):
    _, e, f, r, u, k, m = cam
    d = np.asarray(X, float) - e
    t = d @ f
    return np.stack([m[0] + k * (d @ r) / t, m[1] - k * (d @ u) / t], 1)


def meet(cam, uv, y=0.):
    _, e, f, r, u, k, m = cam
    w = f * k + r * (uv[0] - m[0]) - u * (uv[1] - m[1])
    t = (y - e[1]) / w[1]
    p = e + w * t
    return p[2], p[0], np.linalg.norm(p - e) / k


if __name__ == '__main__':
    what, name, *a = sys.argv[1:]
    cam = camera(name)
    if what == 'on':
        for q in a:
            z, x, dot = meet(cam, [float(v) for v in q.split(',')])
            print(f'{q}: z {z:.3f} x {x:.3f}, a dot {dot:.3f}')
    else:
        u0, v0, u1, v1, n = map(float, a[:5])
        i = Image.open(cam[0]['file']).convert('RGB').crop((int(u0), int(v0), int(u1), int(v1)))
        i = i.resize((int(i.width * n), int(i.height * n)), Image.LANCZOS)
        d = ImageDraw.Draw(i)
        for file, ink in zip(a[6:], ['red', 'lime', 'cyan', 'yellow']):
            L = np.array(json.load(open(file)), float)
            z = np.linspace(L[0, 0], L[-1, 0], 1500)
            s = (put(cam, np.stack([np.interp(z, L[:, 0], L[:, 1]), 0 * z, z], 1)) - [int(u0), int(v0)]) * n
            for k in range(0, len(s) - 1, 1):
                if (k // 25) % 2 == 0:
                    d.line([*s[k], *s[k + 1]], fill=ink)
        step = 20 if n >= 4 else 50 if n >= 2 else 100
        for v in range(int(v0) // step * step + step, int(v1), step):
            d.line([0, (v - int(v0)) * n, 10, (v - int(v0)) * n], fill='yellow')
            d.text((12, (v - int(v0)) * n - 5), str(v), fill='yellow')
        for u in range(int(u0) // step * step + step, int(u1), step):
            d.line([(u - int(u0)) * n, 0, (u - int(u0)) * n, 10], fill='yellow')
            d.text(((u - int(u0)) * n - 8, 12), str(u), fill='yellow')
        i.save(a[5])
