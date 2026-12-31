"""Carved relief on a ground, from pictures of height and slope to a light mesh
and the layer that holds what the mesh leaves out. For drops, friezes, bands,
panels: whatever can be cut from the front with nothing hidden behind it.

The method is the owner's (his clock of the grand staircase): height and normal
maps, registered to each other, joined into one surface by a screened Poisson
solution, reduced by error with fixed edges, the rest baked. How to use it:
crew/PROPS.md, "Carvings from height and normal maps".

    c = Carving(height, normal, mask, wide=.123, tall=.683, deep=.024)   # metres
    mesh = c.mesh(1600)              # triangles, the closed edge included
    piece = c.piece(mesh, .7)        # drawn sheet, .7 mm to a pixel, for draw()

Pictures have their first row at the top. In a normal map red is to the right
and green UP the picture. Lengths inside are mm: x to the right, y up from the
foot. The same input gives the same output, always.
"""
import os

import cv2 as cv
import numpy as np
from numba import njit, prange
from scipy.fft import dctn, idctn
from scipy.interpolate import RBFInterpolator
from scipy.spatial import Delaunay, cKDTree


def blur(a, s):
    return cv.GaussianBlur(a, (0, 0), s, borderType=cv.BORDER_REFLECT) if s > 0 else a.copy()


def unit(a):
    return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)


def read(path):
    """A picture as 0 to 1: grey for one channel, red green blue for three."""
    a = cv.imdecode(np.fromfile(path, np.uint8), cv.IMREAD_UNCHANGED).astype(np.float32)
    a /= 65535 if a.max() > 255 else 255
    return a if a.ndim == 2 else a[..., 2::-1]


def grey(a):
    return a if a.ndim == 2 else a @ np.float32([.2126, .7152, .0722])


# --- photograph and maps to one frame -------------------------------------------
def straighten(photo, corners, size):
    """The quadrilateral `corners` (upper left, upper right, lower right, lower
    left, in pixels) as a picture of `size` (wide, high)."""
    w, h = size
    M = cv.getPerspectiveTransform(np.float32(corners), np.float32([[0, 0], [w, 0], [w, h], [0, h]]))
    return cv.warpPerspective(photo, M, (w, h), flags=cv.INTER_AREA if w < abs(corners[1][0] - corners[0][0]) else cv.INTER_CUBIC, borderMode=cv.BORDER_REPLICATE)


def warp(a, marks, size=None, soft=0.):
    """Bends a map so that its points fall where the photograph has them.
    marks: [(x, y in the map, x, y in the photograph), ...], pixels."""
    m = np.float64(marks)
    h, w = size[::-1] if size else a.shape[:2]
    k = max(w, h)
    f = RBFInterpolator(m[:, 2:] / k, m[:, :2] - m[:, 2:], smoothing=soft, kernel='thin_plate_spline')
    gy, gx = np.mgrid[0:h:16, 0:w:16]
    d = f(np.column_stack([gx.ravel(), gy.ravel()]) / k).reshape(*gx.shape, 2).astype(np.float32)
    big = cv.warpAffine(d, np.float32([[16, 0, 0], [0, 16, 0]]), (w, h), flags=cv.INTER_LINEAR, borderMode=cv.BORDER_REPLICATE)
    y, x = np.indices((h, w), np.float32)
    return cv.remap(a, x + big[..., 0], y + big[..., 1], cv.INTER_CUBIC, borderMode=cv.BORDER_REPLICATE)


def _ink(a, s):
    """Edges, whatever side the light comes from: size of slope over its surroundings."""
    a = blur(np.float32(a), s)
    y, x = np.gradient(a)
    g = np.hypot(x, y)
    return g / (blur(g, 12 * s) + .25 * g.mean() + 1e-6)


def drift(a, photo, tiles=(4, 18), reach=.05, least=.25):
    """How far the forms of `a` lie from those of the photograph, tile by tile,
    by their edges. Returns rows [x, y, dx, dy, likeness, sure]: what lies at x, y in
    the photograph lies at x + dx, y + dy in `a`. All in parts of the breadth."""
    w = 400
    A, B = (_ink(cv.resize(np.float32(grey(q)), (w, round(w * photo.shape[0] / photo.shape[1])), interpolation=cv.INTER_AREA), 2.2) for q in (a, photo))
    h, r, out = A.shape[0], round(reach * w), []
    th, tw = round(1.6 * h / tiles[1]), round(1.6 * w / tiles[0])
    P = cv.copyMakeBorder(A, r, r, r, r, cv.BORDER_REPLICATE)
    for cy in (np.arange(tiles[1]) + .5) * h / tiles[1]:
        for cx in (np.arange(tiles[0]) + .5) * w / tiles[0]:
            x0, y0 = round(min(max(cx - tw / 2, 0), w - tw)), round(min(max(cy - th / 2, 0), h - th))
            s = cv.matchTemplate(P[y0:y0 + th + 2 * r, x0:x0 + tw + 2 * r], B[y0:y0 + th, x0:x0 + tw], cv.TM_CCOEFF_NORMED)
            j, i = np.unravel_index(s.argmax(), s.shape)
            inside = 0 < i < s.shape[1] - 1 and 0 < j < s.shape[0] - 1
            out.append([(x0 + tw / 2) / w, (y0 + th / 2) / w, (i - r) / w, (j - r) / w, s[j, i], inside and s[j, i] > least])
    return np.array(out)


