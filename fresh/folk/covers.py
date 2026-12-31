"""Bedclothes for those asleep: a cover with the sheet turned down over it, laid as cloth over the bodies of poses.py.

From ../PromenadeLab:
../LikenessLab/.venv/Scripts/python.exe -B fresh/folk/covers.py [heights] [drape] [pack]

heights   how high the sleepers lie at every place of the bed, over all 48 pictures of `lie` and `lie-side` (kept in fresh/out/folk/covers/work)
drape     the cloth: a net of threads falls on that relief and comes to rest, its edges tucked in beside and below
pack      -> public/fresh-people/folk/covers/covers.bin (the patches of people.wgsl, 32 bytes, five levels to a cover) and covers.json

`edge` in covers.json is the z of the fold over the middle of him; folk.ts draws nothing of a body that lies more than .05 beyond it.

Axes are those of `lie`: origin on the mattress under the pelvis, y up, head to -z. Patches hang on joint 4, which folk-pose.wgsl keeps still.
Known and inferred about the bedding: BEDDING below and covers.json.
"""
import json
import os
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
LAB = Path('../PromenadeLab')
ROOT = HERE.parent.parent
FOLK = ROOT / 'public' / 'fresh-people' / 'folk'
OUT = FOLK / 'covers'
WORK = ROOT / 'fresh' / 'out' / 'folk' / 'covers' / 'work'
if __name__ == '__main__':
    os.chdir(LAB)
sys.path[:0] = [p for p in (str(LAB), str(HERE)) if p not in sys.path]
from scipy import ndimage as nd

import refit
from cuts import CHILD, LADIES, PASSENGERS

STEP = .005                                                     # of the relief
X0, X1, Z0, Z1 = -.70, .70, -.80, 1.10
NX, NZ = round((X1 - X0) / STEP) + 1, round((Z1 - Z0) / STEP) + 1
KIDS = tuple(n for n in PASSENGERS if n in CHILD and CHILD[n].get('small', 2) < 1.5)
# Whom looks.bin puts to bed: robe and night by age, children under 13 in what they wear by day. The covers are laid over these.
SLEEP = {'man': ('night1', 'night2'), 'woman': ('robe1', 'robe2'), 'child': KIDS}
OF = {n: 'child' if n in KIDS else 'woman' if n in LADIES else 'man' for n in PASSENGERS}
POSES = ('lie', 'lie-side')
MIDDLE, HALF = {'lie': 0., 'lie-side': -.13}, .33                # of the berth, as folk.ts lays each pose in it; half the width of a cover
COUNTS = (120000, 45000, 15000, 5000, 1500)
CREAM, GROUND, FIGURE, SHEET = 12, 13, 14, 15                    # garments no sleeper has on: numbers of the dyes in his look
BASE = {CREAM: .50, GROUND: .50, FIGURE: .50, SHEET: .60}        # what the cloth is made in, before light and shade are worked in; grey
# Closer to the eye than it is, in millimetres (people.wgsl, `layer`; 14 is taken): coarse patches of the body are flat and would come through.
LAYER = {0: (4, 6), 1: (5, 7), 2: (7, 9), 3: (12, 15), 4: (22, 26)}
smooth = lambda x: (lambda q: q * q * (3 - 2 * q))(np.clip(x, 0, 1))
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
xs, zs = X0 + STEP * np.arange(NX), Z0 + STEP * np.arange(NZ)

