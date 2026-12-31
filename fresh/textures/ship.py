"""Surfaces of the hull, corridors, cabins and working spaces.

    python fresh/textures/ship.py

Wall linings are drawn for one bay the full height of the wall: V = 0 at the
floor, 1 at the ceiling. The material maps them by share of the height, so a
low ceiling squeezes a panel rather than cutting it.
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from texlib import *  # noqa: E402,F403

fine = noise(160, 160, seed=3)
slow = noise(4, 4, seed=4)


def step(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def frame(x0, x1, v0, v1, w, wv):
    """Height of a raised panel with a moulding round it. Edges in share of
    the tile, w and wv the moulding's width across and up."""
    dx = np.minimum(X - x0, x1 - X) / w
    dv = np.minimum(V - v0, v1 - V) / wv
    d = np.minimum(dx, dv)
    mould = np.where((d > 0) & (d < 1), np.sin(np.clip(d, 0, 1) * math.pi), 0)
    field = step(1.0, 2.6, d) * .55
    dip = np.where(d > 0, -.25 * step(0, .3, d), 0)
    return np.where(d > 0, dip + mould * .7 + field, 0)


# --- first class: dado, tall panel, frieze and cornice; one bay is .86 m ---
H = frame(.07, .93, .075, .30, .030, .012) + frame(.07, .93, .345, .845, .030, .012) + frame(.07, .93, .865, .945, .024, .009)
H += .9 * np.exp(-((V - .322) / .006) ** 2) + .8 * step(.952, .985, V) + .5 * step(.05, .04, V) + .35 * np.exp(-((V - .055) / .004) ** 2)
stile = .985 + .012 * noise(3, 40, seed=6)
line = np.clip(np.abs(H - blur(np.clip(H * .3 + .3, 0, 1), 3) / .3 + 1), 0, .5)
save('panelFirst', grey(stile - .10 * line - .05 * step(.03, 0, V)), 1 + .10 * noise(20, 20, seed=7), H, .016, 2.9)

# --- second class: flush sheets .75 m wide with cover strips and a dado rail
strip = np.exp(-(np.minimum(X, 1 - X) / .022) ** 6)
H = .5 * strip + .8 * np.exp(-((V - .36) / .008) ** 4) + .6 * step(.955, .97, V) + .5 * step(.052, .044, V)
save('panelSecond', grey(.985 + .012 * noise(3, 30, seed=8) - .05 * step(.03, 0, V)), 1 + .10 * noise(20, 20, seed=9), H, .012, 3.2)

# --- tongued and beaded boards, eight to a tile .8 m wide ------------------
P = 8
across = (X * P) % 1
bead = np.exp(-((across - .10) / .045) ** 2)
groove = np.exp(-(np.minimum(across, 1 - across) / .030) ** 2)
tone = np.random.default_rng(3).uniform(-1, 1, P)[np.floor(X * P).astype(int)]
H = .5 * bead - 1.0 * groove + .8 * step(.95, .965, V) + .8 * step(.06, .05, V)
save('boards', grey(np.clip(.95 + .035 * tone + .03 * noise(60, 3, seed=11), 0, 1)) * grey(1 - .30 * groove * (V < .95) * (V > .06)), 1 + .1 * noise(20, 20, seed=12), H, .006, 3)

# --- floors -----------------------------------------------------------------
save('lino', grey(.93 + .05 * noise(120, 120, 1.0, seed=20) + .04 * slow), 1 + .15 * noise(8, 8, seed=21), .3 * fine, .0006)

# Pale squares set with a dark star at each corner and a tinted cross.
T = 2
a, b = (X * T) % 1, (Y * T) % 1
u, v = np.abs(a - .5), np.abs(b - .5)
c = np.maximum(.5 - u, .5 - v)
corner = (np.abs(.5 - u) + np.abs(.5 - v)) < .17
ring = (np.maximum(u, v) > .40) & (np.maximum(u, v) < .43)
cross = (np.minimum(u, v) < .05) & (np.maximum(u, v) < .27) | ((u + v) < .16)
joint = np.exp(-(np.minimum(.5 - u, .5 - v) / .004) ** 2)
col = np.broadcast_to(np.array([.94, .92, .86]), (N, N, 3)).copy()
col[ring] = (.36, .17, .11)
col[cross] = (.62, .47, .30)
col[corner] = (.10, .11, .12)
save('linoCheck', col * grey(.97 + .03 * noise(10, 10, seed=23)) * grey(1 - .4 * joint), 1 + .2 * noise(12, 12, seed=24), -joint, .0007)

