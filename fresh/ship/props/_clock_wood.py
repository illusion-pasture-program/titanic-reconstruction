"""The wood of the carved clock and of its surround, so that both are one piece.

The oak is the store's (store/oak-carved). Three things come on top:

  grain   runs through the block. Laid on flat from the front it went over noses and
          folds like a transfer (clock-carving 16): here each point takes the figure of
          the plank at its own depth, so that it bends with the form. And thinner: on
          the plates the figure of the wood is not to be seen on the carving.
  tone    wax and dust stay in the hollows, a cloth goes over the ridges. In the plate
          of 1911 ground and valleys are .08 to .11 of white beside .4 to .5 on the
          figures; baked light alone left the ground at .37 (clock-carving 14, 18, 29).
          How much of that is finish and how much shade cannot be told from one plate:
          the share given to the finish here is inferred.
  gloss   dull in the hollows, a soft shine on the ridges.
"""
import cv2
import numpy as np

import _relief as R

OAK = (.2188, .1105, .0422)          # store/oak-carved, the same as plain oak: propmaster, #1557
STUFF = {}


def step(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def wood(x, y, z, hollow, px, turn=False, deep=.42, figure=.5):
    """x, y: mm on the sheet; z: height over the board, mm; hollow: 1 in the open, less
    where the carving shuts the sky out. Colour, gloss, and what is left of mirrored light."""
    stuff = STUFF.setdefault(turn, R.oak(tint=OAK, rough=.484, turn=turn))
    c, r = stuff(x + (.25 if turn else .7) * z, y + (.7 if turn else .25) * z)
    # On a steep side one dot of the sheet covers several mm of depth: there the figure would
    # be drawn out to hairs, so it fades.
    gy, gx = np.gradient(cv2.GaussianBlur(np.float32(z), (0, 0), .8))
    calm = 1 / (1 + (np.hypot(gx, gy) / px / 1.1) ** 2)
    c = np.array(OAK) + (c - np.array(OAK)) * (figure * calm)[..., None]
    broad = step(.12, .8, hollow)
    # Ridge or valley, against what lies within 4 mm.
    s = max(.6, 4 / px)
    ridge = np.clip((z - cv2.GaussianBlur(np.float32(z), (0, 0), s)) / 1.6, -1, 1)
    k = (deep + (1 - deep) * broad) * (1 + .16 * np.maximum(ridge, 0) + .24 * np.minimum(ridge, 0))
    rough = np.clip(r / max(float(np.mean(r)), 1e-6) * (.74 - .16 * broad - .05 * np.maximum(ridge, 0)), .4, .85)
    return np.clip(c * k[..., None], 0, 1), rough


class Made:
    over = 1

    def __init__(self, px, **maps):
        self.px, self.m = px, maps

    def maps(self, mats=None, dark=0):
        return self.m
