"""Two layers for the first-class cabins, for the palette ship/palette/first.mjs,
and first.json beside this file: where each piece lies on them.

    python fresh/textures/first.py            # the layers
    python fresh/textures/first.py --look     # also first-look-*.png in out/stage3

firstDamask. The silk of B-58 in H1728 (Harland & Wolff, Titanic), one repeat,
traced from the average of 52 and drawn by first_silk.py. Its colour is inferred.
firstOrn. Bands of ornament of the same room, drawn as low relief on white
enamel, dark where the picture is dark: gilt or bronze is inferred. They run the
whole width of the layer and repeat along u, as the two carpets do. The lower
half is the lattice cover of the chairs and the sofa. What stands out from the
walls (crests, garlands, husks, consoles) is not here but in relief, in
ship/trades/first-carve.mjs.

No photograph was copied. The ornament is drawn here by eye from H1728.
"""
import json
import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import numpy as np
from PIL import Image
from PIL.PngImagePlugin import PngInfo

from first_silk import H, W, Cloth
from strokes import Sheet, dome, prof, tone
from texlib import N, OUT, remember

HERE = os.path.dirname(os.path.abspath(__file__))
PI = math.pi
PAINT, GILT, DARK, PALE = range(4)
MATS = [dict(colour=(.70, .68, .61), rough=.34), dict(colour=(.105, .066, .026), rough=.42), dict(colour=(.05, .036, .022), rough=.5), dict(colour=(.50, .475, .41), rough=.4)]
# Carpet of B-58 and B-60: pale on both plates, which see neither red nor deep
# green as light. A drab fawn is inferred. That of the plain rooms: green, by
# two surviving pieces, as deep as store/carpet-green.
PILE = [dict(colour=(.235, .200, .152), rough=.95), dict(colour=(.108, .089, .066), rough=.96), dict(colour=(.300, .262, .205), rough=.95)]
GREEN = [dict(colour=(.034, .046, .037), rough=.95), dict(colour=(.084, .099, .078), rough=.95), dict(colour=(.066, .079, .061), rough=.95)]
COVER = [dict(colour=(.56, .53, .43), rough=.92), dict(colour=(.13, .17, .085), rough=.95), dict(colour=(.36, .105, .085), rough=.95), dict(colour=(.40, .38, .29), rough=.93)]


# --- bands, repeating along u. Each returns a sheet as wide as the layer -----------
def dash(px=1 / 3):
    """Long dark lengths with three pale pearls between, 114 mm from group to
    group (on the frieze of H1728 the groups stand 90 to 140 mm apart)."""
    s = Sheet(N * px, 16 * px, px, over=3)
    p, m = s.w / 3, s.h / 2
    for i in range(-1, 4):
        s.rect(i * p + 17, m - 1.7, (i + 1) * p - 17, m + 1.7, dome(1.7, 1.2), r=1.6, mat=GILT)
        for k in (-1, 0, 1):
            s.disc(i * p + k * 9, m, 2.6, dome(1.6, 1.6), ry=1.6, mat=PAINT)
            s.rect(i * p + k * 9 - 5.2, m - 1.6, i * p + k * 9 - 4, m + 1.6, prof(('line', .3, .2)), mat=GILT)
        s.rect(i * p + 13, m - 1.6, i * p + 14.2, m + 1.6, prof(('line', .3, .2)), mat=GILT)
    return s


def leafline(px=.5):
    """The dark leaf moulding of ceiling and cornice."""
    s = Sheet(N * px, 32 * px, px, over=3)
    p, m = s.w / 40, s.h / 2
    s.rect(-9, 2.5, s.w + 9, s.h - 2.5, prof(('ovolo', 5, 3)), mat=PALE)
    for i in range(-1, 42):
        for k in (-1, 1):
            s.leaf(i * p, m, 13, 6.5, k * .75, h=2, mat=GILT)
        s.leaf((i + .5) * p, m, 9, 4.5, 0, h=2.4, mat=DARK)
    return s


def lozenge(px=1 / .6):
    """Round moulding of the ceiling with a dark slanting lozenge every third of
    a metre, as H1728 shows it when laid flat."""
    s = Sheet(N * px, 32 * px, px, over=4)
    p, h = s.w / 5, s.h
    s.rect(-9, 1, s.w + 9, h - 1, prof(('ovolo', 20, 13)), mat=PAINT)
    for i in range(-1, 7):
        x = i * p
        s.poly([(x - 42, 4), (x - 12, 4), (x + 42, h - 4), (x + 12, h - 4)], prof(('line', 1, .8)), mat=DARK)
    s.bars(-9, 0, s.w + 9, h, 1.8, .4, GILT)
    return s


