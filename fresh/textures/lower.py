"""Two drawn sheets for the cabins of the second and third class and the crew.

    python fresh/textures/lower.py [--look]

lowerWhite  what is painted white: one bay of the second-class wall, one of the
            third-class wall, three matchboards, the certificate, three notices
lowerCloth  curtain, moquette, floor linoleum, checked ticking, counterpane,
            and the towel with its stripes

Each piece lies in a place of its own; lower.json says where, with its size on
the ship in mm. Whites have a sheet of their own because the light baker takes
one mean colour from a sheet, and white walls must bounce white.

Everything is drawn here, after these pictures and from none of them:
  second class  RMG 20503 and 20504 (Olympic E 89, E 90)
  third class   '3rd Class Cabin', Byron, Olympic; the plate in the White Star
                booklet; H1359 (Laurentic, 1909)
Every picture but the booklet's plate is grey, so hues are inferred.
"""
import json
import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from PIL.PngImagePlugin import PngInfo

from strokes import Sheet, prof
from texlib import N, OUT, remember

HERE = os.path.dirname(os.path.abspath(__file__))
AT, G = {}, 6                                    # places; pixels of margin
WHITE = (.76, .745, .685)
MATS = [dict(colour=WHITE, rough=.36), dict(colour=(.42, .38, .31), rough=.7)]


def blank(rough=.5):
    return {'colour': np.full((N, N, 3), WHITE, np.float32), 'rough': np.full((N, N), rough, np.float32), 'nx': np.zeros((N, N), np.float32),
            'ny': np.zeros((N, N), np.float32), 'occ': np.ones((N, N), np.float32)}


def shrink(a, w, h):
    """Mean over the area of each new pixel."""
    a = a.astype(np.float32)
    one = a[..., None] if a.ndim == 2 else a
    out = np.dstack([np.asarray(Image.fromarray(one[..., k]).resize((w, h), Image.BOX)) for k in range(one.shape[2])])
    return out[..., 0] if a.ndim == 2 else out


def lay(S, sheet, name, x, y, w, h, mm, m, tile=False):
    """Put maps `m` of any size at x, y (pixels, from the top) on the sheet.
    Its margin repeats the far side when it is a tile, else its own edge."""
    n = shrink(m['normal'], w, h)
    n /= np.maximum(1e-6, np.linalg.norm(n, axis=2, keepdims=True))
    flat = {'colour': shrink(m['colour'], w, h), 'rough': shrink(m['rough'], w, h), 'occ': shrink(m['occ'], w, h), 'nx': n[..., 0], 'ny': n[..., 1]}
    mode = 'wrap' if tile else 'edge'
    y0, y1, x0, x1 = max(0, y - G), min(N, y + h + G), max(0, x - G), min(N, x + w + G)
    for k, a in flat.items():
        p = np.pad(a, [(y - y0, y1 - y - h), (x - x0, x1 - x - w)] + [(0, 0)] * (a.ndim - 2), mode=mode)
        S[k][y0:y1, x0:x1] = p
    AT[name] = {'sheet': sheet, 'mm': mm, 'u': [x / N, (x + w) / N], 'v': [1 - (y + h) / N, 1 - y / N]}