def settle(a, to, tiles=(3, 12), rounds=2, also=()):
    """Lays a map over the photograph (or a normal map over its height map) by
    itself: marks are found by drift(), odd ones left out, and it is bent softly.
    Where the photograph is dark or empty, give warp() marks of your own. `also`:
    other maps that are bent in the same way. Returns the map and those."""
    edges = lambda q: np.linalg.norm(slopes(q), axis=2) if q.ndim == 3 and q[..., 2].mean() > .6 else grey(q)
    out = [a, *also]
    for _ in range(rounds):
        w = out[0].shape[1]
        d = drift(edges(out[0]), edges(to), tiles)
        s = d[:, 5] > 0
        if s.sum() < 6:
            break
        d = d[s]
        near = np.argsort(np.hypot(d[:, None, 0] - d[None, :, 0], d[:, None, 1] - d[None, :, 1]), 1, kind='stable')[:, :6]
        m = np.median(d[near][:, :, 2:4], 1)                              # what the neighbours say
        d = d[np.hypot(*(d[:, 2:4] - m).T) < .02]
        if len(d) < 6:
            break
        marks = np.column_stack([d[:, 0] + d[:, 2], d[:, 1] + d[:, 3], d[:, 0], d[:, 1]]) * w
        out = [warp(q, marks, soft=.01) for q in out]
    return out if also else out[0]


def laid(a, photo, tiles, size=None):
    """settle() over a photograph that may not be given away with the source. The map as
    it was bent, with nothing of the photograph in it, is kept beside it as <photo>-laid.npz
    and taken from there where the photograph is missing. Returns the map and the photograph,
    or None for it."""
    kept = os.path.splitext(photo)[0] + '-laid.npz'
    if not os.path.exists(photo):
        return np.load(kept)['h'], None
    to = grey(read(photo))
    if size:
        to = cv.resize(to, size, interpolation=cv.INTER_AREA)
    h = settle(a, to, tiles)
    if not os.path.exists(kept) or not np.array_equal(np.load(kept)['h'], h):
        half = f'{kept}.{os.getpid()}.npz'          # two scripts may be at it at once: each writes its own and moves it
        np.savez_compressed(half, h=h)
        os.replace(half, kept)
    return h, to


