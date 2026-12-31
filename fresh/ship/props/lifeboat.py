"""The drawn pieces of the lifeboat, in millimetres. Evidence: crew/props/lifeboat.md.

hull    Two spaces between ribs of one plank, 9 in each, painted white over the
        copper nails: a row through the lap at its foot, one at each rib. Double
        fastened: British report of 1912.
name    S.S. TITANIC, cast letters black on white, 45 cm long: the plate sold in
        2000 and the one in Liverpool. port: LIVERPOOL, to match: Rau 1911.
flag    The company's flag, 23.5 x 20.5 cm: the plate sold in 2012; staff, red
        swallowtail and star as in Rau 1911.
draft   The round plate of the Board of Trade. Its words are inferred.
digits  0 to 9, painted: for lifeboat-number. Their form is inferred."""
import math

import numpy as np

from strokes import Sheet, prof

WHITE = dict(colour=(.75, .71, .62), rough=.36, metal=0)
BLACK = dict(colour=(.014, .013, .012), rough=.42, metal=0)
RED = dict(colour=(.27, .02, .012), rough=.38, metal=0)
BRASS = dict(colour=(.40, .29, .14), rough=.50, metal=1)
MATS = [WHITE, BLACK, RED, BRASS]


def arc(x, y, r, s, a, b, n=9):
    return [(x + r * math.cos(math.radians(a + (b - a) * i / (n - 1))), y + s * math.sin(math.radians(a + (b - a) * i / (n - 1)))) for i in range(n)]


# Block letters on a height of 1: width, strokes.
F = {
    'A': (.72, [[(0, 0), (.36, 1), (.72, 0)], [(.13, .32), (.59, .32)]]),
    'B': (.62, [[(0, .52), (.36, .52)], [(0, 0), (0, 1), (.34, 1)] + arc(.34, .76, .24, .24, 90, -90), [(0, 0), (.36, 0)] + arc(.36, .26, .26, .26, -90, 90)]),
    'C': (.66, [arc(.35, .5, .33, .5, 48, 312, 17)]),
    'D': (.64, [[(0, 0), (0, 1), (.26, 1)] + arc(.26, .5, .38, .5, 90, -90, 13) + [(0, 0)]]),
    'E': (.54, [[(.54, 1), (0, 1), (0, 0), (.54, 0)], [(0, .52), (.45, .52)]]),
    'F': (.52, [[(.52, 1), (0, 1), (0, 0)], [(0, .52), (.43, .52)]]),
    'I': (.0, [[(0, 0), (0, 1)]]),
    'L': (.52, [[(0, 1), (0, 0), (.52, 0)]]),
    'N': (.66, [[(0, 0), (0, 1), (.66, 0), (.66, 1)]]),
    'O': (.72, [arc(.36, .5, .34, .5, 0, 360, 25)]),
    'P': (.60, [[(0, 0), (0, 1), (.33, 1)] + arc(.33, .74, .26, .26, 90, -90) + [(0, .48)]]),
    'R': (.62, [[(0, 0), (0, 1), (.34, 1)] + arc(.34, .75, .25, .25, 90, -90) + [(0, .50)], [(.34, .50), (.62, 0)]]),
    'S': (.60, [arc(.30, .755, .26, .245, 35, 270, 13)[:-1] + arc(.30, .265, .28, .265, 90, -145, 13)]),
    'T': (.62, [[(0, 1), (.62, 1)], [(.31, 1), (.31, 0)]]),
    'V': (.68, [[(0, 1), (.34, 0), (.68, 1)]]),
    '.': (.0, [[(0, .02), (0, .05)]]),
    ' ': (.30, []),
    '0': (.60, [arc(.30, .5, .28, .5, 0, 360, 25)]),
    '1': (.26, [[(0, .78), (.24, 1), (.24, 0)]]),
    '2': (.60, [arc(.30, .71, .28, .29, 165, -35, 15) + [(.02, 0), (.60, 0)]]),
    '3': (.60, [arc(.29, .745, .26, .255, 150, -90, 13), arc(.29, .27, .30, .27, 90, -150, 13)]),
    '4': (.66, [[(.50, 0), (.50, 1), (0, .28), (.66, .28)]]),
    '5': (.60, [[(.54, 1), (.09, 1), (.04, .53)] + arc(.29, .32, .30, .32, 125, -150, 15)]),
    '6': (.60, [arc(.36, .60, .33, .40, 65, 180, 9) + arc(.30, .31, .28, .31, 180, -180, 21)]),
    '7': (.58, [[(0, 1), (.58, 1), (.20, 0)]]),
    '8': (.60, [arc(.30, .76, .24, .24, -90, 270, 19), arc(.30, .27, .29, .27, 90, 450, 19)]),
    '9': (.60, [arc(.30, .69, .28, .31, 0, 360, 21), arc(.24, .40, .33, .40, 0, -115, 9)]),
}


