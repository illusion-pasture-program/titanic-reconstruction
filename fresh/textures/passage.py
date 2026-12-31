"""The working passage on E: two drawn sheets for ship/palette/passage.mjs, and
passage.json beside this file with every size in mm and the place of each piece.

    python fresh/textures/passage.py            # the sheets
    python fresh/textures/passage.py --look     # also passage-look-*.png in out/stage3

passageWall   pressed steel wall: the lower half of three panels.
passageParts  the louvred door in two halves, plates with raised letters and
              two framed notices.

WALL and DOOR. H1598 (Harland & Wolff), Olympic, May 1911, a passage on E deck.
Sister. Sizes by proportion from a door frame of .78, which is inferred, as in
relief.py. Depths of relief and all colours are inferred.
PLATES. H1528, Olympic, the plate over the hoist: raised letters, ends with
notches. The words are inferred from the names of the rooms on Plate IV.
NOTICES. Four framed notices are in the sale list of 1935 (lots 2704 to 2710).
What they said is not known, so below the heading there are only lines.
"""
import json
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image, ImageDraw, ImageFont

from relief import G, HERE, Layer, N
from strokes import Sheet, dome, light, prof, tone

PAINT, UNDER, BRASS, DARK, INK, PAPER, WOOD, IRON = range(8)
MATS = [dict(colour=(.55, .54, .485), rough=.30), dict(colour=(.27, .235, .19), rough=.7), dict(colour=(.62, .42, .17), rough=.32, metal=1),
        dict(colour=(.016, .015, .014), rough=.9), dict(colour=(.02, .019, .018), rough=.6), dict(colour=(.62, .57, .44), rough=.75),
        dict(colour=(.12, .062, .03), rough=.4), dict(colour=(.035, .034, .034), rough=.42)]

WALL = dict(pitch=350, of=3, h=2260, panel=[50, 165, 300, 2145], r=30, rib=22, up=7)
DOOR = dict(w=720, h=1980, cut=950, slats=[105, 1035, 600, 1885], n=9, lower=[112, 375, 608, 820], grille=[112, 105, 608, 262], knob=[621, 926], key=[685, 926],   # H1598: 99 and 35 mm from the edge, .937 of 2.004 up
            finger=[640, 972, 700, 1365], bolt=[676, 1622], rib=16)
PLATE = dict(w=250, h=48)
WORDS = ['STEWARDS', 'LAVATORY', 'PLATE WASHERS', 'LAVATORY & BATH', 'PETTY OFFICERS', 'DRYING ROOM', 'LINEN', 'BOILER CASING', 'EMERGENCY DOOR', 'BATH', 'FIRE HOSE', 'CREW ONLY']
NOTICE = dict(w=300, h=390)


def mask(s, draw, size=4):
    """1 where `draw(d, k)` puts ink; k pixels to a mm, y down as in a picture."""
    im = Image.new('L', (int(s.w * size), int(s.h * size)), 0)
    draw(ImageDraw.Draw(im), size)
    return np.asarray(im.resize((s.H.shape[1], s.H.shape[0]), Image.BOX), np.float32) / 255


def font(px, names=('georgiab.ttf', 'timesbd.ttf')):
    for n in names:
        try:
            return ImageFont.truetype(n, int(px))
        except OSError:
            pass
    return ImageFont.load_default()


def fade(s, x=24, y=0):
    """0 at the sides, so that pieces laid side by side show no step."""
    X = (np.arange(s.H.shape[1]) + .5) * s.px
    k = np.clip(np.minimum(X, s.w - X) / x, 0, 1)[None]
    if y:
        Y = (np.arange(s.H.shape[0]) + .5) * s.px
        k = k * np.clip(np.minimum(Y, s.h - Y) / y, 0, 1)[:, None]
    return (k * k * (3 - 2 * k)).astype(np.float32)


def quiet(s, H0, k):
    """Wear and noise die away toward the seams."""
    s.H = H0 + (s.H - H0) * k
    s.dirt *= k
    s.tone = 1 + (s.tone - 1) * k
    return s