def register(normal, height, reach=5):
    """Moves the slopes onto the height in small windows, as the owner's solve.py
    does. Both at the working size. Returns slopes and what it found."""
    n = slopes(normal)
    gy, gx = np.gradient(blur(np.float32(height), 1.1) * 255)
    to, fr = np.dstack([gx, gy]), blur(np.float32(n), 1.1)
    u = lambda t, full: t / np.sqrt(1e-6 + (t * t).sum(2, keepdims=True)) * np.minimum(1, np.linalg.norm(t, axis=2, keepdims=True) / full)
    # Sought at half the size, which reaches twice as far and is as good.
    half = (height.shape[1] // 2, height.shape[0] // 2)
    small = lambda a: [cv.resize(np.float32(a[..., k]), half, interpolation=cv.INTER_AREA) for k in (0, 1)]
    (ax, ay), (bx, by) = small(u(to, 4)), [cv.copyMakeBorder(b, *[reach] * 4, cv.BORDER_REFLECT) for b in small(u(fr, .2))]
    h, w = ax.shape
    best, mx, my = np.full((h, w), -9., np.float32), np.zeros((h, w), np.float32), np.zeros((h, w), np.float32)
    for j in range(-reach, reach + 1):
        for i in range(-reach, reach + 1):
            at = slice(reach + j, reach + j + h), slice(reach + i, reach + i + w)
            s = cv.boxFilter(bx[at] * ax + by[at] * ay, -1, (21, 21)) - .0032 * (i * i + j * j)
            m = np.uint8(s > best)
            cv.max(best, s, best)
            mx, my = np.where(m, np.float32(2 * i), mx), np.where(m, np.float32(2 * j), my)
    move = cv.resize(np.dstack([blur(mx, 3), blur(my, 3)]), height.shape[::-1], interpolation=cv.INTER_LINEAR)
    y, x = np.indices(height.shape, np.float32)
    out =cv.remap(np.float32(n), x + move[..., 0], y + move[..., 1], cv.INTER_CUBIC, borderMode=cv.BORDER_REFLECT)
    like = lambda a: [round(float(np.corrcoef(a[..., k].ravel(), to[..., k].ravel())[0, 1]), 3) for k in (0, 1)]
    return out, dict(before=like(fr), after=like(blur(out, 1.1)), moved=[round(float(v), 2) for v in np.abs(move).mean((0, 1))])


def slopes(normal):
    """Change of height to the right and down the picture, from a normal map."""
    n = np.float32(normal) * 2 - 1
    z = np.maximum(n[..., 2], .3)
    return np.dstack([-n[..., 0] / z, n[..., 1] / z])


def join(height, slope, hold=.041):
    """The surface whose slopes are nearest to `slope` and which stays near to
    `height`: least squares, by cosines. Height in pixels, first row at the top."""
    h = np.float64(height)
    u, v = (slope[:, 1:, 0] + slope[:, :-1, 0]) / 2, (slope[1:, :, 1] + slope[:-1, :, 1]) / 2
    div = np.zeros_like(h)
    div[:, :-1] -= u
    div[:, 1:] += u
    div[:-1] -= v
    div[1:] += v
    e = lambda n: 4 * np.sin(np.pi * np.arange(n) / (2 * n)) ** 2
    ny, nx = h.shape
    return idctn(dctn(hold * h + div, norm='ortho') / (hold + e(ny)[:, None] + e(nx)[None]), norm='ortho')


# --- light that a hollow gets ----------------------------------------------------
@njit(parallel=True, cache=True)
def _open(z, reach, ways):
    h, w = z.shape
    out = np.empty_like(z)
    for i in prange(h):
        for j in range(w):
            s = 0.
            for k in range(ways):
                a = 2 * np.pi * (k + .5) / ways
                c, d, top, t = np.cos(a), np.sin(a), 0., 1.5
                while t < reach:
                    y, x = int(round(i + d * t)), int(round(j + c * t))
                    if y < 0 or x < 0 or y >= h or x >= w:
                        break
                    top = max(top, (z[y, x] - z[i, j]) / t)
                    t *= 1.22
                s += 1 - top * top / (1 + top * top)      # share of the sky left, by cosine
            out[i, j] = s / ways
    return out


def _simplify(ring, tol):
    """Fewest points of a closed ring that keep within tol: Douglas and Peucker,
    begun at the two points farthest apart so that the start does not matter."""
    c = ring.mean(0)
    a = int(((ring - c) ** 2).sum(1).argmax())
    r = np.roll(ring, -a, 0)
    q = cv.approxPolyDP(np.float32(r)[:, None], tol, True)[:, 0]
    return np.float64(q)


def _area(r):
    x, y = r.T
    return float((x * np.roll(y, -1) - y * np.roll(x, -1)).sum() / 2)


class Carving:
    """One carving as a field of heights over its ground, in mm.

    height   picture, 1 near and 0 far; or, with `mm`, heights in mm as they are
    normal   normal map of the same frame, or None: slopes of the height alone
    mask     picture, over .5 where there is carving; None: where it stands above the ground
    deep     what the highest point stands out, in metres. Set it from evidence:
             a generated height map knows the order of near and far, not the depth
    slope    how strongly the normal map counts, 0 to 1
    curve    height is raised to this power before all else: under 1 fuller forms
    edge     mm that the outline itself stands above the ground at least
    fine     mm of detail smoothed away at the last
    broad    mm: what is finer in the height map has no say. With sharp normal maps .7
             or so, or two sets of veins cross
    cuts     0: the drawn layer shows the joined surface. 1: it shows the cuts of the
             normal map as they are, and the joined surface only makes the mesh and the
             hollows. For normal maps made in sections, which are far sharper than any
             height map; joined, each blunts the other
    ground   None: cut back to the outline. A number: the piece brings its own plain
             ground out to its full size, so many mm thick. Then no triangle goes
             into the outline and low leaves need none at all: half the mesh for the
             same look, wherever a frame or an edge hides where the ground ends
    runs     with `ground`: the carving runs on over the edges, a band. Mirror the
             field at both ends and the pieces join
    under    with `ground`: heights in mm of the moulding the carving lies on, from
             the foot to the head
    steps    with `ground`: points along the breadth and up the height of the edge
    """

    def __init__(self, height, normal=None, mask=None, *, wide, tall, deep, px=.35, slope=1., curve=1.2, floor=None, edge=1.2, fine=.35, hold=.005, least=12., mm=False, planes=(), ground=None, broad=0., cuts=0., runs=False, under=None, steps=None):
        self.steps = steps
        self.w, self.h = wide * 1000, tall * 1000
        self.shape = (round(self.h / px), round(self.w / px))
        self.px = self.w / self.shape[1]
        size = self.shape[::-1]
        fit = lambda a: cv.resize(np.float32(a), size, interpolation=cv.INTER_AREA if a.shape[1] > size[0] else cv.INTER_CUBIC)
        H, self.report, sharp = fit(grey(height)), {}, None
        if not mm:
            lo = np.percentile(H, 1) if floor is None else floor
            top = np.percentile(H, 99.8)
            H = np.clip((H - lo) / (top - lo), 0, 1.1) ** curve
        M = H > (.06 if ground is None else .025) if mask is None else fit(grey(mask)) > .5
        if mm:
            z = H.astype(np.float64)
        else:
            z = H.astype(np.float64) * deep * 1000 / self.px             # in pixels, so that slopes are true
            if normal is not None and slope > 0:
                n = fit(normal)
                s, self.report['normal'] = register(n, H)
                gy, gx = np.gradient(blur(z, broad / self.px))
                own = np.dstack([gx, gy])
                # The map says which way a face looks, but not to scale: its slopes
                # are measured against those of the height where both are gentle.
                gentle = M & (np.linalg.norm(own, axis=2) < 1.2) & (np.linalg.norm(own, axis=2) > .1)
                k = float((s[gentle] * own[gentle]).sum() / max((s[gentle] ** 2).sum(), 1e-9)) if gentle.any() else 1.
                self.report['scale'] = round(k, 3)
                sharp = s * cuts if cuts else None
                steep = np.clip((np.linalg.norm(own, axis=2) - .8) / 1.8, 0, 1)[..., None]   # cliffs come from the height
                goal = own * (1 - slope) + slope * (np.clip(k, .3, 3) * s * (1 - .78 * steep) + own * .78 * steep)
                goal[~M] = 0
                z = join(z, goal, hold)
            z = blur(z, fine / self.px) * self.px
            z = z - np.median(z[~M]) if (~M).any() else z - z.min()
            z *= deep * 1000 / np.percentile(z[M], 99.8)
            if broad:                                                     # and no single peak stands out further than asked
                t, r = .9 * deep * 1000, .1 * deep * 1000
                z = np.where(z > t, t + r * np.tanh((z - t) / r), z)
        # The outline, smoothed a little, and no crumbs or pinholes.
        M = blur(np.float32(M), .45 / self.px) > .5
        if not runs:
            M[[0, -1]], M[:, [0, -1]] = False, False
        for hole in (False, True):
            n, lab, st, _ = cv.connectedComponentsWithStats(np.uint8(M != hole), connectivity=4 if hole else 8)
            small = np.flatnonzero(st[:, cv.CC_STAT_AREA] * self.px ** 2 < (least / 2 if hole else least))
            M[np.isin(lab, small[small > 0])] = hole
        self.carved, self.plate = M, ground
        if ground is None:
            self.z = np.maximum(z, edge) if not mm else np.maximum(z, edge * M)
        else:                                                             # low leaves sink into the ground, no step
            soft = np.clip(blur(np.float32(M), 1. / self.px) * 2, 0, 1) if not mm else 1
            self.z = np.maximum(z - (.01 * deep * 1000 if not mm else 0), 0) * soft + ground
            M = np.ones_like(M)
        if under is not None:
            y = 1 - (np.arange(self.shape[0]) + .5) / self.shape[0]
            low = blur(np.float32(np.interp(y, np.linspace(0, 1, len(under)), under))[:, None], self.h / len(under) / 3 / self.px).reshape(-1, 1)
            self.z = self.z + low
            if sharp is not None:
                sharp = sharp + np.dstack([np.zeros(self.shape), np.broadcast_to(np.gradient(low[:, 0])[:, None] / self.px, self.shape)])
        self.mask = M
        for box, at in planes:                                            # flat faces: ((x0, y0, x1, y1), mm)
            c = self._cells(box)
            self.z[c] = at
        self.edge, self.deep = edge, float(self.z[M].max())
        # Outside the outline the field runs on level from its rim, so that
        # neither slope nor detail falls off the edge.
        d, lab = cv.distanceTransformWithLabels(np.uint8(~M), cv.DIST_L2, 5, labelType=cv.DIST_LABEL_PIXEL)
        at = np.zeros(lab.max() + 1)
        at[lab[M]] = self.z[M]
        self.field = np.where(M, self.z, at[lab])
        self.sharp = None
        if sharp is not None:                                             # on the ground the ground, on the carving the map
            self.sharp = sharp, np.clip(blur(np.float32(self.carved), .5 / self.px) * 2.2 - .6, 0, 1)[..., None]

    def _cells(self, box):
        x0, y0, x1, y1 = box
        return slice(max(0, round((self.h - y1) / self.px)), round((self.h - y0) / self.px)), slice(max(0, round(x0 / self.px)), round(x1 / self.px))

    # mm to the pixels of the field
    def _at(self, a, xy):
        x, y = np.float32(xy[:, 0] / self.px - .5), np.float32((self.h - xy[:, 1]) / self.px - .5)
        n = len(x)                                                        # cv.remap takes at most 32,767 rows
        return np.concatenate([cv.remap(a, x[i:i + 30000, None], y[i:i + 30000, None], cv.INTER_LINEAR, borderMode=cv.BORDER_REPLICATE).reshape(-1, *a.shape[2:]) for i in range(0, n, 30000)])

    def normals(self, s=0.):
        gy, gx = np.gradient(blur(self.field, s / self.px), self.px)
        return unit(np.dstack([-gx, gy, np.ones_like(gx)]))

    def shown(self, s=0.):
        """What the drawn layer is to look like: the surface, or the sharp map."""
        n = self.normals(s)
        if self.sharp is None:
            return n
        k, m = self.sharp
        k = blur(np.float32(k), s / self.px)
        return unit(n * (1 - m) + unit(np.dstack([-k[..., 0], k[..., 1], np.ones(k.shape[:2])])) * m)

    def rings(self, tol):
        """Outlines and holes, mm, the carving always to the left."""
        if self.plate is not None:
            # A few points along the edge, so that the ground beside the carving
            # stays level up to it.
            i, j = self.steps or (max(1, round(self.w / 80)), max(1, round(self.h / 60)))
            c = np.array([[0, 0], [self.w, 0], [self.w, self.h], [0, self.h]], float)
            return [np.vstack([a + (b - a) * np.arange(n)[:, None] / n for a, b, n in zip(c, np.roll(c, -1, 0), (i, j, i, j))])]
        c, tree = cv.findContours(np.uint8(self.mask), cv.RETR_CCOMP, cv.CHAIN_APPROX_NONE)
        out = []
        for r, t in zip(c, tree[0]):
            q = _simplify(np.float64(r[:, 0]), tol / self.px)
            if len(q) < 3:
                continue
            q = np.column_stack([(q[:, 0] + .5) * self.px, self.h - (q[:, 1] + .5) * self.px])
            if (_area(q) > 0) != (t[3] < 0):
                q = q[::-1]
            out.append(q)
        return out

    def _cut(self, pts, rings):
        """Triangles of the points inside the outline. Where Delaunay leaves an
        edge of the outline out, the edge is halved, and again, until it is in."""
        for turn in range(6):                                             # two outlines that touch never settle
            tri = Delaunay(pts)
            T = tri.simplices
            have = np.sort(np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1)
            have = set(map(tuple, have))
            grown, more = [], []
            for r in rings:
                q = []
                for a, b in zip(r, np.roll(r, -1)):
                    q.append(a)
                    if turn < 5 and (min(a, b), max(a, b)) not in have and np.hypot(*(pts[a] - pts[b])) > 1:
                        q.append(len(pts) + len(more))
                        more.append((pts[a] + pts[b]) / 2)
                grown.append(np.array(q))
            rings = grown
            if not more:
                break
            pts = np.vstack([pts, more])
        # Inside: count from the outline inwards, no triangle crosses it.
        c = pts[T].mean(1)
        poly = [np.float32(pts[r]) for r in rings]
        inside = np.zeros(len(T), int)
        for p in poly:
            x, y = p[:, 0].astype(float), p[:, 1].astype(float)
            X, Y = np.roll(x, -1), np.roll(y, -1)
            cross = (y[None] > c[:, 1:]) != (Y[None] > c[:, 1:])
            with np.errstate(divide='ignore', invalid='ignore'):
                at = x + (c[:, 1:] - y) / (Y - y) * (X - x)
            inside += (cross & (c[:, :1] < at)).sum(1)
        inside = inside % 2 == 1
        T = T[inside]
        e, f = pts[T[:, 1]] - pts[T[:, 0]], pts[T[:, 2]] - pts[T[:, 0]]
        turn = e[:, 0] * f[:, 1] - e[:, 1] * f[:, 0]
        T[turn < 0] = T[turn < 0][:, ::-1]
        T = T[np.abs(turn) > 1e-3]
        # The edge is what only one triangle has, carving to its left, so that
        # the wall closes with the front whatever the outline did.
        E = np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
        n = len(pts)
        lone = ~np.isin(E[:, 0] * n + E[:, 1], E[:, 1] * n + E[:, 0])
        return pts, rings, T, tri, inside, E[lone]

    def mesh(self, most, *, rim=.3, tol=None, sink=1., back=False, weight=None, lean=0., spread=1.2, apart=1.5, calm=0.):
        """At most `most` triangles, the wall round the edge included.

        calm     mm: the mesh follows the field without what is finer. With `cuts`,
                 where the drawn layer has every edge anyway: a mesh with cliffs of
                 its own beside those of the layer looks crumpled from the side
        spread   mm over which error is gathered before the worst place is sought
        apart    mm between two points of the mesh at least
        rim      share of the triangles that the outline and its wall may take
        tol      mm the outline may be off; found from `rim` if left out
        sink     mm the wall goes down into the ground
        back     True: close it behind as well, for what hangs free
        weight   picture of the same frame: where error counts more than 1
        lean     mm the foot of the wall is drawn in under the edge: undercut
        """
        cost = lambda rs: (4 if back else 3) * sum(map(len, rs))
        field = blur(np.float32(self.field), calm / self.px).astype(np.float64) if calm else self.field
        if tol is None:
            lo, hi = .15, 6.
            for _ in range(18):
                mid = (lo + hi) / 2
                lo, hi = (mid, hi) if cost(self.rings(mid)) > rim * most else (lo, mid)
            tol = hi
        outline = self.rings(tol)
        pts, rings, n = np.vstack(outline), [], 0
        for r in outline:
            rings.append(np.arange(n, n + len(r)))
            n += len(r)
        yy, xx = np.nonzero(self.mask[::2, ::2])
        grid = np.column_stack([(xx * 2 + .5) * self.px, self.h - (yy * 2 + .5) * self.px])
        zg = field[yy * 2, xx * 2]
        wg = np.ones(len(grid)) if weight is None else self._at(cv.resize(np.float32(weight), self.shape[::-1]), grid)
        # Not closer to the outline than a needle allows.
        away = cv.distanceTransform(np.uint8(self.mask), cv.DIST_L2, 5)[yy * 2, xx * 2] * self.px
        shape2 = self.mask[::2, ::2].shape
        sides = 2 if back else 1
        best = None
        while True:
            pts, rings, T, tri, within, E = self._cut(pts, rings)
            left = most - sides * len(T) - 2 * len(E)
            if left < 0:
                if best is None:
                    raise ValueError(f'the outline alone takes {most - left} triangles, {most} are allowed: raise tol, drop small parts (least) or allow more')
                pts, T, E, err = best                                     # the last that kept to the number
                break
            z = self._at(field, pts)
            s = tri.find_simplex(grid)
            b = np.einsum('nij,nj->ni', tri.transform[s, :2], grid - tri.transform[s, 2])
            b = np.column_stack([b, 1 - b.sum(1)])
            err = np.abs(zg - (z[tri.simplices[s]] * b).sum(1))
            err[(s < 0) | ~within[s]] = 0
            best = pts, T, E, err
            if left < 2 * sides:
                break
            # What counts is error times area: a cliff a pixel wide is left to
            # the baked layer, a leaf that lies wrong is not.
            G = np.zeros(shape2, np.float32)
            G[yy, xx] = err * wg
            q = cv.GaussianBlur(G, (0, 0), spread / (2 * self.px))[yy, xx]
            q[(away < .9) | (cKDTree(pts).query(grid)[0] < apart)] = 0
            G[yy, xx] = q
            top = np.flatnonzero((q > 1e-4) & (q >= cv.dilate(G, np.ones((9, 9), np.uint8))[yy, xx]))
            if not len(top):
                break
            top = top[np.lexsort((top, -q[top]))][:min(max(1, left // (2 * sides)), max(8, len(pts) // 4))]   # one point adds two
            pts = np.vstack([pts, grid[top]])
        keep = np.unique(T)
        new = np.full(len(pts), -1)
        new[keep] = np.arange(len(keep))
        pts, T, E = pts[keep], new[T], new[E]
        z = self._at(field, pts)
        err = err[err > 0]
        inside = np.column_stack([pts, z])
        n = self._at(np.float32(self.normals(2.2)), pts).astype(np.float64)
        n[:, 2] = np.maximum(n[:, 2], .5)                               # no steeper than the baked layer can answer
        self.err = dict(median=float(np.median(err)), p95=float(np.percentile(err, 95)), most=float(err.max()))
        # The wall: two rows of points of its own, facing out.
        ring, at = np.unique(E, return_inverse=True)
        a, b = at.reshape(-1, 2).T
        k, N, p = len(ring), len(pts), pts[ring]
        d = np.zeros((k, 2))
        np.add.at(d, a, pts[E[:, 1]] - pts[E[:, 0]])
        np.add.at(d, b, pts[E[:, 1]] - pts[E[:, 0]])
        d = unit(d)
        out = np.column_stack([d[:, 1], -d[:, 0]])
        side = np.column_stack([out, np.full(k, .25)])
        v = [inside, np.column_stack([p, z[ring]]), np.column_stack([p - out * lean, np.full(k, -sink)])]
        m = [unit(n), side, side]
        uv = [pts, p - out * .3, p - out * .3]                            # colour of the edge, carried down
        f = [T, np.vstack([np.column_stack([a, a + k, b + k]), np.column_stack([a, b + k, b])]) + N]
        N += 2 * k
        if back:
            f.append(T[:, ::-1] + N)
            v.append(np.column_stack([pts, np.full(len(pts), -sink)]))
            m.append(np.tile([0., 0, -1], (len(pts), 1)))
            uv.append(pts)
        tris = np.vstack(f)
        return dict(v=np.vstack(v), n=unit(np.vstack(m)), uv=np.vstack(uv), f=tris, front=len(T), points=len(pts), tol=round(tol, 3), error=self.err)

    # --- what the mesh leaves out ------------------------------------------------
    def bake(self, mesh, mm):
        """Slopes for the drawn sheet, against the mesh as the page shades it:
        scene.wgsl takes the normal of the points, sets the directions of the
        mapping square to it, and goes from there. Undone here to the letter."""
        h, w = round(self.h / mm), round(self.w / mm)
        mx, my = self.w / w, self.h / h
        y, x = np.indices((h, w))
        P = np.column_stack([(x.ravel() + .5) * mx, self.h - (y.ravel() + .5) * my])
        F, k = mesh['f'][:mesh['front']], mesh['points']
        V, S = mesh['v'][:k], mesh['n'][:k]
        face = np.full((h, w), -1, np.int32)
        for i, t in enumerate(V[F][:, :, :2]):
            q = np.column_stack([t[:, 0] / mx - .5, (self.h - t[:, 1]) / my - .5])
            cv.fillConvexPoly(face, np.int32(np.round(q * 16)), i, shift=4)
        off = face < 0                                                    # outside: as the nearest face
        _, lab = cv.distanceTransformWithLabels(np.uint8(off), cv.DIST_L2, 5, labelType=cv.DIST_LABEL_PIXEL)
        at = np.zeros(lab.max() + 1, np.int32)
        at[lab[~off]] = face[~off]
        face = at[lab].ravel()
        a, b, c = (V[F[face, i]] for i in range(3))
        d = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (b[:, 1] - a[:, 1])
        u = ((P[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (P[:, 1] - a[:, 1])) / d
        v = ((b[:, 0] - a[:, 0]) * (P[:, 1] - a[:, 1]) - (P[:, 0] - a[:, 0]) * (b[:, 1] - a[:, 1])) / d
        q = np.clip(np.column_stack([1 - u - v, u, v]), 0, 1)
        q /= q.sum(1, keepdims=True)
        g = unit((S[F[face]] * q[..., None]).sum(1))
        m = unit(np.cross(b - a, c - a))
        fine = self.shown(max(0, .45 * mm - self.px))
        hi = unit(self._at(np.float32(fine), P).astype(np.float64))
        dot = np.maximum((m * g).sum(1, keepdims=True), .05)
        T = unit(np.array([1., 0, 0]) - m * g[:, :1] / dot)
        B = unit(np.array([0., 1, 0]) - m * g[:, 1:2] / dot)
        s = np.linalg.solve(np.stack([T, B, g], 2), hi[..., None])[..., 0]
        lost = float((s[:, 2] < .06).mean())
        # Where a cliff of the carving falls beside one of the mesh no slope fits:
        # there the sheet stays with the mesh and leans only part of the way.
        s[:, :2] *= np.clip((s[:, 2:] + .15) / .35, 0, 1)
        s[:, 2] = np.maximum(s[:, 2], .12)
        s = unit(s)
        s = unit(blur(np.float32(s.reshape(h, w, 3)), .45)).reshape(-1, 3).astype(np.float64)
        s[..., :2] *= np.minimum(1, .985 / np.maximum(np.linalg.norm(s[..., :2], axis=1, keepdims=True), 1e-9))
        self.lost = lost
        return s.reshape(h, w, 3)

    def hollows(self, reach=14., ways=16):
        """1 in the open, less where the carving shuts the light out."""
        k = max(1, round(.7 / self.px))
        ground = np.where(self.mask, self.z, 0.)
        a = cv.resize(ground, None, fx=1 / k, fy=1 / k, interpolation=cv.INTER_AREA)
        o = _open(a / (self.px * k), reach / (self.px * k), ways)
        return cv.resize(o, self.shape[::-1], interpolation=cv.INTER_LINEAR)

    def piece(self, mesh, mm, stuff=None, dark=0):
        """For draw() of the bench. `stuff`: a function (x, y in mm) -> colour
        (linear), rough; see oak(). `dark`: finish that has gathered in the hollows.
        Leave it at 0 for the oak of the staircase (#1384); light does the hollows."""
        return Piece(self, mesh, mm, stuff or oak(), dark)


class Piece:
    over = 1

    def __init__(self, c, mesh, mm, stuff, dark):
        self.c, self.mesh, self.stuff, self.dark = c, mesh, stuff, dark
        self.px = c.w / round(c.w / mm)

    def maps(self, mats=None, dark=0):
        n = self.c.bake(self.mesh, self.px)
        h, w = n.shape[:2]
        o = np.clip(cv.resize(self.c.hollows(), (w, h), interpolation=cv.INTER_AREA), .05, 1)
        y, x = np.indices((h, w))
        colour, rough = self.stuff((x + .5) * self.px, self.c.h - (y + .5) * self.px)
        colour = np.broadcast_to(colour, (h, w, 3)) * (1 - self.dark * (1 - o))[..., None]
        return dict(colour=colour, normal=n, rough=np.broadcast_to(rough, (h, w)), metal=np.zeros((h, w)), occ=o)


# --- the store's own stuff, laid on a sheet ---------------------------------------
def oak(tint=(.2188, .1105, .0422), rough=.484, layer='storeOakPlain', wide=900., turn=False, at=(130., 40.)):
    """store/oak-carved: its colour and gloss, and its figure from the store's own
    layer, `wide` mm to one round of it. Grain runs up the piece; turn: along.
    Numbers: COLOUR['oak-carved'] and LAYERS.storeOakPlain of ship/palette/store.mjs."""
    from texlib import OUT
    a = read(f'{OUT}/{layer}.color.png')
    c, r = a[..., :3], cv.imdecode(np.fromfile(f'{OUT}/{layer}.color.png', np.uint8), cv.IMREAD_UNCHANGED)[..., 3] / 255.
    n = c.shape[0]

    def stuff(x, y):
        X, Y = (y, x) if turn else (x, y)
        u, v = np.float32((X + at[0]) / wide % 1 * n), np.float32((-(Y + at[1]) / wide) % 1 * n)
        get = lambda q: cv.remap(np.float32(q), u, v, cv.INTER_LINEAR, borderMode=cv.BORDER_WRAP)
        return get(c) / c.mean((0, 1)) * np.float32(tint), np.clip(get(r) / r.mean() * rough, .1, 1)
    return stuff


def store(mesh, digits=2):
    """A mesh as plain lists for the .mjs: points in mm, normals and places on
    the sheet, and triangles."""
    r = lambda a, d: np.round(a, d).ravel().tolist()
    return dict(v=r(mesh['v'], digits), n=r(mesh['n'], 3), uv=r(mesh['uv'], digits), f=mesh['f'].ravel().tolist())


# --- check: python fresh/ship/props/_relief.py ------------------------------------
def _known():
    """A small carving that can be worked out: two balls and a leaf, with a hole."""
    y, x = np.indices((400, 300)) / 4.                                    # .25 mm to a pixel, 75 x 100 mm
    ball = lambda a, b, r, up: np.where((x - a) ** 2 + (y - b) ** 2 < r * r, up + np.sqrt(np.maximum(r * r - (x - a) ** 2 - (y - b) ** 2, 0)), 0)
    z = np.maximum(ball(26, 30, 14, 1), ball(50, 58, 12, 4))
    u, v = (x - 20) / 40, (y - 80) / 8
    z = np.maximum(z, np.where(u * u - u + v * v / 4 < 0, 3 + 2 * np.cos(6 * u), 0))
    z[(x - 30) ** 2 + (y - 80) ** 2 < 9] = 0
    return z.astype(np.float32)


def _closed(m, back):
    """Every edge of a closed skin is used once each way; of an open one, all but its foot."""
    at = np.unique(np.round(m['v'], 4), axis=0, return_inverse=True)[1].reshape(-1)[m['f']]
    e = np.vstack([at[:, [0, 1]], at[:, [1, 2]], at[:, [2, 0]]])
    e = e[e[:, 0] != e[:, 1]]
    k = len(m['v']) + 1
    lone = e[~np.isin(e[:, 0] * k + e[:, 1], e[:, 1] * k + e[:, 0])]
    low = np.unique(np.round(m['v'], 4), axis=0)[:, 2] < 0
    return not len(lone) if back else bool(low[lone].all())


if __name__ == '__main__':
    z = _known()
    g = np.dstack(np.gradient(z, .25)[::-1])
    n = unit(np.dstack([-g[..., 0], g[..., 1], np.ones(z.shape)])) * .5 + .5
    out = {}
    for name, kw, kind in (('cut', {}, {}), ('free', {}, {'back': True}), ('plate', {'ground': .6}, {})):
        for normal in (None, n):
            a, b = (Carving(z / z.max(), normal, wide=.075, tall=.1, deep=z.max() / 1000, curve=1, **kw) for _ in range(2))
            m, k = a.mesh(600, **kind), b.mesh(600, **kind)
            assert store(m) == store(k), f'{name}: not the same on a second run'
            assert len(m['f']) <= 600, f"{name}: {len(m['f'])} triangles"
            assert _closed(m, bool(kind)), f'{name}: the edge is open'
            assert abs(m['v'][:, 2].max() - z.max() - (kw.get('ground') or 0)) < 1, f"{name}: {m['v'][:, 2].max():.1f} mm deep, {z.max():.1f} asked"
            s = a.bake(m, .5)
            assert np.array_equal(s, b.bake(k, .5)) and np.abs(np.linalg.norm(s, axis=2) - 1).max() < .02
            out[f"{name}{'+normal' if normal is not None else ''}"] = [len(m['f']), round(m['error']['median'], 2)]
    moved = warp(z, [(10, 10, 14, 13), (290, 10, 294, 13), (10, 390, 14, 393), (290, 390, 294, 393), (150, 200, 154, 203)])
    d = drift(moved, z, (2, 3))
    assert abs(np.median(d[:, 2]) * 300 - 4) < 1 and abs(np.median(d[:, 3]) * 300 - 3) < 1, 'warp and drift disagree'
    print('good', out)
