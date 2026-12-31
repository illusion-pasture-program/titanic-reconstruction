"""Surfaces of the second- and third-class rooms, read from The Shipbuilder 1911.

    python fresh/textures/second.py

Floors: Fig. 113 (dining saloon), Fig. 112 (hall), Fig. 117 (smoking room).
Trellis cover and carpet: Fig. 115. Door glass: Figs. 112 and 117.
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from texlib import *  # noqa: E402,F403


def flat(c):
    return np.broadcast_to(np.array(c, float), (N, N, 3)).copy()


speck = noise(90, 90, 1.0, seed=101)
cloud = noise(5, 5, seed=102)
wear = grey(.965 + .025 * speck + .02 * cloud)


def paint(draw, col, colour, over=2):
    """Lay `colour` where draw() marks the tile."""
    m = drawn(draw, over=over)[..., None]
    return col * (1 - m) + np.array(colour) * m


# --- dining saloon: lozenge nets in square panes between plain bands, dark
# panes and light panes by turns. Two panes to a tile of 1.22 m ------------------
def panes(which):
    def draw(d, s):
        p = s / 2
        for i in range(2):
            for j in range(2):
                if (i + j) % 2 != which:
                    continue
                d.rectangle([i * p + .055 * p, j * p + .055 * p, i * p + .945 * p, j * p + .945 * p], fill=255)
    return draw


def net(which):
    def draw(d, s):
        p, w = s / 2, int(s * .010)
        for i in range(2):
            for j in range(2):
                if (i + j) % 2 != which:
                    continue
                x, y = i * p, j * p

                def L(*q):
                    d.line([(x + a * p, y + b * p) for a, b in q], fill=255, width=w, joint='curve')
                c = .5
                # A square lozenge in the middle, four long ones to the corners.
                L((c, .34), (.66, c), (c, .66), (.34, c), (c, .34))
                for u in (-1, 1):
                    L((c + u * .16, c), (c + u * .445, c))
                    L((c, c + u * .16), (c, c + u * .445))
                    for v in (-1, 1):
                        L((c + u * .08, c + v * .08), (c + u * .24, c + v * .24))
                        L((c + u * .24, c + v * .24), (c + u * .24, c + v * .445))
                        L((c + u * .24, c + v * .24), (c + u * .445, c + v * .24))
    return draw


col = flat((.80, .74, .60))
col = paint(panes(0), col, (.17, .115, .075))
col = paint(net(0), col, (.66, .56, .40))
col = paint(panes(1), col, (.74, .66, .50))
col = paint(net(1), col, (.27, .18, .11))
joint = np.exp(-(np.minimum(np.minimum((X * 4) % 1, 1 - (X * 4) % 1), np.minimum((Y * 4) % 1, 1 - (Y * 4) % 1)) / .008) ** 2)
save('secondDining', col * wear * grey(1 - .25 * joint), 1 + .15 * noise(10, 10, seed=103), -joint, .0005)


# --- halls: chequer, a framed cross in every square, dark on light by turns.
# Two squares to a tile of .66 m ------------------------------------------------
def crosses(which):
    def draw(d, s):
        p = s / 2
        for i in range(2):
            for j in range(2):
                if (i + j) % 2 != which:
                    continue
                cx, cy = (i + .5) * p, (j + .5) * p
                for u in (-1, 1):
                    for v in (-1, 1):
                        # Arms swell and end in a barb, as in the plate.
                        q = [(.0, .05), (.04, .10), (.09, .16), (.12, .235), (.165, .20), (.24, .24), (.20, .165), (.235, .12), (.16, .09), (.10, .04), (.05, .0), (.0, .0)]
                        d.polygon([(cx + u * a * p, cy + v * b * p) for a, b in q], fill=255)
                d.ellipse([cx - .085 * p, cy - .085 * p, cx + .085 * p, cy + .085 * p], fill=255)
    return draw


def centre(which, k=.29):
    def draw(d, s):
        p = s / 2
        for i in range(2):
            for j in range(2):
                if (i + j) % 2 == which:
                    d.rectangle([(i + .5 - k) * p, (j + .5 - k) * p, (i + .5 + k) * p, (j + .5 + k) * p], fill=255)
    return draw


dark, light = (.105, .070, .052), (.80, .74, .62)
col = flat(light)
col = paint(centre(0, .5), col, dark)
col = paint(centre(0), col, light)
col = paint(crosses(0), col, dark)
col = paint(centre(1), col, dark)
col = paint(crosses(1), col, light)
joint = np.exp(-(np.minimum(np.minimum((X * 2) % 1, 1 - (X * 2) % 1), np.minimum((Y * 2) % 1, 1 - (Y * 2) % 1)) / .005) ** 2)
save('secondHall', col * wear * grey(1 - .3 * joint), 1 + .15 * noise(10, 10, seed=104), -joint, .0006)


# --- smoking room: pale squares lined with a double rule, octagons and small
# squares let in where they meet. A tile is 1.2 m --------------------------------
def rules(d, s):
    for k in range(4):
        for o in (-.012, .012):
            c = (k / 4 + .125 + o) * s
            d.line([(c, 0), (c, s)], fill=150, width=int(s * .0035))
            d.line([(0, c), (s, c)], fill=150, width=int(s * .0035))


def octagons(d, s):
    for i in range(3):
        for j in range(3):
            for ox, oy in ((0, 0), (.5, .5)):
                x, y, r = (i / 2 * 2 - 0 + ox) * s / 1, (j / 2 * 2 + oy) * s, .118 * s
                d.polygon([(x + r * math.cos(math.pi / 8 + k * math.pi / 4), y + r * math.sin(math.pi / 8 + k * math.pi / 4)) for k in range(8)], fill=255)


def squares(d, s):
    for x, y in ((.25, .25), (.75, .25), (.25, .75), (.75, .75)):
        r = .072 * s
        d.rectangle([x * s - r, y * s - r, x * s + r, y * s + r], fill=255)
        for u, v in ((1, 1), (-1, 1), (1, -1), (-1, -1)):
            d.rectangle([x * s + u * r * 1.05 - r * .28, y * s + v * r * 1.05 - r * .28, x * s + u * r * 1.05 + r * .28, y * s + v * r * 1.05 + r * .28], fill=255)


col = flat((.76, .69, .55))
col = paint(rules, col, (.40, .30, .20))
col = paint(octagons, col, (.12, .075, .055))
col = paint(squares, col, (.30, .16, .095))
save('secondSmoke', col * wear, 1 + .15 * noise(10, 10, seed=105), None)


# --- tapestry with a diamond trellis and a flower in each diamond; four
# diamonds across .5 m -----------------------------------------------------------
P, Q = 6, 4
a, b = (X * P) % 1 - .5, (Y * Q) % 1 - .5
diag = np.abs(np.abs(a) + np.abs(b) - .5)
band = diag < .075
dash = (np.sin((a - b) * 2 * math.pi * 5) > -.35)
aa, bb = np.minimum(np.abs(a), .5 - np.abs(a)), np.minimum(np.abs(b), .5 - np.abs(b))
inA = np.abs(a) + np.abs(b) < .5
u = np.where(inA, np.abs(a), .5 - np.abs(a))
v = np.where(inA, b, np.where(b > 0, b - .5, b + .5))
flower = (u / .10) ** 2 + ((v + .02) / .17) ** 2 < 1
eye = (u / .04) ** 2 + ((v + .02) / .07) ** 2 < 1
weave = .5 + .5 * np.sin(X * N / 4 * math.pi) * np.sin(Y * N / 4 * math.pi)
col = flat((.105, .135, .095))
col[band & dash] = (.74, .68, .52)
col[band & ~dash] = (.52, .45, .30)
col[flower] = (.50, .27, .16)
col[eye] = (.78, .70, .50)
save('secondTrellis', col * grey(.90 + .10 * weave), 1.0, .4 * weave + .6 * band, .0010)


# --- Wilton carpet: dark ground covered with pale leaves and full flowers -------
def leaves(seed, n, big):
    r = np.random.default_rng(seed)
    pts = [(r.uniform(), r.uniform(), r.uniform(0, 6.283), r.uniform(.6, 1.2) * big) for _ in range(n)]

    def draw(d, s):
        for x, y, t, k in pts:
            for ox in (-1, 0, 1):
                for oy in (-1, 0, 1):
                    cx, cy = (x + ox) * s, (y + oy) * s
                    curl = 2.6 * math.sin(t * 7)
                    for m in (-1, 1):
                        q = []
                        for i in range(16):
                            h = i / 15
                            a = t + curl * h
                            w = .11 * k * math.sin(h * math.pi) ** .7 * (1 + .30 * math.sin(h * 30))
                            px, py = cx + k * h * math.cos(a) * s, cy + k * h * math.sin(a) * s
                            q.append((px - m * w * math.sin(a) * s, py + m * w * math.cos(a) * s))
                        spine = [(cx + k * i / 15 * math.cos(t + curl * i / 15) * s, cy + k * i / 15 * math.sin(t + curl * i / 15) * s) for i in range(16)]
                        d.polygon(q + spine[::-1], fill=255 if m > 0 else 170)
    return draw


def blooms(d, s):
    r = np.random.default_rng(9)
    for x, y in ((.25, .25), (.75, .75), (.27, .77), (.77, .22)):
        for k, shade in ((.060, 200), (.041, 110), (.021, 230)):
            for i in range(6):
                t = i * math.pi / 3 + k * 20 + r.uniform(0, .1)
                cx, cy = (x + k * .75 * math.cos(t)) * s, (y + k * .75 * math.sin(t)) * s
                d.ellipse([cx - k * .62 * s, cy - k * .62 * s, cx + k * .62 * s, cy + k * .62 * s], fill=shade)


pile = noise(300, 300, .8, seed=106)
col = flat((.052, .040, .035))
col = paint(leaves(7, 70, .08), col, (.13, .070, .052))
col = paint(leaves(5, 60, .11), col, (.105, .11, .072))
col = paint(blooms, col, (.20, .085, .065))
col = paint(leaves(6, 74, .13), col, (.42, .36, .25))
save('secondWilton', col * grey(.90 + .12 * pile), 1.0, pile, .0012)


# --- leaded door glass with an oval, drawn once over 0 to 1 ----------------------
def cames(d, s):
    w = int(s * .016)
    e = [.17 * s, .20 * s, .83 * s, .80 * s]
    d.ellipse(e, outline=255, width=w)
    d.ellipse([.25 * s, .26 * s, .75 * s, .74 * s], outline=255, width=w)
    d.rectangle([.03 * s, .02 * s, .97 * s, .98 * s], outline=255, width=w)
    for k in range(12):
        t = k * math.pi / 6
        d.line([((.5 + .25 * math.cos(t)) * s, (.5 + .24 * math.sin(t)) * s), ((.5 + .33 * math.cos(t)) * s, (.5 + .30 * math.sin(t)) * s)], fill=255, width=w)
    for y in (.09, .91):
        d.line([(.03 * s, y * s), (.97 * s, y * s)], fill=255, width=w)
    for x in (.27, .5, .73):
        for a, b in ((.02, .09), (.91, .98)):
            d.line([(x * s, a * s), (x * s, b * s)], fill=255, width=w)
    for u in (-1, 1):
        for v in (-1, 1):
            cx, cy = (.5 + u * .36) * s, (.5 + v * .33) * s
            d.arc([cx - .09 * s, cy - .07 * s, cx + .09 * s, cy + .07 * s], 0, 360, fill=255, width=w)
        d.line([((.5 + u * .33) * s, .5 * s), ((.5 + u * .47) * s, .5 * s)], fill=255, width=w)
        d.line([(.5 * s, (.5 + u * .30) * s), (.5 * s, (.5 + u * .41) * s)], fill=255, width=w)


c = drawn(cames)
oval = ((X - .5) / .25) ** 2 + ((Y - .5) / .24) ** 2 < 1
belt = (((X - .5) / .33) ** 2 + ((Y - .5) / .30) ** 2 < 1) & ~oval
col = flat((.82, .78, .62))
col[belt] = (.78, .58, .30)
col[oval] = (.93, .91, .82)
corner = ((np.abs(np.abs(X - .5) - .36) / .09) ** 2 + (np.abs(np.abs(Y - .5) - .33) / .07) ** 2) < 1
col[corner] = (.42, .55, .36)
save('secondLead', col * grey(.94 + .06 * noise(40, 40, seed=107)) * grey(1 - .97 * c), 1 + c, c, .004)


# --- books: two shelves of spines ----------------------------------------------
r = np.random.default_rng(41)
col = flat((.03, .02, .015))
H = np.zeros((N, N))
for shelf in range(2):
    x = 0
    while x < N:
        w = int(min(N - x, r.integers(22, 54)))
        if N - x - w < 16:
            w = N - x
        tall = r.uniform(.80, .93)
        c = np.array([(.24, .05, .035), (.05, .10, .055), (.05, .07, .14), (.26, .15, .07), (.12, .065, .035), (.33, .27, .17), (.10, .03, .05)][r.integers(7)]) * r.uniform(.75, 1.25)
        y1 = N // 2 * (shelf + 1) - 14
        y0 = int(y1 - tall * (N / 2 - 14))
        t = np.linspace(-1, 1, w)
        col[y0:y1, x:x + w] = c * (1 - .45 * np.abs(t) ** 3)[None, :, None]
        H[y0:y1, x:x + w] = np.sqrt(np.clip(1 - t ** 2, 0, 1)) * .8 + .2
        for q in ((.10, .13), (.24, .265), (.80, .83)) if r.uniform() < .75 else ((.16, .30),):
            a0, a1 = int(y0 + q[0] * (y1 - y0)), int(y0 + q[1] * (y1 - y0))
            col[a0:a1, x + 3:x + w - 3] = (.52, .38, .16)
        x += w
save('secondBooks', col, .9, H, .006)


# --- three printed bills side by side over 0 to 1: a ship at sea, a notice and
# a sailing list. Wording and pictures are stand-ins ------------------------------
im = Image.new('RGB', (N * 2, N * 2), (214, 200, 168))
d = ImageDraw.Draw(im)
S = N * 2


def bill(i):
    return i * S / 3 + S * .012, (i + 1) * S / 3 - S * .012


x0, x1 = bill(0)
w = x1 - x0
d.rectangle([x0, 24, x1, S - 24], fill=(201, 187, 150))
d.rectangle([x0 + 24, 60, x1 - 24, S * .70], fill=(120, 150, 158))
d.rectangle([x0 + 24, S * .54, x1 - 24, S * .70], fill=(38, 66, 74))
hull = [(x0 + .10 * w, S * .47), (x1 - .12 * w, S * .44), (x1 - .18 * w, S * .585), (x0 + .15 * w, S * .585)]
d.polygon(hull, fill=(24, 22, 24))
d.polygon([(x0 + .20 * w, S * .425), (x1 - .27 * w, S * .41), (x1 - .27 * w, S * .447), (x0 + .20 * w, S * .463)], fill=(226, 218, 198))
for k in range(4):
    fx = x0 + (.27 + .125 * k) * w
    d.polygon([(fx, S * .30), (fx + .062 * w, S * .297), (fx + .058 * w, S * .425), (fx - .006 * w, S * .427)], fill=(196, 128, 62))
    d.polygon([(fx, S * .30), (fx + .062 * w, S * .297), (fx + .061 * w, S * .322), (fx - .001 * w, S * .325)], fill=(28, 26, 26))
for mx in (.17, .80):
    d.line([(x0 + mx * w, S * .22), (x0 + mx * w, S * .46)], fill=(80, 56, 36), width=8)


def lines(x0, x1, y0, y1, n, colour, h, seed):
    r = np.random.default_rng(seed)
    for i in range(n):
        y = y0 + (y1 - y0) * i / n
        a = x0 + (x1 - x0) * r.uniform(.0, .12)
        end = x1 - (x1 - x0) * r.uniform(.0, .2)
        while a < end:
            q = a + r.uniform(1.2, 5) * h
            d.rectangle([a, y, min(q, end), y + h], fill=colour)
            a = q + h * .8


lines(x0 + 60, x1 - 60, S * .74, S * .94, 4, (120, 30, 24), 34, 1)
x0, x1 = bill(1)
d.rectangle([x0, 24, x1, S - 24], fill=(222, 212, 184))
d.rectangle([x0 + 30, 54, x1 - 30, S - 54], outline=(50, 40, 34), width=6)
lines(x0 + 90, x1 - 90, S * .07, S * .22, 2, (40, 32, 30), 58, 2)
lines(x0 + 80, x1 - 80, S * .27, S * .93, 26, (70, 60, 52), 18, 3)
x0, x1 = bill(2)
d.rectangle([x0, 24, x1, S - 24], fill=(150, 34, 28))
d.rectangle([x0 + 46, S * .24, x1 - 46, S * .93], fill=(222, 210, 180))
lines(x0 + 70, x1 - 70, S * .07, S * .20, 2, (228, 214, 180), 64, 4)
for k in range(5):
    x = x0 + 46 + (x1 - x0 - 92) * (k + 1) / 5
    if k < 4:
        d.line([(x, S * .26), (x, S * .91)], fill=(80, 60, 50), width=3)
    lines(x - (x1 - x0 - 92) / 5 + 14, x - 14, S * .28, S * .90, 24, (60, 50, 46), 14, 5 + k)
col = np.asarray(im.resize((N, N), Image.LANCZOS)).astype(float) / 255
save('secondPoster', (col ** 2.2) * grey(.96 + .04 * speck), 1.0)
