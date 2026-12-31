"""How her flags fly, worked out once as cloth in the wind: fresh/app/cloth.bin.

    python fresh/bake-cloth.py                   some minutes; writes the table
    python fresh/bake-cloth.py --look <folder>   sheets of pictures as well (add --quick for a rough one)

What it solves. A sheet of wool bunting, held along its hoist, as points joined by
threads that do not stretch (along and across; aslant they give, as weave does), with
its weight, and on each point what the air does there:
  pressure    1/2 rho CN |w| (w.n) n, w the wind less the cloth's own speed; CN 2.2 at a flat
              slant, 1.2 square on, as for a plate
  drag        1/2 rho CF |w| w along the cloth, both sides; CF .08, for a flag has far more
              than bare friction (the rule of EN 1991-1-4 for free flags gives these .05 to .06;
              taken a little higher, as inferred)
  the air that runs along a bent sheet and is itself bent: -MA (d/dt + w.grad)^2 y
              along the normal (Lighthill 1960; Argentina and Mahadevan 2005).
              This alone makes a flag flap in an even wind
  a little unrest in the wind, carried along with it
The sheet cannot go through itself nor through staff or mast.

Two forms: the ensign on its staff, which leans aft, and a flag at a mast head, used for
both masts. For each, WINDS metres a second from ahead, each a round of MOMENTS that
closes on itself. Then the still forms of ship/flags.mjs, read from the photographs.
app/cloth.ts reads it and says how it is laid out.

Known: sizes (flags.mjs, st0386, st0395), the lean of staff and masts. Inferred: the weight
of the bunting, .17 kg a square metre, and the numbers below. MA is what waves of about
a metre take along of the air on both sides, rho times their length over pi.
Coordinates as in the ship, from the upper corner of the hoist: x forward, y to port, z up.
"""
import json, sys, struct, subprocess
import numpy as np
from pathlib import Path
from concurrent.futures import ProcessPoolExecutor
from numba import njit, prange

HERE = Path(__file__).resolve().parent
NU, NV = 32, 16
WINDS = [0.0, 1.0, 2.0, 3.5, 5.0, 7.0, 9.0, 22.25 * 1852 / 3600]
ROUND = [16.0, 12.8, 12.8, 9.6, 8.0, 6.4, 6.4, 6.4]           # seconds
MOMENTS = [96, 96, 128, 128, 128, 160, 192, 256]
RHO, CN, CF, MA, WIDE, WEIGHT, G = 1.25, 2.2, .08, .38, 4, .17, 9.81
STEP = 1 / 2400
FORMS = [dict(name='ensign', hoist=1.8, fly=3.6, lean=(3.0, 6.9), off=.05, pole=.036),       # lean: aft by so much in so much height
         dict(name='mast', hoist=1.3, fly=2.5, lean=(.167, 1.0), off=.10, pole=.052)]


@njit(cache=True)
def unrest(p, t, U, K, A, F, out):
    """Speed of the air besides the even wind: waves of it that drift aft."""
    for i in range(p.shape[0]):
        a = b = c = 0.0
        for k in range(K.shape[0]):
            s = np.sin(K[k, 0] * (p[i, 0] + .85 * U * t) + K[k, 1] * p[i, 1] + K[k, 2] * p[i, 2] + F[k, 0] * t + F[k, 1])
            a += A[k, 0] * s; b += A[k, 1] * s; c += A[k, 2] * s
        out[i, 0], out[i, 1], out[i, 2] = a, b, c


@njit(cache=True)
def tie(p, w, A, B, L, soft, h, lam):
    for k in range(A.shape[0]):
        a, b = A[k], B[k]; s = w[a] + w[b]
        if s == 0: continue
        dx, dy, dz = p[b, 0] - p[a, 0], p[b, 1] - p[a, 1], p[b, 2] - p[a, 2]; l = (dx * dx + dy * dy + dz * dz) ** .5 + 1e-12
        f = (l - L[k]) / l / (s + soft[k] / (h * h))
        p[a, 0] += w[a] * f * dx; p[a, 1] += w[a] * f * dy; p[a, 2] += w[a] * f * dz
        p[b, 0] -= w[b] * f * dx; p[b, 1] -= w[b] * f * dy; p[b, 2] -= w[b] * f * dz


