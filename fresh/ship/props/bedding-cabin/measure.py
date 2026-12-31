"""Cameras of the three prints in the axes of the bed (bed-scroll.mjs: +x to the foot, the open side
at -y, z up), and pieces of them laid flat.

    python measure.py <out folder>

H1485 by points of the bed there (2 ft 10, short guard); st0376 by the bed of A-37 (2 ft 6, long
guard) and by marks of the room behind it; st0375 has its camera in crew/photos/a37.json.
"""
import json
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy.optimize import least_squares

R = '../'
FILE = {'H1485': R + 'titanic-references/harland-wolff/H1485.jpg', 'st0376': R + 'cleanTitanic2/evidence/video-every-picture/sources/st0376__commons.png',
        'st0375': R + 'cleanTitanic2/evidence/video-every-picture/stills/st0375.png'}
SIZE = {'H1485': (1200, 873), 'st0376': (1808, 1800), 'st0375': (1132, 1080)}
X = .9555                                   # middle of the posts from the middle of the bed
seen = lambda a, c, z, u, v: (a - X, -.397 + c, z, u, v)
B = .794
POINTS = {'H1485': [seen(0, 0, 1.190, 570, 365.7), seen(0, B, 1.190, 752.1, 366.4), seen(0, B / 2 + .302, 1.092, 733.6, 392), seen(0, B / 2 - .302, 1.092, 592.6, 392), seen(1.911, 0, 1.133, 882.5, 443.5), seen(1.911, B, 1.133, 1175.7, 437.5),
                    seen(1.946, -.035, .939, 876, 546), seen(1.946, B + .035, .939, 1196, 527), seen(1.93, .035, .873, 902, 573.7), seen(1.93, .035, .598, 899, 713), seen(.197, 0, .805, 584, 477), seen(1.876, -.02, .460, 849, 765)]}
G = -.346                                   # the open side of the 2 ft 6 bed
WALL, SIDE = -1.057, .387                   # after wall and inboard wall of A-37 from the middle of the bed
POINTS['st0376'] = [(-X, G, 1.190, 755, 667), (.525 - X, G, .597, 969, 1174), (.619 - X, G, .597, 1005, 1177), (.713 - X, G, .597, 1049, 1181), (.967 - X, G - .02, .738, 1166, 1043), (1.004 - X, G - .02, .600, 1199, 1224),
                    (WALL, -.095, 1.41, 870, 506), (WALL, SIDE, 1.30, 1199, 560), (-.970, .257, 1.633, 1115.6, 357), (WALL + .42, SIDE, .870, 1481, 834)]
# Marks of the after wall in both prints; their place comes from the camera of st0375.
BOTH = [((752, 482), (642, 687)), ((797, 527), (698, 742)), ((808, 568), (720, 817)), ((842.5, 250), (778, 380))]
A37 = json.load(open(R + 'titanic-engine-fresh/fresh/crew/photos/a37.json', encoding='utf8'))['camera']
EYE = np.array(A37['eye']) - (90.79, -6.63, 25.091)


def frame(a, b, r):
    f = np.array([np.cos(b) * np.cos(a), np.cos(b) * np.sin(a), np.sin(b)])
    x = np.cross(f, [0, 0, 1])
    x /= np.linalg.norm(x)
    y = np.cross(x, f)
    return f, x * np.cos(r) + y * np.sin(r), y * np.cos(r) - x * np.sin(r)


class Camera:
    def __init__(s, eye, f, r, u, k, mid):
        s.eye, s.f, s.r, s.u, s.k, s.mid = np.asarray(eye, float), f, r, u, k, mid

    def put(s, P):
        d = np.asarray(P, float) - s.eye
        t = d @ s.f
        return np.stack([s.mid[0] + s.k * (d @ s.r) / t, s.mid[1] - s.k * (d @ s.u) / t], -1)

    def on(s, u, v, axis, at):
        """Where the ray of a dot meets the plane axis = at."""
        w = s.f * s.k + s.r * (u - s.mid[0]) - s.u * (v - s.mid[1])
        return s.eye + w * (at - s.eye[axis]) / w[axis]


def of(q, n):
    W, H = SIZE[n]
    return Camera(q[:3], *frame(*q[3:6]), np.exp(q[6]) * W, (W / 2 + q[7] * W, H / 2 + q[8] * W))


