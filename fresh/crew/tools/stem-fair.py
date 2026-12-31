"""One fair curve for forefoot and stem through the readings of all prints and Titanic's own profile.

    stem-fair.py <edge.json from stem-edge.py> <out.json> <picture.png> [old-profile.json]

The curve is given by its direction along its own length, a cubic spline with a knot every 1.6 m, and held stiff by
the third derivative of the direction, so its curvature cannot have a corner. Each source may lie off by a shift of its own,
along the ship and in height, as far as its camera allows (`SHIFT`): the FORM is read from all of them, and no point is
trusted alone. Where the curve lies comes from the profile and from the stem of the ship above z 12, which stays.
Left out in turn, each source is then foretold by the rest: that is the test.
"""
import json
import sys

import numpy as np
from scipy.interpolate import BSpline
from scipy.optimize import least_squares

# NARA 5722336, whole sheet: middle of the outer line of keel and stem, dots of the scan. The base line falls from
# v 3973 at u 11100 to 3983 at 12100, and the bar of the keel lies .2 under it; bulkhead A (245.060) stands at u 11521 and FP (259.08) at 12094. The print is 1.3
# per cent taller than long (plans/index.json).
NARA = [[11120, 3981], [11150, 3981], [11180, 3980], [11200, 3977.5], [11220, 3975], [11250, 3973.5], [11270, 3971], [11300, 3966], [11325, 3963], [11350, 3960], [11375, 3957], [11400, 3953], [11425, 3949], [11450, 3945], [11475, 3941], [11505, 3936],[11594, 3919], [11694, 3897.5], [11794, 3875], [11874, 3852.5], [11920, 3836], [11954, 3820], [11987, 3799.7], [12020, 3766], [12040, 3731], [12054, 3691], [12061, 3656], [12066, 3616], [12070, 3580], [12073, 3526], [12077, 3483]]
PX = (12094 - 11521) / (259.08 - 245.06)


def nara():
    out = []
    for u, v in NARA:
        out.append([(np.interp(u, [11100, 11500, 12100], [3973, 3975, 3983]) - v) / (PX * 1.013), 259.08 - (12094 - u) / PX])
    return np.array(out)


# How far a source may lie off as a whole, x and z in metres, and how well one reading is made.
SHIFT = {'shell-bow': (.25, .35, .03), 'shell-port': (.25, .35, .03), 'white-bow': (.4, .8, .04), 'nara': (.10, .10, .05)}


