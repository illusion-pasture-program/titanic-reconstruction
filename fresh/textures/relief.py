"""The trial of drawn relief: a stateroom door and a bolted door frame with the
pressed wall beside it. Layers for the palette ship/palette/relief.mjs, and
relief.json beside this file: every size in mm, and where each piece lies on
its layer. The modelled versions are built from the same sizes.

    python fresh/textures/relief.py            # the layers
    python fresh/textures/relief.py --look     # also relief-look-*.png in out/stage3

DOOR. H1728, Titanic B-58 (the museum's title says B 38), the entry door at the
left edge. Its left fifth is cut off by the picture and mirrored here. Width
from the plan, .72 in the opening. Read by proportion: a leaf of 2.02 m stands
319 pixels high, 1.58 mm to a quarter pixel. Depths cannot be read: inferred.
FRAME. H1598, Olympic, May 1911 (sister). Opening .78 wide: inferred, from it
1.806 mm to a pixel. Then the bolts stand 123 mm apart and 76 mm from the edge,
and are 1.3 in across the flats, the size for a 3/4 in bolt.
WALL. The far wall in H1598, scaled by its own door (sister). Rib depth inferred.
"""
import json
import math
import os
import sys
import time

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import numpy as np
from PIL import Image
from PIL.PngImagePlugin import PngInfo

from strokes import Sheet, dome, light, prof, tone
from texlib import N, OUT, remember

HERE = os.path.dirname(os.path.abspath(__file__))
G = 4                                            # pixels of margin round a piece
PAINT, LINE, BRASS, DARK, UNDER, RUBBER, BAND = range(7)
WHITE = (.70, .68, .61)                          # white enamel, warmth inferred
MATS = [dict(colour=WHITE, rough=.34), dict(colour=(.17, .105, .038), rough=.45), dict(colour=(.62, .42, .17), rough=.3, metal=1),
        dict(colour=(.010, .009, .008), rough=.9), dict(colour=(.40, .36, .29), rough=.7), dict(colour=(.02, .02, .021), rough=.6), dict(colour=(.50, .475, .41), rough=.4)]
STEEL = [dict(colour=(.52, .525, .50), rough=.33), dict(colour=(.17, .105, .038), rough=.45), dict(colour=(.62, .42, .17), rough=.3, metal=1),
         dict(colour=(.010, .009, .008), rough=.9), dict(colour=(.72, .72, .69), rough=.6), dict(colour=(.02, .02, .021), rough=.6), dict(colour=(.50, .475, .41), rough=.4)]

# --- sizes, mm --------------------------------------------------------------
DOOR = dict(w=700, h=2000, thick=44,
            upper=[85, 1006, 615, 1935], lower=[85, 158, 615, 830], mould=42, stand=4, sink=8,
            string=[158, 1061, 542, 1866], line=4, notch=30, spot=15,
            slats=[165, 198, 535, 768], n=8, lean=7, gap=2,
            band=[85, 879, 535, 958], wave=14, turn=37.5,
            lock=[540, 834, 690, 1004], case=[546, 880, 626, 958], plate=[622, 842, 680, 996], knob=[651, 919], button=[572, 919],
            bolt=[638, 1430], stop=[645, 55],
            grille=[150, 2099, 550, 2225], tablet=[[28, 2099, 135, 2225], [565, 2099, 672, 2225]])
FRAME = dict(w=1120, h=2120, a=170, b=950, top=1950, r=25, flats=33, head=19, end=6, rod=19,
             left=[[94, 1880 - 123 * k] for k in range(15)], right=[[1026, 1981 - 123 * k] for k in range(16)],
             over=[[x, 2035] for x in (22, 166, 222, 316, 419, 522, 621, 728, 836, 954)],
             strip=2056, screws=[[60 + 84 * k, 2076] for k in range(13)])
WALL = dict(pitch=350, h=2120, panel=[50, 178, 300, 1978], r=27, rib=24, up=8)


