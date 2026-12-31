"""Surfaces of the first-class lounge, the reading and writing room and the
two verandah cafés.

    python fresh/textures/lounge.py

Patterns follow The Shipbuilder 1911, Figs. 79, 81, 85 and 86 and st0284. All
hues are inferred: the pictures are grey.
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from texlib import *  # noqa: E402,F403

pi = math.pi


def lay(col, mask, ink):
    """Lay an ink over a picture where the mask (0..1) says."""
    m = np.clip(mask, 0, 1)[..., None]
    return col * (1 - m) + np.array(ink) * m


def ground(ink):
    return np.broadcast_to(np.array(ink, float), (N, N, 3)).copy()


def wrapped(draw):
    """Draw so that whatever leaves one edge comes in at the other."""
    def go(d, s):
        for ox in (-1, 0, 1):
            for oy in (-1, 0, 1):
                draw(d, s, ox * s, oy * s)
    return go


def spiral(d, x, y, r, a0, turns, hand, width, fill, n=44, shrink=.86):
    p = []
    for i in range(n + 1):
        t = i / n
        a = a0 + hand * turns * 2 * pi * t
        k = r * (1 - shrink * t)
        p.append((x + k * math.cos(a), y + k * math.sin(a)))
    d.line(p, fill=fill, width=max(1, int(width)), joint='curve')


def leaf(d, x, y, a, l, w, fill):
    p = []
    for s in (1, -1):
        q = [i / 10 for i in range(11)]
        for t in (q if s > 0 else q[::-1]):
            u, v = t * l, s * w * math.sin(pi * min(1, t * .92 + .04)) * (1 + .25 * math.sin(t * 15))
            p.append((x + u * math.cos(a) - v * math.sin(a), y + u * math.sin(a) + v * math.cos(a)))
    d.polygon(p, fill=fill)


# --- carpet of the lounge: large feathered shells and scrolls on a dark ground
R = np.random.default_rng(79)
spots = []
for gy in range(4):
    for gx in range(3):
        spots.append(((gx + .5 * (gy % 2) + .25) / 3, (gy + .5) / 4, 1 if (gx + gy) % 2 else -1, R.uniform(-.5, .5)))


def shells(d, s, ox, oy):
    for x, y, h, a in spots:
        x, y = x * s + ox, y * s + oy
        for k in range(9):
            r = s * (.150 - .009 * k)
            spiral(d, x, y, r * (1 - .05 * k), pi * .5 + a + .20 * k * h, .52, h, s * .0052, 255 - k * 12, 30, .34)
        spiral(d, x + h * s * .02, y, s * .085, a, 1.5, h, s * .012, 255)


def fronds(d, s, ox, oy):
    for x, y, h, a in spots:
        x, y = x * s + ox, y * s + oy
        for k in range(8):
            t = a + k * .30 * h
            leaf(d, x + s * .105 * math.cos(t), y + s * .105 * math.sin(t), t + .9 * h, s * .05, s * .009, 255)
        for k in range(3):
            leaf(d, x + s * .16 * math.cos(a + pi + k * .25), y + s * .13 * math.sin(a + pi + k * .25), a + pi + k * .5, s * .06, s * .014, 200)


pile = noise(300, 300, .8, seed=31)
a, b = drawn(wrapped(shells)), drawn(wrapped(fronds))
col = ground((.060, .085, .058))
col = lay(col, .8 * b, (.17, .145, .065))
col = lay(col, .85 * a, (.265, .235, .135))
save('loungeCarpet', col * grey(.90 + .14 * pile), 1.0, pile + .5 * a, .0012)


# --- damask of the lounge chairs: pale silk, large flowers and pomegranates
BLOOMS = ((.25, .15, 1), (.75, .40, -1), (.25, .65, -1), (.75, .90, 1))


def flowers(ink_only):
    def go(d, s, ox, oy):
        # Fine sprigs fill the ground between the great blooms.
        for i in range(8):
            for j in range(8):
                x, y = ((i + .5 * (j % 2)) / 8 + .03) * s + ox, ((j + .5) / 8) * s + oy
                for k in range(3):
                    leaf(d, x, y, k * 2.1 + i + j, s * .040, s * .011, 170)
        for x, y, h in BLOOMS:
            x, y = x * s + ox, y * s + oy
            for k in range(9):
                t = k / 9 * 2 * pi
                leaf(d, x + s * .022 * math.cos(t), y + s * .022 * math.sin(t), t, s * .095, s * .026, 235)
            d.ellipse([x - s * .034, y - s * .034, x + s * .034, y + s * .034], fill=90)
            for k in range(6):
                t = k / 6 * 2 * pi
                d.ellipse([x + s * .018 * math.cos(t) - s * .007, y + s * .018 * math.sin(t) - s * .007, x + s * .018 * math.cos(t) + s * .007, y + s * .018 * math.sin(t) + s * .007], fill=235)
            # Curling stems with leaves, and a smaller bloom.
            for q in (0, 1):
                g = h if q == 0 else -h
                cx, cy = x + g * s * .23, y + (.10 if q == 0 else -.12) * s
                spiral(d, cx, cy, s * .115, pi * (.9 if g > 0 else .1), .95, g, s * .008, 200, 36, .7)
                for k in range(7):
                    t = pi * (.9 if g > 0 else .1) + g * k * .75
                    r = s * .115 * (1 - .09 * k)
                    leaf(d, cx + r * math.cos(t), cy + r * math.sin(t), t + g * .8, s * .062, s * .017, 215)
                for k in range(5):
                    t = k / 5 * 2 * pi
                    leaf(d, cx, cy, t, s * .036, s * .013, 240)
    return go


m = drawn(wrapped(flowers(1)))
weave = .5 + .5 * np.sin(X * N / 3 * pi) * np.sin(Y * N / 3 * pi)
col = ground((.70, .655, .515))
col = lay(col, .80 * (m > .5) + .15 * m, (.330, .355, .235))
core = drawn(wrapped(lambda d, s, ox, oy: [d.ellipse([x * s + ox - s * .062, y * s + oy - s * .062, x * s + ox + s * .062, y * s + oy + s * .062], fill=255) for x, y, _ in BLOOMS]))
col = lay(col, .85 * core * (m > .5), (.47, .270, .195))
save('loungeDamask', col * grey(.93 + .10 * weave), 1.1 - .3 * m, .5 * weave + blur(m, 2), .0010)


# --- chintz of the reading room: ribbon, sprigs and flowers on cream --------
def ribbon(d, s, ox, oy):
    for x0, ph in ((.25, 0), (.75, .5)):
        p = [((x0 + .085 * math.sin((t / 40 + ph) * 4 * pi)) * s + ox, t / 40 * s + oy) for t in range(41)]
        d.line(p, fill=255, width=int(s * .016), joint='curve')
        p = [((x0 - .085 * math.sin((t / 40 + ph) * 4 * pi)) * s + ox, t / 40 * s + oy) for t in range(41)]
        d.line(p, fill=150, width=int(s * .009), joint='curve')


def posies(d, s, ox, oy):
    for x0, ph in ((.25, 0), (.75, .125)):
        for k in range(4):
            x, y = x0 * s + ox, (k / 4 + ph + .125) * s + oy
            for q in range(6):
                t = q / 6 * 2 * pi + k
                leaf(d, x, y, t, s * .040, s * .013, 255)


def sprigs(d, s, ox, oy):
    for x0, ph in ((.25, 0), (.75, .125)):
        for k in range(8):
            x, y = (x0 + (.10 if k % 2 else -.10)) * s + ox, (k / 8 + ph + .06) * s + oy
            for q in range(4):
                leaf(d, x, y, q * 1.4 + k, s * .034, s * .008, 255)


col = ground((.80, .765, .68))
col = lay(col, .85 * drawn(wrapped(ribbon)), (.42, .47, .55))
col = lay(col, .9 * drawn(wrapped(sprigs)), (.30, .38, .22))
f = drawn(wrapped(posies))
col = lay(col, .95 * f, (.66, .30, .29))
save('loungeChintz', col * grey(.95 + .06 * weave), 1.0, .5 * weave, .0006)


# --- leaded light of a bay window: one picture. Scale quarries in an arched
# border, as in the lower lights of Fig. 79.
def lead(d, s):
    w = int(s * .0075)
    ax0, ax1, top, spring = .17 * s, .83 * s, .06 * s, .23 * s
    # Scales: each row of shallow points falls between those of the next.
    n, rows = 5, 15
    dx, dy = (ax1 - ax0) / n, (.96 * s - top) / rows
    for j in range(rows + 1):
        for i in range(-1, n + 1):
            x, y = ax0 + (i + .5 * (j % 2)) * dx, top + j * dy
            p = [(x + dx * t / 12, y + dy * (.30 + .75 * math.sin(pi * t / 12))) for t in range(13)]
            p = [q for q in p if ax0 <= q[0] <= ax1 and q[1] > spring - (spring - top) * math.sqrt(max(0, 1 - ((q[0] - s / 2) / (s * .33)) ** 2))]
            if len(p) > 1:
                d.line(p, fill=255, width=w)
            if ax0 < x < ax1 and y > spring:
                d.line([(x, y + dy * .30), (x, y - dy * .22)], fill=255, width=w)
    arch = [(ax0, .97 * s), (ax0, spring)] + [(s / 2 - s * .33 * math.cos(t), spring - (spring - top) * math.sin(t)) for t in np.linspace(0, pi, 40)] + [(ax1, spring), (ax1, .97 * s)]
    d.line(arch, fill=255, width=int(w * 1.7))
    for x in (.02, .98):
        d.line([(x * s, .01 * s), (x * s, .99 * s)], fill=255, width=w)
    for y in (.012, .97):
        d.line([(.02 * s, y * s), (.98 * s, y * s)], fill=255, width=w)
    for k in range(1, 6):
        y = spring + (.97 * s - spring) * k / 6
        d.line([(.02 * s, y), (ax0, y)], fill=255, width=w)
        d.line([(ax1, y), (.98 * s, y)], fill=255, width=w)


L = drawn(lead)
tone = noise(7, 12, 1.2, seed=5)
col = ground((.86, .86, .76)) * grey(.90 + .06 * tone)
inside = ((np.abs(X - .5) < .33) & (Y > .06)).astype(float)
border = 1 - blur(inside, 1)
col = lay(col, .75 * border, (.70, .63, .40))
col = lay(col, L, (.05, .05, .05))
save('loungeLead', col, 1 + L, L, .004)


# --- the light over it, with a painted oval among scrolls --------------------
def oval(d, s):
    w = int(s * .012)
    for k, v in ((0, 255), (.035, 255)):
        d.ellipse([(.27 + k) * s, (.10 + k * 2) * s, (.73 - k) * s, (.90 - k * 2) * s], outline=v, width=w)
    for q in (0, 1):
        f = (lambda x: x * s) if q == 0 else (lambda x: (1 - x) * s)
        for y, h in ((.28, 1), (.72, -1)):
            p = []
            for i in range(50):
                t = i / 49
                a = pi * .5 * h + h * 1.6 * 2 * pi * t
                r = .13 * (1 - .8 * t)
                p.append((f(.14 + r * .8 * math.cos(a)), (y + r * 1.4 * math.sin(a)) * s))
            d.line(p, fill=255, width=int(w * .8))
    d.rectangle([.012 * s, .02 * s, .988 * s, .98 * s], outline=255, width=w)
    d.line([(.02 * s, .5 * s), (.27 * s, .5 * s)], fill=255, width=w)
    d.line([(.73 * s, .5 * s), (.98 * s, .5 * s)], fill=255, width=w)


L = drawn(oval)
e = ((X - .5) / .20) ** 2 + ((Y - .5) / .34) ** 2
scene = .72 + .16 * noise(5, 3, 1.3, seed=8) - .25 * np.clip((Y - .52) * 4, 0, 1)
col = ground((.80, .73, .50)) * grey(.92 + .08 * tone)
col = np.where((e < 1)[..., None], np.dstack([scene * .92, scene * .97, scene]), col)
hills = (Y > .50 + .06 * np.sin(X * 23) + .03 * np.sin(X * 51)) & (e < 1)
col = np.where(hills[..., None], np.dstack([scene * .62, scene * .72, scene * .48]), col)
col = lay(col, L, (.05, .05, .05))
save('loungeOval', col, 1 + L, L, .004)

# --- cane: close weave on upright stakes, and the open bands -----------------
P = 16
q = (X * P) % 1
over = (np.floor(X * P) + np.floor(Y * 48)) % 2
r = np.abs(np.sin(Y * 48 * pi))
stake = np.exp(-((q - .5) / .16) ** 2)
h = np.where(over > 0, .55 + .45 * np.sin(q * pi), .45 * (1 - stake) + .2) * (.45 + .55 * r)
h = np.clip(h + .35 * stake * (over < 1), 0, 1)
save('loungeWeave', grey(np.clip(.34 + .66 * h, 0, 1)) * grey(.95 + .06 * noise(16, 16, seed=41)), 1.0, h, .012)
# One repeat up is the whole height of a band: rails with crossed canes.
u, v = (X * 6) % 1, V
d1 = np.abs(((u + v * 1.0) % 1) - .5)
d2 = np.abs(((u - v * 1.0) % 1) - .5)
cross = np.maximum(np.exp(-(d1 / .11) ** 4), np.exp(-(d2 / .11) ** 4))
rail = np.exp(-(np.minimum(v, 1 - v) / .085) ** 4)
h = np.clip(np.maximum(cross * .8, rail), 0, 1)
save('loungeBraid', grey(np.clip(.10 + .90 * h, 0, 1)), 1.0, h, .010)

# --- chequered tiles of the verandahs: 2 x 2 to the repeat --------------------
c = (np.floor(X * 2) + np.floor(Y * 2)) % 2
i = (np.floor(X * 2) + 2 * np.floor(Y * 2)).astype(int)
marb = noise(6, 6, 1.0, seed=85) + .5 * noise(24, 24, 1.0, seed=86)
light = np.array([.78, .75, .67]) * grey(.96 + .05 * marb)
dark = np.array([.085, .105, .10]) * grey(1 + .22 * marb)
col = np.where(c[..., None] > 0, light, dark)
j = np.minimum(np.abs((X * 2) % 1 - .5), np.abs((Y * 2) % 1 - .5))
edge = .5 - np.maximum(np.abs((X * 2) % 1 - .5), np.abs((Y * 2) % 1 - .5))
joint = np.exp(-(edge / .004) ** 2)
save('loungeCheck', col * grey(1 - .55 * joint), 1 + .12 * marb + .5 * joint, -joint, .0006)
