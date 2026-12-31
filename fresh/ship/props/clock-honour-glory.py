"""Honour and Glory crowning Time: what is drawn, and not built.

  panel   slopes and hollows that the triangles of the carving leave out, with
          the store's carved oak on them. Worked out by clock-honour-glory/hg_*.py
          (maps -> surface -> mesh.json and sheet.npz), only laid on here
  dial    white enamel with thin Roman numerals, and the chased gilt middle

ROUND is raised by one whenever sheet.npz is made anew: the bench keeps a drawing
until this file changes.
"""
ROUND = 19

import math
import os

import cv2
import numpy as np
from PIL import Image, ImageDraw

from _clock_wood import Made, wood

HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'clock-honour-glory')
ENAMEL = (.754, .744, .704)          # store/enamelled-iron
# In the plate with the dial the middle is .34 where the enamel is .56, a close net of
# leaves with bright points. Plates of that time show yellow metal dark: gilding. The hue is inferred.
GILT = (.40, .29, .13)


def panel(form=''):
    f = np.load(HERE + f'/sheet{form}.npz')
    n, o, px = f['normal'] / 32767., f['occ'] / 255., float(f['px'])
    h, w = o.shape
    y, x = np.indices((h, w))
    # In both plates the ground is the darkest wood of the panel (clock-carving 2, 18): .08
    # to .11 of white at the head of the niche, where the board behind lies 95 deep.
    g = cv2.resize(f['ground'].astype(np.float32), (w, h), interpolation=cv2.INTER_LINEAR)
    c, r = wood((x + .5) * px, (h - y - .5) * px, f['z'] / 2., o, px, deep=.5, figure=.4)
    # Ground beside thigh is .26 in the plate with the dial and .10 in the one before it;
    # ours was .74. The rail of the frame is lighter than the figures in the one and darker
    # in the other, which is the lamp; the ground is dark in both, which is the stain.
    c *= 1 - .52 * g[..., None]
    # The soffit shuts the light out of the head of the niche: 92 mm before the ground.
    up = np.clip((y + .5) * px, 0, None)
    c *= 1 - (.4 * np.exp(-up / 70) * g)[..., None]
    # The baked light knows every hollow the mesh has, so this channel keeps what is finer
    # than about 5 mm (#1557), and of the broad ones a part, or the mirrored room lights
    # the valleys of the folds (#1677).
    fine = np.clip(o / np.maximum(cv2.GaussianBlur(o, (0, 0), 5 / px), .05), .35, 1) * np.clip(o, .02, 1) ** .3
    # Not so on the ground. Its points keep clear of the figures (hg_mesh.board), so no
    # baked light knows the shade beside them: there the sheet holds the whole of it.
    fine = fine * (1 - g) + np.clip(o, .08, 1) ** 1.3 * g
    print('hollows of the panel, mean', round(float(fine.mean()), 3), 'of the ground', round(float(fine[g > .5].mean()), 3))
    return Made(px, colour=c, normal=n, rough=r, metal=np.zeros((h, w)), occ=fine)


