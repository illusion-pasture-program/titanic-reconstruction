"""Carved corner over the arches of the purser's front: the sheet, and
_purser-spandrel.json for the .mjs.

    python fresh/ship/props/purser-spandrel.py [picture.png]

Seen in the photograph (found/purser/olympic_first_office_C.jpg): the corner is
filled edge to edge, pale sharp leaves on a dark ground, a rolled form in the
corner itself. It is 60 dots broad there. The single leaf is therefore inferred,
after the acanthus of the staircase; so no picture is mapped, the field is drawn.

x runs from the crown of the arch to the pier, y up from the springing, mm.
"""
import json
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from _relief import Carving, blur, store  # noqa: E402

R, T = 370., 406.             # radius of the band's outer edge; height of the corner over the springing
DEEP = 22.                    # mm, as the carving of the staircase; the band before it stands out 29
PX, MM = .5, .7               # of the field, of the sheet
NEAR, FAR = 1500, 240
CALM = 1.6

y, x = np.indices((round(T / PX), round(R / PX)), np.float64)
x, y = (x + .5) * PX, T - (y + .5) * PX
Z = np.zeros_like(x)


def curve(p, n=70):
    """Points of a bent line through three or four given ones, and its directions."""
    p = np.float64(p)
    t = np.linspace(0, 1, n)[:, None]
    k = len(p) - 1
    c = [1, 2, 1] if k == 2 else [1, 3, 3, 1]
    q = sum(c[i] * (1 - t) ** (k - i) * t ** i * p[i] for i in range(k + 1))
    d = np.gradient(q, axis=0)
    return q, d / np.linalg.norm(d, axis=1)[:, None]


def along(q, d, reach):
    """For the places near the line: how far along it (0 to 1), how far beside it."""
    lo, hi = q.min(0) - reach, q.max(0) + reach
    at = np.nonzero((x > lo[0]) & (x < hi[0]) & (y > lo[1]) & (y < hi[1]))
    X, Y = x[at][:, None] - q[None, :, 0], y[at][:, None] - q[None, :, 1]
    i = np.argmin(X * X + Y * Y, 1)
    r = np.arange(len(i))
    t = (i + np.clip((X[r, i] * d[i, 0] + Y[r, i] * d[i, 1]) / (np.linalg.norm(np.diff(q, axis=0), axis=1).mean()), -1, 1)) / (len(q) - 1)
    return at, t, -X[r, i] * d[i, 1] + Y[r, i] * d[i, 0], np.hypot(X[r, i], Y[r, i])


def lay(at, h, inside, base):
    """One form over what is there. A chisel's groove runs round it, so that its
    edge stands dark against what it lies on."""
    was = Z[at]
    groove = np.clip(1 - np.abs(inside + 1.1) / 1.6, 0, 1) * (inside < 0)
    Z[at] = np.where(inside > 0, np.maximum(base + h, was * .35), was * (1 - .8 * groove))


def leaf(p, wide, high, lobes=4, base=2., turn=.35):
    """An acanthus leaf along `p`: lobes cut in from the edge, a rib to each, a
    hollow midrib between two raised lips, the tip turned up toward the eye."""
    q, d = curve(p)
    at, t, v, off = along(q, d, wide * 1.2)
    t = np.clip(t, 0, 1)
    lean = t - .42 * np.abs(v) / wide * (1 - .5 * t)          # the lobes point forward
    k = np.abs(np.sin(np.pi * lobes * lean))
    w = wide * np.sin(np.pi * np.clip(t, .02, 1) ** .62) ** .75 * (.50 + .50 * k ** .55) + .4
    inside = w - np.maximum(np.abs(v), off * (np.abs(off) > np.abs(v) + .8))
    s = np.clip(np.abs(v) / w, 0, 1)
    dome = np.sqrt(np.clip(1 - s ** 2.6, 0, 1))
    ribs = .15 * np.abs(np.cos(np.pi * lobes * 1.0 * lean)) ** 3 + .06 * np.cos(np.pi * lobes * 5 * lean)
    mid = .34 * np.exp(-(v / (.10 * wide + .5)) ** 2) * (1 - t) ** .5
    tip = turn * np.clip((t - .62) / .38, 0, 1) ** 1.5
    lay(at, high * dome * np.clip(.66 + .16 * s - ribs - mid + tip, .05, 1.2) * np.clip(.35 + 2.2 * t, 0, 1), inside, base)