# A figured pile carpet: medallions on a half drop, leaves between.
def rug(ground, leaf, bloom, trim, seed, repeat=2):
    col = np.broadcast_to(np.array(ground), (N, N, 3)).copy()
    a = (X * repeat) % 1
    b = (Y * repeat + .5 * (np.floor(X * repeat) % 2)) % 1
    p, q = a - .5, b - .5
    r, t = np.hypot(p, q), np.arctan2(q, p)
    petals = r < .19 + .055 * np.cos(8 * t)
    core = r < .10 + .025 * np.cos(4 * t)
    vine = np.abs(np.abs(p) - (.36 + .06 * np.sin(q * 2 * math.pi * 2))) < .013
    leaves = ((np.abs(p) - .36 - .06 * np.sin(q * 4 * math.pi)) ** 2 / .0032 + (((q * 4) % 1 - .5) / .30) ** 2) < 1
    lattice = np.abs((np.abs(p) + np.abs(q)) - .47) < .008
    col[leaves] = leaf
    col[vine] = trim
    col[lattice] = trim
    col[petals] = bloom
    col[(r < .205 + .055 * np.cos(8 * t)) & ~petals] = trim
    col[core] = leaf
    col[r < .035] = trim
    pile = noise(300, 300, .8, seed=seed)
    return col * grey(.93 + .10 * pile), pile


col, pile = rug((.155, .035, .030), (.10, .115, .050), (.36, .135, .075), (.42, .29, .14), 31)
save('carpet', col, 1.0, pile, .0012)
# Corridor runner: plain ground, small sprigs, a border down each side of the
# 1.2 m width.
sprig = ((((X * 8) % 1 - .5) ** 2 + ((Y * 8 + .5 * (np.floor(X * 8) % 2)) % 1 - .5) ** 2) < .02)
col = np.broadcast_to(np.array([.045, .085, .055]), (N, N, 3)).copy()
col[sprig] = (.36, .27, .14)
edge = np.minimum(X, 1 - X)
col[(edge > .06) & (edge < .075)] = (.40, .29, .15)
col[(edge > .09) & (edge < .15)] = (.19, .045, .035)
col[(edge > .165) & (edge < .18)] = (.40, .29, .15)
save('carpetRunner', col * grey(.93 + .10 * pile), 1.0, pile, .0012)

# --- tiles --------------------------------------------------------------------
# Glazed wall tiles .15 by .075 m laid in bond, six by twelve to the tile.
row = np.floor(Y * 12)
a, b = (X * 6 + .5 * (row % 2)) % 1, (Y * 12) % 1
d = np.minimum(np.minimum(a, 1 - a) * 2, np.minimum(b, 1 - b))
g = 1 - step(.015, .05, d)
tone = np.random.default_rng(8).uniform(-1, 1, (12, 7))[row.astype(int), np.floor(X * 6 + .5 * (row % 2)).astype(int)]
save('wallTile', grey(np.clip(.96 + .02 * tone, 0, 1) - .30 * g), 1 + 3 * g, step(.0, .10, d) + .03 * tone, .004)
# Small octagons with dark dots.
a, b = (X * 8) % 1 - .5, (Y * 8) % 1 - .5
o = np.abs(np.abs(a) - .5) + np.abs(np.abs(b) - .5)
dot = o < .26
g = np.exp(-(np.minimum(np.abs(o - .28), np.minimum(.5 - np.abs(a), .5 - np.abs(b))) / .012) ** 2)
save('floorTile', grey(np.where(dot, .10, .95)) * grey(1 - .4 * g * ~dot), 1 + 1.2 * g, -g, .0012)

