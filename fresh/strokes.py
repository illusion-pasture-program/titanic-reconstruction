"""The drawing kit for relief without triangles. See fresh/crew/TEXTURES.md.

A Sheet is a height field with a material number for each pixel. Strokes are
laid on it one over another, in millimetres: x from the left, y UP from the
foot, height out of the wall. All maps come from that one field, so they agree.

    s = Sheet(740, 1000, .984)                   # width, height, mm per pixel
    s.panel(85, 60, 655, 900, prof(('ovolo', 9, -7), ('fillet', 4, -3)))
    s.screw(40, 500, r=4, mat=BRASS)
    s.wet().brush().chips(.4, UNDER).soil(.5)    # what paint, use and age do
    maps = s.maps(MATERIALS)                     # colour, normal, rough, metal, occ

A profile says how high the surface is at each distance inward from the edge
of a shape. One profile round a rectangle is a mitred moulding, round a disc a
turned one, along a path a bead. That is the whole trick.

Same strokes and seed, same picture. `python fresh/strokes.py` draws a
specimen of every stroke to fresh/out/stage3/relief-strokes.png.
"""
import math
import os

import numpy as np
from numba import njit, prange

DL = .05   # mm between the samples of a profile


# --- profiles ----------------------------------------------------------------
def prof(*steps, start=0.0):
    """Outline from the edge inward, as (shape, width, rise) in mm.

    flat; line (a slope); fillet (a step, then flat); ovolo (bulges), cavetto
    (hollow), ogee (S that starts level), reverse (S that starts steep);
    bead (half round, `rise` is its height, ends where it began)."""
    out, h = [], start
    for shape, w, rise in steps:
        n = max(2, int(round(w / DL)))
        t = (np.arange(n) + 1) / n
        if shape == 'flat':
            v = np.full(n, h)
        elif shape == 'line':
            v = h + rise * t
        elif shape == 'fillet':
            v = h + rise * np.minimum(1, t * w / .35)
        elif shape in ('ovolo', 'cavetto'):
            # A bulge rises at once and levels off, or falls late.
            early, late = np.sqrt(np.maximum(0, 1 - (1 - t) ** 2)), 1 - np.sqrt(np.maximum(0, 1 - t ** 2))
            v = h + rise * (early if (shape == 'ovolo') == (rise > 0) else late)
        elif shape == 'ogee':
            v = h + rise * np.where(t < .5, 2 * t * t, 1 - 2 * (1 - t) ** 2)
        elif shape == 'reverse':
            v = h + rise * np.where(t < .5, .5 * np.sqrt(np.maximum(0, 1 - (1 - 2 * t) ** 2)), 1 - .5 * np.sqrt(np.maximum(0, 1 - (2 * t - 1) ** 2)))
        elif shape == 'bead':
            v = h + rise * np.sqrt(np.maximum(0, 1 - (2 * t - 1) ** 2))
        else:
            raise ValueError(shape)
        out.append(v)
        h = h if shape in ('flat', 'bead') else h + rise
    return np.concatenate([[start]] + out).astype(np.float32)


def dome(r, h):
    """Top of a ball: `r` across the foot, `h` high."""
    n = max(2, int(r / DL))
    t = np.arange(n + 1) / n
    if h > r:                                   # taller than half round: a stretched one
        return (h * np.sqrt(np.maximum(0, 1 - (1 - t) ** 2))).astype(np.float32)
    R = (r * r + h * h) / (2 * h)
    return np.maximum(0, np.sqrt(np.maximum(0, R * R - (r * (1 - t)) ** 2)) - (R - h)).astype(np.float32)


# --- the one stroke ------------------------------------------------------------
RECT, DISC, GON, POLY, PATH = range(5)
ADD, SET, MAX, MIN = range(4)
MODES = {'add': ADD, 'set': SET, 'max': MAX, 'min': MIN}


