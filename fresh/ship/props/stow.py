"""The faces of packed goods, in millimetres, one drawing for all packages of a shape.
Evidence: crew/props/stow.md. Each is laid on a package of any size, so the sizes here
are those of a middling one. No mark of an owner is drawn here: those are stow-mark.
Stencilled words are set in a font of this computer; no photograph is used."""
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter

from strokes import Sheet, dome, prof

PINE = dict(colour=(.47, .335, .195), rough=.80, metal=0)      # store/pine, sawn and new
PALE = dict(colour=(.56, .42, .26), rough=.82, metal=0)        # another board of the same
DARK = dict(colour=(.022, .017, .012), rough=.95, metal=0)     # the gap between two boards
INK = dict(colour=(.030, .028, .027), rough=.75, metal=0)      # lamp-black through a stencil
IRON = dict(colour=(.10, .095, .09), rough=.55, metal=.6)      # nails, hoops
JUTE = dict(colour=(.37, .28, .165), rough=.95, metal=0)       # sacking
ROPE = dict(colour=(.42, .32, .19), rough=.92, metal=0)
CANVAS = dict(colour=(.57, .53, .43), rough=.93, metal=0)
CLOTH = dict(colour=(.70, .67, .60), rough=.92, metal=0)       # stockinet round frozen meat
OAK = dict(colour=(.30, .20, .115), rough=.72, metal=0)        # staves
HIDE = dict(colour=(.10, .055, .032), rough=.48, metal=0)      # trunk covering
PAINTED = dict(colour=(.045, .052, .042), rough=.62, metal=0)  # canvas painted dark, on a cheaper trunk
WILLOW = dict(colour=(.36, .25, .13), rough=.70, metal=0)
BRASS = dict(colour=(.55, .38, .16), rough=.42, metal=1)
BLUE = dict(colour=(.05, .07, .16), rough=.9, metal=0)
STRAW = dict(colour=(.50, .40, .20), rough=.95, metal=0)
PATCH = dict(colour=(.45, .35, .22), rough=.95, metal=0)
STAIN = dict(colour=(.40, .22, .16), rough=.92, metal=0)       # old blood in the cloth
BOTTLE = dict(colour=(.022, .034, .016), rough=.22, metal=0)   # dark green glass, full
BROWN = dict(colour=(.040, .022, .010), rough=.24, metal=0)
PAPER = dict(colour=(.66, .62, .52), rough=.88, metal=0)
CARD = dict(colour=(.52, .43, .29), rough=.9, metal=0)
BLUED = dict(colour=(.42, .49, .54), rough=.88, metal=0)
SHADE = dict(colour=(.17, .15, .12), rough=.95, metal=0)
W0, W1, GAP, BLACK, NAIL = range(5)
WOOD = [PINE, PALE, DARK, INK, IRON]


def words(s, text, x, y, high, broad=None, mat=BLACK, font='STENCIL.TTF', worn=.30, seed=3, turn=0):
    """Text about (x, y), letters `high` mm, put on with a brush through a stencil."""
    f = ImageFont.truetype(os.path.join(os.environ.get('WINDIR', 'C:/Windows'), 'Fonts', font), 200)
    a, cap = f.getbbox(text), f.getbbox('H')
    g = Image.new('L', (a[2] - a[0] + 20, cap[3] - cap[1] + 60), 0)
    ImageDraw.Draw(g).text((10 - a[0], 30 - cap[1]), text, font=f, fill=255)
    k = high / s.px / (cap[3] - cap[1])
    g = g.resize((max(1, int(broad / s.px)) if broad else max(1, int(g.size[0] * k)), max(1, int(g.size[1] * k))), Image.LANCZOS)
    if turn:
        g = g.rotate(turn, Image.BICUBIC, expand=True)
    m = np.asarray(g, np.float32) / 255
    r = np.random.default_rng(seed)
    q = gaussian_filter(r.standard_normal(m.shape), (3 / s.px, 9 / s.px))
    on = (m > .4) & (m + .25 * q / q.std() > worn)
    i, j = int((s.h - y) / s.px - m.shape[0] / 2), int(x / s.px - m.shape[1] / 2)
    i0, j0, i1, j1 = max(0, i), max(0, j), min(s.M.shape[0], i + m.shape[0]), min(s.M.shape[1], j + m.shape[1])
    s.M[i0:i1, j0:j1][on[i0 - i:i1 - i, j0 - j:j1 - j]] = mat


