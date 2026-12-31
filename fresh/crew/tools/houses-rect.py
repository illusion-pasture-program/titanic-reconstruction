"""Reads a photograph on a plane of the ship, to measure on it. Never a picture for a review.

    python fresh/crew/tools/houses-rect.py <list.json>

The list: [{as, rows: [{pair, or file and camera; plane: 'y'|'x'|'z', at, a: [from, to], b: [from, to]}], scale}]
`plane` names the axis that is constant and `at` its value (a number, or [[x, y], ...] for a side that
bends). a is the way across (x for 'y' and 'z', y for 'x'), b the way up (z, or y for 'z'). `flip` turns
a round. One sheet for each entry, its rows above one another, with a ruler in metres."""
import json
import os
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageOps

Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__))
PAIRS = {p['id']: p for p in json.load(open(os.path.join(HERE, '../compare.json'), encoding='utf8'))['pairs']}
OUT = os.path.join(HERE, '../../out/notes/rect')
os.makedirs(OUT, exist_ok=True)
KEPT = {}


def photo(f):
    if f not in KEPT:
        i = Image.open(f)
        if i.mode.startswith('I;16') or i.mode == 'I':
            i = i.point(lambda v: v / 256)
        KEPT[f] = np.asarray(i.convert('L'), dtype=np.float32)
    return KEPT[f]


def project(c, p):
    e, f, u = (np.array(c[k], dtype=float) for k in ('eye', 'forward', 'up'))
    r = np.cross(f, u)
    d = p - e
    w = d @ f
    return c['size'][0] / 2 + c['focal'] * (d @ r) / w, c['size'][1] / 2 - c['focal'] * (d @ u) / w


def sample(img, x, y):
    h, w = img.shape
    ok = (x >= 0) & (x < w - 1) & (y >= 0) & (y < h - 1)
    x, y = np.clip(x, 0, w - 1.001), np.clip(y, 0, h - 1.001)
    i, j = x.astype(int), y.astype(int)
    s, t = x - i, y - j
    v = img[j, i] * (1 - s) * (1 - t) + img[j, i + 1] * s * (1 - t) + img[j + 1, i] * (1 - s) * t + img[j + 1, i + 1] * s * t
    return np.where(ok, v, 128)


def row(r, k):
    p = PAIRS.get(r.get('pair'), {})
    c = r.get('camera') or p['camera']
    img = photo(r.get('file') or p['file'])
    m = img.shape[1] / c['crop'][2]
    a = np.linspace(*r['a'], round(abs(r['a'][1] - r['a'][0]) * k))
    b = np.linspace(r['b'][1], r['b'][0], round(abs(r['b'][1] - r['b'][0]) * k))
    if r.get('flip'):
        a = a[::-1]
    A, B = np.meshgrid(a, b)
    at = r['at']
    C = np.interp(A, *zip(*at)) if isinstance(at, list) else np.full_like(A, at)
    # `sheer`: heights are over a line that rises along the ship, [[x, z], ...].
    if r.get('sheer'):
        B = B + np.interp(A, *zip(*r['sheer']))
    P = {'y': [A, C, B], 'x': [C, A, B], 'z': [A, B, C]}[r['plane']]
    x, y = project(c, np.stack(P, -1))
    v = sample(img, x * m, y * m)
    i = ImageOps.autocontrast(Image.fromarray(np.uint8(np.clip(v, 0, 255))), .2).convert('RGB')
    s = Image.new('RGB', (i.width, i.height + 16), (0, 0, 0))
    s.paste(i, (0, 16))
    d = ImageDraw.Draw(s)
    lo, hi = min(r['a']), max(r['a'])
    step = r.get('step', 1 if k > 24 else 5)
    for q in range(int(np.ceil(lo / step)), int(hi / step) + 1):
        q *= step
        t = (q - r['a'][0]) / (r['a'][1] - r['a'][0]) * i.width
        t = i.width - t if r.get('flip') else t
        d.line([t, 11, t, 19], fill=(255, 60, 60))
        d.text((t + 2, 1), str(q), fill=(255, 255, 0))
    up = r.get('up', .5 if k > 24 else 1)
    for q in np.arange(np.ceil(r['b'][0] / up) * up, r['b'][1], up):
        t = 16 + (r['b'][1] - q) / (r['b'][1] - r['b'][0]) * i.height
        d.line([0, t, 6, t], fill=(255, 60, 60))
        d.text((8, t - 6), f'{q:g}', fill=(255, 0, 0))
    d.text((60, i.height + 2), str(r.get('pair') or os.path.basename(r['file'])), fill=(255, 60, 60))
    return s


if __name__ == '__main__':
    for e in json.load(open(sys.argv[1], encoding='utf8')):
        rows = [row(r, e.get('scale', 20)) for r in e['rows']]
        s = Image.new('RGB', (max(r.width for r in rows), sum(r.height + 4 for r in rows)), (90, 90, 0))
        y = 0
        for r in rows:
            s.paste(r, (0, y))
            y += r.height + 4
        f = os.path.abspath(os.path.join(OUT, e['as'] + '.png'))
        s.save(f)
        print(f, s.size)