def mould(d):
    """Panel moulding: a line, a raised edge, a hollow, and a bead carved in
    short lengths, down to the field. 42 mm wide in the photograph."""
    return prof(('ovolo', 5, d['stand']), ('flat', 3, 0), ('cavetto', 14, -(d['stand'] + d['sink']) + 2), ('flat', 9, 0), ('fillet', 1, -2), ('flat', 10, 0))


def panel(s, box, d):
    x0, y0, x1, y1 = box
    s.panel(x0, y0, x1, y1, mould(d))
    s.bars(x0 - 3, y0 - 3, x1 + 3, y1 + 3, 2.4, .1, LINE)
    # The carved bead: dark lengths with a pale pearl between, 16 mm apart.
    i, r = 27, 3.4
    for a, b in (((x0 + i, y0 + i), (x1 - i, y0 + i)), ((x0 + i, y1 - i), (x1 - i, y1 - i)), ((x0 + i, y0 + i), (x0 + i, y1 - i)), ((x1 - i, y0 + i), (x1 - i, y1 - i))):
        l, turn = math.hypot(b[0] - a[0], b[1] - a[1]), math.atan2(b[1] - a[1], b[0] - a[0])
        n = round(l / 16)
        for k in range(n + 1):
            x, y = a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n
            s.disc(x, y, 2.6, dome(2.6, 2.2), mat=PAINT)
            if k < n:
                x, y = x + (b[0] - a[0]) / n / 2, y + (b[1] - a[1]) / n / 2
                s.disc(x, y, 5, dome(2.4, 2.4), ry=2.4, turn=turn, mat=LINE)


def door():
    d, s = DOOR, Sheet(700, 2000, .987, over=2, seed=58)
    panel(s, d['upper'], d)
    panel(s, d['lower'], d)
    s.string(*d['string'], d['line'], .12, LINE, d['notch'])
    a, b, c, e = d['string']
    for x in (a, c - d['spot']):                         # a dark square in the outer corner of each notch
        for y in (b, e - d['spot']):
            s.rect(x, y, x + d['spot'], y + d['spot'], prof(('fillet', .3, .1)), mat=LINE)
    x0, y0, x1, y1 = d['slats']
    s.rect(x0 - 5, y0 - 5, x1 + 5, y1 + 5, prof(('ovolo', 2, 2), ('flat', 1, 0)))
    s.louvre(x0, y0, x1, y1, d['n'], d['lean'], d['gap'], upright=True, back=-9, mat=PAINT, dark=BAND)      # painted behind too: grey in the photograph, not black
    # Band on the lock rail: a low running scroll on a darker ground.
    x0, y0, x1, y1 = d['band']
    s.rect(x0, y0, x1, y1, prof(('line', 1, -1)), mat=BAND)
    s.bars(x0, y0, x1, y1, 1.2, .1, LINE)
    m, x = (y0 + y1) / 2, np.linspace(x0 + 6, x1 - 6, 100)
    s.path(np.stack([x, m + d['wave'] * np.sin((x - x0) / d['turn'] * math.pi)], 1), 1.5, dome(1.5, 1.2), mat=PAINT)
    for k in range(int((x1 - x0) / d['turn'])):           # a leaf each side in every bend, and a berry
        x, up = x0 + (k + .5) * d['turn'], -1 if k % 2 else 1
        for q in (-1, 1):
            s.leaf(x + q * .5, m - up * 9, 17, 7, math.atan2(up * .64, q * .77), h=1.4, mat=PAINT)
        s.disc(x, m - up * 13, 4.5, dome(4.5, 1.8), mat=PAINT)
    x, y = d['bolt']
    s.disc(x, y, 9, prof(('ovolo', 2, 2), ('flat', 1, 0)), mat=LINE).disc(x, y, 5.5, dome(5.5, 5), mat=LINE)
    x, y = d['stop']
    s.disc(x, y, 21, prof(('ovolo', 4, 6), ('flat', 4, 0), ('fillet', 1, 6)), mat=RUBBER).disc(x, y, 5, prof(('fillet', 2, -3)), mat=BAND)
    s.wet(.7, .5)
    u, l = d['upper'], d['lower']
    s.brush(.018, across=[(85, 0, 615, l[1]), (85, l[3], 615, u[1]), (85, u[3], 615, 2000)])
    s.runs(5, [(u[0] + 40, u[2] - 40, u[3] - 24), (l[0] + 40, l[2] - 40, l[3] - 24)], h=.22, w=1.3)
    s.chips(.12, UNDER, only=[PAINT], where=np.arange(s.H.shape[0])[:, None] > s.H.shape[0] * .86)   # by shoes only: she was new
    s.soil(.30, dust=.05, streak=0).hands(640, 930, 55, dirt=.05).mottle(.018)
    return s


