"""The drawing for a thing carved in the round: see _carve.mjs, which says how
the whole goes. In ship/props/<name>.py:

    from _carve import carved, OAK
    def draw():
        return carved('<name>', OAK)

It lets node put down the fine surface at every pixel (sample), and works out

  normal  the true direction of the carving, in the frame the page builds from
          the base form. So the picture and any low mesh together give the
          light of the fine surface
  occ     how much more closed in a spot is than the 5 mm around it, from depth
          pictures of all pieces from 160 sides. Wider hollows are left to the
          light baked into the mesh. In the mean .85 or more for each piece
  colour  the store's own oak, laid through the block by the place in it and not
          by the sheet: the grain runs up through leaf, scroll and scale alike,
          and shows as dots where a leaf head turns it end on
"""
import json
import math
import os
import subprocess
import tempfile

import numba as nb
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))


def lab(L, a, b):
    """Linear red, green, blue of a colour, as in palette/store.mjs."""
    y = (L + 16) / 116
    X, Y, Z = (t ** 3 if t > 6 / 29 else (t - 16 / 116) / 7.787 for t in (y + a / 500, y, y - b / 200))
    X, Z = X * .95047, Z * 1.08883
    return np.array([3.2406 * X - 1.5372 * Y - .4986 * Z, -.9689 * X + 1.8758 * Y + .0415 * Z, .0557 * X - .2040 * Y + 1.0570 * Z])


# store/oak-carved: the colour of plain oak, 1 to 1 (propmaster, board #1557).
OAK = dict(colour=lab(43, 10, 26), rough=.484, tool=.035)


def left_out(k, mm=5.0):
    """What of the hollows a low mesh leaves out. The light baked into the points
    of the mesh knows every hollow wider than its triangles; put into the drawing
    as well it would count twice. So: how much more closed in a spot is than the
    neighbourhood of `mm` around it."""
    from scipy.ndimage import gaussian_filter
    o = np.clip(k['open'], .02, 1)
    return np.clip(o / np.maximum(gaussian_filter(o, mm / k['px'], mode='nearest'), .02), 0, 1)


@nb.njit(cache=False)
def _hash(i, j, k):
    h = (i * 374761393 + j * 668265263 + k * 2147483647) & 0xffffffff
    h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff
    return ((h ^ (h >> 16)) & 0xffff) / 65535.0


@nb.njit(parallel=True, cache=False)
def noise(P, sx, sy, sz, seed):
    """Smooth noise of 0 to 1 at places in space, stretched along the axes."""
    n = P.shape[0]
    out = np.empty(n, np.float32)
    for q in nb.prange(n):
        x, y, z = P[q, 0] / sx + 500.5, P[q, 1] / sy + 500.5, P[q, 2] / sz + 500.5 + seed * 17
        i, j, k = int(x), int(y), int(z)
        a, b, c = x - i, y - j, z - k
        a, b, c = a * a * (3 - 2 * a), b * b * (3 - 2 * b), c * c * (3 - 2 * c)
        v = 0.0
        for d in range(8):
            u, w, t = d & 1, (d >> 1) & 1, d >> 2
            v += (a if u else 1 - a) * (b if w else 1 - b) * (c if t else 1 - c) * _hash(i + u, j + w, k + t + seed * 101)
        out[q] = v
    return out


@nb.njit(cache=False)
def _splat(D, A, nu, nv, R, o, s):
    """Nearest depth of one grid of points, as triangles, seen along one side."""
    n = D.shape[0]
    X = np.empty((nv, nu), np.float32)
    Y = np.empty((nv, nu), np.float32)
    Z = np.empty((nv, nu), np.float32)
    for j in range(nv):
        for i in range(nu):
            p = A[j * nu + i]
            X[j, i] = (R[0, 0] * p[0] + R[0, 1] * p[1] + R[0, 2] * p[2] - o[0]) * s
            Y[j, i] = (R[1, 0] * p[0] + R[1, 1] * p[1] + R[1, 2] * p[2] - o[1]) * s
            Z[j, i] = R[2, 0] * p[0] + R[2, 1] * p[1] + R[2, 2] * p[2]
    for j in range(nv - 1):
        for i in range(nu - 1):
            for h in range(2):
                a, b = (j, i), (j + 1, i + 1)
                c = (j, i + 1) if h else (j + 1, i)
                x0, y0, z0, x1, y1, z1, x2, y2, z2 = X[a], Y[a], Z[a], X[b], Y[b], Z[b], X[c], Y[c], Z[c]
                d = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
                if abs(d) < 1e-6:
                    continue
                for y in range(max(0, int(math.ceil(min(y0, y1, y2)))), min(n - 1, int(math.floor(max(y0, y1, y2)))) + 1):
                    for x in range(max(0, int(math.ceil(min(x0, x1, x2)))), min(n - 1, int(math.floor(max(x0, x1, x2)))) + 1):
                        u = ((x - x0) * (y2 - y0) - (x2 - x0) * (y - y0)) / d
                        v = ((x1 - x0) * (y - y0) - (x - x0) * (y1 - y0)) / d
                        if u >= -1e-4 and v >= -1e-4 and u + v <= 1.0001:
                            z = z0 + u * (z1 - z0) + v * (z2 - z0)
                            if z > D[y, x]:
                                D[y, x] = z


