"""The face of the furnace front, as days of hard steaming leave it, and the
fire behind it. On the casting nothing is drawn but its skin; all its parts are
modelled.

Each mark has its cause. Smoke puffs out over the hood when the door is opened,
so soot climbs from there to the crown, and a little stands over every air hole.
The iron beside the door is the hottest: its paint is gone and it has a brown
scale. What the rake pulls over the sill leaves ash below it. Inferred
throughout: no photograph shows a furnace front of these ships after use. The
colours are the store's iron-scorched, soot and ash-grey; the brown is iron
oxide between iron-scorched and rust.

Millimetres: x to the right hand, y up from the lower edge of the front, which
is 126 below the axis of the furnace; x = 670 is the middle."""
import math

import numpy as np
from scipy.spatial import cKDTree

from strokes import Sheet, blur

W, H, MID, AXIS = 1340, 800, 670, 126
MATS = [dict(colour=(.0300, .0255, .0232), rough=.80, metal=0), dict(colour=(.0165, .0157, .0152), rough=.97, metal=0),
        dict(colour=(.0560, .0370, .0265), rough=.72, metal=0), dict(colour=(.120, .108, .094), rough=1, metal=0)]
HOLES = [(497 * math.cos(math.radians(a)), 497 * math.sin(math.radians(a))) for a in (14, 27, 39.5, 52, 64, 76)] + [(225, 400)]


