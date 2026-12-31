"""Beaded strap of the plaster ceilings (ship/plaster.mjs).

    python fresh/textures/ceilings.py

Drawn by hand as heights from two photographs of Olympic's saloon in the yard, thrown flat
onto the ceiling with a solved camera (Harland & Wolff H1544 and H1545). Titanic's own
picture, st0377, shows the same beads.

ceilingStrap  a fillet along each edge and a row of beads in the hollow between them.
              Across the strap 0..1; along it four beads, .188 m. Repeats along.
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from texlib import *  # noqa: E402,F403


def hump(d, r):
    """Round back of a moulding, r wide on each side."""
    return np.sqrt(np.clip(1 - (d / r) ** 2, 0, 1))


H = np.zeros((N, N))
for c in (.17, .83):
    H = np.maximum(H, .75 * hump(X - c, .10))
H = np.maximum(H, .30 * (np.abs(X - .5) < .42))
for k in range(5):
    y = (V - k / 4 - .125 + .5) % 1 - .5
    H = np.maximum(H, .30 + .70 * np.sqrt(np.clip(1 - ((X - .5) / .20) ** 2 - (y / .072) ** 2, 0, 1)))
H = blur(H, 3)
# The hollow round the beads lies in shade: in H1544 the beads are the lightest thing on the
# ceiling and the ground between them the darkest.
shade = grey(.52 + .48 * np.clip((H - .30) / .42, 0, 1) ** .8)
shade[(X < .07) | (X > .93)] = .86
# The strap is .054 across and .188 along; its beads stand .014 high.
save('ceilingStrap', shade, 1.0, H, .014 / .054, .188 / .054)