def main(edges, out, picture, old=None):
    src = {}
    for name, u, v, z, x, dot, fall in json.load(open(edges)):
        src.setdefault(name, []).append([z, x])
    src = {k: np.array(v) for k, v in src.items()}
    src['nara'] = nara()
    # the stem over z 12 as the ship has it: straight, tried in three prints (one-solution.json leaves it where it is)
    top = np.array([[z, 258.52 + (z - 11) * .0835] for z in np.arange(12.5, 15.1, .5)])
    length, k = 35., 3
    inner = np.arange(0, length + .01, 1.6)
    T = np.r_[[inner[0]] * k, inner, [inner[-1] + .01] * k]
    n = len(T) - k - 1
    s = np.linspace(0, inner[-1], 1201)
    B = BSpline.design_matrix(s, T, k).toarray()

    def curve(q):
        a = B @ q[2:2 + n]
        x = q[0] + np.r_[0, np.cumsum(np.cos((a[1:] + a[:-1]) / 2) * np.diff(s))]
        z = q[1] + np.r_[0, np.cumsum(np.sin((a[1:] + a[:-1]) / 2) * np.diff(s))]
        return a, x, z

    def away(P, x, z, a):
        d = (P[:, 1, None] - x) ** 2 + (P[:, 0, None] - z) ** 2
        i = d.argmin(1)
        return -(P[:, 1] - x[i]) * np.sin(a[i]) + (P[:, 0] - z[i]) * np.cos(a[i]), i

    def solve(names, stiff=1.2):
        def off(q):
            a, x, z = curve(q)
            r = [away(top, x, z, a)[0] / .02]
            for j, m in enumerate(names):
                dx, dz = q[2 + n + 2 * j:4 + n + 2 * j]
                sx, sz, e = SHIFT[m]
                P = src[m] + [dz, dx]
                d = away(P, x, z, a)[0] / e
                d = np.sign(d) * np.sqrt(2 * (np.sqrt(1 + d * d) - 1))  # soft: a post beside the edge must not pull
                r += [d * min(1, np.sqrt(16 / len(d))), [dx / sx, dz / sz]]
            r.append(np.diff(q[2:2 + n], 3) * 14 * stiff)
            return np.concatenate(r)

        g = np.r_[235., -.2, np.interp(np.linspace(0, inner[-1], n), [0, 3, 6, 15, 21, 25, 35], [0, .02, .15, .3, 1., 1.42, 1.49]), np.zeros(2 * len(names))]
        r = least_squares(off, g, max_nfev=400)
        return r.x

    names = list(src)
    q = solve(names)
    a, x, z = curve(q)
    print('all together')
    for j, m in enumerate(names):
        dx, dz = q[2 + n + 2 * j:4 + n + 2 * j]
        d, _ = away(src[m] + [dz, dx], x, z, a)
        print(f'  {m}: moved x {dx:+.3f}, z {dz:+.3f}; {len(d)} readings, rms {np.sqrt((d**2).mean()):.3f}, median off {np.median(np.abs(d)):.3f}, most {np.abs(d).max():.3f}')
    print('each foretold by the others, its own shift free')
    for m in names:
        rest = [k for k in names if k != m]
        c = curve(solve(rest))
        f = lambda p: away(src[m] + [p[1], p[0]], c[1], c[2], c[0])[0]
        r = least_squares(f, [0, 0], loss='soft_l1', f_scale=.05)
        d = f(r.x)
        print(f'  {m}: shift x {r.x[0]:+.3f}, z {r.x[1]:+.3f}, then rms {np.sqrt((d**2).mean()):.3f}, median off {np.median(np.abs(d)):.3f}')
    bend = np.gradient(a, s)
    Z = np.round(np.arange(.0, 12.01, .25), 2)
    i = z.argmin()
    prof = [[float(w), round(float(np.interp(w, z[i:], x[i:])), 3)] for w in Z if w > z[i]]
    json.dump({'stem': prof, 'lowest': [float(x[i]), float(z[i])], 'bend': [[round(float(p), 3), round(float(w), 3), round(float(b), 4)] for p, w, b in zip(x[::20], z[::20], bend[::20])]}, open(out, 'w'))
    print(' '.join(f'{w}:{p:.2f}' for w, p in prof))
    print('bend 1/m by z:', ' '.join(f'{np.interp(w, z[i:], bend[i:]):.3f}@{w}' for w in [.25, .5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7, 8, 9, 10, 12]))
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    fig, ax = plt.subplots(1, 3, figsize=(21, 10), width_ratios=[2.3, 1, 1])
    for j, m in enumerate(names):
        P = src[m] + [q[3 + n + 2 * j], q[2 + n + 2 * j]]
        ax[0].plot(P[:, 1], P[:, 0], '.', ms=5, label=m)
        d, ii = away(P, x, z, a)
        ax[2].plot(d, z[ii], '.', label=m)
    ax[0].plot(x, z, 'k', lw=1, label='curve')
    ax[1].plot(bend, z, 'k', label='bend of the curve, 1/m')
    if old:
        O = np.array(json.load(open(old)))
        O = O[O[:, 0] < 14]
        ax[0].plot(O[:, 1], O[:, 0], 'r--', lw=1, label='before')
        t = np.unwrap(np.arctan2(np.gradient(O[:, 0]), np.gradient(O[:, 1])))
        ax[1].plot(np.gradient(t) / np.hypot(np.gradient(O[:, 0]), np.gradient(O[:, 1])), O[:, 0], 'r--', lw=1, label='before')
    for b in ax:
        b.set_ylim(-.3, 13)
        b.grid(alpha=.3)
        b.legend()
    ax[0].set_aspect('equal')
    ax[2].set_xlim(-.2, .2)
    fig.tight_layout()
    fig.savefig(picture, dpi=70)


main(*sys.argv[1:])