BEDDING = dict(
    known=[
        'Third class: white sheet turned down over a dark cover with a large light figure, checked pillow: Byron, Olympic (c3cabin.jpg, BL24990/053). Another White Star booklet shows covers with a big round badge, star and WHITE STAR LINE (gg_29).',
        'First class: white sheet over a white quilt cut to the mattress: Harland & Wolff H1485, Olympic; white cover in A-37, Titanic (st0375).',
        'White Star Line had white damask covers with star and name woven in (tl_white-star-line-demask-blanket.jpg); for which class and ship is not said.',
        'Second class: all white: RMG 20504 (E 90) and the colour plate of 1911.',
        'Crew: iron berths by Hoskins & Sewell (1911).'],
    inferred=[
        'Every hue of the third-class cover: the pictures have no colour; it is the one the empty berths of the ship already have (textures/lower.json, counterpane).',
        'Crew: a brown blanket and no figure, as on the empty berths (berths-crew.mjs). That the hands had a sheet to turn down is a guess.',
        'That a sleeper has the cover up to the upper chest and both arms under it.'],
    dyes=dict(first={'12': 'e2e0da', '13': 'e2e0da', '14': 'e2e0da', '15': 'eae9e4'}, second={'12': 'dedbd3', '13': 'dedbd3', '14': 'dedbd3', '15': 'e8e6e0'},
              third='from the drawn cover, see `third`', crew={'12': '624735', '13': '624735', '14': '624735', '15': 'd8d2c4'}))


# ---- how high they lie

def body_of(name, level):
    from lay import Body
    with np.load(FOLK / 'poses' / (name + '.npz')) as z:
        more = {k: (z[k + '/bend'], z[k + '/away']) for k in ('legs', 'skirts') if k + '/bend' in z.files}
        return Body(name, level, more), {p: z[p] for p in POSES}


def heights(name):
    b, clips = body_of(name, 1)
    out = {}
    for pose, M in clips.items():
        H = np.full((NZ, NX), -9., 'f4')
        for k in range(0, 48, 1):
            p, _ = b.points(M[k])
            i, j = np.rint((p[:, 2] - Z0) / STEP).astype(int), np.rint((p[:, 0] - X0) / STEP).astype(int)
            on = (i >= 0) & (i < NZ) & (j >= 0) & (j < NX)
            np.maximum.at(H, (i[on], j[on]), p[on, 1])
        out[pose] = H
        # Along the bed, where the arms begin: middle of the two joints of the shoulders.
        out[pose + '/shoulder'] = float(np.mean([(M[:, 1, 2, :3] @ q + M[:, 1, 2, 3]).mean() for q in refit.new(name)['shoulder']]))
    np.savez_compressed(WORK / (name + '.npz'), **out)
    return name


# ---- the cloth

def hull(s, h):
    """The taut line over a profile."""
    keep = []
    for p in zip(s, h):
        while len(keep) > 1 and (keep[-1][0] - keep[-2][0]) * (p[1] - keep[-2][1]) >= (p[0] - keep[-2][0]) * (keep[-1][1] - keep[-2][1]):
            keep.pop()
        keep.append(p)
    return np.array(keep)


def leaning(H, slope):
    """The relief without walls: nowhere steeper than cloth of this weight hangs."""
    out = H.copy()
    d = STEP * slope
    for _ in range(90):
        before = out
        a = np.maximum.reduce([nd.shift(out, s, order=0, mode='nearest') - d * np.hypot(*s) for s in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1))])
        out = np.maximum(out, a)
        if np.abs(out - before).max() < 1e-5:
            break
    return out


