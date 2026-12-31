"""The laid decks in the open, for ship/palette/deck-wood.mjs.

    python fresh/textures/deck-wood.py

deckWood  sixteen planks of .133 across (2.128 m), 6.384 m along: `tall` 3. No
          butts: trades/deck-wood.mjs draws those on the frames.

SEAMS. 5 to 7 mm wide in Rau's print of Olympic's boat deck. Averaged over 8 mm they
are only 7 per cent darker than the wood in st0399 (Titanic, A) and less in st0400.
STAINS run over several planks, STREAKS keep to one: st0399, st0403, Rau.
How strong each is was set against those three through their cameras with
crew/tools/deck-wood-flat.py. The figure itself is drawn, not photographed.
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from texlib import *  # noqa: E402,F403

P, TALL = 16, 3
plank = np.floor(X * P).astype(int) % P
r = np.random.default_rng(1912)
tone = r.uniform(-1, 1, (P, 3))
# Every plank has its own piece of the noise, moved along by a share of the tile.
own = lambda a: a[(np.floor(Y * N).astype(int) + r.integers(0, N, P)[plank]) % N, np.arange(N)[None, :].repeat(N, 0)]
streak = own(noise(48, 3, seed=1))
grain = own(noise(300, 22, 1.1, seed=2))
stain = .7 * noise(4, 11, 1.1, seed=3) + .75 * noise(15, 36, 1.1, seed=4)
spots = np.clip(noise(26, 78, 1.6, seed=5) - .85, 0, 1) * np.clip(noise(3, 8, seed=6) + .3, 0, 1)
scuff = np.clip(noise(20, 26, 1.6, seed=7) - .75, 0, 1) * np.clip(noise(2, 6, seed=8) + .2, 0, 1)
wood = .80 * np.clip(1 + .015 * tone[plank, 0] + .09 * streak + .05 * grain + .15 * stain - .6 * spots + .2 * scuff, .3, 1.24)
# Distance to the nearest seam in mm.
off = np.abs(((X * P + .5) % 1) - .5) * 133
caulk = np.clip((3.4 - off) / 1.7, 0, 1)
warm = 1 + np.dstack([.025 * tone[plank, 1] - .03 * stain, 0 * wood, -.03 * tone[plank, 1] + .03 * stain])
colour = grey(wood) * warm * (1 - caulk[..., None]) + np.array([.54, .53, .515]) * caulk[..., None]
save('deckWood', colour, 1 + .12 * grain + .10 * stain - .15 * caulk, -.9 * caulk + .10 * grain, .0012, TALL)
