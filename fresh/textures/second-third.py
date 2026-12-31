"""Surfaces of the third-class rooms of ship/palette/second.mjs, read from photographs of Olympic.

    python fresh/textures/second-third.py

secondLino: floor of the third-class smoking room, RMG 20507. Two squares by two to a tile.
Twenty corners of the squares were read and the camera solved on them together with the
posts, which stand on numbered frames: a square is .242 m, laid cornerwise to the ship.
secondPictures: four framed prints. RMG 20506 and 20507 show ships at sea and a few words;
the drawings here are stand-ins with the words that can be read.
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from PIL import ImageFont  # noqa: E402
from texlib import *  # noqa: E402,F403

speck, cloud = noise(90, 90, 1.0, seed=131), noise(5, 5, seed=132)


# --- the floor. Each square: a border, a field of the other tone, and on it a cross whose arms go
# to the corners, blunt and notched, a round bite between each two and one dot in the middle. Read
# from seven squares of RMG 20507 seen from straight above and laid over each other
# (out/third-rooms/floor507.py, motif.py): shares of a square, good to .01 ---------------
def fields(d, s):
    p = s / 2
    for i in range(2):
        for j in range(2):
            on = 255 if (i + j) % 2 else 0
            x, y = i * p, j * p

            def P(q, v):
                d.polygon([(x + (.5 + a) * p, y + (.5 + b) * p) for a, b in q], fill=v)

            def O(a, b, r, v):
                d.ellipse([x + (.5 + a - r) * p, y + (.5 + b - r) * p, x + (.5 + a + r) * p, y + (.5 + b + r) * p], fill=v)
            d.rectangle([x, y, x + p, y + p], fill=on)
            P([(-.332, -.332), (.332, -.332), (.332, .332), (-.332, .332)], 255 - on)
            for q in range(4):
                c, t = [(1, 0), (0, 1), (-1, 0), (0, -1)][q]
                turn = lambda L: [(a * c - b * t, a * t + b * c) for a, b in L]  # noqa: E731
                # One arm to the corner: a blunt lobe there, a small notch on both sides of it.
                P(turn([(0, 0), (.222, 0), (.220, .055), (.228, .085), (.222, .112), (.205, .142), (.216, .172), (.238, .212), (.238, .230), (.230, .238), (.212, .238), (.172, .216), (.142, .205), (.112, .222), (.085, .228), (.055, .220), (0, .222)]), on)
            for a, b in ((.168, 0), (-.168, 0), (0, .168), (0, -.168)):
                u, v = (.066, .082) if a else (.082, .066)
                d.ellipse([x + (.5 + a - u) * p, y + (.5 + b - v) * p, x + (.5 + a + u) * p, y + (.5 + b + v) * p], fill=255 - on)
                # Its mouth to the field outside, narrower than the bite.
                P([(a * 1.1 - (.03 if a else .058), b * 1.1 - (.058 if a else .03)), (a * 1.1 + (.045 if a else .058), b * 1.1 - (.058 if a else .03)), (a * 1.1 + (.045 if a else .058), b * 1.1 + (.058 if a else .045)), (a * 1.1 - (.045 if a else .058), b * 1.1 + (.058 if a else .045))], 255 - on)
            O(0, 0, .055, 255 - on)


pale = drawn(fields, over=2)[..., None]
# Two browns, hues chosen. The step between them is hers: borders 151 and 124 of 255, 1.53 to 1 in
# light; it stood at 3.2 before. Both in the middle of the former two, worn and clouded.
dark, light = np.array((.215, .122, .071)), np.array((.300, .187, .112))
col = dark * (1 - pale) + light * pale
save('secondLino', col * grey(.92 + .07 * speck + .09 * cloud),1 + .15 * noise(10, 10, seed=133), None)


# --- four prints, each a quarter of the layer --------------------------------------
S = N * 2
H = S // 2
im = Image.new('RGB', (S, S), (60, 56, 50))
d = ImageDraw.Draw(im)


def font(h):
    for f in ('C:/Windows/Fonts/timesbd.ttf', 'C:/Windows/Fonts/arialbd.ttf'):
        if os.path.exists(f):
            return ImageFont.truetype(f, int(h))
    return ImageFont.load_default()


def word(x, y, text, h, fill):
    f = font(h)
    w = d.textlength(text, font=f)
    d.text((x - w / 2, y - h / 2), text, font=f, fill=fill)


def liner(x, y, w, body, tops, funnel, n=4, smoke=None):
    """A steamer from the side, her length w, water line at y."""
    h = w * .062
    if smoke:
        for k in range(26):
            t = k / 25
            r = w * (.012 + .05 * t)
            cx, cy = x + w * (.30 - .5 * t), y - w * (.20 + .07 * t)
            d.ellipse([cx - r, cy - r * .55, cx + r, cy + r * .55], fill=smoke)
    d.polygon([(x - w / 2, y - h * 1.25), (x + w / 2, y - h * 1.55), (x + w * .475, y), (x - w * .455, y)], fill=body)
    d.polygon([(x - w * .33, y - h * 1.9), (x + w * .27, y - h * 2.05), (x + w * .30, y - h * 1.45), (x - w * .37, y - h * 1.32)], fill=tops)
    d.rectangle([x - w * .24, y - h * 2.4, x + w * .22, y - h * 1.95], fill=tops)
    for k in range(n):
        fx = x + w * (-.19 + .36 * k / max(1, n - 1))
        d.polygon([(fx, y - h * 2.3), (fx + w * .032, y - h * 2.3), (fx + w * .026, y - h * 4.1), (fx - w * .006, y - h * 4.1)], fill=funnel)
        d.polygon([(fx - w * .003, y - h * 3.65), (fx + w * .028, y - h * 3.65), (fx + w * .026, y - h * 4.1), (fx - w * .006, y - h * 4.1)], fill=(24, 22, 22))
    for m in (-.36, .36):
        d.line([(x + w * m, y - h * 1.3), (x + w * (m - .015), y - h * 5.4)], fill=(60, 48, 38), width=max(3, int(w * .005)))
    for k in range(9):
        a = x + w * (.46 - .11 * k)
        d.line([(a - w * .05, y + 3), (a + w * .02, y + 1)], fill=(206, 210, 204), width=4)


def sea(x0, y0, x1, y1, low, sky, water, seed):
    r = np.random.default_rng(seed)
    for k in range(40):
        t = k / 40
        d.rectangle([x0, y0 + (low - y0) * t, x1, low], fill=tuple(int(a + (b - a) * t) for a, b in zip(sky[0], sky[1])))
    d.rectangle([x0, low, x1, y1], fill=water)
    for k in range(150):
        y = low + (y1 - low) * r.uniform() ** .7
        a, w = r.uniform(x0, x1 - 40), r.uniform(14, 90)
        d.line([(a, y), (min(x1, a + w), y + r.uniform(-3, 3))], fill=tuple(int(min(255, c * r.uniform(1.05, 1.5))) for c in water), width=3)


# 0, above on the left: a pale print of a steamer on a dark mount, words above and below
# (RMG 20507, after wall).
x0, y0 = 0, 0
d.rectangle([x0, y0, x0 + H, y0 + H], fill=(58, 54, 46))
sea(x0 + H * .17, y0 + H * .20, x0 + H * .83, y0 + H * .80, y0 + H * .64, ((214, 208, 188), (228, 220, 196)), (112, 122, 116), 1)
liner(x0 + H * .5, y0 + H * .66, H * .52, (34, 32, 32), (214, 206, 186), (176, 128, 74), 2)
word(x0 + H * .5, y0 + H * .115, 'WHITE STAR LINE', H * .045, (196, 184, 150))
word(x0 + H * .5, y0 + H * .885, 'OCEAN STEAMERS', H * .040, (196, 184, 150))
# 1, above on the right: a dark print, a steamer at speed (RMG 20506, beside the table).
x0 = H
d.rectangle([x0, y0, x0 + H, y0 + H], fill=(122, 116, 100))
sea(x0 + H * .16, y0 + H * .17, x0 + H * .84, y0 + H * .83, y0 + H * .66, ((66, 74, 78), (118, 120, 112)), (44, 58, 62), 2)
liner(x0 + H * .5, y0 + H * .68, H * .56, (26, 24, 26), (180, 174, 156), (150, 104, 58), 4, (52, 54, 56))
word(x0 + H * .5, y0 + H * .095, 'AMERICAN LINE', H * .05, (226, 218, 196))
word(x0 + H * .5, y0 + H * .905, 'SCREW STEAMERS', H * .045, (226, 218, 196))
# 2, below on the left: a tall bill, Australia and Cape Town (RMG 20506, by the door).
x0, y0 = 0, H
sea(x0 + 10, y0 + 10, x0 + H - 10, y0 + H - 10, y0 + H * .60, ((190, 196, 182), (222, 210, 176)), (74, 104, 108), 3)
d.polygon([(x0 + 10, y0 + H * .60), (x0 + H * .28, y0 + H * .40), (x0 + H * .46, y0 + H * .52), (x0 + H * .64, y0 + H * .60)], fill=(134, 138, 126))
liner(x0 + H * .56, y0 + H * .62, H * .70, (28, 26, 28), (226, 218, 196), (190, 136, 78), 1, (120, 122, 116))
d.rectangle([x0 + 10, y0 + H * .74, x0 + H - 10, y0 + H - 10], fill=(38, 44, 46))
word(x0 + H * .58, y0 + H * .80, 'AUSTRALIA', H * .095, (222, 206, 160))
word(x0 + H * .58, y0 + H * .905, 'CAPETOWN', H * .080, (222, 206, 160))
# 3, below on the right: a bill of the Leyland Line (RMG 20506, on the casing at the side).
x0 = H
d.rectangle([x0, y0, x0 + H, y0 + H], fill=(48, 46, 44))
sea(x0 + H * .10, y0 + H * .17, x0 + H * .90, y0 + H * .90, y0 + H * .60, ((172, 176, 164), (206, 198, 170)), (70, 92, 94), 4)
liner(x0 + H * .5, y0 + H * .63, H * .62, (36, 30, 30), (208, 200, 178), (164, 96, 70), 1, (110, 110, 106))
word(x0 + H * .5, y0 + H * .09, 'LEYLAND LINE', H * .085, (216, 206, 176))
col = np.asarray(im.resize((N, N), Image.LANCZOS)).astype(float) / 255
save('secondPictures', (col ** 2.2) * grey(.97 + .03 * speck), 1.0)