def stalk(p, w0, w1, high, base=2.):
    q, d = curve(p)
    at, t, v, off = along(q, d, max(w0, w1) * 1.5)
    w = w0 + (w1 - w0) * t
    s = np.clip(off / w, 0, 1)
    lay(at, high * np.sqrt(1 - s ** 2) * (1 - .22 * np.exp(-(v / (.35 * w)) ** 2)), w - off, base)


def whorl(cx, cy, r, q0, turns, w, high):
    """A volute: a rounded, grooved band that rolls up and rises to its eye."""
    n = 260
    t = np.linspace(0, 1, n)
    a, k = q0 + turns * 2 * np.pi * t, r * (1 - t) ** .85 + w * .55
    q = np.column_stack([cx + k * np.cos(a), cy + k * np.sin(a)])
    d = np.gradient(q, axis=0)
    d /= np.linalg.norm(d, axis=1)[:, None]
    at, s, v, off = along(q, d, w * 1.5)
    ww = w * (1 - .45 * s)
    e = np.clip(off / ww, 0, 1)
    lay(at, high * np.sqrt(1 - e ** 2.4) * (.62 + .45 * s) * (1 - .30 * np.exp(-(v / (.30 * ww)) ** 2)), ww - off, 1.5)


def ball(cx, cy, r, high, petals=0):
    at = np.nonzero(np.hypot(x - cx, y - cy) < r * 1.6)
    e, a = np.hypot(x[at] - cx, y[at] - cy), np.arctan2(y[at] - cy, x[at] - cx)
    rr = r * (.80 + .20 * np.abs(np.cos(petals * a / 2)) ** .6) if petals else np.full_like(e, r)
    s = np.clip(e / rr, 0, 1)
    h = np.sqrt(1 - s ** 2)
    if petals:                                                # a cup of petals round a bud
        h = np.where(s < .34, .75 + .25 * np.sqrt(np.clip(1 - (s / .34) ** 2, 0, 1)), (.55 + .45 * np.clip((s - .34) / .4, 0, 1)) * np.sqrt(np.clip(1 - s ** 6, 0, 1)) * (.74 + .26 * np.abs(np.cos(petals * a / 2))))
    lay(at, high * h, rr - e, 2.)


