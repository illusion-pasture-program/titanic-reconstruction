"""Meshes and drawn pieces of the bedding of the ordinary first-class cabins.

    python fresh/ship/props/bedding-cabin/sew.py      sews and lays the pillows (half a minute)
    python fresh/ship/props/bedding-cabin.py          writes the meshes, _bedding-cabin.json

draw() gives the sheets: the figured cotton (bedding-cabin/cretonne.py) and the fine creases of the
pillows. The sewn cloth and its two finenesses are those of bedding-b58.py, used from there.
Axes of the bed, the open side at -y; the .mjs turns it over for a bed with the other hand.
Sizes from bedding-cabin/measure.py; see crew/props/bedding-cabin.md.
"""
import importlib.util
import json
import os

import numpy as np
from scipy.ndimage import gaussian_filter

HERE = os.path.dirname(os.path.abspath(__file__))


def beside(name, path):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, path))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


B = beside('bedding_b58', 'bedding-b58.py')
C = beside('cretonne', 'bedding-cabin/cretonne.py')
FORMS = 'pillows 3'          # change when sew.py has been run again: the sheet is drawn anew then
LINEN = (.760, .740, .690)     # store/linen-white
PW, PD = .715, .520           # the pillow whose creases are drawn, laid flat; the others take the same piece
DEEP = {'made0': .335}         # only what stands out from under the sheet (sew.py, SHOWN)
PRINT = 1.2                  # mm to a pixel
unit, grid, join = B.unit, B.grid, B.join
smooth = lambda q: np.clip(q, 0, 1) ** 2 * (3 - 2 * np.clip(q, 0, 1))


def pillow(f, name):
    a, b = f[name + '_a'], f[name + '_b']
    # The cloth's own breadth: columns 3 mm apart, as sewn.
    return B.Stuffed(a, b, DEEP.get(name, PD), PW)


def draw():
    f = np.load(os.path.join(HERE, 'bedding-cabin', 'forms.npz'))
    # Linen a few days in use has soft small folds besides those of the filling.
    def small(U, V):
        s = lambda a, b, seed: (lambda q: q / q.std())(gaussian_filter(np.random.default_rng(seed).standard_normal(U.shape), (a / B.PX, b / B.PX)))
        return .48 * s(7, 22, 3) + .34 * s(16, 5, 4)
    p = pillow(f, 'pile2').sheet(LINEN, .92, small)
    # At the very corners the sewing crumples harder than the prints show, and one piece serves four pillows.
    n, o = p.m['normal'], p.m['occ']
    v, u = np.meshgrid(np.arange(n.shape[1]) * p.px, np.arange(n.shape[0]) * p.px)
    near = np.hypot(np.minimum(v, p.w - v), np.minimum(u, p.h - u))
    k = smooth((near - 25) / 60)[..., None]
    n[:] = unit(n * k + np.array([0, 0, 1.]) * (1 - k) + 1e-9)
    p.m['occ'] = 1 + (o - 1) * k[..., 0]
    a = C.repeat(PRINT)
    n, m = a.shape[:2]
    rng = np.random.default_rng(5)
    h = gaussian_filter(rng.standard_normal((n, m)), (26 / PRINT, 7 / PRINT), mode=('nearest', 'wrap'))      # hangs, so its creases run down
    h = .5 * h / h.std()
    y = (np.arange(n) + .5) * PRINT
    h += -.45 * np.exp(-((C.H - y - 22) / 2.) ** 2)[:, None]                                            # the stitches of the hem
    gy, gx = np.gradient(np.pad(h, ((0, 0), (1, 1)), mode='wrap'), PRINT)
    gy, gx = gy[:, 1:-1], gx[:, 1:-1]
    k = 1 / np.sqrt(1 + gx ** 2 + gy ** 2)
    return {'frill': (B.Drawn(C.W, C.H, -gx * k, gy * k, np.ones((n, m)), a, .92), None), 'pillow': (p, None)}