@njit(cache=True)
def apart(p, w, R, n, m):
    """No point nearer than R to one it is not woven to."""
    N = p.shape[0]
    for a in range(N):
        ia, ja = a // (m + 1), a % (m + 1)
        for b in range(a + 1, N):
            dy = p[b, 1] - p[a, 1]
            if dy > R or dy < -R: continue
            dx = p[b, 0] - p[a, 0]
            if dx > R or dx < -R: continue
            dz = p[b, 2] - p[a, 2]; d2 = dx * dx + dy * dy + dz * dz
            if d2 >= R * R or d2 < 1e-12 or (abs(b // (m + 1) - ia) <= 1 and abs(b % (m + 1) - ja) <= 1): continue
            s = w[a] + w[b]
            if s == 0: continue
            l = d2 ** .5; f = .5 * (R - l) / l / s
            p[a, 0] -= w[a] * f * dx; p[a, 1] -= w[a] * f * dy; p[a, 2] -= w[a] * f * dz
            p[b, 0] += w[b] * f * dx; p[b, 1] += w[b] * f * dy; p[b, 2] += w[b] * f * dz


@njit(cache=True)
def pole(p, w, a, d, R):
    """Out of the staff: a round bar through a along d."""
    for i in range(p.shape[0]):
        if w[i] == 0: continue
        qx, qy, qz = p[i, 0] - a[0], p[i, 1] - a[1], p[i, 2] - a[2]; t = qx * d[0] + qy * d[1] + qz * d[2]
        if t < -.12: continue
        qx -= t * d[0]; qy -= t * d[1]; qz -= t * d[2]; l = (qx * qx + qy * qy + qz * qz) ** .5
        if l < R and l > 1e-9: f = R / l - 1; p[i, 0] += qx * f; p[i, 1] += qy * f; p[i, 2] += qz * f


@njit(cache=True)
def air(p, v, W, U, hu, hv, n, m, out):
    """Newtons on each point."""
    r = m + 1
    for i in range(n + 1):
        for j in range(m + 1):
            k = i * r + j; i0, i1 = max(i - 1, 0), min(i + 1, n); j0, j1 = max(j - 1, 0), min(j + 1, m)
            tu = (p[i1 * r + j] - p[i0 * r + j]) / ((i1 - i0) * hu); tv = (p[i * r + j1] - p[i * r + j0]) / ((j1 - j0) * hv)
            q = np.array((tu[1] * tv[2] - tu[2] * tv[1], tu[2] * tv[0] - tu[0] * tv[2], tu[0] * tv[1] - tu[1] * tv[0])); big = (q[0] ** 2 + q[1] ** 2 + q[2] ** 2) ** .5; q /= big + 1e-9
            w = np.array((-U + W[k, 0] - v[k, 0], W[k, 1] - v[k, 1], W[k, 2] - v[k, 2])); s = (w[0] ** 2 + w[1] ** 2 + w[2] ** 2) ** .5
            un = w[0] * q[0] + w[1] * q[1] + w[2] * q[2]; ut = w - un * q
            a = ut[0] * tu[0] + ut[1] * tu[1] + ut[2] * tu[2]; b = ut[0] * tv[0] + ut[1] * tv[1] + ut[2] * tv[2]
            # Bent over WIDE threads each way: MA is that of waves of a metre and more, and shorter ones have less.
            e = min(WIDE, i, n - i); g = min(WIDE, j, m - j); f = 0.0; i0, i1 = max(i - WIDE, 0), min(i + WIDE, n); j0, j1 = max(j - WIDE, 0), min(j + WIDE, m)
            if e > 0:
                c = (p[(i + e) * r + j] - 2 * p[k] + p[(i - e) * r + j]) / (e * hu) ** 2; f += a * a * (c[0] * q[0] + c[1] * q[1] + c[2] * q[2])
            if g > 0:
                c = (p[i * r + j + g] - 2 * p[k] + p[i * r + j - g]) / (g * hv) ** 2; f += b * b * (c[0] * q[0] + c[1] * q[1] + c[2] * q[2])
            c = (v[i1 * r + j] - v[i0 * r + j]) / ((i1 - i0) * hu) * a + (v[i * r + j1] - v[i * r + j0]) / ((j1 - j0) * hv) * b
            f = -MA * (f + 2 * (c[0] * q[0] + c[1] * q[1] + c[2] * q[2]))
            # Air cannot follow a sharp fold; it lets go of it.
            top = 1.2 * RHO * s * s; f = top * np.tanh(f / (top + 1e-6))
            A = hu * hv * (.5 if i in (0, n) else 1) * (.5 if j in (0, m) else 1) * min(big, 1.0)
            out[k] = A * (q * (.5 * RHO * CN / (1 + .8 * abs(un) / (s + 1e-6)) * s * un + f) + .5 * RHO * CF * s * ut)


@njit(cache=True)
def run(p, v, w, mass, S, U, unr, t0, sec, every, hu, hv, n, m, at, along, R, thick, frames, to, pull):
    """`to`: moments it is led to while this runs, ever more firmly: so a round closes on itself."""
    lead = to.shape[0] > 0
    A, B, L, soft = S; K, Am, F = unr; N = p.shape[0]; W = np.zeros((N, 3)); f = np.zeros((N, 3)); lam = np.zeros(1); steps = int(round(sec / STEP)); got = 0; old = p.copy()
    for s in range(steps):
        t = t0 + s * STEP
        if s % 8 == 0: unrest(p, t, U, K, Am, F, W)
        if s % 2 == 0: air(p, v, W, U, hu, hv, n, m, f)
        for i in range(N):
            for c in range(3): old[i, c] = p[i, c]
            if w[i] > 0:
                # The air carried with the sheet has mass but no weight.
                for c in range(3): v[i, c] += STEP * w[i] * f[i, c]
                v[i, 2] -= STEP * G * mass[i] * w[i]
                if lead:
                    a = min((s + 1) / every, to.shape[0] - 1.0); k = min(int(a), to.shape[0] - 2); x = a - k; g = (a / (to.shape[0] - 1)) ** 2 * pull
                    for c in range(3):
                        q = to[k, i, c] * (1 - x) + to[k + 1, i, c] * x; u = (to[k + 1, i, c] - to[k, i, c]) / (every * STEP)
                        v[i, c] += STEP * (g * g * (q - p[i, c]) + 2 * g * (u - v[i, c]))
                for c in range(3): p[i, c] += STEP * v[i, c]
        tie(p, w, A, B, L, soft, STEP, lam)
        if s % 4 == 0: apart(p, w, thick, n, m)
        pole(p, w, at, along, R)
        for i in range(N):
            for c in range(3): v[i, c] = (p[i, c] - old[i, c]) / STEP * .99995
        if every > 0 and (s + 1) % every == 0 and got < frames.shape[0]: frames[got] = p; got += 1
    return got


@njit(cache=True)
def mend(p, w, S, times):
    A, B, L, soft = S; lam = np.zeros(1); hard = soft * 0
    k = L.shape[0]
    for _ in range(times): tie(p, w, A[:k], B[:k], L[:k], hard, 1.0, lam)


def normals(P):
    tu, tv = np.gradient(P, axis=0), np.gradient(P, axis=1); q = np.cross(tu, tv); return q / (np.linalg.norm(q, axis=-1, keepdims=True) + 1e-9)


@njit(parallel=True, cache=True)
def shade(P, Q, D, out):
    """Share of the half round before each side of each point that the sheet itself leaves open."""
    n, m = P.shape[0] - 1, P.shape[1] - 1; T = np.empty((n * m * 2, 9))
    for a in range(n):
        for b in range(m):
            for e in range(3):
                t = (a * m + b) * 2; T[t, e] = P[a, b, e]; T[t, 3 + e] = P[a + 1, b, e] - P[a, b, e]; T[t, 6 + e] = P[a, b + 1, e] - P[a, b, e]
                t += 1; T[t, e] = P[a + 1, b + 1, e]; T[t, 3 + e] = P[a, b + 1, e] - P[a + 1, b + 1, e]; T[t, 6 + e] = P[a + 1, b, e] - P[a + 1, b + 1, e]
    for k in prange((n + 1) * (m + 1)):
        i, j = k // (m + 1), k % (m + 1); q = Q[i, j]
        for side in range(2):
            z = q if side == 0 else -q; free = total = 0.0; o = P[i, j] + z * .012
            for d in range(D.shape[0]):
                c = D[d, 0] * z[0] + D[d, 1] * z[1] + D[d, 2] * z[2]
                if c <= .02: continue
                total += c; hit = False
                x, y, w = D[d, 0], D[d, 1], D[d, 2]; ox, oy, oz = o[0], o[1], o[2]
                for t in range(T.shape[0]):
                    ax, ay, az, bx, by, bz, cx, cy, cz = T[t, 0], T[t, 1], T[t, 2], T[t, 3], T[t, 4], T[t, 5], T[t, 6], T[t, 7], T[t, 8]
                    h0 = y * cz - w * cy; h1 = w * cx - x * cz; h2 = x * cy - y * cx; det = bx * h0 + by * h1 + bz * h2
                    if abs(det) < 1e-9: continue
                    s0 = ox - ax; s1 = oy - ay; s2 = oz - az; u = (s0 * h0 + s1 * h1 + s2 * h2) / det
                    if u < 0 or u > 1: continue
                    g0 = s1 * bz - s2 * by; g1 = s2 * bx - s0 * bz; g2 = s0 * by - s1 * bx; v = (x * g0 + y * g1 + w * g2) / det
                    if v < 0 or u + v > 1: continue
                    if (cx * g0 + cy * g1 + cz * g2) / det > .004: hit = True; break
                if not hit: free += c
            out[i, j, side] = free / max(total, 1e-6)


def woven(F):
    """The threads: along and across first, then aslant and the stiffness of a bend."""
    r = NV + 1; hu, hv = F['fly'] / NU, F['hoist'] / NV; idx = lambda i, j: i * r + j; T = [[], []]
    for i in range(NU + 1):
        for j in range(NV + 1):
            for di, dj, soft in ((1, 0, 0), (0, 1, 0), (1, 1, 2e-2), (1, -1, 2e-2), (2, 0, .06), (0, 2, .06)): # metres to the newton; stiff enough that no fold is sharper than the net can show
                a, b = i + di, j + dj
                if a <= NU and 0 <= b <= NV: T[0 if soft == 0 else 1].append((idx(i, j), idx(a, b), np.hypot(di * hu, dj * hv), soft))
    hard = len(T[0]); rng = np.random.default_rng(4); T[0] = [T[0][k] for k in rng.permutation(hard)]; T[1] = [T[1][k] for k in rng.permutation(len(T[1]))]; a = np.array(T[0] + T[1])
    # The soft ones first, so that the last word is with the threads that do not stretch.
    a = np.concatenate([a[hard:], a[:hard]]); return (a[:, 0].astype(np.int64), a[:, 1].astype(np.int64), a[:, 2].copy(), a[:, 3].copy()), hard


def stretch(P, hu, hv):
    a = np.linalg.norm(np.diff(P, axis=-3), axis=-1) / hu - 1, np.linalg.norm(np.diff(P, axis=-2), axis=-1) / hv - 1; return max(np.abs(q).max() for q in a), np.sqrt(np.mean(np.concatenate([q.ravel() ** 2 for q in a])))


def form(F, seed, quick):
    H, L = F['hoist'], F['fly']; hu, hv = L / NU, H / NV; up = np.array([-F['lean'][0], 0, F['lean'][1]]); up /= np.linalg.norm(up)
    u, v = np.meshgrid(np.arange(NU + 1) * hu, np.arange(NV + 1) * hv, indexing='ij'); rng = np.random.default_rng(seed)
    p = np.stack([-u * .98, .12 * np.sin(u * 2.4) * u / L, -.15 * u], -1) - v[..., None] * up; p = p.reshape(-1, 3); vel = np.zeros_like(p)
    area = hu * hv * np.where((np.arange(NU + 1) % NU) == 0, .5, 1)[:, None] * np.where((np.arange(NV + 1) % NV) == 0, .5, 1)[None]; mass = (WEIGHT * area).ravel()
    w = 1 / ((WEIGHT + MA * .7) * area).ravel(); w[:NV + 1] = 0
    S, hard = woven(F); only = tuple(a[-hard:].copy() for a in S)
    at = np.array([F['off'], 0, 0.0]); K = np.empty((14, 3)); far = np.exp(rng.uniform(np.log(1.5), np.log(8), 14)); d = rng.normal(size=(14, 3)); d[:, 1] *= .4; d /= np.linalg.norm(d, axis=1, keepdims=True); K = d * (2 * np.pi / far)[:, None]
    Fq = np.stack([rng.uniform(-.9, .9, 14), rng.uniform(0, 6.28, 14)], 1); size = rng.normal(size=(14, 3)) * np.array([.35, 1, .5]) * (far / 7)[:, None] ** .33 / 14 ** .5
    table, t = {}, 0.0
    for U, sec, FRAMES in sorted(zip(WINDS, ROUND, MOMENTS), reverse=True):
        unr = (K, size * (.16 + .03 * U), Fq); wait = (5 if U > 4 else 9 if U > 0 else 22) * (.4 if quick else 1); every = int(round(sec / FRAMES / STEP)); lead = max(8, int(1.6 / (sec / FRAMES))); frames = np.empty((FRAMES, len(p), 3)); none = np.empty((0, 1, 1))
        if t == 0: wait *= 1.6
        go = lambda sec, U, every, fr, to=none: run(p, vel, w, mass, S, U, unr, t, sec, every, hu, hv, NU, NV, at, up, F['pole'] + .012, .052, fr, to, 26.0)
        # She loses way over some seconds; the cloth is not thrown about.
        if t > 0:
            for k in range(8): go(.5, was + (U - was) * (k + 1) / 8, 0, frames); t += .5
        go(wait, U, 0, frames); t += wait; got = go(FRAMES * every * STEP + STEP / 2, U, every, frames); t += FRAMES * every * STEP; was = U; assert got == FRAMES
        # The first moments anew, led from the last one into what followed the first: nothing is mixed, all of it is cloth that moves.
        after = np.empty((lead, len(p), 3)); kept = p.copy(), vel.copy(); go(lead * every * STEP + STEP / 2, U, every, after, np.concatenate([p[None], frames[:lead]]))
        off = np.linalg.norm(after[-1] - frames[lead - 1], axis=-1).max(); frames[:lead] = after; p[:], vel[:] = kept
        raw = stretch(frames.reshape(-1, NU + 1, NV + 1, 3), hu, hv)
        for q in frames: mend(q, w, only, 150)
        P = frames[:FRAMES].reshape(FRAMES, NU + 1, NV + 1, 3).copy(); end = P[:, NU].mean(1); mid = P[:, :, NV // 2]; tip = P[:, NU, :, 1]
        print(f"{F['name']} {U:5.2f} m/s: fly {np.degrees(np.arctan2(-end[:, 2] - H / 2 * up[2], -end[:, 0])).mean():5.1f} deg down, end {-end[:, 0].mean():.2f} aft, swing {tip.std() * 2 ** .5:.2f} m, stretch {raw[0] * 100:.1f} % (worked out), {stretch(P, hu, hv)[0] * 100:.2f} % (kept), closes within {off * 100:.0f} cm, a step {np.linalg.norm(P[0] - P[-1], axis=-1).max() * 100:.0f} against {np.linalg.norm(np.diff(P, axis=0), axis=-1).max() * 100:.0f} cm, beats {np.argmax(np.abs(np.fft.rfft(tip.mean(1) - tip.mean()))) / sec:.2f} Hz", flush=True)
        table[U] = P
    return [table[U] for U in WINDS]


def pictures(folder, F, name, P, A):
    """A sheet: rows are moments, columns are from port, from aft on the quarter and from below."""
    from PIL import Image, ImageDraw
    S, cols = 330, 6; im = Image.new('RGB', (S * cols, S * 3), (168, 186, 206)); d = ImageDraw.Draw(im); L = F['fly']; sun = np.array([.35, .65, .68]); sun /= np.linalg.norm(sun)
    for c in range(cols):
        at = c * 4 if c < 4 else c * len(P) // 6; f = P[at]; ao = A[at] if A is not None else np.ones(f.shape[:2] + (2,)); q = normals(f)
        for row, (ax, ay) in enumerate(((0, 0), (55, 12), (-60, -25))):
            a, b = np.radians(ax), np.radians(ay); right = np.array([np.cos(a), np.sin(a), 0]); fwd = np.array([-np.sin(a) * np.cos(b), np.cos(a) * np.cos(b), np.sin(b)]) * -1; upv = np.cross(right, -fwd) * -1; upv = np.cross(fwd, right) * -1; upv *= np.sign(upv[2])
            x, y, z = f @ right, f @ upv, f @ fwd; k = S * .8 / L; X, Y = S * c + S * .5 + (x + L * .5 * np.cos(a)) * k, S * row + S * .3 - y * k; todo = []
            for i in range(NU):
                for j in range(NV):
                    n = q[i, j]; facing = n @ fwd < 0; s = n if facing else -n; lit = max(0, s @ sun) * .75 + max(0, -s @ sun) * .22 + (.33 + .14 * s[2]) * ao[i, j, 0 if facing else 1]
                    un, vn = i / NU, j / NV; col = np.array([.75, .72, .66]) if un < .5 and vn < .5 and (abs(un * 2 - .5) < .1 or abs(vn * 2 - .5) < .17) else np.array([.10, .13, .42])
                    todo.append((z[i:i + 2, j:j + 2].mean(), [(X[i, j], Y[i, j]), (X[i + 1, j], Y[i + 1, j]), (X[i + 1, j + 1], Y[i + 1, j + 1]), (X[i, j + 1], Y[i, j + 1])], tuple(int(255 * min(1, (v * lit)) ** .45) for v in col)))
            for _, poly, col in sorted(todo, key=lambda t: -t[0]): d.polygon(poly, fill=col)
    im.save(Path(folder) / f'{name}.png')


STILL = """import('%s').then(({cloth, ENSIGN, PENNANT}) => {
  const lean = ([a, b]) => { const l = Math.hypot(a, b); return [a / l, 0, -b / l]; }, on = (c, F) => Array.from({length: %d}, (_, i) => Array.from({length: %d}, (_, j) => c.at(F.fly * i / %d, F.hoist * j / %d)));
  const o = [0, 0, 0]; console.log(JSON.stringify([on(cloth({head: o, down: lean([3, 6.9]), ...ENSIGN}), ENSIGN),
    on(cloth({head: o, down: lean([.167, 1]), ...PENNANT, fold: .08, lift: -.28}), PENNANT), on(cloth({head: o, down: lean([.167, 1]), hoist: 1.3, fly: 2.5, droop: .16, fold: .08}), {hoist: 1.3, fly: 2.5})])); });"""


if __name__ == '__main__':
    quick = '--quick' in sys.argv; folder = sys.argv[sys.argv.index('--look') + 1] if '--look' in sys.argv else None; out = []
    g = np.arange(56) + .5; zz = 1 - 2 * g / 56; D = np.stack([np.sqrt(1 - zz ** 2) * np.cos(g * 2.39996), np.sqrt(1 - zz ** 2) * np.sin(g * 2.39996), zz], 1)
    def open_sky(P):
        a = np.empty(P.shape[:3] + (2,), np.float64)
        for i in range(len(P)): shade(P[i], normals(P[i]), D, a[i])
        return a
    with ProcessPoolExecutor(2) as pool: both = list(pool.map(form, FORMS, (7, 12), (quick, quick)))
    for F, rounds in zip(FORMS, both):
        for U, P in zip(WINDS, rounds):
            A = None if quick else open_sky(P); out.append((P, A))
            if folder: pictures(folder, F, f"{F['name']}-{U:04.1f}", P, A)
    if quick: sys.exit()
    code = STILL % ((HERE / 'ship/flags.mjs').as_uri(), NU + 1, NV + 1, NU, NV)
    for P in json.loads(subprocess.run(['node', '--input-type=module', '-e', code], capture_output=True, text=True, check=True).stdout):
        P = np.array(P)[None]; out.append((P, open_sky(P)))
    # Head: points along, points down, winds, forms, still forms; winds; rounds; moments. Then for
    # each form and wind all moments, then the stills: x, y, z in 1/8000 m, sixteen bits; then
    # in the same order the open sky before both sides, eight bits.
    head = struct.pack('<5I', NU + 1, NV + 1, len(WINDS), len(FORMS), 3) + np.array(WINDS + ROUND + MOMENTS, '<f4').tobytes()
    data = head + b''.join(np.round(P * 8000).astype('<i2').tobytes() for P, _ in out) + b''.join(np.round(A * 255).astype('u1').tobytes() for _, A in out)
    (HERE / 'app/cloth.bin').write_bytes(data); print(f'{len(data) / 1e6:.1f} MB')