def solve(n, start):
    P = np.array(POINTS[n])

    # The two prints of A-37 were taken from nearly the same place, .25 m apart by out/cabin-a37/both.py.
    near = lambda q: (q[:3] - EYE) / .10 if n == 'st0376' else []

    def off(q):
        return np.r_[(of(q, n).put(P[:, :3]) - P[:, 3:]).ravel(), 25 * q[7], 25 * q[8], 1.5 * (q[6] - .3), near(q)]
    best = min((least_squares(off, np.r_[e, .3, 0, 0], loss='soft_l1', f_scale=6) for e in start), key=lambda s: s.cost)
    c = of(best.x, n)
    d = np.linalg.norm(c.put(P[:, :3]) - P[:, 3:], axis=1)
    print(n, 'eye', c.eye.round(3), 'lens', round(c.k), 'off by', d.round(1))
    return c


def cameras():
    A = A37
    f, u = np.array(A['forward']), np.array(A['up'])
    c75 = Camera(EYE, f, np.cross(f, u), u, A['focal'], (566, 540))
    POINTS['st0376'] += [(*c75.on(*a, 0, WALL), *b) for a, b in BOTH if len(POINTS['st0376']) < 14]
    look = lambda e, t: [*e, np.arctan2(t[1] - e[1], t[0] - e[0]), 0, 0]
    return {'H1485': solve('H1485', [look((x, y, 1.6), (0, 0, .7)) for x in (1.5, 2.5) for y in (-1.5, -2.5)]),
            'st0376': solve('st0376', [look((x, y, .9), (-1, -.5, .8)) for x in (1.5, 2.2) for y in (-1.2, -1.7)]),
            'st0375': c75}


def flat(c, n, axis, at, a, b, k=1., gamma=1.):
    """A piece of the plane axis = at from a (left, top) to b (right, foot) as (u, z), k dots to the mm."""
    im = np.asarray(Image.open(FILE[n]).convert('L'), float)
    w, h = int(abs(b[0] - a[0]) * 1000 * k), int(abs(b[1] - a[1]) * 1000 * k)
    U, Z = np.meshgrid(np.linspace(a[0], b[0], w), np.linspace(a[1], b[1], h))
    P = np.zeros((h, w, 3))
    P[..., axis] = at
    o = [i for i in range(3) if i != axis]
    P[..., o[0]], P[..., o[1]] = U, Z
    q = c.put(P)
    from scipy.ndimage import map_coordinates
    v = map_coordinates(im, [q[..., 1] - .5, q[..., 0] - .5], order=3, cval=0)
    lo, hi = np.percentile(v, [1, 99])
    return np.clip((v - lo) / (hi - lo), 0, 1) ** gamma


def ruled(v, a, b, file, step=.1):
    im = Image.fromarray((v * 255).astype('uint8')).convert('RGB')
    d, (h, w) = ImageDraw.Draw(im), v.shape
    for lo, hi, n, up in ((a[0], b[0], w, True), (a[1], b[1], h, False)):
        for t in np.arange(np.ceil(min(lo, hi) / step), max(lo, hi) / step) * step:
            p = (t - lo) / (hi - lo) * n
            d.line([(p, 0), (p, h)] if up else [(0, p), (w, p)], fill=(255, 90, 90))
            d.text((p + 2, 2) if up else (2, p + 1), f'{t * 1000:.0f}', fill=(255, 30, 30))
    im.save(file)


if __name__ == '__main__':
    out, C = sys.argv[1], cameras()
    a, b = (-.93, .47), (.93, 0.)
    ruled(flat(C['H1485'], 'H1485', 1, -.400, a, b, 1.1), a, b, out + '/frill-H1485.png')
    a, b = (-.93, .47), (.60, 0.)
    ruled(flat(C['st0376'], 'st0376', 1, -.350, a, b, 1.1, .6), a, b, out + '/frill-A37.png')
    a, b = (-.60, 1.2), (.50, .45)
    ruled(flat(C['st0376'], 'st0376', 0, -.62, a, b, 1.6), a, b, out + '/pile-st0376.png')
    ruled(flat(C['st0375'], 'st0375', 0, -.62, a, b, 1.6), a, b, out + '/pile-st0375.png')
    a, b = (-.93, 1.05), (.93, .45)
    ruled(flat(C['H1485'], 'H1485', 1, -.36, a, b, 1.1), a, b, out + '/side-H1485.png')
    ruled(flat(C['st0376'], 'st0376', 1, -.32, a, (.6, .45), 1.1), a, (.6, .45), out + '/side-A37.png')