def boards(s, edges, along=True, gap=3.):
    """Sawn boards between `edges`, lengthwise or upright, no two alike."""
    n = s.noise(260, 5, 2) if not along else s.noise(5, 260, 2)
    n = n if not along else s.noise(260, 5, 2)
    s.H += .35 * n
    s.tone *= 1 + .07 * n
    r = s.rng
    for a, b in zip(edges[:-1], edges[1:]):
        lo, hi = int((s.h - b) / s.px), int((s.h - a) / s.px)
        cut = (slice(max(0, lo), hi), slice(None)) if along else (slice(None), slice(int(a / s.px), int(b / s.px)))
        s.tone[cut] *= 1 + r.uniform(-.13, .10)
        s.H[cut] += r.uniform(-.6, .6)
        if r.random() < .45:
            s.M[cut] = W1
    for e in edges[1:-1]:
        if along:
            s.rect(0, e - gap / 2, s.w, e + gap / 2, prof(('flat', 1, 0)), level=-6, mode='set', mat=GAP)
        else:
            s.rect(e - gap / 2, 0, e + gap / 2, s.h, prof(('flat', 1, 0)), level=-6, mode='set', mat=GAP)


def nails(s, xs, ys):
    for x in xs:
        for y in ys:
            s.disc(x + s.rng.uniform(-3, 3), y + s.rng.uniform(-3, 3), 3.4, prof(('flat', 1, 0)), mat=NAIL)


def rim(s, w=5, k=.55):
    """The edge of a face lies in the shade of its neighbour."""
    y, x = np.mgrid[:s.H.shape[0], :s.H.shape[1]]
    d = np.minimum(np.minimum(x, s.H.shape[1] - 1 - x), np.minimum(y, s.H.shape[0] - 1 - y)) * s.px
    s.tone *= k + (1 - k) * np.clip(d / w, 0, 1)
    return s


def case():
    s = Sheet(900, 600, 5.2, seed=11)
    boards(s, [0, 148, 305, 452, 600])
    for x in (0, 800):                                         # battens at both ends, clenched
        s.rect(x, 0, x + 100, 600, prof(('line', 3, 18)), mode='max', mat=W1)
    nails(s, (32, 68, 832, 868), (40, 110, 190, 265, 345, 415, 490, 560))
    return rim(s, 9)


def end():
    s = Sheet(620, 600, 5.6, seed=12)
    boards(s, [0, 200, 398, 600])
    for y in (0, 505):
        s.rect(0, y, 620, y + 95, prof(('line', 3, 18)), mode='max', mat=W1)
    nails(s, (30, 200, 420, 590), (30, 66, 534, 570))
    return rim(s, 9)


def small():
    s = Sheet(500, 280, 4.2, seed=13)                          # a wine case: three boards, no battens
    boards(s, [0, 96, 190, 280], gap=2)
    nails(s, (10, 490), (24, 70, 118, 165, 212, 258))
    return rim(s, 6)


def lid():
    s = Sheet(560, 380, 6., seed=14)
    boards(s, [0, 95, 190, 288, 380], gap=3)
    nails(s, (12, 548), (25, 70, 120, 165, 215, 260, 312, 355))
    return rim(s, 7)


