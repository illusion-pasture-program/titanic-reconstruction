"""The iceberg, worked out once: fresh/app/berg.bin.

    python fresh/bake-berg.py            a minute or two; writes the berg
    python fresh/bake-berg.py --quick    a quarter as fine, into fresh/out/berg-quick.bin
    python fresh/bake-berg.py --look <folder>   grey pictures of it from four sides as well

Evidence, and what is a guess: fresh/crew/props/iceberg.md. In short: a `blue berg` as
Captain Wood photographed one there two days before (steep high end, saddle, second peak);
as high as the boat deck or a little more (Olliver, Scarrott, Fleet, Lee); black where she
met it, with a white fringe along the top, and white on its other side (Lee, 2441-2442).

Metres in the berg's own frame: u the way the ship points as she strikes, v to port, which
is towards her side, w over the still sea. Its middle is `BLOW` of ship/berg-way.mjs.

The form is one field, below nothing inside the ice. It is made of what shapes a real one:
broken faces where it calved, each a plane of its own (three sizes); melt that rounds what is
old; runnels down the slopes; the notch the sea cuts at the waterline, and older notches that
lie aslant since it last rolled; clear blue seams. What stands out of the water gets a net at
five sizes, and every corner knows its place on the next coarser net: so berg.ts can let one
slide into the other without a jump. What lies below gets one coarse net, for the tests.
"""
import gzip, json, os, struct, sys, time
from pathlib import Path
HERE = Path(__file__).resolve().parent
os.environ.setdefault('NUMBA_CACHE_DIR', str(HERE / 'out' / 'numba-berg'))
import numpy as np
import numba as nb
from math import floor, sqrt, exp

QUICK = '--quick' in sys.argv
LOOK = sys.argv[sys.argv.index('--look') + 1] if '--look' in sys.argv else None
SIZES = [(.30, 1), (.60, 0), (1.2, 0)] if QUICK else [(.15, 2), (.30, 1), (.60, 0), (1.2, 0), (2.4, 0)]   # metres of a cube, and how much of the small forms it can hold
LU, LV = 256, 128                                    # corners of the lower net
UP, LOW = (-3.0, -5.0, -3.2), (-1.0, -5.0, -26.0)    # middle of the waterline; where the rays of the lower net start
nb.set_num_threads(min(nb.get_num_threads(), 10))    # others work on this machine too
rng = np.random.default_rng(1912)
_p = rng.permutation(4096); PERM = np.concatenate([_p, _p]).astype(np.int64)
_g = rng.normal(size=(4096, 3)); GRAD = _g / np.linalg.norm(_g, axis=1, keepdims=True)
RAND = rng.random((4096, 4))
fast = nb.njit(fastmath=True, cache=True)


@fast
def key(i, j, k):
    return PERM[(PERM[(PERM[i & 4095] + j) & 4095] + k) & 4095]


@fast
def noise3(u, v, w, su, sv, sw, seed):
    """Gradient noise, about -1 to 1. s: metres of one swell of it."""
    x = u / su + seed * 17.31; y = v / sv + seed * 17.31; z = w / sw + seed * 17.31
    i = int(floor(x)); j = int(floor(y)); k = int(floor(z)); x -= i; y -= j; z -= k
    a = x * x * x * (x * (x * 6 - 15) + 10); b = y * y * y * (y * (y * 6 - 15) + 10); c = z * z * z * (z * (z * 6 - 15) + 10); out = 0.
    for n in range(8):
        p = n & 1; q = n >> 1 & 1; r = n >> 2 & 1; g = key(i + p, j + q, k + r)
        out += (GRAD[g, 0] * (x - p) + GRAD[g, 1] * (y - q) + GRAD[g, 2] * (z - r)) * (a if p else 1 - a) * (b if q else 1 - b) * (c if r else 1 - c)
    return out * 1.7


@fast
def noise(u, v, w, s, seed):
    return noise3(u, v, w, s, s, s, seed)


