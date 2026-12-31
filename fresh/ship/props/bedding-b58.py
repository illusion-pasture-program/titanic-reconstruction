"""Mesh and drawn sheets of the bedding of B-58.

    python fresh/ship/props/bedding-b58/sew.py      sews, fills and lays it (minutes)
    python fresh/ship/props/bedding-b58.py          writes the meshes, _bedding-b58.json

draw() gives the sheets. Both take the same surface: the sewn cloth, smoothed by
BROAD, is what the triangles follow, in all three forms; what is finer than that
is on the sheet. So near, plain and far agree with one sheet.
"""
import json
import math
import os

import numpy as np
from scipy.ndimage import gaussian_filter, gaussian_filter1d, map_coordinates

HERE = os.path.dirname(os.path.abspath(__file__))
FORMS = 'sewn 7'    # change this when sew.py has been run again: the sheet is drawn anew then
BROAD = .0065           # m
PX = 1.59               # mm to a pixel of the sheets
# Linear light. From the store: linen-white, silk-plain.
LINEN = (.760, .740, .690)
VALANCE = (.530, .390, .240)
# H1728 has the quilt at .13 of the sheet's light and the valance at .33. Both of silk-plain gave .29
# and .30 in our room, so the quilt is a darker silk and not the same one seen aslant; so dyed it gives .11 to .15. Depth from
# the plate, hue not: no source names one, and the plate was all but blind to red.
EIDER = (.280, .206, .127)


def unit(a):
    return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)


def forms():
    return np.load(os.path.join(HERE, 'bedding-b58', 'forms.npz'))


# --- stuffed things: two sheets joined at the rim -------------------------------------
class Stuffed:
    """Rows i run from the foot to the head, j from the room side to the wall."""
    PAD = 14

    def __init__(self, a, b, long, wide):
        self.long, self.wide = long, wide
        n, m = a.shape[:2]
        self.h = (long / (n - 1), wide / (m - 1))
        self.raw = [self.round(a.astype(float), b.astype(float)), self.round(b.astype(float), a.astype(float))]
        s = (BROAD / self.h[0], BROAD / self.h[1], 0)
        self.base = [gaussian_filter(q, s) for q in self.raw]

    def round(self, a, b):
        """One sheet with the other folded out beyond the rim, so nothing ends there."""
        k = self.PAD
        n, m = a.shape[:2]
        i, j = np.arange(-k, n + k), np.arange(-k, m + k)
        fi, fj = np.where(i < 0, -i, np.where(i >= n, 2 * n - 2 - i, i)), np.where(j < 0, -j, np.where(j >= m, 2 * m - 2 - j, j))
        out = (i < 0) | (i >= n)
        I, J = np.ix_(fi, fj)
        far = out[:, None] ^ ((j < 0) | (j >= m))[None, :]
        return np.where(far[..., None], b[I, J], a[I, J])

    def normals(self, q, side):
        n = unit(np.cross(np.gradient(q, axis=0), np.gradient(q, axis=1)))       # up, on the upper sheet
        return n if side == 0 else -n

    def at(self, field, u, v):
        """Values of a field at cloth coordinates in m."""
        c = np.stack([np.ravel(u) / self.h[0] + self.PAD, np.ravel(v) / self.h[1] + self.PAD])
        return np.stack([map_coordinates(field[..., k], c, order=1) for k in range(field.shape[-1])], -1).reshape(np.shape(u) + (field.shape[-1],))

    def patch(self, side, us, vs):
        """A grid of triangles on one sheet. Place on the drawn sheet in mm: from the
        wall to the room, and up toward the head; the under sheet shows the upper one's."""
        U, V = np.meshgrid(us, vs, indexing='ij')
        P = self.at(self.base[side], U, V)
        N = unit(self.at(self.normals(self.base[side], side), U, V))
        N[np.linalg.norm(N, axis=-1) < .9] = [0, 0, 1 - 2 * side]        # the very corner has no direction of its own
        uv = np.stack([(self.wide - V) * 1000, U * 1000], -1)
        return grid(P, N, uv, flip=side == 1)

    def sheet(self, colour, rough, fine_=None):
        """What is finer than the base, as slopes in the page's own frame."""
        w, h = round(self.wide * 1000 / PX), round(self.long * 1000 / PX)
        V, U = np.meshgrid(self.wide - (np.arange(w) + .5) * self.wide / w, self.long - (np.arange(h) + .5) * self.long / h)
        fine, base = self.raw[0], self.base[0]
        soft = gaussian_filter(fine, (.45, .45, 0))
        nf, nb = unit(self.at(self.normals(soft, 0), U, V)), unit(self.at(self.normals(base, 0), U, V))
        du, dv = unit(self.at(np.gradient(base, axis=0), U, V)), -unit(self.at(np.gradient(base, axis=1), U, V))   # up the sheet, across it
        # The page takes for its axes the ways in which the coordinates grow fastest.
        T, B = unit(dv - (dv * du).sum(-1, keepdims=True) * du), unit(du - (du * dv).sum(-1, keepdims=True) * dv)
        d, e, s = (nf * T).sum(-1), (nf * B).sum(-1), (T * B).sum(-1)
        k = np.maximum(1 - s * s, .2)
        x, y = (d - s * e) / k, (e - s * d) / k
        if fine_ is not None:
            gy, gx = np.gradient(fine_(U, V), PX)
            x, y = x - gx, y + gy
        # Hollows: how far a place lies under what is round it.
        up = ((fine - base) * self.normals(base, 0)).sum(-1)
        wide = sum(np.maximum(0, gaussian_filter(up, r / self.h[0]) - up) / r for r in (.004, .009)) / 2
        far = gaussian_filter(base, (.03 / self.h[0], .03 / self.h[1], 0))
        deep = np.maximum(0, -((base - far) * self.normals(base, 0)).sum(-1)) / .03
        occ = np.clip(1 - 2.6 * wide - .9 * deep, .25, 1)
        return Drawn(self.wide * 1000, self.long * 1000, x, y, self.at(occ[..., None], U, V)[..., 0], colour, rough)