def beer():
    s = Sheet(580, 270, 4.4, seed=15)                          # Hibbert's cases, 1912: a hand hole in the end board
    boards(s, [0, 132, 270], gap=2)
    s.rect(225, 176, 355, 214, prof(('line', 4, -16)), r=19, mode='set', level=0, mat=GAP)
    s.rect(238, 184, 342, 206, prof(('flat', 1, 0)), r=11, level=-16, mode='set', mat=GAP)
    nails(s, (12, 568), (28, 100, 165, 240))
    words(s, 'BOTTLED', 290, 92, 34, seed=5)
    words(s, 'BEER', 290, 42, 34, seed=6)
    return rim(s, 6)


def slats():
    s = Sheet(750, 400, 5.6, seed=16, mat=GAP)                 # what is behind the slats shows dark and strawy
    n = s.noise(40, 14, 2)
    s.H += -22 + 4 * n
    s.M[n > .15] = 5
    e = [0, 92, 104, 196, 208, 296, 308, 400]
    for a, b in zip(e[::2], e[1::2]):
        s.rect(0, a, 750, b, prof(('line', 1, 1)), level=0, mode='set', mat=W0 if s.rng.random() < .6 else W1)
    for x in (0, 345, 690):
        s.rect(x, 0, x + 60, 400, prof(('line', 2, 14)), level=0, mode='set', mat=W1)
    s.tone *= 1 + .08 * s.noise(200, 5, 2)
    nails(s, (20, 42, 375, 710, 730), (24, 70, 128, 172, 232, 274, 332, 376))
    return rim(s, 7)


REST = 18                                                      # battens on the lid, on which the next case rests


def rests(s, at, wide):
    """The dark joint under the case above, with the ends of the battens in it."""
    s.rect(0, s.h - REST, s.w, s.h, prof(('flat', 1, 0)), level=-16, mode='set', mat=GAP)
    for x in at:
        s.rect(x - wide / 2, s.h - REST, x + wide / 2, s.h, prof(('line', 1, 1)), level=4, mode='set', mat=W1)


def egg():
    """Long side of a case of 1,440 eggs: slats, wood wool behind, a partition in the middle."""
    s = Sheet(1200, 420, 6., seed=31, mat=GAP)
    n = s.noise(46, 12, 2)
    s.H += -20 + 5 * n
    s.M[n > -.1] = 5
    e = [0, 92, 103, 195, 206, 298, 309, 402]
    for a, b in zip(e[::2], e[1::2]):
        s.rect(0, a, 1200, b, prof(('line', 1, 1)), level=0, mode='set', mat=W0 if s.rng.random() < .6 else W1)
    s.tone *= 1 + .08 * s.noise(240, 5, 2)
    nails(s, (9, 590, 610, 1191), (24, 70, 128, 172, 230, 274, 332, 380))
    rests(s, (90, 600, 1110), 70)
    return rim(s, 7)


def eggend():
    """Its end, close boarded between two battens, with what is in it. Words inferred; the count: New Zealand Herald, 5 March 1912."""
    s = Sheet(550, 420, 5., seed=32)
    boards(s, [0, 134, 268, 402], gap=2)
    for x in (0, 480):
        s.rect(x, 0, x + 70, 402, prof(('line', 3, 16)), mode='max', mat=W1)
    nails(s, (22, 48, 502, 528), (34, 100, 168, 236, 300, 368))
    words(s, 'EGGS', 275, 235, 62, seed=8)
    words(s, '1440', 275, 150, 44, seed=9)
    rests(s, (275,), 550)
    return rim(s, 7)


def egglid():
    """The lid: boards lengthwise under three battens, nailed down on the wood wool."""
    s = Sheet(1200, 550, 7., seed=33)
    boards(s, [0, 138, 274, 412, 550], gap=5)
    for x in (90, 600, 1110):
        s.rect(x - 35, 0, x + 35, 550, prof(('line', 3, 18)), mode='max', mat=W1)
    nails(s, (72, 108, 582, 618, 1092, 1128), (30, 105, 170, 240, 310, 380, 445, 520))
    return rim(s, 7)


