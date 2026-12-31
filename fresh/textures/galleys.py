"""Floor of the galleys and pantries (ship/palette/galleys.mjs).

    python fresh/textures/galleys.py

Measured in Historic England BL24990/038, a pantry of Olympic: with the camera of that picture
solved, its floor was seen straight down. Square tiles, .147 to the side by that camera, so six
inches; a straight grid laid at 45 degrees to the ship (46 measured); one tone, with pale joints; ribs
that cross each tile from corner to corner. That the ribs of neighbours run crosswise is seen on
part of the floor only, and otherwise after Balmoral Castle, RMG 20344. Hue inferred: the picture is grey.

galleyTileDark  six tiles from corner to corner each way, 1.293 m.
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from texlib import *  # noqa: E402,F403

n = 6  # .1524 x root 2 x 6 = 1.293
p, q = (X + V) * n, (X - V) * n
i, j = np.floor(p).astype(int), np.floor(q).astype(int)
a, b = p - i, q - j
# Which tile, the same on both sides of the edge of the sheet.
u, w = (i + j + 1) % (2 * n), (i - j) % (2 * n)
edge = np.minimum(np.minimum(a, 1 - a), np.minimum(b, 1 - b))
joint = edge < .020
odd = (i + j) % 2 == 1
rib = .5 - .5 * np.cos(np.where(odd, X, V) * 66 * 2 * math.pi)
rib = np.where(edge < .055, .55, rib)
rng = np.random.default_rng(1911)
sunk = rng.uniform(0, .10, (2 * n, 2 * n))[u, w]  # they do not lie quite level with each other
H = blur(np.where(joint, 0, .30 + .60 * rib + sunk), 1.1)
tone = rng.normal(0, .07, (2 * n, 2 * n))[u, w]
wear = .7 * noise(3, 3, 1.5, 11) + .3 * noise(9, 9, 1.5, 12)
shade = .64 * (1 + tone) * (1 + .24 * wear) * (.80 + .20 * rib)
shade = np.where(joint, .86 + .14 * wear, shade)
save('galleyTileDark', grey(np.clip(blur(np.clip(shade, 0, 1), .6), 0, 1)), 1 - .15 * rib, H, .0022 / 1.293)