@fast
def facets(u, v, w, su, sv, sw, seed):
    """Broken ice: space falls into cells, each with a plane of its own. Gives how far that
    plane stands out here (-1 to 1) and how near the crack to the next cell is (0 at it)."""
    x = u / su + seed * 23.7; y = v / sv + seed * 23.7; z = w / sw + seed * 23.7
    i = int(floor(x)); j = int(floor(y)); k = int(floor(z)); best = 9.; second = 9.; val = 0.
    for a in range(i - 1, i + 2):
        for b in range(j - 1, j + 2):
            for c in range(k - 1, k + 2):
                h = key(a, b, c); dx = x - (a + .15 + .7 * RAND[h, 0]); dy = y - (b + .15 + .7 * RAND[h, 1]); dz = z - (c + .15 + .7 * RAND[h, 2]); l = dx * dx + dy * dy + dz * dz
                if l < best:
                    second = best; best = l; g = (h + 7) & 4095
                    val = (dx * GRAD[g, 0] + dy * GRAD[g, 1] + dz * GRAD[g, 2]) * 1.5 + (RAND[h, 3] - .5) * .5
                elif l < second: second = l
    return val, sqrt(second) - sqrt(best)


@fast
def ease(a, b, x):
    k = (x - a) / (b - a); k = 0. if k < 0 else 1. if k > 1 else k; return k * k * (3 - 2 * k)


@fast
def smax(a, b, k):
    h = k - abs(a - b); return max(a, b) + (h * h / k * .25 if h > 0 else 0.)


@fast
def bell(x):
    return exp(-x * x) if abs(x) < 4 else 0.


@fast
def calved(u, v, w):
    """How freshly broken it is here: 1 on the high face towards her and the end that met her, 0 where it is old and melted round."""
    a = ease(-9, 7, v - .55 * (u + 6) + 4 * noise(u, v, w, 11, 3)) * ease(17, 5, u)
    return a * ease(1.4, 5.5, w + 1.5 * noise(u, v, w, 6, 4))


