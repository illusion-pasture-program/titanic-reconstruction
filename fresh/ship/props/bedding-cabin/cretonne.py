"""The figured cotton of the frill, one repeat, drawn after H1485 laid flat (measure.py).

Seen there: a whorl with a dark drop in it, .30 m up, twice along the bed at the same height, so the
cloth runs along the bed and is cut from one line of the figure; under it strokes that lie side by
side like a braid; sprigs of dark pointed leaves; broad leaves in a middle tone with fine lines
along them; between them bare pale ground. How these join behind the folds is made up, and so is
the breadth of the repeat (.37 m gathered, some .6 m of cloth). The three tones are those of the
plate; the hues are not known.

    python cretonne.py <picture.png>       one repeat, to look at
"""
import math
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter1d

W, H, SS = 610, 430, 4                         # mm; samples to the mm
GROUND, PALE = (.530, .485, .390), (.600, .560, .470)
MID, SOFT, DARK, ROSE = (.140, .160, .095), (.265, .275, .185), (.012, .020, .011), (.230, .100, .070)


class Print:
    def __init__(s):
        s.im = [Image.new('F', (W * SS, H * SS), v) for v in GROUND]
        s.pens = [ImageDraw.Draw(i) for i in s.im]

    def poly(s, P, tone):
        P = np.asarray(P, float)
        for k in (-W, 0, W):
            q = [((x + k) * SS, (H - z) * SS) for x, z in P]
            if max(a for a, _ in q) > 0 and min(a for a, _ in q) < W * SS:
                for pen, v in zip(s.pens, tone):
                    pen.polygon(q, fill=v)

    def way(s, pts, n=14):
        """A smooth line through the points."""
        p = np.asarray(pts, float)
        p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
        t = np.linspace(0, 1, n, endpoint=False)[:, None]
        out = [.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(p, p[1:], p[2:], p[3:])]
        return np.vstack([*out, p[-2:-1]])

    def stroke(s, pts, widths, tone, shift=0.):
        """A brush stroke along a line; `widths` from its beginning to its end; `shift` in half breadths."""
        c = s.way(pts)
        w = np.interp(np.linspace(0, 1, len(c)), np.linspace(0, 1, len(widths)), widths) / 2
        if len(c) > 30:                                              # no corners where one breadth goes over into the next
            w = np.minimum(gaussian_filter1d(w, 5, mode='nearest'), np.r_[np.arange(len(w) - 1, 0, -1) * 1.5 + w[-1], w[-1]])
        d = np.gradient(c, axis=0)
        n = np.stack([-d[:, 1], d[:, 0]], 1) / np.maximum(np.hypot(*d.T), 1e-6)[:, None]
        c = c + n * (w * shift)[:, None]
        s.poly(np.vstack([c + n * w[:, None], (c - n * w[:, None])[::-1]]), tone)

    def leaf(s, x, z, turn, long, broad, tone=DARK, bend=.15, vein=None):
        """A pointed leaf from its stalk; `turn` in degrees from upright, to the right."""
        a = math.radians(turn)
        e, f = np.array([math.sin(a), math.cos(a)]), np.array([math.cos(a), -math.sin(a)])
        at = lambda t: np.array([x, z]) + e * long * t + f * long * bend * 4 * t * (1 - t)
        pts = [at(t) for t in (0, .25, .5, .75, 1)]
        broad *= 1.25
        s.stroke(pts, [broad * .12, broad * .75, broad, broad * .6, 0], tone)
        if vein:
            s.stroke(pts, [.8, 1.2, 1., .6, 0], vein)

    def sprig(s, x, z, turn, size, n=5, tone=DARK, seed=0):
        rng = np.random.default_rng(seed)
        for k in range(n):
            a = turn + (k - (n - 1) / 2) * 38 + rng.normal(0, 6)
            # Bent like flames, each to its own side of the sprig, as the plate has them.
            s.leaf(x, z, a, size * rng.uniform(.95, 1.35), size * .25, tone, (1 if k >= n / 2 else -1) * rng.uniform(.12, .34))

    def scroll(s, pts, widths, tone, lines=3, edge=3.0, ink=DARK):
        """A broad curling leaf in one tone, a dark line at its edge and fine ones along it."""
        w = np.asarray(widths, float)
        s.stroke(pts, w + 2 * edge, ink)
        s.stroke(pts, w, tone)
        for k in range(lines):
            t = (k + 1) / (lines + 1) * 2 - 1
            c = s.way(pts)
            i = slice(int(len(c) * .06), int(len(c) * .9))
            ww = np.interp(np.linspace(0, 1, len(c)), np.linspace(0, 1, len(w)), w) / 2
            d = np.gradient(c, axis=0)
            n = np.stack([-d[:, 1], d[:, 0]], 1) / np.maximum(np.hypot(*d.T), 1e-6)[:, None]
            q = (c + n * (ww * t)[:, None])[i]
            s.stroke(q[::4], [.8, 2.8, 2.4, .6], tuple(v * .42 for v in tone))


    def acanthus(s, pts, reach, tone, lobes=7, light=None):
        """A curling leaf cut into lobes that lie over one another, a dark line round each: the
        `braid` of the plate. `reach`: how far the lobes stand out along the way, mm."""
        c = s.way(pts, 20)
        d = np.gradient(c, axis=0)
        d /= np.maximum(np.hypot(*d.T), 1e-6)[:, None]
        n = np.stack([-d[:, 1], d[:, 0]], 1)
        f = np.linspace(0, 1, len(c))
        r = lambda t: np.interp(t, np.linspace(0, 1, len(reach)), reach)
        for k in range(lobes - 1, -1, -1):                       # from the tip back: each lies over the next
            t = (k + .1) / lobes * .9
            i = int(t * (len(c) - 1))
            for side in (1, -1):
                q = r(t)
                a, o, e = c[i], n[i] * side, d[i]
                P = [a, a + o * q * .42 + e * q * .10, a + o * q * .82 + e * q * .42, a + o * q * .86 + e * q * .98]
                w = np.array([q * .30, q * .56, q * .50, q * .05])
                w[-1] = 0
                s.stroke(P, w + [1, 4.5, 3, 0], DARK)
                s.stroke(P, w, light if light and side > 0 else tone)
                s.stroke([a + (b - a) * .9 for b in P], [1, 5.5, 4, .4], DARK if k % 2 else MID)
        rib = [r(t) * .20 for t in np.linspace(0, 1, 6)]
        s.stroke(c[::8], [b + 3 for b in rib[:-1]] + [1.], DARK)
        s.stroke(c[::8], rib[:-1] + [0], light or tone)


