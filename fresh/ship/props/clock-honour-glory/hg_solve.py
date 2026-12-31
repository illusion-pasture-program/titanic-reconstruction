"""Maps to one surface: normals and depth joined, piece by piece, in true millimetres.

    python hg_solve.py          writes ../../../out/props/clock-honour-glory/relief.npz

After the owner's own solve.py (sceneReconstruction/film/staircase/sheet): find z
with  |grad z - g|^2 + lam |z - h|^2  least, g from the normal map, h from the
depth map. Two things differ. The pieces (figure, wing, pedestal, ball, wreath)
are not tied to one another at their outlines, so each stands free of the ground.
And h is brought to scale: the depth map says .33 mm to a grey (its slopes against
those of the normal map, on ball, thighs, knee and capital), and each piece is then
set forward by what two photographs taken from different sides say (ALONG below).

All sizes here are those of the hall: sight edge .684 x .916, niche .095 deep.
A place is given in pixels of the plate of 1911, as in the notes.
"""
import os

import cv2
import numpy as np
from scipy import ndimage as nd
from scipy.fft import dctn, idctn

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.abspath(os.path.join(HERE, '../../../out/props/clock-honour-glory/relief.npz'))
W, H = 1771, 2368
S = 1388 / W                       # plate pixels to one of a map
MM = .684 / 1372 * 1000 * S        # mm to a pixel of a map: .3907
GREY, GROUND = .33, 34             # mm to a grey; the grey of the ground
F = np.float32
GROUNDS, LOW, WING_L, WING_R, HONOUR, GLORY, BASE, BALL, WREATH, CLOCK, TABLET = range(11)
NAMES = ['ground', 'low', 'wing-left', 'wing-right', 'honour', 'glory', 'pedestal', 'ball', 'wreath', 'clock', 'tablet']
# What a piece stands proud of the ground where it is lowest, mm. The depth map
# lets low things run out into the board; both plates show an edge and a black
# shadow at every one of them, the far wings and the palm alone lie nearly flat.
PROUD = {LOW: 4.5, WING_L: 9, WING_R: 9, HONOUR: 11, GLORY: 11, BASE: 14, BALL: 6, WREATH: 14}
# The tablet, seen on its edge: a straight bar 15 plate pixels wide (7 mm), its
# corners in pixels of the map, read off the plate at y 370, 486 and 610; its face
# lies in black shadow to the right of it.
BAR = [(753, 278), (775, 278), (637, 680), (613, 686)]


def at(x, y):
    """Plate to map."""
    return (np.asarray(x, float) - 100) / S, (np.asarray(y, float) - 96) / S


def poly(*p):
    m = np.zeros((H, W), np.uint8)
    q = np.array(p, float)
    cv2.fillPoly(m, [np.stack(at(q[:, 0], q[:, 1]), 1).round().astype(np.int32)], 1)
    return m > 0


# How far forward of the depth map each piece stands: x, y on the plate, mm.
# From the plate and Rau's photograph together (parallax, good to about 8 mm).
ALONG = {
    LOW: [(720, 330, 9), (300, 200, 5), (1100, 250, 3), (590, 300, 3), (1420, 200, 3), (1040, 1300, 5), (800, 260, 9), (900, 440, 12)],
    WING_L: [(205, 270, 20), (150, 700, 12), (180, 1500, 6)],
    WING_R: [(1370, 270, 20), (1455, 700, 12), (1450, 1150, 6)],
    HONOUR: [(480, 370, 30), (380, 250, 26), (400, 620, 20), (270, 540, 20), (580, 540, 26), (330, 740, 22), (200, 1010, 6), (440, 960, 16), (655, 1280, 14), (300, 1400, 10), (300, 1880, 10), (600, 1730, 12), (560, 1600, 12)],
    GLORY: [(1040, 1050, 3), (1040, 1250, 3), (1050, 1420, 3), (1130, 1650, 5), (1120, 370, 32), (1240, 260, 28), (1240, 610, 22), (1000, 520, 12), (1100, 610, 30), (1380, 700, 20), (1200, 960, 20), (1200, 1400, 16), (1400, 1000, 10), (1370, 1800, 18), (1200, 1890, 6), (1370, 1900, 8)],
    BASE: [(800, 1130, 14), (800, 1400, 26), (810, 1660, 34), (800, 1880, 30)],
    BALL: [(545, 1830, 4)], WREATH: [(985, 1580, 16), (985, 1900, 22)], CLOCK: [(807, 795, 30)]}