@fast
def field(u, v, w, fine):
    # Wide, slow bends, so that nothing runs straight for long.
    big = noise(u, v, w, 19, 1); mid = noise(u, v, w, 7.5, 2); uu = u + 2.4 * big + .7 * mid; vv = v + 2.0 * noise(u, v, w, 16, 5) + .6 * mid
    # What stands out of the water. The high end: a ridge from its horn down towards the saddle.
    ridge = 19.9 - .30 * max(uu + 14.5, 0.) ** 1.12 - 1.02 * max(-16.5 - uu, 0.) ** 1.25
    rv = .4 - .16 * (uu + 14)                             # where the ridge runs, seen from above
    far = max(rv - vv, 0.); near = max(vv - rv, 0.)
    high = ridge - .93 * far ** 1.06 - .95 * near + 2.2 * bell((uu + 13.5) / 3.6) * bell((vv - .7) / 5.0)
    a = uu - 20.5; b = vv + 3.5; low = 13.4 - max(max(1.35 * a + .2 * b, -.50 * a - .25 * b), max(.95 * b - .15 * a, -.80 * b + .22 * a))   # a tooth, not a dome
    top = smax(smax(high, low, 2.4), 3.7 + .9 * big - .07 * abs(uu - 6), 3.0)
    # The old slopes are fluted from the crest down, and between the flutes the crest stands up in teeth.
    flute = noise3(u, v, w, 3.1, 3.1, 60, 18); top += (.8 * (.5 - abs(flute) * 1.6) + .7 * noise3(u, v, w, 4.6, 4.6, 60, 19)) * ease(2, 9, top)
    # Its outline: steep sides. Towards the ship it stands back from the spur below by more than
    # her side flares out over it, or the ice would go through her forecastle.
    c = calved(u, v, w)
    out = vv * .985 + .17 * uu - 5.6 + .20 * max(w, 0.)
    out = smax(out, vv * .80 + .60 * uu - 14.5, 2.6); out = smax(out, uu - 31.0 + .15 * w, 2.6); out = smax(out, uu * .82 - vv * .57 - 28.5, 2.6)
    out = smax(out, -vv - 20.5 + .22 * w, 2.6); out = smax(out, -uu * .70 - vv * .71 - 24.0 + .25 * w, 2.6); out = smax(out, -uu * .93 + vv * .36 - 23.0 + .34 * w, 2.6); out = smax(out, -uu * .62 + vv * .78 - 19.6, 2.6)
    # Below, it swells out and then draws in to its keel.
    d = max(-w, 0.); out -= 5.0 * ease(0, 14, d) * (1 - ease(20, 58, d) * 3.4)
    # The spur she struck, five to eight metres down: a tongue of ice towards her side.
    if w < 2 and vv > -5: out = min(out, smax((vv - 14.6) + .9 * noise(u, v, w, 5, 8), smax(abs(w + 6.6) - 1.7 - .04 * (18 - vv), abs(uu + 5.5) - 13.5, 1.2), 2.0))
    f = max(smax((w - top) * .74, out, .8), -(w + 61 + 5 * big))
    if f > 5 or f < -6: return f                          # far from the face: the small forms do not reach here
    # The sea eats a notch at the waterline and leaves a foot below it.
    old = 1 - c; wob = .22 * noise(u, v, w, 4.2, 9) + .10 * noise(u, v, w, 1.3, 10)
    f += .95 * bell((w - .62 - wob) / .60) * min(max(.65 + .5 * noise(u, v, w, 8, 11), .2), 1.1) - .55 * bell((w + .85 - wob) / .55)
    # It lay otherwise before: old waterlines aslant, one above another, on what has not broken since.
    a = w - .155 * u + .06 * v; b = w + .085 * u - .11 * v
    f += old * ease(1.6, 3, w) * min(max(.35 + .9 * noise(u, v, w, 9, 20), 0.), .8) * (.42 * bell((a - 6.2 - wob) / .42) - .26 * bell((a - 5.2 - wob) / .5) + .30 * bell((b - 9.4 - wob) / .36) + .22 * bell((a - 3.4 - wob) / .30))
    # Broken faces of three sizes; melt takes their edges on the old side.
    x, e = facets(u, v, w, 8.5, 7.5, 12, 1); thin = 1 - .55 * ease(10, 18, w); f += x * (1.30 * c + 1.0 * ease(1, 5, w)) * thin + c * bell(e / .035) * .45 * thin
    x, e = facets(u, v, w, 2.9, 2.6, 4.2, 2); f += x * (.46 * c + .24 * ease(1, 4, w)) * thin + c * bell(e / .05) * .12 * thin
    f += .55 * mid * (1 - .5 * c) * thin
    # Deep cracks right through the high end, aslant.
    if w > 2:
        n = .9 * noise(u, v, w, 5, 12); k = ease(2, 5, w) * (1 - .9 * ease(8, 14, w))   # shallow near the top: it is thin there
        f += k * (1.3 * bell((u * .86 + v * .22 + w * .30 + 8.2 + n) / .28) + 1.2 * bell((u * .80 - v * .31 - w * .25 + 19.0 + n) / .20) + .7 * bell((u * .35 + v * .75 + w * .5 - 13.6 + n) / .16))
    if fine:
        # Meltwater ran down the old slopes and left grooves.
        run = noise3(u, v, w, 1.05, 1.05, 9, 13) + .5 * noise3(u, v, w, .42, .42, 5, 14)
        f += old * ease(.8, 3.5, w) * .24 * abs(run) - old * .07
        x, e = facets(u, v, w, .95, .9, 1.3, 3); f += x * (.20 * c + .020) + c * bell(e / .06) * .03
        f += .11 * noise(u, v, w, 1.7, 15) * (1 - .4 * c)
        # The hollows of melting, a hand or two wide, all over the wet foot and wherever it lay under water once.
        if w < 9:
            s, e = facets(u, v, w, .42, .42, .36, 4); f -= (.03 + .03 * ease(2.5, .4, w) + .02 * old) * abs(s) * ease(9, 2, w)
    if fine > 1:
        x, e = facets(u, v, w, .33, .33, .33, 5); f += x * (.055 * c + .010) + .022 * noise(u, v, w, .5, 16) + .012 * noise(u, v, w, .22, 17)
    return f


