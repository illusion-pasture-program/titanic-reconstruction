"""Bronze of the balustrade: medallion, bow and foot cut from height and normal
maps, rose, garland link and tail modelled strand by strand.

The maps were made of Rau's plates (balustrade-bay/frames.py, maps.json) by the
owner's way: _relief.py. Place and outline of every form are the plate's, how far
each stands out is inferred. No picture is copied: colour and gloss are the store's.

Each piece is one field of heights, in mm out of the middle of the iron. From it
come two things that therefore agree:

  the form      a mesh with few points, set where they mend most. Written to
                _balustrade-bay.json by `python fresh/ship/props/balustrade-bay.py`
  the relief    what the mesh leaves out, as a drawn sheet: draw(), for the bench

Run the first again after every change here.
"""
import json
import math
import os
import sys

import cv2 as cv
import numpy as np
from numba import njit

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', '..')]
from strokes import Sheet  # noqa: E402
from _relief import Carving, grey, read, unit  # noqa: E402

# Dark bronze, not gilt: on the plate of 8,468 dots the castings have the very grey of
# the bars, 61 of 255, and are brighter on their edges alone (stairs-rau-2 28, stairs-rau-3 34).
# store/bronze-dark, on the ridges rubbed as far as the boy's (cherub-torch.py). The hue is inferred.
GILT = [dict(colour=(.25, .165, .094), rough=.38, metal=1)]
RUBBED = (.62, .44, .24)      # ridges polished by hands: the white lights on the cast work in H1597 and H1576
OVER = 2


# --- cut from maps --------------------------------------------------------------
class Half(Carving):
    """Its left edge is the mirror line: there the mesh has points of its own."""
    step = 13

    def rings(self, tol):
        out = []
        for r in super().rings(tol):
            q = []
            for a, b in zip(r, np.roll(r, -1, 0)):
                n = max(1, round(abs(b[1] - a[1]) / self.step)) if max(a[0], b[0]) < .5 else 1
                q += [a + (b - a) * i / n for i in range(n)]
            out.append(np.array(q))
        return out


def maps(name):
    h, n = grey(read(f'{HERE}/balustrade-bay/height-{name}.png')), read(f'{HERE}/balustrade-bay/normal-{name}.jpg')
    n = np.where((cv.GaussianBlur(h, (0, 0), 2) < .05)[..., None], np.float32([.5, .5, 1]), n)
    return h, np.float32(n)


def tidy(m, mm, open_=1.6, soft=1.2):
    """An outline without thorns: no hole, no thin spur, corners rounded."""
    disc = lambda r: cv.getStructuringElement(cv.MORPH_ELLIPSE, (2 * round(r / mm) + 1,) * 2)
    m = cv.copyMakeBorder(np.uint8(m), 40, 40, 40, 40, cv.BORDER_REPLICATE)
    m = cv.morphologyEx(cv.morphologyEx(m, cv.MORPH_CLOSE, disc(2.0)), cv.MORPH_OPEN, disc(open_))
    c, _ = cv.findContours(m, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_NONE)
    m = cv.drawContours(np.zeros_like(m), [max(c, key=cv.contourArea)], -1, 1, -1)
    return cv.GaussianBlur(np.float32(m), (0, 0), soft / mm)[40:-40, 40:-40]


def medal():
    """Four acanthus leaves that turn about a seeded boss, inside the inner ring:
    the hole is 122 by 226 mm. Frame of the maps 142 by 240 mm."""
    h, n = maps('medal')
    mask = tidy(h > .10, 142 / h.shape[1], 3.5, 2.6)
    c = Carving(h, n, mask, wide=.1300, tall=.2355, deep=.0175, curve=1.15, edge=2.6, fine=.25, broad=.7, cuts=1)
    return c, (65.0, 117.75)