def lock():
    """Lock case, finger plate with shaped ends, knob and button, in brass.
    Drawn on a sheet of its own, finer, because the metal needs its own part."""
    d, s = DOOR, None
    X, Y, x1, y1 = d['lock']
    s = Sheet(x1 - X, y1 - Y, .6, over=3, seed=59, mat=PAINT)
    b = [v - (X, Y)[i % 2] for i, v in enumerate(d['case'])]
    s.rect(*b, prof(('ovolo', 1.5, 3), ('flat', 3, 0), ('line', 1, .8)), r=2, mat=BRASS)
    a = [v - (X, Y)[i % 2] for i, v in enumerate(d['plate'])]
    m = (a[0] + a[2]) / 2
    s.on(0)
    edge = prof(('ovolo', 1.5, 3), ('flat', 2.5, 0), ('line', .8, 1))
    s.rect(a[0] + 8, a[1] + 18, a[2] - 8, a[3] - 18, edge, mode='max', mat=BRASS)
    for y, k in ((a[1] + 18, -1), (a[3] - 18, 1)):
        s.disc(m, y, 28, edge, ry=15, mode='max', mat=BRASS)
        s.disc(m, y + k * 11, 9, edge, mode='max', mat=BRASS)
    for y in (a[1] + 9, a[3] - 9):
        s.screw(m, y, 3.2, sunk=True, mat=BRASS)
    for x, y in ((b[0] + 7, b[1] + 7), (b[0] + 7, b[3] - 7)):
        s.screw(x, y, 2.8, sunk=True, mat=BRASS)
    x, y = d['knob'][0] - X, d['knob'][1] - Y
    s.disc(x, y, 17, prof(('ovolo', 3, 4), ('flat', 3, 0)), mat=BRASS)
    s.disc(x, y, 24, dome(15, 26), ry=15, mode='max', level=10, turn=math.pi / 2, mat=BRASS)
    x, y = d['button'][0] - X, d['button'][1] - Y
    s.disc(x, y, 11, prof(('ovolo', 2, 2.5), ('flat', 1, 0)), mat=BRASS).disc(x, y, 9, dome(4, 7), ry=4, mat=BRASS)
    s.wet(.35, .5).soil(.55, streak=0).hands(d['knob'][0] - X, d['knob'][1] - Y, 25, dirt=0).mottle(.05, 25)
    return s


def grille():
    x0, y0, x1, y1 = DOOR['grille']
    s = Sheet(x1 - x0, y1 - y0, .987, over=3, seed=60)
    w, h = x1 - x0, y1 - y0
    s.rect(1, 1, w - 1, h - 1, prof(('ovolo', 2, 3)), r=2)
    s.grille(12, 14, w - 12, h - 14, 7, 16, rows=2, bar=7, depth=9, dark=DARK)
    for x in (7, w - 7):
        for y in (8, h - 8):
            s.screw(x, y, 3)
    return s.wet(.5).soil(.35, streak=0).mottle(.02)


def tablet():
    """Small square beside the grille: a rose with leaves and a drop, dark."""
    x0, y0, x1, y1 = DOOR['tablet'][0]
    w, h = x1 - x0, y1 - y0
    s = Sheet(w, h, .6, over=3, seed=61)
    s.rect(2, 2, w - 2, h - 2, prof(('fillet', 1, -1.5)))
    s.bars(5, 5, w - 5, h - 5, 2.2, .1, LINE)
    m = w / 2
    s.on(-1.5)
    for k in (-1, 1):
        s.leaf(m, h * .60, 34, 13, math.pi / 2 - k * 1.05, h=2.4, bend=.12 * k, mat=LINE)
        s.leaf(m, h * .60, 30, 11, -math.pi / 2 + k * .95, h=2.2, bend=-.12 * k, mat=LINE)
        s.rosette(m + k * 22, h * .76, 11, 5, 4, mat=LINE)
    s.rosette(m, h * .62, 15, 6, 6, mat=LINE)
    s.husk(m, h * .46, 34, 17, 3, h=2, mat=LINE)
    return s.wet(.35, .5).soil(.3, streak=0).mottle(.02)