# --- the frill ----------------------------------------------------------------------------
# Folds: where the cloth goes in, x at the top, at half height and at the hem, and how deep (1 a dark
# slit from top to hem). Olympic: read in H1485 laid flat on the plane of the side. A-37: st0376, whose
# print is too soft for more than the places of the deep ones; beyond x .47 and the shallow ones made up.
END = .912
FOLDS = {'made': [(-.710, -.762, -.795, 1), (-.612, -.655, -.700, .8), (-.505, -.560, -.605, 1), (-.385, -.405, -.432, .45), (-.342, -.345, -.312, 1), (-.228, -.240, -.262, .9), (-.140, -.175, -.205, 1), (-.060, -.040, -.012, .5), (.012, .004, .000, .9),
                  (.062, .058, .045, .4), (.160, .128, .085, 1), (.246, .240, .236, .35), (.352, .335, .318, 1), (.480, .484, .486, 1), (.590, .582, .574, 1), (.686, .676, .664, .9), (.762, .756, .750, .6), (.842, .838, .835, .8)],
         'pile': [(-.742, -.752, -.765, .6), (-.660, -.655, -.640, .4), (-.572, -.575, -.590, 1), (-.480, -.470, -.455, .4), (-.395, -.400, -.405, .5), (-.300, -.310, -.325, .4), (-.215, -.210, -.200, 1), (-.120, -.115, -.105, .45), (-.040, -.035, -.045, .35), (.032, .040, .050, .7),
                  (.130, .125, .120, .4), (.215, .222, .235, .45), (.342, .345, .340, 1), (.388, .400, .410, .8), (.460, .462, .470, 1), (.555, .550, .545, .5), (.640, .645, .655, .8), (.735, .730, .725, .5), (.820, .822, .830, .9)]}
HEM = {'made': (.026, .016), 'pile': (.128, .022)}      # height of the hem over the carpet, and how much it wavers
HIDDEN = 40.
TOP = .452                                          # behind the rail, whose lower edge is at .440


def leg(z):
    """Half the breadth of a leg of the bed at z (bed-scroll.mjs, post)."""
    return .0245 + (.0310 - .0245) * np.clip(z / .427, 0, 1)


