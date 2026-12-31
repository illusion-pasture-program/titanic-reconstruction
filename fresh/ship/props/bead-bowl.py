"""Drawn relief of the bead lamp: one leaf of the rim, one lobe of the boss, a
quarter of the bud. Drawn by hand from the lamp sold in 2009 and the pair of
2024; no photograph is copied. Colour and gloss are the store's ormolu."""
import math

from strokes import Sheet, dome, prof

GILT = [dict(colour=(.91, .65, .31), rough=.34, metal=1)]


def curve(p, q, bow, n=9):
    """Points from p to q, bowed sideways."""
    dx, dy = q[0] - p[0], q[1] - p[1]
    k = 1 / math.hypot(dx, dy)
    return [(p[0] + dx * t - dy * k * bow * math.sin(math.pi * t), p[1] + dy * t + dx * k * bow * math.sin(math.pi * t)) for t in (i / (n - 1) for i in range(n))]


def lobe(s, p, q, bow, w, h, groove=0):
    """A leaf lobe: narrow at its root, broad and round at the tip."""
    pts = curve(p, q, bow)
    s.path(pts, [w * (.30 + .20 * min(1, 1.5 * i / 8)) for i in range(9)], dome(w * .5, h), mode='max', level=s.base)
    if groove:
        s.path(pts[1:-2], w * .06, prof(('cavetto', w * .06, -h * groove)))


def band():
    """One of twelve: foot at the outside of the rim, tips at the inside."""
    w, h = 73.0, 22.0
    s = Sheet(w, h, .36)
    s.on(0)
    m = w / 2
    for a in (-1, 1):
        # Three lobes on each side of the eye; where two units meet, a plain
        # field narrowing to the inside.
        # They lie shoulder to shoulder, parted by narrow bent slits.
        for x0, x1, h in ((24.5, 28.6, 1.5), (16.0, 18.6, 1.9), (7.6, 8.4, 2.3)):
            pts = curve((m + a * x0, -2), (m + a * x1, 16.0), a * 1.4)
            s.path(pts, [6.4 - .12 * i for i in range(9)], prof(('ovolo', 4.2, h * .8), ('line', 2.2, h * .2)), mode='max', level=0)
        for x0, x1, y1 in ((20.2, 23.6, 12.5), (11.8, 13.6, 13.5)):
            s.path(curve((m + a * x0, .3), (m + a * x1, y1), a * 1.8), [.35, .45, .6, .75, .95, 1.1, 1.2, 1.1, .6], prof(('cavetto', 1.2, -1.3)))
        for x0, x1 in ((16.2, 18.4), (7.6, 8.8), (25.6, 28.4)):
            s.path(curve((m + a * x0, 1), (m + a * x1, 11.0), a * 1.6), .4, prof(('cavetto', .4, -.6)))
    s.disc(m, 6.5, 4.4, dome(4.4, 1.2), ry=6, mode='max', level=0)
    for y, r in ((15.4, 2.1), (11.6, 1.8)):
        s.disc(m, y, r, dome(r, 2.6), mode='max', level=0)
    s.soil(.35, reach=2)
    return s


def leaf():
    """A lobe of the boss, an eighth: x round it, y from the collar outward."""
    w, h = 32.0, 40.0
    s = Sheet(w, h, .36)
    s.on(0)
    for a in (-1, 1):
        lobe(s, (16 + a * 4.0, 2), (16 + a * 11.0, 25), a * -4.0, 9.5, 2.8, .3)
        lobe(s, (16 + a * 10.0, 2), (16 + a * 14.0, 18), a * -1.5, 6.5, 2.0)
    # The curl in the middle of the leaf, and the rib that runs out of it.
    s.path([(16 + (5.0 - 3.4 * t) * math.cos(1.2 + 6.5 * t), 11 + (5.0 - 3.4 * t) * math.sin(1.2 + 6.5 * t)) for t in (i / 20 for i in range(21))], 1.3, dome(1.3, 1.6))
    s.path([(16, 17), (16, 36)], .7, prof(('cavetto', .7, -.8)))
    for i in range(4):
        s.path([(6.5 + i * 6.3, 36), (6.8 + i * 6.1, 40)], .6, prof(('cavetto', .6, -.7)))
    s.soil(.4, reach=2)
    return s


def bud():
    """A quarter of the bud: overlapping scales, y from its neck to its point."""
    w, h = 22.0, 32.0
    s = Sheet(w, h, .4)
    s.on(0)
    for row in range(4, -1, -1):
        for k in range(-1, 3):
            x, y = (k + (.5 if row % 2 else 0)) * 11 + 5.5, row * 6.0
            s.path([(x, y - 3), (x, y + 3), (x, y + 8), (x, y + 11)], [5.6, 6.0, 3.9, .5], prof(('ovolo', 1.2, .8), ('line', 4.8, .7)), mode='max', level=(4 - row) * .8)
    s.soil(.35, reach=2)
    return s


def draw():
    return {'band': (band(), GILT), 'leaf': (leaf(), GILT), 'bud': (bud(), GILT)}