@njit(parallel=True, cache=True)
def _lay(H, M, px, i0, i1, j0, j1, kind, P, Q, lut, norm, mode, level, mat, gx, gy, twist):
    top, n = H.shape[0] * px, len(lut) - 1
    c, s = math.cos(P[5]), math.sin(P[5])
    for i in prange(i0, i1):
        y = top - (i + .5) * px
        for j in range(j0, j1):
            x = (j + .5) * px
            dx, dy = x - P[0], y - P[1]
            u, v = dx * c + dy * s, dy * c - dx * s
            along, side, r, tall = 0.0, 0.0, 1.0, 1.0
            if kind == RECT:
                a, b, k = abs(u) - P[2], abs(v) - P[3], P[4]
                if k <= 0:
                    t = -max(a, b)
                else:
                    a += k
                    b += k
                    t = k - (math.sqrt(a * a + b * b) if a > 0 and b > 0 else max(a, b))
            elif kind == DISC:
                q = math.sqrt((u / P[2]) ** 2 + (v / P[3]) ** 2)
                t = (1 - q) * min(P[2], P[3])
            elif kind == GON:
                q = 2 * math.pi / P[3]
                a = math.atan2(v, u)
                a -= q * math.floor(a / q + .5)
                t = P[2] - math.sqrt(u * u + v * v) * math.cos(a)
            elif kind == POLY:
                best, odd, m = 1e18, False, Q.shape[0]
                for k in range(m):
                    e = (k + 1) % m
                    ax, ay, bx, by = Q[k, 0], Q[k, 1], Q[e, 0], Q[e, 1]
                    ex, ey = bx - ax, by - ay
                    f = min(1.0, max(0.0, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey + 1e-12)))
                    best = min(best, (x - ax - f * ex) ** 2 + (y - ay - f * ey) ** 2)
                    if (ay > y) != (by > y) and x < ax + (y - ay) / (by - ay) * ex:
                        odd = not odd
                t = math.sqrt(best) if odd else -1.0
            else:
                best = -1e18
                for k in range(Q.shape[0] - 1):
                    ax, ay = Q[k, 0], Q[k, 1]
                    ex, ey = Q[k + 1, 0] - ax, Q[k + 1, 1] - ay
                    f = min(1.0, max(0.0, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey + 1e-12)))
                    d = math.sqrt((x - ax - f * ex) ** 2 + (y - ay - f * ey) ** 2)
                    q = Q[k, 3] + (Q[k + 1, 3] - Q[k, 3]) * f
                    if q - d > best:
                        best, r = q - d, q
                        along = Q[k, 2] + f * (Q[k + 1, 2] - Q[k, 2])
                        side = d if ex * (y - ay) - ey * (x - ax) > 0 else -d
                t = best
            if t <= 0:
                continue
            if norm > 0:          # the profile is for a half width `norm`; scale it
                tall = max(r / norm, 1e-6)
                t /= tall
            q = t / DL
            k = int(q)
            h = float(lut[n]) if k >= n else lut[k] + (lut[k + 1] - lut[k]) * (q - k)
            h *= tall
            if twist > 0:         # strands laid round a rope
                a = math.asin(max(-1.0, min(1.0, side / max(r, 1e-6))))
                h *= 1 - .3 * (1 - abs(math.sin(math.pi * along / twist + a)) ** .6)
            h += gx * u + gy * v
            if mode == ADD:
                H[i, j] += h
            else:
                h += level
                if (mode == MAX and h <= H[i, j]) or (mode == MIN and h >= H[i, j]):
                    continue
                H[i, j] = h
            if mat >= 0:
                M[i, j] = mat


@njit(parallel=True, cache=True)
def _box(A, B, r):
    """Mean over 2r+1 rows, with columns turned to rows: call twice."""
    h, w = A.shape
    for j in prange(w):
        run = float(A[0, j]) * r
        for i in range(r + 1):
            run += A[min(i, h - 1), j]
        for i in range(h):
            B[j, i] = run / (2 * r + 1)
            run += A[min(h - 1, i + r + 1), j] - A[max(0, i - r), j]


def blur(A, sigma):
    """Soft copy, sigma in pixels."""
    A, r = A.astype(np.float32), max(1, int(round((math.sqrt(4 * sigma ** 2 + 1) - 1) / 2)))
    for _ in range(3):
        B, C = np.empty(A.shape[::-1], np.float32), np.empty(A.shape, np.float32)
        _box(A, B, r)
        _box(B, C, r)
        A = C
    return A


@njit(parallel=True, cache=True)
def _noise(out, table, sx, sy):
    m = table.shape[0]
    for i in prange(out.shape[0]):
        y = i / sy
        iy = int(y)
        fy = y - iy
        fy = fy * fy * (3 - 2 * fy)
        for j in range(out.shape[1]):
            x = j / sx
            ix = int(x)
            fx = x - ix
            fx = fx * fx * (3 - 2 * fx)
            a = table[iy % m, ix % m] * (1 - fx) + table[iy % m, (ix + 1) % m] * fx
            b = table[(iy + 1) % m, ix % m] * (1 - fx) + table[(iy + 1) % m, (ix + 1) % m] * fx
            out[i, j] = a * (1 - fy) + b * fy


