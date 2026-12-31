"""Surfaces of the gymnasium, the Turkish baths and the swimming bath.

    python fresh/textures/baths.py

Patterns are drawn anew. Their layout follows The Shipbuilder 1911, Fig. 87
(cooling room), and st0278, st0217 and st0280. Hue comes from the text on
p. 86: blue and green tiles with a border "in a bolder and deeper hue".
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from texlib import *  # noqa: E402,F403
from PIL import ImageFont  # noqa: E402
import time  # noqa: E402

_save = save


def save(*a, **k):
    # The table of mean colours is shared. Another script may be writing it.
    for wait in (.2, .5, 1, 2, 4):
        try:
            return _save(*a, **k)
        except json.JSONDecodeError:
            time.sleep(wait)
    return _save(*a, **k)


O = 2
S = N * O
FONT = 'C:/Windows/Fonts/'


def font(name, size):
    return ImageFont.truetype(FONT + name, int(size))


def step(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def wrap(draw, bg, seed=None):
    """Colour picture whose shapes may run over the edges and come back in."""
    im = Image.new('RGB', (S, S), bg)
    d = ImageDraw.Draw(im)
    for ox in (-S, 0, S):
        for oy in (-S, 0, S):
            draw(d, ox, oy)
    return np.asarray(im.resize((N, N), Image.LANCZOS)).astype(float) / 255


def rgb(*c):
    return tuple(int(v * 255) for v in c)


def joints(nx, ny, w):
    """1 on the joints between square tiles."""
    a, b = (X * nx) % 1, (Y * ny) % 1
    return np.exp(-(np.minimum(np.minimum(a, 1 - a) / nx, np.minimum(b, 1 - b) / ny) / w) ** 2)


def uneven(nx, ny, seed):
    r = np.random.default_rng(seed).uniform(-1, 1, (ny, nx))
    return r[np.floor(Y * ny).astype(int), np.floor(X * nx).astype(int)]


# --- large panels: pairs of birds among leaves, in a trellis ------------------
# Wreck still of 2005: tiles of about six inches, pale blue and white, with leaves and birds
# in blue. A green among the blues from the text of p. 86.
GROUND, GREEN, BLUE, PALE, RUST = rgb(.66, .78, .82), rgb(.10, .36, .42), rgb(.06, .18, .46), rgb(.86, .91, .92), rgb(.16, .30, .52)


def leaf(d, x, y, a, l, w, fill, vein=None):
    c, s = math.cos(a), math.sin(a)
    p = []
    for t in np.linspace(0, 1, 13):
        k = w * math.sin(math.pi * t ** .8)
        p.append((x + c * l * t - s * k, y + s * l * t + c * k))
    for t in np.linspace(1, 0, 13):
        k = -w * math.sin(math.pi * t ** .8)
        p.append((x + c * l * t - s * k, y + s * l * t + c * k))
    d.polygon(p, fill=fill)
    if vein:
        d.line([(x, y), (x + c * l * .85, y + s * l * .85)], fill=vein, width=5)


def flower(d, x, y, r, petals, fill, eye, edge=None):
    for k in range(petals):
        a = k * 2 * math.pi / petals
        q = r * .44
        cx, cy = x + r * .62 * math.cos(a), y + r * .62 * math.sin(a)
        if edge:
            d.ellipse([cx - q * 1.18, cy - q * 1.18, cx + q * 1.18, cy + q * 1.18], fill=edge)
        d.ellipse([cx - q, cy - q, cx + q, cy + q], fill=fill)
    d.ellipse([x - r * .34, y - r * .34, x + r * .34, y + r * .34], fill=eye)


def bird(d, x, y, m, k):
    # Body, tail, head, wing. m = -1 faces the other way.
    P = lambda pts: [(x + m * px * k, y + py * k) for px, py in pts]
    d.polygon(P([(-10, 60), (-44, 128), (-28, 132), (6, 72)]), fill=BLUE)
    d.polygon(P([(-14, 66), (-24, 20), (-14, -22), (8, -48), (30, -40), (36, -14), (30, 24), (12, 60)]), fill=GREEN)
    d.ellipse([x + m * 16 * k - 22 * k, y - 74 * k, x + m * 16 * k + 22 * k, y - 30 * k], fill=GREEN)
    d.polygon(P([(34, -62), (52, -48), (33, -44)]), fill=RUST)
    d.polygon(P([(-20, 10), (-8, -24), (14, -16), (12, 20), (-14, 62)]), fill=BLUE)
    for j in range(3):
        d.line(P([(-12 + j * 7, -8), (-14 + j * 6, 40)]), fill=PALE, width=max(2, int(3 * k)))
    d.ellipse([x + m * 20 * k - 4 * k, y - 60 * k, x + m * 20 * k + 4 * k, y - 52 * k], fill=PALE)


def panel(d, ox, oy):
    w = S
    for cx, cy in ((.5, .25), (0, .75), (1, .75)):
        x, y = ox + cx * w, oy + cy * w
        # Stem from bloom to bloom.
        pts = [(x + .045 * w * math.sin(t * 2 * math.pi), y + (t - .5) * w * .5) for t in np.linspace(0, 1, 40)]
        d.line(pts, fill=GREEN, width=12)
        flower(d, x, y - .115 * w, .070 * w, 8, BLUE, RUST, PALE)
        for m in (-1, 1):
            for a, l, q in ((-.5, .13, .022), (.15, .16, .026), (.75, .13, .022), (1.2, .10, .018)):
                leaf(d, x, y - .03 * w + .03 * w * a, math.pi / 2 - m * (math.pi / 2 - a), l * w, q * w, GREEN if a != .15 else BLUE, PALE)
            bird(d, x + m * .155 * w, y + .085 * w, -m, .95 * w / 1000)
            flower(d, x + m * .10 * w, y + .19 * w, .028 * w, 5, PALE, RUST, BLUE)
            # Fill the ground with sprays, as close as in the photograph.
            for px, py, a in ((.03, -.215, -.5), (.13, -.13, -.9), (.20, -.02, -.4), (.21, .16, .5), (.09, .075, .9), (.045, .13, 1.0), (.155, .215, 1.2)):
                for e in (-.8, 0, .8):
                    leaf(d, x + m * px * w, y + py * w, math.pi / 2 - m * (math.pi / 2 - a - e), .042 * w, .008 * w, GREEN if e else BLUE)
                flower(d, x + m * px * w, y + py * w, .012 * w, 5, BLUE, PALE)
        # Trellis of thin lines that part round each group.
    for k in (-1, 1):
        for q in (0, 1):
            pts = [(ox + (.25 + q * .5 + k * .21 * math.cos(t * 2 * math.pi)) * w, oy + t * w) for t in np.linspace(0, 1, 90)]
            d.line(pts, fill=BLUE, width=9)
            for t in np.linspace(0, 1, 25)[:-1]:
                px, py = ox + (.25 + q * .5 + k * .21 * math.cos(t * 2 * math.pi)) * w, oy + t * w
                leaf(d, px, py, 1.1 * k + t * 6, .035 * w, .008 * w, GREEN)


col = wrap(panel, GROUND)
j = joints(4, 4, .0022)
cloud = noise(6, 6, seed=2)
col = col * grey(.96 + .035 * uneven(4, 4, 5) + .05 * cloud)
col = col * grey(1 - .30 * j)
save('bathsTile', col, 1 + 2.5 * j, 1 - j + .05 * uneven(4, 4, 6) + .05 * cloud, .0035)


# --- border: a rosette of eight dots and a lotus bloom by turns on deep blue ---
# Wreck still of 2005 for form and colour; st0278 for the size, .25 broad with .3125 from one
# figure to the next. The picture covers .25 by .625, so all is drawn in metres.
BW, BH = .25, .625


def border(d, ox, oy):
    at = lambda x, y: (ox + (.5 + x / BW) * S, oy + y / BH * S)

    def shape(pts, fill):
        d.polygon([at(*p) for p in pts], fill=fill)

    def dot(x, y, r, fill):
        shape([(x + r * math.cos(t), y + r * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 28)[:-1]], fill)

    def petal(x, y, a, l, w, fill):
        c, s = math.cos(a), math.sin(a)
        side = [(t, w * math.sin(math.pi * t ** .75)) for t in np.linspace(0, 1, 14)]
        shape([(x + c * l * t - s * k, y + s * l * t + c * k) for t, k in side + [(t, -k) for t, k in side[::-1]]], fill)

    white, gold, brown, light = rgb(.88, .90, .86), rgb(.66, .44, .14), rgb(.34, .17, .07), rgb(.30, .50, .74)
    y = BH * .25
    dot(0, y, .092, light)
    dot(0, y, .086, rgb(.035, .075, .30))
    for k in range(8):
        a = (k + .5) * math.pi / 4
        dot(.059 * math.cos(a), y + .059 * math.sin(a), .0195, white)  # ring .12 across in st0278
        dot(.059 * math.cos(a), y + .059 * math.sin(a), .0075, gold)
    dot(0, y, .023, gold)
    dot(0, y, .011, brown)
    # Lotus: nine petals over a cup, on a stalk that parts to both sides.
    y = BH * .75 + .045
    for a, l, q in ((-1.25, .080, .012), (1.25, .080, .012), (-.82, .094, .014), (.82, .094, .014), (-.40, .104, .015), (.40, .104, .015), (0, .110, .016)):
        petal(0, y, a - math.pi / 2, l, q + .004, gold)
        petal(0, y, a - math.pi / 2, l * .94, q, white)
    for a in (-1.02, -.60, -.2, .2, .60, 1.02):
        petal(0, y, a - math.pi / 2, .062, .006, brown)
    petal(0, y + .026, -math.pi / 2, .050, .020, gold)
    for m in (-1, 1):
        petal(0, y + .022, math.pi / 2 - m * 1.15, .088, .010, light)
        petal(m * .040, BH * .5 - .012, math.pi / 2 - m * .5, .040, .008, light)
        petal(m * .040, .012, -math.pi / 2 + m * .5, .040, .008, light)


col = wrap(border, rgb(.045, .095, .36))
edge = np.minimum(X, 1 - X)
col[edge < .085] = (.40, .56, .22)
col[(edge > .030) & (edge < .055)] = (.12, .42, .40)
col[(edge > .073) & (edge < .085)] = (.80, .84, .74)
j = joints(1, 4, .003)
save('bathsBorder', col * grey(.96 + .06 * cloud) * grey(1 - .3 * j), 1 + 2.5 * j, 1 - j + .05 * cloud, .004)

# --- floor: four-lobed tiles with a star, Fig. 87 --------------------------------
T = 2
a, b = (X * T) % 1 - .5, (Y * T) % 1 - .5
# The lobes point along the tile and run into one another.
lobes = np.minimum.reduce([np.hypot((a - s * .235) / 1.0, b / 1.08) for s in (-1, 1)] + [np.hypot(a / 1.08, b - t * .235) for t in (-1, 1)])
quad = lobes < .222
rim = (lobes > .198) & quad & (np.abs(np.abs(a) - np.abs(b)) > .02)
star = np.hypot(a, b) < .055 + .045 * np.cos(4 * np.arctan2(b, a)) ** 2
i = (np.floor(X * T) + np.floor(Y * T)) % 2
col = np.where(i[..., None] > 0, np.array([.56, .62, .62]), np.array([.62, .58, .50])) * 1.0
col[~quad] = (.10, .15, .19)
line = (np.abs(np.hypot(np.abs(a) - .5, np.abs(b) - .5) - .16) < .010) & ~quad
col[line] = (.55, .55, .46)
col[rim] = (.20, .33, .34)
col[star] = (.34, .12, .08)
j = np.exp(-(np.minimum(.5 - np.abs(a), .5 - np.abs(b)) / T / .0018) ** 2)
save('bathsFloor', blur3 := np.clip(col * grey(.95 + .06 * noise(5, 5, seed=8)) * grey(1 - .35 * j), 0, 1), 1 + 1.6 * j + .2 * noise(9, 9, seed=9), -j + .06 * noise(3, 3, seed=10), .0016)


# --- carving: two stems that cross, with a leaf in each eye ---------------------
def carve(d, s):
    for ox in (-s, 0, s):
        for oy in (-s, 0, s):
            for q in range(2):
                for m in (-1, 1):
                    f = lambda t: (ox + s * (.25 + q * .5 + m * .155 * math.cos(t * 4 * math.pi)), oy + s * t)
                    d.line([f(t) for t in np.linspace(0, 1, 120)], fill=235, width=int(s * .034))
                for k in range(4):
                    cx, cy = ox + s * (.25 + q * .5), oy + s * (k * .25)
                    for ang in (0, 1, 2, 3, 4, 5):
                        leaf(d, cx, cy, ang * math.pi / 3 + math.pi / 6, s * .070, s * .017, 200)
                    d.ellipse([cx - s * .017, cy - s * .017, cx + s * .017, cy + s * .017], fill=255)
            for k in range(4):
                for q in range(2):
                    cx, cy = ox + s * q * .5, oy + s * (k * .25 + .125)
                    d.polygon([(cx, cy - s * .055), (cx + s * .038, cy), (cx, cy + s * .055), (cx - s * .038, cy)], fill=190)


h = blur(drawn(carve), 2.2)
save('bathsCarve', grey(.42 + .58 * step(.12, .62, h)), 1.0, step(.05, .85, h) + .02 * noise(80, 80, seed=12), .026)

# --- bands of inlay. From the top of the file: scrolled band (half), small
#     triangles (quarter), chequer (eighth), plain dark wood and dots (eighth) ---
IVORY, EBONY = rgb(.80, .76, .64), rgb(.055, .030, .020)


def inlay(d, ox, oy):
    w = S
    if oy:
        return
    d.rectangle([ox, 0, ox + w, .5 * w], fill=IVORY)
    for y0 in (.0, .465):
        d.rectangle([ox, y0 * w, ox + w, (y0 + .035) * w], fill=EBONY)
    for k in range(4):
        x, y = ox + (k + .5) * .25 * w, .25 * w
        d.ellipse([x - .055 * w, y - .15 * w, x + .055 * w, y + .15 * w], outline=rgb(.25, .06, .04), width=26)
        flower(d, x, y, .042 * w, 6, rgb(.10, .22, .24), IVORY)
        for m in (-1, 1):
            for n in (-1, 1):
                leaf(d, x + m * .125 * w, y, math.pi / 2 - m * n * (math.pi / 2) + .9 * n, .12 * w, .024 * w, rgb(.25, .06, .04))
                leaf(d, x + m * .125 * w, y, math.pi / 2 - m * n * (math.pi / 2) - .9 * n, .12 * w, .024 * w, rgb(.10, .22, .24))
    d.rectangle([ox, .5 * w, ox + w, w], fill=EBONY)
    for k in range(16):
        x = ox + k / 16 * w
        for r in range(3):
            y = (.515 + r * .078) * w
            d.polygon([(x + .004 * w, y + .068 * w), (x + .0585 * w, y + .068 * w), (x + .031 * w, y + .008 * w)], fill=IVORY)
    for k in range(16):
        d.rectangle([ox + (k + .1) / 16 * w, (.775 + .045 * (k % 2)) * w, ox + (k + .9) / 16 * w, (.815 + .045 * (k % 2)) * w], fill=IVORY)
    for k in range(12):
        x = ox + (k + .5) / 12 * w
        d.polygon([(x, .895 * w), (x + .026 * w, .937 * w), (x, .98 * w), (x - .026 * w, .937 * w)], fill=IVORY)
        d.ellipse([x + .036 * w, .929 * w, x + .047 * w, .945 * w], fill=IVORY)


save('bathsInlay', wrap(inlay, EBONY), 1.0 + .1 * noise(30, 30, seed=14))

# --- gymnasium: plain linoleum with a small square each foot -------------------
T = 4
# Squares of .075 set cornerwise, soft at the edge and little darker than the ground;
# the ground dull, clouded and scuffed: H1730 and st0292.
a, b = np.abs((X * T) % 1 - .5), np.abs((Y * T) % 1 - .5)
sq = step(.186, .162, a + b)[..., None]
mottle = noise(90, 90, 1.0, seed=20)
cloud = noise(14, 14, seed=23)
scuff = np.clip(noise(9, 160, seed=24) - .55, 0, 1) + np.clip(noise(150, 11, seed=25) - .60, 0, 1)
col = np.array([.82, .77, .67]) * (1 - sq * .42) + np.array([.34, .25, .18]) * sq * .42
wear = noise(3, 3, seed=22)
save('bathsLino', col * grey(.94 + .045 * mottle + .05 * wear + .045 * cloud - .10 * scuff), 1.35 + .18 * wear + .12 * cloud, .2 * mottle, .0005)

# --- the illuminated pictures ------------------------------------------------------
def coast():
    with open(os.path.join(PLANS, 'data', 'evidence', 'chart-coast.json'), encoding='utf-8-sig') as f:
        return json.load(f)['rings']


W, H = 2 * N, 2 * N
im = Image.new('RGB', (W, H), rgb(.80, .84, .80))
d = ImageDraw.Draw(im)
west = -168.0


def spot(lon, lat):
    lon = (lon - west) % 360 + west
    m = lambda q: math.log(math.tan(math.pi / 4 + math.radians(max(-80, min(80, q))) / 2))
    return (.035 + .93 * (lon - west) / 360) * W, (.05 + .80 * (m(76) - m(lat)) / (m(76) - m(-57))) * H


reds = [(68, 90, 8, 33), (113, 154, -44, -10), (166, 179, -47, -34), (16, 33, -35, -22), (-9, 2, 50, 59), (22, 36, 4, 30)]
for ring in coast():
    lon = sum(p[0] for p in ring) / len(ring)
    lat = sum(p[1] for p in ring) / len(ring)
    if lat < -60:
        continue
    # Follow the shore without jumping from one edge of the map to the other.
    pts, last = [], None
    for p in ring:
        x, y = spot(*p)
        while last is not None and x - last > W * .46:
            x -= .93 * W
        while last is not None and last - x > W * .46:
            x += .93 * W
        pts.append((x, y))
        last = x
    mine = any(a < lon < b and c < lat < e for a, b, c, e in reds)
    for o in (-.93 * W, 0, .93 * W):
        q = [(x + o, y) for x, y in pts]
        if max(x for x, y in q) > .035 * W and min(x for x, y in q) < .965 * W:
            # H1730: British lands solid and dark, the rest hardly darker than the sea, all with a heavy black outline.
            d.polygon(q, fill=rgb(.52, .15, .11) if mine else rgb(.82, .79, .66))
            d.line(q + q[:1], fill=rgb(.06, .05, .05), width=9)
for x0, x1 in ((0, .035), (.965, 1)):
    d.rectangle([x0 * W, 0, x1 * W, H], fill=rgb(.80, .84, .80))
d.rectangle([0, 0, W, .05 * H], fill=rgb(.80, .84, .80))
for lon in range(-150, 191, 30):
    d.line([spot(lon + .01, 76), spot(lon + .01, -57)], fill=rgb(.55, .62, .60), width=2)
for lat in (-40, -20, 0, 20, 40, 60):
    d.line([(.035 * W, spot(0, lat)[1]), (.965 * W, spot(0, lat)[1])], fill=rgb(.55, .62, .60), width=2 if lat else 5)
# Tracks between ports the line served.
tracks = [[(-5, 50), (-20, 50), (-47, 42), (-70, 40.6), (-74, 40.5)], [(-5, 51.5), (-22, 52), (-50, 44.5), (-71, 42.3)], [(-6, 49), (-14, 28), (-16, 14), (-5, -10), (16, -34.5), (40, -40), (115, -36), (138, -38), (151, -34.5)],
          [(151, -34.5), (174, -41.3)], [(-9, 44), (-9, 37), (-5.6, 36), (5, 38), (14, 40.6)], [(-74, 40.5), (-40, 38), (-9, 37)], [(174.8, -41.3), (190, -52)], [(-68, -56), (-45, -32), (-28, -6), (-18, 25), (-8, 47)], [(-5, 55.5), (-28, 55), (-55, 48), (-70, 47.5)]]
for t in tracks:
    pts = [spot(*p) for p in t]
    for p, q in zip(pts, pts[1:]):
        if abs(p[0] - q[0]) < W / 2:
            d.line([p, q], fill=rgb(.62, .05, .06), width=4)
for text, y, s in (('TRACKS', .862, 78), ('OF', .905, 38), ('WHITE STAR LINE STEAMERS', .950, 82)):
    d.text((W * .5, H * y), text, fill=rgb(.04, .04, .04), font=font('timesbd.ttf', s), anchor='mm')
d.rectangle([14, 14, W - 14, H - 14], outline=rgb(.12, .10, .09), width=8)
art = np.asarray(im.resize((N, N), Image.LANCZOS)).astype(float) / 255
save('bathsMap', art, 1.0)

# Upper half: sections of the ship. Lower left: the racing dial. Lower right:
# the depth board of the swimming bath.
im = Image.new('RGB', (W, H), rgb(.60, .60, .55))
d = ImageDraw.Draw(im)
sx = lambda x: (.08 + .84 * x) * W          # along the ship, 0 stern to 1 bow
ink = rgb(.12, .10, .10)


def pale(at, text, size):
    """Pale letters with a shadow on one side, H1730."""
    d.text((at[0] + size * .05, at[1] + size * .04), text, fill=rgb(.30, .29, .27), font=font('timesbd.ttf', size), anchor='mm')
    d.text(at, text, fill=rgb(.86, .86, .82), font=font('timesbd.ttf', size), anchor='mm')


# The section is a genuine drawing: Titanic's profile with every room in it, copy of the US National Archives,
# NAID 5722336 (evidence/plans/profile.jpg; who drew it and when is not on our scan). Bow to the right as in H1730.
# That it is the very drawing that hung there is not claimed. In H1730 there it is one dark mass with fine lines in it on a ground of middle grey, the
# rooms tints of one dark tone. The tints are ours: each room that the lines of the drawing close gets one.
from scipy import ndimage  # noqa: E402
from PIL import ImageFilter  # noqa: E402

PROFILE = os.path.join(PLANS, 'evidence', 'plans', 'profile.jpg')
VIEW = 8280 / 1900                          # the outlines below were read on a copy 1,900 broad
wide, high = round(.84 * W), round(.84 * W * 500 / 1856)
whole = Image.open(PROFILE).convert('L').crop((round(16 * VIEW), 0, round(1872 * VIEW), round(500 * VIEW)))
fine = np.asarray(whole.filter(ImageFilter.MinFilter(5)).resize((wide, high), Image.LANCZOS)).astype(float)
lines = np.clip((165 - fine) / 80, 0, 1)    # 1 on a line, 0 on the paper and its creases
spots, n = ndimage.label(lines > .1, np.ones((3, 3)))
lines[np.bincount(spots.ravel())[spots] < 14] = 0      # specks of the paper
hull_ = [(18, 321), (133, 321), (133, 333), (245, 333), (262, 346), (327, 346), (327, 316), (430, 316), (435, 298), (470, 298), (470, 278), (1427, 278), (1475, 292), (1475, 330), (1500, 345), (1570, 345), (1685, 322), (1795, 318), (1868, 312), (1866, 340), (1843, 470), (1780, 492), (100, 492), (76, 478), (80, 400), (60, 375), (20, 350)]
stacks = [[(x, 136), (x + 49, 131), (x + 74, 278), (x + 15, 278)] for x in (563, 811, 1058, 1306)]
to = lambda q: [((x - 16) / 1856 * wide, y / 500 * high) for x, y in q]
mass, stack, black = (Image.new('L', (wide, high), 0) for _ in range(3))
ImageDraw.Draw(mass).polygon(to(hull_), fill=1)
for q in stacks:
    ImageDraw.Draw(stack).polygon(to(q), fill=1)
    ImageDraw.Draw(black).polygon(to([q[0], q[1], (q[1][0] + 7, 172), (q[0][0] + 4, 178)]), fill=1)
mass, stack, black = (np.asarray(m, bool) for m in (mass, stack, black))
shade = np.array([rgb(.34, .27, .20), rgb(.30, .22, .18), rgb(.28, .28, .24), rgb(.29, .30, .32), rgb(.36, .31, .24), rgb(.32, .25, .22)], float)
rooms, n = ndimage.label(mass & (lines < .35))
tint = shade[np.random.default_rng(12).integers(len(shade), size=n + 1)]
x0, y0 = round(.08 * W), 560 - round(high * 492 / 500)
part_ = np.asarray(im.crop((x0, y0, x0 + wide, y0 + high))).astype(float)
part_[stack] = rgb(.30, .22, .15)
part_[black] = ink
part_[mass] = np.where((rooms > 0)[..., None], tint[rooms], np.array(rgb(.31, .25, .20), float))[mass]
part_ = part_ * (1 - lines[..., None]) + np.array(rgb(.06, .05, .05), float) * lines[..., None]
im.paste(Image.fromarray(part_.astype(np.uint8)), (x0, y0))
pale((W * .5, 60), 'WHITE STAR LINE', 84)
for k in range(3):                          # sections across the ship: grey shapes with rounded bilges
    x, y = W * (.28 + k * .22), 725
    w_, h_ = 80, 108
    d.rounded_rectangle([x - w_, y - h_, x + w_, y + h_], radius=26, fill=rgb(.44, .42, .38), outline=rgb(.30, .28, .25), width=4)
    for q in range(1, 9):
        yy = y - h_ + q * h_ * .222
        d.line([(x - w_ + 6, yy), (x + w_ - 6, yy)], fill=rgb(.34, .32, .29), width=3)
        for c in range(-3, 4):
            if (c * 7 + q * 3 + k) % 3:
                d.line([(x + c * w_ / 4, yy), (x + c * w_ / 4, yy + h_ * .22)], fill=rgb(.34, .32, .29), width=2)
pale((W * .5, 890), 'OLYMPIC & TITANIC', 74)
pale((W * .5, 968), 'LARGEST STEAMERS IN THE WORLD', 48)
# Dial, st0292 and H1730: a dark varnished board of two planks with level grain, 1.44 m
# square; on it a white ring 1.41 m across and .13 wide. From the ring pale darts point
# in to the figures: 440 YDS at the top, 25, 50, 110, 220, 330. Figures between 50 and
# 330 that nobody can read are left out.
grain = np.random.default_rng(1730)
plank = Image.new('RGB', (N, N), rgb(.050, .027, .018))
pd = ImageDraw.Draw(plank)
for _ in range(900):
    y, x0, k = grain.random() * N, (grain.random() * 1.3 - .3) * N, .72 + .56 * grain.random()
    pd.line([(x0, y), (x0 + (.15 + .5 * grain.random()) * N, y + 5 * (grain.random() - .5))], fill=rgb(.050 * k, .027 * k, .018 * k), width=int(1 + 4 * grain.random()))
for z in (1.75, .95):                          # the joints, at 1.75 m over the floor and as far below the middle
    y = (1.556 + .72 - z) / 1.44 * N          # by the height of H1730: .194 over the middle
    pd.line([(0, y), (N, y)], fill=rgb(.018, .010, .007), width=4)
im.paste(plank, (0, N))
c, per = (N / 2, N * 1.5), N / 1.44
face = rgb(.86, .85, .80)
mask = Image.new('L', (N, N), 0)
md = ImageDraw.Draw(mask)
for r_, v in ((.705, 255), (.575, 0)):
    md.ellipse([N / 2 - r_ * per, N / 2 - r_ * per, N / 2 + r_ * per, N / 2 + r_ * per], fill=v)
im.paste(face, (0, N), mask)
for yards, text, long, wide in ((0, '440 YDS', .055, .011), (25, '25', .030, .006), (50, '50', .030, .006), (110, '110', .055, .011), (220, '220', .055, .011), (330, '330', .055, .011)):
    q = math.radians(yards / 440 * 360 - 90)
    u, v = math.cos(q), math.sin(q)
    a_, b_ = .578 * per, (.575 - long) * per
    d.polygon([(c[0] + u * a_ - v * wide * per, c[1] + v * a_ + u * wide * per), (c[0] + u * a_ + v * wide * per, c[1] + v * a_ - u * wide * per), (c[0] + u * b_, c[1] + v * b_)], fill=face)
    f_ = (.575 - long - (.045 if abs(v) > .5 else .060)) * per
    d.text((c[0] + u * f_, c[1] + v * f_), text, fill=face, font=font('timesbd.ttf', .046 * per), anchor='mm')
# Depth board: seven feet and a third, foot by foot.
d.rectangle([N, N, W, H], fill=rgb(.86, .87, .83))
for k in range(1, 8):
    y = H - k * N / 7.35
    d.rectangle([N, y - 3, W, y + 3], fill=ink)
    if k < 7:
        im2 = Image.new('L', (150, 170), 0)
        ImageDraw.Draw(im2).text((75, 85), str(k), fill=255, font=font('timesbd.ttf', 150), anchor='mm')
        im2 = im2.resize((660, 118))
        im.paste(ink, (N + 180, int(y - 62)), im2)
art = np.asarray(im.resize((N, N), Image.LANCZOS)).astype(float) / 255
save('bathsBoards', art, 1.0)