def field(points, reach=260):
    """A smooth surface through a few heights."""
    y, x = np.mgrid[0:H:16, 0:W:16].astype(F)
    s, v = np.zeros_like(x), np.zeros_like(x)
    for px, py, mm in points:
        a, b = at(px, py)
        w = 1 / (((x - a) ** 2 + (y - b) ** 2) * S * S + (reach * .35) ** 2) ** 1.5
        s += w
        v += w * mm
    return cv2.resize(v / s, (W, H), interpolation=cv2.INTER_CUBIC)


def pieces():
    P = cv2.medianBlur(cv2.imread(HERE + '/maps/parts.png'), 7)[:, :, ::-1].astype(F)
    col = F([[0, 0, 0], [0, 235, 0], [0, 20, 255], [250, 240, 0], [250, 0, 0], [245, 245, 245], [0, 240, 250], [245, 0, 250], [255, 128, 0], [110, 110, 110]])
    k = np.stack([((P - c) ** 2).sum(2) for c in col]).argmin(0)
    x = np.arange(W)[None] * S + 100
    left = np.broadcast_to(x < 830, (H, W))
    far = poly((575, 700), (600, 660), (640, 560), (688, 380), (700, 240), (752, 235), (800, 330), (800, 560), (700, 620)) & (k == 3)         # Honour's far arm
    farG = poly((760, 200), (900, 200), (950, 470), (960, 560), (830, 560), (760, 320)) & (k == 3)
    ids = np.zeros((H, W), np.uint8)
    ids[(k == 1) | (k == 2) | (k == 5)] = LOW
    # the near wings, along the edge of each as the map draws it (pixels of the map)
    m = np.zeros((2, H, W), np.uint8)
    cv2.fillPoly(m[0], [np.int32([(0, 150), (120, 200), (150, 206), (175, 215), (192, 240), (191, 270), (180, 305), (179, 340), (192, 395), (220, 450), (236, 480), (300, 700), (300, 2000), (0, 2000)])], 1)
    cv2.fillPoly(m[1], [np.int32([(1616, 198), (1586, 206), (1566, 227), (1565, 250), (1576, 270), (1606, 305), (1620, 340), (1621, 380), (1606, 430), (1560, 480), (1500, 700), (1500, 1500), (1770, 1500), (1770, 300), (1756, 285), (1731, 245), (1701, 219), (1661, 201)])], 1)
    ids[(k == 2) & (m[0] > 0)] = WING_L
    ids[(k == 2) & (m[1] > 0)] = WING_R
    fig = (k == 3) | (k == 4)
    ids[fig & left] = HONOUR
    ids[fig & ~left] = GLORY
    ids[far | farG] = LOW
    ids[k == 7] = BASE
    ids[k == 8] = BALL
    ids[k == 9] = WREATH
    cx, cy = at(807, 795)
    yy, xx = np.mgrid[0:H, 0:W]
    r = np.hypot(xx - cx, yy - cy) * S
    ids[(r < 263) & (ids != HONOUR) & (ids != GLORY) | (r < 257)] = CLOCK
    ids[(ids == 0) & (r < 268)] = GROUNDS
    # crumbs: pieces of a kind too small to be anything, given to what lies round them
    out = ids.copy()
    for i in range(1, 10):
        l, n = nd.label(ids == i)
        if n:
            a = nd.sum_labels(np.ones_like(l), l, np.arange(1, n + 1))
            out[np.isin(l, 1 + np.where(a < 700)[0])] = 0
    hole, n = nd.label(out == 0)
    a = nd.sum_labels(np.ones_like(hole), hole, np.arange(1, n + 1))
    bad = np.isin(hole, 1 + np.where(a < 500)[0])
    i, j = nd.distance_transform_edt(bad, return_distances=False, return_indices=True)
    out = out[i, j]
    bar = np.zeros((H, W), np.uint8)
    cv2.fillPoly(bar, [np.int32(BAR)], 1)
    hand = (k == 3) & (out == HONOUR) | (k == 3) & (yy < 300)
    out[(bar > 0) & ~hand & (out != CLOCK)] = TABLET
    # Through the wreath one sees the ground, dark (.12 of white): no foot of the pedestal there.
    a, b = at(985, 1735)
    ring = ((xx - a) / 122) ** 2 + ((yy - b) / 165) ** 2 < 1
    out[ring & (out == BASE)] = 0
    return out, k == 1, (k == 5) & (out == LOW)