def side(top, bottom, y0, y1, wide, left):
    """Half of a casting from the sheet of bow and foot, 320 by 248 mm. Its mirror
    line runs from `top` to `bottom` (mm across), as it leans on the plate."""
    h, n = maps('leaves')
    k = h.shape[1] / 320
    y, x = np.indices((round((y1 - y0) * k), round(wide * k)), np.float32)
    ax = top + (bottom - top) * y / y.shape[0]
    X, Y = (ax * k - x if left else ax * k + x), y + y0 * k
    h, n = (cv.remap(a, X, Y, cv.INTER_CUBIC, borderMode=cv.BORDER_REPLICATE) for a in (h, n))
    if left:
        n[..., 0] = 1 - n[..., 0]
    return np.clip(h, 0, 1), np.clip(n, 0, 1), 1 / k


def bow():
    """The left half, x outward from the middle, y up from the foot of the collar."""
    h, n, mm = side(167, 160.5, 8, 123.4, 160, True)
    m = h > .10
    m[:, round(152.5 / mm):] = False                                      # a thorn of the ground behind it
    c = Half(h, n, tidy(m, mm, 3.0, 1.6), wide=.1552, tall=.1150, deep=.030, curve=1.1, edge=3, fine=.25, broad=.7, cuts=1, runs=True)
    return c, (0.0, 1.0)


def foot():
    """The right half: the scroll at the end shows its winding there. Drawn in to
    .86 of its height, as it stands between the lower bars."""
    h, n, mm = side(169, 169, 132.5, 239.5, 91, False)
    c = Half(h, n, tidy(h > .10, mm, 2.2, 1.6), wide=.0900, tall=.0920, deep=.024, curve=1.1, edge=3, fine=.25, broad=.7, cuts=1, runs=True)
    return c, (0.0, 0.5)


# --- modelled by hand -------------------------------------------------------------
@njit            # one thread, for thousands of small calls; no cache, for this file has two names: by hand and in props.py
def _sweep(H, px, w, h, Q, sharp, side):
    """One strand of a leaf: crowned across, along a line of [x, y, half width,
    height of its crown, height of its edge]. The higher of two strands wins."""
    n = len(Q)
    x0, x1 = (Q[:, 0] - Q[:, 2]).min(), (Q[:, 0] + Q[:, 2]).max()
    y0, y1 = (Q[:, 1] - Q[:, 2]).min(), (Q[:, 1] + Q[:, 2]).max()
    for i in range(max(0, int((h - y1) / px) - 1), min(H.shape[0], int((h - y0) / px) + 2)):
        y = h - (i + .5) * px
        for j in range(max(0, int(x0 / px) - 1), min(H.shape[1], int(x1 / px) + 2)):
            x, best, bh = (j + .5) * px, 1e9, -1.0
            for k in range(n - 1):
                ax, ay, bx, by = Q[k, 0], Q[k, 1], Q[k + 1, 0], Q[k + 1, 1]
                dx, dy = bx - ax, by - ay
                l = dx * dx + dy * dy
                t = 0.0 if l < 1e-9 else ((x - ax) * dx + (y - ay) * dy) / l
                t = min(1.0, max(0.0, t))
                ex, ey = x - ax - t * dx, y - ay - t * dy
                r = Q[k, 2] + (Q[k + 1, 2] - Q[k, 2]) * t
                d = math.sqrt(ex * ex + ey * ey) / max(r, 1e-3)
                if d < 1 and d < best:
                    best = d
                    s = d if dx * ey - dy * ex > 0 else -d
                    c = max(0.0, 1 - abs(s - side) ** 2 / (1 + abs(side)) ** 2) ** sharp
                    e = Q[k, 4] + (Q[k + 1, 4] - Q[k, 4]) * t
                    bh = e + (Q[k, 3] + (Q[k + 1, 3] - Q[k, 3]) * t - e) * c
            if bh > H[i, j]:
                H[i, j] = bh


