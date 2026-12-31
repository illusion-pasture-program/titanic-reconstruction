"""Pictures and cameras for photos.mjs.

    sizes <file> ...        dots of each picture, as JSON
    fit   <set.json>        camera from marks [{what, uv: [u, v], xyz: [x, y, z], held?: true}]
    tiles <set.json> <dir>  the pair whole and in nine tiles, photograph left, ours right
    boxes <set.json> <dir>  the findings, numbered, on both
Nothing is ever bent to fit: the photograph is only scaled.
"""
import json
import os
import re
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps

Image.MAX_IMAGE_PIXELS = None
sys.stdout.reconfigure(encoding='utf-8')


NAME = re.compile(r'^([A-Za-z]\w*)\s*([+-]\s*[\d.]+)?$')
AXES = {'x': [1, 0, 0], 'y': [0, 1, 0], 'z': [0, 0, 1]}


def load(file):
    i = Image.open(file)
    if i.mode.startswith('I;16') or i.mode == 'I':
        i = i.point(lambda v: v / 256).convert('L')
    return i.convert('RGB')


def rot(q):
    a, b, r = q
    f = np.array([np.cos(b) * np.cos(a), np.cos(b) * np.sin(a), np.sin(b)])
    x = np.cross(f, [0, 0, 1])
    x /= np.linalg.norm(x)
    y = np.cross(x, f)
    return f, x * np.cos(r) + y * np.sin(r), y * np.cos(r) - x * np.sin(r)