def join(ids, z0, gx, gy, lam, steps=60):
    """Conjugate gradients, with the same problem without cuts (a cosine transform) as guide."""
    wx = F((ids[:, 1:] == ids[:, :-1]) & (ids[:, 1:] > 0))
    wy = F((ids[1:] == ids[:-1]) & (ids[1:] > 0))
    gx, gy = wx * (gx[:, 1:] + gx[:, :-1]) / 2, wy * (gy[1:] + gy[:-1]) / 2

    def div(u, v):
        d = np.zeros((H, W), F)
        d[:, :-1] -= u
        d[:, 1:] += u
        d[:-1] -= v
        d[1:] += v
        return d
    A = lambda z: lam * z + div(wx * (z[:, 1:] - z[:, :-1]), wy * (z[1:] - z[:-1]))
    e = lambda n: 4 * np.sin(np.pi * np.arange(n) / (2 * n)) ** 2
    den = F(lam + e(H)[:, None] + e(W)[None])
    M = lambda r: idctn(dctn(r, norm='ortho', workers=8) / den, norm='ortho', workers=8).astype(F)
    z = z0.copy()
    r = lam * z0 + div(gx, gy) - A(z)
    y = M(r)
    p, q = y.copy(), float((r * y).sum(dtype=np.float64))
    first = q
    for k in range(steps):
        a = A(p)
        t = F(q / float((p * a).sum(dtype=np.float64)))
        z += t * p
        r -= t * a
        y = M(r)
        q2 = float((r * y).sum(dtype=np.float64))
        if q2 < first * 1e-6:
            break
        p = y + F(q2 / q) * p
        q = q2
    print('joined in', k + 1, 'steps')
    return z


def trim(ids):
    """Outlines without the steps of their pixels, and a hair inside the painted
    ones, whose last pixels belong half to what lies behind."""
    out, best = np.zeros_like(ids), np.zeros((H, W), F)
    for i in range(11):                               # whoever has most of the neighbourhood: no teeth on either side
        s = cv2.GaussianBlur(F(ids == i), (0, 0), 1.6 if i in (LOW, TABLET) else 2.8) * (1.06 if i == 0 else 1)
        out, best = np.where(s > best, i, out).astype(np.uint8), np.maximum(best, s)
    return out


def rims(ids, z):
    """The last millimetres at an outline. The maps are worth nothing there, so the
    surface runs on as it comes from within, and turns over the edge as wood does
    under a gouge, wherever something lower lies beyond."""
    out = z.copy()
    for i in range(1, 9):
        m = ids == i
        core = cv2.erode(np.uint8(m), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))) > 0
        a, b = nd.distance_transform_edt(~core, return_distances=False, return_indices=True)
        v = np.where(core, z, z[a, b])
        # thin things have no core near by: there keep what is there
        far = nd.distance_transform_edt(~core) > 9
        v = np.where(far, z, v)
        w = F(m)
        g = cv2.GaussianBlur(v * w, (0, 0), 3) / np.maximum(cv2.GaussianBlur(w, (0, 0), 3), 1e-3)
        v = np.where(core, z, g)
        a, b = nd.distance_transform_edt(~m, return_distances=False, return_indices=True)
        low = ~m & (z < v[a, b] - 2.5)
        d = nd.distance_transform_edt(~low) * MM
        r = np.minimum(2.6, .3 * np.maximum(v, .1))
        t = np.clip(1 - d / r, 0, 1)
        v = v - .8 * r * (1 - np.sqrt(1 - t * t))
        # one calm surface from the core to the edge, with no step where the two meet
        s = cv2.GaussianBlur(F(v * w), (0, 0), 2.2) / np.maximum(cv2.GaussianBlur(w, (0, 0), 2.2), 1e-3)
        band = np.clip(1 - (nd.distance_transform_edt(m) - 4) / 6, 0, 1)
        out = np.where(m, v + (s - v) * band, out)
    return out


