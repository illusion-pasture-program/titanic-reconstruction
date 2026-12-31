"""The garland under the hand rails as a sculpture: every leaf, berry and ribbon
a form of its own, laid from the back to the front on a rounded moulding. Heights
in mm from the middle of the rail; x along the rail, 0 at the crossing, -250 to
250, y from the head of the band down. One repeat, which closes on itself.

Two layouts, both measured in Rau's plates (crew/props/rail-leaf-band.md):
    level   the straight level rail of the boat deck: a middle row of full
            leaves, and between them a pair above and below
    raking  the raking rail of A deck: two rows that take turns, half leaves above
Every tip lies over the foot of the next leaf, as scales do.

    python fresh/ship/props/_garland.py <picture>     both, in a slanting light

`Garland(which)` gives
    mesh(form)   points, faces and drawing coordinates: 'near', 'middle', 'far'
    owner()      which form is seen at every pixel, by the near mesh
    shown()      true directions of the carved surface there, each form by itself:
                 its edges are in the mesh, so no edge is drawn
Points carry the direction of the plain moulding, not of the carving. So one
sheet serves all three meshes (see _carve.mjs)."""
import cv2 as cv
import numpy as np

# Breadth: .064 on the level rail of the boat deck, .067 on the middle rail of D and .061 on
# that of B aft, each against the cast medallion of the iron beside it. The two layouts below
# were read when it was held to be .054, in parts of that breadth: `S` brings them to size.
LONG, TALL = 500., 64.
S = TALL / 54.
PX = .2
# The moulding: how far it stands from the middle of the rail, head and foot, and
# at its belly. The belly is read from the crossing on the level rail: seen some 60
# degrees from the side its ribbons bend by 22 mm along the rail, which takes 12 mm.
EDGE, BELLY = (25.5, 24.), 34.
WAVE = 25.                    # mm from scallop to scallop of a leaf, as in the plates
BLUNT = 26.                  # mm in which a leaf's end rounds off, as in the plates

# (tip x, tip y, foot x, foot y, half breadth), mm. Tips point to +x.
LEAVES = {
    'level': [
        (98, 27, -30, 27, 15.), (288, 27, 101, 27, 15.), (468, 28, 291, 28, 15.),
        (200, 7, 56, 12.5, 15.2), (200, 47.5, 56, 42, 15.2), (389, 7, 246, 12.5, 15.2), (389, 47.5, 246, 42, 15.2),
        (520, 9, 376, 12, 15.), (520, 46, 376, 43, 15.), (108, 5, -14, 9, 11.), (108, 50, -14, 46, 11.),
        (302, 5, 176, 9, 12.), (302, 50, 176, 46, 12.)],
    'raking': [
        (143, 40, 10, 37, 14.6), (130, 7, 10, 13, 11.8), (234, 28, 3, 24, 14.5),
        (225, 52, 97, 46, 12.5), (286, 7, 119, 12, 12.), (335, 40, 193, 38, 14.8),
        (374, 7, 243, 13.5, 12.), (369, 50, 277, 34, 13.), (471, 24, 287, 24, 15.),
        (439, 43, 327, 47, 12.5), (537, 40, 417, 46, 11.), (517, 6, 367, 9, 12.)]}
# (x, y, radius)
BERRIES = {
    'level': [(189, 22.4, 4.8), (191, 32.2, 4.6), (375, 23.4, 4.8), (373, 32.8, 4.6), (283, 10.5, 4.4), (277, 44.4, 4.4), (460, 11.2, 4.6), (457, 45, 4.3),
              (94, 10.6, 4.3), (92, 44.2, 4.3), (4, 46.5, 4.8), (15, 46.8, 4.7), (-9, 6.4, 4.6), (2, 6.2, 4.5)],
    'raking': [(138, 18, 4.8), (131, 27.8, 4.5), (229, 38.2, 4.5), (238, 47, 4.6), (369, 16, 4.9), (363, 27.4, 4.7), (451, 43.5, 4.8), (455, 5.5, 4.6),
               (215, 5.5, 4.4), (5, 46.6, 4.9), (15.5, 46.4, 4.9), (-9, 5.6, 4.5), (2, 5.4, 4.5)]}