def smooth(p, n=6):
    """More points on a line, turning evenly (all columns)."""
    p = np.asarray(p, float)
    if len(p) < 3:
        return p
    a, d = np.vstack([2 * p[0] - p[1], p[:-1]]), np.vstack([p[1:], 2 * p[-1] - p[-2]])
    out = []
    for i in range(len(p) - 1):
        p0, p1, p2, p3 = a[i], p[i], p[i + 1], d[i + 1]
        for t in np.arange(n) / n:
            out.append(.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
    return np.array(out + [p[-1]])


class Cast:
    """A field of heights in mm, middle at (cx, cy)."""

    def __init__(self, w, h, px, cx=0.0, cy=0.0):
        self.w, self.h, self.px, self.cx, self.cy = w, h, px, cx, cy
        self.H = np.zeros((round(h / px), round(w / px)), np.float32)

    def strand(self, pts, r, top, edge=None, sharp=.5, side=0.0):
        """`r` half widths, `top` heights of the crown: one, or one for each
        point, or a few spread along the line. `edge` how deep the sides go."""
        p = np.asarray(pts, float)
        s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(p, axis=0).T))])
        s /= s[-1]

        def spread(v):
            v = np.atleast_1d(np.asarray(v, float))
            return np.interp(s, np.linspace(0, 1, len(v)), v) if len(v) > 1 else np.full(len(s), v[0])
        t = spread(top)
        Q = smooth(np.column_stack([p[:, 0] + self.cx, p[:, 1] + self.cy, spread(r), t, t - 3.0 if edge is None else spread(edge)]))
        Q[:, 2] = np.maximum(Q[:, 2], .3)
        _sweep(self.H, self.px, self.w, self.h, Q, sharp, side)
        return self

    def ball(self, x, y, r, top, edge=None):
        return self.strand([(x, y), (x + .01, y)], r, top, top - r * .8 if edge is None else edge)

    def oval(self, x, y, rx, ry, r, top, edge=None, n=40, wave=0, waves=0, turn=0):
        a = np.linspace(0, 2 * math.pi, n + 1)
        k = 1 + wave * np.cos(waves * a + turn)
        return self.strand(np.column_stack([x + rx * k * np.cos(a), y + ry * k * np.sin(a)]), r, top, edge)

    def fill(self, inside, level):
        """At least so high wherever `inside(x, y)`."""
        X, Y = np.meshgrid((np.arange(self.H.shape[1]) + .5) * self.px - self.cx, self.h - (np.arange(self.H.shape[0]) + .5) * self.px - self.cy)
        self.H = np.where(inside(X, Y), np.maximum(self.H, level), self.H).astype(np.float32)
        return self


def rose():
    """Five petals that turn, each with a rolled edge, about a seeded eye."""
    c = Cast(70, 70, .275, 35, 35)
    c.fill(lambda x, y: np.hypot(x, y) < 26, 11.0)
    for i in range(5):
        a = i / 5 * 2 * math.pi + .35
        P = lambda r, q: (r * math.cos(a + q), r * math.sin(a + q))
        c.strand([P(11, -.55), P(20, -.20), P(25, .30), P(24.6, .80), P(20, 1.22)], [4.5, 7.4, 8.2, 7.0, 4.0], [15.2, 17.4, 17.6, 16.4, 14.4], [12, 12.2, 11.6, 11.4, 12], .5, -.35)
        for k in (0, 1, 2):
            c.strand([P(10.5 + k, -.42 + k * .20), P(16.5 + k * 2.4, .02 + k * .16), P(20.0 + k * 2.6, .46 + k * .10), P(19 + k * 2.4, .92 + k * .02)], [1.4, 2.3, 2.5, 1.3], [16.4, 18.6 - k * .3, 18.4 - k * .5, 16.4], [14, 15.6, 15.4, 14.4])
    c.oval(0, 0, 8.6, 8.6, 2.6, 18.6, 15.0, wave=.07, waves=5)
    c.ball(0, 0, 6.6, 19.4, 15.5)
    for k, r in ((1, 0), (6, 3.7)):
        for i in range(k):
            c.ball(r * math.cos(i / k * 6.283), r * math.sin(i / k * 6.283), 1.8, 20.6 - r * .28, 18)
    return Carving(c.H, wide=.070, tall=.070, deep=.0206, mm=True, mask=np.float32(c.H > 0), edge=9), (35.0, 35.0)