def ribbon(px=1 / .6):
    """Beside it: white reeds held together by a crossed ribbon, one tie
    between two lozenges."""
    s = Sheet(N * px, 48 * px, px, over=4)
    p, m = s.w / 5, s.h / 2
    for y in (-22, -7, 7, 22):
        s.rect(-9, m + y - 5, s.w + 9, m + y + 5, prof(('ovolo', 5, 3.4)), mat=PAINT)
        s.rect(-9, m + y - 6.6, s.w + 9, m + y - 5.6, prof(('line', .3, -.4)), mat=PALE)
    s.on(4)
    for i in range(-1, 6):
        x = (i + .5) * p
        for k in (-1, 1):
            t = np.linspace(-1, 1, 24)
            s.path(np.stack([x + k * 15 + 9 * k * t * t, m + 30 * t], 1), 8, prof(('ovolo', 3, 3.4), ('flat', 3, 0)), mat=PAINT)
            s.path([(x - 24, m + k * 27), (x + 24, m - k * 27)], 5, prof(('ovolo', 3, 3.0), ('flat', 3, 0)), mat=PAINT)
            for a in (-1, 1):
                s.leaf(x + a * 22, m + k * 24, 38, 12, (0 if a > 0 else PI) + k * a * .25, h=3, mat=PAINT)
    s.bars(-9, 0, s.w + 9, s.h, 2.2, .5, GILT)
    return s


def carpet():
    """Sixteen repeats of the carpet and a little over one across, to be laid in
    rows. In H1728, laid flat, the lines are DARKER than the ground, cross at a
    right angle and lie aslant to the room; a repeat is 62 mm."""
    q = 686 / 11
    s = Sheet(16 * q, 80 * q / 64, q / 64, over=3, seed=21)
    m = s.h / 2
    for i in range(-3, 20):
        for k in (-1, 1):
            s.path([(i * q - 2 * q, m - k * 2 * q), (i * q + 2 * q, m + k * 2 * q)], 2.7, dome(2.7, .5), mat=1)
        for y in (-q, 0, q):
            s.disc(i * q, m + y, 5.4, dome(5.4, .5), mat=1)
        for y in (-q / 2, q / 2):
            for a in (0, PI / 2, PI, -PI / 2):
                s.leaf(i * q + q / 2 + (0 if y else 0), m + y + q / 2 * 0, 11, 5.5, a, h=.5, vein=False, mat=2)
        for y in (-q, 0, q):
            for a in (0, PI / 2, PI, -PI / 2):
                s.leaf(i * q + q / 2, m + y, 9, 4.5, a, h=.5, vein=False, mat=2)
    s.H += s.noise(1.2, 1.2) * .3
    s.tone *= 1 + .10 * s.noise(1.6, 1.6)
    return s


def carpet_plain():
    """For the plain rooms on C, one repeat of 62 mm like the other: a diagonal
    trellis of husks set crosswise, paler than the ground, and a small figure in
    each lozenge. After the words on two pieces said to come from Titanic: that
    of a C deck stateroom (Titanic Historical Society: deep green, paler green
    diagonal trellis, small ornaments) and ZBA3038 at Greenwich (paler husks set
    crosswise). The size of the figure is inferred."""
    q = 686 / 11
    s = Sheet(16 * q, 80 * q / 64, q / 64, over=3, seed=23)
    m, d = s.h / 2, q / 2 / 3
    # The lines cross at every whole and every half step. Between two crossings
    # lie three husks, the middle one across; so a row turned over fits the next.
    for i in range(-2, 36):
        for j in range(-3, 4):
            if (i + j) % 2:
                for a in range(4):
                    s.leaf(i * q / 2, m + j * q / 2, 8.5, 5, a * PI / 2, h=.5, vein=False, mat=2)
                continue
            x, y = i * q / 2, m + j * q / 2
            s.disc(x, y, 3.2, dome(3.2, .5), mat=1)
            for u in (-1, 1):
                for k in (-1, 1):
                    s.leaf(x + u * d * .45, y + k * d * .45, 12.5, 6, math.atan2(k, u), h=.5, vein=False, mat=1)
                    s.disc(x + u * d * 1.5, y + k * d * 1.5, 2.9, dome(2.9, .4), ry=1.7, turn=math.atan2(k, -u), mat=1)
    s.H += s.noise(1.2, 1.2) * .3
    s.tone *= 1 + .10 * s.noise(1.6, 1.6)
    return s