def draw():
    p = Print()
    # Broad leaves in the middle tone, behind everything.
    # They have no dark line at the edge in the plate, only streaks along them.
    soft = dict(edge=1.2, ink=tuple(v * .7 for v in MID))
    p.scroll([(196, 470), (214, 380), (206, 310), (222, 250), (270, 214)], [30, 44, 46, 34, 0], MID, 6, **soft)
    p.scroll([(176, 440), (186, 372), (170, 316), (150, 290)], [18, 24, 18, 0], SOFT, 3, **soft)
    p.scroll([(238, -20), (206, 50), (196, 116), (214, 176), (252, 204)], [34, 46, 42, 28, 0], MID, 6, **soft)
    p.scroll([(206, -20), (170, 30), (160, 84), (176, 130)], [20, 26, 20, 0], SOFT, 3, **soft)
    p.scroll([(560, 460), (580, 380), (562, 318), (514, 276)], [40, 42, 32, 0], MID, 5, **soft)
    p.scroll([(530, 450), (546, 392), (534, 346), (506, 322)], [18, 24, 18, 0], SOFT, 3, **soft)
    p.scroll([(300, -20), (326, 60), (314, 124), (264, 162)], [42, 42, 30, 0], MID, 5, **soft)
    p.scroll([(372, 330), (420, 344), (462, 322), (486, 282)], [0, 18, 20, 0], SOFT, 3, **soft)
    # Dark leaves that follow them, bent like flames.
    for x, z, a, n, b in ((236, 316, 30, 54, .25), (246, 280, 62, 50, .25), (180, 262, -40, 48, -.25), (178, 226, -70, 40, -.2), (232, 138, 40, 52, .25), (238, 100, 70, 46, .25),
                          (168, 60, -30, 44, -.25), (590, 330, 150, 46, .2), (528, 300, -60, 44, .2), (340, 130, 30, 44, .25), (290, 40, -40, 46, -.25)):
        p.leaf(x, z, a, n, 12, DARK, b)
    p.acanthus([(18, -10), (2, 60), (-26, 120), (-32, 190), (-4, 258)], [44, 48, 46, 38, 18], SOFT, 7, PALE)
    p.acanthus([(200, 190), (245, 214), (292, 256), (350, 284), (398, 262)], [40, 50, 50, 40, 14], MID, 7, SOFT)
    p.acanthus([(400, -20), (446, 46), (508, 84), (566, 72), (590, 30), (560, 6)], [40, 50, 48, 40, 28, 10], SOFT, 8, PALE)
    # The whorl: a pale leaf that turns in on itself round a dark drop.
    p.scroll([(164, 420), (112, 366), (76, 330), (66, 292), (84, 262), (112, 264), (124, 290), (112, 316)], [0, 20, 25, 22, 18, 15, 12, 0], PALE, 2)
    p.leaf(92, 276, 14, 42, 17, DARK, .2)
    p.leaf(104, 282, 2, 26, 6, PALE, .2)
    for k in range(4):
        p.leaf(76 - 9 * k, 336 + 22 * k, -62 + 9 * k, 27, 8, DARK, .2)
        p.leaf(120 + 8 * k, 372 + 14 * k, 60 - 6 * k, 22, 7, DARK, -.2)
    # Under it the braid: strokes side by side.
    for k in range(6):
        z = 252 - 11 * k
        p.stroke([(34 + 3 * k, z - 16), (70, z - 5), (104, z + 4), (146, z - 4 - 2 * k), (166, z - 22)], [1, 10, 9, 10, 1] if k % 2 == 0 else [1, 7, 6, 7, 1], DARK if k % 2 == 0 else PALE)
    p.sprig(86, 176, -10, 36, 5, seed=1)
    p.sprig(112, 136, 25, 42, 5, seed=2)
    p.stroke([(100, 128), (96, 160), (90, 200)], [2.4, 2.4, 2], DARK)
    # The paler whorl near the hem.
    p.scroll([(26, -20), (40, 80), (84, 110), (124, 92), (126, 56), (100, 38), (78, 56)], [26, 28, 26, 22, 17, 13, 0], SOFT, 4, **soft)
    p.stroke([(62, 20), (84, 44), (96, 70), (90, 84)], [2, 8, 8, 1], PALE)
    for k in range(3):
        p.leaf(136 + 7 * k, 30 + 20 * k, 48 - 8 * k, 26, 8)
    # Dark curls and leaves on pale ground.
    for k in range(5):
        p.stroke([(262 + 4 * k, 414 - 15 * k), (290, 420 - 14 * k), (322, 408 - 14 * k), (340, 386 - 11 * k)], [1, 7, 7, 1], DARK if k % 2 == 0 else PALE)
    p.scroll([(350, 440), (346, 396), (322, 356), (290, 344), (270, 362)], [16, 20, 18, 12, 3], PALE, 1)
    p.sprig(296, 200, 12, 44, 5, seed=3)
    p.stroke([(300, 160), (298, 184), (292, 206)], [2.6, 2.4, 1.6], DARK)
    p.sprig(262, 118, -30, 38, 4, seed=4)
    p.sprig(352, 172, 60, 34, 4, seed=5)
    p.leaf(340, 96, 30, 52, 15, DARK, .22, MID)
    p.leaf(356, 84, 78, 46, 13, DARK, -.2, MID)
    p.leaf(330, 34, 120, 40, 12, DARK, .15)
    # The open part: a dark tuft at the top, sprigs, one flower on its stalk.
    p.sprig(496, 340, 0, 56, 7, seed=6)
    p.sprig(486, 336, 170, 36, 4, seed=7)
    p.stroke([(490, 338), (470, 300), (452, 262), (446, 222), (444, 190)], [3, 2.6, 2.4, 2.2, 2], DARK)
    for x, z, a in ((474, 306, 75), (466, 292, -70), (456, 268, 85), (450, 246, -80), (447, 226, 70)):
        p.leaf(x, z, a, 34, 9)
    for k in range(6):
        p.leaf(438, 182, k * 60 + 10, 25, 18, ROSE, .1, DARK)
    p.poly([(438 + 6 * math.cos(t), 182 + 6 * math.sin(t)) for t in np.linspace(0, 6.28, 16)], DARK)
    p.sprig(446, 158, 165, 36, 4, seed=8)
    p.stroke([(396, 330), (404, 366), (400, 402), (380, 436)], [2, 3, 3, 2], DARK)
    for x, z, a in ((398, 340, -55), (404, 356, 60), (404, 380, -60), (400, 398, 55)):
        p.leaf(x, z, a, 36, 10)
    p.sprig(540, 210, 20, 42, 5, seed=9)
    p.sprig(548, 162, 140, 34, 4, seed=10)
    p.stroke([(520, 130), (534, 170), (542, 214)], [2.4, 2.6, 1.6], DARK)
    p.sprig(508, 34, -20, 34, 4, seed=11)
    for k in range(3):
        p.leaf(430 + 16 * k, 18 + 10 * k, -46 + 6 * k, 38, 10, DARK, -.15)
    for k in range(4):
        p.leaf(590 + 5 * k, 300 + 26 * k, (-1) ** k * 58, 30, 9)
    # Smaller sprigs where the ground would lie too open: the plate has no bare piece broader than a hand.
    for i, (x, z, a, size, n) in enumerate(((30, 372, -30, 30, 4), (36, 330, -60, 26, 3), (150, 336, 40, 28, 3), (150, 180, 70, 26, 3), (238, 330, 30, 30, 4), (368, 232, 100, 28, 3), (408, 226, -20, 30, 4), (330, 318, 20, 28, 3),
                                            (420, 296, -50, 30, 4), (548, 256, 40, 30, 4), (500, 236, -10, 30, 4), (396, 128, 10, 34, 5), (470, 128, 50, 28, 3), (250, 64, -40, 28, 3), (262, 24, 20, 30, 4), (376, 44, -30, 30, 4), (160, 24, -10, 28, 3))):
        p.sprig(x, z, a, size, n, seed=30 + i)
        p.stroke([(x, z), (x - 7, z - 14), (x - 8, z - 30)], [2.6, 2.4, 1.2], DARK)
    a = np.stack([np.asarray(i) for i in p.im], -1)
    return a


def repeat(px):
    """The repeat at px mm to a pixel, linear light, first row at the top."""
    a = draw()
    n, m = round(H / px), round(W / px)
    return np.stack([np.asarray(Image.fromarray(a[..., k]).resize((m, n), Image.BOX)) for k in range(3)], -1).astype(float)


if __name__ == '__main__':
    a = repeat(.5)
    Image.fromarray((np.clip(np.hstack([a, a[:, :600]]), 0, 1) ** (1 / 2.2) * 255).astype('uint8')).save(sys.argv[1])