def husk(c, k, xs, foot_, head, wide, bend, folds):
    """Leaves laid along a link: each one long soft body with a rib, a few long
    folds in its skin, and a wavy edge that lies over the next."""
    for i, x in enumerate(xs):
        way = lambda q: x * k(q) + bend * math.sin(q * .085 + i * 1.9)
        ys = np.linspace(foot_, head(i), 10)
        pts = [(way(y), y) for y in ys]
        c.strand(pts, [wide * k(y) for y in ys], [4.4, 5.4, 5.6, 5.2, 4.6], 1.0, .6, .25)
        for y0, y1, s, up in folds[i % len(folds)]:
            a = y0 * head(i)
            b = y1 * head(i)
            q = np.linspace(a, b, 5)
            c.strand([(way(v) + s * (5.0 - 9.0 * (v - a) / (b - a)) * k(v), v) for v in q], [2.0, 4.2, 5.4, 4.6, 2.0], [4.6, 5.9 + up, 6.9 + up, 6.3 + up, 4.6], 2.6, .9, .3)
        c.strand([(p[0] + (wide - 1.6) * k(p[1]) + 2.4 * math.sin(p[1] * .17 + i), p[1]) for p in pts], [1.4, 2.6, 3.0, 2.0], [4.8, 6.6, 6.8, 5.2], 3.0, .8)


FOLDS = [[(.16, .56, -1, .6), (.44, .90, 1, .4)], [(.10, .46, 1, .3), (.38, .86, -1, .8)], [(.24, .72, 1, .7), (.60, .95, -1, .2)]]


def link(px):
    """The front of one link: leaves drawn in at both ends by a cord. x round it
    from side to side, y along it; heights are over the round of the mesh, which
    the .mjs turns by itself."""
    c = Cast(60, 80, px, 30, 0)
    c.H += 2.0
    husk(c, lambda y: float(np.interp(y, [0, 8, 28, 50, 74, 80], [.84, .87, .97, 1.0, .92, .86])), (-26, -14.5, -2.5, 9.5, 21), 5, lambda i: 75, 7.2, 1.7, FOLDS)
    for y in (1.2, 4.4, 76.0, 79.0):
        c.strand([(-32, y + .5), (-12, y - .4), (10, y + .5), (32, y - .3)], 1.7, 6.2, 2.0)
    return c


def tail(px):
    """The last link, open at its end: y from the cord to the mouth."""
    c = Cast(64, 100, px, 32, 0)
    c.H += 2.0
    husk(c, lambda y: .84 + .16 * min(1, max(0, (y - 2) / 52)) ** .75, (-27, -14, -1, 12, 25), 4, lambda i: 98 - 5 * (i % 2), 7.6, 1.8, FOLDS)
    for y in (1.0, 4.2):
        c.strand([(-34, y + .5), (-12, y - .4), (10, y + .5), (34, y - .3)], 1.7, 6.2, 2.0)
    return c


ROUND = {'link': (link, .58), 'tail': (tail, .62)}
# Each cut piece: how it is made, mm to a pixel of its sheet, the height of its rim,
# and for the near, the middle and the far form: triangles of a face, points of the rim.
CUT = {'medal': (medal, .50, .8, (330, 48), (76, 22), (18, 10)), 'bow': (bow, .62, .8, (330, 50), (90, 24), (24, 14)),
       'foot': (foot, .62, .8, (290, 38), (90, 22), (26, 11)), 'rose': (rose, .55, 9.0, (62, 14), (13, 7), (4, 4))}