def frill(kind, half, rows, cols, far=False, foot=False):
    """`half`: middle of the posts from the middle of the bed. The side hangs behind the rail, spreads
    a little toward the hem and passes before the head leg there (H1485); the foot hangs between the legs."""
    rng = np.random.default_rng(1911 if foot else 37 if kind == 'pile' else 1485)
    t = np.linspace(1, 0, rows)[:, None]                                 # 1 the top
    if foot:
        w = half - .040
        n = round(2 * w / .085)
        x = np.linspace(-w, w, n + 1)[1:-1]
        E = [(a + rng.normal(0, .012), a + rng.normal(0, .014), a + rng.normal(0, .018), rng.choice([.45, .7, 1])) for a in x]
        ends = (-w, -w - .004, -w - .006), (w, w + .004, w + .006)
    else:
        E, ends = FOLDS[kind], ((-END, -.935, -.985) if kind == 'made' else (-END, -END, -END), (END, END, END))
    at = lambda e: e[2] * (1 - t) * (1 - 2 * t) + e[1] * 4 * t * (1 - t) + e[0] * t * (2 * t - 1)
    K = len(E) + 1
    X, Y, wave, hides = [], [], [], []
    bow, lift, lean = rng.uniform(.010, .019, K), rng.uniform(0, 1, K), rng.uniform(-.005, .005, K)
    hem, waver = HEM[kind]
    q = np.array([0, .5, 1]) if far else np.array([0, .10, .35, .68, .92, 1]) if cols == 6 else np.linspace(0, 1, cols) ** 1.0
    if cols > 8:
        q = .5 - .5 * np.cos(np.pi * q) * (1 - .25 * np.sin(np.pi * q) ** 2)
    slit = lambda k: 0 if k in (-1, K - 1) else E[k][3]
    edge = lambda k: ends[0] if k == -1 else ends[1] if k == K - 1 else E[k]
    gap = lambda k: slit(k) * (.0040 + .0070 * (1 - t) ** 1.3) + .0010
    for k in range(K):
        a, b = at(edge(k - 1)) + (gap(k - 1) if k else 0), at(edge(k)) - (gap(k) if k < K - 1 else 0)
        face = 1 - np.abs(2 * q - 1) ** 2.6
        y = bow[k] * face * (.55 + .75 * (1 - t)) + lean[k] * (2 * q - 1) * (1 - t)
        # A shallow fold does not go in: there the edges of the two faces lie further out.
        y += (1 - slit(k - 1)) * .004 * (q < .5) + (1 - slit(k)) * .004 * (q >= .5)
        # The edges of a face turn in to a deep fold.
        y = y - .013 * (.6 + .4 * (1 - t)) * (slit(k - 1) * (q == q[0]) + slit(k) * (q == q[-1])) * (.0 if far else 1)
        X.append(a + (b - a) * q), Y.append(np.broadcast_to(y, X[-1].shape)), wave.append(np.broadcast_to(lift[k] * (1 - .55 * face), q.shape))
        if k < K - 1:
            # A deep fold hides cloth behind the two faces; what shows of it is a slit as deep as broad.
            # Its floor is two rows of points, so that the shade in it has an edge.
            d = -(.003 + .023 * slit(k)) * (.75 + .35 * (1 - t))
            n = 1 if far or slit(k) < .6 else 2
            X.append(at(E[k]) + (np.array([[0.]]) if n == 1 else gap(k) * np.array([[-.75, .75]]))), Y.append(np.broadcast_to(d, (rows, n))), wave.append(np.full(n, .9))
            hides.append((sum(x.shape[1] for x in X) - 1, slit(k)))
    X, Y, wave = np.hstack(X), np.hstack(Y), np.concatenate(wave)
    Z = (hem + waver * wave)[None, :]
    Z = Z + (TOP - Z) * t
    flare = (.036 if not foot else .012) * (1 - t) ** 1.4
    if foot:
        P = np.stack([.9205 + flare + Y * .8, X, Z], -1)
    else:
        out = half - .026 + flare + Y                                    # the rail's inner face is at half - .016
        out = np.where(t > .97, np.minimum(out, half - .018), out)
        # Where it reaches the head leg it lies on it.
        out = out + (.034 * smooth((-X - .74) / .16) * (1 - t) ** .6 if kind == 'made' else 0)
        reach = smooth((-X - .910) / .012)
        out = np.maximum(out, (half + leg(Z) + .004) * reach) if kind == 'made' else np.where(np.abs(X) > .905, np.minimum(out, half - .034), out)
        P = np.stack([X, -out, Z], -1)
    # Along the cloth, from the length of its way at half height; the piece begins anew at every repeat.
    m = P[rows // 2]
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(m, axis=0), axis=1))] * 1000
    # In H1485 the whorl of the figure comes at x -.50 and again at -.11: one repeat. The cloth that
    # is not seen there lies in the folds, HIDDEN mm in a deep one.
    if not far:
        i = np.array([k for k, _ in hides])
        P, s, X = np.insert(P, i, P[:, i], 1), np.insert(s, i, s[i]), np.insert(X, i, X[:, i], 1)
        more = np.zeros(len(s))
        for j, (k, deep) in enumerate(hides):
            more[k + j + 1:] += HIDDEN * deep
        s = s + more
        m = P[rows // 2]
    if not foot:
        s = s - np.interp(-.495 if kind == 'made' else -.40, m[:, 0], s) + 92 + 2 * C.W
        if kind == 'made' and not far:
            print('cloth at x', {x: round(float(np.interp(x, m[:, 0], s)) - 2 * C.W) for x in (-.9, -.7, -.495, -.3, -.11, .02, .17, .28, .42, .53, .63, .8)})
    n = np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0))
    n = unit(n) * (1 if (n * ([1, 0, 0] if foot else [0, -1, 0])).sum() > 0 else -1)
    V = C.H - (TOP - P[..., 2]) * 1000
    parts, W = [], C.W
    for r in range(int(s[0] // W), int(s[-1] // W) + 1):
        lo, hi = max(s[0], r * W), min(s[-1], (r + 1) * W)
        inner = s[(s > lo + .5) & (s < hi - .5)]
        c = np.r_[lo, inner, hi]
        pick = lambda F: np.stack([np.stack([np.interp(c, s, row[:, k]) for k in range(F.shape[-1])], -1) for row in F])
        parts.append(grid(pick(P), unit(pick(n)), np.stack([np.broadcast_to(c - r * W, (rows, len(c))), pick(V[..., None])[..., 0]], -1)))
    if not far:                                                          # its back, seen from under the bed
        # A plain sheet that follows the flare and lies behind the deepest fold.
        # The figure on it runs to and fro, three fields to a length, so that it has no seam to split.
        r = [0, rows // 2, -1]
        n = 4 if foot else 10
        along = np.broadcast_to(np.linspace(-(half - .044), half - .044, n) if foot else np.linspace(-.90, .90, n), (3, n))
        out = np.broadcast_to((.9205 + flare[r] - .030) if foot else -(half - .026 + flare[r] - .032), (3, n))
        up = np.broadcast_to(np.array([TOP, (TOP + hem) / 2, hem + waver * .3])[:, None], (3, n))
        Q = np.stack([out, along, up] if foot else [along, out, up], -1)
        mean = np.broadcast_to(np.array([-1., 0, 0] if foot else [0, 1., 0]), Q.shape)
        parts.append(grid(Q, mean, np.stack([np.broadcast_to(np.array([0, 200., 400, 600, 400, 200])[np.arange(n) % 6], (3, n)), C.H - (TOP - up) * 1000], -1)))
    return join(*parts)


# --- the cover, or the sheet and the quilt over it --------------------------------------------
def spread(half, long, top, foot, r, step, crease, head=None, sag=0., skew=0., drawn=False):
    """A cloth over a stuffed box: flat on top, round by `r` at the edges, down to `foot`. `crease(u, v)`
    is what it stands out, m, at cloth places u along and v across. Rows run along the bed."""
    x0, x1 = -long if head is None else head, long
    drop = top - foot

    def cut(a, b, step):
        flat = np.linspace(a + r, b - r, max(2, round((b - a - 2 * r) / step)) + 1)
        n = max(2, round(1.57 * r / step) + 1)
        bend = np.linspace(0, np.pi / 2, n + 1)[1:]
        side = np.linspace(r, drop, max(1, round((drop - r) / step)) + 1)[1:] if drop > r + .002 else []
        far = [(b - r + r * np.sin(q), r - r * np.cos(q)) for q in bend] + [(b, d) for d in side]
        return np.array([(a + b - p, d) for p, d in far[::-1]] + [(p, 0) for p in flat] + far)
    U, V = cut(x0, x1, step), cut(-half, half, step)
    X, Y = np.meshgrid(U[:, 0], V[:, 0], indexing='ij')
    down = lambda a, b: np.minimum(drop, (a ** 5 + b ** 5) ** .2)
    D = down(U[:, 1][:, None], V[:, 1][None, :])
    # At a corner the plan is round, as a tucked sheet is.
    ex, ey = np.maximum(0, np.abs(X - (x0 + x1) / 2) - ((x1 - x0) / 2 - .05)), np.maximum(0, np.abs(Y) - (half - .05))
    k = np.where((ex > 0) & (ey > 0), np.minimum(1, .05 / np.maximum(np.hypot(ex, ey), 1e-9)), 1)
    X, Y = X - np.sign(X - (x0 + x1) / 2) * ex * (1 - k), Y - np.sign(Y) * ey * (1 - k)
    mid = np.clip(1 - (Y / half) ** 2, 0, 1) * np.clip(1 - ((X - (x0 + x1) / 2) / ((x1 - x0) / 2)) ** 4, 0, 1)
    X = X + skew * Y / (2 * half) * np.clip(1 - (X - x0) / .35, 0, 1)      # its head end lies askew
    Z = top - D + sag * mid * (D < .001)
    if drawn:                                                            # up over the pillow's lower part (DRAWN, as in sew.py)
        # H1485: toward the wall it keeps its height nearly to the edge and as far as the quilt.
        wall = smooth(Y / half + .3)
        Z = Z + .066 * smooth((-.44 + .16 * wall - X) / .26) * smooth((half - np.abs(Y)) / (.07 - .05 * wall)) * (D < .02)
    P = np.stack([X, Y, Z], -1)
    n = unit(np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1)))
    lu, lv = np.r_[0, np.cumsum(np.hypot(*np.diff(U, axis=0).T))], np.r_[0, np.cumsum(np.hypot(*np.diff(V, axis=0).T))]
    G, J = np.meshgrid(lu, lv, indexing='ij')
    # Below a corner several points fall together: they look out at half a right angle.
    out = unit(np.stack([np.sign(X - (x0 + x1) / 2), np.sign(Y), 0 * X], -1))
    n = np.where(np.linalg.norm(n, axis=-1, keepdims=True) < .5, out, n)
    P = P + n * crease(G, J, D, P)[..., None]
    n = unit(np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1)))
    n = np.where(np.linalg.norm(n, axis=-1, keepdims=True) < .5, out, n)
    return grid(P, n, np.stack([J, G], -1) * 1000)