def write(S, name):
    c = np.dstack([S['colour'], S['rough']])
    n = np.dstack([S['nx'] * .5 + .5, S['ny'] * .5 + .5, S['occ'], np.zeros((N, N))])
    tag = PngInfo()
    tag.add_text('maps', 'occlusion metal')
    Image.fromarray((np.clip(c, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{name}.color.png')
    Image.fromarray((np.clip(n, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{name}.normal.png', pnginfo=tag)
    remember({name: S['colour'].mean((0, 1))})
    print(name, S['colour'].mean((0, 1)).round(3))


# --- whites --------------------------------------------------------------------
def bay(w, h, x0, x1, top, foot, seed, cut=26, r=0):
    """One bay of framed panelling: a sunk field between two stiles whose head
    is canted at the corners, as in E 90, with a small moulding round it."""
    s = Sheet(w, h, 1.1, seed=seed)
    y0, y1 = foot, h - top
    ring = [(x0, y0), (x1, y0), (x1, y1 - cut * .7), (x1 - cut * .45, y1 - cut * .55), (x1 - cut, y1), (x0 + cut, y1), (x0 + cut * .45, y1 - cut * .55), (x0, y1 - cut * .7)]
    s.poly(ring, prof(('ovolo', 3, 1.6), ('flat', 2, 0), ('cavetto', 7, -5.5), ('fillet', 1, -1.5), ('flat', 6, 0)))
    for x in (0, w):                             # where two frames meet
        s.path([(x, 0), (x, h)], 1.0, prof(('line', 1, -.7)))
    s.wet(1.2).brush(.028).soil(.22, dust=.12, streak=.12).mottle(.014, 120)
    return s.maps(MATS, dark=0)


def match(w, h, n, seed):
    """Matchboards: a V where two boards meet and a bead beside it."""
    s = Sheet(w, h, .8, seed=seed)
    for i in range(n + 1):
        x = i * w / n
        s.path([(x, 0), (x, h)], 3.2, prof(('line', 3.2, -3.2)))
        s.path([(x + 9, 0), (x + 9, h)], 5, prof(('ovolo', 5, 1.8)))
        s.path([(x + 15.2, 0), (x + 15.2, h)], 1.2, prof(('line', 1.2, -1.6)))
    s.wet(1.0).brush(.05).soil(.42, dust=.1, streak=.3).chips(.22, 1, size=4).mottle(.025, 90)
    return s.maps(MATS, dark=0)


def face(size, bold=True, serif=True):
    for f in (('timesbd.ttf' if bold else 'times.ttf') if serif else ('arialbd.ttf' if bold else 'arial.ttf'), 'DejaVuSerif.ttf'):
        try:
            return ImageFont.truetype(f, size)
        except OSError:
            pass
    return ImageFont.load_default()


def middle(d, w, y, text, font, fill):
    b = d.textbbox((0, 0), text, font=font)
    d.text(((w - b[2] + b[0]) / 2 - b[0], y), text, font=font, fill=fill)
    return y + b[3] - b[1]


def flat(img, rough=.5):
    a = np.asarray(img, np.float32) / 255
    z = np.zeros(a.shape[:2] + (3,), np.float32)
    z[..., 2] = 1
    return {'colour': a, 'rough': np.full(a.shape[:2], rough, np.float32), 'occ': np.ones(a.shape[:2], np.float32), 'normal': z}


def lin(c):
    return tuple(int(255 * v + .5) for v in c)


INK, PAPER = (.022, .021, .024), (.70, .655, .53)


def certificate(n):
    """The words of the Merchant Shipping Act 1894, Sixth Schedule. Painted
    here; the Act asks for letters cut or painted on or over the door."""
    im = Image.new('RGB', (2800, 220), lin(WHITE))
    d = ImageDraw.Draw(im)
    f = face(104, True, False)
    b = d.textbbox((0, 0), f'CERTIFIED TO ACCOMMODATE {n} SEAMEN', font=f)
    d.text(((2800 - b[2]) / 2, 110 - (b[3] + b[1]) / 2), f'CERTIFIED TO ACCOMMODATE {n} SEAMEN', font=f, fill=lin(INK))
    return flat(im.transpose(Image.ROTATE_90), .4)


def notice(head, lines, seed):
    """A framed notice. Only its heading can be read: the small print is not
    known, so it is drawn as lines of the right weight."""
    w, h = 600, 840
    r = np.random.default_rng(seed)
    im = Image.new('RGB', (w, h), lin(PAPER))
    d = ImageDraw.Draw(im)
    d.rectangle([22, 22, w - 23, h - 23], outline=lin(INK), width=3)
    y = middle(d, w, 48, 'WHITE STAR LINE', face(44), lin(INK)) + 78
    for t in head:
        y = middle(d, w, y, t, face(62), lin(INK)) + y - y + 0
        y += 34
    d.line([200, y + 12, w - 200, y + 12], fill=lin(INK), width=3)
    y += 44
    while y < h - 90 and lines:
        l = 1 if r.random() > .16 else r.uniform(.3, .8)
        x = 60
        while x < 60 + (w - 120) * l:
            k = r.uniform(14, 52)
            d.rectangle([x, y, min(x + k, w - 60), y + 9], fill=lin((.17, .16, .14)))
            x += k + 9
        y += 25
        lines -= 1
    return flat(im, .55)


def whites():
    S = blank(.36)
    lay(S, 'lowerWhite', 'panel2', 8, 8, 288, 1008, [335, 2230], bay(335, 2230, 50, 285, 88, 152, 1911))
    lay(S, 'lowerWhite', 'panel3', 312, 8, 288, 1008, [438, 2060], bay(438, 2060, 57, 381, 118, 60, 1912, cut=22))
    lay(S, 'lowerWhite', 'boards', 616, 8, 176, 1008, [330, 2230], match(330, 2230, 3, 1913), tile=True)
    lay(S, 'lowerWhite', 'certificate', 808, 8, 56, 712, [55, 700], certificate(6))
    for i, (h, n) in enumerate(((['NOTICE'], 22), (['NOTICE'], 14), (['NOTICE'], 9))):
        lay(S, 'lowerWhite', 'notice' + 'abc'[i], 880, 8 + i * 204, 136, 190, [200, 280], notice(h, n, i))
    write(S, 'lowerWhite')


# --- cloths ----------------------------------------------------------------------
K = 4                                            # drawn this many times larger


class Tile:
    """Flat shapes on a picture that repeats: each is drawn over every edge."""

    def __init__(self, w, h, ground):
        self.w, self.h = w * K, h * K
        self.im = Image.new('RGB', (self.w, self.h), lin(ground))
        self.d = ImageDraw.Draw(self.im)

    def poly(self, pts, c, line=None, width=0):
        p = np.asarray(pts, float) * K
        for i in (-1, 0, 1):
            for j in (-1, 0, 1):
                q = p + (i * self.w, j * self.h)
                if (q.max(0) < -9).any() or q[:, 0].min() > self.w + 9 or q[:, 1].min() > self.h + 9:
                    continue
                q = [tuple(v) for v in q]
                if c is not None:
                    self.d.polygon(q, fill=lin(c))
                if line is not None:
                    self.d.line(q + ([q[0]] if c is not None else []), fill=lin(line), width=max(1, int(width * K)), joint='curve')

    def stroke(self, pts, c, width):
        self.poly(pts, None, c, width)

    def oval(self, x, y, a, b, c, turn=0, line=None, width=0, n=40):
        t = np.linspace(0, 2 * math.pi, n, endpoint=False)
        u, v = a * np.cos(t), b * np.sin(t)
        self.poly(np.stack([x + u * math.cos(turn) - v * math.sin(turn), y + u * math.sin(turn) + v * math.cos(turn)], 1), c, line, width)

    def leaf(self, x, y, l, w, turn, c, bend=0., rib=None):
        t = np.linspace(0, 1, 18)
        r = w / 2 * np.sin(math.pi * t ** .8)
        m = np.stack([l * t, bend * l * np.sin(math.pi * t)], 1)
        up, down = m + np.stack([0 * t, r], 1), m - np.stack([0 * t, r], 1)
        q = np.concatenate([up, down[::-1]])
        s, k = math.sin(turn), math.cos(turn)
        rot = lambda a: np.stack([x + a[:, 0] * k - a[:, 1] * s, y + a[:, 0] * s + a[:, 1] * k], 1)
        self.poly(rot(q), c)
        if rib is not None:
            self.stroke(rot(m[1:-1]), rib, max(.7, w * .07))

    def maps(self, weave=.10, step=1.6, rough=.86, relief=.5, seed=3):
        a = np.asarray(self.im, np.float32) / 255
        h, w = a.shape[:2]
        Y, X = np.mgrid[0:h, 0:w]
        n = max(1, round(self.w / K / step))
        m = max(1, round(self.h / K / step))
        t = np.sin(2 * math.pi * X * n / w) * np.sin(2 * math.pi * Y * m / h)       # over and under
        r = np.random.default_rng(seed)
        slub = np.asarray(Image.fromarray(r.normal(0, 1, (m, max(2, n // 9))).astype(np.float32)).resize((w, h), Image.BICUBIC))
        a = a * (1 + weave * (.6 * t + .35 * slub))[..., None]
        z = np.dstack([-relief * np.cos(2 * math.pi * X * n / w) * np.sin(2 * math.pi * Y * m / h), relief * np.sin(2 * math.pi * X * n / w) * np.cos(2 * math.pi * Y * m / h), np.ones((h, w))])
        return {'colour': np.clip(a, 0, 1), 'rough': np.full((h, w), rough, np.float32), 'occ': np.ones((h, w), np.float32), 'normal': z.astype(np.float32)}


CREAM, DEEP, SAGE, PALE, GOLD, ROSE = (.70, .64, .50), (.075, .105, .062), (.21, .255, .15), (.40, .42, .28), (.42, .31, .15), (.36, .12, .085)


def pine(T, x, y, a, b, turn):
    """The pineapple of the print: an oval in diamond scales, leaves at its head."""
    c, s = math.cos(turn), math.sin(turn)
    P = lambda u, v: (x + u * c - v * s, y + u * s + v * c)
    for k in (-1.05, -.62, -.25, .25, .62, 1.05):
        T.leaf(*P(0, -b * .86), a * 1.55, a * .5, turn - math.pi / 2 + k, SAGE if abs(k) < .7 else DEEP, bend=.16 * np.sign(k), rib=PALE)
    T.oval(x, y, a, b, GOLD, turn, DEEP, 1.6)
    q = a / 2.6
    for i in range(-4, 5):
        for j in range(-6, 7):
            u, v = (i + (j % 2) / 2) * q * 1.05, j * q * .62
            if (u / (a - q * .5)) ** 2 + (v / (b - q * .5)) ** 2 < 1:
                T.poly([P(u - q * .46, v), P(u, v - q * .54), P(u + q * .46, v), P(u, v + q * .54)], CREAM)
                T.poly([P(u - q * .22, v + q * .06), P(u, v - q * .2), P(u + q * .22, v + q * .06), P(u, v + q * .3)], ROSE)


def plume(T, x, y, l, turn, side):
    """The curling feather leaf with its pale ribs."""
    for i, (k, c) in enumerate(((0, SAGE), (.22, PALE), (.46, SAGE), (.74, PALE), (1.02, SAGE))):
        T.leaf(x, y, l * (1 - .12 * i), l * .19, turn + side * k, c, bend=side * .24, rib=DEEP)


def spray(T, pts, c, l, w, every):
    """A stem with leaves on either side."""
    p = np.asarray(pts, float)
    t = np.linspace(0, 1, 40)
    k = np.linspace(0, 1, len(p))
    q = np.stack([np.interp(t, k, p[:, 0]), np.interp(t, k, p[:, 1])], 1)
    for _ in range(3):
        q[1:-1] = (q[:-2] + 2 * q[1:-1] + q[2:]) / 4
    T.stroke(q, c, 1.7)
    n = 0
    for i in range(3, 39, every):
        a = math.atan2(*(q[i] - q[i - 1])[::-1])
        n += 1
        T.leaf(*q[i], l * (.75 + .25 * math.sin(i)), w, a + (.85 if n % 2 else -.85), c, bend=.1 if n % 2 else -.1, rib=PALE)
    T.leaf(*q[-1], l, w, math.atan2(*(q[-1] - q[-2])[::-1]), c, rib=PALE)


def flower(T, x, y, r, turn):
    for i in range(7):
        a = turn + i * 2 * math.pi / 7
        T.oval(x + r * .58 * math.cos(a), y + r * .58 * math.sin(a), r * .46, r * .34, ROSE, a, CREAM, 1)
    T.oval(x, y, r * .3, r * .3, GOLD, 0, DEEP, 1)


def curtain(w):
    """Cotton print of the berth and sofa curtains: pineapples, feather leaves
    and flowering stems, dark and middle tone on a light ground."""
    T = Tile(w, w, CREAM)
    s = w / 500
    f = lambda *p: [(a * s, b * s) for a, b in p]
    for dx, dy, m in ((0, 0, 1), (250, 250, -1)):
        o = lambda *p: f(*[(dx + 125 + m * (a - 125), dy + b) for a, b in p])
        spray(T, o((30, 250), (20, 190), (60, 130), (38, 60), (70, 0)), DEEP, 34 * s, 13 * s, 4)
        spray(T, o((210, 240), (232, 180), (196, 120), (224, 60), (200, 12)), DEEP, 30 * s, 12 * s, 4)
        spray(T, o((60, 130), (110, 150), (150, 200), (178, 246)), SAGE, 26 * s, 11 * s, 5)
        for a, b in ((38, 60), (224, 62), (150, 204)):
            flower(T, *o((a, b))[0], 19 * s, a)
        plume(T, *o((74, 232))[0], 92 * s, -math.pi / 2 + m * .5, m)
        plume(T, *o((186, 128))[0], 74 * s, -math.pi / 2 - m * .6, -m)
        # The other half of the ground: great curling leaves about a flower,
        # and a smaller pineapple hanging the other way.
        e = lambda a, b: o((a + 250, b))[0]
        for a, b, k, side in ((120, 236, -1.9, -1), (134, 236, -1.2, 1), (96, 120, -2.5, -1), (164, 124, -.7, 1)):
            plume(T, *e(a, b), 104 * s, k if m > 0 else -math.pi - k, side * m)
        spray(T, [e(120, 246), e(132, 190), e(112, 130), e(130, 60), e(112, 8)], DEEP, 36 * s, 14 * s, 3)
        spray(T, [e(18, 176), e(48, 150), e(40, 96), e(66, 48)], DEEP, 26 * s, 11 * s, 4)
        spray(T, [e(232, 214), e(206, 176), e(216, 120), e(188, 70)], SAGE, 26 * s, 11 * s, 4)
        for a, b, r in ((126, 142, 27), (66, 46, 17), (190, 66, 17), (22, 180, 15)):
            flower(T, *e(a, b), r * s, a)
        pine(T, *e(176, 206), 24 * s, 34 * s, -m * .5)
        pine(T, *o((126, 92))[0], 40 * s, 56 * s, m * .3)
    return T.maps(weave=.07, step=2.2)


def moquette(w):
    """Wool moquette of the sofa: scrolls and small dark flowers on a grey
    ground. The figure is freely drawn after E 89; the hue is inferred."""
    g, d, l, r = (.185, .19, .14), (.028, .032, .026), (.31, .30, .215), (.21, .05, .04)
    T = Tile(w, w, g)
    s = w / 400
    rnd = np.random.default_rng(5)
    for x in range(9):
        for y in range(9):                       # small curls all over the ground
            a, b, t0 = (x + .5 + rnd.uniform(-.2, .2)) * w / 9, (y + .5 + rnd.uniform(-.2, .2)) * w / 9, rnd.uniform(0, 6.3)
            t = np.linspace(0, 4.6, 26)
            k = 19 * s * (1 - t / 5.6)
            c = np.stack([a + k * np.cos(t + t0), b + k * np.sin(t + t0)], 1)
            T.stroke(c, l, 2.4 * s)
            T.leaf(*c[0], 15 * s, 6 * s, t0 - 1.2, d if (x + y) % 3 == 0 else l, bend=.2)
            T.leaf(*c[8], 11 * s, 4.5 * s, t0 + 1.2, l, bend=-.2)
    for dx, dy, m in ((0, 0, 1), (200, 200, -1)):
        o = lambda a, b: ((dx + 100 + m * (a - 100)) * s, (dy + b) * s)
        for k in (-1, 1):                        # a wreath of two scrolls
            t = np.linspace(-1.35, 1.35, 24)
            c = np.stack([o(100, 100)[0] + k * 66 * s * np.cos(t), o(100, 100)[1] + 74 * s * np.sin(t)], 1)
            T.stroke(c, l, 5 * s)
            for i in range(2, 23, 3):
                a = math.atan2(*(c[i] - c[i - 1])[::-1])
                T.leaf(*c[i], 19 * s, 7 * s, a + .8, d if i % 2 else l)
                T.leaf(*c[i], 17 * s, 6 * s, a - .8, l)
        x, y = o(100, 98)                        # vase and flowers in it
        T.poly([(x - 15 * s, y + 4 * s), (x + 15 * s, y + 4 * s), (x + 9 * s, y + 22 * s), (x + 13 * s, y + 30 * s), (x - 13 * s, y + 30 * s), (x - 9 * s, y + 22 * s)], l, d, 1.6 * s)
        for i, a in enumerate((-2.5, -2, -1.57, -1.14, -.64)):
            T.leaf(x, y + 4 * s, (30 + 7 * (i % 2)) * s, 9 * s, a, d, bend=.12)
        for a in range(6):
            T.oval(x + 9 * s * math.cos(a * 1.047), y - 26 * s + 9 * s * math.sin(a * 1.047), 7 * s, 5.5 * s, r if a % 2 else d, a * 1.047)
        T.oval(x, y - 26 * s, 4 * s, 4 * s, l)
        for k in (-1, 1):
            T.leaf(*o(100 + k * 88, 176), 34 * s, 13 * s, -1.57 + k * .7, d, bend=.2 * k)
            T.leaf(*o(100 + k * 88, 176), 24 * s, 10 * s, 1.57 - k * .6, d, bend=.2 * k)
        # Between the wreaths: a dark carnation, and curling acanthus about it.
        e = lambda a, b: o(a + 200, b)
        x, y = e(100, 92)
        for i in range(9):
            T.leaf(x, y + 14 * s, (40 - 1.6 * (i - 4) ** 2) * s, 15 * s, -1.57 + (i - 4) * .27, d if i % 2 else r, bend=.05 * (i - 4))
        T.leaf(x, y + 12 * s, 34 * s, 7 * s, 1.57, d)
        for k in (-1, 1):
            for j, (a, q) in enumerate(((.2, 52), (.75, 44), (1.3, 36))):
                T.leaf(x + k * 8 * s, y + (24 + 16 * j) * s, q * s, 13 * s, (.2 + a if k > 0 else math.pi - .2 - a), (l, d, l)[j], bend=-.28 * k, rib=g)
            T.leaf(*e(100 + k * 60, 40), 40 * s, 12 * s, -1.57 + k * .9, l, bend=.35 * k, rib=g)
            T.leaf(*e(100 + k * 60, 44), 32 * s, 10 * s, 1.57 - k * .5, d, bend=-.3 * k)
    m = T.maps(weave=.16, step=1.5, rough=.94, relief=.7, seed=8)
    return m


def lino(w, n):
    """Small lattice with a sprig in each lozenge, read on the floor of both
    second-class cabins. A colour print of E 89 shows it dark red."""
    d, l, k = (.105, .030, .023), (.265, .105, .072), (.052, .020, .017)
    T = Tile(w, w, l)
    q = w / n
    for i in range(n):
        for j in range(n):
            for ox, oy in ((0, 0), (.5, .5)):
                x, y = (i + ox) * q, (j + oy) * q
                for a in range(4):
                    t = a * math.pi / 2
                    T.leaf(x, y, q * .30, q * .13, t, d)
                    T.leaf(x + q * .05 * math.cos(t + .785), y + q * .05 * math.sin(t + .785), q * .2, q * .08, t + .785, d)
                T.oval(x, y, q * .045, q * .045, l)
                # The lattice, its lines stepped and thick as in the picture.
                for a, b in ((1, 1), (1, -1)):
                    T.stroke([(x, y - b * q / 2), (x + a * q / 2, y)], k, q * .085)
    m = T.maps(weave=.0, relief=0, rough=.42)
    return m


def check(w, n):
    T = Tile(w, w, (.72, .70, .64))
    q = w / n
    a = np.asarray(T.im, np.float32) / 255
    Y, X = np.mgrid[0:T.h, 0:T.w] / K
    on = ((X % q) < q * .5).astype(np.float32) + ((Y % q) < q * .5)
    ink = np.array((.045, .055, .11), np.float32)
    k = np.where(on == 2, .95, np.where(on == 1, .52, 0))[..., None]
    T.im = Image.fromarray(np.uint8((a * (1 - k) + ink * k) * 255))
    return T.maps(weave=.1, step=1.3)


def counterpane(w):
    """Dark woven cover of the third-class berths: big light scrolls on a dark
    ground, as far as the foot of Byron's picture shows it. Hue inferred."""
    g, l, m = (.050, .018, .020), (.36, .30, .22), (.17, .045, .038)
    T = Tile(w, w, g)
    s = w / 380
    for dx, dy in ((190, 0), (0, 190)):          # leaves in the squares between
        for a in range(8):
            t = a * math.pi / 4
            for q, c, f in ((78, l, 20), (66, m, 13)):
                T.leaf((dx + 95) * s, (dy + 95) * s, q * s, f * s, t, c if a % 2 else m, bend=.18, rib=g if a % 2 else l)
    for dx, dy, k in ((0, 0, 1), (190, 190, -1)):
        x, y = (dx + 95) * s, (dy + 95) * s
        for a in range(4):
            t = a * math.pi / 2 + .785
            c = np.linspace(0, 4.4, 26)
            r = 34 * s * (1 - c / 6)
            p = np.stack([x + 56 * s * math.cos(t) + r * np.cos(k * c + t), y + 56 * s * math.sin(t) + r * np.sin(k * c + t)], 1)
            T.stroke(p, l, 5 * s)
            T.leaf(x, y, 60 * s, 22 * s, t, m, rib=l)
            T.leaf(x, y, 46 * s, 14 * s, t + .785, l, rib=g)
        T.oval(x, y, 13 * s, 13 * s, l, 0, g, 2)
        for a in range(4):
            T.poly([((dx + 95) * s + 95 * s * math.cos(a * 1.571) + u * s, (dy + 95) * s + 95 * s * math.sin(a * 1.571) + v * s) for u, v in ((-9, 0), (0, -9), (9, 0), (0, 9))], l)
    return T.maps(weave=.18, step=2, rough=.92, relief=.6)


def towel(w, h):
    T = Tile(w, h, (.74, .725, .68))
    for y, k in ((h * .84, 3), (h * .87, 9), (h * .915, 3)):
        T.d.rectangle([0, y * K, T.w, (y + k) * K], fill=lin((.32, .045, .04)))
    return T.maps(weave=.14, step=2.4, relief=.8)


def cloths():
    S = blank(.86)
    S['colour'][:] = (.3, .27, .2)
    lay(S, 'lowerCloth', 'curtain', 8, 8, 500, 500, [620, 620], curtain(500), tile=True)
    lay(S, 'lowerCloth', 'moquette', 524, 8, 492, 492, [560, 560], moquette(492), tile=True)
    lay(S, 'lowerCloth', 'lino', 8, 524, 492, 492, [480, 480], lino(492, 12), tile=True)
    lay(S, 'lowerCloth', 'counterpane', 516, 516, 300, 300, [560, 560], counterpane(300), tile=True)
    lay(S, 'lowerCloth', 'check', 832, 516, 184, 184, [160, 160], check(184, 8), tile=True)
    lay(S, 'lowerCloth', 'towel', 832, 716, 120, 300, [420, 900], towel(120, 300))
    write(S, 'lowerCloth')


if __name__ == '__main__':
    whites()
    cloths()
    with open(os.path.join(HERE, 'lower.json'), 'w') as f:
        json.dump(AT, f, indent=1)
    if '--look' in sys.argv:
        out = os.path.join(HERE, '..', 'out', 'stage3')
        os.makedirs(out, exist_ok=True)
        for n in ('lowerWhite', 'lowerCloth'):
            c, m = (np.asarray(Image.open(f'{OUT}/{n}.{k}.png')).astype(np.float32) / 255 for k in ('color', 'normal'))
            x, y = m[..., 0] * 2 - 1, m[..., 1] * 2 - 1
            z = np.sqrt(np.clip(1 - x * x - y * y, 0, 1))
            lit = np.clip((-.35 * x + .6 * y + .72 * z), 0, 1) * 1.2 * m[..., 2]
            Image.fromarray(np.uint8(np.clip((c[..., :3] * lit[..., None]) ** (1 / 2.2), 0, 1) * 255)).save(os.path.join(out, f'lower-look-{n}.png'))
