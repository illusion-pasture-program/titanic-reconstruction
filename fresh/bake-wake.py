"""The waves she makes, worked out once from her own lines: fresh/app/wake-map.bin.

    python fresh/bake-wake.py [hull.json]        about two minutes; writes the map
    python fresh/bake-wake.py --look <folder>    pictures of it as well

What it solves. Water without friction, deep, on which she runs straight on at
speed U; waves small beside their length (Michell 1898, Kelvin 1887; written here
as Hogner did, 1932, with the sources on the plating itself and not on the middle
line). Every patch of plating pushes water aside by U times its slope. For each
width of wave across the track (ky) the answer splits into a train of waves aft
of the patch,

    A(ky) cos(k0 (x - xs)),  k0^2 = K k,  k^2 = k0^2 + ky^2,  K = g / U^2

which is exact however far aft one goes, and a hump close by that dies out ahead
and astern (the integral along the cut kx = i s). Nothing is taken from a table
and there is no knob but these, all named below: waves shorter than SHORT are left
out (breaking and spray eat them), and the push of the run aft is weakened to
RUN of its worth, since the slack water along her sides hides her true lines there.

Coordinates as in the ship: x metres forward of the after perpendicular, y to
port (the map holds one side), heights over the still sea.
"""
import json, sys, struct, gzip
import numpy as np
from pathlib import Path

HERE = Path(__file__).resolve().parent
G, KNOT, LEVEL = 9.81, 1852 / 3600, 10.35
SPEEDS = [22.25, 18.0, 14.0, 10.5, 7.0]     # knots; the page goes over between them
SHORT, RUN = 3.0, 0.55
WIDE = 5200.0                           # the sum over ky repeats itself across this many metres
# The three sheets: first x, first y, metres a point, points along, points across.
SHEETS = [(-108.0, 0.0, 0.25, 1536, 192), (-724.0, 0.0, 1.0, 1024, 256), (-5820.0, 0.0, 4.0, 1536, 384)]


def hull(path):
    h = np.array(json.load(open(path, encoding='utf8')), float).reshape(69, -1)
    return h                             # every half metre up, every metre from x = -10


def sources(h, step=0.5):
    """Half breadth and its slope at the middle of each strip, below the sea."""
    x = np.arange(-10, 269, step) + step / 2; z = np.arange(0.25, LEVEL, 0.5); z = z[z < LEVEL]
    X = np.arange(h.shape[1]) - 10.0
    def at(xx):
        rows = np.array([np.interp(xx, X, h[k]) for k in range(23)])
        return np.array([np.interp(z, np.arange(23) * 0.5, rows[:, i]) for i in range(len(xx))])   # x, z
    b = at(x); slope = (at(x + step / 2) - at(x - step / 2)) / step
    # The table steps by a metre: over three of them the slope is smooth.
    k = np.ones(int(3 / step)) / int(3 / step); slope = np.apply_along_axis(lambda v: np.convolve(v, k, 'same'), 0, slope)
    weak = RUN + (1 - RUN) * np.clip((x - 20) / 80, 0, 1) ** 1.0
    return x, z, b, slope * weak[:, None], 0.5


