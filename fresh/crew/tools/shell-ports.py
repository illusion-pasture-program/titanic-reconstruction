"""The rows of side lights of E, F and G, each photograph laid flat along the row.

  node fresh/crew/tools/shell-form.mjs <form.json>          first: the form as numbers
  python fresh/crew/tools/shell-ports.py <form.json> <E|F|G|D|C> <port|starboard> <x0> <x1> <out.png> [set ...] [--px 60] [--high 1.1] [--z 0]
  python fresh/crew/tools/shell-ports.py <form.json> settle   the readings on frame spaces, all sets together

The cameras are those the examiners fitted (crew/photos/<set>.json). Every strip follows the
row's own line over deck height, so a row lies level in it; above it the middles of the frame
spaces (grey) and below it the lights of plan.ports as they stand (red) or of
crew/runs/shell-ports.json (green). A dark spot under a grey tick is a light of hers.
"""
import json, os, sys, warnings
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps
Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__)); PH = os.path.join(HERE, '../photos'); RUN = os.path.join(HERE, '../runs/shell-ports.json')
BY = json.load(open(os.path.join(HERE, '../runs/shell-ports-read.json'), encoding='utf8'))['by_D']
np.seterr(all='ignore'); warnings.simplefilter('ignore')
F = json.load(open(sys.argv[1])); XS, ZS, HALF = np.array(F['xs']), np.array(F['zs']), np.array(F['half'])
FR = np.array(sorted(F['frames'].values())); MID = (FR[1:] + FR[:-1]) / 2


def half(x, z):
    i, k = np.clip((x - XS[0]) / .25, 0, len(XS) - 1.001), np.clip(z / .1, 0, len(ZS) - 1.001); a, b = i.astype(int), k.astype(int); p, q = i - a, k - b
    return (HALF[b, a] * (1 - p) + HALF[b, a + 1] * p) * (1 - q) + (HALF[b + 1, a] * (1 - p) + HALF[b + 1, a + 1] * p) * q


def line(row, x):  # height of the row, a line through what stands in the plan
    P = sorted({p['x']: p['z'] for p in F['ports'] if p['d'] == row and p['kind'] == 'round' and not (row == 'D' and 113 < p['x'] < 163 and p['z'] < 18.4)}.items()); return np.interp(x, *zip(*P))


class Set:
    def __init__(s, name):
        s.name = name; j = json.load(open(os.path.join(PH, name + '.json'), encoding='utf8')); c = s.c = j['camera']; s.im = np.asarray(ImageOps.exif_transpose(Image.open(j['file'])).convert('L'), float); s.k = s.im.shape[1] / j['dots'][0]
        s.e = np.array(c['eye'], float); f = np.array(c['forward'], float); f /= np.linalg.norm(f); r = np.cross(f, c['up']); r /= np.linalg.norm(r); s.f, s.r, s.u = f, r, np.cross(r, f)
        s.side = 1 if s.e[1] > 0 else -1

    def put(s, x, y, z):
        d = np.stack([x, y, z], -1) - s.e; t = d @ s.f; return s.c['size'][0] / 2 + s.c['focal'] * (d @ s.r) / t, s.c['size'][1] / 2 - s.c['focal'] * (d @ s.u) / t

    def flat(s, row, x0, x1, px, high, up=0, slow=None):
        X = x0 + (np.arange(round((x1 - x0) * px)) + .5) / px; dz = high / 2 - (np.arange(round(high * px)) + .5) / px
        if slow: X = X + slow(X) # so that a light falls on its own place
        A, B = np.meshgrid(X, dz); Z = line(row, A) + up + B
        u, v = s.put(A, s.side * half(A, Z), Z); u, v = u * s.k - .5, v * s.k - .5; H, W = s.im.shape; ok = (u >= 0) & (v >= 0) & (u < W - 1) & (v < H - 1); i, j = np.clip(u.astype(int), 0, W - 2), np.clip(v.astype(int), 0, H - 2); a, b = u - i, v - j
        o = (s.im[j, i] * (1 - a) + s.im[j, i + 1] * a) * (1 - b) + (s.im[j + 1, i] * (1 - a) + s.im[j + 1, i + 1] * a) * b
        # even light along the row: each column against the middle of its neighbourhood
        m = np.nanmedian(np.where(ok, o, np.nan), 0) if ok.any() else np.zeros(len(X)); n = np.nan_to_num(m, nan=128.); w = max(3, int(px * 4)); n = np.convolve(np.pad(n, w, mode='edge'), np.ones(2 * w + 1) / (2 * w + 1), 'valid'); d = o - n; sd = np.convolve(np.pad(np.nan_to_num(np.nanstd(np.where(ok, d, np.nan), 0)), w, mode='edge'), np.ones(2 * w + 1) / (2 * w + 1), 'valid')
        return np.where(ok, np.clip(140 + d / np.maximum(sd, 2) * 45, 0, 255), 60).astype('uint8')


