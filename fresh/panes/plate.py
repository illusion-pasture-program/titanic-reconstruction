# How a pane of glass bends under water, and what that does to its surface.
#
#   python fresh/panes/plate.py      writes fresh/panes/plate.json
#
# A rectangular plate carried all round on its edges, free to turn and to draw in (glass in putty, felt or
# a bead), thin enough that it stretches as it bulges: the two equations of von Karman, by finite differences.
#   D del4 w = q + h [w, F]     del4 F = -E/2 [w, w]
# From the stress at every point of both faces comes Beason's sum over the surface flaws,
#   B = k * integral (c * stress)^m dA,   share of panes broken = 1 - exp(-B)
# (Beason 1980, NSF PB81-148421; the model behind ASTM E1300). All is written without dimensions:
#   load   Q = q (a b)^2 / (E h^4)
#   J      = integral (c s)^m dA / (a b), with s = stress * a b / (E h^2)
# The table holds ln J against ln Q for sides 1 : 1 to 1 : 4, for m = 6 and 7, under even pressure.
# It also tries pressure that grows with depth, against the even pressure `weigh` in glass.mjs puts for it.
import json, sys, os
import numpy as np
import scipy.sparse as sp
import scipy.sparse.linalg as sl

NU, N = .22, 40

def biax(r, m):  # correction for the smaller of the two principal stresses, r = small / large
    t = (np.arange(180) + .5) * np.pi / 360
    v = np.cos(t)[:, None] ** 2 + np.clip(r, -1, 1).ravel()[None] * np.sin(t)[:, None] ** 2
    return (np.mean(np.clip(v, 0, None) ** m, axis=0) ** (1 / m)).reshape(r.shape)

class Plate:
    """Sides a (x) and b (y) with a b = 1, h = 1, E = 1 in the scaled form."""
    def __init__(self, ratio, n=N):
        self.a, self.b = ratio ** -.5, ratio ** .5; nx = n; ny = max(n, int(round(n * min(ratio, 2.2))))
        self.nx, self.ny, self.dx, self.dy = nx, ny, self.a / nx, self.b / ny
        I = lambda k: sp.identity(k - 1)
        d2 = lambda k, d: sp.diags([1, -2, 1], [-1, 0, 1], shape=(k - 1, k - 1)) / d ** 2
        L = sp.kron(d2(nx, self.dx), I(ny)) + sp.kron(I(nx), d2(ny, self.dy)); self.L = L.tocsc(); self.poisson = sl.splu(self.L)
        # F with no pull and no shear at the edge: F = 0 and its slope 0, by a mirrored point beyond the edge.
        e = lambda k, d: sp.csr_matrix(([2 / d ** 4, 2 / d ** 4], ([0, k - 2], [0, k - 2])), shape=(k - 1, k - 1))
        self.clamped = sl.splu((self.L @ self.L + sp.kron(e(nx, self.dx), I(ny)) + sp.kron(I(nx), e(ny, self.dy))).tocsc())
        self.x = np.arange(1, nx) * self.dx; self.y = np.arange(1, ny) * self.dy
    def full(self, v, edge=None):
        f = np.zeros((self.nx + 1, self.ny + 1)); f[1:-1, 1:-1] = v.reshape(self.nx - 1, self.ny - 1); return f
    def second(self, f, odd):
        # w turns over the edge (odd), F lies flat on it (even): the point beyond follows from that.
        s = -1 if odd else 1; g = np.zeros((self.nx + 3, self.ny + 3)); g[1:-1, 1:-1] = f
        g[0], g[-1] = s * g[2], s * g[-3]; g[:, 0], g[:, -1] = s * g[:, 2], s * g[:, -3]
        c = g[1:-1, 1:-1]; return (g[2:, 1:-1] - 2 * c + g[:-2, 1:-1]) / self.dx ** 2, (g[1:-1, 2:] - 2 * c + g[1:-1, :-2]) / self.dy ** 2, (g[2:, 2:] - g[2:, :-2] - g[:-2, 2:] + g[:-2, :-2]) / (4 * self.dx * self.dy)
    def solve(self, load, w0=None):
        D = 1 / (12 * (1 - NU ** 2)); w = np.zeros(self.L.shape[0]) if w0 is None else w0.copy(); inn = lambda f: f[1:-1, 1:-1].ravel()
        F = np.zeros_like(w)
        def rest(w):
            xx, yy, xy = self.second(self.full(w), True); F = self.clamped.solve(inn(xy ** 2 - xx * yy)); fx, fy, fz = self.second(self.full(F), False)
            q = load + inn(fy * xx - 2 * fz * xy + fx * yy); return self.poisson.solve(self.poisson.solve(q / D)) - w, F
        # Anderson's mixing: the plain iteration swings at large bulges.
        X, R = [], []
        for k in range(400):
            r, F = rest(w); size = np.max(np.abs(r));
            if size < 1e-7 * max(1e-9, np.max(np.abs(w))): break
            X.append(w.copy()); R.append(r); X, R = X[-8:], R[-8:]
            if len(X) > 1:
                dR = np.array([R[i + 1] - R[i] for i in range(len(R) - 1)]).T; dX = np.array([X[i + 1] - X[i] for i in range(len(X) - 1)]).T
                g = np.linalg.lstsq(dR, r, rcond=None)[0]; w = w + .5 * r - (dX + .5 * dR) @ g
            else: w = w + .3 * r
        else: raise RuntimeError('no rest')
        return w, F
    def surface(self, w, F, m):
        D = 1 / (12 * (1 - NU ** 2)); xx, yy, xy = self.second(self.full(w), True); fx, fy, fz = self.second(self.full(F), False)
        bx, by, bz = 6 * D * -(xx + NU * yy), 6 * D * -(yy + NU * xx), 6 * D * -(1 - NU) * xy; out, top = 0, 0
        W = np.ones(xx.shape) * self.dx * self.dy; W[0] /= 2; W[-1] /= 2; W[:, 0] /= 2; W[:, -1] /= 2
        for s in (1, -1):
            sx, sy, sz = fy + s * bx, fx + s * by, -fz + s * bz; c, r = (sx + sy) / 2, np.hypot((sx - sy) / 2, sz); p, q = c + r, c - r
            pos = p > 1e-12; ratio = np.where(pos, q / np.where(pos, p, 1), 0); out += np.sum(W * np.where(pos, biax(ratio, m) * p, 0) ** m); top = max(top, p.max())
        return out, top