def wall():
    """The lower part of three panels, on a sheet that repeats along the wall.
    The upper half of the wall is the same sheet turned over: so one mesh covers
    a whole length of wall, and the light on it runs through without a step.
    What would look wrong turned over (runs of paint, scuffs) is not on it."""
    w = WALL
    side = w['pitch'] * w['of']
    s = Sheet(side, side, side / N, over=3, seed=1598)
    x0, y0, x1, y1 = w['panel']
    for k in range(-1, w['of'] + 1):
        s.rect(x0 + k * w['pitch'], y0, x1 + k * w['pitch'], y1, prof(('ogee', w['rib'] / 2, w['up']), ('ogee', w['rib'] / 2, -w['up'])), r=w['r'])
    s.wet(1)
    flat = s.H.copy()
    s.H += s.noise(170, octaves=2) * .4                       # pressed sheet is never quite flat
    s.brush(.022)
    s.soil(.30, dust=0, streak=.16).mottle(.02, 90)
    return quiet(s, flat, fade(s))


def whole(name, m):
    """A layer that is one drawing from edge to edge."""
    l = Layer(name)
    l.colour, l.normal, l.rough, l.metal, l.occ, l.height = (m[k] for k in ('colour', 'normal', 'rough', 'metal', 'occ', 'height'))
    assert l.rough.shape == (N, N), l.rough.shape
    return l


def door():
    d, s = DOOR, Sheet(720, 1980, 1.5, over=3, seed=1911)
    r = d['rib']
    for k in ('slats', 'lower'):
        x0, y0, x1, y1 = d[k]
        s.rect(x0 - r, y0 - r, x1 + r, y1 + r, prof(('ogee', r / 2, 5), ('ogee', r / 2, -5)), r=26)
    x0, y0, x1, y1 = d['grille']
    s.rect(x0 - 12, y0 - 12, x1 + 12, y1 + 12, prof(('ovolo', 1.5, 2.5)), r=6)
    for x in (x0 - 5, (x0 + x1) / 2, x1 + 5):
        for y in (y0 - 5, y1 + 5):
            s.screw(x, y, 3.2)
    # Steel leaf: the edges are turned over and riveted flush.
    for x in (22, 698):
        s.row((x, 60), (x, 1930), 170, lambda a, b: s.disc(a, b, 5, prof(('ovolo', 1.5, .5))))
    s.wet(.9)
    s.H += s.noise(210, octaves=2) * .35
    s.brush(.024)
    s.runs(6, [(130, 580, 1870), (130, 580, 800), (130, 580, 100)], h=.3)
    low = np.arange(s.H.shape[0])[:, None] > s.H.shape[0] * .80
    s.chips(.40, UNDER, only=[PAINT], where=low).chips(.10, UNDER, only=[PAINT])
    # The long plate that takes the hands, and round the knob.
    a, b, c, e = d['finger']
    s.rect(a, b, c, e, prof(('ovolo', 2, 2.5)), r=3, mat=IRON)
    for x in (a + 9, c - 9):
        for y in (b + 10, e - 10):
            s.screw(x, y, 3.4, mat=IRON)
    x, y = d['key']
    s.disc(x, y, 13, prof(('ovolo', 1.5, 2.2)), mat=BRASS).disc(x, y + 2, 3, prof(('fillet', .5, -2)), mat=DARK).rect(x - 1.4, y - 7, x + 1.4, y + 2, prof(('fillet', .4, -2)), mat=DARK)
    s.disc(*d['bolt'], 16, prof(('ovolo', 2, 2.5)), mat=BRASS)
    s.soil(.42, dust=.10, streak=.22).hands(625, 940, 85, dirt=.10).hands(670, 1170, 90, dirt=.05).mottle(.022, 90)
    return s