class Waves:
    def __init__(self, h, knots):
        self.U = U = knots * KNOT; self.K = K = G / U ** 2
        self.x, self.z, self.b, self.slope, self.dz = sources(h); self.dx = self.x[1] - self.x[0]
        self.ky = np.arange(0, 2 * np.pi / SHORT * 1.6, 2 * np.pi / WIDE); self.dky = self.ky[1]
        ky = self.ky; self.k = (K + np.sqrt(K * K + 4 * ky * ky)) / 2; self.k0 = np.sqrt(K * self.k)
        cut = np.exp(-(self.k * SHORT / (2 * np.pi)) ** 4)
        d = LEVEL - self.z; push = -2 * U * self.slope * self.dz * self.dx              # x, z: cubic metres a second
        P = np.zeros((len(self.x), len(ky)))
        for j in range(len(d)): P += push[:, j:j + 1] * np.exp(-self.k * d[j])
        A = 2 * U / G * self.k * self.k0 ** 2 / (2 * self.k ** 2 - self.k0 ** 2) * cut
        part = A * P * np.exp(-1j * np.outer(self.x, self.k0))
        self.sum = np.vstack([np.cumsum(part[::-1], 0)[::-1], np.zeros((1, len(ky)))])  # all that lies ahead of strip i
        self.near(push, d)

    def near(self, push, d):
        """The hump: along the cut, k = i q, s^2 = ky^2 + q^2. Kept on stations a metre apart."""
        U, K = self.U, self.K; self.lx = np.arange(-190, 420, 1.0); q = (np.arange(140) + 0.5) / 140; q = 4.0 * q ** 2; dq = 4.0 * 2 * np.sqrt(q / 4.0) / 140
        self.kl = self.ky[::6]; self.local = np.zeros((len(self.lx), len(self.kl)))      # smooth in ky: every sixth will do
        soft = np.exp(-(q / 2.6) ** 4)
        for n, ky in enumerate(self.kl):
            s = np.sqrt(ky * ky + q * q); f = np.imag((U / G) * s * np.exp(-1j * np.outer(d, q)) / (s * s / K + 1j * q)) * (-1 / np.pi) * dq * q / s * soft
            F = push @ f                                                                # strip, s
            # Forward of a patch it adds, aft of it it takes away: two running sums.
            decay = np.exp(-self.dx * s); ahead = np.zeros((len(self.x) + 1, len(s))); aft = np.zeros_like(ahead)
            for i in range(len(self.x)): ahead[i + 1] = ahead[i] * decay + F[i]          # at strip i, itself counted
            for i in range(len(self.x) - 1, -1, -1): aft[i] = aft[i + 1] * decay + F[i]
            t = (self.lx - self.x[0]) / self.dx; i = np.clip(np.floor(t).astype(int), -1, len(self.x) - 1); g = np.maximum(self.lx - (self.x[0] + i * self.dx), 0)
            one = np.where((i >= 0)[:, None], ahead[np.maximum(i, -1) + 1] * np.exp(-g[:, None] * s), 0)
            j = np.clip(i + 1, 0, len(self.x)); g2 = np.maximum(self.x[0] + j * self.dx - self.lx, 0); two = np.where((j < len(self.x))[:, None], aft[np.minimum(j, len(self.x))] * np.exp(-g2[:, None] * s), 0)
            self.local[:, n] = (one - two).sum(1)
        self.local *= np.exp(-(self.kl * SHORT / (2 * np.pi)) ** 4)

    def rows(self, xs):
        """The height as a sum over ky, for each x: waves and hump apart."""
        t = (xs - self.x[0]) / self.dx; i = np.clip(np.ceil(t).astype(int), 0, len(self.x)); f = np.clip(i - t, 0, 1)[:, None]
        near = np.maximum(i - 1, 0); part = np.where((i > 0)[:, None], (self.sum[near] - self.sum[i]) * (f if True else 0), 0)   # the strip one stands in counts by its share
        W = np.real((self.sum[i] + part) * np.exp(1j * np.outer(xs, self.k0)))
        L = np.array([np.interp(xs, self.lx, self.local[:, n], 0, 0) for n in range(len(self.kl))]).T
        return W, L

    def plain(self, xs, ys):
        """Heights at xs by ys, counted from the plating. She is a wall: what her port
        bow throws up does not come out through her starboard side, as it does when the
        sources shine through her (it stood along her middle body as ripples a metre
        high). Far off the count is from the middle line again: `laid`."""
        out = np.zeros((len(xs), len(ys)), np.float32); w = np.full(len(self.ky), self.dky / np.pi); w[0] /= 2; wl = np.full(len(self.kl), self.dky * 6 / np.pi); wl[0] /= 2
        C, CL = np.cos(np.outer(self.ky, ys)) * w[:, None], np.cos(np.outer(self.kl, ys)) * wl[:, None] * np.exp(-(ys / 300) ** 4)   # kept at fewer ky, it would come again 867 m off
        for a in range(0, len(xs), 128):
            W, L = self.rows(xs[a:a + 128]); out[a:a + 128] = W @ C + L @ CL
        # Dead astern the trains of both sides cross on one line and stand up in a ridge
        # that the slack water of her own wake and the wash of the screws take down.
        s = np.maximum(-xs, 0)[:, None]; return out * (1 - 0.55 * np.clip((8 - xs[:, None]) / 25, 0, 1) * np.exp(-(ys[None, :] / (13 + 0.05 * s)) ** 2) * np.exp(-s / 400))

    def foam(self, xs, ys, Z):
        """White water, 0 to 1: thick and young, and the lace it leaves.

        Water breaks where it is thrown down faster than it can fall: on a steady wave
        a particle at the crest falls away with U^2 d2z/dx2. It begins at about a third
        of g (Longuet-Higgins's limit of a whole crest is .39 g; crests met by ripples
        give way sooner). What broke is carried aft with the water and dies: thick foam
        in seconds, lace in the better part of a minute. BELT is the rubbing of her
        plating, thicker the farther aft (a turbulent layer grows as x^.8)."""
        U, dx = self.U, xs[1] - xs[0]; smooth = lambda v: (np.vstack([v[:1], v[:-1]]) + 2 * v + np.vstack([v[1:], v[-1:]])) / 4
        fall = np.zeros_like(Z); fall[1:-1] = -(Z[2:] - 2 * Z[1:-1] + Z[:-2]) / dx ** 2 * U * U / G
        lean = np.abs(np.gradient(Z, ys[1] - ys[0], axis=1)) if len(ys) > 1 else 0
        broke = np.clip((smooth(fall) - 0.16) / 0.22, 0, 1) + np.clip((lean - 0.36) / 0.25, 0, 1) * (Z > 0)
        run = np.clip(258 - xs, 0, None)[:, None]; aboard = ((xs < 258) & (xs > 2))[:, None]; belt = 0.12 + 0.016 * run ** 0.8 * min(1, U / 9)
        rub = aboard * np.exp(-(ys[None, :] / belt) ** 2) * (0.35 + 0.4 * run / 258) * min(1, U / 9)
        young, lace = np.zeros_like(Z), np.zeros_like(Z); a = b = np.zeros(len(ys)); ka, kb = np.exp(-dx / (U * 2.2)), np.exp(-dx / (U * 26)); step = dx / U
        blur = lambda v, k: (1 - 2 * k) * v + k * np.concatenate([v[1:], v[-1:]]) + k * np.concatenate([v[:1], v[:-1]]); k = min(0.25, 0.02 * dx / (ys[1] - ys[0]) ** 2)
        for i in range(len(xs) - 1, -1, -1):                                                  # from the stem aft
            a = blur(a, k / 2) * ka; b = blur(b, k) * kb; a = a + broke[i] * step * 2.4 * (1 - np.minimum(a, 1)); b = b + (broke[i] * 0.9 + rub[i] * 0.10) * step * (1 - np.minimum(b, 1)); young[i] = np.maximum(a, rub[i] * 0.55); lace[i] = np.maximum(b, rub[i])
        return np.clip(young, 0, 1), np.clip(lace, 0, 1)

    def sheet(self, xs, ys, half, foam=False):
        """A sheet of the map: heights (and foam) at xs by ys, laid round the plating."""
        raw = np.arange(0, ys[-1] + 1e-6, min(ys[1] - ys[0], 1.0)); Z = self.plain(xs, raw); all = [Z, *self.foam(xs, raw, Z)] if foam else [Z]; out = [np.zeros((len(xs), len(ys)), np.float32) for _ in all]
        for n, x in enumerate(xs):
            b = np.interp(x, np.arange(len(half)) - 10.0, half, 0, 0); at = np.where(ys < b, 0, ys - b * np.exp(-np.maximum(ys - b, 0) / 60))
            for o, v in zip(out, all): o[n] = np.interp(at, raw, v[n])
        return out if foam else out[0]


