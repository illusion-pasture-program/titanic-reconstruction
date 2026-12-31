"""The first-class smoking room: four drawn sheets for ship/palette/smoke-walls.mjs, and
smoke_walls.json beside this file with the size and the place of each piece.

    python fresh/textures/smoke_walls.py           # the sheets
    python fresh/textures/smoke_walls.py --look    # also smoke-walls-*.png in out/smoke-walls

smokeInlay   mother-of-pearl in dark mahogany, carved bands, fruit of the screens, grille
smokeGlass   the painted and leaded windows of the block, lunettes and bay lights
smokeFloor   the floor, one repeat of the pattern
smokeCloth   the spotted cover of chairs and settees

Everything is drawn from H1548 and H1549 (Harland & Wolff, Olympic: sister), laid flat by the
cameras of ceilings-3, and the fruit also from three pictures of a screen mirror that was sold in
2010. Forms are followed stroke by stroke where the plates show them; small leaves are simplified.
All HUES are inferred, but for the red and blue of the floor, which rest on tiles said to have
come up from the wreck (second hand). The subjects of the windows on the port side of the block
are not known: they repeat those of starboard (inferred).
"""
import json
import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import numpy as np
from PIL import Image
from PIL.PngImagePlugin import PngInfo

from strokes import Sheet, dome, prof
from texlib import OUT, remember

HERE = os.path.dirname(os.path.abspath(__file__))
G = 8
GROUND, PEARL, SHADE, WOOD, BRASS, HOLE = range(6)
WOODS = [dict(colour=(.034, .0135, .0085), rough=.34), dict(colour=(.66, .63, .55), rough=.26), dict(colour=(.30, .275, .22), rough=.32),
         dict(colour=(.085, .033, .018), rough=.42), dict(colour=(.60, .41, .165), rough=.34, metal=1), dict(colour=(.006, .005, .004), rough=.9)]
FLAT = prof(('fillet', .6, .22))
rng = np.random.default_rng(1548)


