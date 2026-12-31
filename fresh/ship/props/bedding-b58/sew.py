"""Sews, fills and lays down the bedding of B-58, once; what comes of it is kept
in forms.npz beside this file, and bedding-b58.py makes the mesh and the sheet.

    python fresh/ship/props/bedding-b58/sew.py [quilt] [pillows]

Creases of a stuffed cloth are where it is too long for the way it must go. So
none is drawn here: two sheets of cloth are sewn together along the seams that
H1728 shows, cut a few per cent larger than the seam, filled, and let down on
the mattress between the boards. The creases come by themselves, and lie as in
the photograph: across the border, and out from every tuft.

Taken from H1728: outline, the seam that runs round, places of the tufts as far
as they can be seen, how thick it lies. Inferred: how much too large the cloth
is, how hard it is filled, all that the picture hides.

Metres, axes of the bed: +x foot, +y room, z up. Cloth: i from the foot to the
head, j from the room side to the wall. Position-based dynamics, small steps.
"""
import math
import os
import sys

os.environ.setdefault('NUMBA_NUM_THREADS', str(max(2, (os.cpu_count() or 4) // 3)))
import numpy as np
from numba import njit, prange
from scipy.ndimage import gaussian_filter, zoom

HERE = os.path.dirname(os.path.abspath(__file__))
TOP, EDGE, ROUND = .632, .578, .045          # mattress under its sheet: top, half breadth, rounding
LEVELS = int(os.environ.get('SEW_LEVELS', 3))  # 1 or 2: a coarse trial
BOARD = .5855                              # inner face of the boards
FOOT, HEAD = .940, -.945                     # inner faces of the ends


@njit(parallel=True, cache=True)
def pull(P, L, di, dj, k, only):
    """Holds each pair (i, j), (i + di, j + dj) of one sheet at its length. `only`:
    -1 the pair resists being pushed together as well, 1 being drawn apart alone."""
    n, m = P.shape[:2]
    a = max(di, 1) if di else 0
    for c in range(2):
        if di:
            for i in prange(n - di):
                if (i // a) % 2 != c:
                    continue
                for j in range(max(0, -dj), min(m, m - dj)):
                    _one(P, i, j, i + di, j + dj, L[i, j], k, only)
        else:
            for i in prange(n):
                for j in range(m - dj):
                    if (j // dj) % 2 == c:
                        _one(P, i, j, i, j + dj, L[i, j], k, only)


@njit(inline='always')
def _one(P, i, j, a, b, l, k, only):
    if l <= 0:
        return
    x, y, z = P[a, b, 0] - P[i, j, 0], P[a, b, 1] - P[i, j, 1], P[a, b, 2] - P[i, j, 2]
    d = math.sqrt(x * x + y * y + z * z) + 1e-12
    if only > 0 and d < l:
        return
    s = .5 * k * (d - l) / d
    P[i, j, 0] += s * x
    P[i, j, 1] += s * y
    P[i, j, 2] += s * z
    P[a, b, 0] -= s * x
    P[a, b, 1] -= s * y
    P[a, b, 2] -= s * z


@njit(parallel=True, cache=True)
def join(A, B, gap):
    """Seams: the two sheets lie `gap` apart there, or meet (edge)."""
    n, m = A.shape[:2]
    for i in prange(n):
        for j in range(m):
            g = gap[i, j]
            if g < 0:
                continue
            x, y, z = A[i, j, 0] - B[i, j, 0], A[i, j, 1] - B[i, j, 1], A[i, j, 2] - B[i, j, 2]
            d = math.sqrt(x * x + y * y + z * z) + 1e-12
            if d > g:
                s = .5 * (d - g) / d
                A[i, j, 0] -= s * x
                A[i, j, 1] -= s * y
                A[i, j, 2] -= s * z
                B[i, j, 0] += s * x
                B[i, j, 1] += s * y
                B[i, j, 2] += s * z


@njit(parallel=True, cache=True)
def fill(A, B, VA, VB, press, thick, dt):
    """The down pushes the two sheets apart, less the thicker it lies."""
    n, m = A.shape[:2]
    for i in prange(1, n - 1):
        for j in range(1, m - 1):
            x, y, z = A[i, j, 0] - B[i, j, 0], A[i, j, 1] - B[i, j, 1], A[i, j, 2] - B[i, j, 2]
            f = press[i, j] * (1 - math.sqrt(x * x + y * y + z * z) / thick) * dt
            if f > 0:
                _push(A, VA, i, j, f)
                _push(B, VB, i, j, -f)


@njit(inline='always')
def _push(P, V, i, j, f):
    ux, uy, uz = P[i + 1, j, 0] - P[i - 1, j, 0], P[i + 1, j, 1] - P[i - 1, j, 1], P[i + 1, j, 2] - P[i - 1, j, 2]
    vx, vy, vz = P[i, j + 1, 0] - P[i, j - 1, 0], P[i, j + 1, 1] - P[i, j - 1, 1], P[i, j + 1, 2] - P[i, j - 1, 2]
    # i runs toward -x and j toward -y, so u x v looks up
    x, y, z = uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx
    l = math.sqrt(x * x + y * y + z * z) + 1e-12
    V[i, j, 0] += f * x / l
    V[i, j, 1] += f * y / l
    V[i, j, 2] += f * z / l


@njit(parallel=True, cache=True)
def stop(P, Q, rub, H, hx, hy, hd, xlo, xhi, ylo, yhi, tops):
    """What cloth cannot pass: a floor of heights H, the ends, the boards."""
    n, m = P.shape[:2]
    for i in prange(n):
        for j in range(m):
            p = P[i, j]
            hit = False
            u, v = (p[0] - hx) / hd, (p[1] - hy) / hd
            a, b = int(u), int(v)
            if 0 <= a < H.shape[0] - 1 and 0 <= b < H.shape[1] - 1:
                fu, fv = u - a, v - b
                h = (H[a, b] * (1 - fu) + H[a + 1, b] * fu) * (1 - fv) + (H[a, b + 1] * (1 - fu) + H[a + 1, b + 1] * fu) * fv
                if p[2] < h:
                    gx, gy = (H[a + 1, b] - H[a, b]) / hd, (H[a, b + 1] - H[a, b]) / hd
                    k = (h - p[2]) / (1 + gx * gx + gy * gy)
                    k = min(k, .02)
                    p[0] -= gx * k
                    p[1] -= gy * k
                    p[2] += k
                    hit = True
            if p[0] > xhi:
                p[0] = xhi
                hit = True
            if p[0] < xlo:
                p[0] = xlo
                hit = True
            if p[1] < -.606:                       # the wall of the room
                p[1] = -.606
                hit = True
            if tops:
                if p[1] < ylo and p[2] < .799:
                    p[1] = min(ylo, p[1] + .004)
                    hit = True
                # the open board: full height to x -.249, then its sweep
                t = .765 if p[0] < -.222 else .579 + .186 * max(0., min(1., (-.115 - p[0]) / .107)) ** 1.6 if p[0] < -.026 else 0.
                if p[1] > yhi and p[2] < t:
                    p[1] = max(yhi, p[1] - .004)
                    hit = True
            if hit:
                p[0] += (Q[i, j, 0] - p[0]) * rub
                p[1] += (Q[i, j, 1] - p[1]) * rub


def noise(shape, sigma, rng, amp=1.):
    a = gaussian_filter(rng.standard_normal(shape), sigma, mode='nearest')
    return a / a.std() * amp


def settle(A, B, L, gap, press, thick, floor, *, steps, bend=.12, keep=.985, tops=True, xlo=-9., xhi=9., rub=.5, slide=.06, iters=2, weight=9.8, say=''):
    """L: lengths for each way (di, dj). `rub`: how the cloth holds where it lies,
    `slide`: the same while it is still filling and must be let draw in."""
    H, hx, hy, hd = floor
    dt = 1 / 900
    VA, VB = np.zeros_like(A), np.zeros_like(B)
    for s in range(steps):
        cool = keep if s < steps * .8 else keep - .06
        VA[..., 2] -= weight * dt
        VB[..., 2] -= weight * dt
        fill(A, B, VA, VB, press, thick, dt)
        A0, B0 = A.copy(), B.copy()
        for V in (VA, VB):
            np.clip(V, -3, 3, out=V)
        A += VA * dt
        B += VB * dt
        for _ in range(iters):
            for P in (A, B):
                for (di, dj), l in L.items():
                    far = abs(di) + abs(dj) > 1 and not (abs(di) == 1 and abs(dj) == 1)
                    pull(P, l, di, dj, bend if far else .35 if di and dj else 1., -1)
            join(A, B, gap)
            for P, Q in ((A, A0), (B, B0)):
                stop(P, Q, rub if s > steps * .7 else slide, H, hx, hy, hd, xlo, xhi, -BOARD, BOARD, tops)
        VA[:] = (A - A0) / dt * cool
        VB[:] = (B - B0) / dt * cool
        if s % 200 == 0:
            print(say, s, f'thick {np.percentile(np.linalg.norm(A - B, axis=2), [50, 95]).round(4)} speed {np.abs(VA).mean():.3f}', flush=True)
    if not np.isfinite(A).all():
        raise SystemExit('the cloth flew apart')
    return A, B


def lengths(n, m, du, dv, seam_u=None, seam_v=None, take=1.):
    """Rest lengths. seam_*: 0 to 1, where the thread has drawn the cloth in to `take`."""
    d = math.hypot(du, dv)
    one = np.ones((n, m))
    U = du * (one if seam_u is None else 1 - (1 - take) * seam_u)
    V = dv * (one if seam_v is None else 1 - (1 - take) * seam_v)
    return {(1, 0): U, (0, 1): V, (1, 1): d * one, (1, -1): d * one, (2, 0): 2 * U, (0, 2): 2 * V}


def finer(P, n, m):
    return np.stack([zoom(P[..., c], (n / P.shape[0], m / P.shape[1]), order=1, grid_mode=False) for c in range(3)], 2)


def bedtop(extra=None):
    """The mattress as a floor of heights, 5 mm apart, its long edges round."""
    d = .005
    x, y = np.arange(-1.1, 1.1, d), np.arange(-.75, .75, d)
    X, Y = np.meshgrid(x, y, indexing='ij')
    e = np.abs(Y) - (EDGE - ROUND)
    H = np.where(e <= 0, TOP, np.where(e < ROUND, TOP - ROUND + np.sqrt(np.maximum(0, ROUND ** 2 - np.maximum(e, 0) ** 2)), .30))
    if extra is not None:
        H = np.maximum(H, extra)
    return H, x[0], y[0], d


# --- the eiderdown -----------------------------------------------------------------
LONG, WIDE = 1.47, 1.190          # as it lies, along the edges
# Two seams run round it, .13 and .285 from the edge (.03 less on the room side, where
# the edge has drawn in: its lower line would hang 9 cm too low otherwise). H1728 laid flat shows a line of
# light at .125 on the room side, at .30 on the wall side and .28 at the head, and dark
# lines at .12 and .26 at the foot: two frames, of which each side shows what the light finds.
BANDS = (.130, .285)
LOOSE = 1.16                    # cloth to seam
FAR = -.5845                      # its edge at the wall
# Tufts: [from the foot edge, from the edge at the room side], m. The first eight
# were read in H1728 laid flat, as dark short creases that meet, to 2 or 3 cm; the
# rest go on at the same distance where the picture is too flat to tell.
READ = [(.37, .55), (.53, .71), (.35, .76), (.53, .46), (.70, .65), (.68, .41), (.83, .52), (.86, .79), (.98, .66), (1.01, .42), (1.08, .80), (.69, .83), (1.10, .55)]


def quilt():
    rng = np.random.default_rng(1728)
    A = B = None
    uneven = noise((50, 40), 1.6, rng, .42)              # down gathers in lumps, the same at every fineness
    # Between the boards it is too broad for the bed: in H1728 it climbs the open board to
    # its upper edge there. So its edge lies turned under, and lifts it. Inferred.
    base = bedtop()
    X, Y = np.meshgrid(base[1] + np.arange(base[0].shape[0]) * base[3], base[2] + np.arange(base[0].shape[1]) * base[3], indexing='ij')
    s = lambda q: np.clip(q, 0, 1) ** 2 * (3 - 2 * np.clip(q, 0, 1))
    base = (base[0] + .042 * s((-.06 - X) / .20) * s((Y - .34) / .18) * (Y < .60),) + base[1:]
    # The last fineness only sharpens the folds it is given: with full pressure and few
    # rounds of pulling the fine cloth stretches, and its creases are blown flat.
    for h, steps, full, iters in ((.0108, 1500, 1., 4), (.0054, 1000, 1., 4), (.0030, 130, .5, 10))[:LEVELS]:
        n, m = round(LONG / h) + 1, round(WIDE / h) + 1
        u, v = np.linspace(0, LONG, n), np.linspace(0, WIDE, m)
        U, V = np.meshgrid(u, v, indexing='ij')
        # The seam wavers a little, as one sewn through down does.
        wob = lambda t, k: .005 * np.sin(t * 7 + k) + .003 * np.sin(t * 17 + 2 * k)
        across, along = np.zeros((n, m), bool), np.zeros((n, m), bool)    # seams running across the bed, and along it
        for q, b in enumerate(BANDS):
            su = np.minimum(np.abs(U - b - wob(V, 1 + q)), np.abs(LONG - U - b - wob(V, 2 + q)))
            c = b - .03
            sv = np.minimum(np.abs(V - c - wob(U, 3 + q)), np.abs(WIDE - V - b - wob(U, 4 + q)))
            across |= (su < h * .75) & (V > c - .01)& (V < WIDE - b + .01)
            along |= (sv < h * .75) & (U > b - .01) & (U < LONG - b + .01)
        rim = np.zeros((n, m), bool)
        rim[[0, -1]] = rim[:, [0, -1]] = True
        gap = np.full((n, m), -1.)
        gap[across | along] = .002
        gap[rim] = 0
        for a, b in READ:
            gap[np.hypot(U - a, V - b + .045) < max(.0075, h * .75)] = .003
        near = lambda M: np.clip(gaussian_filter(M.astype(float), .004 / h) / gaussian_filter(M.astype(float), .004 / h).max(), 0, 1)
        eu, ev = np.zeros((n, m)), np.zeros((n, m))
        eu[:, [0, -1]] = 1
        ev[[0, -1]] = 1
        L = lengths(n, m, LOOSE * h, LOOSE * h, np.maximum(near(along), eu), np.maximum(near(across), ev), 1 / LOOSE)
        press = 38 * full * np.clip(1 + zoom(uneven, (n / 50, m / 40), order=1), .25, 2.)
        if A is None:
            x, y = FOOT - .004 - U, FAR + WIDE - V                          # spread out flat, then let fall
            y = y - .015 * np.clip((x + .1) / .3, 0, 1) - .024 * np.clip((x + .1) / 1.04, 0, 1)                  # and a little askew: at the foot its edge hangs less low
            lie = np.stack([x, y, np.full_like(x, TOP + .012)], 2)
            over = np.maximum(0, y - .56)                                   # what hangs over the edge of the mattress
            lie[..., 1] -= over * .55
            lie[..., 2] -= over * .60
            # on the head half it stands up along the board instead
            up = np.clip((-.10 - x) / .15, 0, 1)
            lie[..., 1] = np.where(y > .56, .56 * up + lie[..., 1] * (1 - up), lie[..., 1])
            lie[..., 2] += over * 1.5 * up
            B = lie + noise((n, m), 1.5, rng, .0006)[..., None]
            A = lie + [0, 0, .012] + noise((n, m), 1.5, rng, .0012)[..., None]
        else:
            A, B = finer(A, n, m), finer(B, n, m)
            A[..., 2] += noise((n, m), 1.6, rng, .0003)
        A, B = settle(A, B, L, gap, press, .115, base, steps=steps, bend=.06, xhi=FOOT, slide=.2, iters=iters, weight=5., say=f'quilt {h * 1000:.1f} mm')
    return {'quilt_a': A.astype(np.float32), 'quilt_b': B.astype(np.float32), 'quilt_seam': gap.astype(np.float32)}


# --- the pillows --------------------------------------------------------------------
PW, PD = .690, .505               # of the case laid flat: across the bed, along it


def tops(P, base):
    """Heights of what lies there, for the next to lie on."""
    H, x0, y0, d = base
    G = H.copy()
    Q = P.reshape(-1, 3)
    a, b = ((Q[:, 0] - x0) / d).round().astype(int), ((Q[:, 1] - y0) / d).round().astype(int)
    np.maximum.at(G, (a, b), Q[:, 2] + .001)
    return G, x0, y0, d


def pillow(rng, mid, tilt, roll, turn, floor, name, press=62., thick=.27, tops_=False):
    A = B = None
    uneven = noise((26, 34), 2.0, rng, .45)
    for h, steps, full, iters in ((.0100, 1500, 1., 4), (.0050, 900, 1., 4), (.0030, 110, .6, 10))[:LEVELS]:
        n, m = round(PD / h) + 1, round(PW / h) + 1
        U, V = np.meshgrid(np.linspace(-PD / 2, PD / 2, n), np.linspace(-PW / 2, PW / 2, m), indexing='ij')
        gap = np.full((n, m), -1.)
        gap[[0, -1]] = 0
        gap[:, [0, -1]] = 0
        # The down does not reach the very corners of the case: round ears, not horns.
        cu, cv = np.maximum(0, np.abs(U) - PD / 2 + .035), np.maximum(0, np.abs(V) - PW / 2 + .035)
        gap[np.hypot(cu, cv) > .035] = .001
        L = lengths(n, m, h, h)
        p = press * full * np.clip(1 + zoom(uneven, (n / 26, m / 34), order=1), .2, 2.)
        if A is None:
            x, y, z = -U * .92, -V * .92, np.zeros_like(U)                           # i toward the head, j toward the wall
            z = z - x * math.sin(tilt) + y * math.sin(roll)
            x = x * math.cos(tilt)
            c, s = math.cos(turn), math.sin(turn)
            lie = np.stack([mid[0] + x * c - y * s, mid[1] + x * s + y * c, mid[2] + z], 2)
            B, A = lie + noise((n, m), 1.5, rng, .0008)[..., None], lie + [0, 0, .01] + noise((n, m), 1.5, rng, .0008)[..., None]
        else:
            A, B = finer(A, n, m), finer(B, n, m)
        A, B = settle(A, B, L, gap, p, thick, floor, steps=steps, bend=.10, tops=tops_, xlo=HEAD, rub=.75, slide=.35, keep=.965, iters=iters, say=f'{name} {h * 1000:.1f} mm')
    print(name, 'lies', A.reshape(-1, 3).min(0).round(3), A.reshape(-1, 3).max(0).round(3))
    return A, B


def pillows():
    rng = np.random.default_rng(58)
    # The two that show stand 4 cm higher in H1728 than two pillows on a flat mattress
    # bring them: something, a bolster or a raised head, lies under all. Inferred.
    x = np.arange(-1.1, 1.1, .005)
    out, floor = {}, bedtop((TOP + .07 * np.clip((-.52 - x) / .22, 0, 1))[:, None] * (np.abs(np.arange(-.75, .75, .005)) < EDGE - .03))
    # Two flat, two on them leaning at the head; the one at the room side lies over its neighbour.
    for k, (mid, tilt, roll, turn) in enumerate([((-.735, -.292, .76), .10, 0, .02), ((-.755, .285, .76), .10, 0, -.03),
                                                 ((-.640, -.305, 1.01), .36, 0, .03), ((-.680, .262, 1.03), .34, -.03, -.05)]):
        A, B = pillow(rng, mid, tilt, roll, turn, floor, f'pillow {k}', press=62., thick=.27, tops_=k < 2)
        out[f'pillow{k}_a'], out[f'pillow{k}_b'] = A.astype(np.float32), B.astype(np.float32)
        floor = tops(A, floor)
        if k == 1:                                         # the upper two may also lie on the eiderdown and the edges of the boards
            floor = tops(np.load(os.path.join(HERE, 'forms.npz'))['quilt_a'], floor)
            y = np.arange(-.75, .75, .005)
            floor[0][x < -.22] = np.maximum(floor[0][x < -.22], np.where((y > .575) & (y < .635), .768, np.where((y < -.575) & (y > -.635), .802, 0.)))
        floor =(np.maximum(floor[0], gaussian_filter(floor[0], 1)),) + floor[1:]
    return out


if __name__ == '__main__':
    path, what = os.path.join(HERE, 'forms.npz'), sys.argv[1:] or ['quilt', 'pillows']
    have = dict(np.load(path)) if os.path.exists(path) else {}
    for w in what:
        have.update({'quilt': quilt, 'pillows': pillows}[w]())
    np.savez_compressed(path, **have)
    print({k: v.shape for k, v in have.items()})