def fit(path):
    from scipy.optimize import least_squares
    p = json.load(open(path, encoding='utf8'))
    W, H = p['dots']
    edges = [k for k in p['marks'] if k.get('line')]
    m = [k for k in p['marks'] if not k.get('held') and not k.get('line')]
    held = [k for k in p['marks'] if k.get('held')]
    e = [k for k in edges if not k.get('held')]
    # A mark may give one coordinate only ("uv": [812, null] for a post), and an
    # edge is a line of ours between two points with dots read anywhere on hers.
    # An edge known by its direction only ("along": "z" for plumb, "x", "y" or a
    # vector) says nothing of its place. A place in doubt gets a name instead of
    # a number ("xyz": ["post", 3.1, 28.0], or "post+0.45"), with a first guess
    # in "unknown": {"post": 159}; the same name is the same number everywhere.
    reads = sum(v is not None for k in m for v in k['uv']) + sum(len(k['line']) - bool(k.get('along')) for k in e)
    names = sorted({NAME.match(v)[1] for k in p['marks'] for v in np.array(k.get('xyz', []), object).ravel() if isinstance(v, str)})
    guess = p.get('unknown', {})
    if lost := [k for k in names if k not in guess]:
        sys.exit(f'"unknown" has no first guess for {", ".join(lost)}')
    middle = [None, None] if p.get('middle') == 'free' else p.get('middle') or [W / 2, H / 2]
    fixed = np.array([half if v is None else v for v, half in zip(middle, (W / 2, H / 2))], float)
    swim = [i for i in (0, 1) if middle[i] is None]
    loose = [*range(7), *[7 + i for i in swim], *range(9, 9 + len(names))]
    if reads < len(loose) + 4:
        sys.exit(f'{reads} readings are too few for {len(loose)} things sought: a point gives two, a post or level one, an edge one for each dot read on it, an edge known by direction one less')
    U = np.array([[np.nan if v is None else v for v in k['uv']] for k in m], float).reshape(-1, 2)

    def placed(q, a):
        """Our places in metres, with the names filled in."""
        def one(v):
            if not isinstance(v, str):
                return v
            n = NAME.match(v)
            return q[9 + names.index(n[1])] + float(n[2] or 0)
        return np.array([[one(v) for v in x] for x in a], float).reshape(-1, 3)

    def put(q, a):
        f, r, u = rot(q[3:6])
        d = placed(q, a) - q[:3]
        t = d @ f
        t = np.where(np.abs(t) < 1e-3, 1e-3, t)
        return np.stack([q[7] + q[6] * (d @ r) / t, q[8] - q[6] * (d @ u) / t], 1), t

    X = [k['xyz'] for k in m]

    def across(q, k):
        """How far each dot read lies from our edge, in dots."""
        L = np.array(k['line'], float)
        if k.get('along'):
            f, r, u = rot(q[3:6])
            d, c = np.array(AXES.get(k['along']) if isinstance(k['along'], str) else k['along'], float), L.mean(0)
            g = np.array([q[6] * (d @ r) - (c[0] - q[7]) * (d @ f), -q[6] * (d @ u) - (c[1] - q[8]) * (d @ f)])
            return (L - c) @ np.array([-g[1], g[0]]) / max(np.hypot(*g), 1e-6), np.ones(1)
        v, t = put(q, k['xyz'])
        n = np.array([v[0, 1] - v[1, 1], v[1, 0] - v[0, 0]])
        return (L - v[0]) @ n / max(np.hypot(*n), 1e-6), t

    base = np.array([0] * 7 + [*fixed] + [guess[k] for k in names], float)

    def whole(z):
        q = base.copy()
        q[loose] = z
        return q

    def off(z):
        q = whole(z)
        v, t = put(q, X)
        a = [across(q, k) for k in e]
        depth = np.concatenate([t, *[b for _, b in a]])
        # behind the camera is far worse than any miss before it; the middle of a plate seldom lies far out
        more = [(q[[7 + i for i in swim]] - fixed[swim]) / (.12 * W) * max(2, W / 600)] if swim else []
        return np.concatenate([np.clip(np.nan_to_num((v - U).ravel()), -4 * W, 4 * W), *[np.clip(b, -4 * W, 4 * W) for b, _ in a], np.minimum(depth, .1) * 1e3 - 100, *more])

    st = p.get('start') or {}
    c = p.get('camera')
    first = []
    if c:
        f = c['forward']
        first.append([*c['eye'], np.arctan2(f[1], f[0]), np.arcsin(f[2] / np.linalg.norm(f)), 0, c['focal']])
    if st.get('eye'):
        f = np.array(st['target'], float) - st['eye']
        g = [*st['eye'], np.arctan2(f[1], f[0]), np.arcsin(f[2] / np.linalg.norm(f)), 0, H / 2 / np.tan(np.radians(st.get('fov', 60)) / 2)]
        first += [g, [*g[:6], g[6] * 1.6], [*g[:6], g[6] / 1.5]]
    if not first:
        sys.exit('no start: take a look from a guessed place first')
    scale = np.array([1, 1, 1, .05, .05, .05, W / 10, W / 20, W / 20] + [1] * len(names))[loose]
    first = [np.array([*g, *base[7:]])[loose] for g in first]
    best = None
    for g in first:
        s = least_squares(off, g, x_scale=scale, loss='soft_l1', f_scale=max(3, W / 400), max_nfev=600)
        if best is None or s.cost < best.cost:
            best = s
    q = whole(best.x)
    v, t = put(q, X)
    miss = np.hypot(*np.nan_to_num(v - U).T)
    lines = [across(q, k) for k in e]
    f, r, u = rot(q[3:6])
    n = 2 * len(X) + sum(len(k['line']) for k in e)
    J = best.jac[:n]
    square = (miss ** 2).sum() + sum((b ** 2).sum() for b, _ in lines)
    sd = np.zeros(len(q))
    sd[loose] = np.sqrt(np.diag(np.linalg.pinv(J.T @ J) * max(square / max(1, reads - len(loose)), .25)))
    mid = q[7:9]
    p['camera'] = {'eye': [round(float(k), 4) for k in q[:3]], 'forward': [round(float(k), 7) for k in f], 'up': [round(float(k), 7) for k in u], 'focal': round(float(q[6]), 2),
                   'size': [float(mid[0] * 2), float(mid[1] * 2)], 'crop': [0, 0, W, H], 'rms': round(float(np.sqrt(square / reads)), 2), 'reads': reads, 'eyeSure': [round(float(k), 3) for k in sd[:3]]}
    if swim:
        p['camera']['middleSure'] = [round(float(k)) for k in sd[7:9]]
        print(f'middle of the plate {mid[0]:.0f}, {mid[1]:.0f} +- {sd[7]:.0f}, {sd[8]:.0f}')
    p['camera'].pop('found', None)
    if names:
        p['camera']['found'] = {k: [round(float(a), 3), round(float(b), 3)] for k, a, b in zip(names, q[9:], sd[9:])}
        print('found ' + ', '.join(f'{k} {a:.3f} +- {b:.3f}' for k, a, b in zip(names, q[9:], sd[9:])))
    # A small miss does not make a right camera: these are the ways it was wrong with a good fit.
    if max(sd[7:9]) > .03 * W or np.hypot(*((mid - [W / 2, H / 2]) / W)) > .25:
        print(f'  DOUBT: the middle of the plate is not held (+- {max(sd[7:9]):.0f} dots) or lies far out. Heights will be wrong though the marks fit. Add plumb and level edges ("along") and marks off the one wall, or fix it.')
    if max(sd[:3]) > .3:
        print(f'  DOUBT: the eye is not held (+- {max(sd[:3]):.2f} m). Marks nearer the eye and off the far wall are needed.')
    json.dump(p, open(path, 'w', encoding='utf8', newline='\n'), indent=1, ensure_ascii=False)
    print(f"eye {p['camera']['eye']} +- {p['camera']['eyeSure']} m, focal {q[6]:.0f}, rms {p['camera']['rms']} dots of {W}")
    for k, w, a, b in zip(m, miss, v, t):
        print(f"  {k['what']}: off {w:.1f} dots = {w * b / q[6]:.3f} m at {b:.0f} m; ours falls at {a[0]:.0f},{a[1]:.0f}")
    for k, (a, b) in zip(e, lines):
        print(f"  edge, {k['what']}: off {', '.join(f'{x:.1f}' for x in a)} dots" + ('' if k.get('along') else f'; one dot is {b.mean() / q[6]:.3f} m there'))
    if held:
        for k in held:
            if k.get('line'):
                a, b = across(q, k)
                a, b = np.abs(a).max(), b.mean()
            else:
                v, b = put(q, [k['xyz']])
                a, b = np.hypot(*[0 if y is None else x - y for x, y in zip(v[0], k['uv'])]), b[0]
            print(f"  held out, {k['what']}: off {a:.1f} dots = {a * b / q[6]:.3f} m")
    else:
        print('  no mark was held out: hold two back ("held": true) to test the camera')