class Plate:
    """One picture of the pack, filled piece by piece."""
    def __init__(self, name, n, ground=(.1, .1, .1), rough=.4):
        self.name, self.n, self.at = name, n, {}
        self.c = np.tile(np.array(ground, float), (n, n, 1))
        self.nx, self.r = np.zeros((n, n, 2)), np.full((n, n), rough)
        self.o, self.m = np.ones((n, n)), np.zeros((n, n))

    def put(self, name, s, mats, col, row):
        m = s.maps(mats, dark=0)
        h, w = m['height'].shape
        assert col + w + 2 * G <= self.n and row + h + 2 * G <= self.n, f'{name}: {col + w + 2 * G} x {row + h + 2 * G} on {self.name}'
        pad = lambda a: np.pad(a, ((G, G), (G, G)) + ((0, 0),) * (a.ndim - 2), 'edge')
        q = (slice(row, row + h + 2 * G), slice(col, col + w + 2 * G))
        self.c[q], self.nx[q], self.r[q], self.o[q], self.m[q] = pad(m['colour']), pad(m['normal'][..., :2]), pad(m['rough']), pad(m['occ']), pad(m['metal'])
        self.at[name] = dict(w=s.w / 1000, h=s.h / 1000, u=[(col + G) / self.n, (col + G + w) / self.n], v=[1 - (row + G + h) / self.n, 1 - (row + G) / self.n])
        print(f'  {name}: {w} x {h} at {col}, {row}; {s.strokes} strokes')

    def save(self):
        says = PngInfo()
        says.add_text('maps', 'occlusion metal')
        for kind, planes in (('color', (self.c, self.r * .5)), ('normal', (self.nx * .5 + .5, self.o, self.m))):
            Image.fromarray((np.clip(np.dstack(planes), 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{self.name}.{kind}.png', pnginfo=says)
        remember({self.name: self.c.mean((0, 1))})


# --- scrolls of pearl --------------------------------------------------------
class Vine:
    """Strokes of inlay, each also mirrored about x = c when `both`."""
    def __init__(self, s, c=None, mat=PEARL, h=.22, carved=False):
        self.s, self.c, self.mat, self.carved = s, c, mat, carved
        self.p = (lambda r: dome(r, min(5, r * .9))) if carved else (lambda r: FLAT)

    def line(self, pts, r, both=True):
        pts = np.asarray(pts, float)
        r = np.broadcast_to(np.asarray(r, float), len(pts))
        if 2 < len(pts) < 9:                       # a stem given by a few points: a soft line through them
            t = np.arange(len(pts))
            pts = smooth(pts, 8)
            r = np.interp(np.linspace(0, len(t) - 1, len(pts)), t, r)
        for k in (0, 1) if both and self.c is not None else (0,):
            q = pts.copy()
            if k:
                q[:, 0] = 2 * self.c - q[:, 0]
            self.s.path(q, r, self.p(r.max()), mode='max', level=0, mat=self.mat)
        return self

    def curl(self, x, y, r, a0, turns, w, end=.22, both=True, bud=True):
        """A stem that winds in about (x, y), from angle a0 (degrees); turns below 0 go clockwise."""
        t = np.linspace(0, 1, max(14, int(abs(turns) * 26)))
        a = math.radians(a0) + t * turns * 2 * math.pi
        q = r * (1 - (1 - end) * t ** .85)
        self.line(np.stack([x + q * np.cos(a), y + q * np.sin(a)], 1), w * (1 - .45 * t), both)
        if bud:
            self.dot(x + q[-1] * math.cos(a[-1]), y + q[-1] * math.sin(a[-1]), w * 1.25, both)
        return self

    def dot(self, x, y, r, both=True):
        for k in (0, 1) if both and self.c is not None else (0,):
            self.s.disc(2 * self.c - x if k else x, y, r, self.p(r), mode='max', level=0, mat=self.mat)
        return self

    def leaf(self, x, y, l, w, a, both=True, bend=.12):
        """A pointed leaf from (x, y) in the direction a (degrees)."""
        t, b = np.linspace(0, 1, 10), math.radians(a)
        off = bend * l * np.sin(math.pi * t)
        self.line(np.stack([x + l * t * math.cos(b) - off * math.sin(b), y + l * t * math.sin(b) + off * math.cos(b)], 1), np.maximum(.5, w / 2 * np.sin(math.pi * np.minimum(1, t * .92 + .08) ** .8)), both)
        return self

    def flower(self, x, y, r, n=5, a0=90, both=True):
        for i in range(n):
            a = math.radians(a0 + 360 * i / n)
            for k in (0, 1) if both and self.c is not None else (0,):
                X = x + .58 * r * math.cos(a)
                self.s.disc(2 * self.c - X if k else X, y + .58 * r * math.sin(a), r * .42, self.p(r * .42), mode='max', level=0, mat=self.mat)
        for k in (0, 1) if both and self.c is not None else (0,):
            X = 2 * self.c - x if k else x
            self.s.disc(X, y, r * .20, prof(('fillet', .5, .02)), mat=SHADE if not self.carved else self.mat)
        return self

    def fan(self, x, y, l, w, n=7, spread=130, a0=90):
        """A palmette on the middle line."""
        for i in range(n):
            k = i / (n - 1) * 2 - 1
            self.leaf(x, y, l * (1 - .25 * abs(k)), w, a0 + k * spread / 2, both=False, bend=-.12 * k)
        return self


def pearl(s):
    """What makes pearl of it: pieces of a few centimetres that take the light differently, engraved lines."""
    on = s.M == PEARL
    s.tone *= np.where(on, 1 + .13 * s.noise(17, octaves=3) + .05 * s.noise(4), 1 + .05 * s.noise(9, 220))
    return s


def ground(w, h, px, seed, mat=GROUND):
    s = Sheet(w, h, px, over=3, seed=seed, mat=mat)
    return s


def narrow():
    """The arched panel between the windows of the block, H1548: from its foot up two round scrolls with a
    flower, two more over them, a plain oval for the candle bracket between small curls, and over it a palmette,
    broad scrolls, a lyre and a pair of scrolls that end in leaves."""
    W, H = 400, 1370
    s = ground(W, H, .98, 1)
    v = Vine(s, W / 2)
    v.line([[96, 34], [120, 28], [200, 30]], 5).fan(200, 34, 82, 17, 5, 110)
    v.curl(104, 96, 62, -70, 1.35, 7).flower(104, 96, 25).line([[150, 40], [176, 74], [192, 112], [198, 150]], [7, 8, 7, 5])
    v.leaf(166, 96, 46, 17, 155).leaf(48, 60, 40, 15, 235).leaf(44, 132, 40, 14, 115)
    v.curl(112, 250, 66, 200, -1.3, 7).flower(112, 250, 26).line([[200, 168], [184, 196], [170, 214], [172, 262], [150, 300]], [6, 8, 7, 6, 4])
    v.leaf(60, 196, 52, 17, 250).leaf(172, 226, 40, 15, 20).line([[200, 170], [200, 330]], 5, False).leaf(176, 306, 46, 15, 60).leaf(54, 300, 46, 15, 100)
    # The oval, .27 by .40, with a line round it, and small curls up both sides.
    cy = 562
    a = np.linspace(0, 2 * math.pi, 90)
    v.line(np.stack([200 + 134 * np.cos(a), cy + 204 * np.sin(a)], 1), 2.6, False)
    for y, r, t in ((372, 20, 1.1), (430, 17, -1.1), (498, 15, 1.1), (560, 17, -1.1), (624, 15, 1.1), (690, 18, -1.1), (748, 21, 1.1)):
        v.curl(38 + (y > 720 or y < 390) * 12, y, r, 200, t, 3.8)
    v.line([[60, 322], [30, 400], [46, 470], [26, 560], [46, 650], [28, 730], [56, 800]], 3.6)
    v.fan(200, 780, 96, 19, 7, 150)
    v.curl(96, 872, 74, -100, -1.35, 8).leaf(96, 872, 48, 22, 80).leaf(110, 862, 38, 19, 0).leaf(84, 866, 38, 18, 170)
    v.line([[176, 812], [150, 806], [112, 800], [70, 800]], [8, 8, 7, 5]).leaf(172, 838, 58, 17, 110).leaf(34, 930, 48, 16, 110)
    v.line([[168, 1108], [160, 1060], [178, 1010], [186, 968], [164, 942], [170, 910], [200, 900]], [5, 7, 8, 8, 8, 7, 6]).line([[150, 1080], [200, 1086]], 4)   # the lyre
    v.line([[164, 960], [120, 968], [70, 1000], [44, 1042], [52, 1090]], [7, 7, 6, 5, 4]).curl(88, 1052, 34, 190, -1.1, 5).leaf(88, 1052, 30, 18, 50).leaf(60, 984, 42, 15, 200).leaf(120, 966, 40, 15, 50)
    v.leaf(200, 1092, 70, 20, 90, False, 0).leaf(182, 1100, 48, 14, 120)
    v.curl(116, 1196, 60, -60, 1.3, 7).leaf(116, 1196, 34, 18, 100).line([[186, 1106], [170, 1130], [146, 1144]], [6, 7, 7]).leaf(60, 1150, 48, 15, 215).leaf(74, 1244, 48, 15, 95)
    v.line([[176, 1196], [184, 1240], [170, 1284], [140, 1306]], [6, 6, 5, 3]).curl(150, 1290, 22, 60, 1.0, 4).leaf(200, 1216, 112, 22, 90, False, 0).leaf(188, 1238, 60, 13, 115)
    # Arched moulding of dark wood round the field.
    return pearl(s)


def strip_():
    """The upright strips beside mirror and doors, both plates: two long fields of scrolls and, between them,
    a field with rounded ends holding two palmettes and a small shield."""
    W, H = 172, 1830
    s = ground(W, H, .98, 2)
    v = Vine(s, W / 2)
    c = W / 2

    def field(y0, up):
        Y = lambda y: y0 + up * y
        A = lambda a: a if up > 0 else -a
        for k in range(2):
            b = k * 330
            v.curl(46, Y(b + 46), 31, A(-80), up * 1.3, 5).leaf(46, Y(b + 46), 20, 11, A(60)).fan(c, Y(b + 12), 62, 11, 5, 70, A(90))
            v.line([[20, Y(b + 70)], [26, Y(b + 104)], [56, Y(b + 130)], [80, Y(b + 160)]], [4, 5, 5, 4])
            v.curl(40, Y(b + 166), 24, A(20), up * 1.2, 4).leaf(70, Y(b + 128), 36, 11, A(100)).leaf(24, Y(b + 206), 34, 10, A(80))
            v.line([[80, Y(b + 176)], [60, Y(b + 212)], [30, Y(b + 236)]], [4, 5, 4]).curl(46, Y(b + 262), 28, A(150), -up * 1.3, 5).leaf(46, Y(b + 262), 18, 10, A(-60))
            v.leaf(c, Y(b + 176), 74, 14, A(90), False, 0).leaf(74, Y(b + 290), 34, 10, A(110)).dot(c, Y(b + 268), 6, False)
    field(22, 1)
    field(H - 22, -1)
    # The middle field: palmettes away from the shield, in a dark line with rounded ends.
    m, h = H / 2, 210
    v.fan(c, m + 96, 92, 16, 7, 130).fan(c, m - 96, 92, 16, 7, 130, -90)
    a = np.linspace(0, 2 * math.pi, 40)
    v.line(np.stack([c + 30 * np.cos(a), m + 46 * np.sin(a)], 1), 4.5, False).flower(c, m, 19, 6, both=False)
    v.curl(38, m + 62, 24, -40, 1.2, 4.5).curl(38, m - 62, 24, 40, -1.2, 4.5).leaf(34, m - 14, 34, 11, 75).leaf(34, m + 14, 34, 11, -75)
    v.line([[c - 6, m + 92], [54, m + 104], [28, m + 126], [22, m + 156]], [5, 6, 5, 3]).line([[c - 6, m - 92], [54, m - 104], [28, m - 126], [22, m - 156]], [5, 6, 5, 3])
    for e in (-1, 1):
        t = np.linspace(0, math.pi, 24)
        s.path(np.stack([c + 80 * np.cos(t), m + e * (h - 62 + 58 * np.sin(t))], 1), 3, prof(('fillet', 1, -2)), mat=HOLE)
    return pearl(s)


def frieze():
    """The running scroll under the ceiling: rosettes in round scrolls that spring from one another, .30 apart."""
    P = 300
    W, H = 3 * P, 218
    s = ground(W, H, 1, 3)
    v = Vine(s)
    for i in range(-1, 4):
        x = i * P + 118
        up = 1
        v.curl(x, 116, 74, 180, -1.45, 7.5, end=.42, both=False, bud=False).flower(x, 116, 33, 6, both=False)
        v.line([[x - 74, 116], [x - 82, 70], [x - 110, 34], [x - 150, 22]], [7, 9, 8, 4], False)
        v.leaf(x + 60, 158, 58, 19, 30, False).leaf(x + 78, 96, 66, 22, -68, False).leaf(x + 84, 132, 52, 16, 62, False).leaf(x - 92, 60, 46, 16, 120, False)
        v.curl(x + 118, 176, 22, 200, -1.0, 5, both=False).leaf(x + 100, 50, 44, 14, -30, False).leaf(x + 40, 44, 40, 13, 205, False)
    return pearl(s)


def crest():
    """Over the mirror of a screen, H1549: a shield in the middle and two rosettes a side in one long scroll."""
    W, H = 1420, 218
    s = ground(W, H, 1.2, 4)
    c = W / 2
    v = Vine(s, c)
    a = np.linspace(0, 2 * math.pi, 40)
    v.line(np.stack([c + 38 * np.cos(a), 108 + 56 * np.sin(a)], 1), 6, False).line(np.stack([c + 16 * np.cos(a), 108 + 28 * np.sin(a)], 1), 6, False)
    v.line([[c, 196], [c - 48, 206], [c - 84, 176], [c - 74, 130], [c - 92, 92], [c - 70, 44], [c, 18]], [8, 10, 9, 7, 8, 9, 7])
    v.line([[c - 84, 176], [c - 130, 196], [c - 176, 176], [c - 210, 120]], [9, 9, 8, 6]).leaf(c - 150, 70, 74, 24, 200).leaf(c - 104, 60, 74, 24, 230).leaf(c - 120, 120, 60, 20, 150)
    for x in (c - 290, c - 600):
        v.curl(x, 114, 72, 20, 1.4, 7.5, end=.45, bud=False).flower(x, 114, 38 if x > c - 400 else 32, 6)
    v.line([[c - 362, 114], [c - 372, 70], [c - 400, 40], [c - 450, 34], [c - 500, 60], [c - 530, 100]], [7, 10, 10, 9, 8, 6])
    v.leaf(c - 400, 44, 76, 24, 110).leaf(c - 430, 40, 72, 22, 150).leaf(c - 390, 60, 72, 21, 80).leaf(c - 470, 50, 60, 18, 90)
    v.curl(c - 214, 186, 18, 0, 1.1, 5).curl(c - 500, 184, 20, 180, -1.1, 5).leaf(c - 660, 60, 48, 15, 200).leaf(c - 664, 160, 44, 14, 120)
    return pearl(s)


def shell():
    W, H = 176, 200
    s = ground(W, H, 1, 5)
    v = Vine(s, W / 2)
    v.fan(88, 66, 116, 21, 9, 190)
    v.curl(46, 40, 24, 90, -1.2, 6).line([[88, 58], [66, 50], [52, 66]], [6, 6, 5]).dot(88, 58, 10, False)
    return pearl(s)


def dentils(W, H, step, seed, lean=.0):
    """Blocks of light and dark wood along a moulding. H1548: the light ones .046 broad every .092."""
    s = ground(W, H, 1.0, seed)
    for i in range(-1, int(W / step) + 2):
        x = i * step
        s.poly([(x, 4), (x + step / 2, 4), (x + step / 2 + lean, H - 4), (x + lean, H - 4)], FLAT, mode='max', level=0, mat=PEARL)
    return pearl(s)


def edge():
    """The narrow upright strip on the corner posts of the block: small leaves on a wavy stem."""
    W, H = 58, 1300
    s = ground(W, H, 1.0, 7)
    v = Vine(s)
    y = np.linspace(6, H - 6, 260)
    v.line(np.stack([W / 2 + 9 * np.sin(y / 100 * 2 * math.pi), y], 1), 3, False)
    for i in range(25):
        k = 1 if i % 2 else -1
        q = 26 + i * 50
        v.curl(W / 2 + k * 6, q, 13, 90, k * 1.0, 3.2, both=False).leaf(W / 2 - k * 4, q + 6, 26, 9, 90 + k * 50, False)
    return pearl(s)


def carving(W, H, seed):
    """The carved band under the windows: strapwork and leaves about a round boss, all of one wood."""
    s = ground(W, H, 1, seed, WOOD)
    s.rect(0, 0, W, H, prof(('flat', 6, 0), ('ogee', 6, -5)), mat=WOOD)
    base = s.level(W / 2, H / 2)
    s.on(base)
    c = W / 2
    v = Vine(s, c, WOOD, carved=True)
    v.p = lambda r: dome(r, 5.5) + base
    v.flower(c, H / 2, 32, 6, both=False)
    a = np.linspace(0, 2 * math.pi, 40)
    v.line(np.stack([c + 48 * np.cos(a), H / 2 + 50 * np.sin(a)], 1), 5, False)
    n = max(1, int((W / 2 - 70) / 118))
    for i in range(n):
        x = c - 60 - (i + .5) * (W / 2 - 74) / n
        k = 1 if i % 2 else -1
        v.curl(x, H / 2 + k * 14, 46, 90 * k, k * 1.35, 6.5).leaf(x + 50, H / 2 - k * 30, 60, 20, 180 + k * 30).leaf(x - 20, H / 2 - k * 46, 52, 17, 180 - k * 24).leaf(x + 30, H / 2 + k * 40, 44, 15, 60 * k)
        v.flower(x, H / 2 + k * 14, 15, 5)
    s.soil(.25, streak=0)
    s.tone *= 1 + .08 * s.noise(200, 7)
    return s


def drop():
    """Beside a screen mirror: three bunches of fruit on a ribbon with bows. Pictures of the one that was sold
    show poppy heads, cones, berries and ribbed leaves standing well out: drawn 9 mm high at most, for they
    stand 30 or more. H1549 has them from .30 under the head of the field down 1.15."""
    W, H = 170, 1230
    s = ground(W, H, 1.3, 10, WOOD)
    c = W / 2
    s.path([[c, 40], [c, H - 20]], 3.5, dome(3.5, 2.5), mat=WOOD)
    bunch = ((1010, 1.0), (640, 1.0), (270, .95))
    for y, k in bunch:
        s.bow(c, y + 176 * k, 104, 5, mat=WOOD)
        for i in range(9):
            a = math.radians(200 + i * 17.5 + 0)
            s.leaf(c, y + 96 * k, 92 * k, 30 * k, math.pi / 2 + (i - 4) * .56, h=5, bend=.1 * (i - 4) / 4, mat=WOOD)
        for i in range(8):
            s.leaf(c, y - 20 * k, 98 * k, 30 * k, -math.pi / 2 + (i - 3.5) * .55, h=5.5, mat=WOOD)
        for dx, dy, r, h in ((-32, 34, 26, 9), (30, 40, 22, 9), (2, -6, 32, 9), (-34, -30, 21, 8), (36, -26, 23, 8), (0, -74, 22, 8), (-14, 76, 17, 7), (16, 82, 14, 7), (-52, 4, 12, 6), (54, 8, 12, 6), (-24, -66, 11, 6), (26, -64, 11, 6)):
            s.disc(c + dx * k, y + dy * k, r * k, dome(r * k, h), ry=r * k * 1.12, turn=.3 * dx / 30, mode='max', level=4, mat=WOOD)
            if r > 20:
                for j in range(-2, 3):
                    t = np.linspace(-1, 1, 9)
                    s.path(np.stack([c + dx * k + j * r * .34 * k * np.sqrt(np.maximum(0, 1 - t * t * .9)), y + dy * k + t * r * .92 * k], 1), 1.3, prof(('cavetto', 1.3, -1.4)))
                s.disc(c + dx * k, y + dy * k + r * .8 * k, 5, dome(5, 3), mat=WOOD)
    s.husk(c, 150, 120, 56, 3, h=5, mat=WOOD)
    s.soil(.45, streak=0)
    s.tone *= 1 + .08 * s.noise(9, 220)
    return s


def grille():
    """Pierced brass along the foot of the block, H1548; the sale of 1935 calls it pipe covering."""
    W, H = 480, 140
    s = ground(W, H, 1.2, 12, BRASS)
    s.rect(6, 6, W - 6, H - 6, prof(('ovolo', 3, 2)), mat=BRASS)
    for i in range(12):
        x = 20 + i * 40
        for y in (H / 2 + 30, H / 2 - 30):
            s.rect(x - 11, y - 24, x + 11, y + 24, prof(('fillet', .8, -4)), r=10, mat=HOLE)
        s.disc(x + 20, H / 2, 8, prof(('fillet', .8, -4)), mat=HOLE)
        for y in (18, H - 18):
            s.disc(x + 20, y, 5, prof(('fillet', .8, -4)), mat=HOLE)
    return s.soil(.35, streak=0)


# --- glass ------------------------------------------------------------------
LEAD, CLEAR, ROUND, EYE, AMBER, PALE, SKY, CLOUD, SEA, DEEP, SKIN, HAIR, WHITE, GOLD, ROBE, FOLD, GREEN, LAWN, SAIL, HULL, ROSE, BLUE, DUSK, STONE = range(24)
g = lambda r, gr, b, rough=.22: dict(colour=(r, gr, b), rough=rough)
GLASS = [g(.012, .012, .012, .5), g(.80, .80, .70), g(.84, .83, .72), g(.62, .62, .50), g(.78, .55, .20), g(.80, .74, .54), g(.52, .62, .66), g(.78, .78, .72), g(.22, .38, .40), g(.07, .14, .17),
         g(.74, .52, .36), g(.20, .10, .045), g(.86, .83, .74), g(.72, .47, .13), g(.70, .63, .46), g(.38, .31, .20), g(.20, .31, .13), g(.40, .46, .20), g(.86, .82, .68), g(.20, .105, .05), g(.60, .22, .17), g(.18, .27, .46), g(.10, .12, .14), g(.46, .42, .34)]
CUT = prof(('fillet', .5, .01))


def came(s, pts, r=2.6):
    return s.path(np.asarray(pts, float), r, dome(r, 1.6), mode='max', level=0, mat=LEAD)


def shape(s, pts, mat, line=None):
    """A piece of painted glass; `line` draws its edge, lead or paint."""
    s.poly(pts, CUT, mat=mat)
    if line:
        came(s, list(pts) + [pts[0]], line)
    return s


def smooth(pts, n=6):
    """A soft line through the points."""
    p = np.asarray(pts, float)
    q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for i in range(1, len(q) - 2):
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(.5 * (2 * q[i] + (q[i + 1] - q[i - 1]) * t + (2 * q[i - 1] - 5 * q[i] + 4 * q[i + 1] - q[i + 2]) * t * t + (3 * q[i] - q[i - 1] - 3 * q[i + 1] + q[i + 2]) * t ** 3))
    return np.array(out + [p[-1]])


def bullseyes(s, pts, r):
    """Round panes of blown glass, each with its eye, set in lead."""
    for x, y in pts:
        s.disc(x, y, r, CUT, mat=ROUND)
        for q, h in ((.78, .5), (.52, .4)):
            s.path([[x + r * q * math.cos(a), y + r * q * math.sin(a)] for a in np.linspace(0, 2 * math.pi, 24)], 1.4, dome(1.4, h))
        s.disc(x, y, r * .26, dome(r * .26, 1.2), mat=EYE)
        came(s, [[x + r * math.cos(a), y + r * math.sin(a)] for a in np.linspace(0, 2 * math.pi, 30)], 2.2)


def glaze(s):
    """Streaks and seeds of old glass, and a soft uneven tone; lead stays as it is."""
    on = s.M != LEAD
    s.tone *= np.where(on, 1 + .11 * s.noise(60, 25, octaves=3) + .05 * s.noise(9), 1)
    s.H += np.where(on, .10 * s.noise(26, 60, octaves=2), 0).astype(np.float32)
    return s


W0, H0, X0, Y0, X1, Y1 = 830, 1380, 138, 118, 692, 1262   # a figure window: whole, and its middle picture


def border(s):
    """The frame of round panes about the picture, H1548: seven to each half height, .088 across."""
    s.rect(0, 0, W0, H0, CUT, mat=PALE)
    r = 43
    side = [H0 / 2 + (i + .5) * 95 for i in range(7)]
    for x in (r + 8, W0 - r - 8):
        bullseyes(s, [(x, y) for y in side] + [(x, H0 - y) for y in side], r)
    for y in (r + 10, H0 - r - 10):
        bullseyes(s, [(W0 / 2 + e * (62 + i * 92), y) for e in (-1, 1) for i in range(3)], r)
    for x in (2 * r + 18, W0 - 2 * r - 18):
        came(s, [[x, 0], [x, H0]])
    # Inside the wood of the inner frame: a rim of small clear panes and a line of amber.
    s.rect(X0, Y0, X1, Y1, CUT, mat=CLEAR)
    s.rect(X0 + 26, Y0 + 26, X1 - 26, Y1 - 26, CUT, mat=AMBER)
    s.rect(X0 + 40, Y0 + 40, X1 - 40, Y1 - 40, CUT, mat=PALE)
    for i in range(1, 12):
        y = Y0 + i * (Y1 - Y0) / 12
        came(s, [[X0, y], [X0 + 26, y]], 2)
        came(s, [[X1 - 26, y], [X1, y]], 2)
    for i in range(1, 6):
        x = X0 + i * (X1 - X0) / 6
        came(s, [[x, Y0], [x, Y0 + 26]], 2)
        came(s, [[x, Y1 - 26], [x, Y1]], 2)
    for d in (26, 40):
        came(s, [[X0 + d, Y0 + d], [X1 - d, Y0 + d], [X1 - d, Y1 - d], [X0 + d, Y1 - d], [X0 + d, Y0 + d]], 2.4)
    return X0 + 40, Y0 + 40, X1 - 40, Y1 - 40


def bars(s, ys, a, b):
    for y in ys:
        came(s, [[a, y], [b, y]], 3.2)


def sky(s, a, b, c, d, low):
    """Evening clouds in long flat pieces."""
    s.rect(a, low, c, d, CUT, mat=SKY)
    for k in range(5):
        y = low + (k + .6) * (d - low) / 5
        p = smooth([[a, y], [a + (c - a) * .3, y + 24 * (-1) ** k], [a + (c - a) * .62, y - 6], [c, y + 18]])
        shape(s, np.vstack([p, [[c, y - 26], [a, y - 32]]]), CLOUD if k % 2 else PALE)
        came(s, p, 1.8)


def harper():
    """Woman with a harp, near window of the block to starboard (H1548): she stands turned to the left, head in
    profile, hair falling behind, a dark bodice over a pale robe that trails, the harp at her far shoulder."""
    s = Sheet(W0, H0, 1.3, over=3, seed=20, mat=PALE)
    a, b, c, d = border(s)
    sky(s, a, b, c, d, 640)
    shape(s, [(a, 640), (c, 660), (c, 480), (a, 470)], SEA)
    for y in (520, 560, 604):
        s.path(smooth([[a, y], [a + 130, y + 14], [a + 280, y - 6], [c, y + 8]]), 4, CUT, mat=CLOUD)
    shape(s, [(a, b), (c, b), (c, 486), (560, 470), (420, 430), (a, 476)], LAWN)
    for i in range(70):
        x, y = rng.uniform(a + 8, c - 8), rng.uniform(b + 8, 440)
        s.leaf(x, y, rng.uniform(20, 44), 10, rng.uniform(.6, 2.5), h=.02, vein=False, mat=GREEN if i % 3 else DUSK)
    # Harp: post, neck and strings, behind her to the right.
    shape(s, smooth([[520, 1000], [548, 1010], [560, 960], [566, 800], [552, 690], [530, 700], [540, 800], [534, 950], [520, 1000]]), GOLD, 1.8)
    shape(s, smooth([[600, 1060], [626, 1050], [628, 940], [600, 830], [560, 730], [540, 742], [580, 850], [604, 950], [600, 1060]]), GOLD, 1.8)
    for i in range(6):
        s.path([[545 + i * 8, 990 + i * 8], [556 + i * 5, 740 + i * 24]], 1.1, CUT, mat=LEAD)
    # Robe, from the shoulders to the train at the right foot.
    robe = smooth([[404, 990], [352, 950], [312, 860], [300, 770], [330, 742], [372, 760], [378, 640], [366, 470], [352, 320], [318, 214], [330, 190], [430, 176], [540, 182], [596, 206], [574, 300], [566, 470], [572, 640], [560, 760], [590, 820], [600, 880], [560, 930], [500, 960], [470, 1000], [404, 990]])
    shape(s, robe, ROBE, 2.6)
    for q in ([[400, 720], [398, 520], [390, 330], [372, 210]], [[440, 730], [446, 520], [436, 340], [424, 196]], [[486, 720], [496, 520], [498, 330], [512, 196]], [[530, 700], [540, 520], [546, 330], [566, 214]], [[420, 760], [470, 700], [540, 690]]):
        s.path(smooth(q), np.linspace(3, 9, len(smooth(q))), CUT, mat=FOLD)
    came(s, smooth([[470, 640], [452, 420], [396, 300], [330, 208]]), 2.6)
    came(s, smooth([[500, 600], [508, 420], [540, 300], [566, 330]]), 2.6)
    shape(s, smooth([[430, 988], [474, 1004], [500, 950], [496, 880], [474, 820], [440, 800], [418, 850], [424, 920], [430, 988]]), BLUE, 2.4)
    shape(s, smooth([[404, 980], [340, 920], [318, 830], [336, 770], [396, 790], [452, 800], [520, 806], [552, 820], [548, 846], [470, 838], [400, 840], [410, 920], [404, 980]]), WHITE, 2.4)
    shape(s, smooth([[520, 800], [560, 806], [572, 826], [556, 846], [520, 842], [520, 800]]), SKIN, 1.6)
    shape(s, smooth([[430, 1000], [424, 1040], [452, 1056], [476, 1010], [462, 986], [430, 1000]]), SKIN)
    # Head: face to the left, hair gathered with a fillet.
    shape(s, smooth([[452, 1034], [424, 1036], [410, 1056], [404, 1078], [392, 1090], [404, 1100], [408, 1126], [434, 1142], [470, 1130], [476, 1070], [452, 1034]]), SKIN, 1.6)
    shape(s, smooth([[414, 1132], [430, 1160], [474, 1164], [508, 1134], [516, 1080], [504, 1020], [512, 950], [490, 920], [474, 976], [468, 1040], [474, 1090], [452, 1124], [414, 1132]]), HAIR, 1.6)
    s.path([[416, 1138], [468, 1136], [508, 1104]], 4, CUT, mat=GOLD)
    s.path([[414, 1096], [428, 1100]], 2, CUT, mat=HAIR)
    s.disc(422, 1090, 3, CUT, mat=HAIR)
    s.path([[402, 1064], [416, 1066]], 1.8, CUT, mat=ROSE)
    shape(s, [(360, 196), (330, 176), (400, 172), (396, 196)], SKIN, 1.6)
    bars(s, (508, 884), a, c)
    return glaze(s)


def dancer():
    """Woman with both arms raised to her hair, after face of the block to starboard (H1549): a short belted
    dress with a dark band over the hips, bare legs in step, night behind her."""
    s = Sheet(W0, H0, 1.3, over=3, seed=21, mat=PALE)
    a, b, c, d = border(s)
    sky(s, a, b, c, d, 820)
    shape(s, [(a, b + 90), (c, b + 90), (c, 830), (a, 830)], DEEP)
    for y in (400, 500, 610, 720):
        s.path(smooth([[a, y], [a + 120, y + 18], [a + 300, y - 10], [c, y + 14]]), 3.5, CUT, mat=SEA)
    shape(s, [(a, b), (c, b), (c, b + 104), (a + 200, b + 84), (a, b + 110)], STONE, 2.2)
    # Legs.
    shape(s, smooth([[372, 520], [352, 420], [326, 320], [330, 250], [306, 212], [350, 200], [366, 250], [372, 320], [404, 430], [424, 520], [372, 520]]), SKIN, 2)
    shape(s, smooth([[424, 520], [448, 420], [452, 330], [470, 250], [462, 200], [510, 192], [500, 260], [492, 340], [494, 430], [484, 520], [424, 520]]), SKIN, 2)
    dress = smooth([[366, 960], [350, 900], [362, 820], [344, 720], [318, 600], [312, 510], [380, 492], [440, 506], [500, 488], [540, 508], [526, 610], [500, 720], [486, 820], [496, 900], [476, 960], [420, 978], [366, 960]])
    shape(s, dress, ROBE, 2.4)
    for q in ([[392, 800], [380, 660], [350, 520]], [[420, 800], [420, 660], [414, 506]], [[450, 800], [462, 660], [484, 500]]):
        s.path(smooth(q), np.linspace(2.5, 8, len(smooth(q))), CUT, mat=FOLD)
    shape(s, smooth([[348, 740], [424, 720], [500, 744], [506, 690], [424, 668], [340, 690], [348, 740]]), ROSE, 2)
    shape(s, smooth([[362, 828], [424, 816], [488, 830], [488, 806], [424, 792], [360, 804], [362, 828]]), GOLD, 1.8)
    # Head, bent a little, and the arms that hold up her hair.
    shape(s, smooth([[398, 970], [402, 1010], [384, 1040], [390, 1086], [424, 1104], [456, 1084], [460, 1040], [440, 1008], [446, 970], [398, 970]]), SKIN, 1.8)
    shape(s, smooth([[378, 1040], [366, 1090], [392, 1136], [440, 1142], [478, 1106], [480, 1040], [462, 1000], [458, 1050], [446, 1086], [420, 1094], [394, 1080], [378, 1040]]), HAIR, 1.8)
    shape(s, smooth([[366, 950], [312, 960], [262, 1000], [280, 1040], [340, 1090], [372, 1116], [386, 1092], [340, 1040], [318, 1010], [372, 986], [366, 950]]), SKIN, 1.8)
    shape(s, smooth([[476, 950], [530, 958], [584, 1000], [566, 1040], [512, 1090], [482, 1118], [466, 1092], [508, 1040], [530, 1010], [474, 984], [476, 950]]), SKIN, 1.8)
    s.disc(410, 1054, 2.6, CUT, mat=HAIR)
    s.disc(436, 1054, 2.6, CUT, mat=HAIR)
    s.path([[416, 1024], [430, 1024]], 1.8, CUT, mat=ROSE)
    shape(s, smooth([[498, 900], [540, 840], [560, 720], [590, 620], [560, 600], [530, 700], [510, 800], [498, 900]]), WHITE, 2)
    bars(s, (486, 850), a, c)
    return glaze(s)


def grove():
    """The outer window of the after face to port (H1549): leaves and branches over the whole of it, darker at the
    head, a pale seated or bending figure low down. Who it is cannot be read; the figure is a guess at the mass."""
    s = Sheet(W0, H0, 1.3, over=3, seed=22, mat=PALE)
    a, b, c, d = border(s)
    sky(s, a, b, c, d, 520)
    shape(s, [(a, b), (c, b), (c, 540), (a + 260, 500), (a, 560)], LAWN)
    for q, r in (([[260, b], [280, 500], [250, 760], [310, 980], [280, d]], 16), ([[270, 700], [380, 860], [520, 930], [c, 1010]], 9), ([[290, 960], [400, 1060], [470, d]], 8), ([[600, b], [586, 420], [622, 640], [600, 860]], 11)):
        p = smooth(q)
        s.path(p, r, CUT, mat=HULL)
        came(s, p + [r, 0], 1.6)
    for i in range(330):
        x, y = rng.uniform(a + 6, c - 40), d - abs(rng.normal(0, 250)) - 20
        if y > 480:
            s.leaf(x, y, rng.uniform(26, 52), 15, rng.uniform(-2.6, .4), h=.02, vein=False, mat=(GREEN, GREEN, LAWN, DUSK, GOLD)[i % 5])
    shape(s, smooth([[400, 250], [360, 360], [380, 470], [430, 560], [500, 560], [540, 460], [580, 330], [600, 230], [500, 210], [400, 250]]), WHITE, 2.4)
    shape(s, smooth([[430, 560], [400, 620], [440, 670], [490, 650], [494, 590], [470, 556], [430, 560]]), SKIN, 1.8)
    shape(s, smooth([[404, 640], [430, 690], [490, 690], [510, 630], [490, 590], [480, 650], [440, 666], [404, 640]]), HAIR, 1.8)
    for q in ([[430, 520], [420, 400], [430, 260]], [[480, 520], [500, 400], [520, 250]]):
        s.path(smooth(q), 5, CUT, mat=FOLD)
    for i in range(50):
        s.leaf(rng.uniform(a + 6, c - 30), rng.uniform(b + 8, 330), rng.uniform(20, 46), 11, rng.uniform(.7, 2.4), h=.02, vein=False, mat=GREEN if i % 2 else DUSK)
    bars(s, (500, 880), a, c)
    return glaze(s)


GW, GH, RISE = 1800, 1700, 330    # a great window, and the rise of its head over the straight sides


def ship(kind):
    """The great windows with a ship in a round, H1549. Round it a ground of pale scrolls and roundels. The one of
    the after face is a two-master of the sixteenth century under square sails that goes to the left, on her
    quarter; a name stands under her that cannot be read, so none is written. Of the one to starboard only sail
    and mast can be told: drawn as a ship of the line going to the right (inferred)."""
    s = Sheet(GW, GH, 2.12, over=3, seed=30 + kind, mat=PALE)
    c, m, R = GW / 2, 880, 545
    # Ground: scrolls of white and amber glass between roundels.
    v = Vine(s, c, AMBER)
    v.p = lambda r: CUT
    for x, y, r, k in ((150, 300, 88, 1), (420, 190, 80, -1), (690, 170, 74, 1), (140, 640, 78, -1), (120, 960, 74, 1), (160, 1250, 82, -1), (420, 1420, 74, 1), (680, 1520, 60, -1)):
        v.mat = AMBER
        v.curl(x, y, r, 90, k * 1.4, 12, end=.3)
        v.mat = GREEN
        v.leaf(x + 60, y - 70, 84, 26, 40 * k).leaf(x - 50, y + 70, 74, 22, 120)
        v.mat = ROSE
        v.flower(x, y, 26, 5)
    x = c - 47.3 - 94.6 * np.arange(9)
    bullseyes(s, [(q, 52) for q in np.concatenate([x, GW - x])], 42)
    y = np.arange(146, 1300, 94)
    bullseyes(s, [(48, q) for q in y] + [(GW - 48, q) for q in y], 42)
    rad = (c * c + RISE * RISE) / (2 * RISE)
    for i in range(-9, 10):
        a = i * 97 / (rad - 50)
        bullseyes(s, [(c + (rad - 52) * math.sin(a), GH - rad + (rad - 52) * math.cos(a))], 42)
    for q in (330, 620):
        came(s, [[96, q], [GW - 96, q]], 3)
    for q in (1140, 1330):
        came(s, [[96, q], [GW - 96, q]], 3)
    for x in (360, GW - 360):
        came(s, [[x, 96], [x, 1500]], 3)
    # The round.
    ring = np.linspace(0, 2 * math.pi, 120)
    s.disc(c, m, R, CUT, mat=SKY)
    inside = lambda pts: np.array([(c + (x - c) * min(1, (R - 3) / max(1, math.hypot(x - c, y - m))), m + (y - m) * min(1, (R - 3) / max(1, math.hypot(x - c, y - m)))) for x, y in pts])
    for k in range(6):
        y = m + 60 + k * 74
        w = math.sqrt(max(0, R * R - (y - m) ** 2)) - 6
        p = smooth([[c - w, y], [c - w * .4, y + 26 * (-1) ** k], [c + w * .3, y - 8], [c + w, y + 14]])
        shape(s, inside(np.vstack([p, [[c + w * .9, y - 30], [c - w * .9, y - 36]]])), CLOUD if k % 2 else PALE)
        came(s, inside(p), 2.2)
    sea = [(c + R * math.cos(t), m + R * math.sin(t)) for t in np.linspace(math.pi + .23, 2 * math.pi - .23, 50)]
    shape(s, inside(sea), SEA, 2.6)
    for k in range(9):
        y = m - 170 - k * 40
        w = math.sqrt(max(0, R * R - (y - m) ** 2)) - 10
        t = np.linspace(-1, 1, 40)
        s.path(np.stack([c + w * t, y + 13 * np.abs(np.sin(t * 9 + k * 1.3))], 1), 6, CUT, mat=(CLOUD, DEEP, CLEAR)[k % 3])
    e = 1 if kind == 0 else -1        # which way she goes
    P = lambda pts: [(c + e * x, m + y) for x, y in pts]
    # Hull with high castle aft, beak forward; masts, yards, sails, pennants.
    shape(s, smooth(P([[-330, -90], [-290, -176], [-170, -214], [60, -222], [230, -200], [300, -130], [330, 20], [232, 14], [206, -60], [60, -96], [-120, -100], [-200, -40], [-262, -44], [-330, -90]]), 4), HULL, 2.6)
    for y in (-126, -160):
        s.path(smooth(P([[-280, y + 10], [-100, y - 8], [120, y - 4], [292, y + 22]])), 6, CUT, mat=GOLD)
    for i in range(6):
        q = P([[-150 + i * 62, -142]])[0]
        s.rect(q[0] - 9, q[1] - 9, q[0] + 9, q[1] + 9, CUT, mat=LEAD)
    for x, top in ((-110, 410), (110, 330), (240, 210)):
        s.path(P([[x, -100], [x, top]]), 6, CUT, mat=HULL)
        flag = smooth(P([[x, top], [x - 60, top + 14], [x - 130, top - 8], [x - 60, top - 18], [x, top - 26]]))
        shape(s, inside(flag), ROSE, 1.6)
    for x, y, w, h in ((-110, 60, 250, 210), (-110, 296, 150, 84), (110, 40, 210, 180), (110, 236, 130, 70)):
        shape(s, smooth(P([[x - w / 2, y + h / 2], [x + w / 2, y + h / 2], [x + w * .58, y], [x + w * .46, y - h / 2], [x, y - h * .38], [x - w * .46, y - h / 2], [x - w * .42, y], [x - w / 2, y + h / 2]]), 4), SAIL, 2.6)
        s.path(P([[x - w * .56, y + h / 2], [x + w * .56, y + h / 2]]), 5, CUT, mat=HULL)
        for k in (-.2, .12):
            s.path(smooth(P([[x + k * w, y + h * .44], [x + k * w + 14, y], [x + k * w, y - h * .38]])), 2.4, CUT, mat=STONE)
        if h > 150 and kind == 0:
            s.path(P([[x, y + h * .3], [x, y - h * .2]]), 7, CUT, mat=ROSE)
            s.path(P([[x - 34, y + h * .1], [x + 34, y + h * .1]]), 7, CUT, mat=ROSE)
    shape(s, P([[246, 190], [246, 20], [344, 44]]), SAIL, 2.2)
    s.path(P([[-250, -60], [-420, 60]]), 6, CUT, mat=HULL)
    for q in ([[-420, 60], [-110, 380]], [[-300, -70], [-110, 200]], [[110, 300], [300, -30]], [[-110, 390], [110, 310]]):
        came(s, P(q), 1.4)
    for y in (-190, 0, 196, 380):
        w = math.sqrt(R * R - y * y)
        came(s, [[c - w, m + y], [c + w, m + y]], 2.6)
    came(s, np.stack([c + R * np.cos(ring), m + R * np.sin(ring)], 1), 4)
    # What lies over the arch stays plain: the wood covers it.
    return glaze(s)


def fan():
    """Half of the head over a figure window, H1548: roundels along the arch, and about the middle a half round of
    scrolls in clear and amber. Mirrored in the room."""
    W, H = 380, 380
    s = Sheet(W, H, 1.6, over=4, seed=40, mat=CLEAR)
    for i in range(5):
        a = math.radians(9 + i * 20.2)
        bullseyes(s, [(326 * math.cos(a), 326 * math.sin(a))], 50)
    for r, w in ((268, 3), (232, 3)):
        came(s, [[r * math.cos(a), r * math.sin(a)] for a in np.linspace(0, math.pi / 2, 40)], w)
    s.path([[250 * math.cos(a), 250 * math.sin(a)] for a in np.linspace(0, math.pi / 2, 40)], 15, CUT, mat=AMBER)
    for a in np.linspace(0, math.pi / 2, 7):
        came(s, [[233 * math.cos(a), 233 * math.sin(a)], [267 * math.cos(a), 267 * math.sin(a)]], 2)
    for x, y, r, a0, t in ((128, 84, 62, 200, -1.3), (54, 150, 48, -60, 1.2), (180, 40, 34, 180, 1.1)):
        q = np.linspace(0, 1, 34)
        a = math.radians(a0) + q * t * 2 * math.pi
        k = r * (1 - .7 * q)
        p = np.stack([x + k * np.cos(a), y + k * np.sin(a)], 1)
        s.path(p, 11, CUT, mat=GOLD)
        came(s, p, 2.4)
    s.leaf(0, 20, 190, 60, math.pi / 2, h=.02, vein=False, mat=AMBER)
    came(s, smooth([[0, 0], [30, 90], [22, 160], [0, 212]]), 2.4)
    s.leaf(20, 10, 120, 40, .9, h=.02, vein=False, mat=PALE)
    came(s, [[0, 8], [380, 8]], 5)
    return glaze(s)


def lunette():
    """Half of a light over the bays, H1549: a low half oval in small panes. A light of that form lies on the
    wreck field, border of small round panes and scrolls about a middle oval, clear and pale amber (Titanic)."""
    W, H = 520, 320
    s = Sheet(W, H, 2.12, over=4, seed=41, mat=CLEAR)
    A = lambda k, a: [k * W * math.cos(a), k * H * math.sin(a)]
    for i in range(9):
        a = math.radians(5 + i * 10.6)
        bullseyes(s, [A(.91, a)], 27)
    for k in (.83,):
        came(s, [A(k, a) for a in np.linspace(0, math.pi / 2, 50)], 3)
    p = np.array([A(.79, a) for a in np.linspace(0, math.pi / 2, 50)])
    s.path(p, 9, CUT, mat=AMBER)
    came(s, [A(.755, a) for a in np.linspace(0, math.pi / 2, 50)], 2.4)
    for x, y, r, a0, t in ((250, 78, 58, 190, -1.25), (330, 52, 34, 0, 1.1), (160, 150, 44, -50, 1.2)):
        q = np.linspace(0, 1, 30)
        a = math.radians(a0) + q * t * 2 * math.pi
        k = r * (1 - .7 * q)
        p = np.stack([x + k * np.cos(a), y + k * np.sin(a)], 1)
        s.path(p, 9, CUT, mat=AMBER)
        came(s, p, 2.4)
    for k in (1, .72):
        came(s, [[96 * k * math.cos(a), 110 + 84 * k * math.sin(a)] for a in np.linspace(-math.pi / 2, math.pi / 2, 30)], 3)
    came(s, [[0, 6], [W, 6]], 5)
    return glaze(s)


def bay(top):
    """Leaded lights of the bay windows, both plates: above, a flat eight-sided field with a small ornament in a
    border with squares at the corners; below, a long six-sided shield in the middle of plain small panes."""
    W, H = 560, 340 if top else 1010
    s = Sheet(W, H, 3, over=4, seed=50 + top, mat=CLEAR)
    d = 46
    s.rect(0, 0, W, H, CUT, mat=PALE)
    s.rect(d, d, W - d, H - d, CUT, mat=CLEAR)
    came(s, [[d, d], [W - d, d], [W - d, H - d], [d, H - d], [d, d]], 3.4)
    for x in (0, W - d):
        for y in (0, H - d):
            s.rect(x, y, x + d, y + d, CUT, mat=AMBER)
    for i in range(1, 8):
        x = d + i * (W - 2 * d) / 8
        came(s, [[x, 0], [x, d]], 2.4)
        came(s, [[x, H - d], [x, H]], 2.4)
    n = max(2, round((H - 2 * d) / 62))
    for i in range(1, n):
        y = d + i * (H - 2 * d) / n
        came(s, [[0, y], [d, y]], 2.4)
        came(s, [[W - d, y], [W, y]], 2.4)
    if not top:
        for i in range(1, 9):
            y = d + i * (H - 2 * d) / 9
            came(s, [[d, y], [W - d, y]], 2.4)
        for x in (W * .36, W * .64):
            came(s, [[x, d], [x, H - d]], 2.4)
    c, m = W / 2, H / 2
    w, h, k = (170, 88, 52) if top else (142, 236, 96)
    p = [(c - w, m - h + k), (c - w + (k if top else w * .55), m - h), (c + w - (k if top else w * .55), m - h), (c + w, m - h + k), (c + w, m + h - k), (c + w - (k if top else w * .55), m + h), (c - w + (k if top else w * .55), m + h), (c - w, m + h - k)]
    shape(s, p, PALE, 3.6)
    q = [(c + (x - c) * .84, m + (y - m) * .88) for x, y in p]
    shape(s, q, AMBER if top else CLOUD, 2.6)
    v = Vine(s, c, GOLD)
    v.p = lambda r: CUT
    if top:
        v.curl(c - 70, m, 36, 0, 1.2, 7).leaf(c, m - 50, 100, 30, 90, False, 0)
    else:
        shape(s, [(c - 104, m - 120), (c + 104, m - 120), (c + 104, m - 20), (c - 104, m - 20)], SEA)
        for x, y in ((-20, 10), (40, -6)):
            shape(s, [(c + x - 34, m + y - 20), (c + x + 30, m + y - 20), (c + x, m + y + 88)], SAIL, 2)
        shape(s, [(c - 80, m - 14), (c + 84, m - 14), (c + 56, m - 48), (c - 58, m - 48)], HULL)
    return glaze(s)


# --- floor and cloth ----------------------------------------------------------
REPEAT = 553
RED, BUFF, INK, SEAM = range(4)
FLOOR = [dict(colour=(.150, .032, .024), rough=.40), dict(colour=(.30, .265, .20), rough=.38), dict(colour=(.030, .040, .066), rough=.40), dict(colour=(.05, .045, .04), rough=.6)]


def floor():
    """One repeat. The pattern stands on its corner: squares side by side, a flower of four lobes in each, dark on
    light in one row and light on dark in the next, with two bands between that pass over and under. Read on
    H1548 laid flat (tile.png). Repeat .585 there and .511 to .528 in H1549: the mean, .553."""
    s = Sheet(REPEAT, REPEAT, REPEAT / 1024, over=2, seed=80, mat=BUFF)
    R, q = REPEAT, REPEAT / 2
    none = prof(('fillet', .3, .0001))

    def square(x, y, half, mat):
        s.poly([(x - half, y), (x, y + half), (x + half, y), (x, y - half)], none, mat=mat)

    def flower(x, y, dark, light):
        # By the outline in tile.png, where half a diagonal is 234 pixels: four broad lobes toward the
        # corners, each of two rounds that meet in a point.
        k = q / 234
        s.disc(x, y, 76 * k, none, mat=dark)
        for a in range(4):
            t = a * math.pi / 2
            to = lambda u, w: (x + (u * math.cos(t) - w * math.sin(t)) * k, y + (u * math.sin(t) + w * math.cos(t)) * k)
            for e in (-1, 1):
                s.disc(*to(78, 27 * e), 37 * k, none, mat=dark)
            s.poly([to(*p) for p in ((60, -60), (104, -52), (146, 0), (104, 52), (60, 60))], none, mat=dark)
        for a in range(4):
            t = a * math.pi / 2
            to = lambda u, w: (x + (u * math.cos(t) - w * math.sin(t)) * k, y + (u * math.sin(t) + w * math.cos(t)) * k)
            s.poly([to(*p) for p in ((0, -8), (34, -31), (56, -27), (90, 0), (56, 27), (34, 31), (0, 8))], none, mat=light)
        s.disc(x, y, 27 * k, none, mat=dark)
    for i in range(-1, 3):
        for j in range(-1, 3):
            x, y = i * q, j * q
            if (i + j) % 2:
                continue
            odd = j % 2
            # The square: bands about it, then its field.
            square(x, y, q * 1.001, BUFF)
            square(x, y, q * (.92 if not odd else .77), INK if not odd else RED)
            if not odd:
                square(x, y, q * .78, BUFF)
            flower(x, y, *((RED, BUFF) if not odd else (BUFF, RED)))
    s.tone *= 1 + .04 * s.noise(38, octaves=2)
    return s


SAND, SPOT, CORE = range(3)
CLOTH = [dict(colour=(.36, .245, .105), rough=.88), dict(colour=(.040, .026, .017), rough=.9), dict(colour=(.20, .11, .042), rough=.9)]


def cloth():
    """Spotted like a leopard, H1549 near chairs: small dark broken rings, thick on a light ground."""
    s = Sheet(420, 420, 420 / 1024, over=2, seed=90, mat=SAND)
    r = np.random.default_rng(1549)
    pts = []
    for _ in range(9000):
        p = r.uniform(0, 420, 2)
        if all(min(abs(p[0] - q[0]), 420 - abs(p[0] - q[0])) ** 2 + min(abs(p[1] - q[1]), 420 - abs(p[1] - q[1])) ** 2 > 17.5 ** 2 for q in pts):
            pts.append(p)
    for p in pts:
        a0, big, n = r.uniform(0, 6.28), r.uniform(4.6, 7.4), r.integers(2, 4)
        shift = [(dx, dy) for dx in (-420, 0, 420) for dy in (-420, 0, 420) if -20 < p[0] + dx < 440 and -20 < p[1] + dy < 440]
        arcs = [(a0 + i * 2 * math.pi / n + r.uniform(-.2, .2), 2 * math.pi / n * r.uniform(.5, .8), r.uniform(1.5, 2.6)) for i in range(n)]
        for dx, dy in shift:
            s.disc(p[0] + dx, p[1] + dy, big * .7, prof(('fillet', .3, .0001)), mat=CORE)
            for a, l, w in arcs:
                s.path([[p[0] + dx + big * math.cos(a + l * t), p[1] + dy + big * .85 * math.sin(a + l * t)] for t in np.linspace(0, 1, 7)], w, prof(('fillet', .3, .0001)), mat=SPOT)
    # Pile: rows of fine tufts.
    X, Y = np.meshgrid(np.arange(s.H.shape[1]) * s.px, np.arange(s.H.shape[0]) * s.px)
    n = 210
    s.H += (.16 * np.sin(X * 2 * math.pi * n / 420) * np.sin(Y * 2 * math.pi * n / 420)).astype(np.float32)
    s.tone *= 1 + .08 * np.sin(X * 2 * math.pi * n / 420).astype(np.float32)
    return s


def main():
    look = '--look' in sys.argv
    wood = Plate('smokeInlay', 2048, WOODS[GROUND]['colour'], .34)
    wood.put('narrow', narrow(), WOODS, 0, 0)
    wood.put('strip', strip_(), WOODS, 430, 0)
    wood.put('frieze', frieze(), WOODS, 640, 0)
    wood.put('crest', crest(), WOODS, 640, 240)
    wood.put('band', carving(960, 170, 8), WOODS, 640, 440)
    wood.put('bandShort', carving(380, 170, 9), WOODS, 640, 640)
    wood.put('shell', shell(), WOODS, 1050, 640)
    wood.put('grille', grille(), WOODS, 1260, 640)
    wood.put('dentil', dentils(1104, 62, 92, 6, 12), WOODS, 640, 870)
    wood.put('dentilSmall', dentils(1104, 34, 46, 61), WOODS, 640, 960)
    wood.put('drop', drop(), WOODS, 640, 1030)
    wood.put('edge', edge(), WOODS, 1850, 0)
    glass = Plate('smokeGlass', 2048, GLASS[CLEAR]['colour'], .22)
    for i, f in enumerate((harper, dancer, grove)):
        glass.put(f.__name__, f(), GLASS, i * 656, 0)
    for k in (0, 1):
        glass.put('ship' + str(k), ship(k), GLASS, k * 868, 1084)
    glass.put('fan', fan(), GLASS, 1740, 1084)
    glass.put('lunette', lunette(), GLASS, 1740, 1340)
    glass.put('bayTop', bay(1), GLASS, 1740, 1510)
    glass.put('bayLow', bay(0), GLASS, 1740, 1650)
    tile, cover = Plate('smokeFloor', 1024), Plate('smokeCloth', 1024)
    for p, s, m in ((tile, floor(), FLOOR), (cover, cloth(), CLOTH)):
        q = s.maps(m, dark=0)
        p.c, p.nx, p.r, p.o, p.m = q['colour'], q['normal'][..., :2], q['rough'], q['occ'], q['metal']
        assert p.r.shape == (1024, 1024), p.r.shape
    for p in (wood, glass, tile, cover):
        p.save()
        if look:
            Image.fromarray((np.clip(p.c, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)).save(os.path.join(HERE, '..', 'out', 'smoke-walls', f'sheet-{p.name}.png'))
    with open(os.path.join(HERE, 'smoke_walls.json'), 'w') as f:
        json.dump(dict(repeat=REPEAT / 1000, great=dict(w=GW / 1000, h=GH / 1000, rise=RISE / 1000), inner=[X0 / W0, Y0 / H0, X1 / W0, Y1 / H0], at={**wood.at, **glass.at}), f, indent=1)


if __name__ == '__main__':
    main()