def weave(s, mm, amp=.5, tone=.06):
    r = s.rng
    n = lambda a, b: (lambda q: q / q.std())(gaussian_filter(r.standard_normal(s.H.shape), (a / s.px, b / s.px)))
    s.H += amp * (n(1.5, 16) + n(16, 1.5)) + mm * n(26, 45)
    s.tone *= 1 + tone * (n(2, 14) + n(14, 2)) * .5 + .05 * n(60, 60)


def sack():
    s = Sheet(800, 480, 6.2, seed=17)
    weave(s, 3)
    return sewn(s, 1)


def sewn(s, mat):
    """The mouth and the bottom of a bag, drawn together with twine, and the creases that run from them."""
    r = s.rng
    y, x = np.mgrid[:s.H.shape[0], :s.H.shape[1]] * s.px
    for x0, to in ((26, 1), (s.w - 26, -1)):
        for v in np.arange(9, s.h, 17):
            s.path([(x0 - 5, v), (x0 + 5, v + 7)], 2.2, prof(('line', 2, 2)))
        s.path([(x0 + 9 * to, 0), (x0 + 9 * to, s.h)], 2.6, prof(('flat', 1, 0)), mat=mat)
        d = np.clip((x - x0) * to, 0, None)
        s.H += 7 * np.exp(-d / 90) * np.sin(y / (17 + 5 * r.random()) + r.uniform(0, 6) + d / 160)
    s.tone *= 1 - .22 * np.clip(1 - np.minimum(y, s.h - y) / 60, 0, 1)      # the folds beneath lie in shade
    return s


def blots(s, n, deep=.72):
    y, x = np.mgrid[:s.H.shape[0], :s.H.shape[1]] * s.px
    for _ in range(n):
        a, b, r = s.rng.uniform(0, s.w), s.rng.uniform(0, s.h), s.rng.uniform(35, 110)
        s.tone *= 1 - (1 - deep) * np.clip(1.6 - np.hypot(x - a, (y - b) * 1.5) / r + .5 * s.noise(50, 50, 2) * .4, 0, 1)
    return s


def sackold():
    s = Sheet(800, 480, 6.2, seed=27)                           # mended once, and stood in the wet
    weave(s, 5, .6, .07)
    s.tone *= .84
    s.rect(470, 150, 610, 270, prof(('line', 3, 3)), turn=4, mode='max', mat=2)
    s.path([(468, 146), (612, 156), (606, 276), (464, 266), (468, 146)], 4, prof(('line', 2, 2)), mat=1)
    return sewn(blots(s, 5), 1)


def mailbag():
    s = Sheet(700, 400, 4.6, seed=18)
    weave(s, 4.5, .35, .035)
    for y in (70, 88):                                          # two blue threads in the web
        s.path([(0, y), (700, y + 2)], 2.6, prof(('flat', 1, 0)), mat=2)
    words(s, 'MAIL', 350, 225, 92, mat=1, worn=.36, seed=9)
    return sewn(blots(s, 3, .82), 0)


def mailold():
    s = Sheet(700, 400, 4.6, seed=28)                           # no word on it: only the threads and the dirt of the road
    weave(s, 6, .4, .045)
    s.tone *= .82
    for y in (300, 318):
        s.path([(0, y), (700, y + 2)], 2.6, prof(('flat', 1, 0)), mat=2)
    return sewn(blots(s, 7, .70), 0)


def bottles():
    s = Sheet(350, 440, 1.6, seed=29, mat=1)                    # the butts of twenty bottles in a bin, dark between
    for i in range(4):
        for j in range(5):
            x, y = 87.5 * (i + .5), 88 * (j + .5)
            m = 2 if s.rng.random() < .22 else 0
            s.disc(x, y, 38, prof(('ovolo', 6, 8)), level=0, mode='set', mat=m)
            s.disc(x, y, 26, prof(('line', 14, -14)), level=8, mode='set', mat=m)
    s.tone *= 1 + .18 * s.noise(45, 45, 2)                      # dust
    return s