def drape(key):
    group, pose = key
    H, sh = np.full((NZ, NX), -9., 'f4'), []
    for n in SLEEP[group]:
        with np.load(WORK / (n + '.npz')) as z:
            H = np.maximum(H, z[pose])
            sh.append(float(z[pose + '/shoulder']))
    rng = np.random.default_rng([1912, list(SLEEP).index(group), POSES.index(pose)])
    top = float(np.mean(sh)) + (.070 if pose == 'lie' else .060)  # where the sheet is turned: under the collar bones, both upper arms beneath
    # As wide as a berth, round its middle. What of him lies farther out (a hand, a knee) is not drawn, and the cloth comes down before it.
    left, right = MIDDLE[pose] - HALF, MIDDLE[pose] + HALF
    fall = 2.6 * np.maximum(np.minimum(xs - left, right - xs) - .012, 0)[None]
    # It is tucked in at the foot of the mattress, not at his feet.
    foot = .98 if pose == 'lie' else .90
    fall = np.minimum(fall, 3.2 * np.maximum(foot - .012 - zs, 0)[:, None])
    H = np.minimum(H, fall)
    solid = np.maximum(nd.grey_dilation(H, footprint=nd.generate_binary_structure(2, 2)), 0.)
    solid = np.maximum(nd.gaussian_filter(solid, 1.6), solid)
    # What the cloth lies on: body and mattress, falling away where it is tucked in.
    # Sheet, blankets and cover together are as thick as a finger: seams, hems and fingers do not show through them.
    lean = leaning(solid, 1.7)
    y_, x_ = np.mgrid[-5:6, -5:6]
    lean = np.maximum(nd.gaussian_filter(nd.grey_dilation(lean, footprint=x_ ** 2 + y_ ** 2 < 27), 4.), nd.gaussian_filter(nd.grey_dilation(solid, size=(5, 5)), 1.5))
    lean = nd.gaussian_filter(np.minimum(lean, fall + .010), 1.5) + .008
    # Down to the mattress all round, and only its last centimetre goes in under it.
    gap = lambda a: smooth(a / .010)
    edge = np.minimum(gap(xs - left), gap(right - xs))[None] * gap(foot - zs)[:, None]
    lean = lean * edge - .030 * (1 - edge)
    # More room towards its upper edge, where the sheet goes round it.
    lean += .010 * smooth((top + .07 - zs) / .06)[:, None] * edge
    gz, gx = np.gradient(nd.gaussian_filter(lean, 1.), STEP)

    at = lambda F, x, z: nd.map_coordinates(F, [(z - Z0) / STEP, (x - X0) / STEP], order=1, mode='nearest')
    P, dims = None, None
    for cell, rounds in ((.020, 260), (.010, 260)):
        nx, nz = int(round((right - left) / cell)) + 9, int(round((foot - top) / cell)) + 9
        if P is None:
            # The taut cloth over him, row by row, and how much is let in.
            U = np.linspace(0, 1, nx)
            rows = np.linspace(top, foot, nz)
            P, long = np.zeros((nz, nx, 3)), np.zeros(nz)
            for i, z in enumerate(rows):
                s = np.linspace(left, right, 160)
                c = hull(s, at(lean, s, np.full(160, z)))
                l = np.r_[0, np.cumsum(np.hypot(*np.diff(c, axis=0).T))]
                long[i] = l[-1]
                P[i, :, 0], P[i, :, 1], P[i, :, 2] = np.interp(U * l[-1], l, c[:, 0]), np.interp(U * l[-1], l, c[:, 1]), z
            long = nd.gaussian_filter1d(np.maximum(nd.maximum_filter1d(long, 7), long), 3)
            down = np.linalg.norm(np.diff(P, axis=0), axis=2).sum(0)
            down = nd.gaussian_filter1d(down, 4)
            P[:, :, 1] += .004 + .004 * nd.gaussian_filter(rng.normal(size=(nz, nx)), 1.5)
        else:
            f = [np.linspace(0, dims[0] - 1, nz), np.linspace(0, dims[1] - 1, nx)]
            P = np.stack([nd.map_coordinates(P[:, :, k], np.meshgrid(*f, indexing='ij'), order=3) for k in range(3)], -1)
            long = np.interp(np.linspace(0, 1, nz), np.linspace(0, 1, dims[0]), long)
            down = np.interp(np.linspace(0, 1, nx), np.linspace(0, 1, dims[1]), down)
            P[:, :, 1] += .0016 * nd.gaussian_filter(rng.normal(size=(nz, nx)), 1.2) * 3
        dims = nz, nx
        # Slack: a bed somebody has turned in is not taut; more in some places than in others.
        loose = lambda q, s, a: a * nd.gaussian_filter(rng.normal(size=(nz, nx)), s / cell) * s / cell * 3.5
        # Where it is tucked in it is drawn smooth.
        calm = smooth((nz - 1 - np.arange(nz)) * cell / .12)[:, None] * smooth(np.minimum(np.arange(nx), nx - 1 - np.arange(nx)) * cell / .07)[None]
        a = (1 + calm * (np.clip(1.078 + loose(0, .09, .026), 1.02, 1.15) - 1)) * long[:, None] / (nx - 1)
        b = (1 + calm * (np.clip(1.050 + loose(1, .10, .022), 1.005, 1.11) - 1)) * down[None] / (nz - 1)
        a, b = a[:, 1:], b[1:]
        diag = np.sqrt(a[1:] ** 2 + b[:, 1:] ** 2)
        W = np.ones((nz, nx))
        W[:, [0, -1]] = 0
        W[-1] = 0
        V = np.zeros_like(P)
        pinned = W == 0
        home = P.copy()
        dt = 1 / 90 / 2

        def pull(A, B, rest, k, only_long=False):
            """Threads between two slices of the net: hold their length, k of the way."""
            pa, pb, wa, wb = P[A], P[B], W[A], W[B]
            d = pb - pa
            l = np.sqrt((d ** 2).sum(-1)) + 1e-9
            c = (l - rest) / l * k / np.maximum(wa + wb, 1e-9)
            if only_long:
                c = np.where(l > rest, c, 0)
            d *= c[..., None]
            P[A] = pa + d * wa[..., None]
            P[B] = pb - d * wb[..., None]

        s_, e_ = slice, None
        bend = .30 if cell > .015 else .22
        for t in range(rounds):
            V[..., 1] -= 9.8 * dt
            V *= .965
            old = P.copy()
            P += V * dt * W[..., None]
            for _ in range(3):
                for o in (0, 1):
                    n = (nx - o) // 2
                    pull((s_(e_), s_(o, o + 2 * n, 2)), (s_(e_), s_(o + 1, o + 2 * n, 2)), a[:, o:o + 2 * n:2][:, :n], .9)
                    n = (nz - o) // 2
                    pull((s_(o, o + 2 * n, 2), s_(e_)), (s_(o + 1, o + 2 * n, 2), s_(e_)), b[o:o + 2 * n:2][:n], .9)
                for o in (0, 1):
                    n = (nz - o) // 2
                    I, J = s_(o, o + 2 * n, 2), s_(o + 1, o + 2 * n, 2)
                    pull((I, s_(0, -1)), (J, s_(1, e_)), diag[o:o + 2 * n:2][:n], .18)
                    pull((I, s_(1, e_)), (J, s_(0, -1)), diag[o:o + 2 * n:2][:n], .18)
                for g, k in ((2, bend), (4, bend * .5)):         # stiffness: threads that skip one, and three
                    for o in range(2):
                        cols = np.flatnonzero((np.arange(nx - g) // g) % 2 == o)
                        pull((s_(e_), cols), (s_(e_), cols + g), a[:, cols] * g, k * .5)
                        rws = np.flatnonzero((np.arange(nz - g) // g) % 2 == o)
                        pull((rws, s_(e_)), (rws + g, s_(e_)), b[rws] * g, k * .5)
                x, y, z = P[..., 0], P[..., 1], P[..., 2]
                h = at(lean, x, z)
                deep = h - y
                hit = (deep > 0) & ~pinned
                if hit.any():
                    ax, az = at(gx, x[hit], z[hit]), at(gz, x[hit], z[hit])
                    n = unit(np.stack([-ax, np.ones_like(ax), -az], -1))
                    move = (deep[hit] * n[:, 1])[:, None] * n
                    slid = P[hit] + move - old[hit]
                    slid -= n * (slid * n).sum(1, keepdims=True)
                    P[hit] += move - .45 * slid                  # wool on wool holds
                P[..., 0] = np.clip(P[..., 0], left, right)
                P[pinned] = home[pinned]
            V = (P - old) / dt
        # once more: nothing under the relief
    # Finer, with the small unrest of the weave; and off the body itself, which is steeper than what the cloth was laid on.
    fine = .004
    mz, mx = int((foot - top) / fine) + 1, int((right - left) / fine) + 1
    f = np.meshgrid(np.linspace(0, dims[0] - 1, mz), np.linspace(0, dims[1] - 1, mx), indexing='ij')
    Q = np.stack([nd.map_coordinates(P[:, :, k], f, order=3) for k in range(3)], -1)
    Q = np.stack([nd.gaussian_filter(Q[..., k], 1.6, mode='nearest') for k in range(3)], -1)
    hard = (solid + .006) * edge - .030 * (1 - edge)
    hard = nd.gaussian_filter(nd.grey_dilation(hard, size=(3, 3)), .8)
    for _ in range(3):
        lift = np.maximum(at(hard, Q[..., 0], Q[..., 2]) - Q[..., 1], 0)
        Q[..., 1] += np.maximum(nd.gaussian_filter(lift, 1.5), lift)
    np.savez_compressed(WORK / f'{group}-{pose}.npz', cloth=Q.astype('f4'), top=top, left=left, right=right, foot=foot)
    return group, pose, round(top, 3), round(left, 3), round(right, 3), round(foot, 3), 'strain %.3f' % float((np.linalg.norm(np.diff(P, axis=1), axis=2) / a).mean()), 'high %.3f' % float(Q[..., 1].max())


# ---- patches

def normals(S):
    n = np.cross(np.gradient(S, axis=0), np.gradient(S, axis=1))
    return unit(n)


def figure():
    """The drawn cover of the third class, 560 mm to the repeat: which of the three each place is, and the three colours (linear)."""
    from PIL import Image
    A = json.loads((ROOT / 'fresh' / 'textures' / 'lower.json').read_text(encoding='utf-8'))['counterpane']
    im = np.asarray(Image.open(ROOT / 'public' / 'fresh' / 'tex' / 'lowerCloth.color.png').convert('RGB')).astype(float) / 255
    n = len(im)
    a, b = (round(q * n) for q in A['u'])
    c, d = (round((1 - q) * n) for q in A['v'][::-1])
    t = im[c:d, a:b][::-1]
    start = np.array([[.36, .29, .20], [.05, .01, .015], [.20, .03, .03]])
    for _ in range(12):
        k = ((t[:, :, None] - start) ** 2).sum(-1).argmin(-1)
        start = np.array([np.median(t[k == i], 0) if (k == i).any() else start[i] for i in range(3)])
    # Veins of a thread or two in the red would be single dots in patches: left away.
    solid = nd.binary_opening(np.pad(k == 0, 4, mode='wrap'), np.ones((3, 3)))[4:-4, 4:-4]
    k = np.where((k == 0) & ~solid, 2, k)
    return k, start


def surfaces(group, pose):
    """The cover and the sheet turned over it: (places, ways they face, garment, shade) of each as nets."""
    with np.load(WORK / f'{group}-{pose}.npz') as z:
        Q = z['cloth'].astype(float)
    rng = np.random.default_rng([7, list(SLEEP).index(group), POSES.index(pose)])
    mz, mx = Q.shape[:2]
    N = normals(Q)
    N *= np.sign(N[..., 1].mean())
    y = Q[..., 1]
    # How much of the light the folds keep off each other: how far a place lies under its surroundings.
    hollow = lambda Y: np.clip(sum(w * (nd.gaussian_filter(Y, s) - Y) / s for w, s in ((9., 3), (12., 7), (10., 16))), -.10, .42)
    shade = 1 - hollow(y)
    v = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=2).mean(1))]
    u = np.linspace(0, 1, mx)
    # The sheet: over the cover for a hand and a half, round its edge, and in under it.
    wide = .175 if group != 'child' else .165
    wave = nd.gaussian_filter1d(rng.normal(size=mx), 22) * 22 ** .5 * .010 + nd.gaussian_filter1d(rng.normal(size=mx), 60) * 60 ** .5 * .014
    R = .0065
    rows = np.r_[np.linspace(-.075, -R * np.pi, 22), np.linspace(-R * np.pi, 0, 14)[1:], np.linspace(0, 1, 64)[1:]]
    m = len(rows)
    soft = nd.gaussian_filter(rng.normal(size=(64, mx)), (3, 9)) * 27 ** .5 * .0018 + nd.gaussian_filter(rng.normal(size=(64, mx)), (9, 4)) * 36 ** .5 * .0016
    creases = np.zeros((64, mx))
    for _ in range(9):                                           # slack creases aslant, as on the lower berth in Byron's picture
        c, s, l, h = rng.uniform(0, 1), rng.uniform(-.5, .5), rng.uniform(.010, .022), rng.uniform(.002, .005)
        d = (u[None] - c) * 1.0 - s * (np.linspace(0, 1, 64)[:, None] - .5) * .22
        creases += h * np.exp(-(d * 1.0 / l) ** 2)
    # Linen creases sharply: short ridges every way, each of its own length.
    X_, Y_ = np.meshgrid(u * float(np.linalg.norm(np.diff(Q[10], axis=0), axis=1).sum()), np.linspace(0, wide, 64))
    for _ in range(46):
        cx, cy, t, l, w, h = rng.uniform(0, X_.max()), rng.uniform(0, wide), rng.normal(.0, .7) + np.pi / 2 * (rng.random() < .7), rng.uniform(.02, .07), rng.uniform(.003, .007), rng.uniform(.0008, .0026)
        p, q = (X_ - cx) * np.cos(t) + (Y_ - cy) * np.sin(t), -(X_ - cx) * np.sin(t) + (Y_ - cy) * np.cos(t)
        creases += h * np.exp(-(p / l) ** 2 - (q / w) ** 2)
    soft += creases
    S, F = np.zeros((m, mx, 3)), np.zeros((m, mx, 3))
    J = np.arange(mx)
    along = unit(nd.gaussian_filter1d(np.gradient(Q, axis=0), 3, axis=0))
    for i, r in enumerate(rows):
        if r >= 0 and i >= m - 63:
            q = r
            place = q * (wide + wave)
            k = np.clip(np.interp(place, v, np.arange(mz)), 0, mz - 1.001)
            a = np.floor(k).astype(int)
            w = (k - a)[:, None]
            base, n = Q[a, J] * (1 - w) + Q[a + 1, J] * w, unit(N[a, J] * (1 - w) + N[a + 1, J] * w)
            off = 2 * R - .0080 * smooth(q / .35) + soft[min(63, i - (m - 64))] * smooth(q / .15) * (1 - .55 * smooth((q - .8) / .2))
            off += .0010 * smooth((q - .86) / .03)               # the hem is double
            S[i] = base + n * off[:, None]
        else:
            n, a = N[2], along[2]
            c = Q[0] + n * R
            if r > -R * np.pi:
                f = r / R                                       # 0 above, -pi beneath
                S[i] = c + R * (n * np.cos(f)[..., None] if np.ndim(f) else n * np.cos(f)) + a * R * np.sin(f)
            else:
                S[i] = c - n * R * 1.4 + a * (-r - R * np.pi)
    # The end of the hem comes down on the cover.
    end = S[-1] - unit(N[np.clip(np.searchsorted(v, wide + wave), 0, mz - 1), J]) * .0045
    S = np.concatenate([S, ((S[-1] + end) / 2 + along[20] * .0012)[None], end[None]])
    S[:, :, 1] = np.where(np.arange(len(S))[:, None] < 36, S[:, :, 1], np.maximum(S[:, :, 1], nd.gaussian_filter(S[:, :, 1], .8)))
    F = normals(S)
    # Out of the cloth: up over the cover, down beneath it, where the net has turned round.
    if F[60, :, 1].mean() < 0:
        F = -F
    F[-3:] = unit(F[-4] + .5 * along[20])                       # its narrow end rounds off
    t = np.r_[rows, 1.0, 1.0]
    lit = 1 - hollow(np.concatenate([np.repeat(S[36:37, :, 1], 36, 0), S[36:, :, 1]])) * .8
    lit = np.where(t[:, None] < -R * np.pi * .6, .55, lit)
    lit *= 1 - .13 * np.exp(-((t[:, None] - .845) / .008) ** 2)  # the seam of the hem
    # Under the end of the sheet the cover is dark.
    place = wide + wave
    dark = np.exp(-np.clip(v[:, None] - place[None], 0, 1) / .010) * (v[:, None] > place[None] - .01)
    shade = shade * (1 - .42 * dark)
    seen = v[:, None] > place[None] - .035
    return dict(cover=(Q, N, shade, seen, v), sheet=(S, F, lit, np.ones(S.shape[:2], bool), None))


def cells(S, seen):
    a, b = S[1:, :-1] - S[:-1, :-1], S[:-1, 1:] - S[:-1, :-1]
    c, d = S[1:, :-1] - S[1:, 1:], S[:-1, 1:] - S[1:, 1:]
    area = .5 * (np.linalg.norm(np.cross(a, b), axis=2) + np.linalg.norm(np.cross(c, d), axis=2))
    return area * seen[:-1, :-1]


def spread(area, n, rng):
    """n places spread evenly over a net whose cells have these areas: row, column, as reals."""
    g = 1.32471795724474602596
    k = np.arange(n)
    p, q = (rng.random() + k / g) % 1, (rng.random() + k / g ** 2) % 1
    rows = np.r_[0, np.cumsum(area.sum(1))]
    i = np.interp(p * rows[-1], rows, np.arange(len(rows)))
    r = np.minimum(i.astype(int), len(area) - 1)
    c = np.concatenate([np.zeros((len(area), 1)), np.cumsum(area, 1)], 1)
    c = c / np.maximum(c[:, -1:], 1e-12)
    flat = c + np.arange(len(area))[:, None]
    j = np.interp(q + r, flat.ravel(), np.arange(flat.size))
    j = np.clip(j - r * flat.shape[1], 0, flat.shape[1] - 1.001)
    return np.minimum(i, len(area) - .001), j


def pack_one(key):
    group, pose = key
    parts, (tile, _) = surfaces(group, pose), figure()
    out = []
    rng = np.random.default_rng([11, list(SLEEP).index(group), POSES.index(pose)])
    areas = {k: cells(p[0], p[3]) for k, p in parts.items()}
    whole = sum(a.sum() for a in areas.values())
    for level, count in enumerate(COUNTS):
        packs = []
        left = count
        for name, (S, N, shade, _, v) in parts.items():
            n = left if name == 'sheet' else int(round(count * areas[name].sum() / whole))
            left -= n
            i, j = spread(areas[name], n, rng)
            take = lambda A: nd.map_coordinates(A, [i, j], order=1, mode='nearest')
            p = np.stack([take(S[..., k]) for k in range(3)], 1)
            # A coarse patch stands for all it covers.
            gap = np.sqrt(whole / count)
            wide = max(0, gap / .004 * .35 - .3)
            blur = (lambda A: nd.gaussian_filter(A, (wide, wide))) if wide > .3 else (lambda A: A)
            f = unit(np.stack([take(blur(N[..., k])) for k in range(3)], 1))
            s = take(blur(shade))
            if name == 'cover':
                # The figure lies in the cloth, not in the bed: by length along the threads. The repeat is .56 m.
                across = np.linalg.norm(np.gradient(S, axis=1), axis=2)
                across = np.cumsum(across, 1) - across.sum(1, keepdims=True) / 2
                w, l = take(across), np.interp(i, np.arange(len(v)), v)
                kind = np.array([CREAM, GROUND, FIGURE])[tile[((w / .56 + .5) % 1 * len(tile)).astype(int) % len(tile), ((l / .56 + .18) % 1 * tile.shape[1]).astype(int) % tile.shape[1]]]
                grain = 1 + .035 * np.sin(l * 2 * np.pi / .0065) * (level == 0) + rng.normal(size=n) * (.045, .03, .015, 0, 0)[level]
            else:
                kind = np.full(n, SHEET)
                grain = 1 + rng.normal(size=n) * (.012, .008, 0, 0, 0)[level]
            c = np.array([BASE.get(k, .5) for k in range(16)])[kind] * np.clip(s, .35, 1.1) * grain
            c = np.rint(np.clip(c, 0, 1) ** (1 / 2.2) * 255).astype('u4')
            d = np.zeros((n, 8), 'u4')
            d[:, :3] = p.astype('f4').view('u4')
            d[:, 3] = c | c << 8 | c << 16 | LAYER[level][name == 'sheet'] << 24
            h = np.column_stack([f, np.zeros(n)]).astype('f2').view('u2').astype('u4')
            d[:, 4] = h[:, 0] | h[:, 1] << 16
            d[:, 5] = h[:, 2]
            r = np.full(n, gap * 1.24, 'f2').view('u2').astype('u4')
            d[:, 6] = r | kind.astype('u4') << 16                # as `marked` in export.py leaves it
            d[:, 7] = 4
            packs.append(d)
        out.append(np.concatenate(packs))
    return group, pose, out, whole


KEYS = [(g, p) for g in SLEEP for p in POSES]


def pack(pool):
    OUT.mkdir(parents=True, exist_ok=True)
    start, covers = 0, {}
    total, times = np.zeros((16, 3)), np.zeros(16)
    with open(OUT / 'covers.bin', 'wb') as f:
        for group, pose, levels, area in pool.map(pack_one, KEYS):
            rows = []
            for level, d in enumerate(levels):
                if level == 1:
                    c, k = (d[:, 3:4].copy().view('u1').reshape(-1, 4)[:, :3] / 255.) ** 2.2, d[:, 6] >> 16
                    for q in np.unique(k):
                        total[q] += c[k == q].sum(0)
                        times[q] += (k == q).sum()
                f.write(d.tobytes())
                rows.append([start, len(d)])
                start += len(d)
            with np.load(WORK / f'{group}-{pose}.npz') as z:
                a = {q: round(float(z[q]), 3) for q in ('left', 'right', 'foot')}
            d = levels[0]                                        # the fold itself, over the middle of him: where the sheet comes nearest to his chin
            p = d[:, :3].copy().view('f4')[(d[:, 6] >> 16) == SHEET]
            a['edge'] = round(float(np.percentile(p[(abs(p[:, 0] - (0. if pose == 'lie' else -.05)) < .04), 2], .5)), 3)
            covers.setdefault(group, {})[pose] = dict(levels=rows, **a, middle=MIDDLE[pose], square_metres=round(area, 2))
    third = figure()[1] ** (1 / 2.2)
    hexed = lambda c: ''.join('%02x' % int(round(q * 255)) for q in np.clip(c, 0, 1))
    third = {str(k): hexed(third[i]) for i, k in enumerate((CREAM, GROUND, FIGURE))} | {'15': 'e2ded2'}
    meta = dict(patches=start, bytes=start * 32, covers=covers, of=OF, edge={n: {p: covers[g][p]['edge'] for p in POSES} for n, g in OF.items()}, groups={str(CREAM): 'light parts of the figure', str(GROUND): 'ground of the cover', str(FIGURE): 'figure', str(SHEET): 'sheet'},
                made={str(k): [round(float(q), 4) for q in total[k] / times[k]] for k in (CREAM, GROUND, FIGURE, SHEET)}, third=third, bedding=BEDDING)
    (OUT / 'covers.json').write_text(json.dumps(meta, indent=1), encoding='utf-8')
    print('covers.bin', start, 'patches', round(start * 32 / 1e6, 1), 'MB', meta['made'], third)


def main():
    WORK.mkdir(parents=True, exist_ok=True)
    want = [a for a in sys.argv[1:] if a in ('heights', 'drape', 'pack')] or ['heights', 'drape', 'pack']
    names = [a for a in sys.argv[1:] if a in PASSENGERS]
    with ProcessPoolExecutor(7) as pool:
        if 'heights' in want:
            for n in pool.map(heights, names or [n for v in SLEEP.values() for n in v]):
                print(n, end=' ', flush=True)
            print()
        if 'drape' in want:
            for r in pool.map(drape, [k for k in KEYS if not any(a in SLEEP for a in sys.argv[1:]) or k[0] in sys.argv[1:]]):
                print(*r, flush=True)
        if 'pack' in want:
            pack(pool)


if __name__ == '__main__':
    main()
