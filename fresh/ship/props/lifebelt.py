"""The drawn pieces of the lifebelt of 1912, in millimetres. Evidence: crew/props/lifebelt.md.

col     One column of the front: three pockets under one another, neck end up, with the
        stamps FRONT. and that of the maker. Both columns of a belt bear the same stamps
        (Francatelli's belt), so one drawing serves both.
seam    A length of the side: two sheets of linen overcast along the middle of the thickness.
        It repeats every 204 mm.

The words are set in fonts of this computer that come near the stamps; no photograph is used."""
import math
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter

from strokes import Sheet, prof

LINEN = dict(colour=(.76, .74, .69), rough=.92, metal=0)       # store/linen-white
INK = dict(colour=(.30, .235, .43), rough=.92, metal=0)        # violet, thin on the cloth: fosbery.png, taken to new white linen
SHADE = dict(colour=(.40, .375, .33), rough=.95, metal=0)      # what lies pinched between two pockets
MATS = [LINEN, INK, SHADE]
W, H = 163., 445.                                              # one column of cork pockets
ROWS = [(0., 206.), (212., 322.), (328., 445.)]                # from the foot: long, middle, top. The .mjs has the same


def font(names, size):
    for n in names:
        try:
            return ImageFont.truetype(os.path.join(os.environ.get('WINDIR', 'C:/Windows'), 'Fonts', n), size)
        except OSError:
            continue
    return ImageFont.load_default(size)


def stamp(s, lines, x, y, turn=0., worn=.42, seed=1):
    """Lines of (words, fonts, height of a capital, breadth) about (x, y), printed by hand from a rubber
    stamp: the ink fails where the threads lie low."""
    p, m = s.px, Image.new('L', (int(W / s.px), int(W / s.px)), 0)
    c, at = m.size[0] / 2, 0.
    whole = sum(h + gap for _, _, h, _, gap in lines)
    for words, names, high, broad, gap in lines:
        f = font(names, 160)
        a = f.getbbox(words)
        cap = f.getbbox('H')
        g = Image.new('L', (a[2] - a[0] + 8, a[3] + 40), 0)
        ImageDraw.Draw(g).text((4 - a[0], 0), words, font=f, fill=255)
        k = high / p / (cap[3] - cap[1])
        g = g.resize((max(1, int(broad / p)), max(1, int(g.size[1] * k))), Image.LANCZOS)
        m.paste(g, (int(c - g.size[0] / 2), int(c + (at - whole / 2) / p - cap[1] * k)), g)
        at += high + gap
    m = np.asarray(m.rotate(turn, Image.BICUBIC), np.float32) / 255
    r = np.random.default_rng(seed)
    grain = gaussian_filter(r.standard_normal(m.shape), (.35 / p, .5 / p)); grain /= grain.std()
    patch = gaussian_filter(r.standard_normal(m.shape), 9 / p); patch /= patch.std()
    on = (m > .35) & (m * 1.3 + .22 * grain + .16 * patch > .5 + worn * .5)
    i, j = int((s.h - y) / p - m.shape[0] / 2), int(x / p - m.shape[1] / 2)
    i0, j0, i1, j1 = max(0, i), max(0, j), min(s.M.shape[0], i + m.shape[0]), min(s.M.shape[1], j + m.shape[1])
    s.M[i0:i1, j0:j1][on[i0 - i:i1 - i, j0 - j:j1 - j]] = 1


def cloth(s, mm=1., fold=1., wrap=False):
    """Plain linen of 28 threads to the inch: single threads are finer than this drawing, so what shows are
    the thick places in them, both ways, and the soft creases of a cover that was filled and pressed."""
    r, p, mode = s.rng, s.px, 'wrap' if wrap else 'nearest'
    n = lambda a, b: (lambda q: (q - q.mean()) / q.std())(gaussian_filter(r.standard_normal(s.H.shape), (a / p, b / p), mode=mode))
    s.H += (.034 * n(.40, 2.2) + .034 * n(2.6, .40)) * mm + (.16 * n(8, 15) + .32 * n(26, 20)) * fold
    s.tone *= 1 + .018 * n(.4, 3) + .018 * n(3.6, .4) + .010 * n(30, 30)