# --- the mesh ---------------------------------------------------------------------
def shape(c, low, want):
    """A face without a wall: its rim comes down to `low`, and the two faces of
    the casting meet there."""
    most, rim = want
    c.step = 13 if most > 120 else 26 if most > 60 else 45
    lo, hi = .1, 12.
    for _ in range(18):
        t = (lo + hi) / 2
        lo, hi = (t, hi) if sum(map(len, c.rings(t))) > rim else (lo, t)
    m = None
    for extra in range(0, 60, 4):                                         # the wall is counted there and left out here
        try:
            m = c.mesh(most + 2 * rim + extra, tol=hi, sink=0, calm=1.8 if c.sharp is not None else 0)
            break
        except ValueError:
            continue
    k, T = m['points'], m['f'][:m['front']]
    V, N = m['v'][:k].copy(), m['n'][:k].copy()
    e = np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
    ring = np.unique(e[~np.isin(e[:, 0] * k + e[:, 1], e[:, 1] * k + e[:, 0])])
    out = m['n'][k:k + len(ring), :2]
    if isinstance(c, Half):
        on = V[ring, 0] < .5
        V[ring[on], 0] = 0
        ends = V[ring[on], 1]
        inner = on & (V[ring, 1] > ends.min() + .1) & (V[ring, 1] < ends.max() - .1)
        N[ring[inner], 0] = 0
        out = np.where(on[:, None], out * [0, 1], out)
        ring, out = ring[~inner], out[~inner]
    V[ring, 2] = low
    N[ring] = np.column_stack([unit(out), np.full(len(ring), .6)])
    m['v'][:k], m['n'][:k] = V, unit(N)
    return m


class Bronze:
    """What the mesh leaves out, in the store's own metal."""
    over = 1

    def __init__(self, c, m, mm):
        self.c, self.m, self.px = c, m, c.w / round(c.w / mm)

    def maps(self, mats, dark=0):
        n = self.c.bake(self.m, self.px)
        h, w = n.shape[:2]
        o = np.clip(cv.resize(self.c.hollows(12.), (w, h), interpolation=cv.INTER_AREA), .05, 1)
        o = o ** 1.5                                                      # the gaps between the leaves are nearly black on the plate
        m = mats[0]
        z = cv.resize(np.float32(np.where(self.c.mask, self.c.z, 0)), (w, h), interpolation=cv.INTER_AREA)
        up = np.clip((z - cv.GaussianBlur(z, (0, 0), 3.5 / self.px)) / .9, 0, 1) * o              # what stands out of its surroundings
        col = np.float32(m['colour']) * (1 - .7 * (1 - o))[..., None]
        col = col + (np.float32(RUBBED) - col) * up[..., None]
        return dict(colour=col, normal=n, rough=np.clip(m['rough'] + .16 * (1 - o) - .08 * up, 0, 1), metal=np.ones((h, w)), occ=o)


def draw():
    out = {}
    for name, (make, mm, low, near, *_) in CUT.items():
        c, _ = make()
        out[name] = (Bronze(c, shape(c, low, near), mm), GILT)
    for name, (make, px) in ROUND.items():
        c = make(px / OVER)
        s = Sheet(c.w, c.h, px, over=OVER)
        s.H[:] = c.H[:s.H.shape[0], :s.H.shape[1]]
        s.wet(.5, .7)
        s.soil(.22, reach=2.5, streak=0)
        out[name] = (s, GILT)
    return out


if __name__ == '__main__':
    form = {}
    for name, (make, mm, low, *wants) in CUT.items():
        c, at = make()
        for mark, want in zip(('', '~', '~~'), wants):
            m = shape(c, low, want)
            k, r = m['points'], lambda a, d: np.round(a, d).tolist()
            form[name + mark] = dict(v=r(m['v'][:k] - [*at, 0], 2), n=r(m['n'][:k], 3), t=m['f'][:m['front']].tolist(), at=at, half=isinstance(c, Half))
            print(name + mark, m['front'], 'triangles', k, 'points', {a: round(b, 2) for a, b in m['error'].items()}, 'high', round(c.deep, 1))
        if len(sys.argv) > 1:                   # a look at the field: python balustrade-bay.py <folder>
            n = c.shown(.2)
            l, hv = unit(np.array([-.45, .65, .62])), unit(unit(np.array([-.45, .65, .62])) + [0, 0, 1])
            i = (.10 + .35 * np.clip(n @ l, 0, 1) + .75 * np.clip(n @ hv, 0, 1) ** 14) * np.where(c.mask, 1, .05)
            cv.imwrite(os.path.join(sys.argv[1], f'field-{name}.png'), np.uint8(np.clip(i, 0, 1) ** .7 * 255))
    with open(os.path.join(HERE, '_balustrade-bay.json'), 'w') as f:
        json.dump(form, f, separators=(',', ':'))
