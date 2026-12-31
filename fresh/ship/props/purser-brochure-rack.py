"""The printed papers in the racks of the enquiry office, one sheet, mm.

    python fresh/ship/props/purser-brochure-rack.py out.png      a look at it

papers   six covers of 125 by 172, three in a row, from the foot: letter paper, information
         for passengers, message rates / first-class list, second-class list, plan of the rooms

The two lists are the printed covers of the company's own passenger lists, photographed
(found/purser/list1_01 and list2_01, ggarchives.com). The other four are set by us after the
company's print of the time and carry the word "reproduction" at the foot; their type is Old
Standard (SIL Open Font License), the face of the reading view.
"""
import os
import sys

import cv2 as cv
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
TYPE = os.path.join(HERE, '..', '..', 'app', 'papers', 'type')
FOUND = '../titanic-references/found/purser'
W, H, COLS, ROWS = 125, 172, 3, 2                              # the .mjs has the same
PX, OVER = .75, 6                                              # mm to a pixel of the sheet; dots of ours to a pixel
K = OVER / PX
INK, RED, BLUE = (34, 31, 28), (150, 34, 30), (38, 52, 92)


def blank(paper):
    m = Image.new('RGB', (round(W * K), round(H * K)), paper)
    return m, ImageDraw.Draw(m)


def words(d, s, y, high, x=W / 2, cut='Regular', ink=INK, wide=None):
    """A line of type with its middle at x, y; `high` in mm of type, `wide` the most it may take."""
    f = ImageFont.truetype(os.path.join(TYPE, f'OldStandard-{cut}.otf'), round(high * K))
    if wide and d.textlength(s, font=f) > wide * K:
        f = ImageFont.truetype(os.path.join(TYPE, f'OldStandard-{cut}.otf'), round(high * K * wide * K / d.textlength(s, font=f)))
    d.text((x * K, y * K), s, font=f, fill=ink, anchor='mm')


def rule(d, x0, x1, y, t=.4, ink=INK):
    d.rectangle([x0 * K, (y - t / 2) * K, x1 * K, (y + t / 2) * K], fill=ink)


def frame(d, by, t=.5, ink=INK):
    d.rectangle([by * K, by * K, (W - by) * K, (H - by) * K], outline=ink, width=round(t * K))


def burgee(d, x, y, s):
    """The company's flag: a red swallowtail with a white star."""
    d.polygon([(a * K, b * K) for a, b in [(x - s, y - s * .55), (x + s, y - s * .30), (x + s * .62, y), (x + s, y + s * .30), (x - s, y + s * .55)]], fill=RED)
    a = np.arange(10) * np.pi / 5 - np.pi / 2
    r = np.where(np.arange(10) % 2, .15, .38) * s
    d.polygon([((x - s * .35 + p * np.cos(q)) * K, (y + p * np.sin(q)) * K) for p, q in zip(r, a)], fill=(244, 240, 228))


def ours(d):
    words(d, 'reproduction', H - 15, 4.2, cut='Italic')      # clear of the lip of the rack


def letter():
    m, d = blank((240, 236, 222))
    burgee(d, 22, 20, 9)
    words(d, 'On board R.M.S. “Titanic”', 20, 6.6, x=76, cut='Italic', ink=BLUE, wide=76)
    rule(d, 72, 112, 34, .3, BLUE)
    words(d, '191', 31, 4.6, x=100, ink=BLUE)
    ours(d)
    return m


def information():
    m, d = blank((226, 214, 184))
    frame(d, 6, .8, RED), frame(d, 8, .3, RED)
    words(d, 'WHITE STAR LINE', 26, 11, cut='Bold', ink=RED, wide=98)
    burgee(d, W / 2, 52, 13)
    words(d, 'INFORMATION', 80, 10, cut='Bold', wide=92)
    words(d, 'for', 92, 7, cut='Italic')
    words(d, 'PASSENGERS', 105, 10, cut='Bold', wide=92)
    rule(d, 45, 80, 118)
    words(d, 'FIRST CLASS', 130, 7)
    ours(d)
    return m


