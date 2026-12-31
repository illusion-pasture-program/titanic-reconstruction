"""The band of scrolls on the lock rail of the corridor door of B-58, drawn by hand
after H1728. There it is some 70 pixels long and 14 high: a dark line round it, and
a rosette every 69 mm, darker than the ground. What lies between, a waving stem with
leaves, is only hinted at by lighter and darker spots: its form is inferred.

Whites and gilt are the store's enamel-white and gilt-old.
"""
import math

import numpy as np

from strokes import Sheet, dome, prof

WHITE, GILT, SHADE = 0, 1, 2
MATS = [dict(colour=(.80, .77, .685), rough=.32, metal=0), dict(colour=(.192, .126, .056), rough=.54, metal=1), dict(colour=(.50, .46, .385), rough=.45, metal=0)]
LONG, TALL, PITCH = 476, 93, 68.0


def draw():
    s = Sheet(LONG, TALL, .5, over=2, seed=58)
    m, x = TALL / 2, np.linspace(10, LONG - 10, 900)
    wave = lambda t: m + 15 * np.sin(t / PITCH * 2 * math.pi)
    s.path(np.stack([x, wave(x)], 1), 1.5, dome(1.5, 1.0), mat=SHADE)
    for i in range(7):
        c = (i + .5) * PITCH
        # The rosette, dark, in the middle of each repeat.
        s.disc(c, m, 13.5, dome(13.5, 1.2), mat=SHADE)
        s.rosette(c, m, 12.5, 8, 2.0, .2, mat=SHADE)
        s.disc(c, m, 3.6, dome(3.6, 1.8), mat=GILT)
        for k in (-1, 1):
            q = c + k * PITCH / 4
            y = float(wave(q))
            up = 1 if y > m else -1
            # A tendril that rolls up from the stem, and two leaves beside it.
            t = np.linspace(0, 1, 26)
            r, a = 10.5 * (1 - .78 * t), up * (math.pi * .5 - 4.6 * t * k)
            s.path(np.stack([q + r * np.cos(a), y - up * 11 + r * np.sin(a)], 1), 1.2, dome(1.2, .9), mat=SHADE)
            for b in (-.55, .55):
                if not 18 < q + (9 if b > 0 else -9) < LONG - 18:
                    continue
                s.leaf(q + 9 * (1 if b > 0 else -1), y + up * 5, 17, 6.5, up * b if b > 0 else math.pi + up * b, h=1.2, mat=SHADE)
    # The dark line round it, 4 mm in from the edge, mitred.
    edge = prof(('flat', 4, 0), ('line', .3, .5), ('flat', 2.2, 0), ('line', .3, -.5), ('flat', .5, 0))
    s.rect(0, 0, LONG, TALL, edge, mode='add')
    for p, q in (((4, 4), (LONG - 4, 4)), ((4, TALL - 4), (LONG - 4, TALL - 4)), ((5, 4), (5, TALL - 4)), ((LONG - 5, 4), (LONG - 5, TALL - 4))):
        s.path([p, q], 1.4, prof(('flat', 1.4, 0), start=.4), mode='max', level=0, mat=GILT)
    return {'band': (s, MATS)}