def words(s, text, x, y, h, w, r, p, lean=0.0, mat=1, mode='max'):
    """A line with its middle at x, w wide in all, standing on what is there."""
    s.on(s.level(x, s.h * .5 if s.h < 80 else y - 4))
    own = sum(F[c][0] for c in text) * h
    g = (w - own) / max(1, len(text) - 1)
    u = x - w / 2
    for c in text:
        for line in F[c][1]:
            s.path([(u + a * h + lean * (b - .5) * h, y + b * h) for a, b in line], r, p, mode=mode, mat=mat)
        u += F[c][0] * h + g
    return s


NAIL = prof(('ovolo', 2.2, .55), ('flat', 9, 0))   # a flat head under two coats of paint


def hull():
    s = Sheet(457.2, 178, .8, seed=30)
    s.H += .10 * s.noise(200, 9)               # grain that stands through the paint
    for x in (57, 114.3, 171.5, 285.8, 342.9, 400):
        s.disc(x, 13, 4.2, NAIL)
    for x in (0, 228.6, 457.2):                # the nails of a rib
        for y in (13, 92):
            s.disc(x, y, 4.2, NAIL)
    s.wet(1.2, .7).brush(.02).mottle(.018, 90).soil(.16, streak=.12)
    # What gathers under the edge of the next strake, 163 mm up.
    y = s.h - (np.arange(s.H.shape[0]) + .5) * s.px
    s.dirt = np.clip(s.dirt + (.42 * np.clip((y - 152) / 10, 0, 1) ** 2)[:, None].astype(np.float32), 0, 1)
    return s


def plate(w, h, px=.8):
    s = Sheet(w, h, px, seed=int(w))
    s.rect(0, 0, w, h, prof(('ovolo', 2.0, 1.6), ('flat', 1, 0)), r=h * .28 if h < 80 else 0)
    return s


CAST = prof(('ovolo', 1.4, 2.4), ('flat', 4, 0))


def named(text):
    s = plate(451, 56)
    words(s, text, 225.5, 9.5, 37, 405, 3.6, CAST, lean=.18)
    for x in (12, 150 if text[0] == 'S' else 176, 300, 439):
        s.screw(x, 28 if x in (12, 439) else 28, r=3.4)
    return s.wet(.8, .5).mottle(.03, 40).soil(.35, streak=.15)


def flag():
    w, h = 235, 205
    s = Sheet(w, h, .8, seed=12)
    flat = prof(('ovolo', 1.6, 2.2), ('flat', 9, 0))
    s.path([(9, 3), (9, 202)], 5.2, prof(('ovolo', 4.0, 4.2), ('flat', 9, 0)), mat=1)
    s.poly([(16, 196), (228, 184), (176, 140), (228, 97), (16, 84)], flat, mat=2)
    star = [(93 + (33 if i % 2 == 0 else 13.2) * math.sin(math.pi * i / 5), 139 + (33 if i % 2 == 0 else 13.2) * math.cos(math.pi * i / 5)) for i in range(10)]
    s.poly(star, prof(('ovolo', 1.0, 1.0), ('flat', 9, 0)), mat=0)
    return s.wet(.7, .5).mottle(.03, 40).soil(.3, streak=.12)


def draft():
    d = 130
    s = Sheet(d, d, .6, seed=65)
    s.disc(65, 65, 62, prof(('ovolo', 1.6, 2.0), ('flat', 60, 0)), mat=3)
    s.disc(65, 65, 58, prof(('ovolo', .8, -.7), ('flat', 60, 0)))
    c = prof(('ovolo', .5, .7), ('flat', 4, 0))
    for t, y, h, w in (('30.0', 92, 12, 40), ('9.1', 73, 12, 30), ('4.0', 54, 12, 32), ('65', 26, 19, 32)):
        words(s, t, 65, y, h, w, 1.3, c, mat=3)
    for a in (0, 90, 180, 270):
        s.screw(65 + 53 * math.cos(math.radians(a)), 65 + 53 * math.sin(math.radians(a)), r=2.6, mat=3)
    return s.mottle(.05, 30).soil(.35, streak=0)


def digits():
    s = Sheet(1000, 150, 1.0, seed=3)
    for n in range(10):
        c = str(n)
        words(s, c, n * 100 + 50, 18, 114, F[c][0] * 114, 8.5, prof(('ovolo', .8, .12), ('flat', 20, 0)))
    s.H += .08 * s.noise(200, 9)
    return s.wet(1.0, .6).mottle(.018, 90).soil(.16, streak=.12)


def draw():
    return {'hull': (hull(), MATS), 'name': (named('S.S. TITANIC'), MATS), 'port': (named('LIVERPOOL'), MATS),
            'flag': (flag(), MATS), 'draft': (draft(), MATS)}
