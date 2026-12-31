"""Draws the surface textures of the fresh build.

    python fresh/textures.py [path to the aligned-plans repository]

Each layer is a colour picture (alpha = how rough, relative to the material)
and a normal picture (alpha = height). Patterns seen on the 1911 plates are
drawn from them. The figure windows and the painting are cut from Fig. 82 of
The Shipbuilder and tinted, because nothing would be more faithful than the
plate. That plate shows Olympic. All hues are inferred: the plates are grey.
"""
import json
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
# The plans lie in this repository (the public copy) or in the one beside it.
PLANS = sys.argv[1] if len(sys.argv) > 1 else next((p for p in (os.path.join(HERE, '..'), os.path.join(HERE, '..', '..', 'cleanTitanic2')) if os.path.exists(os.path.join(p, 'evidence', 'plans', 'profile.jpg'))), os.path.join(HERE, '..'))
OUT = os.path.join(HERE, '..', 'public', 'fresh', 'tex')
os.makedirs(OUT, exist_ok=True)
MEANS = {}
N = 1024
rng = np.random.default_rng(1912)
Y, X = np.mgrid[0:N, 0:N] / N


def noise(fx, fy, sharp=1.5, seed=None):
    """Tileable noise, mean 0, about -1..1, stretched by fx, fy cycles."""
    r = np.random.default_rng(seed if seed is not None else rng.integers(1 << 30))
    f = np.fft.fft2(r.standard_normal((N, N)))
    u, v = np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N)
    k = np.sqrt((u / fx) ** 2 + (v / fy) ** 2)
    f *= 1 / (1 + k ** (2 * sharp))
    f[0, 0] = 0
    out = np.real(np.fft.ifft2(f))
    return np.clip(out / (2.2 * out.std()), -1.5, 1.5)


def warp(a, dx, dy):
    """Shift an image by per-pixel offsets, as a share of its size."""
    i = (np.round((Y + dy) * N).astype(int)) % N
    j = (np.round((X + dx) * N).astype(int)) % N
    return a[i, j]


def grey(v):
    return np.repeat(np.asarray(v)[..., None], 3, 2)


