"""Carved oak against plain oak on the same face, in photographs and in ours.

    python fresh/crew/oak-tone.py [--marks out.jpg] [picture.png carved x0,y0,x1,y1 plain x0,y0,x1,y1 ...]

Both lie on one face of one piece, a hand's breadth apart, so the light is the
same. What lies in shadow in the hollows must not count as colour. So the
carving is not averaged: the ratio is taken at the quantile where a carving
faces the light as its frame does. Which one that is no photograph tells, so it
is given for .60, .75 and .90, each over the median of the plain wood. In
linear light, taking the scan for sRGB; for a plate of 1911 that is a guess, so
the ratio is also given for a contrast a third lower and higher.
"""
import sys

import numpy as np
from PIL import Image, ImageDraw

Image.MAX_IMAGE_PIXELS = None
FOUND = '../titanic-references/found/'
TIF, BOAT, HALL = 'balustrade-bay/rau-grand-stairway-second-landing-loc-master-13235.tif', 'balustrade-bay/rau-main-stairway-loc-master-8468.tif', 'stairs/rau-grand-staircase-olympic-1911.jpg'
SWAN = 'survivors/ws_White_Swan_Hotel_Olympic_staircase.jpg'


def box(o, s, *b):
    return [(int(o[0] + x0 * s), int(o[1] + y0 * s), int(o[0] + x1 * s), int(o[1] + y1 * s)) for x0, y0, x1, y1 in b]


A, B, C, D, E = ((10500, 5400), 3.977), ((4300, 6700), 2.613), ((3200, 3800), 3.469), ((1950, 350), 1.633), ((0, 0), 3.527)
CASES = [
    ('newel on A, drop', TIF, box(*A, (142, 400, 208, 800)), box(*A, (118, 400, 130, 800), (227, 400, 240, 800))),
    ('cherub pedestal, drop', TIF, box(*B, (158, 315, 248, 700)), box(*B, (108, 315, 136, 700), (272, 315, 292, 700))),
    ('boat deck, drop left', BOAT, box(*C, (98, 410, 144, 685)), box(*C, (77, 410, 88, 685), (150, 410, 160, 685))),
    ('boat deck, drop right', BOAT, box(*C, (178, 410, 222, 685)), box(*C, (232, 410, 243, 685))),
    ('clock, figures', HALL, box(*D, (168, 280, 214, 490), (278, 280, 322, 490)), box(*D, (150, 280, 160, 500), (328, 280, 336, 500))),
    ('clock, lunette', HALL, box(*D, (150, 125, 335, 185)), box(*D, (150, 280, 160, 500), (328, 280, 336, 500))),
    ('White Swan, drop', SWAN, box(*E, (342, 458, 388, 610)), box(*E, (322, 458, 334, 610), (394, 458, 404, 610))),
]


def lin(v):
    v = v / 255.
    return np.where(v < .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4)


def tone(im, bs):
    return np.concatenate([(lin(np.asarray(im.crop(b).convert('RGB'), np.float32)) @ np.float32([.2126, .7152, .0722])).ravel() for b in bs])


def ratios(im, carved, plain):
    c, p = tone(im, carved), np.median(tone(im, plain))
    return [np.quantile(c, q) / p for q in (.25, .5, .6, .75, .9)]


if __name__ == '__main__':
    a = sys.argv[1:]
    marks = a.pop(a.index('--marks') + 1) if '--marks' in a else None
    a = [x for x in a if x != '--marks']
    todo = CASES
    if a:
        todo, f = [], a.pop(0)
        while a:
            name, c, p = a[0], [tuple(map(int, b.split(','))) for b in a[1].split('+')], [tuple(map(int, b.split(','))) for b in a[2].split('+')]
            todo.append((name, f, c, p)); a = a[3:]
    print(f'{"":26}  q .25   .50   .60   .75   .90')
    kept, tiles = [], []
    for name, f, c, p in todo:
        im = Image.open(f if f[1:2] == ':' else (FOUND + f if todo is CASES else f))
        r = ratios(im, c, p); kept.append(r)
        print(f'{name:26} ' + ' '.join(f'{v:5.2f}' for v in r))
        if marks:
            q = c + p; b = (min(k[0] for k in q) - 60, min(k[1] for k in q) - 60, max(k[2] for k in q) + 60, max(k[3] for k in q) + 60)
            t = im.crop(b).convert('RGB'); d = ImageDraw.Draw(t); w = max(2, t.height // 200)
            for k in c: d.rectangle([k[0] - b[0], k[1] - b[1], k[2] - b[0], k[3] - b[1]], outline=(255, 80, 0), width=w)
            for k in p: d.rectangle([k[0] - b[0], k[1] - b[1], k[2] - b[0], k[3] - b[1]], outline=(0, 200, 255), width=w)
            t.thumbnail((420, 700)); tiles.append(t)
    k = np.array(kept); m = np.exp(np.log(k).mean(0))
    print(f'{"middle":26} ' + ' '.join(f'{v:5.2f}' for v in m)); print('at .75, contrast a third lower and higher: %.2f, %.2f' % (m[3] ** .67, m[3] ** 1.33))
    if marks:
        s = Image.new('RGB', (sum(t.width + 6 for t in tiles), 700)); x = 0
        for t in tiles: s.paste(t, (x, 0)); x += t.width + 6
        s.save(marks, quality=88)
