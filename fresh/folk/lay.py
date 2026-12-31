"""What the graphics card makes of a pose, worked out here: arms.glsl and `posed` of dance.glsl of PromenadeLab in numbers, for one
body and one moment. poses.py measures with it; `--check` in look.py holds it against the card itself.

Cloth lies on grids of 32 rows and 28 places: left arm, right arm, left leg, right leg, trunk, skirt or long coat (0 to 5).
"""
import numpy as np
from scipy.spatial.transform import Rotation as Ro
from refit import where

R, C, N = 32, 28, 896
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
smooth = lambda x: (lambda q: q * q * (3 - 2 * q))(np.clip(x, 0, 1))
KIND = ('arms', 'legs', 'torso', 'skirts')


def quat(m):
    return Ro.from_matrix(np.asarray(m, float)).as_quat()


def inv(q):
    return q * [-1, -1, -1, 1]


def mul(a, b):
    return np.r_[a[3] * b[:3] + b[3] * a[:3] + np.cross(a[:3], b[:3]), a[3] * b[3] - a[:3] @ b[:3]]


def turned(q, v):
    t = 2 * np.cross(q[..., :3], v)
    return v + q[..., 3:] * t + np.cross(q[..., :3], t)


def joints_of(limb):
    """The joint everything is measured against, and the three that say how it is bent: `by` in arms.glsl."""
    pair, arm = (3, 0) if limb == 5 else (limb // 2, limb % 2)
    return pair, arm, ((1, 6 - arm, 8 - arm, 22 - arm), (0, 12 - 3 * arm, 13 - 3 * arm, 20 - arm), (0, 1, 6, 5), (3, 0, 12, 9))[pair]


def bends(M, limb):
    """The three turns a limb is known by, frames of M as 77 x 3 x 4 for one moment."""
    pair, _, by = joints_of(limb)
    base, up, low, end = (quat(M[k, :, :3]) for k in by)
    return np.array([mul(inv(base), up), mul(inv(base if pair == 3 else up), low), mul(inv(base if pair == 3 else up if pair == 2 else low), end)])


def grid_normals(X):
    n = np.cross(np.roll(X, -1, 1) - np.roll(X, 1, 1), np.concatenate([X[1:2] - X[:1], X[2:] - X[:-2], X[-1:] - X[-2:-1]]))
    return unit(n)


def rows_of(name, level):
    with np.load(where() / (name + '.npz')) as z:
        r = z[str(level)]
        kind = z[f'kind{level}']
    n = np.column_stack([r[:, 4:5].copy().view('f2').reshape(-1, 2), r[:, 5:6].copy().view('f2').reshape(-1, 2)[:, :1]]).astype(float)
    return r[:, :3].copy().view('f4').astype(float), n, r[:, 7].copy(), kind


class Body:
    def __init__(self, name, level=2, more=None):
        """more: limb kind -> (bend, away) of ways of our own, appended to the tables: as `legs/bend` and so on in the files of poses.py."""
        self.name, self.level = name, level
        self.p, self.n, self.info, self.kind = rows_of(name, level)
        self.grid = {}
        for pair, kind in enumerate(KIND):
            if not (where(kind) / (name + '-give.npz')).exists():
                continue
            with np.load(where(kind) / (name + '.npz')) as z:
                g = {k: z[k] for k in z.files}
            with np.load(where(kind) / (name + '-give.npz')) as z:
                bend, wide, away = z['bend'].astype(float), z['wide'], z['away'].astype(float)
            if pair == 2:
                g.update(first=np.zeros((1, R, C), int), second=np.ones((1, R, C), int))
            if pair == 3:
                g.update(first=np.zeros((1, R, C), int), second=np.full((1, R, C), 3))
                wide = [wide, wide]
            if pair > 1:
                g.update(rest=g['rest'][None], w=g['w'][None])
                bend, away = bend[None], away[None]
            self.grid[kind] = dict(rest=g['rest'].astype(float), w=g['w'].astype(float), first=g['first'].astype(int), second=g['second'].astype(int),
                                   bend=bend, away=away, wide=np.asarray(wide, float))
        if more:
            self.add(more)
        if 'torso' in self.grid:
            from torso_give import on_grid
            T = self.grid['torso']['rest'][0]
            self.seam = [on_grid(T, self.grid['arms']['rest'][s, 0]) for s in (0, 1)]

    def add(self, more):
        for kind, (bend, away) in more.items():
            g = self.grid[kind]
            b, a = np.asarray(bend, float), np.asarray(away, float)
            if b.ndim == 3:
                b, a = b[None], a[None]
            g['bend'], g['away'] = np.concatenate([g['bend'], b], 1), np.concatenate([g['away'], a], 1)

    def shares(self, M, limb):
        pair, arm, _ = joints_of(limb)
        g = self.grid[KIND[pair]]
        q = bends(M, limb)
        d = 1 - (g['bend'][arm] * q).sum(-1) ** 2                # ways x 3
        if pair == 2:
            m = len(d) // 3
            out = np.zeros(len(d))
            for n in range(3):
                s = np.exp(-d[n * m:n * m + m, n] ** 2 / g['wide'][min(n, 1)]) + 1e-12
                out[n * m:n * m + m] = s / s.sum()
            return out
        s = np.exp(-((d ** 2).sum(1) if pair == 3 else d.sum(1)) / g['wide'][arm]) + 1e-12
        s /= s.sum()
        return np.where(s > .0005, s, 0)

    def base(self, M, limb, around=False):
        """Where the joints alone put the grid, and how it is turned there. around: about the joint also where the card mixes plainly."""
        pair, arm, _ = joints_of(limb)
        g = self.grid[KIND[pair]]
        X, w = g['rest'][arm].reshape(N, 3), g['w'][arm].reshape(N, 1)
        if pair == 0 and 'torso' in self.grid:
            pass
        a, b = g['first'][arm].ravel(), g['second'][arm].ravel()
        A, B = M[a].astype(float), M[b].astype(float)
        qa, qb = quat(A[:, :, :3]), quat(B[:, :, :3])
        qb = np.where((qa * qb).sum(1, keepdims=True) < 0, -qb, qb)
        r = qa * (1 - w) + qb * w
        n = 1 / np.linalg.norm(r, axis=1, keepdims=True)
        go = lambda T: np.einsum('nij,nj->ni', T[:, :, :3], X) + T[:, :, 3]
        plain = go(A) * (1 - w) + go(B) * w
        t = B[:, :, 3] - A[:, :, 3]
        d = .5 * w * n * np.column_stack([qb[:, 3:] * t + np.cross(t, qb[:, :3]), -(t * qb[:, :3]).sum(1)])
        q = r * n
        dual = turned(q, X) + A[:, :, 3] + 2 * (q[:, 3:] * d[:, :3] - d[:, 3:] * q[:, :3] + np.cross(q[:, :3], d[:, :3]))
        use = (a[:, None] < 2) & (not around)
        return np.where(use, plain, dual), q

    def lay(self, M):
        """All grids of this body in the pose M (77 x 3 x 4): limb -> 32 x 28 x 3, and how each place faces."""
        M = np.asarray(M, float)
        out = {}
        for limb in (4, 5, 2, 3, 0, 1):
            pair, arm, _ = joints_of(limb)
            kind = KIND[pair]
            if kind not in self.grid:
                continue
            x, q = self.base(M, limb)
            give = np.einsum('k,knj->nj', self.shares(M, limb), self.grid[kind]['away'][arm])
            x = (x + turned(q, give)).reshape(R, C, 3)
            if pair == 0 and 4 in out:
                u, v = self.seam[arm]
                gap = self.on(4, out[4], u, v, self.grid['arms']['rest'][arm, 0])[0] - x[0]
                x[:6] += gap * (1 - smooth(np.arange(6) / 6.))[:, None, None]
            out[limb] = x, grid_normals(x)
        return out

    def on(self, limb, laid, u, v, p, facing=None):
        """Points p at rest that hang on a grid at place u, v (0 to 1): where they are and how they are turned."""
        pair, arm, _ = joints_of(limb)
        Q = self.grid[KIND[pair]]['rest'][arm]
        X, n_ = laid
        m_ = grid_normals(Q)
        u, v = u * C, v * (R - 1)
        c, r = np.floor(u).astype(int) % C, np.minimum(v.astype(int), R - 2)
        d = (c + 1) % C
        u, v = (u - np.floor(u))[:, None], np.clip(v - r, 0, 1)[:, None]
        w = [(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v]
        at = [(r, c), (r, d), (r + 1, c), (r + 1, d)]
        mix = lambda Z: sum(a * Z[i] for a, i in zip(w, at))
        n, m, g, h = unit(mix(n_)), unit(mix(m_)), mix(X), mix(Q)
        down = lambda Z: (Z[at[2]] - Z[at[0]]) * (1 - u) + (Z[at[3]] - Z[at[1]]) * u
        a, b = down(X), down(Q)
        a, b = unit(a - n * (a * n).sum(1, keepdims=True)), unit(b - m * (b * m).sum(1, keepdims=True))
        T = np.stack([a, np.cross(n, a), n], -1) @ np.swapaxes(np.stack([b, np.cross(m, b), m], -1), 1, 2)
        return g + np.einsum('nij,nj->ni', T, p - h), T

    def points(self, M, laid=None, only=None):
        """Where all patches are in the pose, and which way they face."""
        M = np.asarray(M, float)
        laid = laid or self.lay(M)
        p, n, i = self.p, self.n, self.info
        if only is not None:
            p, n, i = p[only], n[only], i[only]
        out, face = np.zeros_like(p), np.zeros_like(n)
        a = i & 255
        u, v = ((i >> 8) & 4095) / 4096., (i >> 20) / 4095.
        grids = (a >= 77) | (((a == 3) | (a == 42)) & (5 in laid))
        for pair, codes in ((0, (77,)), (1, (78,)), (2, (79,)), (3, (3, 42))):
            on = np.flatnonzero(np.isin(a, codes))
            if not len(on) or not grids[on[0]]:
                continue
            if pair == 3:
                parts = [(5, on, v[on])]
            else:
                w = v[on] * 63.
                row = np.minimum(w.astype(int), 62)
                row = np.where(row == 31, np.where(w < 31.5, 30, 32), row)
                low = row >= 32
                parts = [(2 * pair, on[~low], np.clip(w[~low], 0, 31) / 31)] + [(2 * pair + 1, on[low], np.clip(w[low] - 32, 0, 31) / 31)] * bool(low.any())
            for limb, k, down in parts:
                if len(k):
                    out[k], T = self.on(limb, laid[limb], u[k], down, p[k])
                    face[k] = np.einsum('nij,nj->ni', T, n[k])
        on = np.flatnonzero(~grids)
        A, B, w = M[a[on]], M[np.minimum((i[on] >> 8) & 255, 76)], (i[on] >> 16)[:, None, None] / 65535.
        F = A + (B - A) * w
        first, second = a[on], (i[on] >> 8) & 255
        pair = np.isin(first, (9, 10, 12, 13, 5, 6)) & ((second == first + 1) | (first < 7) & (second == first + 2)) | (first == 0) & np.isin(second, (9, 12)) | np.isin(first, (11, 14)) & np.isin(second, (23, 24))
        x = np.einsum('nij,nj->ni', F[:, :, :3], p[on]) + F[:, :, 3]
        f = np.einsum('nij,nj->ni', F[:, :, :3], n[on])
        k = np.flatnonzero(pair & (w[:, 0, 0] > 0) & (w[:, 0, 0] < .999))
        if len(k):
            qa, qb = quat(A[k, :, :3]), quat(B[k, :, :3])
            qb = np.where((qa * qb).sum(1, keepdims=True) < 0, -qb, qb)
            t, z = B[k, :, 3] - A[k, :, 3], w[k, :, 0]
            r = qa * (1 - z) + qb * z
            m = 1 / np.linalg.norm(r, axis=1, keepdims=True)
            d, q = .5 * z * m * np.column_stack([qb[:, 3:] * t + np.cross(t, qb[:, :3]), -(t * qb[:, :3]).sum(1)]), r * m
            x[k] = turned(q, p[on][k]) + A[k, :, 3] + 2 * (q[:, 3:] * d[:, :3] - d[:, 3:] * q[:, :3] + np.cross(q[:, :3], d[:, :3]))
            f[k] = turned(q, n[on][k])
        out[on], face[on] = x, unit(f)
        return out, face