# Where a row really falls in a picture: all lights of the row that stand within `reach` of a
# place, laid over one another, show one dark spot; how far it lies from the middle is what
# camera and form have wrong there, along the ship and in height.
def patches(S, lights, wide=1.2, high=.6, px=40):
    A, B = np.meshgrid(np.arange(-wide, wide + .001, 1 / px), np.arange(-high, high + .001, 1 / px)); out = []
    for x, z in lights:
        u, v = S.put(x + A, S.side * half(x + A, z + B), z + B); u, v = u * S.k - .5, v * S.k - .5; H, W = S.im.shape
        if u.min() < 1 or v.min() < 1 or u.max() > W - 3 or v.max() > H - 3: continue
        dots = abs(u[0, -1] - u[0, 0]) / (2 * wide) # to the metre along the ship
        i, j = u.astype(int), v.astype(int); a, b = u - i, v - j; o = (S.im[j, i] * (1 - a) + S.im[j, i + 1] * a) * (1 - b) + (S.im[j + 1, i] * (1 - a) + S.im[j + 1, i + 1] * a) * b
        o = o - np.median(o); out.append((x, z, np.clip(o / max(4., o.std()), -2.5, 2.5), dots))
    return A[0], B[:, 0], out


def error(S, lights, reach=7., least=3):
    from scipy.ndimage import gaussian_filter
    X, Z, P = patches(S, lights); R = []
    if not P: return R
    for x0 in np.arange(np.floor(min(p[0] for p in P) / 5) * 5, max(p[0] for p in P) + 5, 5.):
        L = [(p, np.exp(-((p[0] - x0) / reach) ** 2)) for p in P if abs(p[0] - x0) < 2 * reach]
        if len(L) < least: continue
        M = gaussian_filter(sum(p[2] * w for p, w in L) / sum(w for _, w in L), 40 * .10); j, i = np.unravel_index(np.argmin(M), M.shape); R.append((float(x0), float(X[i]), float(Z[j]), float((np.median(M) - M[j, i]) / (M.std() + 1e-9)), float(np.mean([p[3] for p, _ in L]))))
    return R


# The error along the ship as the lights of D show it, whose places are known; only within
# `reach`, where they can be read in that picture.
def slowly(S, reach):
    if isinstance(reach[0], list): X, D = zip(*reach); return lambda x: np.interp(x, X, D) # learnt by eye, where the lights of D are too faint for the sum
    R = np.array([(x, dx) for x, dx, dz, q, _ in error(S, known('D', 'port' if S.side > 0 else 'starboard')) if reach[0] <= x <= reach[1] and abs(dx) < 1.1]); return lambda x: np.interp(x, R[:, 0], R[:, 1])


def known(row, side):
    if row in 'EFG' and os.path.exists(RUN): return [(q['x'], float(line(row, q['x']))) for q in json.load(open(RUN))['rows'][side].get(row, [])]
    return sorted((p['x'], p['z']) for p in F['ports'] if p['d'] == row and p['side'] == (1 if side == 'port' else -1) and p['kind'] != 'box')