def frame():
    f, s = FRAME, Sheet(1120, 2120, 1.05, over=2, seed=1598)
    # The hole is cut from the mesh. Its edge is rounded off here.
    s.rect(f['a'], -99, f['b'], f['top'], prof(('fillet', 1, -6)), r=f['r'], mat=DARK)
    s.rect(f['a'] - 6, -99, f['b'] + 6, f['top'] + 6, prof(('ovolo', 6, -4)), r=f['r'] + 6)
    s.rect(-20, f['strip'], 1140, 2140, prof(('ovolo', 1.2, 2)))
    for x, y in f['screws']:
        s.screw(x, y, 4.5, h=2.5)
    for k, (x, y) in enumerate(f['left'] + f['right'] + f['over']):      # turned as in trades/relief.mjs
        s.bolt(x, y, f['flats'], f['head'], f['end'], f['rod'], turn=k * .37 % (math.pi / 3))
    s.H += s.noise(220, octaves=2) * .5                  # plate is never quite flat
    s.wet(.8, .55).brush(.028).runs(16, [(20, 150, y) for y in range(300, 2000, 123)] + [(960, 1100, y) for y in range(300, 2000, 123)] + [(200, 900, 2018)])
    y, x = (s.h - (np.arange(s.H.shape[0]) + .5) * s.px)[:, None], ((np.arange(s.H.shape[1]) + .5) * s.px)[None]
    near = (x > f['a'] - 9) & (x < f['b'] + 9) & (y < f['top'] + 9)
    s.chips(.75, UNDER, only=[PAINT], where=near)         # knocked by what was carried through
    s.chips(.05, UNDER, only=[PAINT])
    s.soil(.5, dust=.12, streak=.25)
    blot = np.clip(s.noise(26, octaves=3) - .72, 0, 1) * .6  # the smudges of the photograph
    s.dirt = np.clip(s.dirt + blot, 0, 1)
    return s.mottle(.03, 90)


def wall():
    w, s = WALL, Sheet(350, 2120, 1.05, over=2, seed=1599)
    x0, y0, x1, y1 = w['panel']
    s.rect(x0, y0, x1, y1, prof(('ogee', w['rib'] / 2, w['up']), ('ogee', w['rib'] / 2, -w['up'])), r=w['r'])
    s.H += s.noise(170, octaves=2) * .35
    return s.wet(1).brush(.02).runs(3, [(80, 270, y0 + 60), (60, 290, 1200)], l=(20, 80)).soil(.35, dust=.10, streak=.2).mottle(.025, 90)