def plates():
    """All the plates on one sheet, two columns."""
    p = PLATE
    s = Sheet(2 * p['w'] + 40, 6 * (p['h'] + 14), 1.25, over=4, seed=1528, mat=BRASS)
    at = []
    for i, _ in enumerate(WORDS):
        x, y = (i % 2) * (p['w'] + 20) + 10, (5 - i // 2) * (p['h'] + 14) + 7
        at.append([x, y, x + p['w'], y + p['h']])
        s.rect(x + 3.5, y + 3.5, x + p['w'] - 3.5, y + p['h'] - 3.5, prof(('line', .8, -1.5)), mat=INK)

    def ink(d, k):
        for (x0, y0, x1, y1), word in zip(at, WORDS):
            size = 27
            f = font(size * k)
            b = d.textbbox((0, 0), word, font=f)
            while b[2] - b[0] > (p['w'] - 34) * k:
                size -= 1
                f = font(size * k)
                b = d.textbbox((0, 0), word, font=f)
            d.text(((x0 + x1) / 2 * k - (b[0] + b[2]) / 2, (s.h - (y0 + y1) / 2) * k - (b[1] + b[3]) / 2), word, font=f, fill=255)
    m = mask(s, ink)
    s.H += np.clip(m * 1.6, 0, 1) * 1.5
    s.M[m > .5] = BRASS
    s.wet(.4, .4).soil(.5, streak=0).mottle(.05, 40)
    return s, at


def notice(k):
    d, s = NOTICE, Sheet(300, 390, 1.4, over=4, seed=12 + k, mat=PAPER)
    s.rect(0, 0, 300, 390, prof(('ovolo', 5, 8), ('flat', 7, 0), ('ogee', 6, -6), ('fillet', 1, -2.5)), mat=WOOD)
    s.rect(19, 19, 281, 371, prof(('flat', 1, 0)), mat=PAPER)

    def ink(q, z):
        f = font(30 * z)
        word = ('NOTICE', 'RULES')[k]
        b = q.textbbox((0, 0), word, font=f)
        q.text((150 * z - (b[0] + b[2]) / 2, 40 * z), word, font=f, fill=255)
        q.rectangle((110 * z, 82 * z, 190 * z, 83.4 * z), fill=255)
        rng = np.random.default_rng(5 + k)
        y = 100
        while y < 350:                              # lines, not words: what it said is lost
            x, end = 38, 262 if rng.random() > .22 else rng.uniform(120, 220)
            while x < end:
                w = min(rng.uniform(6, 24), end - x)
                q.rectangle((x * z, y * z, (x + w) * z, (y + 3.0) * z), fill=190)
                x += w + 4
            y += 9.5 if rng.random() > .15 else 17
    m = mask(s, ink)
    s.M[m > .5] = INK
    s.tone *= 1 - .16 * np.clip(s.noise(60, octaves=3), 0, 1)
    s.soil(.35, streak=0)
    return s


def main():
    began = time.time()
    names, parts = {}, {}

    def make(name, s):
        parts[name] = (s, s.maps(MATS, dark=0), s.px * s.over)
        print(f'{name}: {s.strokes} strokes')
        return parts[name][1:]
    walls, bits = whole('passageWall', make('wall', wall())[0]), Layer('passageParts')
    d, m = DOOR, make('door', door())
    bits.put('doorLow', *m, (0, 0, d['w'], d['cut']), 0, 0)
    bits.put('doorUp', *m, (0, d['cut'], d['w'], d['h']), 504, 0)
    s, at = plates()
    m = make('plates', s)
    bits.put('plates', *m, (0, 0, s.w, s.h), 0, 706)
    for i in range(2):
        bits.put('notice' + str(i), *make('notice' + str(i), notice(i)), (0, 0, NOTICE['w'], NOTICE['h']), 456 + i * 232, 706)
    for l in (walls, bits):
        l.save()
        names.update(l.at)
    with open(os.path.join(HERE, 'passage.json'), 'w') as q:
        json.dump(dict(wall=WALL, door=DOOR, plate=PLATE, words=WORDS, plates=at, notice=NOTICE, at=names), q, indent=1)
    if '--look' in sys.argv:
        look = os.path.join(HERE, '..', 'out', 'stage3')
        for n, (s, m, px) in parts.items():
            k = dict(lamp=(-s.w * .8, s.h * .4, 600), power=1.5)
            Image.fromarray(np.hstack([((m['normal'] * .5 + .5) * 255).astype(np.uint8), tone(light(m, px, grey=True, **k)), tone(light(m, px, **k))])).save(f'{look}/passage-look-{n}.png')
    print(f'{N} x {N}, margin {G}, {time.time() - began:.1f}s')


if __name__ == '__main__':
    main()