def strips(argv):
    row, side, x0, x1, out, *rest = argv; x0, x1 = float(x0), float(x1); opt = {'--px': 60., '--high': 1.1, '--z': 0.}
    for k in opt:
        if k in rest: i = rest.index(k); opt[k] = float(rest[i + 1]); del rest[i:i + 2]
    px, high, up = opt.values(); s1 = 1 if side == 'port' else -1; W = round((x1 - x0) * px); font = ImageFont.load_default(); hs = round(high * px); im = Image.new('RGB', (W, 26 + len(rest) * (hs + 14)), 'white'); d = ImageDraw.Draw(im)
    for m in MID:
        if x0 < m < x1: t = (m - x0) * px; d.line([(t, 14), (t, 26)], fill=(120, 120, 120)); d.text((t - 14, 0), f'{m:.1f}', fill=(60, 60, 60), font=font)
    new = json.load(open(RUN))['rows'][side].get(row, []) if os.path.exists(RUN) and row in 'EFG' else []
    for n, name in enumerate(rest):
        S = Set(name); y = 26 + n * (hs + 14); reach = BY.get(name); im.paste(Image.fromarray(S.flat(row, x0, x1, px, high, up, slowly(S, reach) if reach else None)), (0, y)); d.text((3, y + 2), name + (' OTHER SIDE' if S.side != s1 else ''), fill=(255, 220, 0), font=font)
        for p in F['ports']:
            if p['d'] == row and p['side'] == s1 and x0 < p['x'] < x1: t = (p['x'] - x0) * px; d.line([(t, y + hs), (t, y + hs + 5)], fill=(220, 0, 0), width=2)
        for q in new:
            if x0 < q['x'] < x1: t = (q['x'] - x0) * px; d.line([(t, y + hs + 6), (t, y + hs + 13)], fill=(0, 150, 0), width=3 if len(q['sets']) > 1 else 1)
    im.save(out)


# The readings of one set, each put on a frame space. What the camera has wrong along the ship
# is slow, so it is learnt from the row itself: the readings of a set keep their order, no two
# take one space, and the sum of squared distances from the slow error is least.
def place(R, reach=16., most=.3, start=None):
    R = np.array(sorted(R)); first = start(R) if start else np.zeros(len(R)); most = most if start else .75; err = first.copy()
    for turn in range(8):
        X = R - err; states = {-1: (0., [])}
        for x in X:
            near = np.argsort(np.abs(MID - x))[:5]; nxt = {}
            for i in near:
                sp = FR[i + 1] - FR[i]; c = ((MID[i] - x) / sp) ** 2
                for last, (cost, way) in states.items():
                    if i > last and (i not in nxt or cost + c < nxt[i][0]): nxt[i] = (cost + c, way + [i])
            states = nxt
        way = min(states.values(), key=lambda s: s[0])[1]; off = R - MID[way]; new = np.array([np.average(off - first, weights=np.exp(-((R - x) / reach) ** 2)) for x in R]); new = first + np.clip(new, -most, most)
        if np.allclose(new, err, atol=1e-3): break
        err = new
    return way, off, err


if __name__ == '__main__':
    if sys.argv[2] == 'settle':
        J = json.load(open(os.path.join(HERE, '../runs/shell-ports-read.json'), encoding='utf8'))
        slow = {name: slowly(Set(name), J['by_D'][name]) for name in J['by_D']}
        for side in ('port', 'starboard'):
            for row, sets in J['read'][side].items():
                at = {}; print(f'\n=== {row} {side}')
                for name, r in sets.items():
                    way, off, err = place(r['x'], start=slow.get(name)); print(f'  {name}: {len(way)} read, off the spaces rms {np.sqrt(np.mean((off - err) ** 2)):.2f}, slow error {err.min():+.2f} to {err.max():+.2f}')
                    for i, o, e in zip(way, off, err): at.setdefault(i, []).append((name, round(float(o - e), 2)))
                for i in sorted(at): print(f'  {MID[i]:7.2f} {len(at[i])}  ' + ' '.join(f'{n}{o:+.2f}' for n, o in at[i]))
    elif sys.argv[2] == 'error':
        for name in sys.argv[4:]:
            S = Set(name)
            for row in sys.argv[3]: print(name, row, ' '.join(f'{x:.0f}:{dx:+.2f},{dz:+.2f}({q:.0f})' for x, dx, dz, q, _ in error(S, known(row, 'port' if S.side > 0 else 'starboard'))))
    else: strips(sys.argv[2:])