LACE = 1024


def even(v):
    """Every value as often as every other: then `more than 1 - D` covers just D of the sea."""
    r = np.empty(v.size); r[np.argsort(v, axis=None, kind='stable')] = np.arange(v.size); return ((r + 0.5) / v.size).reshape(v.shape)


def cloud(n, rng, slope, low, high):
    """Noise that repeats, of waves `low` to `high` to the tile."""
    f = np.fft.fftfreq(n) * n; r = np.hypot(*np.meshgrid(f, f)); a = np.where((r >= low) & (r <= high), np.maximum(r, 1) ** -slope, 0)
    v = np.real(np.fft.ifft2(np.fft.fft2(rng.normal(size=(n, n))) * a)); return v / v.std()


def pattern():
    """The look of foam, a tile that repeats. Red: rank of a place in the lace. Bubbles
    burst and leave round holes, first few and small, until only threads between them
    stand. Green: rank in the lumps of thick foam. Blue, alpha: its slopes, 0 at .5."""
    from scipy.spatial import cKDTree
    n, rng = LACE, np.random.default_rng(1912); g = (np.arange(n) + 0.5) / n
    warp = [cloud(n, rng, 1.6, 2, 40) * 0.006 for _ in range(2)]; X, Y = np.meshgrid(g, g); P = np.stack([(X + warp[0]) % 1, (Y + warp[1]) % 1], -1).reshape(-1, 2)
    hole = np.zeros((n, n))
    for cells, part in [(110, 1.0), (520, 0.86), (2600, 0.70), (11000, 0.5)]:
        p = rng.random((cells, 2)); size = rng.uniform(0.55, 1.25, cells); d, i = cKDTree(p, boxsize=1).query(P, 3); reach = 0.75 / np.sqrt(cells)
        hole = np.maximum(hole, (np.clip(1 - d / (reach * size[i]), 0, 1).max(1) ** 0.8 * part).reshape(n, n))
    red = even(-hole + 0.05 * cloud(n, rng, 1.0, 8, 300)); lumps = cloud(n, rng, 1.45, 3, 220); green = even(-np.abs(lumps) + 0.35 * cloud(n, rng, 1.2, 2, 24))
    high = 0.6 * green + 0.4 * red; dy, dx = [(np.roll(high, -1, k) - np.roll(high, 1, k)) / 2 * n / 20 for k in (0, 1)]   # a tile of 20 m, lumps a metre high: shaded with less
    s = lambda v: np.clip(np.round(127.5 + v * 127.5 / 6), 0, 255)
    return np.stack([np.round(red * 255), np.round(green * 255), s(dx), s(dy)], -1).astype(np.uint8)