def within(a, m, s):
    """Smoothed inside one piece, without its neighbours."""
    w = F(m)
    return cv2.GaussianBlur(F(a * w), (0, 0), s) / np.maximum(cv2.GaussianBlur(w, (0, 0), s), 1e-3)


def cut(ids, z, palm, face):
    """What the maps blunt and the gouge does not. Judged against both plates, by
    the breadth and blackness of the hollows (clock-carving 2, 4, 5, 8, 11, 12, 14)."""
    out = z.copy()
    for i in (HONOUR, GLORY, WING_L, WING_R, BASE, BALL, WREATH, LOW):
        m = ids == i
        q = z.copy()
        if i in (HONOUR, GLORY):
            # Folds: ours had half the depth of hers beside sharp ridges (clock-carving 14).
            for s, k in ((26, .7), (9, .85), (4, .5)):
                d = q - within(q, m, s)
                q = q + np.where(d < 0, k, .28 * k) * d
        elif i == WREATH:
            for s, k in ((14, .9), (5, 1.0)):
                d = q - within(q, m, s)
                q = q + np.where(d < 0, k * 1.5, .5 * k) * d
        elif i == BASE:
            d = q - within(q, m, 7)
            q = q + np.where(d < 0, 1.1, .5) * d
        elif i in (WING_L, WING_R):
            # Feathers in rows, each with a dark edge upon the next (clock-carving 15).
            for s, k in ((9, 1.5), (3.5, .9)):
                d = q - within(q, m, s)
                q = q + np.where(d < 0, k, .4 * k) * d
        elif i == LOW:
            # Leaves of the palm apart from each other: between them down to the ground.
            p = within(q, m & palm, 11)
            d = np.where(palm, q - p, 0)
            q = np.where(palm, 3.6 + 1.1 * d, q)      # hardly off the ground: in the plate it is as dark as that
            ids[m & palm & (cv2.GaussianBlur(F(d), (0, 0), 1.2) < -.8)] = 0
        out = np.where(m, q, out)
        if i != LOW:
            out = np.where(m, np.maximum(out, PROUD[i] + .18 * (out - PROUD[i]) * (out < PROUD[i])), out)
        else:
            out = np.where(m & ~palm, PROUD[i] + .92 * np.maximum(out, 0), out)
    out = np.where(face, 3.5, out)
    y = np.broadcast_to(np.arange(H)[:, None], (H, W))
    return np.where(ids == TABLET, np.interp(y, [278, 686], [27, 47]), out)