def step(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# --- the fire ------------------------------------------------------------------
# After photographs of coal fires seen through open fire doors, in
# titanic-references/found/furnace-front: a locomotive at Dollywood (fist-size
# lumps, crust nearly black to dull red, white and yellow only in the gaps), a
# hand-fired heating boiler (fresh lumps black before the flame) and a bed seen
# from above (grey ash on the crust). Heat runs from 0 to 1 and lies where other
# sheets hold metal: 1 is the store's fire-white, .75 fire-bright, .5 fire-red.
class Glow(Sheet):
    heat = None

    def maps(self, mats, **k):
        q, n = super().maps(mats, **k), self.over
        h, w = q['metal'].shape
        q['metal'] = np.clip(self.heat[:h * n, :w * n].reshape(h, n, w, n).mean((1, 3)), 0, 1)
        return q


COAL = [dict(colour=(.0090, .0086, .0084), rough=.90), dict(colour=(.0150, .0132, .0122), rough=1), dict(colour=(.085, .077, .067), rough=1)]


def cells(s, size, seed, squeeze=1.0):
    """Broken stuff: how far each point lies from the nearest crack, in mm, the
    number of its piece, and where in the piece it lies (across, up)."""
    rng, p = np.random.default_rng(seed), s.px
    Y, X = np.mgrid[0:s.H.shape[0], 0:s.H.shape[1]]
    x, y = (X + .5) * p, (s.h - (Y + .5) * p) * squeeze
    nx, ny = int(s.w / size) + 3, int(s.h * squeeze / size) + 3
    gx, gy = np.meshgrid(np.arange(nx) - 1, np.arange(ny) - 1)
    pts = np.column_stack([((gx + rng.uniform(.05, .95, gx.shape)) * size).ravel(), ((gy + rng.uniform(.05, .95, gx.shape)) * size).ravel()])
    wx, wy = x + .13 * size * s.noise(size * .5, octaves=3), y + .13 * size * s.noise(size * .5, octaves=3)
    d, i = cKDTree(pts).query(np.column_stack([wx.ravel(), wy.ravel()]), k=2)
    i = i[:, 0].reshape(x.shape)
    return ((d[:, 1] - d[:, 0]) / 2).reshape(x.shape), i, wx - pts[i, 0], wy - pts[i, 1]


def lumps():
    """Twelve portraits of lumps, 100 mm each, as the stoker sees them: four
    from deep in the bed, four half burnt, four thrown on last."""
    s = Glow(400, 300, 1.1, seed=31)
    Y, X = np.mgrid[0:s.H.shape[0], 0:s.H.shape[1]]
    x, y = (X + .5) * s.px, s.h - (Y + .5) * s.px
    col, row = np.clip(x // 100, 0, 3).astype(int), np.clip(y // 100, 0, 2).astype(int)      # row 0 below: the hottest
    u, v = (x - col * 100) / 50 - 1, (y - row * 100) / 50 - 1
    r = np.hypot(u, v)
    crack, piece, dx, dy = cells(s, 24, 5)
    small, bit, ax, ay = cells(s, 8, 6)
    lean = np.random.default_rng(9).uniform(-1, 1, (4000, 4))
    big, mid, fine = s.noise(46, octaves=3), s.noise(13, octaves=3), s.noise(3.2, octaves=2)
    # Coal breaks in flat faces, each leaning its own way, and small ones on them.
    s.H += (.42 * (lean[piece, 0] * dx + lean[piece, 1] * dy) + .34 * (lean[bit, 2] * ax + lean[bit, 3] * ay) + .5 * step(0, 2, crack) + .35 * mid + .18 * fine).astype(np.float32)
    s.H = blur(s.H, 2)
    # It is hottest below and at the sides, where it lies against its fellows.
    low = np.clip(.5 - .62 * v + .16 * big, 0, 1.3)
    rim = step(.62, 1.02, r + .07 * mid) * (.45 + .55 * step(.75, -.35, v))
    # Few cracks, and none that runs all the way.
    base, gain, gap = np.array([.27, .12, -.04])[row], np.array([.66, .66, .46])[row], np.array([.50, .42, .12])[row]
    heat = base + .10 * lean[piece, 2] * (row < 2) + gain * np.maximum(low ** 2.6 * .8, rim) + gap * step(2.6, .1, crack) * step(.05, .75, s.noise(24, octaves=2) - .35 * v) + .07 * big
    heat += .05 * mid + .05 * lean[bit, 0] * (row < 2) + .02
    # Ash on what has burnt longest, where nothing rubs it off: on top.
    ash = step(.10, .75, v + .40 * big + .25 * mid) * np.array([.75, 1, 0])[row]
    s.M[:] = np.where(row == 2, 0, 1)
    s.M[ash > .55 + .25 * fine] = 2
    heat -= .16 * (s.M == 2) * step(0, 2, crack)
    s.tone *= np.clip(1 + .22 * mid + .16 * fine + .25 * (piece % 5 - 2) / 2, .5, 1.6).astype(np.float32)
    s.heat = np.clip(heat, 0, 1)
    return s, COAL


def bed():
    """The whole bed from the door to the bridge, 900 by 1000 mm, under the
    modelled lumps and in place of them from afar. y runs from the door inward."""
    s = Glow(900, 1000, 4, seed=32)
    Y, X = np.mgrid[0:s.H.shape[0], 0:s.H.shape[1]]
    y = s.h - (Y + .5) * s.px
    crack, piece, _, up = cells(s, 62, 7)
    wide, mid = s.noise(260, octaves=3), s.noise(30, octaves=2)
    deep = step(0, 620, y + 130 * wide)
    s.H += (9 * step(0, 16, crack) + 1.4 * mid).astype(np.float32)
    top = step(1, 17, crack) * np.clip(.75 + up / 62, .3, 1.2)
    heat = .70 + .22 * deep + .07 * wide - top * (.50 - .12 * deep + .12 * np.sin(piece * 2.4)) + .05 * mid
    # On the dead plate and the ends of the bars nothing burns: ash lies there.
    edge = step(85, 30, y + 22 * mid)
    heat -= .62 * edge
    s.M[:] = 1
    s.M[edge > .5] = 2
    s.M[(top > .85 + .2 * mid) & (piece % 3 == 0)] = 2
    s.heat = np.clip(heat, 0, 1)
    return s, COAL


def wall():
    """The furnace tube over the fire, 1300 along by 1000 round one side, from
    the bed (below) to the crown. Black iron under soot: what glows here is the
    light of the fire on it, strongest low down and on the ridges."""
    s = Glow(1300, 1000, 12, seed=33)
    Y, X = np.mgrid[0:s.H.shape[0], 0:s.H.shape[1]]
    x, y = (X + .5) * s.px, s.h - (Y + .5) * s.px
    ridge = .5 + .5 * np.cos((x - 0) / 203 * 2 * math.pi)
    wide, streak = s.noise(210, octaves=3), s.noise(60, 330, octaves=2)
    s.heat = np.clip((.08 + .30 * step(60, 1000, x)) * (1 - .55 * step(0, 900, y)) + .07 * ridge * step(100, 500, x) + .035 * wide + .025 * streak + .16 * step(130, 0, y) * step(100, 500, x), 0, .8)
    return s, COAL[:1]


def back():
    """What closes the view at the bridge, 1300 by 700 mm: the flame that goes
    over it, thinning into its own smoke."""
    s = Glow(1300, 700, 9, seed=34)
    Y, X = np.mgrid[0:s.H.shape[0], 0:s.H.shape[1]]
    y = s.h - (Y + .5) * s.px
    lick, soft = s.noise(120, 300, octaves=3), s.noise(330, octaves=2)
    # The draught draws the flame over the bridge in curls, not in straight tongues.
    i, j = np.mgrid[0:s.H.shape[0], 0:s.H.shape[1]]
    curl = (60 * s.noise(170, 130, octaves=2) * step(40, 300, y) / s.px).astype(int)
    lick = lick[i, np.clip(j + curl, 0, s.H.shape[1] - 1)]
    t = np.clip(y / (330 + 130 * lick + 120 * soft), 0, 2.5)
    s.heat = np.clip(.76 - .34 * t ** .8 + .06 * lick * step(.1, .8, t), .24, .80)
    return s, COAL[:1]


def draw():
    return {'front': front(), 'lumps': lumps(), 'bed': bed(), 'wall': wall(), 'back': back()}


def front():
    s = Sheet(W, H, 2.7)
    Y, X = np.mgrid[0:s.H.shape[0], 0:s.H.shape[1]]
    x, z = (X + .5) * s.px - MID, H - (Y + .5) * s.px - AXIS
    fine, mid, wide = s.noise(6, octaves=2), s.noise(28, octaves=3), s.noise(150, octaves=3)
    streak = s.noise(16, 210, octaves=2)
    # Sand casting, with blisters where the scale has lifted.
    s.H += .16 * s.noise(9, octaves=2) + .10 * fine
    # How much of each thing lies at a point, 0 to 1.
    up = np.clip((z - 330) / 330, 0, 1)
    soot = np.exp(-(x / (150 + 260 * up)) ** 2) * step(255, 345, z) * (1 - .45 * up)
    soot += .55 * step(560, 640, np.hypot(x, z)) * step(0, 300, z)               # smoke that leaks at the joint of the rim
    for a, b in HOLES:
        for q in (a, -a):
            soot += .75 * np.exp(-((x - q) / 13) ** 2 - ((z - b - 20) / np.where(z > b + 20, 46, 17)) ** 2)
    beside = np.exp(-(np.clip(np.abs(x) - 215, 0, None) / 85) ** 2 - (np.clip(np.abs(z - 150) - 130, 0, None) / 70) ** 2)
    burnt = beside * (.75 + .35 * wide)
    ash = np.exp(-(np.clip(np.abs(x) - 170, 0, None) / 120) ** 2) * step(20, -30, z) * (.30 + .55 * step(-60, -84, z))
    ash += .30 * step(-78, -84, z) * (z > -92)                                  # the upper edge of the foot bar
    # Each lies in patches: thick places first.
    grain = .5 + .30 * mid + .22 * fine
    s.M[burnt > grain + .18] = 2
    s.M[soot + .10 * streak > grain + .05] = 1
    s.M[ash + .12 * streak > grain + .22] = 3
    s.H += .22 * blur((s.M == 2).astype(np.float32), 1.5) * (.5 + .5 * mid)
    # And as a film over everything between.
    s.tone *= np.clip(1 - .42 * np.clip(soot, 0, 1) + .30 * burnt + .10 * mid + .10 * wide + .10 * streak, .35, 1.6).astype(np.float32)
    s.dirt = np.clip(.55 * ash * (.6 + .5 * mid), 0, .7).astype(np.float32)
    return s, MATS