# --- cloths -------------------------------------------------------------------
def damask_shape(d, s):
    for ox, oy in ((.5, .5), (0, 0), (1, 0), (0, 1), (1, 1)):
        x, y = ox * s, oy * s
        for k in (-1, 1):
            d.polygon([(x, y - .34 * s)] + [(x + k * s * .17 * math.sin(t) ** .8, y - .34 * s * math.cos(t)) for t in np.linspace(.01, math.pi - .01, 30)], fill=150)
            d.arc([x + k * .11 * s - .09 * s, y + .05 * s, x + k * .11 * s + .09 * s, y + .30 * s], 0, 360, fill=255, width=int(s * .014))
        d.ellipse([x - .05 * s, y - .16 * s, x + .05 * s, y + .10 * s], fill=0)
        for k in range(5):
            t = -math.pi / 2 + (k - 2) * .45
            d.line([(x, y + .05 * s), (x + .13 * s * math.cos(t), y + .05 * s + .17 * s * math.sin(t))], fill=255, width=int(s * .012))


weave = .5 + .5 * np.sin(X * N / 3 * math.pi) * np.sin(Y * N / 3 * math.pi)
shape = drawn(damask_shape)
save('damask', grey(.72 + .26 * shape + .03 * weave), 1.15 - .4 * shape, .4 * weave + shape, .0007)
# Honeycomb counterpane.
a, b = (X * 12) % 1 - .5, (Y * 12) % 1 - .5
well = np.abs(a) + np.abs(b)
save('quilt', grey(.90 + .10 * np.abs(2 * well - 1)), 1.0, np.abs(2 * well - 1), .006)
# Close basket weave.
a, b = (X * 10) % 1, (Y * 10) % 1
over = (np.floor(X * 10) + np.floor(Y * 10)) % 2
h = np.where(over > 0, np.sin(a * math.pi) * (.6 + .4 * np.sin(b * math.pi)), np.sin(b * math.pi) * (.6 + .4 * np.sin(a * math.pi)))
save('wicker', grey(.45 + .55 * np.clip(h, 0, 1)) * grey(.94 + .08 * noise(20, 20, seed=41)), 1.0, h, .016)

# --- woods --------------------------------------------------------------------
P = 6
i = np.floor(X * P).astype(int)
r = np.random.default_rng(17).uniform(-1, 1, (P, 3))
grain = noise(90, 2.2, 1.2, seed=51)
wave = np.sin((X * 14 + .8 * noise(3, 1.2, seed=52)) * 2 * math.pi)
seam = np.exp(-(np.minimum((X * P) % 1, 1 - (X * P) % 1) / .02) ** 2)
w = .82 + .07 * r[i, 0] + .08 * grain + .05 * wave
save('pine', np.dstack([w + .02, w * .98, w * .94]) * grey(1 - .5 * seam), 1 + .15 * grain, .3 * grain - seam, .0014)
fleck = np.clip(noise(24, 90, 1.0, seed=53) - .35, 0, 1) * np.clip(noise(4, 4, seed=54) + .2, 0, 1)
pores = np.clip(noise(420, 16, 1.0, seed=55) - .25, 0, 1)
w = .78 + .11 * noise(60, 2, 1.2, seed=56) + .05 * wave + .30 * fleck
save('oakGrain', np.dstack([w + .02, w * .97, w * .90]) * grey(1 - .5 * pores), 1 + .3 * pores, 1 - pores, .0010)

# --- the ship's bottom ---------------------------------------------------------
seams = np.exp(-(np.minimum((Y * 4) % 1, 1 - (Y * 4) % 1) / .010) ** 2)
butts = np.exp(-(np.minimum((X * 1 + .5 * (np.floor(Y * 4) % 2)) % 1, 1 - (X * 1 + .5 * (np.floor(Y * 4) % 2)) % 1) / .003) ** 2)
stain = noise(3, 9, seed=61)
save('weed', grey(.86 + .10 * stain + .05 * noise(40, 40, seed=62)) * np.array([1, .98, .95]), 1 + .1 * stain, .6 * seams + .4 * butts + .15 * noise(60, 60, seed=63), .0022)