def drawn(ids, z):
    """What the maps had soft or otherwise than hers, built from its profile. Places in
    pixels of the plate (.4985 mm), heights in mm."""
    yy, xx = np.mgrid[0:H, 0:W].astype(F)
    X, Y = xx * S + 100, yy * S + 96
    base = ids == BASE
    # Border of the sunk panel on the pedestal: three crisp fillets, dark between
    # (clock-carving 6). Drawn below the garland; above it the map's own step stays.
    calm = within(z, base, 22)
    free = base & (z < calm + 2.6) & (Y > 1436) & (Y < 1622)
    q = z.copy()
    for e in (-1, 1):
        line = 809 + e * (50.5 - (Y - 1441) * .024)
        u = (line - X) * -e                                           # outward from the inmost groove
        band = (u > -3) & (u < 19) & free
        flat = within(z, base & (abs(u - 8) < 11) & free, 9)
        prof = np.interp(u, [-3, -1, 0, 1, 2.6, 5, 6, 7.4, 10, 11, 12.4, 16, 19], [0, -1.8, -2.4, -1.4, 1.2, 1.2, -1.5, .9, .9, -1.3, .8, .8, 0])
        q = np.where(band, flat + prof, q)
    z = q
    # Medallion: two raised rings, a rose of five petals pierced dark (clock-carving 7).
    r, a = np.hypot(X - 810.5, Y - 1662), np.arctan2(X - 810.5, 1662 - Y)
    ring = base & (r > 50) & (r < 60)
    if ring.any():
        A = np.c_[X[ring] - 810.5, Y[ring] - 1662, np.ones(int(ring.sum()))]
        k = np.linalg.lstsq(A, z[ring], rcond=None)[0]
        plane = k[0] * (X - 810.5) + k[1] * (Y - 1662) + k[2]
        disc = np.interp(r, [0, 3, 6.5, 8, 30, 32, 35, 38, 39.5, 43, 46, 49], [3.4, 3.2, 2.2, .4, .4, 2.6, 3.0, 1.0, 1.0, 3.2, 3.2, 0])
        t = (a + np.pi / 5) % (2 * np.pi / 5) - np.pi / 5
        hole = ((r * np.cos(t) - 19) / 8.6) ** 2 + (r * np.sin(t) / (3.2 + .22 * np.clip(r - 10, 0, 18))) ** 2 < 1
        disc = np.where(hole, -4.5, disc)
        z = np.where(base & (r < 49), cv2.GaussianBlur(F(plane + disc), (0, 0), 1.), z)
    # The leaves that hold the case (clock-carving 10): one long leaf on either side springs
    # from the pedestal, runs up along the rim and thins out at the height of the hands; between
    # it and the rim one looks through in four places. Angles from straight down and radii in
    # parts of the case, read in the print without the dial, on its left; the right is its mirror.
    r = np.hypot(X - 807, Y - 795) / 264.8
    for e in (-1, 1):
        t = np.degrees(np.arctan2((X - 807) * e, Y - 795))
        outer = np.interp(t, [34, 36, 41, 45, 49, 54, 59, 64, 69, 78, 88, 92], [1.0, 1.02, 1.12, 1.165, 1.18, 1.185, 1.176, 1.14, 1.09, 1.06, 1.035, 1.0])
        hole = np.zeros(t.shape, bool)
        for at, half, deep in ((46.6, 5.5, .10), (57, 4.6, .07), (68.4, 3, .05), (75.5, 2.3, .032)):
            hole |= (((t - at) / half) ** 2 + ((r - 1.012) / deep) ** 2 < 1) & (r > 1.0)
        zone = (t > 34) & (t < 92) & (r > .97)
        ids[zone & (ids == BASE) & (r > outer) & (t > 40)] = 0
        leaf = zone & (r <= outer) & ~hole & np.isin(ids, (0, BASE, LOW))
        ids[leaf] = BASE
        ids[zone & hole & np.isin(ids, (0, BASE, LOW))] = 0
        q = np.clip((r - 1.0) / np.maximum(outer - 1.0, .01), 0, 1)
        # Hollowed blade with a rolled outer edge and three veins that run out to it.
        prof = np.interp(q, [0, .3, .55, .78, .9, 1], [22, 21, 19, 27, 28, 20])
        vein = 2.2 * np.maximum(0, np.cos(2 * np.pi * (t / 8.5 + q * .9))) ** 3 * np.sin(np.pi * np.clip(q, 0, 1)) - .6
        z = np.where(leaf & (r > 1.0), cv2.GaussianBlur(F(prof + vein), (0, 0), 1.2), z)
    z[ids == 0] = 0
    # The cloak runs out beside the last feather of the left wing, 2 mm broad: it stood up there
    # as a splinter of 23 mm. In the plate it lies as low as the feather.
    return np.where((ids == HONOUR) & (xx < 100) & (yy > 1760) & (yy < 1850), np.minimum(z, 8.5), z)


