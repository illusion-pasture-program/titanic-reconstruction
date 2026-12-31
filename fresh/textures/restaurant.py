"""Surfaces of the restaurant, its reception room, the café and the parlour
suites.

    python fresh/textures/restaurant.py

Colours are linear. Hue is from the text of The Shipbuilder 1911, p. 72, and
April 1912, pp. 223-4, where a comment says so. Patterns are redrawn from the
figures named.
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from texlib import *  # noqa: E402,F403

_save = save


def save(*a, **k):  # noqa: F811
    """Scripts for other rooms may be writing means.json at the same moment, so
    wait and try again when it is caught half written."""
    import time
    for n in range(12):
        try:
            return _save(*a, **k)
        except (ValueError, PermissionError):
            time.sleep(.3 + .1 * n)
    return _save(*a, **k)


def step(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def leaf(d, x, y, a, l, w, fill, wrap=None):
    """Pointed leaf from its foot (x, y) along the angle a."""
    c, s = math.cos(a), math.sin(a)
    pts = []
    for k in (1, -1):
        r = np.linspace(0, 1, 9) if k > 0 else np.linspace(1, 0, 9)
        pts += [(x + c * l * t - s * k * w * math.sin(math.pi * t ** .8), y + s * l * t + c * k * w * math.sin(math.pi * t ** .8)) for t in r]
    for ox in ((0,) if wrap is None else (-wrap, 0, wrap)):
        for oy in ((0,) if wrap is None else (-wrap, 0, wrap)):
            d.polygon([(p + ox, q + oy) for p, q in pts], fill=fill)


# --- French walnut: figured, light fawn brown, no stripes --------------------
flow = .10 * noise(2.2, 1.4, 1.4, seed=1) + .02 * noise(9, 5, 1.2, seed=2)
rings = np.sin((X * 9 + 11 * flow + 1.2 * noise(1.6, 1.1, 1.6, seed=3)) * 2 * math.pi)
grain = noise(150, 5, 1.0, seed=4)
pores = np.clip(noise(420, 14, 1.0, seed=5) - .35, 0, 1)
curl = noise(5, 24, 1.3, seed=6)
w = .80 + .075 * rings + .06 * grain + .045 * curl
save('restaurantWalnut', np.dstack([w + .03, w * .98 - .01, w * .93 - .02]) * grey(1 - .35 * pores), 1 + .2 * pores, 1 - pores, .0006)

# --- Aubusson: a treillage of roses in quiet tones over a fine stripe ---------
# Fig. 78. One repeat is .5 m.
stripe = .5 + .5 * np.sin(X * 48 * 2 * math.pi)
col = np.broadcast_to(np.array([.66, .60, .47]), (N, N, 3)) * grey(.86 + .16 * stripe)


def treille(kind):
    def go(d, s):
        r = np.random.default_rng(5)
        for k in (-1, 1):
            for off in (0, .5):
                for i in range(64):
                    t = i / 64
                    x = (off + k * (t - .5) * .5 + .5 + .035 * math.sin(t * 4 * math.pi)) % 1
                    for sx in (-1, 1):
                        leaf(d, x * s, t * s, r.uniform(0, 6.28), s * .034, s * .010, 255 if kind == 'leaf' else 0, s)
        for cx, cy in ((0, .0), (.5, 0), (0, .5), (.5, .5), (.25, .25), (.75, .25), (.25, .75), (.75, .75)):
            for ox in (0, 1):
                for oy in (0, 1):
                    x, y = (cx + ox) * s, (cy + oy) * s
                    if kind == 'rose':
                        for q in range(6):
                            a = q * 1.047
                            d.ellipse([x + s * .024 * math.cos(a) - s * .024, y + s * .024 * math.sin(a) - s * .024, x + s * .024 * math.cos(a) + s * .024, y + s * .024 * math.sin(a) + s * .024], fill=170 if q % 2 else 255)
                        d.ellipse([x - s * .014, y - s * .014, x + s * .014, y + s * .014], fill=90)
    return go


lv, rs = drawn(treille('leaf')), drawn(treille('rose'))
tone = grey(.85 + .3 * noise(40, 40, seed=7))
col = col * grey(1 - lv) + np.array([.20, .22, .12]) * tone * grey(lv)
m = np.clip(rs * 4, 0, 1)
col = col * grey(1 - m) + np.array([.55, .20, .17]) * grey(.45 + .75 * rs) * grey(m)
weave = .5 + .5 * np.sin(X * N / 4 * math.pi) * np.sin(Y * N / 4 * math.pi)
save('restaurantRoses', col, 1.0, .5 * weave + .3 * m, .0009)

# --- Carpet: Rose du Barri with a trellis of laurel -------------------------
# Fig. 78 shows crossed lines of leaves on a plain ground. One repeat .75 m.


def laurel(d, s):
    r = np.random.default_rng(3)
    n = 17
    for i in range(n):
        t = i / n
        for k in (-1, 1):
            leaf(d, .5 * s, t * s, math.pi / 2 + k * (.72 + r.uniform(-.12, .12)), s * r.uniform(.09, .12), s * .0125, int(r.uniform(130, 255)), s)
    for i in range(n + 6):
        t = i / (n + 6)
        for k in (-1, 1):
            leaf(d, t * s, .5 * s, k * (.60 + r.uniform(-.12, .12)), s * r.uniform(.055, .075), s * .0085, int(r.uniform(110, 220)), s)


lv = drawn(laurel)
pile = noise(300, 300, .8, seed=8)
ground = np.array([.40, .155, .150]) * grey(.96 + .05 * noise(6, 6, seed=9))
col = ground * grey(1 - np.clip(lv * 3, 0, 1)) + np.array([.155, .045, .048]) * grey(.65 + .7 * lv) * grey(np.clip(lv * 3, 0, 1))
save('restaurantCarpet', col * grey(.93 + .10 * pile), 1.0, pile, .0010)

# --- Rug of the reception room: one picture, border and all (0 to 1) ----------
# Fig. 4: dark ground with large flowers, a paler figured border, a dark edge.
edge = np.minimum(np.minimum(X, 1 - X), np.minimum(Y, 1 - Y) * 1.45)
col = np.broadcast_to(np.array([.055, .028, .030]), (N, N, 3)).copy()


def blooms(level):
    def go(d, s):
        r = np.random.default_rng(12)
        for i in range(330):
            x, y, q = r.uniform(.04, .96) * s, r.uniform(.04, .96) * s, r.uniform(.010, .024) * s
            if level == 0:
                for k in range(7):
                    leaf(d, x, y, r.uniform(0, 6.28), q * 2.3, q * .30, int(r.uniform(110, 255)))
            elif i % 2 == 0:
                turn = r.uniform(0, 6.28)
                for ring, n, z in ((.62, 7, .36), (.32, 5, .28)):
                    for k in range(n):
                        a = turn + ring * 3 + k * 2 * math.pi / n
                        px, py = x + q * ring * math.cos(a), y + q * ring * math.sin(a)
                        d.ellipse([px - q * z, py - q * z, px + q * z, py + q * z], fill=int(r.uniform(110, 255)))
                d.ellipse([x - q * .16, y - q * .16, x + q * .16, y + q * .16], fill=60)
    return go


lv, bl = drawn(blooms(0)), drawn(blooms(1))
col = col * grey(1 - .85 * lv) + np.array([.075, .080, .045]) * grey(.85 * lv)
m = np.clip(bl * 3, 0, 1)
col = col * grey(1 - m) + np.array([.26, .105, .085]) * grey(.25 + .85 * bl) * grey(m)
# Border: small flowers between leaves on a paler ground.
band = (edge > .025) & (edge < .115)
side = np.minimum(X, 1 - X) < np.minimum(Y, 1 - Y) * 1.45
c = (np.where(side, Y / 1.45, X) * 26) % 1 - .5
v = (edge - .07) / .045
q = np.hypot(c * 1.5, v)
b = np.broadcast_to(np.array([.27, .215, .135]), (N, N, 3)).copy()
b[(np.abs(v - .55 * np.sin(c * 2 * math.pi)) < .13)] = (.10, .105, .065)
b[(q < .42) & (np.cos(5 * np.arctan2(v, c * 1.5)) > -.35)] = (.22, .075, .060)
b[q < .13] = (.30, .22, .12)
col[band] = b[band]
line = ((edge > .018) & (edge < .025)) | ((edge > .115) & (edge < .123))
col[line] = (.30, .235, .135)
col[edge < .018] = (.040, .020, .022)
save('restaurantRug', col * grey(.90 + .16 * pile), 1.0, pile, .0009)


# --- Four carved strips, one above the other; a strip is four times as long
#     as it is wide. From the floor of the tile: garland, leaf-and-dart,
#     running scroll, bead-and-ribbon ----------------------------------------


def strips(d, s):
    q = s / 4
    # Garland of low flowers and leaves (the ceiling of Fig. 78).
    y0 = s - q / 2
    for i in range(20):
        t = i / 20
        y = y0 + .05 * q * math.sin(t * 2 * math.pi * 2)
        for k in (-1, 1):
            for w_ in (0, 1, -1):
                leaf(d, (t + w_) * s, y, k * .75, q * .34, q * .062, 235 if k > 0 else 190)
    for i in range(5):
        x = (i + .5) / 5 * s
        for k in range(5):
            a = k * 1.2566
            d.ellipse([x + q * .065 * math.cos(a) - q * .06, y0 + q * .065 * math.sin(a) - q * .06, x + q * .065 * math.cos(a) + q * .06, y0 + q * .065 * math.sin(a) + q * .06], fill=255)
        d.ellipse([x - q * .035, y0 - q * .035, x + q * .035, y0 + q * .035], fill=120)
    # Leaf and dart.
    a, b = s - 2 * q, s - q
    d.rectangle([0, a, s, b], fill=60)
    d.rectangle([0, a, s, a + q * .10], fill=230)
    d.rectangle([0, b - q * .10, s, b], fill=230)
    n = 8
    for i in range(n + 1):
        x = i / n * s
        w_ = s / n * .40
        d.ellipse([x - w_, a - q * .5, x + w_, b - q * .16], fill=170)
        d.ellipse([x - w_ * .72, a - q * .5, x + w_ * .72, b - q * .26], fill=250)
        X0 = x + s / n / 2
        d.polygon([(X0 - w_ * .16, a + q * .1), (X0 + w_ * .16, a + q * .1), (X0, b - q * .16)], fill=220)
    # Running scroll.
    a, b, y0 = s - 3 * q, s - 2 * q, s - 2.5 * q
    d.rectangle([0, a, s, b], fill=0)
    for i in range(4):
        x, k = (i + .5) / 4 * s, 1 if i % 2 else -1
        pts = [(x + k * 0 + (.40 * q * (1 - t * .86)) * math.cos(k * (t * 9.4) + math.pi), y0 + (.40 * q * (1 - t * .86)) * math.sin(k * (t * 9.4) + math.pi)) for t in np.linspace(0, 1, 60)]
        d.line(pts, fill=225, width=int(q * .075), joint='curve')
        for j in range(3, 44, 6):
            px, py = pts[j]
            leaf(d, px, py, math.atan2(py - y0, px - x) + k * .9, q * .17, q * .045, 180)
        for j in range(6):
            t = j * 1.047
            d.ellipse([x + q * .07 * math.cos(t) - q * .05, y0 + q * .07 * math.sin(t) - q * .05, x + q * .07 * math.cos(t) + q * .05, y0 + q * .07 * math.sin(t) + q * .05], fill=255)
    # Bead and ribbon.
    a, b, y0 = 0, q, q / 2
    d.rectangle([0, a, s, b], fill=70)
    d.rectangle([0, a, s, a + q * .16], fill=200)
    d.rectangle([0, b - q * .16, s, b], fill=200)
    for i in range(6):
        x = (i + .5) / 6 * s
        d.ellipse([x - q * .26, y0 - q * .24, x + q * .26, y0 + q * .24], fill=255)
        for o in (.36, .30):
            d.ellipse([x + s / 12 - q * .06, y0 - q * o * .7, x + s / 12 + q * .06, y0 + q * o * .7], fill=190)


h = drawn(strips)
soft = blur(h, 5)
hollow = np.clip((blur(h, 9) - h) * 1.7, 0, .7)
save('restaurantStrips', grey(np.clip(1.0 - hollow, 0, 1)), 1.0, .4 * h + .6 * soft, .020)

# --- Rough plaster of the half-timbering: small sharp stones ------------------
# H1731: the lower panels are dark and pebbled.
cell = noise(70, 70, 2.2, seed=21)
crumb = step(-.35, .45, cell)
save('restaurantRough', np.dstack([.34 + .66 * crumb, .31 + .66 * crumb, .26 + .66 * crumb]), 1.0, crumb, .009)

# --- Carpet of the suites: a small lozenge trellis (Figs. 95 and 96) ----------
P = 6
a, b = (X * P) % 1 - .5, (Y * P * .75) % 1 - .5
P2 = 4
a, b = (X * P2) % 1 - .5, (Y * P2 * 1.0) % 1 - .5
d1 = np.abs(np.abs(a) + np.abs(b) - .5)
spot = (np.abs(a) + np.abs(b)) < .10
knot = (np.abs(np.abs(a) - .5) + np.abs(b)) < .07
g = 1 - step(.030, .050, d1)
col = np.broadcast_to(np.array([.62, .62, .62]), (N, N, 3)) * grey(1 - g) + np.array([1.0, .93, .74]) * grey(g)
col[spot | knot] = (.95, .80, .55)
save('restaurantLozenge', col * grey(.92 + .10 * pile), 1.0, pile, .0010)

# --- Pale tiles of the reception room, .46 m square (Fig. 4) ------------------
T = 3
a, b = (X * T) % 1, (Y * T) % 1
j = np.minimum(np.minimum(a, 1 - a), np.minimum(b, 1 - b))
g = 1 - step(.004, .010, j)
tone = np.random.default_rng(4).uniform(-1, 1, (T, T))[np.floor(Y * T).astype(int), np.floor(X * T).astype(int)]
v = .94 + .015 * tone + .04 * noise(5, 5, 1.2, seed=31) - .025 * np.clip(noise(12, 3, 1.4, seed=32), 0, 1)
save('restaurantTile', np.dstack([v, v * .985, v * .945]) * grey(1 - .42 * g), 1 + .8 * g + .1 * noise(9, 9, seed=33), -g, .0006)
