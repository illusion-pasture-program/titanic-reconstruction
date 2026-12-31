"""Rivet heads of the hull's doubled band.

    python fresh/textures/shell.py

Eight heads by eight, one rivet pitch apart, so that a strip laid along a seam
takes as many rows as the seam has. Pitch .117 m and snap heads: Olympic in dock,
H1501 and H1502 (crew/briefs/shell.md). A head is .052 m across and .022 high: .056
+-.004 across in st0391, Titanic, and .43 of the pitch, .050, on the piece of her side
raised in 1998; the height from how far heads reach over their foot in st0391, .020 to
.023. That is 1.8 times a rivet of 1 1/8 in, within the 1.5 to 2 of the books. It was
.046 and .019 before, inferred from the books alone.
The caps that stand on the near plates have the same size (DOME in
ship/structure/rivets.mjs), and scene.wgsl the same height (HEAD) for the shade.
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from texlib import *  # noqa: E402,F403

ROWS, PITCH = 8, .117
across = .052 / PITCH / 2  # radius as a share of the pitch
u, v = (X * ROWS) % 1 - .5, (V * ROWS) % 1 - .5
r = np.sqrt(u * u + v * v) / across
head = np.sqrt(np.clip(1 - r * r, 0, 1))
rim = np.clip(1 - np.abs(r - 1.12) / .18, 0, 1)
slow, streak = noise(4, 4, seed=41), noise(40, 3, seed=42)
save('rivets', grey(.97 + .018 * slow + .014 * streak - .10 * rim), 1 + .10 * noise(20, 20, seed=43), head, .022 / (ROWS * PITCH))