@nb.njit(fastmath=True, parallel=True, cache=True)
def meet(O, d, guess, fine, reach, band):
    """How far out along each ray the ice ends: the last time it goes from ice to air. guess: below nothing where unknown."""
    n = len(d); R = np.zeros(n)
    for i in nb.prange(n):
        o = O[i]
        x = d[i, 0]; y = d[i, 1]; z = d[i, 2]; t = reach if guess[i] < 0 else guess[i] + band; end = 0. if guess[i] < 0 else max(guess[i] - band, 0.); step = .5; lo = end; hi = lo + .01
        while t > end:
            f = field(o[0] + x * t, o[1] + y * t, o[2] + z * t, fine)
            if f < 0:
                lo = t; hi = min(t + step, reach); break
            step = max(.10, min(f * .55, 2.0)); t -= step
        for _ in range(12):
            m = (lo + hi) / 2
            if field(o[0] + x * m, o[1] + y * m, o[2] + z * m, fine) < 0: lo = m
            else: hi = m
        R[i] = (lo + hi) / 2
    return R


@nb.njit(fastmath=True, parallel=True, cache=True)
def stuff(P, e, fine):
    """Which way it faces, how much of the sky it sees, how white it is and how freshly broken."""
    n = len(P); N = np.zeros((n, 3)); A = np.zeros(n); S = np.zeros(n); B = np.zeros(n)
    for i in nb.prange(n):
        u = P[i, 0]; v = P[i, 1]; w = P[i, 2]
        gx = field(u + e, v, w, fine) - field(u - e, v, w, fine); gy = field(u, v + e, w, fine) - field(u, v - e, w, fine); gz = field(u, v, w + e, fine) - field(u, v, w - e, fine)
        l = max(sqrt(gx * gx + gy * gy + gz * gz), 1e-9); gx /= l; gy /= l; gz /= l; N[i, 0] = gx; N[i, 1] = gy; N[i, 2] = gz
        a = 1.; here = field(u, v, w, 1)
        for far, share, k in ((.25, .22, 1), (.9, .30, 1), (2.8, .34, 0), (7.0, .34, 0)):
            q = field(u + gx * far, v + gy * far, w + gz * far, k) - (here if k else 0.); q = q / (far * (.95 if k else .8)); a *= 1 - share * (1 - min(max(q, 0.), 1.))
        A[i] = a; c = calved(u, v, w); B[i] = c
        # 1 white, full of air; 0 clear, and so black by night. She met it from its clear side.
        towards = ease(-.35, .55, gx * -.55 + gy * .80 + .35 * noise(u, v, w, 4.5, 21))
        dark = ease(.10, .62, c * .62 + .50 * towards - .30 + .55 * noise(u, v, w, 6, 22) + .10 * noise(u, v, w, 1.6, 23))
        crest = ease(1.6, .3, field(u, v, w + 2.6, 0) * -1.) * ease(7, 11, w)                                     # how near over it the ice ends
        rime = ease(.25, .72, gz + .45 * crest + .22 * noise(u, v, w, 1.1, 24) + .10 * noise(u, v, w, .4, 25)) * ease(3.0, 6.0, w)  # the white fringe along the top
        wet = ease(2.4, .5, w + .5 * noise(u, v, w, 1.9, 26)); band = 0.; bend = .55 * noise(u, v, w, 7, 27) + .12 * noise(u, v, w, 1.2, 28)
        # The seams: water that froze in cracks, without air.
        for nx, ny, nz, at, wide in ((.30, .12, .95, 7.6, .22), (.26, .05, .96, 11.8, .55), (.34, .16, .93, 13.4, .12), (.22, .10, .97, 4.4, .16), (-.55, .60, .58, 3.0, .26), (-.62, .45, .64, 8.8, .10), (.8, -.2, .5, 14.0, .3)):
            band = max(band, ease(1.25, .75, abs(u * nx + v * ny + w * nz - at + bend) / wide))
        s = (1 - .86 * dark) * (1 - .55 * wet) * (1 - .82 * band); s = max(s, rime * (.62 + .3 * min(max(noise(u, v, w, .8, 29), -1.), 1.))); S[i] = min(max(s, 0.), 1.)
    return N, A, S, B


def rays(nu, nv):
    """Directions of a net: round about by row, from the rim up to the pole. It is closed: the last column runs into the first."""
    a = np.arange(nu) / nu; s = np.arange(nv) / (nv - 1)
    A, E = np.broadcast_to(2 * np.pi * a[None], (nv, nu)), np.broadcast_to(np.pi / 2 - s[:, None] * np.pi, (nv, nu))
    return np.stack([np.cos(E) * np.cos(A), np.cos(E) * np.sin(A), np.sin(E)], -1).reshape(-1, 3)