def letters():
    s = Sheet(420, 420, 2.4, seed=30, mat=2)
    r = s.rng
    for k in range(46):
        x, y, m = r.uniform(0, 420), r.uniform(0, 420), int(r.choice([0, 0, 0, 1, 4]))
        t = r.uniform(0, 180)
        s.rect(x - 66, y - 42, x + 66, y + 42, prof(('line', 1, 1)), turn=t, level=1 + k * .25, mode='set', mat=2)
        s.rect(x - 64, y - 40, x + 64, y + 40, prof(('line', 1, 1)), turn=t, level=1 + k * .25, mode='set', mat=m)
        c, q = np.cos(np.radians(t)), np.sin(np.radians(t))
        for row in (-8, 4, 16):                                 # an address, not to be read
            a, b, w = -22, row, r.uniform(28, 58)
            s.path([(x + a * c - b * q, y + a * q + b * c), (x + (a + w) * c - b * q, y + (a + w) * q + b * c)], 2, prof(('flat', 1, 0)), mat=3)
    return s


def bale():
    s = Sheet(900, 600, 7., seed=19)
    weave(s, 7, 1.0, .07)
    for x in (150, 450, 750):
        s.path([(x, 0), (x + 12, 300), (x, 600)], 11, dome(11, 11), mat=1)
    s.path([(0, 300), (900, 306)], 11, dome(11, 11), mat=1)
    return rim(s, 40, .6)


def head():
    s = Sheet(620, 620, 6., seed=20)                            # the head of a cask, sunk inside the chime
    boards(s, [0, 110, 240, 380, 505, 620], along=False, gap=2)
    t = np.linspace(0, 2 * np.pi, 49)                           # only the rim lies in the shade of the chime
    s.path([(310 + 300 * np.cos(a), 310 + 300 * np.sin(a)) for a in t], 14, prof(('flat', 1, 0)), mat=2)
    y, x = np.mgrid[:s.H.shape[0], :s.H.shape[1]] * s.px
    s.tone *= 1 - .45 * np.clip((np.hypot(x - 310, y - 310) - 200) / 100, 0, 1)
    return s


def staves():
    s = Sheet(480, 880, 7., seed=21)
    boards(s, [0, 58, 122, 181, 240, 300, 358, 421, 480], along=False, gap=2)
    for y in (40, 205, 675, 840):
        s.rect(0, y - 24, 480, y + 24, prof(('flat', 1, 0)), level=3, mode='set', mat=NAIL)
    return s


def trunk():
    s = Sheet(950, 550, 6., seed=22)
    s.H += .6 * s.noise(7, 7, 2)
    s.tone *= 1 + .10 * s.noise(60, 60, 2)
    for y in (110, 275, 440):                                   # ash slats with brass at the ends
        s.rect(0, y - 24, 950, y + 24, prof(('ovolo', 12, 12)), mode='max', mat=1)
        for x in (0, 890):
            s.rect(x, y - 27, x + 60, y + 27, prof(('ovolo', 12, 14)), mode='max', mat=2)
    s.rect(425, 375, 525, 500, prof(('line', 3, 5)), mode='max', mat=2)      # lock
    s.rect(0, 0, 950, 26, prof(('line', 3, 6)), mode='max', mat=1)
    s.rect(0, 388, 950, 393, prof(('flat', 1, 0)), level=-6, mode='set', mat=3)
    return rim(s, 9)