# --- layers ---------------------------------------------------------------------
class Layer:
    def __init__(self, name):
        self.name, self.at = name, {}
        self.colour, self.normal = np.full((N, N, 3), .3), np.tile([0., 0, 1], (N, N, 1))
        self.rough, self.metal, self.occ, self.height = np.full((N, N), .5), np.zeros((N, N)), np.ones((N, N)), np.zeros((N, N))

    def put(self, piece, m, px, box, col, row, turn=False):
        """Lays `box` (mm of the sheet the maps `m` are of) with its upper left
        corner at a pixel, with a margin of what lies round it."""
        H = m['height'].shape[0]
        x0, y0, x1, y1 = (int(round(v / px)) for v in box)
        rows, cols = np.clip(np.arange(H - y1 - G, H - y0 + G), 0, H - 1), np.clip(np.arange(x0 - G, x1 + G), 0, m['height'].shape[1] - 1)
        cut = {k: m[k][np.ix_(rows, cols)] for k in ('colour', 'normal', 'rough', 'metal', 'occ', 'height')}
        if turn:                                     # a quarter turn to the left
            cut = {k: np.rot90(v) for k, v in cut.items()}
            n = cut['normal']
            cut['normal'] = np.dstack([-n[..., 1], n[..., 0], n[..., 2]])
        h, w = cut['height'].shape
        assert row + h <= N and col + w <= N, f'{piece} does not fit on {self.name}: {col + w} x {row + h}'
        for k, v in cut.items():
            getattr(self, k)[row:row + h, col:col + w] = v
        self.at[piece] = dict(layer=self.name, box=list(box), turn=turn, u=[(col + G) / N, (col + w - G) / N], v=[1 - (row + h - G) / N, 1 - (row + G) / N])

    def save(self):
        # As app/sheets.ts reads it: occlusion in blue, metal in alpha, and a
        # word in the file that says so.
        says = PngInfo()
        says.add_text('maps', 'occlusion metal')
        for kind, planes in (('color', (self.colour, self.rough * .5)), ('normal', (self.normal[..., :2] * .5 + .5, self.occ, self.metal))):
            Image.fromarray((np.clip(np.dstack(planes), 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{self.name}.{kind}.png', pnginfo=says)
        remember({self.name: self.colour.mean((0, 1))})


def main():
    began = time.time()
    names, parts = {}, {}
    out = {'door': DOOR, 'frame': FRAME, 'wall': WALL, 'at': names}
    for f, mats in ((door, MATS), (lock, MATS), (grille, MATS), (tablet, MATS), (frame, STEEL), (wall, STEEL)):
        a = time.time()
        s = f()
        parts[f.__name__] = (s, s.maps(mats, dark=0), s.px * s.over)
        out.setdefault('strokes', {})[f.__name__] = s.strokes
        print(f'{f.__name__}: {s.strokes} strokes, {s.H.shape[1]} x {s.H.shape[0]}, {time.time() - a:.1f}s')

    def maps(k):
        return parts[k][1], parts[k][2]
    up, low, fr, wa = (Layer(n) for n in ('reliefDoorUp', 'reliefDoorLow', 'reliefFrame', 'reliefWall'))
    up.put('doorUp', *maps('door'), (0, 1000, 700, 2000), 0, 0)
    up.put('lock', *maps('lock'), (0, 0, 150, 170), 740, 0)
    up.put('tablet', *maps('tablet'), (0, 0, 107, 126), 740, 320)
    low.put('doorLow', *maps('door'), (0, 0, 700, 1000), 0, 0)
    low.put('grille', *maps('grille'), (0, 0, 400, 126), 740, 0, turn=True)
    f = FRAME
    for k, (n, box) in enumerate({'leftUp': (0, 1060, f['a'], 2120), 'leftLow': (0, 0, f['a'], 1060), 'rightUp': (f['b'], 1060, 1120, 2120), 'rightLow': (f['b'], 0, 1120, 1060)}.items()):
        fr.put(n, *maps('frame'), box, k * 172, 0)
    fr.put('head', *maps('frame'), (f['a'], f['top'] - f['r'], f['b'], 2120), 4 * 172, 0, turn=True)
    wa.put('wallUp', *maps('wall'), (0, 1060, 350, 2120), 0, 0)
    wa.put('wallLow', *maps('wall'), (0, 0, 350, 1060), 345, 0)
    for l in (up, low, fr, wa):
        l.save()
        names.update(l.at)
    with open(os.path.join(HERE, 'relief.json'), 'w') as q:
        json.dump(out, q, indent=1)
    print(f'layers written, {time.time() - began:.1f}s')
    if '--look' in sys.argv:
        look = os.path.join(HERE, '..', 'out', 'stage3')
        for n, (s, m, px) in parts.items():
            k = dict(lamp=(-250, s.h / 2 + 300, 700), power=1.6)
            Image.fromarray(np.hstack([((m['normal'] * .5 + .5) * 255).astype(np.uint8), tone(light(m, px, grey=True, **k)), tone(light(m, px, **k)), tone(light(m, px, ship=True, **k))])).save(f'{look}/relief-look-{n}.png')
    return parts


if __name__ == '__main__':
    main()