def field():
    """The corner: a rose in a volute, from which two garlands of leaves run out
    into the thin ends, over the arch and down the pier."""
    C = (R - 74, T - 70)
    half = lambda u: (R - np.sqrt(np.maximum(R * R - u * u, 0))) / 2       # half the free breadth beside the arch
    down = lambda h: (R - half(h), h)                                      # middle of the free strip down the pier
    over = lambda u, g=0.: (u, T - half(np.minimum(u, R)) - (T - R) / 2 + g)
    # Leaves off the stalk to both edges first, low, then the middle ones over their roots: each arm
    # is filled across, as in the plate. `way`: the direction toward the thin end.
    def side(p, way, broad, high):
        for s in (-1, 1):
            a = way + s * .95
            b = way + s * .30
            l = broad * 1.06
            leaf([p, (p[0] + l * .55 * np.cos(a), p[1] + l * .55 * np.sin(a)), (p[0] + l * .62 * np.cos(a) + l * .42 * np.cos(b), p[1] + l * .62 * np.sin(a) + l * .42 * np.sin(b))], broad * .40, high, 4, 1.2)
    stalk([down(70), down(150), down(230), (R - 60, T - 110)], 1.6, 5.5, 6)
    for h in (118, 148, 178, 208, 238, 268, 296):
        side(down(h), -np.pi / 2 - .5 * h / R, half(h) - 1, 5 + half(h) * .16)
    for h, l, w in ((92, 50, 8), (128, 58, 14), (170, 66, 19), (216, 74, 25), (262, 82, 30)):
        a, b = down(h), down(h - l)
        s = 1 if h in (92, 170, 262) else -1
        leaf([a, (a[0] + s * w * .30, h - l * .5), (b[0] - s * w * .10, h - l)], w * .72, 10 + w * .34, 4 if w > 12 else 3)
    # Along the head, the same way.
    high = lambda u: half(u) + (T - R) / 2
    stalk([over(20), over(120), over(230), (R - 110, T - 60)], 1.4, 5.5, 6)
    for u in (62, 92, 122, 152, 182, 212, 242, 270):
        side(over(u), np.pi - .5 * u / R, high(u) - 1, 5 + high(u) * .16)
    for u, l, w in ((52, 44, 11), (88, 52, 13), (130, 60, 17), (172, 68, 21), (216, 76, 26), (258, 82, 30)):
        a, b = over(u), over(u - l)
        s = 1 if u in (88, 172, 258) else -1
        leaf([a, (u - l * .5, a[1] + s * w * .28), (u - l, b[1] - s * w * .10)], w * .72, 10 + w * .34, 4 if w > 12 else 3)
    leaf([(R - 62, T - 98), (R - 30, T - 118), (R - 13, T - 166)], 15, 13, 4, 1.5)
    leaf([(R - 44, T - 84), (R - 20, T - 92), (R - 12, T - 112)], 11, 12, 3, 1.5)
    # The corner: leaves round a volute, the longest into the angle and along the arch.
    for q, l, w in ((64, 84, 20), (24, 84, 20), (104, 66, 19), (-14, 68, 19), (142, 60, 17), (-52, 62, 17), (45, 90, 25), (225, 38, 17), (190, 46, 15), (262, 46, 15)):
        a = np.radians(q)
        b = a + .35 * (1 if q > 45 else -1)
        leaf([(C[0] + 16 * np.cos(a), C[1] + 16 * np.sin(a)), (C[0] + l * .6 * np.cos(a), C[1] + l * .6 * np.sin(a)), (C[0] + l * np.cos(b), C[1] + l * np.sin(b))], w, 15, 4, 3.)
    whorl(C[0], C[1], 27, 3.9, 1.35, 7.5, 17)
    ball(C[0], C[1], 14, 18, 6)
    for u, v, r in ((R - 9, T - 118, 5.5), (R - 19, T - 126, 4.5), (R - 128, T - 9, 5), (R - 139, T - 15, 4), (R - 9, T - 131, 4)):
        ball(u, v, r, 11)
    free = np.hypot(x, y) - R
    z = Z * np.clip((free - 1.5) / 4, 0, 1) * np.clip((R - x - 1) / 3, 0, 1) * np.clip((T - y - 1) / 3, 0, 1)
    z = z * DEEP / z.max()
    return np.float32(blur(np.float32(z), .35 / PX)), np.float32(free > -2.)


def carving():
    h, m = field()
    return Carving(h, None, m, wide=R / 1000, tall=T / 1000, deep=DEEP / 1000, px=PX, mm=True, edge=.6, least=20)


def draw():
    c = carving()
    # dark: in the photograph the ground of this very carving is nearly black between pale leaves,
    # more than hollows alone would make it: polish that has gathered there.
    return {'corner': (c.piece(c.mesh(NEAR, calm=CALM), MM, dark=.8), None)}


if __name__ == '__main__':
    c = carving()
    m, f = c.mesh(NEAR, calm=CALM), c.mesh(FAR, calm=CALM, rim=.9)
    print(len(m['f']), len(f['f']), {k: round(v, 2) for k, v in m['error'].items()}, 'highest', round(c.deep, 1))
    with open(os.path.join(HERE, '_purser-spandrel.json'), 'w') as o:
        json.dump(dict(size=[R / 1000, T / 1000, DEEP / 1000], near=store(m), far=store(f, 1)), o, separators=(',', ':'))
    if len(sys.argv) > 1:                                     # a look at the field, lit from above on the left
        import cv2 as cv
        z = c.field
        gy, gx = np.gradient(z / c.px)
        n = np.dstack([-gx, gy, np.ones_like(z)])
        n /= np.linalg.norm(n, axis=2)[..., None]
        s = np.clip(n @ np.array([-.45, .62, .64]), 0, 1) * (.25 + .75 * c.hollows() ** 1.5)
        cv.imwrite(sys.argv[1], np.uint8(np.where(c.mask, 30 + 225 * s, 90)))