class Drawn:
    """A finished piece for props.py."""
    over = 1

    def __init__(self, w, h, x, y, occ, colour, rough, tone=None):
        self.px, self.w, self.h = w / x.shape[1], w, h
        l = np.hypot(x, y)
        k = np.minimum(1, .93 / np.maximum(l, 1e-6))
        x, y = x * k, y * k
        n = np.dstack([x, y, np.sqrt(np.maximum(0, 1 - x * x - y * y))])
        c = np.broadcast_to(np.float64(colour), n.shape).copy()
        if tone is not None:
            c *= tone[..., None]
        self.m = dict(colour=c, normal=n, rough=np.full(occ.shape, rough), metal=np.zeros(occ.shape), occ=occ)

    def maps(self, mats=None, dark=0):
        return self.m


def grid(P, N, uv, flip=False):
    n, m = P.shape[:2]
    k = np.arange(n * m).reshape(n, m)
    a, b, c, d = (q.ravel() for q in (k[:-1, :-1], k[:-1, 1:], k[1:, 1:], k[1:, :-1]))
    f = np.concatenate([np.stack([a, c, b], 1), np.stack([a, d, c], 1)]) if flip else np.concatenate([np.stack([a, b, c], 1), np.stack([a, c, d], 1)])
    return P.reshape(-1, 3), N.reshape(-1, 3), uv.reshape(-1, 2), f


def join(*parts):
    P, N, U, F, at = [], [], [], [], 0
    for p, n, u, f in parts:
        P.append(p), N.append(n), U.append(u), F.append(f + at)
        at += len(p)
    P, N, U, F = map(np.concatenate, (P, N, U, F))
    g = np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1)
    # Every triangle must face the way its corners say.
    face = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    turn = (face * N[F].sum(1)).sum(1) < 0
    F[turn] = F[turn][:, [0, 2, 1]]
    F = F[g > 1e-9]
    return dict(v=np.round(P * 1000, 1).ravel().tolist(), n=np.round(N, 3).ravel().tolist(), uv=np.round(U, 1).ravel().tolist(), f=F.ravel().tolist())


def lines(length, step, keep=(), rim=(.004, .013)):
    """Where the rows of points lie: close at the rim, on every seam, else `step` apart."""
    fixed = sorted({0., length, *keep})
    out = []
    for a, b in zip(fixed[:-1], fixed[1:]):
        n = max(1, round((b - a) / step))
        out += [a + (b - a) * t / n for t in range(n)]
    out.append(length)
    edge = [r for r in rim if r < step * .8]
    return np.array(sorted(set(out) | set(edge) | {length - r for r in edge}))