# --- the skin of what stands out of the water -------------------------------------------------
# Space is cut into cubes. A cube the face runs through gets one corner of the net, put where
# the planes of the face in it meet: so a broken edge stays an edge (dual contouring).
@nb.njit(fastmath=True, parallel=True, cache=True)
def sample(lo, n, h, fine):
    F = np.full((n[0], n[1], n[2]), 9., dtype=np.float32); B = 6; K = (n + B - 1) // B
    for q in nb.prange(K[0] * K[1]):
        i = q // K[1]; j = q % K[1]
        for k in range(K[2]):
            c = field(lo[0] + (i * B + B / 2) * h, lo[1] + (j * B + B / 2) * h, lo[2] + (k * B + B / 2) * h, 0)
            far = abs(c) > B * h * 1.3 + 2.2                         # nowhere near the face: its side is all one need know
            for a in range(i * B, min(i * B + B, n[0])):
                for b in range(j * B, min(j * B + B, n[1])):
                    for d in range(k * B, min(k * B + B, n[2])): F[a, b, d] = c if far else field(lo[0] + a * h, lo[1] + b * h, lo[2] + d * h, fine)
    return F


@nb.njit(fastmath=True, parallel=True, cache=True)
def corners(F, cells, lo, h, fine):
    P = np.zeros((len(cells), 3))
    for q in nb.prange(len(cells)):
        i, j, k = cells[q]; A = np.zeros((3, 3)); r = np.zeros(3); m = np.zeros(3); N = np.zeros((12, 3)); X = np.zeros((12, 3)); n = 0; e = h * .3
        for ax in range(3):
            for s in range(4):
                p = np.array([i, j, k]); p[(ax + 1) % 3] += s & 1; p[(ax + 2) % 3] += s >> 1; o = p.copy(); o[ax] += 1; f = F[p[0], p[1], p[2]]; g = F[o[0], o[1], o[2]]
                if (f < 0) == (g < 0): continue
                x = lo + p * h; a = 0.; b = 1.
                for _ in range(4):
                    t = min(max(f / (f - g), .05), .95); t = a + (b - a) * t; y = x.copy(); y[ax] += t * h; v = field(y[0], y[1], y[2], fine)
                    if (v < 0) == (f < 0): a = t; f = v
                    else: b = t; g = v
                x[ax] += (a + b) / 2 * h; X[n] = x; m += x
                N[n, 0] = field(x[0] + e, x[1], x[2], fine) - field(x[0] - e, x[1], x[2], fine); N[n, 1] = field(x[0], x[1] + e, x[2], fine) - field(x[0], x[1] - e, x[2], fine); N[n, 2] = field(x[0], x[1], x[2] + e, fine) - field(x[0], x[1], x[2] - e, fine)
                N[n] /= max(sqrt(N[n, 0] ** 2 + N[n, 1] ** 2 + N[n, 2] ** 2), 1e-9); n += 1
        m /= max(n, 1)
        for a in range(3): A[a, a] = .12
        for c in range(n):
            d = N[c, 0] * (X[c, 0] - m[0]) + N[c, 1] * (X[c, 1] - m[1]) + N[c, 2] * (X[c, 2] - m[2])
            for a in range(3):
                r[a] += N[c, a] * d
                for b in range(3): A[a, b] += N[c, a] * N[c, b]
        s = np.linalg.solve(A, r) + m; base = lo + np.array([i, j, k]) * h
        for a in range(3): P[q, a] = min(max(s[a], base[a] + .02 * h), base[a] + .98 * h)
    return P