if __name__ == '__main__':
    ratios, loads, table, w = [1, 1.25, 1.5, 2, 2.5, 3, 4], np.exp(np.linspace(np.log(.5), np.log(800), 16)), {}, None
    for r in ratios:
        P = Plate(r); w = None; rows = []
        for q in loads:
            w, F = P.solve(np.full(P.L.shape[0], q), w); s6, top = P.surface(w, F, 6); s7, _ = P.surface(w, F, 7); rows.append([float(np.log(s6)), float(np.log(s7)), float(top), float(np.max(w))])
        table[r] = rows; print(r, [f'{q:.1f}: s {v[2]:.2f} w {v[3]:.2f}' for q, v in list(zip(loads, rows))[::5]])
    # Handbook, thin bending, sides 1 : 1 and 1 : 2, nu .3 -> here nu .22: largest stress = beta q a^2 / h^2.
    # Pressure that is not even: water standing to a share of the height, and nothing behind.
    tries = []
    for r in (1.25, 1.5, 2):
        P = Plate(r); Y = np.tile(P.y / P.b, P.nx - 1)
        for part in (.4, .7, 1, 1.5, 3):
            for Q in (10, 60):
                shape = np.clip(part - Y, 0, None); yy = (np.arange(400) + .5) / 400; even = np.pi / 2 * np.mean(np.clip(part - yy, 0, None) * np.sin(np.pi * yy)); w, F = P.solve(shape / even * Q); got = P.surface(w, F, 7)[0]
                w, F = P.solve(np.full(P.L.shape[0], Q)); want = P.surface(w, F, 7)[0]; tries.append([r, part, Q, round(float((got / want) ** (1 / 7)), 3)])
    print('stress under uneven over even pressure:', tries)
    json.dump({'loads': [float(v) for v in loads], 'ratios': ratios, 'm6': [[v[0] for v in table[r]] for r in ratios], 'm7': [[v[1] for v in table[r]] for r in ratios], 'top': [[v[2] for v in table[r]] for r in ratios], 'bulge': [[v[3] for v in table[r]] for r in ratios], 'uneven': tries}, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'plate.json'), 'w'))