def rates():
    m, d = blank((236, 230, 212))
    frame(d, 5, .6), frame(d, 6.6, .25)
    words(d, 'WHITE STAR LINE', 21, 8.5, cut='Bold')
    rule(d, 48, 77, 30, .3)
    words(d, 'Marconi Telegrams', 42, 10, cut='Italic')
    rule(d, 14, 111, 56, .3)
    for i, (a, b) in enumerate((('Seagate, Sagaponack', '8s. 4d.'), ('or Cape Cod', ''), ('Siasconset, Cape Race', '12s. 6d.'))):
        y = 68 + i * 13
        words(d, a, y, 6, x=46, wide=64)
        words(d, b, y, 6, x=97)
    rule(d, 14, 111, 104, .3)
    words(d, 'Ten words. Address and signature', 116, 5.4, cut='Italic', wide=96)
    words(d, 'are not charged for.', 125, 5.4, cut='Italic')
    words(d, 'Enquiry Office', 143, 7.5, cut='Bold')
    ours(d)
    return m


def plan():
    """The folded plan of the rooms: the outline of the ship, two decks, on its cover."""
    m, d = blank((206, 212, 206))
    words(d, 'WHITE STAR LINE', 22, 10, cut='Bold', ink=BLUE, wide=100)
    rule(d, 40, 85, 32, .4, BLUE)
    words(d, 'PLAN OF', 45, 6.5, ink=BLUE)
    words(d, 'FIRST CLASS', 57, 9.5, cut='Bold', ink=BLUE)
    words(d, 'ACCOMMODATION', 69, 7.5, ink=BLUE, wide=96)
    for c in (92, 112):
        u = np.linspace(0, 1, 60)
        b = 6.4 * np.clip(np.minimum(u / .10, (1 - u) / .24), 0, 1) ** .6
        x = 12 + 101 * u
        d.line([(p * K, q * K) for p, q in [*zip(x, c - b), *zip(x[::-1], (c + b)[::-1])]], fill=BLUE, width=round(.45 * K), joint='curve')
        for y in (-1.9, 1.9):
            rule(d, 22, 92, c + y, .25, BLUE)
        for i in range(18):
            for a, e in ((-6.2, -1.9), (1.9, 6.2)):
                d.rectangle([(22 + i * 3.9) * K, (c + a) * K, (22.25 + i * 3.9) * K, (c + e) * K], fill=BLUE)
    words(d, '“OLYMPIC”  “TITANIC”', 135, 8, cut='Bold', ink=BLUE, wide=100)
    ours(d)
    return m


def cover(name, box):
    p = np.fromfile(f'{FOUND}/{name}', np.uint8)
    a = cv.cvtColor(cv.imdecode(p, cv.IMREAD_COLOR), cv.COLOR_BGR2RGB)
    h, w = a.shape[:2]
    x0, y0, x1, y1 = (round(v * s) for v, s in zip(box, (w, h, w, h)))
    return Image.fromarray(a[y0:y1, x0:x1]).resize((round(W * K), round(H * K)), Image.LANCZOS)


class Print:
    """A sheet of printed paper for the drawing tool: colour as it is seen, no relief."""
    over = 1

    def __init__(self, rows):
        # The first row of the sheet is its top.
        a = np.vstack([np.hstack([np.asarray(m, np.float32) for m in r]) for r in rows]) / 255
        h, w = round(ROWS * H / PX), round(COLS * W / PX)
        a = np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
        a = cv.resize(a.astype(np.float32), (w, h), interpolation=cv.INTER_AREA)
        g = cv.GaussianBlur(np.random.default_rng(1912).normal(0, 1, (h, w)).astype(np.float32), (0, 0), 9)
        self.px, self.a = PX, np.clip(a * (.90 + .010 * g / g.std())[..., None], 0, 1)

    def maps(self, mats=None, dark=0):
        h, w = self.a.shape[:2]
        n = np.zeros((h, w, 3), np.float32)
        n[..., 2] = 1
        return dict(colour=self.a, normal=n, rough=np.full((h, w), .78, np.float32), metal=np.zeros((h, w), np.float32), occ=np.ones((h, w), np.float32))


def sheet():
    return Print([[cover('list1_01-FrontCover.jpg', (.03, .02, .91, .985)), cover('list2_01-FrontCover.jpg', (.01, .01, .985, .99)), plan()],
                  [letter(), information(), rates()]])


def draw():
    return {'papers': (sheet(), None)}


if __name__ == '__main__' and len(sys.argv) > 1:
    a = sheet().a
    cv.imwrite(sys.argv[1], cv.cvtColor(np.uint8(255 * np.where(a < .0031308, a * 12.92, 1.055 * np.maximum(a, 1e-6) ** (1 / 2.4) - .055)), cv.COLOR_RGB2BGR))