def skin(h, fine):
    lo = np.array([-33., -28., -1.7]); n = np.ceil(np.array([67., 48., 26.]) / h).astype(np.int64); F = sample(lo, n, h, fine); I = F < 0
    c = np.zeros(tuple(n - 1), dtype=np.int8)
    for a in (0, 1):
        for b in (0, 1):
            for d in (0, 1): c += I[a:n[0] - 1 + a, b:n[1] - 1 + b, d:n[2] - 1 + d]
    cells = np.argwhere((c > 0) & (c < 8)); at = np.full(tuple(n - 1), -1, dtype=np.int64); at[tuple(cells.T)] = np.arange(len(cells)); T = []
    for ax in range(3):
        g = np.moveaxis(I, ax, 0); e = np.argwhere(g[:-1] != g[1:]); back = np.zeros((len(e), 3), dtype=int); back[:, ax] = e[:, 0]; p, q = [(1, 2), (0, 2), (0, 1)][ax]; back[:, p] = e[:, 1]; back[:, q] = e[:, 2]
        ok = (back[:, p] > 0) & (back[:, q] > 0) & (back[:, p] < n[p] - 1) & (back[:, q] < n[q] - 1); back = back[ok]; out = I[tuple(back.T)] ^ (ax == 1)     # which way round it goes, to face outward
        def cell(dp, dq): x = back.copy(); x[:, p] -= dp; x[:, q] -= dq; return at[tuple(x.T)]
        a, b, c4, d = cell(1, 1), cell(0, 1), cell(0, 0), cell(1, 0); b, d = np.where(out, b, d), np.where(out, d, b); T += [np.stack([a, b, c4], 1), np.stack([a, c4, d], 1)]
    T = np.concatenate(T); T = T[(T >= 0).all(1)]
    # Splinters that hang in the air are not ice: only what holds together with the greatest piece stays.
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    _, part = connected_components(coo_matrix((np.ones(len(T) * 2), (np.r_[T[:, 0], T[:, 1]], np.r_[T[:, 1], T[:, 2]])), shape=(len(cells),) * 2), directed=False)
    keep = part == np.bincount(part[T[:, 0]]).argmax(); T = T[keep[T[:, 0]]]; new = np.cumsum(keep) - 1; P = corners(F, cells[keep], lo, h, fine)
    return P, new[T]


def nearest(P, Q, T):
    """For every corner of a net the nearest place on the next coarser one: which triangle, and where in it."""
    from scipy.spatial import cKDTree
    ab, ac, a = Q[T[:, 1]] - Q[T[:, 0]], Q[T[:, 2]] - Q[T[:, 0]], Q[T[:, 0]]; _, near = cKDTree(Q[T].mean(1)).query(P, k=12, workers=8); best = np.full(len(P), 1e9); tri = near[:, 0].copy(); bary = np.zeros((len(P), 3))
    for k in range(12):
        t = near[:, k]; d = P - a[t]; b, c = ab[t], ac[t]; bb, cc, bc = (b * b).sum(1), (c * c).sum(1), (b * c).sum(1); db, dc = (d * b).sum(1), (d * c).sum(1); den = np.maximum(bb * cc - bc * bc, 1e-12)
        y = ((cc * db - bc * dc) / den).clip(0, 1); z = ((bb * dc - bc * db) / den).clip(0, 1); s = np.maximum(y + z, 1); y, z = y / s, z / s; e = ((a[t] + b * y[:, None] + c * z[:, None] - P) ** 2).sum(1); i = e < best
        best[i] = e[i]; tri[i] = t[i]; bary[i] = np.stack([1 - y - z, y, z], 1)[i]
    return tri, bary