FONT = ImageFont.truetype('arialbd.ttf', 20)


def pair(p, d):
    o = Image.open(os.path.join(d, 'ours.png')).convert('RGB')
    return load(p['file']), o


def tiles(path, d):
    p = json.load(open(path, encoding='utf8'))
    a, o = pair(p, d)
    W, H = a.size
    kx, ky = o.width / W, o.height / H
    s = min(1, 1200 / max(W, H))
    w, h = round(W * s), round(H * s)
    A, O = a.resize((w, h), Image.LANCZOS), o.resize((w, h), Image.LANCZOS)
    g, q = ImageOps.autocontrast(A.convert('L'), 1), ImageOps.autocontrast(O.convert('L'), 1)
    whole = Image.new('RGB', (w * 2 + 6, h * 2 + 6))
    for i, m in enumerate((A, O, Image.merge('RGB', (g, q, q)), Image.fromarray(np.abs(np.asarray(g, int) - np.asarray(q, int)).astype('uint8')))):
        whole.paste(m, (i % 2 * (w + 6), i // 2 * (h + 6)))
    whole.save(os.path.join(d, 'whole.jpg'), quality=88)
    print(os.path.join(d, 'whole.jpg'), ': photograph, ours, laid over each other (red: light only in hers, green-blue: light only in ours), difference')
    # A tile overlaps its neighbours by a tenth, so nothing falls between two.
    tw, th = W / 3, H / 3
    for n in range(9):
        x, y = n % 3 * tw, n // 3 * th
        b = [max(0, x - tw * .05), max(0, y - th * .05), min(W, x + tw * 1.05), min(H, y + th * 1.05)]
        z = min(1000 / (b[2] - b[0]), 1100 / (b[3] - b[1]), 3)
        size = (round((b[2] - b[0]) * z), round((b[3] - b[1]) * z))
        l = a.resize(size, Image.LANCZOS, box=b)
        r = o.resize(size, Image.LANCZOS, box=(b[0] * kx, b[1] * ky, b[2] * kx, b[3] * ky))
        t = Image.new('RGB', (size[0] * 2 + 6, size[1] + 24), 'white')
        t.paste(l, (0, 24))
        t.paste(r, (size[0] + 6, 24))
        e = ImageDraw.Draw(t)
        e.text((4, 1), f'{p["set"]} tile {n + 1}   photograph   upper left {b[0]:.0f},{b[1]:.0f}   one dot of the photograph = {z:.2f} here', fill='black', font=FONT)
        for j in range(1, 10):  # a scale of the photograph's own dots along the top and side
            u, v = b[0] + (b[2] - b[0]) * j / 10, b[1] + (b[3] - b[1]) * j / 10
            for ox in (0, size[0] + 6):
                e.line((ox + size[0] * j / 10, 24, ox + size[0] * j / 10, 30), fill='yellow')
                e.line((ox, 24 + size[1] * j / 10, ox + 6, 24 + size[1] * j / 10), fill='yellow')
            if j % 3 == 0:
                e.text((size[0] * j / 10 - 18, 31), f'{u:.0f}', fill='yellow', font=FONT)
                e.text((8, 14 + size[1] * j / 10), f'{v:.0f}', fill='yellow', font=FONT)
        t.save(os.path.join(d, f'tile-{n + 1}.jpg'), quality=90)
    print(os.path.join(d, 'tile-1.jpg'), '... tile-9.jpg')


def boxes(path, d):
    p = json.load(open(path, encoding='utf8'))
    if not os.path.exists(os.path.join(d, 'ours.png')):
        print('ours was not drawn: no picture of the boxes')
        return
    a, o = pair(p, d)
    W, H = a.size
    s = min(1.5, 1600 / max(W, H))
    w, h = round(W * s), round(H * s)
    t = Image.new('RGB', (w * 2 + 8, h))
    t.paste(a.resize((w, h), Image.LANCZOS), (0, 0))
    t.paste(o.resize((w, h), Image.LANCZOS), (w + 8, 0))
    e = ImageDraw.Draw(t)
    for f in p['findings']:
        if len(f.get('box') or []) != 4:
            continue
        c = {'fixed': '#30d060', 'refused': '#a0a0a0'}.get(f.get('state'), '#ffd000')
        x, y, bw, bh = [v * s for v in f['box']]
        for ox in (0, w + 8):
            e.rectangle((ox + x, y, ox + x + bw, y + bh), outline=c, width=2)
            n = str(f['n'])
            tx, ty = ox + x, max(0, y - 22)
            e.rectangle((tx, ty, tx + 11 * len(n) + 8, ty + 22), fill=c)
            e.text((tx + 4, ty), n, fill='black', font=FONT)
    t.save(os.path.join(d, 'found.jpg'), quality=90)
    print(os.path.join(d, 'found.jpg'))


if __name__ == '__main__':
    k = sys.argv[1]
    if k == 'sizes':
        print(json.dumps([list(Image.open(f).size) for f in sys.argv[2:]]))
    elif k == 'fit':
        fit(sys.argv[2])
    elif k == 'tiles':
        tiles(*sys.argv[2:4])
    elif k == 'boxes':
        boxes(*sys.argv[2:4])