def noise(seed, a, b):
    """Soft hills some `a` m long along the bed and `b` across, the same at every fineness; 1 is usual."""
    rng = np.random.default_rng(seed)
    k, p = rng.normal(0, 1, (28, 2)) / (a * 4, b * 4) * 2 * np.pi, rng.uniform(0, 2 * np.pi, 28)
    return lambda u, v: np.cos(k[:, 0] * u[..., None] + k[:, 1] * v[..., None] + p).sum(-1) / np.sqrt(14)


def cover(kind, half, step):
    lie = half - .024                                                     # the inner face of the side rails is at half - .016
    big, long_, tug = noise(1, .30, .22), noise(2, .34, .045), noise(3, .05, .12)
    if kind == 'pile':
        # A-37: a white cover over everything, its edge round and soft, drawn down behind the rail in shallow
        # folds that run a little downhill to the foot (st0376).
        def crease(u, v, d, P):
            side = smooth(d / .06)
            slope = v + .16 * u
            return .0035 * big(u, v) * (1 - .4 * side) + .0032 * side * long_(u, slope) + .0010 * tug(u, v) - .006 * smooth((d - .10) / .05)
        return join(spread(lie, .914, .732, .500, .046, step, crease, sag=.012))
    # Olympic, H1485: the sheet tucked in tight, and on it a quilt cut to the mattress, whose edge makes the
    # dark line along the side and across the bed at x -.36; toward the wall it stands open.
    tight = lambda u, v, d, P: .0014 * big(u, v) + .0018 * smooth(d / .05) * long_(u, v + .05 * u)
    lift = lambda P: .030 * smooth((P[..., 1] - .02) / .12) * smooth((-.25 - P[..., 0]) / .10)
    a = spread(lie - .008, .914, .694, .500, .032, step, tight, drawn=True)
    b = spread(lie + .002, .912, .7235, .7020, .0110, step, lambda u, v, d, P: .0022 * big(u, v) + lift(P) * (P[..., 2] > .70), head=-.375, sag=.006, skew=.09)
    return join(a, b)