@nb.njit(parallel=True, cache=False)
def _look(S, W, D, P, M, R, o, s, near, far):
    n = D.shape[0]
    d0, d1, d2 = R[2, 0], R[2, 1], R[2, 2]
    for q in nb.prange(P.shape[0]):
        c = M[q, 0] * d0 + M[q, 1] * d1 + M[q, 2] * d2
        if c <= .02:
            continue
        x, y, z = P[q, 0] + M[q, 0] * .5, P[q, 1] + M[q, 1] * .5, P[q, 2] + M[q, 2] * .5
        a = (R[0, 0] * x + R[0, 1] * y + R[0, 2] * z - o[0]) * s
        b = (R[1, 0] * x + R[1, 1] * y + R[1, 2] * z - o[1]) * s
        i, j = min(n - 2, max(0, int(a))), min(n - 2, max(0, int(b)))
        a, b = a - i, b - j
        e = d0 * x + d1 * y + d2 * z + .55 + .5 * math.sqrt(max(0, 1 - c * c)) / max(c, .25)
        v = 0.0
        for k in range(4):
            u, w = k & 1, k >> 1
            g = D[j + w, i + u] - e
            t = 1.0 if g <= 0 else min(1.0, max(0.0, (g - near) / (far - near)))
            v += (a if u else 1 - a) * (b if w else 1 - b) * t
        S[q] += c * v
        W[q] += c


def unit(a):
    return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)


def closed_in(pieces, sides=160, size=640, near=14.0, far=48.0):
    """How open to the light every pixel is, 0 to 1."""
    grids, half = [], 2
    for k in pieces:
        if k['name'] == 'bead':
            step = 2
        else:
            step = half
        a = k['P'][::step, ::step]
        for t in k['turns']:
            c, s = math.cos(math.radians(t)), math.sin(math.radians(t))
            g = np.stack([a[..., 0] * c - a[..., 1] * s, a[..., 0] * s + a[..., 1] * c, a[..., 2]], -1)
            grids.append((g.reshape(-1, 3).astype(np.float32), g.shape[1], g.shape[0]))
    everything = np.concatenate([g[0] for g in grids])
    mid = (everything.min(0) + everything.max(0)) / 2
    reach = float(np.linalg.norm(everything - mid, axis=1).max()) + 2
    P = np.concatenate([k['P'].reshape(-1, 3) for k in pieces]).astype(np.float32)
    M = np.concatenate([k['M'].reshape(-1, 3) for k in pieces]).astype(np.float32)
    S, W, s = np.zeros(len(P), np.float32), np.zeros(len(P), np.float32), (size - 1) / (2 * reach)
    for i in range(sides):
        z = 1 - 2 * (i + .5) / sides
        r, a = math.sqrt(1 - z * z), i * 2.399963
        d = np.array([r * math.cos(a), r * math.sin(a), z])
        u = unit(np.cross([0, 0, 1.0] if abs(z) < .9 else [1.0, 0, 0], d))
        R = np.array([u, np.cross(d, u), d], np.float32)
        o = np.array([R[0] @ mid - reach, R[1] @ mid - reach], np.float32)
        D = np.full((size, size), -1e9, np.float32)
        for g, nu, nv in grids:
            _splat(D, g, nu, nv, R, o, s)
        _look(S, W, D, P, M, R, o, s, near, far)
    out, at = S / np.maximum(W, 1e-6), 0
    for k in pieces:
        n = k['P'].shape[0] * k['P'].shape[1]
        k['open'] = out[at:at + n].reshape(k['P'].shape[:2])
        at += n


class Sheet:
    over = 1

    def __init__(self, px, maps):
        self.px, self._maps = px, maps

    def maps(self, mats=None, dark=0):
        return self._maps


