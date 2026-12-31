"""The running band of the forward grand staircase: bell, fan of leaves, ring of
roses, fan, bell. One field for beam-leaf-band and hall-frieze.

From a surviving length of it, stair_moulding_close.jpg: its left part shows the
whole run from the middle of the ring to the middle of the bell. Height and
normal map were made of that half, laid over it, and mirrored: so both ends lie
in the middle of a ring and the pieces join. Real ones are cut by hand and no
half is quite the mirror of the other.
"""
import os
import numpy as np
from _relief import Carving, blur, grey, oak, read, settle, slopes, unit

MAPS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'beam-leaf-band')
# The moulding under the carving, in parts of the whole depth, foot to head: a
# rounded foot, a hollow deepest close under the head. Read from the sawn end in
# stair_moulding_12in_section.jpg, the moulding stood upright as the room leans it.
UNDER = [.13, .25, .26, .23, .19, .14, .09, .05, .02, 0, .03]


def field():
    photo = grey(read(os.path.join(MAPS, 'half.jpg')))
    h = settle(grey(read(os.path.join(MAPS, 'height.png'))), photo, (6, 3))
    n = slopes(settle(read(os.path.join(MAPS, 'normal.jpg')), h, (6, 3)))
    # The foot is the moulding's own.
    y = (np.arange(h.shape[0]) + .5)[:, None] / h.shape[0]
    foot = np.clip((.962 - y) / .012, 0, 1)
    h, n = h * foot, n * foot[..., None]
    # Mirrored about both ends. A form that is cut by the middle is level there.
    h = np.hstack([h, h[:, ::-1]])
    n = np.hstack([n, n[:, ::-1] * (-1, 1)])
    x = np.arange(h.shape[1])
    d = np.minimum(np.abs(x - h.shape[1] / 2 + .5), np.minimum(x, x[::-1]) + .5)
    n[..., 0] *= np.clip(d / 6, 0, 1)
    return np.float32(blur(np.float32(h), .8)), unit(np.dstack([-n[..., 0], n[..., 1], np.ones(h.shape)])) * .5 + .5


def carving(wide, tall, deep):
    h, n = field()
    k = deep * 1000 * .9
    return Carving(h, n, wide=wide, tall=tall, deep=deep * .82, floor=.02, curve=1., ground=.6, px=.25, fine=.14, broad=.7, cuts=1., least=20,
                   runs=True, steps=(round(wide / .028), 9), under=[v * k for v in UNDER])


def wood(wide):
    """The oak of the store, its grain along the band and mirrored with it, so that
    it runs on over the joint."""
    along = oak(turn=True)
    return lambda x, y: along(np.minimum(x, wide * 1000 - x), y)


def ends_off(m, wide):
    """Without the walls of the two ends: there the next piece goes on."""
    x = m['v'][m['f']][:, :, 0]
    out = (np.ptp(x, axis=1) < 1e-6) & ((x[:, 0] < 1e-6) | (x[:, 0] > wide * 1000 - 1e-6))
    out[:m['front']] = False
    return {**m, 'f': m['f'][~out]}