def pillow_mesh(q, step, rim, deep=PD):
    us, vs = B.lines(deep, step, (), rim), B.lines(PW, step, (), rim)
    # Its head end shows through the headboard and from behind; under the sheet nothing does.
    return join(q.patch(0, us, vs), q.patch(1, us if deep == PD else us[us <= .20], vs))


def meshes():
    f = np.load(os.path.join(HERE, 'bedding-cabin', 'forms.npz'))
    out = {}
    for form, sp, sc, rim, rows, cols in (('plain', .046, .070, (.007,), 6, 6), ('near', .029, .038, (.003, .009), 11, 11), ('far', .13, .24, (), 2, 3)):
        for kind, half, names in (('pile', .346, ['pile0', 'pile1', 'pile2']), ('made', .397, ['made0'])):
            far = form == 'far'
            o = out[f'{form}-{kind}'] = {'cover': cover(kind, half, sc), 'side': frill(kind, half, rows, cols, far), 'foot': frill(kind, half, rows, min(cols, 7), far, foot=True), **{n: pillow_mesh(pillow(f, n), sp, rim, DEEP.get(n, PD)) for n in names}}
            a = {n: len(v['f']) // 3 for n, v in o.items()}
            print(form, kind, a, sum(a.values()))
    return out


if __name__ == '__main__':
    with open(os.path.join(HERE, '_bedding-cabin.json'), 'w') as f:
        json.dump(meshes(), f, separators=(',', ':'))