def grain(P, M, wood):
    """Colour and gloss of the wood at places P (mm) with faces M: the store's own
    oak, laid through the block. Its figure stands upright, seen from the front on
    faces that look along x and from the side on those along y; where the wood is
    cut across, its pores show as dots."""
    from _relief import oak
    stuff, p = oak(tuple(wood['colour']), wood['rough']), P.reshape(-1, 3).astype(np.float32)
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    # A board is not a prism: what lies deeper is a little further on in the figure.
    (a, ra), (b, rb) = stuff(y + .35 * x, z), stuff(x + .35 * y + 410, z)
    w = np.abs(M) ** 5
    s = w[..., :1] + w[..., 1:2] + 1e-6
    c, r = (a * w[..., :1] + b * w[..., 1:2]) / s, (ra * w[..., 0] + rb * w[..., 1]) / s[..., 0]
    dots = np.clip((noise(p, .5, .5, 14, 4) - .55) * 4, 0, 1).reshape(P.shape[:2]) * (.4 + .6 * (noise(p, 1.6, 40, 200, 3) > .5).reshape(P.shape[:2]))
    end = np.clip((np.abs(M[..., 2]) - .72) / .2, 0, 1)
    across = wood['colour'] * (.98 - .34 * dots)[..., None]
    return c * (1 - end)[..., None] + across * end[..., None], r * (1 - end) + wood['rough'] * 1.06 * end


def carved(name, wood=OAK, sides=160):
    f = os.path.join(tempfile.gettempdir(), f'carve-{name}-{os.getpid()}.bin')
    r = subprocess.run(['node', os.path.join(HERE, '_carve.mjs'), 'sample', name, f], capture_output=True, text=True, stdin=subprocess.DEVNULL)
    if r.returncode:
        raise RuntimeError(r.stderr or r.stdout)
    try:
        a = np.fromfile(f, np.float32)
        with open(f + '.json') as t:
            pieces = json.load(t)
    finally:
        for q in (f, f + '.json'):
            if os.path.exists(q):
                os.remove(q)
    for k in pieces:
        n = k['nu'] * k['nv'] * 3
        k['P'], k['N'], k['B'] = (a[k['at'] + i * n:k['at'] + (i + 1) * n].reshape(k['nv'], k['nu'], 3).astype(np.float64) for i in range(3))
        way = -1 if k['flip'] else 1
        k['M'] = unit(way * np.cross(np.gradient(k['P'], axis=1), np.gradient(k['P'], axis=0)))
    closed_in(pieces, sides)
    out = {}
    for k in pieces:
        if not k['seen']:
            continue
        P, N, M = k['P'], k['N'], k['M']
        # Marks of the gouge that polish has not quite taken away.
        q = P.reshape(-1, 3).astype(np.float32)
        d = np.stack([noise(q, 2.6, 2.6, 6, 11 + i) - .5 for i in range(3)], 1).reshape(P.shape) * 2 * wood['tool']
        M = unit(M + d)
        gu, gv = np.gradient(k['B'], axis=1), np.gradient(k['B'], axis=0)
        s = np.sign((np.cross(gu, gv) * N).sum(-1, keepdims=True))
        T, B = unit(np.cross(gv, N) * s), unit(np.cross(N, gu) * s)
        tb, nt, nb_, c = (T * B).sum(-1), (M * T).sum(-1), (M * B).sum(-1), np.maximum((M * N).sum(-1), .06)
        det = np.maximum(1 - tb * tb, 1e-3)
        x, y = (nt - tb * nb_) / det, (nb_ - tb * nt) / det
        l = np.sqrt(x * x + y * y + c * c)
        colour, rough = grain(P, k['M'], wood)
        occ = left_out(k)
        print(f"{name} {k['name']}: hollows {occ.mean():.2f} in the mean, darkest tenth {np.percentile(occ, 10):.2f}")
        # The wall of a cut that a low mesh shows from behind, as it were, would
        # shine like a mirror seen aslant: no slope beyond 70 degrees, and dull.
        steep = np.clip((.62 - c / l) / .3, 0, 1)
        rough = np.clip(rough * (1 + .10 * (1 - occ)) + .30 * steep, .1, 1)
        side = np.sqrt(x * x + y * y)
        x, y, c = np.where(side > 2.75 * c, x * 2.75 * c / np.maximum(side, 1e-6), x), np.where(side > 2.75 * c, y * 2.75 * c / np.maximum(side, 1e-6), y), c
        l = np.sqrt(x * x + y * y + c * c)
        maps = dict(colour=colour, rough=rough, normal=np.stack([x / l, y / l, c / l], -1), occ=occ, metal=np.zeros_like(occ))
        out[k['name']] = (Sheet(k['px'], {a: b[::-1].astype(np.float32) for a, b in maps.items()}), None)
    return out
