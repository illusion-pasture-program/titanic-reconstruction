"""The figured silk of B-58, for textures/first.py: ONE repeat, 228.6 x 571.5 mm.

    python fresh/textures/first_silk.py out.png      # the drawing alone

The figure is in silk-b58.json: outlines traced from H1728 (Titanic, 7200 x
5450). 52 repeats on six panels, some lit so that the figure is dark and some so
that it is light, were laid flat, brought over each other and averaged; the
average was traced. The ruled parts (ring, its dots, the dotted net) are set out
from their measured places. No pixel of the photograph is in the layer. How it
was done and how near it comes: crew/props/silk-b58.md.

A damask has one dye and two weaves. In the ground the threads that show run up
the cloth, in the figure across it. So nothing is painted darker: the number for
metal says how the threads run (`silk: true` in ship/palette/first.mjs), and
which of the two looks darker follows from where light and eye are.

Inferred: the hue (old gold, crew/props/silk-b58.md), the faint unevenness of the
thread and the step of .05 mm at the edge of the figure. The plate does not show
the threads themselves, so no ribs are drawn.
"""
import json
import os

import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
with open(os.path.join(HERE, 'silk-b58.json')) as q:
    DRAWN = json.load(q)
W, H = DRAWN['mm']
# Linear. The plate, weak in yellow and blind to red, has the ground nearly as light
# as the enamel beside it: a pale gold. A deep one came out far too dark there.
DYE = (.580, .460, .250)
ROUGH_GROUND, ROUGH_FIGURE = .42, .46      # satin; its reverse is a little duller
STEP = .05                                  # mm


def shapes(rings, n, over):
    """Share of every pixel that lies within the outlines. An outline runs one way
    round, a hole in it the other way; large ones first, so islands stand in holes."""
    m = n * over
    im = Image.new('L', (m, m), 0)
    pen = ImageDraw.Draw(im)
    todo = []
    for r in rings:
        p = np.asarray(r, float).reshape(-1, 2) / 50
        x, y = p.T
        todo.append((.5 * float(np.dot(x, np.roll(y, -1)) - np.dot(y, np.roll(x, -1))), p))
    outward = np.sign(max(todo, key=lambda t: abs(t[0]))[0])
    for area, p in sorted(todo, key=lambda t: -abs(t[0])):
        pen.polygon([tuple(q) for q in (p * (m / W, m / H) - .5)], fill=1 if area * outward > 0 else 0)
    return np.asarray(im, np.float32).reshape(n, over, n, over).mean((1, 3))


class Cloth:
    w, h = W, H

    def __init__(self, n=1024, over=5):
        self.n = n
        self.figure = np.clip(shapes(DRAWN['figure'], n, over) + .5 * shapes(DRAWN['half'], n, over), 0, 1)

    def maps(self, mats=None, dark=0):
        n, f = self.n, self.figure
        r = np.random.default_rng(58)

        def thread(along, across):
            """Uneven thread, repeating: mm long, mm wide."""
            u, v = np.meshgrid(np.fft.fftfreq(n, W / n), np.fft.fftfreq(n, H / n))
            a = np.real(np.fft.ifft2(np.fft.fft2(r.standard_normal((n, n))) * np.exp(-2 * ((u * across) ** 2 + (v * along) ** 2) * np.pi ** 2 / 4)))
            return np.clip(a / a.std(), -2.5, 2.5)
        up, side = thread(30, .3), thread(.7, 25)
        tone = 1 + .018 * (up * (1 - f) + side * f)
        z = STEP * f
        gx = (np.roll(z, -1, 1) - np.roll(z, 1, 1)) / (2 * W / n)
        gy = (np.roll(z, 1, 0) - np.roll(z, -1, 0)) / (2 * H / n)       # y runs up
        k = 1 / np.sqrt(1 + gx * gx + gy * gy)
        return {'colour': np.array(DYE)[None, None] * tone[..., None], 'normal': np.dstack([-gx * k, -gy * k, k]), 'rough': ROUGH_GROUND + (ROUGH_FIGURE - ROUGH_GROUND) * f, 'metal': f, 'occ': np.ones_like(f)}


if __name__ == '__main__':
    import sys
    c = Cloth()
    Image.fromarray((235 - 165 * c.figure).astype(np.uint8)).resize((round(W * 4), round(H * 4)), Image.LANCZOS).save(sys.argv[1])
