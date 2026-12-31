"""Pictures of the bedclothes of covers.py over those who lie under them, drawn here without the card: patches as in people.wgsl, a lamp with its shadow.

From ../PromenadeLab:
../LikenessLab/.venv/Scripts/python.exe -B fresh/folk/covers_look.py [name of a picture ...]   -> fresh/out/folk/covers/NAME.png
"""
import json
import sys

import numpy as np

import covers as C
from covers import FOLK, ROOT, body_of, unit

TO = ROOT / 'fresh' / 'out' / 'folk' / 'covers'
# picture: body, pose, class, level of the cover, eye, looked at, focal length in picture heights, whether the cover is left away
SHOTS = {
    'man-lie-third': ('night1', 'lie', 'third', 0, (1.25, 1.25, 1.35), (.02, .10, .08), 1.35),
    'woman-lie-first': ('robe1', 'lie', 'first', 0, (-1.25, 1.20, 1.15), (.05, .10, .05), 1.35),
    'man-side-crew': ('night1', 'lie-side', 'crew', 0, (-1.55, 1.10, .85), (-.15, .10, .02), 1.35),
    'child-lie-second': ('girl1', 'lie', 'second', 0, (1.2, 1.15, 1.15), (.05, .10, .05), 1.35),
    'stout-man-lie-second': ('night2', 'lie', 'second', 0, (1.45, .75, .95), (.02, .12, .02), 1.35),
    'woman-side-third': ('robe2', 'lie-side', 'third', 0, (-1.35, 1.25, 1.05), (-.15, .10, .02), 1.35),
    'edge-near': ('night1', 'lie', 'third', 0, (.52, .62, .10), (.03, .22, -.40), 1.15),
    'far-level-3': ('night1', 'lie', 'third', 3, (3.6, 3.4, 3.6), (.02, .10, .08), 3.6),
}
LAMP = np.array([.9, 2.1, -.9])
H, W = 900, 1200


def split(d):
    """Rows of eight numbers -> places, ways, radii, colours (linear), layers, garments."""
    p = d[:, :3].copy().view('f4').astype(float)
    n = np.column_stack([d[:, 4:5].copy().view('f2').reshape(-1, 2), d[:, 5:6].copy().view('f2').reshape(-1, 2)[:, :1]]).astype(float)
    r = d[:, 6:7].copy().view('f2').reshape(-1, 2)[:, 0].astype(float)
    return p, n, r, (d[:, 3:4].copy().view('u1').reshape(-1, 4)[:, :3] / 255.) ** 2.2, (d[:, 3] >> 24) & 31, d[:, 6] >> 16


def dyed(c, kind, made, dyes):
    """`dyedAs` of folk.wgsl."""
    out = c.copy()
    for k, to in dyes.items():
        on = kind == int(k)
        if on.any():
            r = c[on] / np.maximum(np.array(made[k]), .003)
            q = (np.array([int(to[i:i + 2], 16) for i in (0, 2, 4)]) / 255.) ** 2.2
            out[on] = np.clip(q * (r.mean(1, keepdims=True) * .45 + r * .55), 0, .93)
    return out


def person(name, pose, dyes):
    b, clips = body_of(name, 1)
    M = clips[pose][0]
    import refit
    p, n = b.points(M)
    with np.load(refit.where() / (name + '.npz')) as z:
        d = z['1'].copy()
    _, _, r, c, layer, _ = split(d)
    parts = [(p, n, r, c, layer)]
    meta = json.loads((FOLK / 'folk.json').read_text(encoding='utf-8'))
    i = [q['name'] for q in meta['bodies']].index(name)
    who = next((q for q in meta['people'] if not q.get('carried') and q['wear'].get('bed', [0, -1])[1] == i), None)
    if who:
        h = meta['heads']
        at = h['first'] + who['head'] * h['stride']
        d = np.fromfile(FOLK / 'patches.bin', 'u4', count=h['counts'][0] * 8, offset=at * 32).reshape(-1, 8)
        p, n, r, c, layer, _ = split(d)
        with np.load(FOLK / 'made.npz') as z:
            p[:, 1] += z['made'][32 * i, 3]
        b.p, b.n, b.info = p, n, d[:, 7].copy()
        p, n = b.points(M, laid={})
        parts.append((p, n, r, c, layer))
    return parts