BANDS_NEAR, BANDS = (.100, .255), (.130, .285)
QL, QW, PL, PB = 1.47, 1.190, .505, .690


def puckers(U, V):
    """Small creases that stand square on every seam and die out within some 5 cm: H1728
    has them in both frames, finer than the sewn cloth can fold. Height in mm; their
    direction and reach from the plate, each single one made up."""
    def cloth(across, along, seed):
        a = gaussian_filter(np.random.default_rng(seed).standard_normal(U.shape), (across / PX, along / PX))
        return a / a.std()
    d = lambda t, seams: np.min([np.abs(t - s) for s in seams], 0) * 1000
    side = np.exp(-d(V, [0, *BANDS_NEAR, *(QW - b for b in BANDS), QW]) / 30)      # these seams run up the sheet
    ends = np.exp(-d(U, [0, *BANDS, *(QL - b for b in BANDS), QL]) / 30)
    some = lambda seed: np.clip(.7 + .5 * cloth(60, 60, seed), 0, 1.6)
    return .42 * side * some(1) * cloth(2.6, 13, 2) + .42 * ends * some(3) * cloth(13, 2.6, 4) + .10 * cloth(9, 5, 5)


def quilt_of(f):
    """The sewn quilt; its near edge, where no board holds it, lifted by hand: as sewn it
    hung 3 cm lower than H1728 has it."""
    ease = lambda q: np.clip(q, 0, 1) ** 2 * (3 - 2 * np.clip(q, 0, 1))
    out = []
    for q in (f['quilt_a'], f['quilt_b']):
        q = q.astype(float)
        q[..., 2] += .030 * ease((q[..., 1] - .44) / .14) * ease((q[..., 0] + .10) / .25)
        out.append(q)
    return Stuffed(*out, QL, QW)


def quilt_mesh(q, step, rim):
    us = lines(QL, step, [*BANDS, *(QL - b for b in BANDS)], rim)
    vs = lines(QW, step, [*BANDS_NEAR, *(QW - b for b in BANDS)], rim)
    first = lambda a, most: a[a <= most]
    under = [q.patch(1, us, first(vs, .101)), q.patch(1, first(us, .05), vs[vs >= first(vs, .101)[-1]]), q.patch(1, us[us >= QL - .05], vs[vs >= first(vs, .101)[-1]])]
    return join(q.patch(0, us, vs), *under)


def pillow_mesh(q, step, rim, low):
    us, vs = lines(PL, step, (), rim), lines(PB, step, (), rim)
    half = us[us <= (.13 if low else .27)]           # the under side shows at the front only
    return join(q.patch(0, us, vs), q.patch(1, half, vs))


# --- the valance --------------------------------------------------------------------------
# Pleats: the edges of its flat faces, read in H1728 with the picture laid flat on the plane
# y .600. Each edge at three heights, in 1.25 mm from x .970 toward the head: at the top, at
# half height, at the carpet. After the eighteenth the armchair hides it: they go on alike.
PLEATS = [(30, 30, 12), (97, 99, 90), (163, 160, 157), (235, 236, 243), (303, 303, 297), (372, 372, 368), (447, 445, 445), (517, 517, 510), (587, 587, 585), (650, 652, 660), (728, 735, 740), (797, 797, 790), (865, 874, 880), (948, 945, 940), (1027, 1020, 1010), (1092, 1096, 1102), (1160, 1166, 1172), (1232, 1236, 1238)]
TOPLINE = [(.95, .519), (.74, .497), (.54, .481), (.11, .483), (.03, .481), (.02, .4685), (-.95, .4685)]   # its upper edge: H1728, then under the board, .470
FLARE = [(.95, .012), (.60, .030), (.10, .055), (-.32, .070), (-.60, .045), (-.95, .020)]    # how far the hem stands out: see the page
# It hangs before the side iron of the bed, whose face is at .5958 from .415 to .453, sockets to .599.
HANG, HEM, END, CLEAR = .6030, .010, -.945, .5995


