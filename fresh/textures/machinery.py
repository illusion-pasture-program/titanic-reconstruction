"""Surfaces of the machinery spaces.

    python fresh/textures/machinery.py

Every one is inferred: the yard photographs show new plates and castings
before painting, and no picture is known of the working spaces at sea.
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from texlib import *  # noqa: E402,F403
import texlib  # noqa: E402
import time  # noqa: E402


def save(name, *a, **k):
    """Other texture makers write means.json too: wait while it is half written,
    and look again afterwards in case one of them wrote over this entry."""
    for _ in range(20):
        try:
            texlib.save(name, *a, **k)
            time.sleep(.2)
            with open(os.path.join(texlib.OUT, 'means.json')) as f:
                if name in json.load(f):
                    return
        except json.JSONDecodeError:
            time.sleep(.3)
    raise SystemExit(f'means.json would not take {name}')


def step(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


fine = noise(200, 200, seed=901)
slow = noise(4, 4, seed=902)
mid = noise(16, 16, seed=903)

# --- coal: broken lumps from the nearest of many scattered points -----------
def lumps(P, seed, share=1.):
    """Broken lumps, P across: height with a tilted face to each, how bright the
    face is, and where a lump lies at all when only a `share` of them does."""
    r = np.random.default_rng(seed)
    gx, gy = np.meshgrid(np.arange(P), np.arange(P))
    px, py = (gx + r.uniform(.05, .95, (P, P))) / P, (gy + r.uniform(.05, .95, (P, P))) / P
    tilt, size, tone, there = r.uniform(-1, 1, (P, P, 2)), r.uniform(.7, 1.3, (P, P)), r.uniform(0, 1, (P, P)), r.uniform(0, 1, (P, P)) < share
    best, second = np.full((N, N), 9.), np.full((N, N), 9.)
    face, hue, on = np.zeros((N, N)), np.zeros((N, N)), np.zeros((N, N))
    ci, cj = np.floor(Y * P).astype(int), np.floor(X * P).astype(int)
    for di in range(-2, 3):
        for dj in range(-2, 3):
            i, j = (ci + di) % P, (cj + dj) % P
            dx = X - px[i, j] - np.floor((cj + dj) / P)
            dy = Y - py[i, j] - np.floor((ci + di) / P)
            # Not round: each is cut by two planes of its own.
            d = np.maximum(np.hypot(dx, dy), .92 * np.abs(dx * tilt[i, j, 1] - dy * tilt[i, j, 0]) + .55 * np.hypot(dx, dy)) * P / size[i, j]
            f = (dx * tilt[i, j, 0] + dy * tilt[i, j, 1]) * P
            near = d < best
            second = np.where(near, best, np.minimum(second, d))
            face, hue, on = np.where(near, f, face), np.where(near, tone[i, j], hue), np.where(near, there[i, j], on)
            best = np.where(near, d, best)
    gap = step(0, .30, second - best)
    return gap * (.7 + .5 * face), hue, on * gap


# Large lumps lie here and there on middling ones, and those on slack.
h1, t1, on1 = lumps(22, 77, .38)
h2, t2, on2 = lumps(58, 78, .62)
h3, t3, on3 = lumps(150, 79)
top1, top2 = step(.05, .30, on1), step(.05, .30, on2)
H = top1 * (.45 + .75 * h1) + (1 - top1) * (top2 * (.18 + .32 * h2) + (1 - top2) * .13 * h3)
shine = top1 * t1 + (1 - top1) * (top2 * t2 + (1 - top2) * .12 * t3)
dust = step(-.2, .6, noise(9, 9, seed=930))
save('machineryCoal', grey(np.clip(.34 + .30 * shine + .16 * top1 + .10 * dust + .08 * fine, 0, 1)), 1.45 - .75 * shine * (1 - .6 * dust), H, .020)

# --- ash: powder and grit with clinker in it ----------------------------------
grit = noise(120, 120, 1.1, seed=931)
c1, k1, o1 = lumps(34, 80, .10)
c1o = step(.05, .35, o1)
soft = noise(10, 10, 1.4, seed=932)
save('machineryAsh', np.dstack([np.clip(.70 + .10 * soft + .14 * grit + .06 * fine - c1o * (.22 + .25 * k1), 0, 1) * v for v in (1, .965, .92)]), 1.1 - .2 * c1o, .30 * soft + .16 * grit + c1o * (.3 + .5 * c1), .012)

# --- chequered floor plate, .6 m, with worn bright raised bars --------------
T = 12
a, b = X * T, Y * T
odd = (np.floor(a) + np.floor(b)) % 2
u, v = a % 1 - .5, b % 1 - .5
p, q = np.where(odd > 0, u + v, u - v) / math.sqrt(2), np.where(odd > 0, u - v, u + v) / math.sqrt(2)
bar = 1 - step(.85, 1.05, (p / .46) ** 2 + (q / .13) ** 2)
wear = np.clip(.5 + .5 * noise(5, 5, seed=905), 0, 1)
# No joint is drawn on it: a joint lies where a plate ends, and the makers of the floors cut
# them there. One round every tile showed as black gaps across whole plates (owner's note 125).
save('machineryCheck', grey(np.clip(.50 + .10 * mid + .06 * fine + bar * (.10 + .34 * wear), 0, 1)) * np.array([1, .97, .93]),
     1.2 - bar * wear * .5, bar, .0035)

# --- riveted plating: laps, rivets, grime that has run down ------------------
rows = 3
lap = (V * rows) % 1
shift = .5 * (np.floor(V * rows) % 2)
butt = (X * 1 + shift) % 1
H = .8 * step(.0, .012, lap) * (1 - step(.988, 1, lap))
seam = np.minimum(lap, 1 - lap) / rows
bseam = np.minimum(butt, 1 - butt)


def rivets(s, d, pitch, rad):
    """Domes in a line: s runs along it, d is the distance from it."""
    m = (s / pitch) % 1 - .5
    return np.clip(1 - ((m * pitch) ** 2 + d ** 2) / rad ** 2, 0, 1) ** .5


dome = np.maximum(rivets(X, seam - .014, 1 / 56, .0036), rivets(V, bseam - .014, 1 / 56, .0036))
dome = np.maximum(dome, rivets(X + 1 / 112, seam - .028, 1 / 56, .0036))
run = np.clip(noise(26, 4, 1.3, seed=907), -.2, 1) * step(-.1, .7, noise(5, 5, seed=909))
grime = np.clip(.5 * slow + .4 * run + .35 * mid + .1 * noise(60, 60, seed=910), -.5, 1)
streak = np.clip(noise(70, 2, 1.2, seed=933) - .15, 0, 1) * step(-.3, .6, noise(6, 3, seed=934))
col = grey(np.clip(.80 - .30 * grime - .28 * streak - .10 * np.exp(-(seam / .012) ** 2) + .03 * fine, .12, 1))
rust = np.clip(noise(40, 3, 1.1, seed=908) * .9 - .42, 0, 1) * step(.0, .5, mid + .5)
col = col * (1 - rust[..., None] * np.array([.25, .50, .62]))
save('machineryGrime', col * grey(1 - .35 * np.exp(-(seam / .004) ** 2)), 1 + .3 * grime, .5 * dome + .30 * (seam < .034) + .30 * (bseam < .022), .010)

# --- end plate of a boiler in use: burnt paint, scale coming off in flakes ----
# Matt all over, with no lay to it: The Romance of a Modern Liner, plate 58,
# shows the fronts of Aquitania dull and blotched, with nothing bright.
flake = noise(22, 22, 1.2, seed=911)
gone = step(.25, .42, flake + .35 * noise(90, 90, seed=940))
rim = np.exp(-((flake + .35 * noise(90, 90, seed=940) - .33) / .05) ** 2)
stain = noise(3, 5, seed=912)
c = np.clip(.66 + .12 * noise(7, 7, seed=913) - .16 * gone + .08 * mid + .05 * fine, 0, 1)
save('machineryBoiler', np.dstack([c * (1 + .06 * gone), c * (.965 - .03 * stain), c * (.93 - .05 * stain - .05 * gone)]), 1.05 + .15 * gone, .5 * mid - .55 * gone + .25 * rim + .12 * fine, .0011)

# --- end of a boiler shell, bare: rolled plate with two rows of rivets --------
# 1.2566 m to a side: nine rivets of 108 to the circle, The Shipbuilder 1911,
# Fig. 45. u runs round the shell, V is the distance from the end plate. The
# heads are forms (machinery-boilers.mjs), here is only what gathers round them:
# rust that weeps from the caulked edge at .14 and from under each head, and mill
# scale lifting in small flakes. Spots, no streaks: rolled plate has no grain.
S, P9 = 1.2566, 1 / 9
from_end = V * S
near = np.full((N, N), 9.)
for row, off in ((.215, .5), (.30, 0)):
    du = ((X - off * P9 + P9 / 2) % P9 - P9 / 2) * S
    near = np.minimum(near, np.hypot(du, from_end - row))
spots = noise(46, 46, 1.2, seed=951)
ring = np.exp(-((near - .040) / .010) ** 2) * step(-.5, .5, spots + .4 * mid)
weep = np.exp(-np.clip(from_end - .14, 0, None) / .022) * (from_end > .13) * step(-.4, .6, noise(30, 30, 1.2, seed=952))
patch = step(.35, .75, noise(13, 13, 1.3, seed=953) + .35 * spots)
rust = np.clip(.75 * ring + .8 * weep + .5 * patch, 0, 1)
scale = step(.30, .40, noise(30, 30, 1.2, seed=954) + .3 * noise(110, 110, seed=955))
c = np.clip(.66 + .10 * noise(7, 7, seed=956) - .10 * scale + .06 * mid + .05 * fine, 0, 1)
save('machineryRim', np.dstack([c * (1 + .22 * rust), c * (.97 - .16 * rust), c * (.94 - .42 * rust)]), 1.0 + .25 * rust - .12 * scale * (1 - rust), .35 * mid - .35 * scale + .5 * rust * spots + .12 * fine, .0010)

# --- sheet iron over the lagging of a boiler: sheets .73 by 1.1 m ------------
# u runs round the shell, v along it. Laps with small round-headed screws,
# shallow dents, soot settled in blotches. No direction in it anywhere.
su, sv = (X * 2) % 1, (V * 3 + .5 * np.floor(X * 2)) % 1
eu, ev = np.minimum(su, 1 - su) / 2, np.minimum(sv, 1 - sv) / 3
lapu, lapv = 1 - step(.0, .0016, eu), 1 - step(.0, .0016, ev)
screw = np.maximum(rivets(V, (su / 2) - .009, 1 / 24, .0030), rivets(X, (sv / 3) - .009, 1 / 24, .0030))
dent = noise(9, 9, 1.8, seed=941)
soft2 = noise(5, 5, 1.2, seed=942)
c = np.clip(.68 + .13 * soft2 + .09 * mid + .05 * noise(60, 60, seed=943) + .03 * fine - .22 * np.maximum(lapu, lapv) + .05 * screw, 0, 1)
save('machineryClad', np.dstack([c, c * .985, c * .965]), 1.05 - .10 * soft2, .55 * dent + .5 * screw + .35 * ((su < .035) | (sv < .05)) - .3 * np.maximum(lapu, lapv), .0042)

# --- pipe lagging: canvas, sewn along, with a tin band at each half metre ----
weave = .5 + .5 * np.sin(X * 170 * 2 * math.pi) * np.sin(Y * 170 * 2 * math.pi)
band = 1 - step(.028, .034, np.abs(((Y * 2) % 1) - .5))
soot = np.clip(.5 * slow + .5 * mid + .2 * noise(8, 60, seed=915), -1, 1)
save('machineryLag', grey(np.clip(.86 - .10 * soot + .03 * weave - .28 * band, 0, 1)) * np.array([1, .985, .95]), 1 - .4 * band, .15 * weave + .5 * band + .5 * mid, .0022)

# --- castings under many coats of paint --------------------------------------
pits = np.clip(noise(120, 120, 1.2, seed=921), 0, 1)
oil = np.clip(noise(5, 4, 1.3, seed=922) - .1, 0, 1)
save('machineryCast', grey(np.clip(.88 - .035 * slow - .09 * oil - .05 * pits, 0, 1)) * np.array([1, .99, .97]), 1.1 - .7 * oil, .5 * mid + .5 * pits, .0022)