def bed(cls, left, right, foot):
    """A mattress with its pillow in a berth with a board, as patches."""
    rng = np.random.default_rng(3)
    out = []

    def sheet(f, u, v, c, r=.011, step=.009):
        a, b = np.meshgrid(np.arange(u[0], u[1], step), np.arange(v[0], v[1], step))
        a, b = a.ravel(), b.ravel()
        p, q, s = f(a, b), f(a + 1e-3, b), f(a, b + 1e-3)
        n = unit(np.cross(s - p, q - p))
        out.append((p, n, np.full(len(p), r), np.tile(c, (len(p), 1)) * (1 + .02 * rng.normal(size=(len(p), 1))), np.zeros(len(p), int)))
    white, wood = np.array([.70, .68, .62]), np.array([.10, .040, .022])
    l, r, z0, z1 = left - .012, right + .012, -.92, max(foot + .03, .96)
    sheet(lambda a, b: np.stack([a, 0 * a - .004, b], -1), (l, r), (z0, z1), white * .8)

    def pillow(a, b):
        u, v = (a - (l + r) / 2) / ((r - l) / 2 - .03), (b + .72) / .185
        return np.stack([a, .165 * np.clip((1 - abs(u) ** 3.4) * (1 - abs(v) ** 3), 0, 1) ** .5 - .07 * np.exp(-(a / .13) ** 2 - ((b + .70) / .14) ** 2), b], -1)
    sheet(pillow, (l + .03, r - .03), (-.905, -.535), white)
    for x, k in ((l, 1), (r, 1)):
        for o in (0, .02):
            sheet(lambda a, b, x=x, o=o: np.stack([0 * a + x + (o if x > 0 else -o), a, b], -1), (-.25, .055), (z0, z1), wood)
        sheet(lambda a, b, x=x: np.stack([x + np.sign(x) * a, 0 * a + .055, b], -1), (0, .021), (z0, z1), wood)
    for z in (z0, z1):
        sheet(lambda a, b, z=z: np.stack([a, b, 0 * a + z], -1), (l, r), (-.25, .16), wood)
    return out


def splat(p, axes, focal, w, h, r, want=False):
    """Places in a view: x, y in points, depth; and which patches fall on which points."""
    v = p @ axes.T
    z = v[:, 2]
    return v[:, 0] * focal / z + w / 2, h / 2 - v[:, 1] * focal / z, z


def looking(eye, to):
    f = unit(np.array(to, float) - eye)
    s = unit(np.cross(f, [0, 1., 0]))
    return np.stack([s, np.cross(s, f), f])


