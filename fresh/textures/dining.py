"""Surfaces of the first-class dining saloon and reception room, D deck.

    python fresh/textures/dining.py

diningLead      leaded light, Fig. 75: rings round the edge, crossed cames,
                an oval in the middle. One light, 0..1.
diningPanel     strapwork in low relief on the white panels, Fig. 75 right.
diningFrieze    running scroll over the end walls, Plate II. Repeats across.
diningFloor     linoleum tiles, Plate II. Repeats.
diningCarve     carved oak panel of the dark ends, Plate II. 0..1.
diningCarpet    dark figured pile, Fig. 77. Repeats.
diningRug       bordered rug at the foot of the stairs, Fig. 77. 0..1.
diningTapestry  hunting scene, Fig. 77. 0..1.
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from texlib import *  # noqa: E402,F403

fine = noise(150, 150, seed=501)
weave = .5 * np.sin(X * 2 * math.pi * 256) * np.sin(Y * 2 * math.pi * 256)


def spiral(d, s, cx, cy, r, spin, start, w, turns=1.6, end=.12):
    pts = []
    for i in range(70):
        t = i / 69
        a = start + spin * t * turns * 2 * math.pi
        q = r * (1 - (1 - end) * t)
        pts.append((s * (cx + q * math.cos(a)), s * (cy + q * math.sin(a))))
    d.line(pts, fill=255, width=max(1, int(w * s)), joint='curve')
    return pts


def dot(d, s, x, y, r, fill=255, ry=None):
    ry = ry or r
    d.ellipse([s * (x - r), s * (y - ry), s * (x + r), s * (y + ry)], fill=fill)


# --- leaded light -------------------------------------------------------------
# The light is .66 m wide and 1.5 m high, so what should look round is drawn
# K times wider than high here.
K = .66 / 1.5
B = .105            # width of the border, across


def ring(d, s, x, y, r, w, a=0, b=360):
    d.arc([s * (x - r), s * (y - r * K), s * (x + r), s * (y + r * K)], a, b, fill=255, width=w)


def cames(d, s):
    w = int(s * .009)
    b, bv = B, B * K
    for x in (0, b, 1 - b, 1):
        d.line([(x * s, 0), (x * s, s)], fill=255, width=w * 2)
    for y in (0, bv, 1 - bv, 1):
        d.line([(0, y * s), (s, y * s)], fill=255, width=w * 2)
    # Rings in the border, each between two curved ties.
    n, m = 10, 6
    for side in (b / 2, 1 - b / 2):
        for i in range(n):
            y = bv + (1 - 2 * bv) * (i + .5) / n
            ring(d, s, side, y, b * .33, w)
            for e in (-1, 1):
                ring(d, s, side + e * b * .5, y + (1 - 2 * bv) / n / 2, b * .42, w)
    for side in (bv / 2, 1 - bv / 2):
        for i in range(m):
            x = b + (1 - 2 * b) * (i + .5) / m
            ring(d, s, x, side, b * .33, w)
            ring(d, s, x + (1 - 2 * b) / m / 2, side, b * .3, w)
    # Octagons and squares behind.
    gx, gy = (1 - 2 * b) / 4, (1 - 2 * bv) / 9
    for i in range(5):
        for j in range(10):
            x, y = b + i * gx, bv + j * gy
            q = .27
            p = [(x - q * gx, y), (x, y - q * gy), (x + q * gx, y), (x, y + q * gy)]
            d.line([(u * s, v * s) for u, v in p + p[:1]], fill=255, width=w)
            if i < 4:
                d.line([((x + q * gx) * s, y * s), ((x + gx - q * gx) * s, y * s)], fill=255, width=w)
            if j < 9:
                d.line([(x * s, (y + q * gy) * s), (x * s, (y + gy - q * gy) * s)], fill=255, width=w)


def heart(d, s, line=255):
    w = int(s * .010)
    for rx, ry in ((.245, .165), (.19, .128)):
        d.ellipse([s * (.5 - rx), s * (.5 - ry), s * (.5 + rx), s * (.5 + ry)], outline=line, width=w)
    for i in range(16):
        a = i / 16 * 2 * math.pi
        d.line([(s * (.5 + .19 * math.cos(a)), s * (.5 + .128 * math.sin(a))), (s * (.5 + .245 * math.cos(a)), s * (.5 + .165 * math.sin(a)))], fill=line, width=w)
    ring(d, s, .5, .5, .075, w)
    ring(d, s, .5, .5, .035, w)
    for e in (-1, 1):
        for k in (-1.2, -.6, 0, .6, 1.2):
            pts = [(s * (.5 + .13 * math.sin(k) * t ** .7), s * (.5 + e * (.035 + .075 * math.cos(k * .7) * t))) for t in np.linspace(0, 1, 12)]
            d.line(pts, fill=line, width=w, joint='curve')
        # Scrolls and a lily over and under the oval.
        for q in (-1, 1):
            for r, x, y in ((.075, .12, .20), (.055, .20, .245), (.05, .07, .262)):
                ring(d, s, .5 + q * x, .5 + e * y, r, w)
        ring(d, s, .5, .5 + e * .215, .06, w)
        d.line([(s * .5, s * (.5 + e * .165)), (s * .5, s * (.5 + e * .31))], fill=line, width=w)


back = drawn(cames, over=3)
front = drawn(heart, over=3)
hole = drawn(lambda d, s: (d.ellipse([s * .255, s * .335, s * .745, s * .665], fill=255),
                           [dot(d, s, .5 + q * x, .5 + e * y, r * .96, 255, r * K * .96) for e in (-1, 1) for q in (-1, 1) for r, x, y in ((.075, .12, .20), (.055, .20, .245), (.05, .07, .262))],
                           [dot(d, s, .5, .5 + e * .215, .06, 255, .06 * K) for e in (-1, 1)]))
came = np.clip(np.maximum(back * (1 - hole), front), 0, 1)
r = np.random.default_rng(75)
cell = r.uniform(.72, 1, (19, 9))[np.minimum((V * 19).astype(int), 18), np.minimum((X * 9).astype(int), 8)]
glass = np.array([.95, .93, .84]) * grey(cell) * grey(.95 + .07 * noise(14, 10, 1.1, seed=502))
edge = (X < B) | (X > 1 - B) | (V < B * K) | (V > 1 - B * K)
glass[edge] = (np.array([.80, .68, .40]) * grey(.62 + .3 * cell))[edge]
rings = drawn(lambda d, s: ([dot(d, s, q, B * K + (1 - 2 * B * K) * (i + .5) / 10, B * .3, 255, B * .3 * K) for q in (B / 2, 1 - B / 2) for i in range(10)],
                            [dot(d, s, B + (1 - 2 * B) * (i + .5) / 6, q, B * .3, 255, B * .3 * K) for q in (B * K / 2, 1 - B * K / 2) for i in range(6)])) > .5
glass[rings] = (np.array([.62, .72, .60]) * grey(cell))[rings]
band = ((X - .5) / .245) ** 2 + ((V - .5) / .165) ** 2
inner = ((X - .5) / .19) ** 2 + ((V - .5) / .128) ** 2
glass[(band < 1) & (inner > 1)] = (.84, .72, .42)
glass[inner < 1] = (np.array([.97, .94, .80]) * grey(.9 + .1 * noise(9, 9, seed=503)))[inner < 1]
glass[np.hypot(X - .5, (V - .5) / K) < .035] = (.62, .30, .22)
save('diningLead', glass * grey(1 - .97 * came), 1 + 1.2 * came, .15 * noise(26, 26, seed=504) + .8 * blur(came, 1.5), .004)


# --- strapwork in low relief ----------------------------------------------------
# Panel about .82 m by 1.5 m. Nested steps round a tall middle field.
def straps(d, s):
    w = int(s * .010)

    def line(p, close=True):
        for off in (0, .026):
            cx = sum(q[0] for q in p) / len(p)
            cy = sum(q[1] for q in p) / len(p)
            q = [(s * (x - math.copysign(off, x - cx)), s * (y - math.copysign(off * .55, y - cy))) for x, y in p]
            d.line(q + q[:1] if close else q, fill=255, width=w, joint='curve')
    line([(.36, .24), (.64, .24), (.64, .76), (.36, .76)])
    for ex in (0, 1):
        for ey in (0, 1):
            f = lambda x, y: ((1 - x) if ex else x, (1 - y) if ey else y)  # noqa: E731
            line([f(.05, .03), f(.46, .03), f(.46, .19), f(.29, .19), f(.29, .29), f(.05, .29)])
            line([f(.05, .33), f(.29, .33), f(.29, .47), f(.05, .47)])
            x, y = f(.17, .15)
            for k in range(6):
                a = k / 6 * 2 * math.pi
                dot(d, s, x + .035 * math.cos(a), y + .02 * math.sin(a), .017, 255, .010)
            for q in (-1, 1):
                spiral(d, s, x + q * .06, y + .035, .028, q, math.pi / 2, .006, 1.2)
    for e in (-1, 1):
        for q in (-1, 1):
            spiral(d, s, .5 + q * .05, .5 + e * .09, .04, q * e, 0, .008, 1.4)
    dot(d, s, .5, .5, .03, 255, .02)


mask = drawn(straps)
H = .7 * blur(mask, 1.2) + .3 * blur(mask, 4)
save('diningPanel', grey(.985 + .008 * noise(4, 20, seed=505) - .17 * np.clip(blur(mask, 5) - .55 * mask, 0, 1)), 1 + .1 * noise(20, 20, seed=506), H, .010, 1.8)


# --- running scroll of the frieze, 1.2 m to a repeat ------------------------------
def runner(d, s):
    for off in (-1, 0, 1):
        pts = [(s * (off + t), s * (.5 + .27 * math.sin(2 * math.pi * t))) for t in np.linspace(0, 1, 90)]
        d.line(pts, fill=255, width=int(.05 * s), joint='curve')
        for c, e in ((.25, -1), (.75, 1)):
            cy = .5 + e * .04
            spiral(d, s, off + c, cy, .20, e, -e * math.pi / 2, .042, 1.5)
            dot(d, s, off + c, cy, .055)
            for k in range(5):
                a = k / 5 * 2 * math.pi + .3
                dot(d, s, off + c + .07 * math.cos(a), cy + .07 * math.sin(a), .032)
        # Leaves that spring from the stem.
        for i in range(16):
            t = i / 16
            x, y = off + t, .5 + .27 * math.sin(2 * math.pi * t)
            a = math.atan(.27 * 2 * math.pi * math.cos(2 * math.pi * t))
            for q in (-1, 1):
                for j in range(9):
                    k = j / 8
                    b = a + q * (.6 + .9 * k)
                    dot(d, s, x + .11 * k * math.cos(b), y + .11 * k * math.sin(b), .021 * math.sin(math.pi * (k * .8 + .2)) + .003)
    for y in (.035, .965):
        d.line([(0, y * s), (s, y * s)], fill=255, width=int(.03 * s))


mask = drawn(runner)
H = .55 * blur(mask, 3) + .45 * blur(mask, 10)
save('diningFrieze', grey(np.clip(.97 - .42 * np.clip(blur(mask, 13) - .6 * mask, 0, 1) - .10 * (1 - blur(mask, 6)), 0, 1)), 1.0, H, .030)


# --- carved oak panel ---------------------------------------------------------------
def carving(d, s):
    w = int(.022 * s)
    d.rectangle([.04 * s, .03 * s, .96 * s, .97 * s], outline=255, width=w)
    d.rectangle([.10 * s, .065 * s, .90 * s, .935 * s], outline=200, width=w // 2)
    for x in np.arange(.13, .9, .062):
        for y in (.085, .915):
            dot(d, s, x, y, .021, 255, .012)
    d.ellipse([.27 * s, .36 * s, .73 * s, .64 * s], outline=255, width=w)
    d.ellipse([.33 * s, .395 * s, .67 * s, .605 * s], outline=200, width=w // 2)
    for k in range(8):
        a = k / 8 * 2 * math.pi
        for j in range(8):
            q = j / 7
            dot(d, s, .5 + .13 * q * math.cos(a), .5 + .085 * q * math.sin(a), .026 * math.sin(math.pi * (.2 + .75 * q)), 255, .016 * math.sin(math.pi * (.2 + .75 * q)))
    for e in (-1, 1):
        for q in (-1, 1):
            spiral(d, s, .5 + q * .17, .5 + e * .23, .115, q * e, math.pi / 2 * e, .026, 1.4)
            spiral(d, s, .5 + q * .2, .5 + e * .345, .085, -q * e, -math.pi / 2 * e, .022, 1.3)
        for j in range(12):
            q = j / 11
            dot(d, s, .5, .5 + e * (.16 + .22 * q), .05 * abs(math.sin(q * 7)) + .012, 255, .02)


mask = drawn(carving)
relief = .5 * blur(mask, 2) + .5 * blur(mask, 8)
hollow = np.clip(1 - 1.0 * (blur(mask, 12) - relief) - .4 * (1 - blur(mask, 5)), .38, 1.1)
wood = .84 + .10 * noise(70, 3, seed=508) + .05 * noise(200, 10, seed=509)
save('diningCarve', np.clip(np.array([1, .96, .92]) * grey(wood * hollow), 0, 1), 1.0, relief, .026)


# --- linoleum tiles -------------------------------------------------------------------
# Two sizes of eight-sided field, tied together by a dark strap with pale edges.
def field(kind):
    big = [(-.215, -.085), (-.145, -.085), (-.085, -.145), (-.085, -.215), (.085, -.215), (.085, -.145), (.145, -.085), (.215, -.085)]
    big = big + [(-x, -y) for x, y in big]
    small = [(-.155, -.06), (-.06, -.155), (.06, -.155), (.155, -.06), (.155, .06), (.06, .155), (-.06, .155), (-.155, .06)]
    return big if kind else small


def every(draw):
    def run(d, s):
        for i in range(-1, 3):
            for j in range(-1, 3):
                draw(d, s, .25 + .5 * i, .25 + .5 * j, (i + j) % 2)
    return drawn(run, over=3)


def outline(width, grow=1.0):
    def one(d, s, x, y, k):
        p = [(s * (x + u * grow), s * (y + v * grow)) for u, v in field(k)]
        d.line(p + p[:2], fill=255, width=int(width * s), joint='curve')
        # Straps cross the joints between the fields.
        if k:
            for a in range(4):
                c, n = [(1, 0), (0, 1), (-1, 0), (0, -1)][a]
                for q in (-1, 1):
                    u = [(.215, q * .085), (.255, q * .085), (.29, q * .05), (.345, q * .05)]
                    d.line([(s * (x + c * m - n * v), s * (y + n * m + c * v)) for m, v in u], fill=255, width=int(width * s), joint='curve')
    return every(one)


def charge(d, s, x, y, k):
    if k:
        for a in range(4):
            c, n = [(1, 0), (0, 1), (-1, 0), (0, -1)][a]
            d.polygon([(s * (x + c * u - n * v), s * (y + n * u + c * v)) for u, v in ((0, -.013), (.09, -.013), (.115, -.034), (.145, 0), (.115, .034), (.09, .013), (0, .013))], fill=255)
        dot(d, s, x, y, .034)
    else:
        for a in range(4):
            t = math.pi / 4 + a * math.pi / 2
            dot(d, s, x + .066 * math.cos(t), y + .066 * math.sin(t), .026)
        dot(d, s, x, y, .03)


strap, pale = outline(.036), outline(.060)
sign = every(charge)
core = blur(sign, 3) > .85
ground = np.array([.098, .043, .032])
col = np.broadcast_to(ground, (N, N, 3)) * grey(.94 + .09 * noise(40, 40, 1.0, seed=511))
buff, blue = np.array([.215, .160, .095]), np.array([.024, .028, .042])
col = col * (1 - pale[..., None]) + buff * pale[..., None]
col = col * (1 - strap[..., None]) + blue * strap[..., None]
col = col * (1 - sign[..., None]) + np.array([.05, .05, .065]) * sign[..., None]
col[core] = buff * .9
u, v = (X * 2) % 1, (Y * 2) % 1
joint = np.exp(-(np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v)) / .005) ** 2)
save('diningFloor', col * grey(.97 + .03 * noise(6, 6, seed=512)) * grey(1 - .35 * joint), 1 + .15 * noise(10, 10, seed=513), -joint, .0006)


# --- Axminster -------------------------------------------------------------------------
r = np.random.default_rng(77)


def scatter(count, draw, seed):
    q = np.random.default_rng(seed)
    pts = [(q.random(), q.random(), q.random() * 2 * math.pi, .6 + .6 * q.random()) for _ in range(count)]

    def run(d, s):
        for x, y, a, k in pts:
            for i in (-1, 0, 1):
                for j in (-1, 0, 1):
                    draw(d, s, x + i, y + j, a, k)
    return drawn(run)


def leaf(d, s, x, y, a, k):
    for q in range(12):
        t = q / 11
        b = a + .9 * t
        dot(d, s, x + .10 * k * t * math.cos(b), y + .10 * k * t * math.sin(b), .013 * k * math.sin(math.pi * (.12 + .85 * t)))


def bloom(d, s, x, y, a, k):
    for i in range(6):
        b = a + i / 6 * 2 * math.pi
        dot(d, s, x + .034 * k * math.cos(b), y + .034 * k * math.sin(b), .021 * k)


leaves, more = scatter(90, leaf, 1), scatter(80, leaf, 2)
flowers = scatter(20, bloom, 3)
eyes = blur(flowers, 4) > .93
pile = np.broadcast_to(np.array([.085, .022, .026]), (N, N, 3)) * grey(1 + .25 * noise(5, 5, seed=521))
for m, c in ((leaves, (.11, .125, .055)), (more, (.28, .17, .075)), (flowers, (.34, .10, .075))):
    pile = pile * (1 - m[..., None]) + np.array(c) * m[..., None]
pile[eyes] = (.45, .30, .14)
save('diningCarpet', np.clip(pile * grey(1 + .16 * weave + .12 * fine), 0, 1), 1.0, .5 * weave + .3 * fine, .0012)


# --- rug ----------------------------------------------------------------------------------
a = np.minimum(np.minimum(X, 1 - X), np.minimum(Y, 1 - Y) * .72)
col = np.broadcast_to(np.array([.30, .075, .055]), (N, N, 3)).copy()
for lo, hi, c in ((0, .02, (.05, .045, .07)), (.02, .03, (.60, .48, .30)), (.03, .10, (.06, .07, .13)), (.10, .112, (.60, .48, .30)), (.112, .15, (.33, .08, .06)), (.15, .16, (.58, .46, .28)), (.16, .21, (.42, .34, .20)), (.21, .22, (.07, .07, .12))):
    col[(a >= lo) & (a < hi)] = c
m = np.maximum(np.roll(leaves, 300, 0), flowers)
figure = (a < .10) & (a > .03) | (a > .22)
col = np.where((figure & (m > .5))[..., None], np.array([.56, .42, .24]), col)
m = np.roll(more, 200, 1)
col = np.where(((a > .22) & (m > .5))[..., None], np.array([.07, .10, .12]), col)
save('diningRug', np.clip(col * grey(1 + .14 * weave + .10 * fine), 0, 1), 1.0, .5 * weave + .3 * fine, .0012)


# --- tapestry ------------------------------------------------------------------------------
# Drawn from what the plate shows: a tree to the left, two huntsmen with a
# spear and a hound before it, low land to the right, a dark scrolled border.
def paint(shapes, soft=0):
    m = drawn(lambda d, s: [f(d, s) for f in shapes])
    return blur(m, soft) if soft else m


bx, bv = .085, .14
u, v = (X - bx) / (1 - 2 * bx), (V - bv) / (1 - 2 * bv)
sky = np.array([.62, .60, .46]) + (np.array([.42, .47, .42]) - np.array([.62, .60, .46])) * np.clip(v * 1.2 - .3, 0, 1)[..., None]
pic = sky * grey(.95 + .10 * noise(7, 16, seed=531))
for level, amp, c, seed in ((.46, .05, (.34, .40, .33), 1), (.36, .04, (.33, .36, .20), 2), (.24, .03, (.40, .34, .17), 3), (.10, .02, (.27, .24, .11), 4)):
    line = level + amp * noise(5, 1, seed=540 + seed)[0][None, :] + .012 * noise(40, 40, seed=550 + seed)
    pic = np.where((v < line)[..., None], np.array(c) * grey(.88 + .22 * noise(24, 24, 1.0, seed=560 + seed)), pic)
trunk = paint([lambda d, s: d.line([(.19 * s, .80 * s), (.205 * s, .60 * s), (.23 * s, .42 * s), (.28 * s, .28 * s)], fill=255, width=int(.032 * s), joint='curve'),
               lambda d, s: d.line([(.215 * s, .52 * s), (.17 * s, .36 * s), (.13 * s, .28 * s)], fill=255, width=int(.017 * s), joint='curve'),
               lambda d, s: d.line([(.25 * s, .36 * s), (.36 * s, .27 * s), (.46 * s, .25 * s)], fill=255, width=int(.012 * s), joint='curve'),
               lambda d, s: d.line([(.80 * s, .74 * s), (.81 * s, .5 * s), (.79 * s, .34 * s)], fill=255, width=int(.014 * s), joint='curve')])
pic = pic * (1 - trunk[..., None]) + np.array([.15, .10, .055]) * trunk[..., None]
q = np.random.default_rng(12)
clumps = [(.13, .26, .07), (.20, .22, .09), (.28, .21, .09), (.37, .23, .075), (.46, .235, .05), (.24, .30, .05), (.79, .30, .07), (.84, .36, .055), (.74, .36, .045)]
for shade, c, k in ((0, (.13, .17, .07), 1.0), (1, (.24, .27, .10), .78), (2, (.40, .36, .15), .45)):
    pts = [(x + k * r0 * q.normal(0, .5) - .010 * shade, y + k * r0 * q.normal(0, .45) - .014 * shade, .009 + .010 * q.random()) for x, y, r0 in clumps for _ in range(70)]
    m = drawn(lambda d, s: [dot(d, s, x, y, z) for x, y, z in pts])
    pic = pic * (1 - m[..., None]) + np.array(c) * m[..., None]


def man(x, y, h, lean, coat, hose, hat):
    out = []
    p = lambda a, b: (x + (a + lean * (1 - b)) * h * .62, y - h * (1 - b))  # noqa: E731
    L = lambda pts, w, c: out.append((lambda d, s: d.line([(s * a, s * b) for a, b in pts], fill=255, width=int(w * h * s), joint='curve'), c))  # noqa: E731
    L([p(-.04, .55), p(-.16, .78), p(-.20, 1)], .075, hose)
    L([p(.05, .55), p(.17, .76), p(.22, 1)], .075, hose)
    out.append((lambda d, s: d.polygon([(s * a, s * b) for a, b in (p(-.12, .20), p(.12, .20), p(.17, .62), p(-.17, .62))], fill=255), coat))
    L([p(.06, .26), p(.26, .38), p(.44, .30)], .06, coat)
    L([p(-.06, .26), p(.12, .42), p(.30, .40)], .055, coat)
    out.append((lambda d, s: dot(d, s, *p(.02, .11), .045 * h, 255, .062 * h), (.62, .43, .28)))
    out.append((lambda d, s: (dot(d, s, *p(.02, .045), .085 * h, 255, .022 * h), dot(d, s, *p(0, .02), .045 * h, 255, .04 * h)), hat))
    return out


things = man(.40, .80, .36, .10, (.15, .22, .28), (.45, .36, .22), (.12, .08, .06)) + man(.335, .82, .39, .12, (.46, .13, .085), (.20, .17, .10), (.14, .10, .06))
things += [(lambda d, s: d.line([(.29 * s, .43 * s), (.545 * s, .565 * s)], fill=255, width=int(.006 * s)), (.20, .13, .07)),
           (lambda d, s: (dot(d, s, .49, .765, .05, 255, .027), dot(d, s, .55, .735, .022, 255, .018), [d.line([(a * s, .77 * s), ((a + b) * s, .835 * s)], fill=255, width=int(.009 * s)) for a, b in ((.455, -.02), (.47, .01), (.515, .015), (.53, .03))], d.line([(.445 * s, .755 * s), (.41 * s, .715 * s)], fill=255, width=int(.007 * s))), (.60, .50, .34)),
           (lambda d, s: (dot(d, s, .64, .73, .052, 255, .032), dot(d, s, .705, .69, .024, 255, .018), [d.line([(a * s, .74 * s), ((a + b) * s, .82 * s)], fill=255, width=int(.010 * s)) for a, b in ((.60, -.035), (.615, -.005), (.665, .03), (.68, .05))], [d.line([(.71 * s, .675 * s), (e * s, .62 * s)], fill=255, width=int(.005 * s)) for e in (.70, .735)]), (.36, .22, .11))]
for f, c in things:
    m = paint([f])
    tone = .88 + .24 * noise(30, 12, seed=570)
    pic = pic * (1 - m[..., None]) + np.array(c) * grey(tone) * m[..., None]


def garland(d, s):
    for i in range(11):
        x = (i + .5) / 11
        for y, e in ((.07, 1), (.93, -1)):
            for q in (-1, 1):
                spiral(d, s, x + q * .018, y, .034, q * e, math.pi / 2, .009, 1.3)
            dot(d, s, x, y - e * .02, .010)
    for j in range(7):
        y = .14 + .72 * (j + .5) / 7
        for x in (.043, .957):
            for q in (-1, 1):
                spiral(d, s, x, y + q * .024, .030, q, 0, .009, 1.3)
            dot(d, s, x, y, .011)
    for x in (.045, .955):
        for y in (.07, .93):
            for k in range(6):
                dot(d, s, x + .024 * math.cos(k * 1.047), y + .034 * math.sin(k * 1.047), .014)


m = drawn(garland)
frame = (X < bx) | (X > 1 - bx) | (V < bv) | (V > 1 - bv)
edge = np.minimum(np.minimum(X, 1 - X) / bx, np.minimum(V, 1 - V) / bv)
border = np.array([.10, .085, .10]) * (1 - m[..., None]) + np.array([.52, .38, .17]) * m[..., None]
border[(edge < .10) | (np.abs(edge - .95) < .05)] = (.42, .28, .12)
pic = np.where(frame[..., None], border, pic)
save('diningTapestry', np.clip(pic * grey(1 + .10 * weave + .07 * fine), 0, 1), 1.0, .6 * weave + .3 * fine, .0012)