def main():
    a = sys.argv[1:]; look = a[a.index('--look') + 1] if '--look' in a else None
    path = next((v for v in a if v.endswith('.json')), HERE.parent / 'public/fresh-draft/flood/hull.json')
    h = hull(path); half = h[21] * 0.7 + h[20] * 0.3
    if '--lace' in a:       # the pattern by itself, at one, two, three and four fifths of cover
        from PIL import Image
        p = pattern()[..., 0] / 255; Image.fromarray(np.vstack([np.hstack([np.clip((p - 1 + D) / 0.12 + 0.5, 0, 1) * 255 for D in q]) for q in ((.2, .4), (.6, .8))]).astype(np.uint8)).save(look + '/lace.png'); return
    if '--test' in a:
        w = Waves(h, SPEEDS[0]); xs = np.arange(-60, 275, 5.0); at = np.array([np.interp(x, np.arange(280) - 10.0, half, 0, 0) for x in xs]); s = w.sheet(xs, np.arange(0, 64, 0.25), half)
        print('crest', s.max(), 'K', w.K, 'long', 2 * np.pi / w.K)
        for x, b, r in zip(xs, at, s): print(f'{x:6.0f} {b:6.2f} plating {np.interp(b, np.arange(0, 64, .25), r):6.2f}   5 m off {np.interp(b + 5, np.arange(0, 64, .25), r):6.2f}  20 m off {np.interp(b + 20, np.arange(0, 64, .25), r):6.2f}')
        return
    out = []
    for n, knots in enumerate(SPEEDS):
        w = Waves(h, knots)
        for m, (x0, y0, d, nx, ny) in enumerate(SHEETS):
            xs, ys = x0 + np.arange(nx) * d, y0 + np.arange(ny) * d; z, young, lace = w.sheet(xs, ys, half, True)
            print(f'{knots} knots, sheet {m}: {z.min():.2f} to {z.max():.2f} m, thick foam {young.mean():.4f}, lace {lace.mean():.4f}')
            # Row by row across the track, so that a row of the picture runs along her.
            q = (np.clip(np.round(z.T * 5000), -32767, 32767).astype(np.int32) & 0xffff) | (np.round(young.T * 255).astype(np.uint32) << 16) | (np.round(lace.T * 255).astype(np.uint32) << 24); out.append(q.astype('<u4').tobytes())
            if look:
                from PIL import Image
                g = np.clip(z.T[::-1] / 3 * 127 + 128, 0, 255).astype(np.uint8); Image.fromarray(np.vstack([g, (young.T[::-1] * 255).astype(np.uint8), (lace.T[::-1] * 255).astype(np.uint8)])).save(f'{look}/wake-{knots:g}-{m}.png')
    foam = pattern(); out.append(foam.tobytes())
    if look: Image.fromarray(foam[..., :2].transpose(2, 0, 1).reshape(-1, LACE)).save(f'{look}/lace.png')
    head = json.dumps({'knots': SPEEDS, 'lace': LACE, 'sheets': [{'x': a, 'y': b, 'd': c, 'w': e, 'h': f} for a, b, c, e, f in SHEETS], 'perMetre': 5000}).encode()
    body = b''.join(out); (HERE / 'app/wake-map.bin').write_bytes(gzip.compress(struct.pack('<I', len(head)) + head + b' ' * (-len(head) % 4) + body, 9, mtime=0)); print((HERE / 'app/wake-map.bin').stat().st_size / 1e6, 'MB')


if __name__ == '__main__': main()