def main():
    ids, palm, face = pieces()
    ids = trim(ids)
    # Crumbs of one piece within another stood up as splinters: they go to what lies round them.
    crumb = np.zeros(ids.shape, bool)
    for i in np.unique(ids[ids != 0]):
        n, lab, st, _ = cv2.connectedComponentsWithStats(np.uint8(ids == i))
        most = st[1:, cv2.CC_STAT_AREA].max()
        for k in range(1, n):
            if st[k, cv2.CC_STAT_AREA] < min(5000, .2 * most):
                crumb |= lab == k
    a, b = nd.distance_transform_edt(crumb, return_distances=False, return_indices=True)
    print('crumbs given away, px', int(crumb.sum()))
    ids = np.where(crumb, ids[a, b], ids)
    D = cv2.imread(HERE + '/maps/depth.png', 0).astype(F)
    N = cv2.imread(HERE + '/maps/normal.png')[:, :, ::-1].astype(F) / 127.5 - 1
    N -= F([0, .02, 0])
    nz = np.maximum(N[..., 2], .28)
    g = np.dstack([-N[..., 0] / nz, N[..., 1] / nz])
    # Where a surface is calm the map still trembles a little: that is no carving.
    calm = cv2.GaussianBlur(g, (0, 0), 6)
    stir = cv2.GaussianBlur(np.linalg.norm(g - calm, axis=2), (0, 0), 4)
    g = calm + (g - calm) * np.clip((stir - .008) / .02, 0, 1)[..., None]
    gx, gy = g[..., 0] * MM, g[..., 1] * MM
    # The map draws the palm nearly in the round; in the plate its leaves lie flat on the ground.
    k = 1 - .55 * cv2.GaussianBlur(F(palm), (0, 0), 2)
    gx, gy = gx * k, gy * k
    h = GREY * (cv2.GaussianBlur(D, (0, 0), 1.2) - GROUND)
    # What is carved low is measured from the ground beside it: that map is darker in the shade of the frame.
    m = F(cv2.erode(np.uint8((ids == 0) & (D < 60)), np.ones((15, 15))))
    g = cv2.GaussianBlur(D * m, (0, 0), 70) / np.maximum(cv2.GaussianBlur(m, (0, 0), 70), 1e-3)
    h = np.where(ids == LOW, GREY * (cv2.GaussianBlur(D, (0, 0), 1.2) - np.clip(g, 5, 45)), h)
    hy, hx = np.gradient(h)
    steep = np.hypot(hx, hy) / MM
    k = np.clip((steep - 1.1) / 1.6, 0, 1)            # an edge of one thing before another: the depth map knows it better
    gx, gy = gx * (1 - k) + hx * k, gy * (1 - k) + hy * k
    for i, p in ALONG.items():
        h = np.where(ids == i, h + field(p), h)
    h[ids == 0] = 0
    z = join(ids, h, gx, gy, F(1 / 60 ** 2))
    z[ids == 0] = 0
    z = drawn(ids, rims(ids, cut(ids, z, palm, face)))
    # Nothing stands before the frame, and nothing within the ground.
    top = 92.0
    z = np.where(z > top - 8, top - 8 + 8 * np.tanh((z - top + 8) / 8), z)
    np.savez(OUT.replace('relief', 'relief-raw'), z=z.astype(F), ids=ids)
    z = np.where(ids > 0, np.where(z < 3,1.0 + 2 * np.exp(np.minimum(0, z - 3) / 4), z), 0)
    for i in range(1, 10):
        q = z[ids == i]
        print(NAMES[i].ljust(11), 'mm above the ground: 1%% %.0f  half %.0f  99%% %.0f' % tuple(np.percentile(q, [1, 50, 99])))
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    np.savez(OUT, z=z.astype(F), ids=ids, mm=MM)


if __name__ == '__main__':
    main()