def save(name, colour, rough=1.0, height=None, depth=1.0):
    """`depth` is the height of the relief against the width of the layer."""
    colour = np.clip(colour, 0, 1)
    rough = np.clip(np.broadcast_to(rough, (N, N)) * 0.5, 0, 1)
    Image.fromarray((np.dstack([colour, rough]) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{name}.color.png')
    h = np.zeros((N, N)) if height is None else np.asarray(height, float)
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * N / 2 * depth
    gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * N / 2 * depth
    # Rows run downward in the file and v upward on the ship.
    n = np.dstack([-gx, gy, np.ones((N, N))])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    span = h.max() - h.min()
    a = (h - h.min()) / span if span > 1e-9 else np.full((N, N), .5)
    Image.fromarray((np.dstack([n * .5 + .5, a]) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{name}.normal.png')
    MEANS[name] = [round(float(v), 4) for v in colour.mean((0, 1))]
    print(name)


def drawn(draw, size=N, mode='L', over=2, fill=0):
    im = Image.new(mode, (size * over, size * over), fill)
    draw(ImageDraw.Draw(im), size * over)
    return np.asarray(im.resize((size, size), Image.LANCZOS)).astype(float) / 255


def blur(a, r):
    pad = int(r * 3) + 1
    im = Image.fromarray((np.clip(np.pad(a, pad, mode='wrap'), 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))
    return np.asarray(im)[pad:-pad, pad:-pad].astype(float) / 255


# --- plain, painted steel, plating ----------------------------------------
save('plain', grey(np.ones((N, N))))
fine, slow = noise(160, 160), noise(4, 4)
streak = noise(40, 3)
save('steel', grey(.97 + .018 * slow + .014 * streak), 1 + .10 * noise(20, 20), .5 + .25 * fine * .12 + .5 * slow, .0035)

# Plates 4.5 m wide in the tile, lapped, with double rows of rivets.
relief = np.zeros((N, N))
relief += .30 * noise(5, 4)
for row in range(2):
    y0 = row / 2
    band = ((Y - y0) % 1) < .5
    relief += np.where(band, .55 * (1 - ((Y - y0) % .5) / .5), 0) * .6
rivets = []
for row in (0, .5):
    for off in (.012, .03):
        rivets += [((k + .5) / 48, row + off) for k in range(48)]
for col, row in ((.25, 0), (.75, .5)):
    for off in (-.018, .018):
        rivets += [(col + off, row + (k + .5) / 48) for k in range(2, 24)]


def studs(d, s):
    for x, y in rivets:
        r = s * .0028
        d.ellipse([x * s - r, y * s - r, x * s + r, y * s + r], fill=255)


stud = blur(drawn(studs), .8)
seam = drawn(lambda d, s: [d.line([(c * s, r * s), (c * s, (r + .5) * s)], fill=255, width=max(1, int(s * .0012))) for c, r in ((.25, 0), (.75, .5))])
lap = np.clip(1 - np.abs(((Y + .25) % .5) - .25) / .0016, 0, 1)
save('plates', grey(.965 + .018 * slow + .018 * streak - .07 * blur(lap, 1) - .035 * seam), 1 + .10 * noise(20, 20),
     relief * .25 + .9 * stud - .3 * seam, .0022)

# --- laid deck: sixteen planks of 5 inches across the tile ----------------
P = 16
plank = np.floor(X * P).astype(int)
across = (X * P) % 1
tone = np.random.default_rng(5).uniform(-1, 1, (P, 5))
butts = np.random.default_rng(6).uniform(0, 1, P)
along = (Y - butts[plank]) % 1
grain = noise(300, 7, 1.1)
broad = noise(90, 3)
wood = .80 + .055 * tone[plank, 0] + .085 * grain + .045 * broad
caulk = np.clip((.5 - np.abs(across - .5)) * P * 3.2 / P * 10, 0, 1)
butt = np.clip(np.minimum(along, 1 - along) * N / 2.4, 0, 1)
gap = np.minimum(caulk, butt)
col = grey(wood) * (1 + .035 * np.dstack([tone[plank, 1], 0 * wood, -tone[plank, 1]]))
save('teak', col * grey(.24 + .76 * gap), 1 + .15 * grain, gap * .8 + .16 * grain, .0016)

# --- mahogany, burr, inlay ------------------------------------------------
curl = noise(5, 1.4, seed=11)
base = noise(70, 2.4, 1.2, seed=12)
rings = np.sin((X * 9 + .55 * curl) * 2 * math.pi) * .5
ribbon = noise(9, 26, seed=13) * np.clip(noise(5, 2, seed=14) + .3, 0, 1)
pores = np.clip(noise(420, 26, 1.0, seed=15) - .35, 0, 1)
tone = .80 + .13 * warp(base, .012 * curl, 0) + .10 * rings * .6 + .10 * ribbon
save('mahogany', np.dstack([tone + .02, tone * (1 - .05 * rings) - .01, tone * .97 - .03]) * grey(1 - .42 * pores),
     1 + .22 * pores, 1 - pores * .7 + .12 * base, .0009)
a, b = noise(7, 5, 1.3, seed=21), noise(9, 7, 1.3, seed=22)
swirl = np.sin((a * 2.7 + b * 1.6) * math.pi * 1.7)
eyes = np.clip(noise(46, 46, 1.6, seed=23) - .55, 0, 1)
tone = .72 + .24 * swirl * .8 + .10 * noise(30, 30, seed=24)
# The figure mirrors about the middle, as matched leaves of veneer do.
half = tone - .55 * eyes
half = np.where(X < .5, half, half[:, ::-1])
save('burr', np.dstack([half + .04, half * .93, half * .84]), 1.0, .5 + .1 * half, .0004)


def pearl(d, s):
    """Hanging scrolls and husks in pale inlay, repeating upwards."""
    for k in range(4):
        c, y0 = s / 2, s * k / 4
        for t in np.linspace(0, 1, 60):
            for sgn in (-1, 1):
                x = c + sgn * s * .13 * math.sin(math.pi * t) ** 1.0
                y = y0 + s * .25 * t
                r = s * (.004 + .004 * math.sin(math.pi * t))
                d.ellipse([x - r, y - r, x + r, y + r], fill=255)
        for sgn in (-1, 1):
            for j in range(3):
                x, y = c + sgn * s * (.17 + .03 * j), y0 + s * (.09 + .035 * j)
                d.ellipse([x - s * .02, y - s * .008, x + s * .02, y + s * .008], fill=255)
        d.polygon([(c, y0 + s * .055), (c + s * .03, y0 + s * .125), (c, y0 + s * .195), (c - s * .03, y0 + s * .125)], outline=255, width=int(s * .006))
        d.ellipse([c - s * .012, y0 + s * .113, c + s * .012, y0 + s * .137], fill=255)
    for x in (.12, .88):
        d.line([(x * s, 0), (x * s, s)], fill=255, width=int(s * .012))


pearls = drawn(pearl)
wood = np.asarray(Image.open(f'{OUT}/mahogany.color.png').convert('RGB')).astype(float) / 255
sheen = .5 + .5 * noise(60, 60, seed=31)
shell = np.dstack([.62 + .08 * sheen, .58 + .02 * sheen, .47 + .12 * (1 - sheen)])
# The wood colour is in the picture here, because pearl is paler than wood.
save('inlay', wood * np.array([.40, .165, .075]) * grey(1 - pearls) + shell * grey(pearls), 1 - .3 * pearls, .1 * pearls, .0004)

# --- smoking-room floor from the foreground of Fig. 82 --------------------
# Squares set in a grid of light strips, each with a dark band, an inner
# lozenge of the lighter colour and a small flower.
G = 2
u, v = (X * G) % 1, (Y * G) % 1
cu, cv = np.abs(u - .5), np.abs(v - .5)
ring, dia = np.maximum(cu, cv), cu + cv
cream, tan, brown, green = np.array([.70, .60, .43]), np.array([.46, .29, .15]), np.array([.145, .062, .032]), np.array([.10, .15, .095])
tile = np.ones((N, N, 3)) * cream
tile[ring < .425] = brown
tile[ring < .385] = tan
tile[ring < .275] = brown
tile[ring < .245] = cream * .96
ang = np.arctan2(v - .5, u - .5)
rad = np.hypot(u - .5, v - .5)
flower = rad < .085 * (1 + .55 * np.cos(4 * ang))
tile[flower] = green
tile[rad < .028] = tan
tile[(np.abs(cu - cv) < .012) & (ring > .285) & (ring < .375)] = cream
corner = np.maximum(np.abs(u - np.round(u)), np.abs(v - np.round(v))) < .072
tile[corner] = green
joint = np.minimum.reduce([np.abs(ring - .425), np.abs(ring - .245)]) < .0035
mottled = 1 + .07 * noise(70, 70, seed=41) + .05 * noise(9, 9, seed=42)
soft = np.dstack([blur(tile[..., k], .7) for k in range(3)])
save('tiles', soft * grey(mottled) * grey(1 - .35 * joint), 1 + .25 * noise(12, 12, seed=43), 1 - joint * 1.0 + .06 * noise(40, 40, seed=44), .0007)


# --- figured chair cover from Fig. 82: small scattered leaves on a ground -
def sprigs(shade):
    def draw(d, s):
        r = np.random.default_rng(77)
        for k in range(150):
            x, y = (k % 13 + r.uniform(-.35, .35)) / 13 * s, (k // 13 + r.uniform(-.35, .35)) / 12 * s
            t0 = r.uniform(0, 6.28)
            size = s * r.uniform(.012, .023)
            for px in (-s, 0, s):
                for py in (-s, 0, s):
                    n = 5 if k % 3 else 3
                    for j in range(n):
                        if (j + k) % 2 != shade and k % 3:
                            continue
                        t = t0 + j / n * 6.283
                        cx, cy = x + px + math.cos(t) * size, y + py + math.sin(t) * size
                        q = size * .75
                        d.ellipse([cx - q, cy - q, cx + q, cy + q], fill=255)
                    if shade == 0:
                        pts = [(x + px + math.cos(t0 + w * 2) * size * (1 + 2.6 * w), y + py + math.sin(t0 + w * 2) * size * (1 + 2.6 * w)) for w in np.linspace(0, 1, 12)]
                        d.line(pts, fill=255, width=int(s * .0035))
    return draw


deep, pale = drawn(sprigs(0)), drawn(sprigs(1))
weave = .5 + .25 * np.sin(X * 2 * math.pi * 150) + .25 * np.sin(Y * 2 * math.pi * 150)
ground, leaf, light = np.array([.105, .150, .085]), np.array([.030, .050, .030]), np.array([.30, .245, .125])
cloth = ground * grey(1 + .14 * noise(12, 12, seed=51)) * (1 - deep[..., None]) + leaf * deep[..., None]
cloth = cloth * (1 - .8 * pale[..., None] * (1 - deep[..., None])) + light * .8 * pale[..., None] * (1 - deep[..., None])
save('cloth', cloth * grey(.86 + .28 * weave), 1.0, .55 * weave + .4 * np.maximum(deep, pale), .0016)

cells = np.abs(noise(70, 70, 2.2, seed=61))
save('leather', grey(.95 + .1 * noise(8, 8, seed=62)), 1 + .2 * noise(20, 20, seed=63), np.clip(cells * 3, 0, 1), .0012)

# --- marble, plaster, canvas ---------------------------------------------
w1, w2 = noise(3, 3, 1.4, seed=71), noise(6, 5, 1.3, seed=72)
vein = np.exp(-np.abs(warp(noise(4, 3, 1.5, seed=73), .05 * w1, .05 * w2)) * 26)
thin = np.exp(-np.abs(warp(noise(9, 7, 1.4, seed=74), .04 * w2, .03 * w1)) * 34)
save('marble', np.dstack([.97 - .30 * vein - .12 * thin, .97 - .29 * vein - .12 * thin, .97 - .25 * vein - .11 * thin]) + .015 * grey(w1), 1.0)
save('plaster', grey(.98 + .012 * noise(6, 6, seed=81)), 1.0, .5 * noise(50, 50, seed=82), .0011)
threads = np.sin(X * 2 * math.pi * 128) * np.sin(Y * 2 * math.pi * 128)
save('canvas', grey(.95 + .035 * threads + .03 * noise(6, 6, seed=83)), 1.0, threads, .0009)

# --- funnel: vertical butts every third of the tile, level laps ----------
relief = .22 * noise(5, 3, seed=91)
seams = drawn(lambda d, s: [d.line([(x * s, y0 * s), (x * s, (y0 + .5) * s)], fill=255, width=int(s * .002)) for x, y0 in ((1 / 6, 0), (1 / 2, .5), (5 / 6, 0), (1 / 6, 0))]
              + [d.line([(0, y0 * s), (s, y0 * s)], fill=255, width=int(s * .002)) for y0 in (.001, .5)])
dots = drawn(lambda d, s: [d.ellipse([x * s - s * .002, y * s - s * .002, x * s + s * .002, y * s + s * .002], fill=255)
                           for y in (.012, .512) for x in (np.arange(60) + .5) / 60])
wash = noise(30, 2, seed=92)
save('funnel', grey(.965 + .035 * wash + .02 * slow - .10 * blur(seams, 1)), 1 + .12 * noise(12, 8, seed=93), relief + .8 * blur(dots, .8) - .35 * seams, .0022)


# --- carved scrollwork: running acanthus scroll of the frieze -------------
def carving(d, s):
    def spiral(cx, cy, r, spin, start, turns=1.45, w=.020):
        pts = []
        for t in np.linspace(0, 1, 90):
            q = start + spin * t * turns * 2 * math.pi
            k = r * (1 - .86 * t)
            pts.append((cx + k * math.cos(q), cy + k * math.sin(q)))
        for i, (x, y) in enumerate(pts):
            q = s * w * (1 - .6 * i / len(pts))
            d.ellipse([x - q, y - q, x + q, y + q], fill=255)
        q = s * .026
        d.ellipse([pts[-1][0] - q, pts[-1][1] - q, pts[-1][0] + q, pts[-1][1] + q], fill=255)
        for i in range(0, 62, 9):
            x, y = pts[i]
            t = math.atan2(y - cy, x - cx) + spin * .7
            for j in range(9):
                k = s * .085 * (1 - i / 95) * j / 8
                q = s * .013 * math.sin(math.pi * (j + 1) / 10) + s * .003
                a = t + j * .05 * spin
                d.ellipse([x + math.cos(a) * k - q, y + math.sin(a) * k - q, x + math.cos(a) * k + q, y + math.sin(a) * k + q], fill=255)
    for px in (-1, 0, 1):
        spiral((.25 + px) * s, .46 * s, .23 * s, 1, math.pi)
        spiral((.75 + px) * s, .54 * s, .23 * s, -1, math.pi)
    for k in range(20):
        for y in (.055, .945):
            x = (k + .5) / 20 * s
            d.ellipse([x - s * .017, y * s - s * .017, x + s * .017, y * s + s * .017], fill=255)


mask = drawn(carving)
relief = .5 * blur(mask, 2) + .5 * blur(mask, 9)
wood = wood.mean(2)
hollow = np.clip(1 - 1.1 * (blur(mask, 14) - relief) - .35 * (1 - blur(mask, 5)), .42, 1.1)
save('scroll', grey(np.clip(wood * hollow * 1.1, 0, 1)), 1.0, relief, .030)


# --- leaded glass, Fig. 84 ------------------------------------------------
def pane_layout(d, s, lines):
    """Lower light 0..0.72 of the height from the bottom, transom above."""
    H = s
    y = lambda t: H * (1 - t)
    w = int(s * .0075)

    def line(p, k=1.0):
        if lines:
            d.line([(a * s, y(b)) for a, b in p], fill=255, width=max(1, int(w * k)), joint='curve')

    def border(x0, y0, x1, y1, m, nx, ny):
        line([(x0, y0), (x1, y0), (x1, y1), (x0, y1), (x0, y0)], 1.5)
        line([(x0 + m, y0 + m * .5), (x1 - m, y0 + m * .5), (x1 - m, y1 - m * .5), (x0 + m, y1 - m * .5), (x0 + m, y0 + m * .5)])
        for k in range(1, nx):
            q = x0 + (x1 - x0) * k / nx
            line([(q, y0), (q, y0 + m * .5)]), line([(q, y1 - m * .5), (q, y1)])
        for k in range(1, ny):
            q = y0 + (y1 - y0) * k / ny
            line([(x0, q), (x0 + m, q)]), line([(x1 - m, q), (x1, q)])

    border(.01, .005, .99, .715, .085, 5, 9)
    # Honeycomb in the head and foot of the lower light.
    for j in range(-1, 30):
        for i in range(-1, 6):
            cx, cy = .095 + .162 * (i + (j % 2) / 2), .045 + .0405 * j
            if cy > .675 or (.20 < cy < .52):
                continue
            pts = [(cx + .081 * math.sin(k * math.pi / 3), cy + .027 * math.cos(k * math.pi / 3)) for k in range(7)]
            pts = [(min(max(a, .095), .905), min(max(b, .048), .672)) for a, b in pts]
            line(pts, .8)
    cart = cartouche()
    line(cart, 1.6)
    line([(.5 + (a - .5) * .86, .36 + (b - .36) * .93) for a, b in cart], 1.1)
    border(.01, .755, .99, .995, .085, 5, 4)
    octagon = [(.30, .80), (.70, .80), (.81, .835), (.81, .915), (.70, .95), (.30, .95), (.19, .915), (.19, .835), (.30, .80)]
    line(octagon, 1.4)
    line([(.5 + (a - .5) * .82, .875 + (b - .875) * .82) for a, b in octagon])
    for a, b, c, e in ((.095, .80, .30, .80), (.095, .95, .30, .95), (.70, .80, .905, .80), (.70, .95, .905, .95)):
        line([(a, b), (c, e)], .8)


def cartouche():
    """Waisted octagon with round ends."""
    pts = []
    for k in range(13):
        t = math.pi * k / 12
        pts.append((.5 - .22 * math.cos(t), .535 + .045 * math.sin(t)))
    pts += [(.72, .51), (.80, .49), (.80, .23), (.72, .21)]
    for k in range(13):
        t = math.pi * k / 12
        pts.append((.5 + .22 * math.cos(t), .185 - .045 * math.sin(t)))
    pts += [(.28, .21), (.20, .23), (.20, .49), (.28, .51)]
    return pts + pts[:1]


came = drawn(lambda d, s: pane_layout(d, s, True), over=3)
r = np.random.default_rng(84)
V = 1 - Y
# Every small light of glass takes its own shade from the leads around it.
inside = drawn(lambda d, s: d.polygon([(a * s, (1 - b) * s) for a, b in cartouche()], fill=255)) > .5
from_lead = np.zeros((N, N, 3))
hexes = np.stack([np.floor(X * 6.17 + .5 * (np.floor(V * 24.7) % 2)), np.floor(V * 24.7)], 2).astype(int)
shades = r.uniform(.62, 1.0, (40, 40))
amber, pale, rose, sage = np.array([.92, .66, .28]), np.array([.93, .88, .70]), np.array([.62, .30, .20]), np.array([.48, .62, .42])
mix = shades[hexes[..., 1] % 40, hexes[..., 0] % 40]
from_lead = pale * grey(mix)
edge = (X < .095) | (X > .905) | (V < .048) | ((V > .672) & (V < .715)) | ((V > .755) & (V < .797)) | (V > .953)
block = r.uniform(.6, 1, (12, 24))[(X * 5).astype(int), (V * 21).astype(int)]
from_lead[edge] = (amber * grey(block))[edge]
odd = (mix > .93) & ~edge
from_lead[odd] = (sage * grey(mix))[odd]
odd = (mix < .66) & ~edge
from_lead[odd] = (rose * grey(mix + .25))[odd]
# A landscape in the cartouche: sky, hills, water and a ship.
sky = np.array([.86, .88, .80]) * grey(.86 + .12 * noise(6, 12, seed=86))
hill = V < .35 + .035 * np.sin(X * 17 + 1) + .012 * noise(9, 9, seed=87)
land = np.where(grey(hill), np.array([.50, .52, .33]) * grey(.85 + .2 * noise(14, 14, seed=88)), sky)
water = V < .285 + .004 * np.sin(X * 60)
land = np.where(grey(water), np.array([.52, .66, .66]) * grey(.85 + .2 * noise(5, 40, seed=89)), land)
boat = drawn(lambda d, s: (d.polygon([(.36 * s, .728 * s), (.64 * s, .728 * s), (.60 * s, .752 * s), (.40 * s, .752 * s)], fill=255),
                           d.polygon([(.49 * s, .60 * s), (.49 * s, .72 * s), (.38 * s, .72 * s)], fill=200),
                           d.polygon([(.51 * s, .575 * s), (.51 * s, .72 * s), (.61 * s, .72 * s)], fill=200)))
land = land * (1 - .75 * boat[..., None]) + np.array([.42, .24, .12]) * .75 * boat[..., None]
from_lead[inside] = land[inside]
octo = (V > .80) & (V < .95) & (np.abs(X - .5) < .31)
from_lead[octo & ~edge] = (np.array([.88, .80, .56]) * grey(.9 + .1 * noise(8, 8, seed=90)))[octo & ~edge]
frame = (V > .715) & (V < .755)
came = np.clip(np.maximum(came, frame * 1.0), 0, 1)
ripple = noise(30, 30, seed=94)
save('lead', from_lead * grey(1 - .97 * came), 1 + 1.5 * came, .15 * ripple + .8 * blur(came, 1.5), .004)


# --- shell lights over the bays, Fig. 82 ----------------------------------
def shell_lines(d, s):
    c = (s / 2, s)
    w = int(s * .009)
    for k in range(13):
        t = math.pi * k / 12
        d.line([(c[0] - .17 * s * math.cos(t), c[1] - .34 * s * math.sin(t)), (c[0] - .5 * s * math.cos(t), c[1] - s * math.sin(t))], fill=255, width=w)
    for q in (.17, .36, .485):
        d.arc([c[0] - q * s, c[1] - 2 * q * s, c[0] + q * s, c[1] + 2 * q * s], 180, 360, fill=255, width=w)
    for k in range(12):
        t = math.pi * (k + .5) / 12
        x, y = c[0] - .335 * s * math.cos(t), c[1] - .67 * s * math.sin(t)
        d.arc([x - .045 * s, y - .07 * s, x + .045 * s, y + .07 * s], 0, 360, fill=255, width=w)
    d.line([(0, s - 2), (s, s - 2)], fill=255, width=w * 2)


came = drawn(shell_lines, over=3)
q = np.hypot((X - .5) * 2, V)
sector = np.floor(np.arctan2(V, (X - .5) * 2) / math.pi * 12).astype(int) % 12
tint = np.where(grey(q < .34), amber, np.where(grey(q < .72), pale, np.where(grey(sector % 2 == 0), sage * 1.25, amber)))
save('lunette', tint * grey(.84 + .14 * noise(20, 20, seed=95)) * grey(1 - .97 * came), 1.0, blur(came, 1.5), .004)

# --- pieces of the plate itself ------------------------------------------
plate = Image.open(os.path.join(PLANS, 'evidence', 'magazine', 'figures', 'p0272_fig_82.jpg')).convert('L')
K = plate.size[0] / 2464


def cut(quad, soften):
    """Square up a four-cornered piece: top-left, bottom-left, bottom-right, top-right."""
    pts = [c * K for p in quad for c in p]
    im = plate.filter(ImageFilter.GaussianBlur(soften)).transform((N, N), Image.QUAD, pts, Image.BICUBIC)
    a = np.asarray(im).astype(float) / 255
    lo, hi = np.percentile(a, [2, 98])
    return np.clip((a - lo) / (hi - lo), 0, 1)


def toned(a, dark, mid, light):
    dark, mid, light = map(np.array, (dark, mid, light))
    t = a[..., None]
    return np.where(t < .5, dark + (mid - dark) * t * 2, mid + (light - mid) * (t * 2 - 1))


g = cut([(52, 456), (50, 846), (296, 846), (298, 456)], 1.6)
fig = toned(g, (.03, .025, .02), (.46, .40, .24), (.96, .90, .70))
inner = (X > .17) & (X < .83) & (V > .10) & (V < .90)
fig[inner] = toned(g, (.04, .05, .06), (.30, .40, .38), (.92, .86, .66))[inner]
save('figure', fig, 1.0)
# The two small windows beside the fire are too coarse on the plate to use.
# They hold robed figures too, so they borrow the large one.
save('niche', fig, 1.0)
g = cut([(1606, 694), (1606, 800), (1842, 797), (1842, 676)], 1.5)
sea = np.clip((.47 - V) / .16, 0, 1)[..., None]
pic = toned(g, (.05, .06, .07), (.33, .36, .36), (.86, .78, .62)) * (1 - sea) + toned(g, (.03, .06, .07), (.16, .27, .29), (.62, .68, .62)) * sea
save('painting', pic, 1.0, .3 * noise(60, 40, seed=99), .0012)
# Mean colour of each layer, so that the light baker bounces the right hue.
sys.path.insert(0, HERE)
from texlib import remember  # noqa: E402

remember(MEANS)