def dial():
    """212 mm across; the lengths are read off the plate that shows the dial."""
    size, px, k = 212., .34, 4
    N = round(size / px)
    c = N * k / 2
    s = k / px
    ink = Image.new('L', (N * k, N * k))
    d = ImageDraw.Draw(ink)

    def stroke(a, x0, r0, x1, r1, w):
        """From (x0 across, r0 out) to (x1, r1) of the numeral whose middle is at a."""
        q = math.radians(a)
        u, v = (math.cos(q), math.sin(q)), (math.sin(q), -math.cos(q))           # across, outward
        e = math.hypot(x1 - x0, r1 - r0)
        nx, nr = (r1 - r0) / e * w / 2, -(x1 - x0) / e * w / 2
        P = [(x0 + nx, r0 + nr), (x1 + nx, r1 + nr), (x1 - nx, r1 - nr), (x0 - nx, r0 - nr)]
        d.polygon([(c + (x * u[0] + r * v[0]) * s, c + (x * u[1] + r * v[1]) * s) for x, r in P], fill=255)

    # Read off the same plate at .77 mm to a dot, the gilt disc (r 54.4) as measure: III
    # runs from 1.13 to 1.70 of it, a full stroke is .045 of it broad and black. Of the thin
    # strokes of V and X and of any foot to a stroke nothing shows, so they are finer than .5.
    IN, OUT, B, HAIR = 61.6, 92.4, 2.5, .42
    wide = {'I': 5.4, 'V': 11.5, 'X': 11.5}
    for i, t in enumerate('XII I II III IIII V VI VII VIII IX X XI'.split()):
        a, x = 30 * i, -sum(wide[g] for g in t) / 2
        for g in t:
            m, h = x + wide[g] / 2, wide[g] / 2 - 1.4
            if g == 'I':
                stroke(a, m, IN, m, OUT, B)
                for r in (IN, OUT):
                    stroke(a, m - 1.9, r, m + 1.9, r, HAIR)
            elif g == 'V':
                stroke(a, m - h, OUT, m, IN, B)
                stroke(a, m + h, OUT, m, IN, HAIR)
                for e in (-1, 1):
                    stroke(a, m + e * h - 1.8, OUT, m + e * h + 1.8, OUT, HAIR)
            else:
                stroke(a, m - h, OUT, m + h, IN, B)
                stroke(a, m + h, OUT, m - h, IN, HAIR)
                for e in (-1, 1):
                    for r in (IN, OUT):
                        stroke(a, m + e * h - 1.8, r, m + e * h + 1.8, r, HAIR)
            x += wide[g]
    ink = np.asarray(ink.resize((N, N), Image.BOX), np.float64) / 255
    y, x = np.indices((N, N))
    x, y = (x + .5) * px - size / 2, size / 2 - (y + .5) * px
    r = np.hypot(x, y)
    # The middle: her own net of leaves, taken from the plate by hg_dial.py.
    M = 54.4
    net = cv2.imread(HERE + '/maps/dial-middle.png', 0).astype(np.float32) / 255
    n_ = net.shape[0]
    z = cv2.remap(net, np.float32((x / M + 1) / 2 * n_ - .5), np.float32((1 - y / M) / 2 * n_ - .5), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(np.float64)
    z = np.clip((z - .22) / .6, 0, 1)
    # A fine punched ground between the leaves: usual on such work, not to be seen in the plate.
    z += cv2.GaussianBlur(np.random.default_rng(4).normal(0, 1, (N, N)), (0, 0), 1.2) * .12 * (1 - z)
    inside = r < M
    edge = np.clip((M - r) / .5, 0, 1)
    z = np.where(inside, (z + .3) * edge, 0)
    z = cv2.GaussianBlur(z, (0, 0), .7) * .75
    gy, gx = np.gradient(z, px)
    n = np.dstack([-gx, gy, np.ones_like(gx)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    n[~cv2.dilate(inside.astype(np.uint8), np.ones((5, 5))).astype(bool)] = (0, 0, 1)
    k = np.clip(z / .55, 0, 1)[..., None]
    g = np.array(GILT) * (.16 + 1.05 * k ** 1.5)
    c = np.where(inside[..., None], g, np.array(ENAMEL) * (1 - .04 * np.clip((r - 80) / 30, 0, 1))[..., None] * (1 - ink[..., None]) + .014 * ink[..., None])
    hol = np.clip(1 - .5 * np.clip(cv2.GaussianBlur(z, (0, 0), 5) - z, 0, 1), .4, 1)
    return Made(px, colour=c, normal=n, rough=np.where(inside, .56 - .1 * k[..., 0], .16 + .3 * ink), metal=np.where(inside, .55, 0.), occ=np.where(inside, hol, 1.))


def wall():
    """The side walls of the cuts, 40 mm of depth by half the panel's round: plain wood in shade."""
    y, x = np.indices((820, 40)) + .5
    c, r = wood(x, y, np.zeros(x.shape), np.full(x.shape, .3), 1., deep=.5, figure=.4)
    n = np.zeros(x.shape + (3,))
    n[..., 2] = 1
    return Made(1., colour=c, normal=n, rough=r * 0 + .75, metal=np.zeros(x.shape), occ=.35 + .4 * np.clip(x / 30, 0, 1))


def draw():
    return {'wall': (wall(), None),'panel': (panel(), None), 'panel-plain': (panel('-plain'), None), 'panel-far': (panel('-far'), None), 'dial': (dial(), None)}
