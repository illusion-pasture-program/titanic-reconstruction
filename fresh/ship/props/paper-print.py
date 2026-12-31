"""The type of everything that is printed on board: one sheet of letters for all notices, forms and labels.

    python fresh/ship/props/paper-print.py cells          writes paper-print.json, where each letter lies
    python fresh/ship/props/paper-print.py look out.png   a look at the sheet

Old Standard (SIL Open Font License) in three cuts, the face of the reading view of the papers.
Beside the letters lie four rows of running type for the form seen from the middle of a room:
real words, set small, from which a line takes as long a piece as it is itself. One dot of the
sheet is called one millimetre here; the .mjs works in dots too.
"""
import json
import os
import sys

import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
TYPE = os.path.join(HERE, '..', '..', 'app', 'papers', 'type')
CELLS = os.path.join(HERE, 'paper-print.json')
CUTS = {'R': ('Regular', 36), 'B': ('Bold', 36), 'I': ('Italic', 36)}
SIGNS = ''.join(chr(c) for c in range(33, 127) if chr(c) not in '\\^`{|}~<>#@$%*+_"') + '£½¼—–‘’“”' + 'ﬀﬁﬂﬃ'  # joined, as a printer set them: two single faces lay one over the other's hook
W, UP, LOW, PAD = 1024, 31, 11, 6          # breadth of the sheet; dots over and under the line; room between two letters
OVER = 4
ROWS = ('The Purser is prepared, for the convenience of Passengers, to exchange a limited amount of money at the rates',
        'Letters and telegrams for despatch should be handed in at the Office not later than one hour before arrival at',
        'of the voyage each article is to be marked with the name of the owner and the number of the room to which it',
        'requested to ask for a receipt on the form of the Company for any additional sum that has been paid on board')
SMALL = 18                                  # em of the running rows, and their height is 24


def face(cut, em):
    return ImageFont.truetype(os.path.join(TYPE, f'OldStandard-{cut}.otf'), em)


def cells():
    """Place of each letter: left, top of its cell, breadth, dots before the letter's origin, advance."""
    x, y, out = PAD, PAD, {}
    for k, (cut, em) in CUTS.items():
        f = face(cut, em * 16)
        out[k] = {'em': em, 'space': round(f.getlength(' ') / 16, 3), 'signs': {}}
        for c in SIGNS:
            a, _, b, _ = f.getbbox(c, anchor='ls')
            before = int(np.ceil(max(0, -a / 16))) + 1
            w = before + int(np.ceil(b / 16)) + 1
            if x + w + PAD > W:
                x, y = PAD, y + UP + LOW + PAD
            out[k]['signs'][c] = [x, y, w, before, round(f.getlength(c) / 16, 3)]
            x += w + PAD
    y += UP + LOW + PAD
    rows = []
    for _ in ROWS:
        rows.append([PAD, y, W - 2 * PAD, 24])
        y += 24 + PAD
    blank = [W - 60, y + 14]
    return {'w': W, 'h': y + 34, 'up': UP, 'low': LOW, 'rows': rows, 'blank': blank, 'cuts': out}


def picture():
    m = cells()
    im = Image.new('L', (W * OVER, m['h'] * OVER), 0)
    d = ImageDraw.Draw(im)
    for k, (cut, em) in CUTS.items():
        f = face(cut, em * OVER)
        for c, (x, y, _, before, _) in m['cuts'][k]['signs'].items():
            d.text(((x + before) * OVER, (y + UP) * OVER), c, font=f, fill=255, anchor='ls')
    f = face('Regular', SMALL * OVER)
    for (x, y, w, h), s in zip(m['rows'], ROWS):
        s = s + ' ' + ROWS[0]
        while d.textlength(s, font=f) > w * OVER:
            s = s[:-1]
        d.text((x * OVER, (y + 17) * OVER), s, font=f, fill=255, anchor='ls')
    return cv.resize(np.asarray(im, np.float32) / 255, (W, m['h']), interpolation=cv.INTER_AREA)


class Print:
    """Ink on paper for the drawing tool: colour as it is seen, no relief. The paper is white rag;
    other papers are a tint of it in the .mjs."""
    over, px = 1, 1.0

    def maps(self, mats=None, dark=0):
        k = picture()
        h, w = k.shape
        paper, ink = np.array([.752, .748, .690], np.float32), np.array([.013, .012, .011], np.float32)
        n = np.zeros((h, w, 3), np.float32)
        n[..., 2] = 1
        # Printer's ink of the time lies thin: the paper shows a little through it.
        return dict(colour=paper + (ink - paper) * (k * .95)[..., None], normal=n, rough=np.full((h, w), .85, np.float32), metal=np.zeros((h, w), np.float32), occ=np.ones((h, w), np.float32))


def draw():
    return {'type': (Print(), None)}


if __name__ == '__main__' and len(sys.argv) > 1:
    if sys.argv[1] == 'cells':
        with open(CELLS, 'w', encoding='utf-8', newline='\n') as out:
            json.dump(cells(), out, ensure_ascii=False, separators=(',', ':'))
            out.write('\n')
    else:
        cv.imwrite(sys.argv[2], 255 - np.uint8(255 * picture()))
