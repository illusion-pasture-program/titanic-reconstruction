"""Surfaces of the first-class staircases.

    python fresh/textures/stairs.py

Fig. 73 and Fig. 74 of The Shipbuilder 1911 give the floor, the dome, the
beaded lamps and the clock. Nothing gives the pictures on the lower landings.
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from texlib import *  # noqa: E402,F403


def step(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# --- floor: four tiles by four, a star in every other tile of every other row
T = 4
i, j = np.floor(X * T).astype(int), np.floor(Y * T).astype(int)
p, q = (X * T) % 1 * 2 - 1, (Y * T) % 1 * 2 - 1
star = ((i == 0) & (j == 0)) | ((i == 2) & (j == 2))
# Pieces of one tile, measured on Fig. 73: a small diamond in the middle, cut
# corners, and between them pale kites pinched at a third of the way out with
# dark wedges on both sides.
a, b = np.maximum(np.abs(p), np.abs(q)), np.minimum(np.abs(p), np.abs(q))
wedge = (b > (a - .34) * .5) & (a > .34 - .0625 * b) & (b < .32 + (a - .32) * .015)
dark = star & ((a + b < .34) | (a + b > 1.33) | wedge)
# Tones from Rau's photograph, straightened with his camera: the dark pieces
# give half the light of the field, and no joint can be made out in it. Fig. 73
# has joints, but as lines ruled in by the retoucher. None is drawn: LoC 4724, 13235
# and 10900 show none either.
cream, slate = np.array([.86, .84, .78]), np.array([.43, .425, .41])
mott = .5 * noise(90, 90, 1.0, seed=20) + .5 * noise(7, 7, seed=21)
col = cream * (1 + .035 * mott)[..., None]
col = np.where(dark[..., None], slate * (1 + .06 * mott)[..., None], col)
save('stairsFloor', col, 1 + .22 * noise(10, 10, seed=24), noise(12, 12, seed=25), .0001)

# --- strings of cut beads ------------------------------------------------------
B = 24
a, b = (X * B) % 1 - .5, (Y * B + .5 * (np.floor(X * B) % 2)) % 1 - .5
d = np.hypot(a, b) * 2
bead = np.sqrt(np.clip(1 - d ** 2, 0, 1))
spark = np.exp(-(((a + .14) ** 2 + (b + .16) ** 2) / .010))
wire = np.exp(-(a / .07) ** 2)
col = np.stack([.36 + .60 * bead + .3 * spark, .33 + .58 * bead + .3 * spark, .25 + .50 * bead + .3 * spark], 2)
save('stairsBeads', col * grey(1 - .35 * wire * (bead < .3)), .7, bead, .012)

# --- running leaf: U across the band, V along it --------------------------------
u = X
# Overlapping leaves that lean along the band.
c = np.abs(u - .5) * 2
s = (V * 2 + .55 * c ** 1.5) % 1
leaf = np.clip(1 - s, 0, 1) ** .7 * step(1.0, .82, c)
vein = np.exp(-((u - .5) / .03) ** 2) + .6 * np.exp(-(((s * 3 + c * 2.2) % 1 - .5) / .13) ** 2)
side = step(.86, .93, c)
H = leaf * .8 - .22 * vein * leaf + .75 * side
save('stairsLeaf', grey(np.clip(.60 + .44 * H + .03 * noise(20, 60, seed=50), 0, 1)), 1 + .2 * (1 - leaf), H, .085)

# --- the dial ----------------------------------------------------------------------
def dial(d, s):
    c = s / 2
    def ring(r, w):
        d.ellipse([c - r * s, c - r * s, c + r * s, c + r * s], outline=255, width=int(w * s))
    ring(.485, .014), ring(.385, .006), ring(.445, .005)
    num = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
    for h in range(60):
        a = h / 60 * 2 * math.pi
        x, y = math.sin(a), -math.cos(a)
        d.line([(c + x * .445 * s, c + y * .445 * s), (c + x * .475 * s, c + y * .475 * s)], fill=255, width=int((.012 if h % 5 == 0 else .004) * s))
    for h, m in enumerate(num):
        a = h / 12 * 2 * math.pi
        x, y = math.sin(a), -math.cos(a)
        n = len(m)
        for k, ch in enumerate(m):
            o = (k - (n - 1) / 2) * .030
            cx, cy = c + (x * .342 - y * o) * s, c + (y * .342 + x * o) * s
            def at(p, q):
                return (cx + (-y * p + x * q) * s, cy + (x * p + y * q) * s)
            if ch == 'I':
                d.line([at(0, -.04), at(0, .04)], fill=255, width=int(.010 * s))
            elif ch == 'V':
                d.line([at(-.013, .04), at(0, -.04), at(.013, .04)], fill=255, width=int(.008 * s))
            else:
                d.line([at(-.013, .04), at(.013, -.04)], fill=255, width=int(.009 * s))
                d.line([at(.013, .04), at(-.013, -.04)], fill=255, width=int(.006 * s))
    # A few minutes past ten.
    for ang, ln_, w in ((10.12 / 12, .21, .022), (7 / 60, .33, .013)):
        a = ang * 2 * math.pi
        d.line([(c - math.sin(a) * .05 * s, c + math.cos(a) * .05 * s), (c + math.sin(a) * ln_ * s, c - math.cos(a) * ln_ * s)], fill=255, width=int(w * s))
    d.ellipse([c - .022 * s, c - .022 * s, c + .022 * s, c + .022 * s], fill=255)


ink = drawn(dial)
save('stairsDial', np.array([.90, .87, .78]) * grey(1 - .93 * ink) * grey(1 - .10 * step(.30, .5, np.hypot(X - .5, Y - .5))), .5)

# --- oil painting: evening harbour with trees, invented for the lower landings
yy = V
ridge = .46 + .05 * noise(5, .01, seed=61) + .02 * noise(22, .01, seed=62)
cloud = noise(3, 9, 1.1, seed=63) * .5 + noise(9, 26, 1.0, seed=64) * .3
glow = np.exp(-(((X - .63) / .33) ** 2 + ((yy - .54) / .20) ** 2))
sky = np.stack([.30 + .52 * glow + .13 * cloud, .33 + .36 * glow + .11 * cloud, .37 + .10 * glow + .10 * cloud], 2) * grey(.82 + .30 * (1 - yy))
water = np.stack([.20 + .45 * glow, .22 + .32 * glow, .22 + .13 * glow], 2) * grey(.86 + .22 * noise(8, 70, 1.0, seed=65))
hill = np.stack([.17 + .10 * glow, .17 + .07 * glow, .15 + .02 * glow], 2) * grey(1 + .25 * noise(30, 30, seed=66))
img = np.where((yy > .40)[..., None], sky, water)
img = np.where(((yy > .40) & (yy < ridge))[..., None], hill, img)
bank = .17 + .07 * np.cos((X - .1) * 5) + .02 * noise(20, .01, seed=67)
img = np.where((yy < bank)[..., None], np.array([.115, .095, .050]) * grey(1 + .55 * noise(60, 40, seed=68)), img)
crown = noise(12, 12, 1.0, seed=69)
for cx, cy, rx, ry in ((.13, .66, .17, .27), (.27, .55, .10, .16), (.90, .50, .10, .13)):
    m = ((X - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 + .45 * crown < .86
    img = np.where(m[..., None], np.array([.095, .100, .045]) * grey(1 + .6 * noise(70, 70, seed=70) + .5 * glow), img)
for x0, x1, lo, hi in ((.118, .142, .12, .62), (.262, .274, .14, .50), (.896, .904, .16, .44)):
    img = np.where((((X > x0 + .02 * yy) & (X < x1 + .02 * yy)) & (yy > lo) & (yy < hi))[..., None], np.array([.075, .055, .035]), img)


def boats(d, s):
    for x, y, k in ((.58, .37, .10), (.72, .40, .06), (.46, .405, .04)):
        d.polygon([((x - k) * s, (1 - y) * s), ((x + k) * s, (1 - y) * s), ((x + k * .8) * s, (1 - y + k * .22) * s), ((x - k * .8) * s, (1 - y + k * .22) * s)], fill=255)
        d.line([(x * s, (1 - y) * s), (x * s, (1 - y - k * 2.3) * s)], fill=255, width=int(.004 * s))
        d.polygon([(x * s, (1 - y - k * 2.1) * s), ((x - k * .9) * s, (1 - y - k * .3) * s), (x * s, (1 - y - k * .3) * s)], fill=170)


b = drawn(boats)
img = img * grey(1 - b) + np.array([.23, .13, .08]) * grey(b)
strokes = noise(110, 40, .9, seed=71)
save('stairsPainting', np.clip(img, 0, 1) * grey(.93 + .09 * strokes), .9, strokes, .0022)
