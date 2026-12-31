"""The drawn piece of the number plates, in millimetres. Evidence: crew/props/door-number.md.

set     Eighteen cells of 21 by 21, six in a row, from the foot: 0 1 2 3 4 5 / 6 7 8 9 A B /
        C D E F G and an end of the plate with its screw. All numbers of the ship are set
        from these, so one small sheet serves for all. The figures are fired into the white
        and lie level with it.

The figures are upright, black and thick with thin joins and serifs, as on the plates of
Olympic (H1529) and Maloja (H1645). They are set in Century Schoolbook Bold, cut after the
American face of 1894, which comes near; no photograph is used."""
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from strokes import Sheet

WHITE = dict(colour=(.75, .74, .70), rough=.16, metal=0)       # store/enamelled-iron
BLACK = dict(colour=(.016, .015, .014), rough=.20, metal=0)
BRASS = dict(colour=(.40, .29, .14), rough=.50, metal=1)       # store/brass-dull
MATS = [WHITE, BLACK, BRASS]
CELL, CAP, FOOT = 21., 17., 2.                                 # the .mjs has the same
SLIM = .82                                                     # 399 on Maloja: a figure .42 of the plate high and .16 of it broad
SIGNS = '0123456789ABCDEFG'


def face(size):
    for n in ('SCHLBKB.TTF', 'georgiab.ttf'):
        try:
            return ImageFont.truetype(os.path.join(os.environ.get('WINDIR', 'C:/Windows'), 'Fonts', n), size)
        except OSError:
            continue
    raise OSError('neither Century Schoolbook Bold nor Georgia Bold is on this computer')


def draw():
    s = Sheet(6 * CELL, 3 * CELL, .25, over=4, seed=64)
    f = face(800)
    top, foot = f.getbbox('E')[1::2]
    k = CAP / (foot - top) / s.px                              # pixels of the sheet to one of the letter
    for i, c in enumerate(SIGNS):
        a, b, e, d = f.getbbox(c)
        m = Image.new('L', (e - a, d - b), 0)
        ImageDraw.Draw(m).text((-a, -b), c, font=f, fill=255)
        m = m.resize((round((e - a) * k * SLIM),round((d - b) * k)), Image.LANCZOS)
        x, y = (i % 6 + .5) * CELL / s.px - m.size[0] / 2, s.H.shape[0] - ((i // 6) * CELL + FOOT) / s.px - (foot - b) * k
        x, y = round(x), round(y)
        s.M[y:y + m.size[1], x:x + m.size[0]][np.asarray(m) > 127] = 1
    s.H += .012 * s.noise(9, octaves=2)                        # glass on iron is never quite flat
    s.screw(5.5 * CELL, 2.5 * CELL, r=2.1, turn=.5, sunk=True, mat=2)
    return {'set': (s, MATS)}


if __name__ == '__main__':
    f = face(800)
    q = SLIM * CAP / (f.getbbox('E')[3] - f.getbbox('E')[1])
    print({c: round((f.getbbox(c)[2] - f.getbbox(c)[0]) * q, 2) for c in SIGNS})