def flute(px=1.0):
    s = Sheet(N * px, 32 * px, px, over=3)
    p = s.w / 64
    for i in range(65):
        s.rect(i * p - 4.4, 4, i * p + 4.4, s.h - 4, prof(('cavetto', 4, -3)), r=4.3)
        s.disc((i + .5) * p, 4.5, 1.7, dome(1.7, 1.5), mat=GILT)
    s.bars(-9, 0, s.w + 9, s.h, 1.6, .5, GILT)
    return s


def scroll(px=1.0):
    """Band on the lock rail of the doors: a stem that waves, with leaves."""
    s = Sheet(N * px, 48 * px, px, over=3, mat=PALE)
    m, turn = s.h / 2, s.w / 28
    x = np.linspace(-4, s.w + 4, 700)
    s.path(np.stack([x, m + 8 * np.sin(x / turn * PI)], 1), 1.2, mat=PAINT)
    for i in range(-1, 29):
        c, up = (i + .5) * turn, -1 if i % 2 else 1
        for k in (-1, 1):
            s.leaf(c, m - up * 5, 17, 7, up * .7 if k > 0 else PI - up * .7, h=1.4, mat=PAINT)
        s.disc(c, m - up * 9, 4, dome(4, 1.6), mat=PAINT)
    s.bars(-9, 0, s.w + 9, s.h, 2, .6, GILT)
    return s


def rope(px=1.0):
    """Rope of roses round the middle of the ceiling: dark on white."""
    s = Sheet(N * px, 32 * px, px, over=3, seed=7)
    s.on(0)
    n = 40
    for i in range(-1, n + 1):
        r = np.random.default_rng(i % n)
        x, y = i * s.w / n, s.h / 2 + 2.6 * math.sin(i * 2 * PI / 8)
        s.leaf(x - 9, y - 2, 15, 7, r.uniform(-.5, .1), h=2, mat=GILT)
        s.leaf(x - 6, y + 2, 14, 6.5, r.uniform(.1, .7), h=2, mat=DARK)
        if i % 3 == 0:
            s.rosette(x + 6, y, 8, 5, 4, i, mat=GILT)
        else:
            s.disc(x + 7, y + 1, 3.4, dome(3.4, 2.6), mat=DARK)
    return s


def ring(px=.75):
    """Leaves lying one over the next between two lines, white on white."""
    s = Sheet(N * px, 32 * px, px, over=3)
    n, m = 32, s.h / 2
    for i in range(-1, n + 2):
        for k in (-1, 1):
            s.leaf(i * s.w / n, m, 30, 10, k * .26, h=2.6, mat=PAINT if i % 2 else PALE)
    return s


# --- single pieces ------------------------------------------------------------------
def small():
    """Tablet beside the grille over the corridor door. 107 by 126 mm."""
    s = Sheet(107, 126, 107 / 90, over=5)
    s.bars(5, 5, 102, 121, 2.6, .5, GILT)
    s.bow(53, 92, 74, 3, mat=GILT)
    s.on(0).rosette(53, 88, 11, 6, 5, mat=DARK)
    s.husk(53, 78, 60, 26, 4, 3.4, mat=GILT)
    return s


def vent():
    """Ceiling vent: round, 150 mm over the dark grid, in a narrow raised rim.
    Laid flat, H1728 shows a circle; the grid itself is too fine to read."""
    s = Sheet(180, 180, 1.8, over=6)
    s.disc(90, 90, 88, prof(('ovolo', 5, 5), ('flat', 4, 0), ('cavetto', 5, -5)))
    s.disc(90, 90, 74, prof(('line', 2, -2)), mat=DARK)
    for i in range(-5, 6):
        w = math.sqrt(74 ** 2 - (i * 13) ** 2)
        for a, b in (((90 - w, 90 + i * 13), (90 + w, 90 + i * 13)), ((90 + i * 13, 90 - w), (90 + i * 13, 90 + w))):
            s.path([a, b], 1.7, dome(1.7, 1.4), mat=GILT)
    return s


