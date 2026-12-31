"""The silk of the table lamp of B-58: outside and inside of one half of its
round shade, laid flat. Height runs up from the lower edge, breadth from the
middle of the front over the right to the middle of the back.

The sheet holds, where others hold metal, how much light comes through (#2094):
most at the height of the bulb, little where a fold lies double, at the wires of
the frame and in the ruches. Sizes are those of lamp-table.mjs, from H1728; 80
folds are counted there, give or take three. How the light falls off is reckoned:
inverse square and slope, from a bulb in the middle, with a part for light thrown
about inside.
"""
import math

import numpy as np

from strokes import Sheet

HALF, HIGH = 259.2, 111.8            # breadth of the piece (40 folds of 6.5), slant height with both ruches
FOLDS, WIRES = 40, 3                 # on one half; six wires round the frame are inferred, one is seen
LOW, TOP = 11.0, 7.0                 # height of the ruches: measured at the foot, 7 at the top
AT_LOW, AT_TOP, UP = 96.0, 69.0, 108.5     # half breadths, and height of the shade
BULB = 49.5                          # height of the filament over the lower edge
NEAR = 84.0                          # from the bulb to the cloth at that height
CLOTH = dict(colour=(.760, .740, .690), rough=.62)           # white silk with the light of linen-white: the plate has it at full white


class Lit(Sheet):
    """A sheet whose alpha says how much light comes through."""
    through = None

    def maps(self, mats, **k):
        q, n = super().maps(mats, **k), self.over
        h, w = q['metal'].shape
        q['metal'] = np.clip(self.through[:h * n, :w * n].reshape(h, n, w, n).mean((1, 3)), 0, 1)
        return q


def light(v):
    """What reaches the cloth at height v, 0 to 1; about 1 where the bulb is nearest."""
    r, z, slope = AT_LOW + (AT_TOP - AT_LOW) * v, UP * v - BULB, (AT_LOW - AT_TOP) / UP
    return np.clip(r + z * slope, 0, None) / math.hypot(1, slope) / np.hypot(r, z) ** 3 * NEAR ** 2


def piece(px, inside):
    s = Lit(HALF, HIGH, px, seed=58)
    h, w = s.H.shape
    x = ((np.arange(w) + .5) / w)[None, :]
    y = (1 - (np.arange(h) + .5) / h)[:, None] * HIGH
    f = x * FOLDS
    # Folds wander a little, as hand-laid ones do, and lie closer or wider.
    f = f + .10 * np.sin(2 * math.pi * (x * 5 + .1)) + .05 * np.sin(2 * math.pi * x * 11 + y / 40)
    q = f % 1
    if inside:
        q = 1 - q
    n = np.floor(f)
    own = np.sin(n * 12.9898) * 43758.5453 % 1                       # each fold a little its own
    # A fold: up at a sharp edge, falling slowly back under the next.
    lay = np.minimum(q / .14, 1) * (1 - .75 * np.clip((q - .14) / .86, 0, 1))
    cloth = (y > LOW) & (y < HIGH - TOP)
    fine = np.sin(2 * math.pi * y / .9) * .012
    H = 1.15 * lay * (.8 + .4 * own) + fine
    # Ruches: cloth drawn together over the wire, puffs side by side.
    for lo, hi, puffs in ((0, LOW, 46), (HIGH - TOP, HIGH, 31)):
        v = (y - lo) / (hi - lo)
        c = x * puffs + .12 * np.sin(2 * math.pi * x * 7)
        puff = np.sin(math.pi * (c % 1)) ** .6
        cross = np.sin(math.pi * np.clip(v, 0, 1)) ** .5
        H = np.where((v >= 0) & (v <= 1), 1.7 * cross * (.45 + .55 * puff) + .25 * np.sin(2 * math.pi * c * 3 + v * 4) * cross, H)
    s.H += H.astype(np.float32)
    e = np.broadcast_to(light(y / HIGH), H.shape)
    if inside:
        t = .22 + .44 * e                                        # the lit face itself
        t = t * (.80 + .20 * np.clip((q - .1) / .3, 0, 1))
    else:
        t = (.05 + .56 * e ** 1.3) * (.92 + .16 * own)
        double = np.clip((q - .60) / .12, 0, 1) * (1 - np.clip((q - .97) / .03, 0, 1))       # the next fold lies under this part
        edge = np.exp(-((np.minimum(q, 1 - q)) / .055) ** 2)
        t = t * (1 - .36 * double) * (1 - .34 * edge)
    for i in range(WIRES):                                         # upright wires, a little soft through the cloth
        dx = (x - (i + .5) / WIRES) * HALF
        t = t * (1 - (.30 if inside else .52) * np.exp(-(dx / 1.15) ** 2))
    for z in (LOW - 2.0, HIGH - TOP + 1.5):
        t = t * (1 - .45 * np.exp(-((y - z) / 1.2) ** 2))
    t = np.where(cloth, t, t * (.80 if inside else .60))
    s.through = np.clip(t, .02, 1).astype(np.float32)
    return s


def draw():
    return {'cloth': (piece(.5, False), [CLOTH]), 'inside': (piece(.5, True), [CLOTH])}