# --- the sheet -----------------------------------------------------------------
class Sheet:
    def __init__(self, w, h, px=1.0, over=2, seed=1912, mat=0):
        self.w, self.h, self.over, self.px = w, h, over, px / over
        self.H = np.zeros((int(round(h / self.px)), int(round(w / self.px))), np.float32)
        self.M = np.full(self.H.shape, mat, np.uint8)
        self.rng = np.random.default_rng(seed)
        self.strokes, self.base = 0, 0.0
        self.dirt = np.zeros_like(self.H)      # 0 to 1
        self.shine = np.zeros_like(self.H)     # polish by hands
        self.tone = np.ones_like(self.H)       # mottling of the colour

    def level(self, x, y):
        i, j = int((self.h - y) / self.px), int(x / self.px)
        return float(self.H[min(max(i, 0), self.H.shape[0] - 1), min(max(j, 0), self.H.shape[1] - 1)])

    def on(self, level):
        """The level that what follows in mode 'max' is planted on."""
        self.base = level
        return self

    def _stroke(self, kind, box, P, lut, Q=None, norm=0.0, mode='add', level=None, mat=None, slope=(0, 0), twist=0.0):
        p = self.px
        j0, j1 = max(0, int(box[0] / p) - 1), min(self.H.shape[1], int(box[2] / p) + 2)
        i0, i1 = max(0, int((self.h - box[3]) / p) - 1), min(self.H.shape[0], int((self.h - box[1]) / p) + 2)
        self.strokes += 1
        if i0 >= i1 or j0 >= j1:
            return self
        Q = np.zeros((1, 4)) if Q is None else np.asarray(Q, float)
        P = np.array(list(P) + [0] * (6 - len(P)), float)
        _lay(self.H, self.M, p, i0, i1, j0, j1, kind, P, Q, np.asarray(lut, np.float32), float(norm), MODES[mode], float(self.base if level is None else level),
             -1 if mat is None else mat, float(slope[0]), float(slope[1]), float(twist))
        return self

    # Shapes. `p` is a profile; corners are mitred unless r is given.
    def rect(self, x0, y0, x1, y1, p, r=0, turn=0, **k):
        cx, cy, a, b = (x0 + x1) / 2, (y0 + y1) / 2, abs(x1 - x0) / 2, abs(y1 - y0) / 2
        A, B = (math.hypot(a, b),) * 2 if turn else (a, b)
        return self._stroke(RECT, (cx - A, cy - B, cx + A, cy + B), (cx, cy, a, b, min(r, a, b), turn), p, **k)

    def disc(self, x, y, r, p, ry=None, turn=0, **k):
        R = max(r, ry or r)
        return self._stroke(DISC, (x - R, y - R, x + R, y + R), (x, y, r, ry or r, 0, turn), p, **k)

    def gon(self, x, y, flats, p, n=6, turn=0, **k):
        R = flats / 2 / math.cos(math.pi / n)
        return self._stroke(GON, (x - R, y - R, x + R, y + R), (x, y, flats / 2, n, 0, turn), p, **k)

    def poly(self, pts, p, **k):
        q = np.array([[a, b, 0, 0] for a, b in pts], float)
        return self._stroke(POLY, (*q[:, :2].min(0), *q[:, :2].max(0)), (0, 0), p, Q=q, **k)

    def path(self, pts, r, p=None, **k):
        """Along a line. `r` is a half width, or one for each point; then the
        profile is taken for the widest place and shrinks with the line."""
        q = np.zeros((len(pts), 4))
        q[:, :2] = pts
        q[1:, 2] = np.cumsum(np.hypot(*np.diff(q[:, :2], axis=0).T))
        q[:, 3] = r
        R = q[:, 3].max()
        lo, hi = q[:, :2].min(0) - R, q[:, :2].max(0) + R
        return self._stroke(PATH, (*lo, *hi), (0, 0), dome(R, R) if p is None else p, Q=q, norm=0 if np.isscalar(r) else R, **k)

    # Joiner's work.
    def panel(self, x0, y0, x1, y1, p, **k):
        """Sunk or raised field: the moulding is `p`, its last height the field."""
        return self.rect(x0, y0, x1, y1, p, **k)

    def bars(self, x0, y0, x1, y1, w, h=.15, mat=None):
        """The four sides of a rectangle, `w` wide inward."""
        for a in ((x0, y0, x1, y0 + w), (x0, y1 - w, x1, y1), (x0, y0 + w, x0 + w, y1 - w), (x1 - w, y0 + w, x1, y1 - w)):
            self.rect(*a, prof(('line', .3, h)), mat=mat)
        return self

    def string(self, x0, y0, x1, y1, w, h=.15, mat=None, notch=0):
        """A painted or inlaid line round a rectangle, with small squares set
        in at the corners when `notch` is given (mm)."""
        self.bars(x0, y0, x1, y1, w, h, mat)
        for a, b in ((x0, x0 + notch), (x1 - notch, x1)) if notch else ():
            for c, d in ((y0, y0 + notch), (y1 - notch, y1)):
                self.bars(a, c, b, d, w, 0, mat)
        return self

    def bead(self, pts, r, h=None, **k):
        return self.path(pts, r, dome(r, h or r), **k)

    def louvre(self, x0, y0, x1, y1, n, rise=6, gap=5, upright=False, back=-8, lip=1.2, mat=None, dark=None):
        """Slats in a hole. Each leans, its low edge behind the next one's lip."""
        lv = self.level((x0 + x1) / 2, (y0 + y1) / 2)
        self.rect(x0, y0, x1, y1, prof(('flat', 1, 0)), mode='set', level=lv + back, mat=dark)
        a, b = (x0, x1) if upright else (y0, y1)
        q = (b - a) / n
        for i in range(n):
            lo, hi = a + i * q + gap, a + (i + 1) * q
            g = rise / (hi - lo)
            box = (lo, y0, hi, y1) if upright else (x0, lo, x1, hi)
            self.rect(*box, prof(('ovolo', lip, lip), start=-lip), mode='max', level=lv - rise / 2 - .5, slope=(g, 0) if upright else (0, g), mat=mat)
        return self

    def grille(self, x0, y0, x1, y1, slot, pitch, upright=True, rows=1, bar=4, depth=5, dark=None):
        """Slots cut through a plate, in rows."""
        n = int((x1 - x0 if upright else y1 - y0) // pitch)
        cut = prof(('ovolo', .8, -.8), ('fillet', .4, -depth))
        for k in range(rows):
            for i in range(n):
                m = (i - (n - 1) / 2) * pitch
                if upright:
                    x, l = (x0 + x1) / 2 + m, (y1 - y0 - bar * (rows - 1)) / rows
                    y = y0 + k * (l + bar)
                    self.rect(x - slot / 2, y, x + slot / 2, y + l, cut, r=slot * .2, mat=dark)
                else:
                    y, l = (y0 + y1) / 2 + m, (x1 - x0 - bar * (rows - 1)) / rows
                    x = x0 + k * (l + bar)
                    self.rect(x, y - slot / 2, x + l, y + slot / 2, cut, r=slot * .2, mat=dark)
        return self

    def pierced(self, x0, y0, x1, y1, r, pitch, depth=4, dark=None, inside=None):
        """Round holes set in triangles. `inside(x, y)` may keep some out."""
        for k in range(int((y1 - y0) / (pitch * .866)) + 1):
            for i in range(int((x1 - x0) / pitch) + 1):
                x, y = x0 + i * pitch + (k % 2) * pitch / 2, y0 + k * pitch * .866
                if x <= x1 and (inside is None or inside(x, y)):
                    self.disc(x, y, r, prof(('ovolo', .6, -.6), ('fillet', .3, -depth)), mat=dark)
        return self

    # Fastenings.
    def screw(self, x, y, r=4, turn=None, sunk=False, mat=None, h=None):
        turn = self.rng.uniform(0, math.pi) if turn is None else turn
        self.disc(x, y, r, prof(('line', .4, -.5)) if sunk else dome(r, h or r * .45), mat=mat)
        return self.rect(x - r * .86, y - r * .13, x + r * .86, y + r * .13, prof(('fillet', r * .1, -r * .22)), turn=turn)

    def rivet(self, x, y, r=16, kind='snap', mat=None):
        """`r` is the radius of the head. Snap: round. Pan: a flat cone."""
        return self.disc(x, y, r, dome(r, r * .8) if kind == 'snap' else prof(('line', r * .35, r * .62), ('ovolo', r * .1, r * .04)), mat=mat)

    def row(self, p, q, pitch, draw):
        """`draw(x, y)` at even steps from p to q, both ends included."""
        n = max(1, round(math.hypot(q[0] - p[0], q[1] - p[1]) / pitch))
        for i in range(n + 1):
            draw(p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n)
        return self

    def bolt(self, x, y, flats=33, h=19, end=6, rod=19, washer=0, turn=None, mat=None):
        """Hexagon with its corners taken off, and the end of the bolt in it."""
        turn = self.rng.uniform(0, math.pi / 3) if turn is None else turn
        lv = self.level(x, y)
        if washer:
            self.disc(x, y, washer, prof(('ovolo', 1, 2.5)), mat=mat)
            lv += 2.5
        # The chamfer is a cone that spares the middle and cuts the corners.
        R, slope = flats / math.sqrt(3), flats * .07
        self.gon(x, y, flats, prof(('line', .8, h - slope * .6), ('line', max(.1, slope - .3), slope * .6)), turn=turn, mode='max', level=lv, mat=mat)
        self.disc(x, y, R, prof(('line', R - flats / 2, (R - flats / 2) * .8), start=h * .72), mode='min', level=lv)
        if end:
            self.disc(x, y, rod / 2, prof(('ovolo', 2, end)), mode='max', level=lv + h - .1, mat=mat)
        return self

    def lap(self, pts, t=10, mat=None):
        """A plate laid on another: thick, with a caulked edge."""
        return self.poly(pts, prof(('line', .8, t * .85), ('ovolo', t * .15, t * .15)), mat=mat)

    # Lines.
    def rope(self, pts, r, pitch=None, mat=None):
        return self.path(pts, r, dome(r, r), twist=pitch or r * 1.6, mat=mat, mode='max', level=self.level(*pts[0]))

    def cable(self, pts, r, mat=None, clips=0, clip_mat=None):
        self.path(pts, r, dome(r, r), mode='max', level=self.level(*pts[0]), mat=mat)
        pts = np.asarray(pts, float)
        for a in np.linspace(0, len(pts) - 1, clips + 2)[1:-1]:
            i = min(len(pts) - 2, int(a))
            p, d = pts[i], pts[i + 1] - pts[i]
            self.rect(p[0] - r, p[1] - r * 1.9, p[0] + r, p[1] + r * 1.9, prof(('ovolo', .8, 1.2)), turn=math.atan2(d[1], d[0]), mat=clip_mat, r=r * .4)
        return self

    # Ornament of about 1912: composition and plaster.
    def leaf(self, x, y, l, w, turn=0, h=None, bend=.0, vein=True, mat=None):
        h = h or w * .32
        t = np.linspace(0, 1, 9)
        b, c, s = bend * l * np.sin(math.pi * t), math.cos(turn), math.sin(turn)
        q = np.stack([x + l * t * c - b * s, y + l * t * s + b * c], 1)
        r = w / 2 * np.maximum(.08, np.sin(math.pi * np.minimum(1, t * .93 + .07) ** .75))
        self.path(q, r, dome(r.max(), h), mat=mat)
        if vein:
            self.path(q[:-1], w * .045, prof(('cavetto', w * .045, -h * .3)))
        return self

    def rosette(self, x, y, r, petals=6, h=None, turn=.3, mat=None):
        """Two rings of petals round an eye, on the level given by on()."""
        h = h or r * .4
        for ring, up in ((1.0, 0), (.62, h * .3)):
            for i in range(petals):
                a, d = turn + (i + (.5 if ring < 1 else 0)) * 2 * math.pi / petals, r * ring * .52
                self.disc(x + d * math.cos(a), y + d * math.sin(a), r * ring * .5, dome(r * ring * .36, h * .7), ry=r * ring * .36, turn=a, mode='max', level=self.base + up, mat=mat)
        return self.disc(x, y, r * .24, dome(r * .24, h * .5), mode='max', level=self.base + h * .6, mat=mat)

    def husk(self, x, y, l, w, n=5, h=None, mat=None):
        """A drop of husks, each out of the one above, smaller as it falls."""
        for i in range(n):
            k = 1 - .45 * i / max(1, n - 1)
            for a, q in ((-.5, .8), (.5, .8), (0, 1)):
                self.leaf(x, y, l / n * 1.25 * q, w * k * .5, -math.pi / 2 + a, h=h or w * .16, vein=not a, mat=mat)
            y -= l / n
        return self

    def bow(self, x, y, w, h=2.2, mat=None):
        """Ribbon tied in two loops with two tails."""
        r, t = w * .045, np.linspace(0, 1, 22)
        for s in (-1, 1):
            a = math.pi * 2 * t
            loop = np.stack([x + s * w * .25 * (1 - np.cos(a)), y + w * .16 * np.sin(a) + w * .06 * (1 - np.cos(a))], 1)
            tail = np.stack([x + s * w * .42 * t, y - w * .36 * t + w * .05 * np.sin(6 * t)], 1)
            for q, wide in ((loop, 1 + .5 * np.sin(math.pi * t)), (tail, .7 + .5 * t)):
                self.path(q, r * wide, prof(('ovolo', r * .4, h), ('line', r, -h * .35)), mat=mat)
        return self.disc(x, y, r * 1.5, dome(r * 1.5, h * 1.5), mat=mat)

    def garland(self, p, q, sag, w=16, mat=None, every=3):
        """Leaves, roses and berries on a hanging cord."""
        t = np.linspace(0, 1, 40)
        x = p[0] + (q[0] - p[0]) * t
        y = p[1] + (q[1] - p[1]) * t - sag * 4 * t * (1 - t)
        self.path(np.stack([x, y], 1), w * .09, mat=mat)
        l = np.concatenate([[0], np.cumsum(np.hypot(np.diff(x), np.diff(y)))])
        n = max(3, int(l[-1] / (w * .62)))
        for i in range(n + 1):
            d = l[-1] * i / n
            a, b, e = np.interp(d, l, x), np.interp(d, l, y), max(3, min(l[-1], d + 2))
            turn = math.atan2(np.interp(e, l, y) - np.interp(e - 3, l, y), np.interp(e, l, x) - np.interp(e - 3, l, x))
            k = .72 + .35 * math.sin(math.pi * i / n) + self.rng.uniform(-.1, .1)
            for s in (-1, 1):
                self.leaf(a, b, w * .8 * k, w * .4 * k, turn + s * self.rng.uniform(.5, .95), h=w * .12, mat=mat)
            if i % every == every // 2:
                self.rosette(a, b, w * .52 * k, 5, w * .3, self.rng.uniform(0, 6), mat=mat)
            elif self.rng.random() < .5:
                self.disc(a + self.rng.uniform(-.3, .3) * w, b + self.rng.uniform(-.4, .4) * w, w * .13, dome(w * .13, w * .13), mat=mat)
        return self

    # --- what age and use do --------------------------------------------------
    def noise(self, mm, mm_y=None, octaves=1):
        """Smooth noise, about -1 to 1, `mm` across and `mm_y` up its grain."""
        out, k = np.zeros_like(self.H), 1.0
        A = np.empty_like(self.H)
        for o in range(octaves):
            _noise(A, self.rng.uniform(-1, 1, (509, 509)).astype(np.float32), max(1.01, mm / self.px / 2 ** o), max(1.01, (mm_y or mm) / self.px / 2 ** o))
            out += A * np.float32(k)
            k *= .55
        return out

    def soft(self, mm, A=None):
        return blur(self.H if A is None else A, mm / self.px)

    def wet(self, mm=1.0, amount=.6):
        """Coats of paint round off what is sharp and fill what is hollow."""
        soft = self.soft(mm)
        self.H += np.where(soft > self.H, amount, amount * .45).astype(np.float32) * (soft - self.H)
        return self

    def brush(self, amp=.03, across=()):
        """Hair marks up and down, and side to side inside the boxes `across`."""
        up = self.noise(1.1, 90) + .6 * self.noise(2.6, 170)
        side = self.noise(90, 1.1) + .6 * self.noise(170, 2.6) if len(across) else None
        for b in across:
            i0, i1 = max(0, int((self.h - b[3]) / self.px)), int((self.h - b[1]) / self.px)
            j0, j1 = max(0, int(b[0] / self.px)), int(b[2] / self.px)
            up[i0:i1, j0:j1] = side[i0:i1, j0:j1]
        self.H += up * amp * (.55 + .45 * self.noise(130, octaves=2))
        return self

    def runs(self, n, under, l=(12, 45), w=1.6, h=.35, mat=None):
        """Drops of paint that ran. `under` lists level lines (x0, x1, y)."""
        for _ in range(n):
            a, b, y = under[self.rng.integers(len(under))]
            x, k, t = self.rng.uniform(a, b), self.rng.uniform(*l), np.linspace(0, 1, 8)
            self.path(np.stack([x + .5 * np.sin(5 * t), y - k * t], 1), w * (.45 + .55 * t ** 3), dome(w, h), mat=mat)
        return self

    def edges(self, mm=1.6):
        """How far each point stands above what is round it, 0 to 1."""
        return np.clip((self.H - self.soft(mm)) / .5, 0, 1)

    def chips(self, amount=.5, under=0, only=None, size=5, depth=.18, where=None):
        """Paint knocked off raised edges, in patches of about `size` mm."""
        e = self.edges()
        n = self.noise(size, octaves=3) * .7 + self.noise(size * 14, octaves=2) * .75
        hit = (e * .9 + n > 1.62 - amount) & (e > .12)
        if only is not None:
            hit &= np.isin(self.M, only)
        if where is not None:
            hit &= where > 0
        self.H -= blur(hit.astype(np.float32), .3 / self.px) * depth
        self.M[hit] = under
        return self

    def soil(self, amount=.5, dust=.0, reach=5, streak=.3):
        """Dirt that stays in hollows, and dust that lies on ledges."""
        hollow = np.clip((self.soft(reach) - self.H) / 2.2, 0, 1) * .8 + np.clip((self.soft(1.2) - self.H) / .5, 0, 1) * .6
        n = .62 + .38 * self.noise(24, octaves=4)
        self.dirt += np.clip(hollow, 0, 1) * n * amount
        if dust:                                       # a ledge falls away as one goes up
            self.dirt += np.clip(np.gradient(self.H, axis=0) / self.px, 0, .8) * dust * n
        if streak:
            self.dirt += np.clip(self.noise(14, 240, octaves=2) - .55, 0, 1) * streak * amount
        self.dirt = np.clip(self.dirt, 0, 1)
        return self

    def hands(self, x, y, r, amount=1.0, dirt=.12):
        """Where hands go the paint is smoother, and a little grey."""
        Y, X = np.ogrid[0:self.H.shape[0], 0:self.H.shape[1]]
        g = np.exp(-(((X + .5) * self.px - x) ** 2 + (self.h - (Y + .5) * self.px - y) ** 2) / (2 * r * r)).astype(np.float32)
        self.shine = np.maximum(self.shine, g * amount)
        self.dirt = np.clip(self.dirt + g * dirt * (1 + .6 * self.noise(18, octaves=3)), 0, 1)
        return self

    def mottle(self, amp=.03, mm=60):
        self.tone *= 1 + amp * self.noise(mm, octaves=4)
        return self

    # --- the maps -----------------------------------------------------------------
    def maps(self, mats, grime=(.055, .047, .038), dark=.35):
        """Everything from the one field, brought down to its real size.

        colour is linear and already darker in hollows by `dark` (give 0 when
        the shader reads occlusion). rough is 0 to 1. occ 1 is open."""
        H, p, k = self.H, self.px, self.over
        gx, gy = np.empty_like(H), np.empty_like(H)
        gx[:, 1:-1] = (H[:, 2:] - H[:, :-2]) / (2 * p)
        gx[:, 0], gx[:, -1] = gx[:, 1], gx[:, -2]
        gy[1:-1] = (H[:-2] - H[2:]) / (2 * p)                 # y runs up
        gy[0], gy[-1] = gy[1], gy[-2]
        inv = 1 / np.sqrt(1 + gx * gx + gy * gy)
        n = np.dstack([-gx * inv, -gy * inv, inv])
        # Occlusion: how deep a point lies below what is round it, at three widths.
        o = np.ones_like(H)
        for mm, w in ((1.4, .35), (5, .4), (16, .28)):
            o *= 1 - w * np.clip((self.soft(mm) - H) / (mm * .75), 0, 1) ** .8
        C = np.array([m['colour'] for m in mats], np.float32)[self.M]
        R = np.array([m['rough'] for m in mats], np.float32)[self.M]
        T = np.array([m.get('metal', 0) for m in mats], np.float32)[self.M]
        d = self.dirt[..., None] * .8
        C = C * self.tone[..., None] * (1 - d) + np.array(grime, np.float32) * d
        C *= (1 - dark * (1 - o))[..., None]
        R = np.clip(R * (1 - .3 * self.shine) + .28 * self.dirt, .06, 1)
        T = T * (1 - .7 * self.dirt)

        def down(A):
            h, w = A.shape[0] // k * k, A.shape[1] // k * k
            return A[:h, :w].reshape(h // k, k, w // k, k, *A.shape[2:]).mean((1, 3))
        n, C, R, T, o, h = (down(a) for a in (n, C, R, T, o, H))
        l = np.linalg.norm(n, axis=2, keepdims=True)
        # Slopes lost in bringing the picture down come back as roughness.
        R = np.sqrt(np.clip(R ** 2 + np.minimum(.12, (1 - l[..., 0]) * .5), 0, 1))
        return {'normal': n / l, 'colour': np.clip(C, 0, 1), 'rough': R, 'metal': T, 'occ': o, 'height': h, 'mat': self.M[k // 2::k, k // 2::k][:h.shape[0], :h.shape[1]]}


# --- a small light to look at them with -------------------------------------------
@njit(parallel=True, cache=True)
def shade(H, px, lamp):
    """1 where the lamp is seen over the relief, 0 in its shadow."""
    h, w = H.shape
    out, top = np.ones((h, w)), H.max()
    for i in prange(h):
        for j in range(w):
            x, y, z = (j + .5 - w / 2) * px, (h / 2 - i - .5) * px, H[i, j] + .05
            dx, dy, dz = lamp[0] - x, lamp[1] - y, lamp[2] - z
            l = math.sqrt(dx * dx + dy * dy)
            if l < 1e-6:
                continue
            ux, uy, uz = dx / l, dy / l, dz / l * px
            for k in range(1, 400):
                q = z + uz * k
                a, b = int(j + ux * k + .5), int(i - uy * k + .5)
                if q > top or a < 0 or b < 0 or a >= w or b >= h:
                    break
                if H[b, a] > q:
                    out[i, j] -= .35
                    if out[i, j] <= 0:
                        out[i, j] = 0
                        break
    return out


def light(m, px, lamp=(0, 600, 700), power=1.0, ambient=.3, grey=False, shadow=True, ship=False):
    """Seen straight on, lit by one lamp at (x, y, out) mm from the middle.
    `ship` copies the page's shader instead: soft light from a fixed side."""
    n, (h, w) = m['normal'], m['height'].shape
    Y, X = np.mgrid[0:h, 0:w]
    x, y = (X + .5 - w / 2) * px, (h / 2 - Y - .5) * px
    L = np.dstack([lamp[0] - x, lamp[1] - y, lamp[2] - m['height']])
    d = np.linalg.norm(L, axis=2, keepdims=True)
    L /= d
    fall = (lamp[2] ** 2 + lamp[1] ** 2) / d[..., 0] ** 2
    V = np.dstack([-x, -y, np.full((h, w), 2000.)])
    V /= np.linalg.norm(V, axis=2, keepdims=True)
    nl = np.clip((n * L).sum(2), 0, 1)
    C = np.full(m['colour'].shape, .5) if grey else m['colour']
    R, T = (np.full((h, w), .5), np.zeros((h, w))) if grey else (m['rough'], m['metal'])
    if ship:
        diff = (L[..., 2] * fall * power + ambient) * (1 + .55 * np.clip(n[..., 1] * .92 + n[..., 0] * .2, -.8, .8))
    else:
        if shadow:
            nl = nl * shade(m['height'].astype(np.float64), px, np.array(lamp, float))
        diff = nl * fall * power + ambient * m['occ'] * (.75 + .25 * n[..., 1])
    F = L + V
    F /= np.linalg.norm(F, axis=2, keepdims=True)
    a2, nh = np.clip(R, .1, 1) ** 4, np.clip((n * F).sum(2), 0, 1)
    D = a2 / (np.pi * (nh * nh * (a2 - 1) + 1) ** 2)
    f0 = .04 * (1 - T[..., None]) + C * T[..., None]
    out = C * (1 - T[..., None]) * diff[..., None] + f0 * (D * nl * fall * power * .8)[..., None] + f0 * (ambient * m['occ'])[..., None]
    return np.clip(out, 0, None)


def tone(c, gain=1.0):
    """Linear light to a picture of 8 bits."""
    return ((1 - np.exp(-np.asarray(c) * 1.5 * gain)) ** (1 / 2.2) * 255 + .5).astype(np.uint8)


def specimen():
    """Every stroke once, on one plate."""
    PAINT, STEEL, BRASS, DARK, HEMP, UNDER = range(6)
    mats = [dict(colour=(.62, .60, .54), rough=.42), dict(colour=(.36, .36, .37), rough=.42, metal=1), dict(colour=(.70, .48, .20), rough=.3, metal=1),
            dict(colour=(.012, .012, .012), rough=.9), dict(colour=(.36, .27, .16), rough=.9), dict(colour=(.17, .07, .045), rough=.75)]
    s = Sheet(1000, 640, 1.0, over=3)
    s.rect(10, 10, 990, 630, prof(('ovolo', 5, 5)), r=12, mat=PAINT).on(5)
    s.panel(30, 330, 230, 610, prof(('fillet', 3, 3), ('ovolo', 9, -8), ('fillet', 4, -2), ('ogee', 12, -5)))
    s.string(62, 362, 198, 578, 2.5, mat=UNDER, notch=12)
    s.panel(250, 330, 380, 610, prof(('bead', 6, 3), ('cavetto', 9, -6), ('flat', 5, 0), ('reverse', 14, 7)))
    s.louvre(400, 330, 540, 610, 9, mat=PAINT, dark=DARK)
    s.louvre(560, 460, 740, 610, 6, upright=True, mat=PAINT, dark=DARK)
    s.rect(560, 330, 740, 440, prof(('line', .8, 1.6)), mat=BRASS)
    s.grille(570, 340, 730, 430, 4, 9, rows=2, dark=DARK)
    s.disc(830, 530, 72, prof(('ovolo', 8, 8), ('flat', 3, 0), ('line', 2, -4)), mat=STEEL)
    s.pierced(770, 470, 890, 590, 3, 9, dark=DARK, inside=lambda x, y: math.hypot(x - 830, y - 530) < 54)
    s.row((770, 440), (965, 440), 48, lambda x, y: s.rivet(x, y, 14))
    s.row((770, 398), (965, 398), 48, lambda x, y: s.rivet(x, y, 14, 'pan'))
    s.row((775, 350), (960, 350), 46, lambda x, y: s.bolt(x, y))
    for i, y in enumerate((600, 570, 540, 510)):
        s.screw(930, y, 5 + i, mat=BRASS, sunk=i % 2 == 1)
    s.garland((40, 295), (330, 295), 60, 20).bow(400, 270, 100).husk(480, 305, 130, 30).rosette(550, 260, 36, 8)
    s.lap([(620, 180), (980, 180), (980, 310), (620, 310)], 10)
    s.row((640, 200), (960, 200), 40, lambda x, y: s.rivet(x, y, 11))
    x = np.linspace(40, 960, 90)
    s.rope(np.stack([x, 140 + 14 * np.sin(x / 60)], 1), 11, mat=HEMP)
    s.cable(np.stack([x, 95 + 10 * np.sin(x / 90)], 1), 7, mat=DARK, clips=7, clip_mat=BRASS)
    s.bead([(40, 58), (960, 58)], 5)
    s.bead([(480 + 420 * math.cos(a), 26 + 16 * math.sin(a)) for a in np.linspace(0, math.pi, 40)], 3)
    s.wet(.6).brush(.03).runs(9, [(40, 220, 330), (250, 380, 330)]).chips(.42, UNDER, only=[PAINT])
    s.soil(.6, dust=.15).hands(300, 470, 60).mottle()
    return s, s.maps(mats)


if __name__ == '__main__':
    import time
    from PIL import Image
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out', 'stage3')
    os.makedirs(out, exist_ok=True)
    specimen()                                  # numba compiles once
    a = time.time()
    s, m = specimen()
    print(f'{s.strokes} strokes, {s.H.shape[1]} x {s.H.shape[0]} drawn, {time.time() - a:.1f}s')
    rows = [((m['normal'] * .5 + .5) * 255).astype(np.uint8), tone(light(m, 1.0, (-300, 900, 800), grey=True)), tone(light(m, 1.0, (-300, 900, 800)))]
    Image.fromarray(np.vstack(rows)).save(os.path.join(out, 'relief-strokes.png'))