def valise():
    s = Sheet(850, 480, 6., seed=24)                            # a plain trunk in painted canvas, two straps round it
    weave(s, 1.5, .3, .05)
    for y in (6, 474):
        s.rect(0, y - 18, 850, y + 18, prof(('line', 3, 5)), mode='max', mat=1)
    for x in (0, 806):
        s.rect(x, 0, x + 44, 480, prof(('line', 3, 5)), mode='max', mat=1)
    for x in (215, 635):
        s.rect(x - 22, 0, x + 22, 480, prof(('ovolo', 6, 7)), mode='max', mat=1)
        s.rect(x - 32, 300, x + 32, 356, prof(('line', 3, 11)), mode='max', mat=2)
        s.rect(x - 19, 313, x + 19, 343, prof(('flat', 1, 0)), level=6, mode='set', mat=1)
    s.rect(0, 336, 850, 341, prof(('flat', 1, 0)), level=-5, mode='set', mat=3)
    s.rect(385, 296, 465, 366, prof(('line', 3, 6)), mode='max', mat=2)
    return rim(s, 9)


def hamper():
    s = Sheet(500, 300, 4.6, seed=25)                           # willow, woven over upright stakes
    y, x = np.mgrid[:s.H.shape[0], :s.H.shape[1]] * s.px
    row = np.floor(y / 14)
    s.H += 5 * np.sin(np.pi * (x / 42 + row)) * np.abs(np.sin(np.pi * y / 14)) ** .5
    s.tone *= .72 + .34 * np.abs(np.sin(np.pi * y / 14)) ** .6
    s.tone *= 1 + .10 * np.sin(np.pi * (x / 42 + row)) + .07 * s.noise(80, 6, 2)
    for v in (10, 290):
        s.rect(0, v - 10, 500, v + 10, dome(10, 9), mode='max', mat=1)
    s.path([(0, 215), (500, 215)], 8, dome(8, 8), mat=1)        # where the lid meets it
    return rim(s, 8)


def meat():
    s = Sheet(500, 1000, 7.5, seed=23)
    n = s.noise(60, 420, 2)
    s.H += 9 * n
    s.tone *= 1 + .06 * n + .05 * s.noise(90, 90, 2)
    weave(s, 2, .3, .02)
    # Highland Rover, 1911: a small mark in outline on the cloth, not a word; blood has come through.
    s.path([(250, 640), (285, 590), (250, 540), (215, 590), (250, 640)], 6, prof(('flat', 1, 0)), mat=1)
    s.M[(s.noise(70, 130, 3) > 1.55) & (s.M == 0)] = 2
    s.path([(250, 0), (258, 500), (250, 1000)], 4, prof(('line', 2, 3)), mat=0)      # sewn up lengthwise
    return s


def draw():
    return {
        'case': (case(), WOOD), 'end': (end(), WOOD), 'small': (small(), WOOD), 'lid': (lid(), WOOD), 'beer': (beer(), WOOD), 'slats': (slats(), WOOD + [STRAW]),
        'egg': (egg(), WOOD + [STRAW]), 'eggend': (eggend(), WOOD), 'egglid': (egglid(), WOOD),
        'sack': (sack(), [JUTE, ROPE]), 'sackold': (sackold(), [JUTE, ROPE, PATCH]), 'mailbag': (mailbag(), [CANVAS, INK, BLUE]), 'mailold': (mailold(), [CANVAS, INK, BLUE]),
        'bottles': (bottles(), [BOTTLE, DARK, BROWN]), 'letters': (letters(), [PAPER, CARD, SHADE, INK, BLUED]), 'bale': (bale(), [JUTE, ROPE]),
        'head': (head(), [OAK, PINE, DARK, INK, IRON]), 'staves': (staves(), [OAK, OAK, DARK, INK, IRON]),
        'trunk': (trunk(), [HIDE, OAK, BRASS, DARK]), 'valise': (valise(), [PAINTED, HIDE, BRASS, DARK]), 'hamper': (hamper(), [WILLOW, WILLOW]), 'meat': (meat(), [CLOTH, BLUE, STAIN]),
    }