def main():
    t0 = time.time(); say = lambda s: print(f'{time.time() - t0:6.1f} s  {s}', flush=True)
    unit = 90 / 32767; pack = lambda a: np.clip(np.round(a / unit), -32767, 32767).astype('<i2')
    nets = []
    for h, fine in SIZES:
        P, T = skin(h, fine); N, *A = stuff(P, h * .4, fine); nets.append((P, T, N, np.stack(A, 1), h)); say(f'{h} m: {len(P)} corners, {len(T)} triangles')
    rows, index, runs = [], [], []; first = 0
    for k, (P, T, N, A, h) in enumerate(nets):
        if k + 1 < len(nets):
            Q, U, M, B, _ = nets[k + 1]; tri, w = nearest(P, Q, U); mix = lambda V: (V[U[tri]] * w[:, :, None]).sum(1); p2, n2, a2 = mix(Q), mix(M), mix(B); n2 /= np.maximum(np.linalg.norm(n2, axis=1, keepdims=True), 1e-9)
        else: p2, n2, a2 = P, N, A
        # Laid out by place, so that what is near lies near: the card likes it, and the file grows smaller.
        order = np.lexsort(np.floor(P[:, ::-1] / (h * 24)).T); new = np.empty(len(P), dtype=np.int64); new[order] = np.arange(len(P)); T = new[T]; T = T[np.argsort(T.min(1), kind='stable')]
        row = np.zeros(len(P), dtype=[(x + s, t, n) for s in '12' for x, t, n in (('p', '<i2', 3), ('k', 'u1', 2), ('n', 'i1', 4))])
        for s, p, n, a in (('1', P, N, A), ('2', p2, n2, a2)): row['p' + s] = pack(p); row['k' + s] = (a[:, 1:] * 255).round(); row['n' + s] = np.round(np.concatenate([n, a[:, :1]], 1) * 127)
        rows.append(row[order].tobytes()); index.append((T + first).astype('<u4')); runs.append([sum(len(i) for i in index[:-1]) * 3, len(T) * 3]); first += len(P)
    P, T, N, (open_, white, fresh) = *nets[0][:3], nets[0][3].T
    dl = rays(LU, LV); low = np.array(LOW) + dl * meet(np.tile(LOW, (len(dl), 1)), dl, np.full(len(dl), -1.), 1, 66., 0.)[:, None]; say('below')
    # Where the sea cuts it: for the froth, the mirror and the tests.
    az = np.arange(720) / 720 * 2 * np.pi; ring = np.stack([np.cos(az), np.sin(az), 0 * az], 1); line = meet(np.tile([UP[0], UP[1], .02], (720, 1)), ring, np.full(720, -1.), 1, 66., 0.)
    box = [P.min(0).round(3).tolist(), P.max(0).round(3).tolist()]
    head = {'sizes': [h for h, _ in SIZES], 'corners': first, 'runs': runs, 'low': [LU, LV], 'unit': unit, 'line': np.round(line, 3).tolist(), 'middle': [UP[0], UP[1]], 'box': box}
    text = json.dumps(head).encode(); text += b' ' * (-(len(text) + 4) % 4)
    raw = struct.pack('<I', len(text)) + text + b''.join(rows) + np.concatenate(index).tobytes() + pack(low).tobytes()
    out = HERE / ('out/berg-quick.bin' if QUICK else 'app/berg.bin'); out.parent.mkdir(exist_ok=True); part = out.with_suffix('.part'); part.write_bytes(gzip.compress(raw, 9, mtime=0)); os.replace(part, out)
    say(f'{out.name}: {out.stat().st_size / 1e6:.1f} MB, box {box}')
    if LOOK: look(P, N, open_, white, Path(LOOK))


def look(p, n, o, s, folder):
    """Grey pictures of the upper net, splatted: no renderer needed to judge the form."""
    from PIL import Image
    folder.mkdir(parents=True, exist_ok=True); shots = []; k = 14; w, h = 1000, 380; split = 4 if QUICK else 2
    for az in (155, 90, -20, -90):
        a = np.radians(az); right = np.array([-np.sin(a), np.cos(a), 0]); back = np.array([np.cos(a), np.sin(a), .10]); back /= np.linalg.norm(back); up = np.cross(back, right); up = up if up[2] > 0 else -up
        x, y, z = p @ right, p @ up, p @ back; X = (w / 2 + x * k).astype(int); Y = (330 - y * k).astype(int); sun = .5 * right + .45 * back + np.array([0, 0, .7]); sun /= np.linalg.norm(sun)
        c = (np.clip(n @ sun, 0, 1) * .85 + .15) * o * (.25 + .75 * s); img = np.zeros((h, w)); ok = (n @ back > -.05) & (X >= 0) & (X < w - split) & (Y >= 0) & (Y < h - split); i = np.argsort(z[ok])
        X, Y, c = X[ok][i], Y[ok][i], c[ok][i]
        for dx in range(split + 1):
            for dy in range(split + 1): img[np.minimum(Y + dy, h - 1), np.minimum(X + dx, w - 1)] = c
        shots.append((img ** .6 * 255).clip(0, 255).astype(np.uint8))
    Image.fromarray(np.vstack([np.hstack(shots[:2]), np.hstack(shots[2:])])).save(folder / 'berg-look.png')


main()
