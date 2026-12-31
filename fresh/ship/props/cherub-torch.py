"""The bronze of the cherub: one small field of colour. To the right the place lies
more open, upward it stands out more and is rubbed brighter. The skin carries for
every point its place in this field; no picture is copied. The middle of the
field is the store's bronze-dark.

The field is 16 x 16 pixels in the middle of a sheet of 56: one step to a pixel,
so the page blends from each to the next (twelve broad steps showed as bands on
the neck from .35 m), and a wide border of its own edge colours, so that a coarse
copy of the sheet, read in sharp folds, holds nothing of other objects."""
from strokes import Sheet

# Nearly black and polished: on Rau's plate he is as dark as the iron behind him, with
# clear lights on forehead, arm, thigh and shin (stairs-rau 15, stairs-starboard 34).
# The store's bronze-dark, .165 .105 .062, under a black patina; the hue is inferred.
BRONZE, ROUGH = (.082, .054, .034), .44
STEPS, W, PX, EDGE = 16, 42.0, .75, 20       # EDGE and STEPS in pixels; the .mjs has the same numbers


def smooth(a, b, x):
    x = min(1, max(0, (x - a) / (b - a)))
    return x * x * (3 - 2 * x)


def mix(a, b, t):
    return tuple(p + (q - p) * t for p, q in zip(a, b))


def stuff(i, j):
    open_, out = i / (STEPS - 1), j / (STEPS - 1)
    deep = 1 - smooth(.25, .95, open_)                      # wax and dust turned black
    rub = smooth(.50, .92, out) * smooth(.45, .85, open_)   # ridges the duster reaches
    c = mix(BRONZE, (.044, .030, .020), .72 * deep)
    c = mix(c, (.36, .222, .112), .75 * rub)
    return dict(colour=c, rough=ROUGH + .22 * deep - .10 * rub, metal=1 - .35 * deep)


MATS = [stuff(i, j) for j in range(STEPS) for i in range(STEPS)]


def draw():
    s = Sheet(W, W, PX)
    n, k = s.M.shape[0], s.over
    step = lambda p: min(STEPS - 1, max(0, p // k - EDGE))
    for r in range(n):
        for c in range(s.M.shape[1]):
            s.M[r, c] = step(n - 1 - r) * STEPS + step(c)
    return {'tone': (s, MATS)}