def draw():
    s = Sheet(W, H, .66)
    cloth(s)
    yy, xx = np.meshgrid((np.arange(s.H.shape[0])[::-1] + .5) * s.px, (np.arange(s.H.shape[1]) + .5) * s.px, indexing='ij')
    for k, (a, b) in enumerate(ROWS):
        inside = (yy >= a) & (yy <= b)
        # Gathers: the cloth is drawn together at the ends of the stitched lines, so it creases from the corners.
        for q, (cx, cy) in enumerate([(0, a), (W, a), (0, b), (W, b)]):
            dx, dy = np.abs(xx - cx), np.abs(yy - cy)
            d, t = np.hypot(dx, dy), np.arctan2(dy, dx)
            wave = np.sin(t * (9 + (q + k) % 3) + 1.3 * q + k + d * .05)
            s.H += inside * .72 * wave * np.exp(-((d - 9) / 16) ** 2)
        # and shallow puckers along the lines themselves
        near = np.minimum(yy - a, b - yy)
        s.H += inside * .22 * np.sin(xx / 4.1 + 2 * np.sin(xx / 23 + k)) * np.exp(-np.maximum(near, 0) / 5)
        # The edges of the cork show through the cover as a soft line.
        rim = np.minimum(np.minimum(xx, W - xx), near)
        s.H += inside * .30 * np.exp(-((rim - 7) / 2.2) ** 2)
    out = np.ones_like(xx, bool)
    for a, b in ROWS:
        out &= ~((yy > a + 1.2) & (yy < b - 1.2) & (xx > 1.2) & (xx < W - 1.2))
    out &= yy < H - 1.2
    s.M[out] = 2
    slab, plain = ('ROCKB.TTF', 'georgiab.ttf'), ('arialbd.ttf', 'arial.ttf')
    stamp(s, [('FRONT.', slab, 17, 104, 0)], 84, 268, 1.2, .56, 4)
    stamp(s, [('FOSBERY & C\u00ba', plain, 7.2, 72, 5.4), ('MANUFACTURERS OF', plain, 2.9, 43, 3.6), ('LIFE-BELTS, LIFE-BUOYS, &c.', plain, 3.8, 71, 3.8),
              ('RICH ST., LIMEHOUSE,', plain, 4.9, 77, 3.6), ('LONDON.', plain, 6.0, 37, 0)], 86, 100, -1.6, .12, 9)

    # The side: mid height is the seam. Two folded edges lie on one another, and a thread goes over both.
    e = Sheet(204, 50, .42, seed=7)
    cloth(e, wrap=True)
    y, x = np.meshgrid((np.arange(e.H.shape[0])[::-1] + .5) * e.px, (np.arange(e.H.shape[1]) + .5) * e.px, indexing='ij')
    way = 25 + .45 * np.sin(x * 2 * math.pi / 12) + .35 * np.sin(x * 2 * math.pi / 20.4 + 1) + .9 * np.sin(x * 2 * math.pi / 68)
    e.H += (1.0 + .25 * np.sin(x * 2 * math.pi / 34)) * np.exp(-((y - way) / 1.7) ** 2) - .3 * np.exp(-((y - way + 3.4) / 1.4) ** 2)
    e.H += .30 * np.cos(x * 2 * math.pi / 6) * np.exp(-np.abs(y - way) / 5)
    for i in range(-1, 35):
        a = i * 6. + 1
        r = math.sin(i * 2.4)
        e.path([(a + .5 * r, 22.6 + .6 * math.sin(i)), (a + 1.6, 25 + .3 * r), (a + 2.6 + .4 * r, 27.6 + .5 * math.cos(i * 1.7))], .5, prof(('ovolo', .5, .38)), mat=0)
    return {'col': (s, MATS), 'seam': (e, MATS)}