def lattice():
    """Trellis of small leaves and buds, eight diamonds along and four up."""
    p = 900 / N
    s = Sheet(900, 448 * p, p, over=2, seed=9)
    q, h = 900 / 8, 448 * p / 4
    for i in range(-5, 14):
        for k in (-1, 1):
            n = 30
            t = np.linspace(0, 1, n * 4 + 1)
            x0 = i * q
            x, y = x0 + k * t * 4 * q, t * 4 * h
            s.path(np.stack([x + 1.8 * np.sin(t * n * 2), y], 1), 1.5, dome(1.5, .6), mat=1)
            for j in range(n * 2):
                u = (j + .5) / (n * 2)
                a = math.atan2(h, k * q) + (.75 if j % 2 else -.75)
                s.leaf(x0 + k * u * 4 * q, u * 4 * h, 11, 5.4, a, h=.7, vein=False, mat=1 if j % 3 else 3)
    s.on(0)
    for i in range(-1, 10):
        for j in range(-1, 6):
            for o in (0, .5):
                x, y = (i + o) * q, (j + o) * h
                s.rosette(x, y, 6.5, 5, 1, i + j, mat=2)                 # where the stems cross
            for o in (0, .5):
                x, y = (i + .5 + o) * q, (j + o) * h
                s.leaf(x - 5, y - 3, 11, 5, .6, h=.6, vein=False, mat=3)
                s.disc(x + 4, y + 4, 2.4, dome(2.4, .6), mat=2)
    s.H += s.noise(1.1, 1.1) * .16
    s.tone *= 1 + .06 * s.noise(1.3, 6)
    return s


# --- laying them out ----------------------------------------------------------------
class Layer:
    def __init__(self, name):
        self.name, self.at = name, {}
        self.a = dict(colour=np.tile([.70, .68, .61], (N, N, 1)), normal=np.tile([0., 0, 1], (N, N, 1)), rough=np.full((N, N), .34), metal=np.zeros((N, N)), occ=np.ones((N, N)))

    def put(self, piece, s, mats, col, row, size=None):
        m = s.maps(mats, dark=0)
        for k, v in self.a.items():
            q = m[k]
            if size:
                planes = [q] if q.ndim == 2 else [q[..., i] for i in range(3)]
                planes = [np.asarray(Image.fromarray(p.astype(np.float32)).resize(size, Image.BICUBIC)) for p in planes]
                q = planes[0] if q.ndim == 2 else np.dstack(planes)
            h, w = q.shape[:2]
            assert row + h <= N and col + w <= N, f'{piece}: {col + w} x {row + h}'
            v[row:row + h, col:col + w] = q
        for k, b in self.at.items():
            assert col >= b['px'][2] or col + w <= b['px'][0] or row >= b['px'][3] or row + h <= b['px'][1], f'{piece} lies over {k}'
        e = 0 if w == N else .5
        self.at[piece] = dict(layer=self.name, px=[col, row, col + w, row + h], mm=[round(s.w, 2), round(s.h, 2)], u=[(col + e) / N, (col + w - e) / N], v=[1 - (row + h - .5) / N, 1 - (row + .5) / N])

    def save(self):
        says = PngInfo()
        says.add_text('maps', 'occlusion metal')       # as app/sheets.ts reads it
        a = self.a
        for kind, planes in (('color', (a['colour'], a['rough'] * .5)), ('normal', (a['normal'][..., :2] * .5 + .5, a['occ'], a['metal']))):
            Image.fromarray((np.clip(np.dstack(planes), 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{self.name}.{kind}.png', pnginfo=says)
        remember({self.name: a['colour'].mean((0, 1))})


def main():
    silk, orn = Layer('firstDamask'), Layer('firstOrn')
    silk.put('damask', Cloth(N), None, 0, 0)
    row = 0
    for f in (dash, leafline, lozenge, ribbon, flute, scroll, rope, ring):
        s = f()
        orn.put(f.__name__, s, MATS, 0, row)
        row = orn.at[f.__name__]['px'][3] + 4
    row += 2
    orn.put('carpetPlain', carpet_plain(), GREEN, 0, row)
    orn.put('small', small(), MATS, 0, row + 81)
    orn.put('vent', vent(), MATS, 110, row + 81)
    orn.put('carpet', carpet(), PILE, 0, N - 448 - 82)
    orn.put('lattice', lattice(), COVER, 0, N - 448)
    for l in (silk, orn):
        l.save()
    with open(os.path.join(HERE, 'first.json'), 'w') as q:
        json.dump({'damask': [W / 1000, H / 1000],'at': {**silk.at, **orn.at}}, q, indent=1)
    if '--look' in sys.argv:
        for l in (silk, orn):
            Image.fromarray(np.hstack([tone(l.a['colour']), ((l.a['normal'] * .5 + .5) * 255).astype(np.uint8)])).save(os.path.join(HERE, '..', 'out', 'stage3', f'first-look-{l.name}.png'))


if __name__ == '__main__':
    main()