# Middle line of the two ribbons, as they show from straight in front, and their
# breadth square to it. The first lies on the second.
RIBBONS = {
    'level': (((-52, -3), (0, 26), (50, 57)), ((-52, 57), (0, 27), (50, -3)), 15.5),
    'raking': (((-29, -3), (8, 27), (48, 57)), ((-50, 57), (-6, 27), (40, -3)), 17.)}


def smooth(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def moulding(y):
    q = np.asarray(y) / TALL * 2 - 1
    e = np.interp(y, [0, TALL], EDGE)
    return e + (BELLY - np.mean(EDGE)) * (1 - np.abs(q) ** 2.2)


def upright(y):
    """Direction in which the plain moulding looks: x along, y up, z out."""
    s = (moulding(np.asarray(y) + .5) - moulding(np.asarray(y) - .5))
    n = np.stack([np.zeros_like(s), s, np.ones_like(s)], -1)
    return n / np.linalg.norm(n, axis=-1, keepdims=True)


class Leaf:
    kind = 'leaf'

    def __init__(self, tip, foot, half, seed):
        self.a, self.b, self.half, self.seed = np.array(foot, float), np.array(tip, float), half, seed
        self.long = float(np.hypot(*(self.b - self.a)))
        self.x0, self.x1 = foot[0], tip[0]
        self.ease = .85 + .3 * ((seed * 7 % 5) / 4)                       # none is lifted quite like the next

    def middle(self, x):
        """y of the midrib: none is quite straight."""
        u = (np.asarray(x) - self.a[0]) / (self.b[0] - self.a[0])
        return self.a[1] + (self.b[1] - self.a[1]) * u + 1.1 * np.sin(np.pi * np.clip(u, 0, 1)) * np.sin(self.seed * 2.1 + 1)

    def breadth(self, x, side):
        """Half breadth above (side -1) and below (1) the midrib."""
        t = np.clip((np.asarray(x) - self.a[0]) / (self.b[0] - self.a[0]), 0, 1)
        # Broad to near its end, then round and blunt: in Rau's plates the last 26 mm.
        e = np.clip(1 - (self.b[0] - np.asarray(x)) / BLUNT, 0, 1)
        body = (.9 + .1 * smooth(t / .4)) * (.62 * np.sqrt(1 - e ** 2) + .38 * (1 - e ** 1.8))
        return self.half * body * (1 + .062 * side * np.sin(self.wave(x)) * smooth((.96 - t) / .12))

    def wave(self, x):
        return 2 * np.pi * ((np.asarray(x) - self.a[0]) / WAVE + .19 * self.seed)

    def height(self, X, Y, fine=True):
        t = np.clip((X - self.a[0]) / (self.b[0] - self.a[0]), 0, 1)
        v = Y - self.middle(X); side = np.where(v < 0, -1., 1.)
        q = np.minimum(np.abs(v) / np.maximum(self.breadth(X, side), .8), 1.)
        # The ribbon draws the garland in where it is tied.
        tied = 1 - .62 * np.exp(-(np.abs((X + LONG / 2) % LONG - LONG / 2) / 42.) ** 4)
        lift = .4 + 5.4 * self.ease * smooth(t / .82) - 1. * smooth((t - .86) / .14)
        # A rounded back that falls away to both edges, some 5 mm.
        # (Seen from 43 degrees above on H1576 the leaves bulge more than Rau's plates tell.)
        h = moulding(np.clip(Y, 0, TALL)) + (lift + 9.2 * np.sqrt(1 - .9 * q ** 2.) - 5.4) * tied
        # Hollows near the edge, between the scallops, no two of one depth.
        deep = 1.9 + .6 * np.sin(self.wave(X) * .37 + 2.3 * self.seed + side)
        folds = deep * side * np.sin(self.wave(X - .3 * np.abs(v))) * smooth((q - .3) / .65) * smooth((1. - t) / .15)
        h = h + folds * tied
        if fine:
            # The rib, and beside it the hollow that is a dark band in the plates.
            rib = .8 * np.exp(-(v / .9) ** 2) - .9 * np.exp(-((np.abs(v) - 2.9) / 1.7) ** 2)
            vein = .07 * np.sin(3 * self.wave(X - .8 * np.abs(v)) + side) * smooth((q - .08) / .2) * smooth((1 - q) / .3)
            h = h + (rib + vein) * smooth((.95 - t) / .3)
            # A narrow lip along the edge, highest on the lobes: there the plates have
            # their small lights.
            crest = .55 + .45 * side * np.sin(self.wave(X - .3 * np.abs(v)))
            h = h + 1.1 * crest * np.exp(-((q - .84) / .085) ** 2) * smooth(t / .2)
        return h

    def inside(self, X, Y):
        v = Y - self.middle(X)
        return (X > self.x0) & (X < self.x1) & (np.abs(v) < self.breadth(X, np.where(v < 0, -1., 1.)))

    def rows(self, form):
        """x of the sections: where the edge swings out and in, and round the tip."""
        L = self.b[0] - self.a[0]; step = WAVE / 2 if form == 'near' else WAVE * 1.7
        k = np.arange(-2, 40) * step + (.25 - .19 * self.seed) * WAVE + self.a[0]
        end = [self.x1 - d for d in ((11., 4., .8, 0.) if form == 'near' else (8., 0.))]
        return np.unique(np.r_[self.x0, k[(k > self.x0 + 6) & (k < end[0] - (8 if form == 'near' else 14))], end])

    def sheet(self, form, cut):
        x = self.rows(form); x = np.unique(np.r_[x[(x > cut[0]) & (x < cut[1])], np.clip([self.x0, self.x1], *cut)])
        if len(x) < 2 or x[-1] - x[0] < .5:
            return None
        q = np.array([-1, 0, 1.])
        m = self.middle(x)[:, None]
        w = np.where(q < 0, self.breadth(x, -1.)[:, None], self.breadth(x, 1.)[:, None])
        Y = np.clip(m + q * w, 0, TALL); X = np.broadcast_to(x[:, None], Y.shape)
        return X, Y, self.height(X, np.where(np.abs(q) == 1, m + .97 * (Y - m), Y), False), (0, -1)


class Ribbon:
    """A flat band with four rolls along it, and an edge of its own."""
    kind = 'ribbon'

    def __init__(self, line, wide, high, shift):
        self.k = np.polyfit([p[1] for p in line], [p[0] + shift for p in line], 2)
        self.wide, self.high = wide, high
        self.x0, self.x1 = min(p[0] for p in line) + shift - 25, max(p[0] for p in line) + shift + 25

    def across(self, X, Y):
        lean = 2 * self.k[0] * Y + self.k[1]
        return (X - np.polyval(self.k, Y)) / np.hypot(1, lean) / (self.wide / 2)

    def height(self, X, Y, fine=True):
        q = np.clip(self.across(X, Y), -1, 1)
        h = moulding(np.clip(Y, 0, TALL)) + self.high + 1.2 * (1 - q * q)
        if fine:                                                          # the rolls wander a little: a knife made them
            f = (q + 1) / 2 * 4; f = f + .22 * np.sin(f * 1.7 + Y * .05 + self.high)
            t = 2 * (f - np.floor(f)) - 1
            h = h + 1.7 * (np.sqrt(np.clip(1 - .92 * t * t, 0, 1)) - .6)   # as deep as they show on H1576
        return h

    def inside(self, X, Y):
        return np.abs(self.across(X, Y)) < 1

    def sheet(self, form, cut):
        y = np.linspace(0, TALL, 7 if form == 'near' else 4); q = np.array([-1., 0, 1])
        lean = 2 * self.k[0] * y + self.k[1]
        X = np.polyval(self.k, y)[:, None] + q * (self.wide / 2 * np.hypot(1, lean))[:, None]
        if X.max() < cut[0] or X.min() > cut[1]:
            return None
        Y = np.broadcast_to(y[:, None], X.shape)
        return X[:, ::-1], Y, self.height(X, Y, False)[:, ::-1], (0, -1)


class Berry:
    kind = 'berry'

    def __init__(self, x, y, r):
        self.x, self.y, self.r, self.c = x, y, r, float(moulding(y)) + 4.6
        self.x0, self.x1 = x - r, x + r

    def rest(self, under):
        """Lies on what is there, more than half of it free."""
        x = self.x + np.array([-.6, 0, .6, 0]) * self.r; y = np.clip(self.y + np.array([0, -.6, 0, .6]) * self.r, 0, TALL)
        z = np.mean([max([float(moulding(b))] + [float(f.height(np.array([a]), np.array([b]), False)[0]) for f in under if f.kind == 'leaf' and f.inside(a, b)][-1:]) for a, b in zip(x, y)])
        self.c = min(z + .5 * self.r, 47. - self.r)

    def height(self, X, Y, fine=True):
        d2 = (X - self.x) ** 2 + (Y - self.y) ** 2
        h = self.c + np.sqrt(np.maximum(self.r ** 2 - d2, .02 * self.r ** 2))
        return h - .5 * np.exp(-((X - self.x - 1.4) ** 2 + (Y - self.y) ** 2) / .5) if fine else h     # its eye

    def inside(self, X, Y):
        return (X - self.x) ** 2 + (Y - self.y) ** 2 < self.r ** 2


class Garland:
    def __init__(self, which, px=PX):
        self.which, self.px = which, px
        self.n, self.m = round(LONG / px), round(TALL / px)
        self.X, self.Y = np.meshgrid((np.arange(self.n) + .5) * px - LONG / 2, (np.arange(self.m) + .5) * px)
        three, A = (-LONG, 0., LONG), []
        leaves = [(t[0] + s, i, t, s) for i, t in enumerate(LEAVES[which]) for s in three]
        A += [Leaf((tx + s, ty * S), (fx + s, fy * S), w * S, i) for _, i, (tx, ty, fx, fy, w), s in sorted(leaves, reverse=True)]
        berries = [(x, y * S, r * S ** .5) for x, y, r in BERRIES[which]]
        A += [Berry(x + s, y, r) for x, y, r in berries if abs(x) >= 20 for s in three]
        over, under, wide = RIBBONS[which]; over, under = ([(x, y * S) for x, y in line] for line in (over, under))
        for s in three:
            A += [Ribbon(under, wide * S, 4.8, s), Ribbon(over, wide * S, 7.2, s)]
            A += [Berry(x + s, y, r) for x, y, r in berries if abs(x) < 20]
        self.forms = [f for f in A if f.x1 > -LONG / 2 and f.x0 < LONG / 2]
        for f in self.forms:
            if f.kind == 'berry':
                f.rest(self.forms)

    def window(self, f):
        return slice(*np.clip(np.searchsorted(self.X[0], (f.x0 - 5, f.x1 + 5)), 0, self.n))

    def owner(self):
        """Index of the form seen, -1 the ground; and its height. `self.cut` is the
        groove a carver runs round a form to set it off from what lies under it, and
        its slopes: the dark lines of the plates, 4 to 5 mm broad with the shade in them."""
        own, z = np.full((self.m, self.n), -1), moulding(self.Y) - .6; cut = np.zeros((3, self.m, self.n))
        for i, f in enumerate(self.forms):
            c = self.window(f); X, Y = self.X[:, c], self.Y[:, c]
            h = f.height(X, Y); on = f.inside(X, Y) & ((h > z[:, c]) | (f.kind == 'leaf'))
            own[:, c][on], z[:, c][on] = i, h[on]
            if not on.any():
                continue
            far = cv.distanceTransform(np.uint8(~on), cv.DIST_L2, 5) * self.px
            # Round a leaf's end the line is twice as broad as along its sides.
            broad = 2.1 + 1.7 * smooth((X - f.x1 + BLUNT) / 14.) if f.kind == 'leaf' else 2.3
            # On H1576 the holes at the tips are black in full light: cut deep there.
            g = -(4.4 + 2.4 * smooth((X - f.x1 + BLUNT) / 14.) if f.kind == 'leaf' else 2.8) * np.exp(-(far / broad) ** 2); gy, gx = np.gradient(g, self.px)
            low = ~on & (g < cut[0][:, c])
            for a, b in zip(cut, (g, gx, gy)):
                a[:, c][low] = b[low]; a[:, c][on] = 0
        self.cut = cut
        return own, z

    def shown(self):
        own, z = self.owner(); gy, gx = np.gradient(moulding(self.Y), self.px)
        for i, f in enumerate(self.forms):
            on = own == i
            if on.any():
                c = self.window(f); a, b = np.gradient(f.height(self.X[:, c], self.Y[:, c]), self.px)
                gy[:, c][on[:, c]], gx[:, c][on[:, c]] = a[on[:, c]], b[on[:, c]]
        g, a, b = self.cut; n = np.dstack([-gx - a, gy + b, np.ones_like(gx)])
        return n / np.linalg.norm(n, axis=2)[..., None], z + g

    def mesh(self, form='near'):
        """x to the right from 0, y up from 0, z out, as in _relief.py. The first
        `front` faces are what is seen from in front, from the back to the front."""
        V, N, U, F, W, end = [], [], [], [], [], (-LONG / 2, LONG / 2)
        own = self.owner()[0]
        near = lambda i: np.pad(own == i, 0)

        def add(X, Y, Z, n=None, on=None):
            """`on`: place on the sheet, if not its own."""
            at = sum(map(len, V)); Y = np.asarray(Y, float).ravel()
            U.append(np.column_stack([np.ravel(X), Y]) if on is None else on)
            V.append(np.column_stack([np.ravel(X), Y, np.ravel(Z)])); N.append(upright(Y) if n is None else n)
            return at

        def quads(at, r, c, i=None):
            """Only what is seen: not a face of which less than a crumb shows."""
            P = V[-1]; out = []
            for a in range(r - 1):
                for b in range(c - 1):
                    k = [a * c + b, (a + 1) * c + b, (a + 1) * c + b + 1, a * c + b + 1]
                    if i is not None:
                        q = P[k]; x0, x1 = (np.r_[q[:, 0].min(), q[:, 0].max()] + LONG / 2) / self.px; y0, y1 = np.r_[q[:, 1].min(), q[:, 1].max()] / self.px
                        # At an end of the piece the common section decides: the next piece has the other half.
                        edge = next((e for e in (0, -1) if abs(np.abs(q[:, 0] - end[e])).min() < 1e-6), None)
                        if edge is not None and (own[max(0, int(y0)):int(y1) + 1, edge] == i).any():
                            pass
                        elif (own[max(0, int(y0)):int(y1) + 1, max(0, int(x0)):int(x1) + 1] == i).sum() * self.px ** 2 < (2.6 if form == 'near' else 26):
                            continue
                    for t in ([k[0], k[1], k[2]], [k[0], k[2], k[3]]):
                        u, v, w = P[t]
                        if np.linalg.norm(np.cross(v - u, w - u)) > .02:
                            out.append([at + j for j in t])
            return out

        if form == 'far':                                                 # one rounded face; the sheet does the rest
            x, y = np.linspace(*end, 12), np.linspace(0, TALL, 6)
            Y, X = np.meshgrid(y, x); F += quads(add(X, Y, moulding(Y) + 5. * (1 - np.abs(Y / TALL * 2 - 1) ** 4)), 12, 6)
        else:
            # The ground runs through under everything, so no gap looks into the rail.
            x, y = np.linspace(*end, 3), np.linspace(0, TALL, 5 if form == 'near' else 4)
            Y, X = np.meshgrid(y, x); F += quads(add(X, Y, moulding(Y) - .6), len(x), len(y))
            for i, f in enumerate(self.forms):
                if (own == i).sum() * self.px ** 2 < (12 if form == 'near' else 60) and not (own[:, [0, -1]] == i).any():      # square mm of it are seen
                    continue
                if f.kind == 'berry':
                    k = 7 if form == 'near' else 4; a = np.arange(k) / k * 2 * np.pi + .3; c, s = np.cos(a), np.sin(a)
                    ring = lambda r, z: (f.x + c * r, np.clip(f.y + s * r, 0, TALL), np.full(k, z))
                    P = [np.r_[u, v, w] for u, v, w in zip(ring(f.r * 1.03, f.c - 2.4), ring(f.r * .74, f.c + f.r * .70), ([f.x], [f.y], [f.c + f.r]))]
                    # The ball keeps its own directions: it is seen from the side.
                    j = np.arange(k); g = (j + 1) % k
                    if form == 'middle':
                        at = add(*(np.r_[p[:k], p[-1:]] for p in P)); F += [[at + u, at + k, at + v] for u, v in zip(j, g)]
                        continue
                    at = add(*P)
                    F += [[at + u, at + v, at + w] for u, v, w in np.r_[np.c_[j, j + k, g], np.c_[g, j + k, g + k], np.c_[j + k, np.full(k, 2 * k), g + k]]]
                    continue
                got = f.sheet(form, end)
                if got is None:
                    continue
                X, Y, Z, sides = got; r, c = X.shape
                F += quads(add(X, Y, Z), r, c, i)
                for b in sides:                                           # its edge, down to what lies under it
                    if (Y[:, b] <= .01).all() or (Y[:, b] >= TALL - .01).all():
                        continue
                    ex, ey, ez = X[:, b], Y[:, b], Z[:, b]; way = 1 if b else -1
                    d = np.gradient(np.column_stack([ex, ey]), axis=0) + 1e-9; o = np.column_stack([-d[:, 1], d[:, 0]]) * way
                    if f.kind == 'ribbon':
                        o = np.column_stack([np.full(r, -1. * way), np.zeros(r)])
                    o /= np.linalg.norm(o, axis=1)[:, None]
                    n = np.column_stack([o[:, 0], -o[:, 1], np.full(r, .45)]); n /= np.linalg.norm(n, axis=1)[:, None]
                    foot = np.maximum(moulding(np.clip(ey, 0, TALL)) - .8, ez - (6.5 if f.kind == 'leaf' else 7.5))
                    # Drawn from the groove beside it: as dark as that.
                    on = lambda d: np.column_stack([np.clip(ex + o[:, 0] * d, *end), np.clip(ey + o[:, 1] * d, 0, TALL)])
                    at = add(np.r_[ex, np.where(np.abs(np.abs(ex) - end[1]) < 1e-6, ex, np.clip(ex + o[:, 0] * .3, *end))], np.clip(np.r_[ey, ey + o[:, 1] * .3], 0, TALL), np.r_[ez, foot], np.r_[n, n], np.r_[on(.3), on(1.)])
                    P = V[-1]
                    for a in range(r - 1):
                        i0, j0 = int(np.clip((ey[a] + ey[a + 1]) / 2 / self.px, 0, self.m - 1)), int(np.clip(((ex[a] + ex[a + 1]) / 2 + LONG / 2) / self.px, 0, self.n - 1)); h = round(1. / self.px)
                        edge = next((e for e in (0, -1) if min(abs(ex[a] - end[e]), abs(ex[a + 1] - end[e])) < 1e-6), None)
                        if not ((own[max(0, i0 - h):i0 + h, max(0, j0 - h):j0 + h] == i).any() or edge is not None and (own[:, edge] == i).any()) or max(ey[a], ey[a + 1]) <= .01 or min(ey[a], ey[a + 1]) >= TALL - .01:
                            continue
                        for t in ([a, a + 1, r + a + 1], [a, r + a + 1, r + a]):
                            u, v, w = P[t]; m = np.cross(v - u, w - u) * [1, 1, 1]
                            if np.linalg.norm(m) > .02:
                                W.append([at + j for j in (t if m[0] * o[a, 0] + m[1] * o[a, 1] > 0 else t[::-1])])
        V, N, U = np.vstack(V), np.vstack(N), np.vstack(U)
        U = np.column_stack([U[:, 0] + LONG / 2, TALL - U[:, 1]])
        P =np.column_stack([V[:, 0] + LONG / 2, TALL - V[:, 1], V[:, 2]])
        def turned(T):                                                    # all look outward, y turned up
            T = np.array(T, int).reshape(-1, 3); a, b, c = (P[T[:, k]] for k in range(3))
            bad = np.cross(b - a, c - a)[:, 2] < 0; T[bad] = T[bad][:, ::-1]
            return T
        F = turned(F); W = np.array(W, int).reshape(-1, 3)[:, ::-1]       # y was turned over: so were they
        f = np.vstack([F, W]); used, f = np.unique(f, return_inverse=True); f = f.reshape(-1, 3)
        return dict(v=P[used], n=N[used], uv=U[used], f=f, front=len(F), points=len(used))


if __name__ == '__main__':
    import sys
    rows = []
    for w in ('level', 'raking'):
        G = Garland(w); n, z = G.shown()
        L = np.array([-.35, .75, .55]); L /= np.linalg.norm(L)
        hid = np.clip((cv.GaussianBlur(np.float32(z), (0, 0), 12) - z) / 5, 0, 1)
        rows.append(np.uint8(np.clip(n @ L, 0, 1) * (1 - .75 * hid) * 235))
        for f in ('near', 'middle', 'far'):
            m = G.mesh(f); print(w, f, len(m['f']), 'faces, of them walls', len(m['f']) - m['front'], 'to', m['v'][:, 2].max().round(1))
    cv.imwrite(sys.argv[1], np.vstack(rows))