def valance_edges():
    rng = np.random.default_rng(12)
    e = [[.970 - p * .00125 for p in row] for row in PLEATS]
    while e[-1][0] - .0875 > END + .03:
        a = e[-1][0] - .0875 + rng.normal(0, .003)
        e.append([a, a + rng.normal(0, .005), a + rng.normal(0, .010)])
    e.append([END, END - .000, END - .004])
    return np.array(e)


def curve(e, t):
    """Edge of a pleat at height t, 0 the carpet, 1 the top; through its three points."""
    return e[..., 2] * (1 - t) * (1 - 2 * t) + e[..., 1] * 4 * t * (1 - t) + e[..., 0] * t * (2 * t - 1)


def valance_mesh(rows, cols, far=False, out=1):
    """Flat faces some 87 mm broad, and between two of them the cloth goes in: a slit at
    the top, open at the foot. In the hollow the hem hangs a little higher."""
    rng = np.random.default_rng(5)
    e, t = valance_edges(), np.r_[np.linspace(0, 1, rows) ** .9 * .95, 1.]
    K = len(e) - 1
    bulge, lean, hem = rng.uniform(.003, .010, K), rng.uniform(-.006, .006, K), rng.uniform(0, .006, K)
    gap = rng.uniform(.005, .024, K + 1)
    slit = rng.uniform(.0015, .004, K + 1)
    stand, out = out, []
    xs = lambda k: curve(e[k], t)
    top = lambda x: np.interp(-x, [-a for a, _ in TOPLINE], [b for _, b in TOPLINE])
    flare = lambda x, s: stand * np.interp(-x, [-a for a, _ in FLARE], [b for _, b in FLARE]) * (1 - s) ** 1.35
    uv = lambda X, S: np.stack([(.955 - X) * 1000, S * 510 + 2], -1)

    def strip(X, Y, S, lift):
        Z = HEM + lift + (top(X) - HEM - lift) * S
        # Nothing goes back into the iron; above it, where no board stands, the edge is drawn in to the mattress.
        Y = np.where(S > .74, np.maximum(Y, CLEAR), Y)
        P = np.stack([X, Y, Z], -1)
        n = unit(np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0)))       # before it is drawn in: that turn is too small to shine
        P[..., 1] -= .021 * np.clip((S - .95) / .05, 0, 1) * (X > .025)
        n *= np.sign(n[..., 1:2].mean())
        out.append(grid(P, n, uv(X, S)))
        return P
    S = lambda m: np.repeat(t[:, None], m, 1)
    if far:
        X = np.stack([curve(e[k // 2] * (1 - (k % 2) / 2) + e[min(K, k // 2 + 1)] * (k % 2) / 2, t) for k in range(2 * K + 1)], 1)
        Y = HANG + flare(X, S(X.shape[1])) + np.where(np.arange(X.shape[1]) % 2, .004, -.006)[None, :]
        strip(X, Y, S(X.shape[1]), .0)
        return join(*out)
    for k in range(K):
        open_l, open_r = slit[k] + (gap[k] - slit[k]) * (1 - t) ** 1.5, slit[k + 1] + (gap[k + 1] - slit[k + 1]) * (1 - t) ** 1.5
        L, R = xs(k) - (open_l / 2 if k else 0), xs(k + 1) + (open_r / 2 if k < K - 1 else 0)
        q = np.array([0, .05, .2, .5, .8, .95, 1.]) if cols == 6 else np.array([0, .1, .5, .9, 1.]) if cols == 4 else np.linspace(0, 1, cols + 1)
        X = L[:, None] + (R - L)[:, None] * q
        edge = np.minimum(q, 1 - q) * .087
        fall = -.006 * np.clip(1 - edge / .009, 0, 1) ** 2
        round_ = 4 * q * (1 - q)
        s = S(len(q))
        Y = HANG + flare(X, s) + fall + round_ * bulge[k] * (.35 + .65 * (1 - s) + .5 * np.sin(np.pi * s) * lean[k] / .006) + lean[k] * (q - .5) * 2 * (1 - s)
        face = strip(X, Y, s, hem[k])
        if k < K - 1:
            # The hollow: from this edge in, along the back, and out to the next.
            L2 = xs(k + 1) - open_r / 2
            deep = .010 + .010 * (1 - t)
            back = HANG + flare(xs(k + 1), t) - .006 - deep
            y0 = face[:, -1, 1]
            X = np.stack([R, R - .1 * open_r, L2 + .1 * open_r, L2], 1)
            Y = np.stack([y0, back, back, y0], 1)
            strip(X, Y, S(4), .008)
    return join(*out)


def inner_mesh(out):
    """The back of a valance, seen from under the bed: one plain sheet facing in.
    At the wall it cannot stand out: the wall of the room is at .606."""
    m = valance_mesh(3, 0, far=True, out=out)
    v, n = np.array(m['v']).reshape(-1, 3), np.array(m['n']).reshape(-1, 3)
    v[:, 1] -= 3
    f = np.array(m['f']).reshape(-1, 3)[:, [0, 2, 1]]
    return dict(v=np.round(v, 1).ravel().tolist(), n=(-n).ravel().tolist(), uv=m['uv'], f=f.ravel().tolist())


# Creases of the valance, read in the same flat picture: points in its pixels (x as above,
# y down from z .70), breadth in mm, height in mm: + a ridge, - a fold that goes in.
CREASES = [
    ([(76, 180), (86, 215), (97, 243), (99, 262)], 13, -5), ([(84, 178), (100, 205), (101, 235)], 12, 4), ([(70, 300), (84, 345), (97, 380)], 14, -4), ([(62, 280), (76, 330), (92, 390)], 13, 3.5),
    ([(101, 268), (122, 262), (146, 243), (160, 205)], 13, -4.5), ([(106, 254), (128, 246), (148, 222)], 12, 4), ([(104, 385), (118, 372), (130, 330)], 13, -3), ([(140, 250), (138, 330), (142, 470)], 15, 3),
    ([(216, 190), (214, 270), (206, 360), (203, 400)], 16, -3.5), ([(226, 230), (222, 330), (212, 430)], 14, 3), ([(275, 185), (278, 300), (272, 420)], 15, -3), ([(290, 210), (298, 260), (300, 330)], 11, 4),
    ([(330, 190), (332, 330), (330, 500)], 14, 2.5), ([(352, 200), (360, 260), (366, 340)], 12, -3), ([(385, 180), (388, 330), (384, 480)], 12, -2.5), ([(415, 190), (420, 330), (425, 440), (412, 520)], 18, 3),
    ([(436, 330), (432, 400), (405, 470)], 14, -4), ([(484, 270), (494, 235), (496, 200)], 14, 4), ([(470, 330), (486, 290), (504, 250)], 14, -4), ([(480, 400), (498, 430), (508, 500)], 14, -3.5),
    ([(540, 200), (545, 330), (556, 430), (574, 450)], 14, 2.5), ([(560, 480), (570, 440), (578, 400)], 12, -3), ([(612, 200), (628, 300), (640, 400)], 17, 3.5), ([(600, 360), (622, 372), (642, 366)], 12, -2.5),
    ([(690, 200), (694, 330), (690, 520)], 13, 2.5), ([(708, 190), (712, 320), (716, 520)], 11, -3), ([(752, 200), (758, 330), (752, 500)], 15, 3), ([(778, 200), (772, 330), (764, 460)], 10, -4), ([(820, 220), (826, 330), (846, 450), (850, 520)], 14, 3),
    ([(842, 440), (852, 470), (846, 530)], 10, -4), ([(884, 200), (908, 270), (930, 350)], 18, 4), ([(904, 200), (926, 260), (940, 330)], 14, -4), ([(888, 310), (900, 380), (920, 470)], 15, -3.5),
    ([(955, 230), (975, 212), (1010, 206)], 13, -4), ([(960, 252), (985, 240), (1015, 250)], 14, 3.5), ([(960, 320), (985, 330), (1012, 320)], 14, -3), ([(975, 350), (990, 400), (1000, 450)], 18, 3)]


def valance_sheet():
    w, h = 1904., 514.
    n, m = round(h / PX), round(w / PX)
    H = np.zeros((n, m))
    Y, X = np.mgrid[0:n, 0:m]
    x, z = (X + .5) * PX, h - (Y + .5) * PX
    rng = np.random.default_rng(1912)
    # Along the hidden rest the read creases come again, turned about and moved.
    all_ = [(np.float64(p) * 1.25 - [15, 0], b, k) for p, b, k in CREASES]
    seen = 1030 * 1.25 - 15
    for p, b, k in list(all_):
        q = p.copy()
        q[:, 0] = 2 * seen - q[:, 0] + rng.normal(0, 12)
        if q[:, 0].max() < w - 20 and p[:, 0].max() < seen - 170:       # not the nearest: a crease beside its own mirror shows
            all_.append((q, b * rng.uniform(.8, 1.2), k * rng.uniform(.7, 1.1)))
    for p, b, k in all_:
        p = np.stack([p[:, 0], (690 - p[:, 1]) * 510 / 472 + 2], 1)          # height above the hem, by the usual length of the cloth
        best, r = np.full(H.shape, 1e9), np.ones(H.shape)
        L = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
        for i in range(len(p) - 1):
            a, d = p[i], p[i + 1] - p[i]
            f = np.clip(((x - a[0]) * d[0] + (z - a[1]) * d[1]) / (d @ d), 0, 1)
            dist = np.hypot(x - a[0] - f * d[0], z - a[1] - f * d[1])
            s = (L[i] + f * (L[i + 1] - L[i])) / L[-1]
            near = dist < best
            best, r = np.where(near, dist, best), np.where(near, np.sin(np.pi * np.clip(s * .86 + .07, 0, 1)), r)
        H += k * .75 * r * np.exp(-(best / (b * .55)) ** 2)
    # Cloth that has hung a few days: long soft folds, less at the top where it is drawn up.
    s = lambda a, b, seed: (lambda q: q / q.std())(gaussian_filter(np.random.default_rng(seed).standard_normal((n, m)), (a / PX, b / PX)))
    # Narrower and longer than this they look like the grain of planks.
    H += .60 * s(42, 11, 1) * (.4 + .6 * np.minimum(1, (h - z) / 200)) + .22 * s(16, 7, 2)
    H += .5 * s(10, 3.2, 3) * np.exp(-(h - z) / 28.)                             # gathered under its band
    H -= .5 * np.exp(-((z - 27) / 1.6) ** 2)                                       # stitches of the hem
    H = gaussian_filter(H, .7)
    gy, gx = np.gradient(H, PX)
    k = 1 / np.sqrt(1 + gx ** 2 + gy ** 2)
    occ = np.clip(1 - .16 * sum(np.maximum(0, gaussian_filter(H, q) - H) for q in (4, 9)), .4, 1)
    # Between two pleats it is dark, H1728: the hollow is too narrow for the light of the corners to say so.
    t = np.clip(z / 510, 0, 1)
    for e in valance_edges()[1:-1]:
        reach = 1.5 + 8 * (1 - t) ** 1.5
        occ = np.minimum(occ, .38 + .62 * np.clip((np.abs(x - (.955 - curve(e, t)) * 1000) - reach) / 5, 0, 1))
    return Drawn(w, h, -gx * k, gy * k, occ, VALANCE, .50)


def draw():
    f = forms()
    q = quilt_of(f)
    a, b = (Stuffed(f[f'pillow{k}_a'], f[f'pillow{k}_b'], PL, PB) for k in (2, 3))
    return {'quilt': (q.sheet(EIDER, .38, puckers), None), 'pillow-wall': (a.sheet(LINEN, .92), None), 'pillow-room': (b.sheet(LINEN, .92), None), 'valance': (valance_sheet(), None)}


def meshes():
    f = forms()
    q, P = quilt_of(f), [Stuffed(f[f'pillow{k}_a'], f[f'pillow{k}_b'], PL, PB) for k in range(4)]
    out = {}
    for form, sq, sp, sl, rim, rows, cols in (('plain', .0262, .030, .040, (.006,), 7, 4), ('near', .0145, .0165, .022, (.003, .009), 16, 6), ('far', .060, .075, .100, (), 3, 0)):
        out[form] = {'quilt': quilt_mesh(q, sq, rim), 'valance': valance_mesh(rows, cols, far=form == 'far'), **{f'pillow{k}': pillow_mesh(P[k], sl if k < 2 else sp, rim, k < 2) for k in range(4)}}
        print(form, {k: len(v['f']) // 3 for k, v in out[form].items()}, sum(len(v['f']) // 3 for v in out[form].values()))
    out['back'], out['wall'] = inner_mesh(1), inner_mesh(0)
    return out


if __name__ == '__main__':
    with open(os.path.join(HERE, '_bedding-b58.json'), 'w') as f:
        json.dump(meshes(), f, separators=(',', ':'))