def draw(parts, eye, to, focal, w=W, h=H):
    p, n, r, c, layer = (np.concatenate([q[i] for q in parts]) for i in range(5))
    eye = np.array(eye, float)
    # Light: a map of what the lamp sees first.
    L = looking(LAMP, (0, 0, 0))
    S = 900
    lx, ly, lz = splat(p - LAMP, L, S * 1.1, S, S, r)
    near = np.full((S, S), 9.)
    R = 2
    for i in range(-R, R + 1):
        for j in range(-R, R + 1):
            a, b = np.rint(lx).astype(int) + i, np.rint(ly).astype(int) + j
            on = (a >= 0) & (a < S) & (b >= 0) & (b < S)
            np.minimum.at(near, (b[on], a[on]), lz[on])
    A = looking(eye, to)
    F = focal * h
    x, y, z = splat(p - eye, A, F, w, h, r)
    facing = (n * (eye - p)).sum(1)
    n = np.where(facing[:, None] < 0, -n, n)
    m = n @ A.T
    ok = (z > .05) & (x > -20) & (x < w + 20) & (y > -20) & (y < h + 20)
    x, y, z, p, n, m, r, c, layer = (q[ok] for q in (x, y, z, p, n, m, r, c, layer))
    z = z - layer * .001
    R = r * F / z
    # Depth across a patch, by the way it faces.
    ray = np.stack([(x - w / 2) / F, (h / 2 - y) / F, np.ones_like(x)], -1)
    dn = (m * ray).sum(1)
    dn = np.minimum(dn, -.12)
    front, summed = np.full(w * h, 1e6), [np.zeros((w * h, 7)), np.zeros(w * h)]
    reach = int(np.ceil(min(14, np.percentile(R, 99.5))))
    x0, y0 = np.rint(x).astype(int), np.rint(y).astype(int)
    for turn in (0, 1):
        for i in range(-reach, reach + 1):
            for j in range(-reach, reach + 1):
                a, b = x0 + i, y0 + j
                on = np.flatnonzero((a >= 0) & (a < w) & (b >= 0) & (b < h) & (R > np.hypot(i, j) - 1))
                if not len(on):
                    continue
                dx, dy = (a[on] - x[on]) / F * z[on], (y[on] - b[on]) / F * z[on]
                # Onto the plane of the patch.
                dz = np.clip(-(m[on, 0] * dx + m[on, 1] * dy) / dn[on], -4 * r[on], 4 * r[on])
                q = (dx ** 2 + dy ** 2 + dz ** 2) / (r[on] + .6 / F * z[on]) ** 2
                k = q < 1
                on, q, d = on[k], q[k], (z[on] + dz)[k]
                at = b[on] * w + a[on]
                if turn == 0:
                    np.minimum.at(front, at, d)
                else:
                    t = (d - front[at]) / np.clip(r[on] * 1.25, .002, .012)
                    k = t < 1.5
                    on, at = on[k], at[k]
                    g = np.exp(-4.25 * q[k] - 2.4 * t[k] ** 2) + 5e-4
                    summed[1] += np.bincount(at, g, w * h)
                    for e, V in enumerate((c[:, 0], c[:, 1], c[:, 2], n[:, 0], n[:, 1], n[:, 2])):
                        summed[0][:, e] += np.bincount(at, g * V[on], w * h)
    T = summed[1]
    seen = T > 0
    G = summed[0] / np.maximum(T, 1e-9)[:, None]
    col, nor = G[:, :3], unit(G[:, 3:6])
    px, py = np.meshgrid(np.arange(w), np.arange(h))
    dir_ = np.stack([(px.ravel() - w / 2) / F, (h / 2 - py.ravel()) / F, np.ones(w * h)], -1)
    P = eye + (dir_ * front[:, None]) @ A
    to_lamp = LAMP - P
    dist = np.linalg.norm(to_lamp, axis=1)
    lam = np.clip((nor * to_lamp).sum(1) / dist, 0, 1)
    sx, sy, sz = splat(P - LAMP, L, S * 1.1, S, S, None)
    lit = np.zeros(w * h)
    for i in range(-3, 4):
        for j in range(-3, 4):
            a, b = np.clip(np.rint(sx + i * 1.3), 0, S - 1).astype(int), np.clip(np.rint(sy + j * 1.3), 0, S - 1).astype(int)
            lit += near[b, a] > sz - .022
    lit /= 49
    warm = np.array([1., .86, .68])
    out = col * (warm * (2.6 * lam * lit / np.maximum(dist, .5) ** 2 * 2.2)[:, None] + warm * (.20 + .10 * nor[:, 1:2]))
    out = np.where(seen[:, None], out, np.array([.030, .027, .024]))
    out = 1 - np.exp(-1.25 * out)
    return (np.clip(out, 0, 1) ** (1 / 2.2) * 255).reshape(h, w, 3)


def one(key):
    from PIL import Image
    name, pose, cls, level, eye, to, focal = SHOTS[key]
    meta = json.loads((C.OUT / 'covers.json').read_text(encoding='utf-8'))
    dyes = meta['third'] if cls == 'third' else meta['bedding']['dyes'][cls]
    k = meta['covers'][meta['of'][name]][pose]
    first, n = k['levels'][level]
    p, m, r, c, layer, kind = split(np.fromfile(C.OUT / 'covers.bin', 'u4', count=n * 8, offset=first * 32).reshape(-1, 8))
    parts = [tuple(v[q[0][:, 2] < k['edge'] + .05] for v in q) for q in person(name, pose, dyes)] + bed(cls, k['left'], k['right'], k['foot']) + [(p, m, r, dyed(c, kind, meta['made'], dyes), layer)]
    Image.fromarray(draw(parts, eye, to, focal).astype('u1')).save(TO / (key + '.png'))
    return key


if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(6) as pool:
        for k in pool.map(one, sys.argv[1:] or SHOTS):
            print(k, flush=True)
