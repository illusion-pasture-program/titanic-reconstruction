"""The layers of the store: what repeats, drawn once for the whole ship.

    python fresh/textures/store.py            all of them, about two minutes
    python fresh/textures/store.py storeOak   only the named ones

Every layer is drawn in true size. TILE says how many metres one repeat covers,
and the store gives the same number to the card. Colour is a RATIO to the mean:
the mean of every layer is brought to BASE, in each of red, green and blue, so
the colour of a material is given by the store alone and a layer only says how
it varies. Alpha is roughness, as a ratio to that of the material, mean 1.

Relief: "slopes" layers hold true slopes with occlusion (the new packing of
crew/TEXTURES.md, never for metal); the others hold the old packing, for
surfaces that are nearly flat. A figure under polish is colour, not relief.

Nothing here comes from a photograph. Writes store.json, which store.mjs reads.
"""
import json
import os
import sys

import numpy as np
from PIL import Image, PngImagePlugin
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from texlib import OUT, remember  # noqa: E402

BASE = .62
HERE = os.path.dirname(os.path.abspath(__file__))
MAKERS = {}
OLD = ('panelFirst panelSecond boards diningPanel diningFrieze diningCarve scroll stairsLeaf restaurantStrips bathsCarve burr plates '
       'pine funnel teak lowerWhite machineryCast machineryGrime machineryLag wallTile damask quilt').split()


def layer(tile, n=1024, slopes=False):
    def wrap(f):
        MAKERS[f.__name__] = (f, tile, n, slopes)
        return f
    return wrap


class Kit:
    """Noise and strokes on a tile of n pixels that repeats. y runs UP the tile,
    which is the way the grain runs."""
    def __init__(self, n, tile, seed):
        self.n, self.tile, self.mm = n, tile, tile * 1000 / n
        self.r = np.random.default_rng(seed)
        self.y, self.x = np.mgrid[0:n, 0:n] / n
        self.u, self.v = np.meshgrid(np.fft.fftfreq(n) * n, np.fft.fftfreq(n) * n)

    def noise(self, w, h=None, sharp=1.5):
        """Mean 0, deviation 1. w and h: size of the spots in mm, across and along."""
        h = h or w
        k = np.sqrt((self.u * w / (self.tile * 1000)) ** 2 + (self.v * h / (self.tile * 1000)) ** 2)
        f = np.fft.fft2(self.r.standard_normal((self.n, self.n))) / (1 + k ** (2 * sharp))
        f[0, 0] = 0
        a = np.real(np.fft.ifft2(f))
        return a / a.std()

    def band(self, w, h=None, wide=.35):
        """Noise of one size only: ripples w across and h along, in mm."""
        h = h or w
        k = np.sqrt((self.u * w / (self.tile * 1000)) ** 2 + (self.v * h / (self.tile * 1000)) ** 2)
        f = np.fft.fft2(self.r.standard_normal((self.n, self.n))) * np.exp(-.5 * (np.log(np.maximum(k, 1e-6)) / wide) ** 2)
        f[0, 0] = 0
        a = np.real(np.fft.ifft2(f))
        return a / a.std()

    def blur(self, a, w, h=None):
        return gaussian_filter(a, ((h or w) / self.mm, w / self.mm), mode='wrap')

    def warp(self, a, dx, dy=0):
        """Move by dx, dy, in mm."""
        i, j = np.mgrid[0:self.n, 0:self.n].astype(float)
        return map_coordinates(a, [i + dy / self.mm, j + dx / self.mm], order=1, mode='grid-wrap')

    def pores(self, share, long, wide=.25, where=1.0):
        """Fine dashes along the grain. share: part of the surface they cover."""
        d = np.zeros((self.n, self.n))
        lengths = long * np.array([.5, 1., 1.8])
        for l, part in zip(lengths, (.45, .35, .2)):
            px = max(1, wide / self.mm) * max(1, l / self.mm)
            p = share * part / px * where
            hit = (self.r.random((self.n, self.n)) < p).astype(float)
            k = max(1, int(round(l / self.mm)))
            f = np.zeros(self.n)
            f[np.arange(-(k // 2), k - k // 2)] = 1
            a = np.real(np.fft.ifft(np.fft.fft(hit, axis=0) * np.fft.fft(f)[:, None], axis=0))
            if wide / self.mm > 1.2:
                a = gaussian_filter(a, (0, wide / self.mm / 2.4), mode='wrap') * wide / self.mm
            else:
                a = a * min(1, wide / self.mm)
            d = np.maximum(d, np.clip(a, 0, 1))
        return d

    def cells(self, size, jitter=1.0):
        """Distance to the border between cells in mm, and which cell."""
        m = max(2, int(round(self.tile * 1000 / size)))
        g = np.stack(np.meshgrid(np.arange(m), np.arange(m)), -1).reshape(-1, 2) + .5
        g = ((g + (self.r.random(g.shape) - .5) * jitter) / m) % 1
        t = cKDTree(g, boxsize=1)
        d, i = t.query(np.stack([self.x, self.y], -1).reshape(-1, 2), 2, workers=-1)
        return ((d[:, 1] - d[:, 0]) * self.tile * 1000 / 2).reshape(self.n, self.n), i[:, 0].reshape(self.n, self.n), len(g)


def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def rgb(dark, hue=(0, 0, 0)):
    """`dark`: natural log of the change of brightness; `hue`: how much faster
    red, green and blue change than that. Wood gets redder as it gets darker."""
    return np.exp(np.asarray(dark)[..., None] * (1 + np.asarray(hue)))


WARM = (-.28, .04, .32)


# --- woods. The grain runs up the tile. ---------------------------------------
@layer(1.2, 2048)
def storeOak(k):
    """European oak, quarter-sawn: straight fine growth lines, open pores in
    rows, and the pale silver rays lying across, plain to see on the lounge."""
    bend = 5 * k.noise(160, 900) + .9 * k.noise(25, 260)
    lines = 420   # growth rings across 1.2 m: 2.9 mm each
    rate = lines * k.x + 3.2 * k.noise(90, 5000)
    t = rate % 1
    early = np.exp(-((t - .12) / .16) ** 2) + np.exp(-((t - 1.12) / .16) ** 2)
    tone = -.10 * early + .055 * k.noise(35, 2400) + .045 * k.noise(6, 900) + .03 * k.noise(1.2, 120)
    pore = k.pores(.34, 7, .32, .25 + 1.6 * early)
    # Rays: thin ribbons crossing at a slant, wavy, in shoals.
    shoal = smooth(-.3, 1.3, k.noise(70, 130))
    a = k.band(24, 6, .45) + .5 * k.band(8, 2.6, .5) + .25 * k.noise(3, 1.2)
    ray = smooth(1.0, 1.9, k.warp(a, 0, 12 * k.noise(90, 160)) + .60 * shoal - .2)
    ray = np.clip(k.blur(ray, .35, .3), 0, 1)
    edge = np.clip(k.blur(ray, 1.2, .9) - ray, 0, 1)
    d = tone - .42 * pore * (1 - .85 * ray) + .17 * ray - .14 * edge
    d, pore, ray = (k.warp(q, bend) for q in (d, pore, ray))
    return dict(colour=rgb(d, WARM), rough=1 + .22 * pore - .16 * ray + .03 * k.noise(4, 60), height=-.05 * pore)


@layer(.9)
def storeOakPlain(k):
    """Oak sawn plain: arched figure, coarse rows of pores, short dark ray ends."""
    f = 5.2 * k.noise(150, 1500, 2.4) + .5 * k.noise(30, 420, 2)
    rate = 24 * k.x + 5.5 * f * .55
    t = rate % 1
    early = np.exp(-((t - .1) / .14) ** 2) + np.exp(-((t - 1.1) / .14) ** 2)
    pore = k.pores(.36, 9, .5, .12 + 2.2 * early)
    ends = k.pores(.03, 5, .5)
    d = -.17 * early + .10 * (t - .5) + .05 * k.noise(40, 700) + .03 * k.noise(2, 90) - .40 * pore - .16 * ends
    return dict(colour=rgb(d, WARM), rough=1 + .22 * pore + .03 * k.noise(5, 60), height=-.06 * pore)


@layer(1.2, 2048)
def storeMahogany(k):
    """Cuban or Honduras mahogany under polish: fine even pores, soft ribbon
    stripes where the grain leans to and fro, faint broken roe. No relief."""
    bend = 9 * k.noise(220, 1000) + 1.2 * k.noise(40, 300)
    ribbon = np.tanh(1.1 * k.noise(26, 1500, 2)) * (.65 + .35 * np.tanh(k.noise(60, 190)))
    roe = k.band(34, 15, .4) * smooth(-.2, 1.5, k.noise(110, 160))
    rate = 95 * k.x + 9 * k.noise(170, 1700, 2.2)
    line = np.exp(-(((rate % 1) - .5) / .07) ** 2)
    pore = k.pores(.17, 5, .28)
    d = .15 * ribbon + .05 * roe - .09 * line + .08 * k.noise(120, 800) + .045 * k.noise(1.5, 160) - .36 * pore
    d, pore = k.warp(d, bend), k.warp(pore, bend)
    return dict(colour=rgb(d, (-.34, .10, .24)), rough=1 + .10 * pore + .03 * k.noise(8, 80), height=-.018 * pore)


@layer(.9)
def storeWalnut(k):
    """French walnut veneer: dark smoky streaks, with the ripple across the
    grain that shows on every piece left of the restaurant and of C-86."""
    f = 6 * k.noise(140, 900, 2.3) + .6 * k.noise(24, 300)
    rate = 17 * k.x + 1.9 * f
    t = rate % 1
    streak = np.exp(-((t - .5) / .13) ** 2) * (.45 + .55 * smooth(-.8, .9, k.noise(90, 600)))
    curl = k.warp(k.band(95, 7.5, .2), 0, 3 * k.noise(80, 120)) * (.25 + .75 * smooth(-.9, .9, k.noise(130, 170)))
    curl = np.tanh(curl * .8) * 1.5
    pore = k.pores(.13, 6, .4)
    d = -.24 * streak + .13 * curl + .09 * k.noise(90, 700) + .035 * k.noise(2, 130) - .30 * pore
    return dict(colour=rgb(d, (-.14, .03, .16)), rough=1 + .10 * pore + .04 * curl, height=-.02 * pore)


@layer(.8)
def storeFineWood(k):
    """Sycamore, satinwood, birch, ash laid quietly: close and pale, a faint
    fiddle-back ripple and tiny flecks."""
    rate = 60 * k.x + 3.4 * k.noise(110, 1400, 2.2)
    line = np.exp(-(((rate % 1) - .5) / .12) ** 2)
    curl = np.tanh(k.warp(k.band(95, 14, .16), 0, 3 * k.noise(70, 90)) * .6) * (.5 + .5 * smooth(-.9, 1.2, k.noise(120, 200)))
    fleck = k.pores(.05, 1.6, .5)
    d = -.045 * line + .030 * curl + .035 * k.noise(80, 700) + .018 * k.noise(1.6, 90) - .07 * fleck
    return dict(colour=rgb(d, (-.35, .02, .5)), rough=1 + .03 * k.noise(6, 60) + .03 * curl, height=-.006 * fleck)


@layer(.9)
def storeTeak(k):
    """Teak: golden brown with uneven dark lines and an oily, coarse pore."""
    f = 5 * k.noise(150, 1300, 2.4) + .4 * k.noise(20, 300)
    rate = 34 * k.x + 2.6 * f
    t = rate % 1
    early = np.exp(-((t - .12) / .12) ** 2) + np.exp(-((t - 1.12) / .12) ** 2)
    gum = smooth(.7, 1.9, k.noise(7, 700))
    pore = k.pores(.22, 6, .45, .3 + 1.7 * early)
    d = -.13 * early - .24 * gum + .08 * k.noise(60, 900) + .035 * k.noise(2, 110) - .30 * pore
    return dict(colour=rgb(d, (-.2, .04, .25)), rough=1 + .16 * pore + .03 * k.noise(5, 50), height=-.05 * pore)


@layer(.9)
def storePine(k):
    """Pine and deal: pale spring wood shading into a sharp dark line, arched
    figure, a few small knots."""
    f = 5 * k.noise(150, 1500, 2.5) + .3 * k.noise(26, 380)
    rate = 20 * k.x + 2.5 * f
    knot = np.zeros((k.n, k.n))
    for _ in range(4):
        cx, cy, s = k.r.random(), k.r.random(), 5 + 5 * k.r.random()
        dx, dy = ((k.x - cx + .5) % 1 - .5) * k.tile * 1000, ((k.y - cy + .5) % 1 - .5) * k.tile * 1000
        q = np.hypot(dx, dy * .75) / s
        rate = rate + 1.5 * np.exp(-(q / 2.4) ** 2) * np.sign(dx + 1e-9) * np.minimum(1, np.abs(dx) / s)
        knot = np.maximum(knot, (1 - smooth(.8, 1.1, q)) * (.75 + .25 * np.cos(q * 9)))
    t = rate % 1
    late = smooth(.35, .93, t) * (1 - smooth(.95, 1.0, t))
    d = -.24 * late + .05 * k.noise(50, 800) + .025 * k.noise(1.5, 90) - .55 * knot
    return dict(colour=rgb(d, (-.62, .02, .75)), rough=1 - .10 * late + .04 * k.noise(4, 60), height=.03 * late + .05 * knot)


# --- metals and paints ---------------------------------------------------------
@layer(.4)
def storeCast(k):
    """Cast iron and brass from the sand: fine grain, soft swells, a few pits."""
    grain = k.band(1.5, wide=.5)
    pit = smooth(2.5, 3.3, k.band(2.2, wide=.4))
    h = .018 * grain + .022 * k.noise(26) - .09 * pit   # more swell than this looks like crumpled foil on brass
    d = .035 * k.noise(40) + .02 * grain - .18 * pit
    return dict(colour=rgb(d), rough=1 + .05 * grain + .04 * k.noise(18) + .15 * pit, height=h)


@layer(1.0)
def storeRolled(k):
    """Rolled and forged steel: a skin of scale, worn in patches, drawn out the
    way it went through the rolls."""
    patch = np.tanh(1.6 * (k.noise(30, 70) + .35 * k.noise(4, 7)))
    line = k.noise(1.4, 90) * smooth(-.5, 1.5, k.noise(60, 120))
    d = .09 * patch + .03 * line + .06 * k.noise(160, 420) + .035 * k.noise(3)
    return dict(colour=rgb(d, (-.05, 0, .05)), rough=1 - .10 * patch + .05 * line + .03 * k.noise(3), height=.004 * patch + .002 * line)


@layer(.5)
def storeSpangle(k):
    """Zinc from the bath: leaves of crystal, each with its own sheen."""
    a, i, n = k.cells(17, 1.4)
    b, j, m = k.cells(9, 1.4)
    pick = k.noise(60) > .2
    tone = np.where(pick, k.r.normal(0, 1, m)[j], k.r.normal(0, 1, n)[i])
    way = np.where(pick, k.r.random(m)[j], k.r.random(n)[i]) * np.pi
    fern = np.sin((k.x * np.cos(way) + k.y * np.sin(way)) * k.tile * 1000 * 2 * np.pi / 1.7) * .4
    # A leaf's phase does not repeat over the join, so keep it faint there.
    e = np.minimum(np.minimum(k.x, 1 - k.x), np.minimum(k.y, 1 - k.y)) * k.tile * 1000
    fern *= smooth(0, 14, e)
    rim = 1 - smooth(0, .5, np.where(pick, b, a))
    return dict(colour=rgb(.085 * tone + .025 * fern - .06 * rim), rough=1 + .13 * tone + .05 * fern + .1 * rim, height=.004 * fern - .006 * rim)


@layer(.6)
def storePaint(k):
    """Oil paint and enamel laid with a brush: long faint ridges, a few laps,
    some dust caught in the last coat. Seen only in the shine."""
    stroke = k.warp(k.noise(1.1, 210, 1.2), 5 * k.noise(70, 200))
    lap = k.noise(38, 260)
    nib = smooth(3.6, 4.4, k.band(1.3, wide=.4))
    # Ridges the brush leaves, in bundles: strong where the paint began to set,
    # gone where it flowed out.
    ridge = k.warp(k.band(4.2, 260, .45), 6 * k.noise(80, 220)) * smooth(-1.2, 1.3, k.noise(60, 190))
    d = .008 * stroke + .010 * lap + .012 * k.noise(120) + .010 * ridge
    return dict(colour=rgb(d), rough=1 + .05 * stroke + .07 * lap + .25 * nib, height=.0065 * stroke + .017 * ridge + .014 * lap + .04 * nib)


@layer(1.5)
def storePlaster(k):
    """Fine plaster and distemper: the wide sweep of the float, small pits."""
    pit = smooth(3.0, 3.8, k.band(4, wide=.4))
    d = .014 * k.noise(180) + .010 * k.noise(9) - .10 * pit
    return dict(colour=rgb(d), rough=1 + .03 * k.noise(20), height=.12 * k.noise(130) + .035 * k.noise(14) - .12 * pit)


@layer(1.3)
def storeMarble(k):
    """White marble of Carrara: cloudy grey, veins that branch and fade."""
    far = 60 * k.noise(170)
    cloud = k.warp(k.noise(120, 200), far)
    out = 0
    for size, sharp, deep in ((260, .035, .42), (120, .03, .20), (55, .035, .09)):
        q = np.abs(k.warp(k.noise(size, size * 1.7, 2.2), far * .5, 9 * k.noise(22)))
        out = out + deep * np.exp(-q / sharp) * smooth(-.9, 1.1, k.noise(size * .8)) + deep * .22 * np.exp(-q / (sharp * 6))
    d = -.045 * np.maximum(cloud, 0) ** 1.2 - out + .008 * k.noise(2)
    return dict(colour=rgb(d, (.10, .0, -.12)), rough=1 + .03 * k.noise(30), height=0 * d)


# --- cloth, leather, rope. These hold true slopes. -------------------------------
@layer(.24, slopes=True)
def storeLeather(k):
    """Goatskin and hide: pebbled grain about a millimetre across, drawn a
    little one way, with longer creases."""
    b, i, n = k.cells(1.35, 1.1)
    b2, _, _ = k.cells(4.2, 1.2)
    size = k.r.random(n)[i]
    top = np.sqrt(np.clip(b / .42, 0, 1)) * (.75 + .25 * size)
    crease = (1 - smooth(0, .22, b2)) * smooth(-.4, .8, k.noise(30))
    h = k.blur(.30 * top - .09 * crease, .12) + .14 * k.noise(38)
    d = .16 * (top - .7) - .07 * crease + .05 * k.noise(24) + .04 * (size - .5)
    return dict(colour=rgb(d, (-.1, 0, .1)), rough=1 - .10 * (top - .7) + .06 * k.noise(20), height=h, deep=1.4)


@layer(.1, slopes=True)
def storeWeave(k):
    """Plain weave, 120 threads each way in one repeat. At .1 m that is fine
    linen; the store lays it at .2 for duck and .5 for sacking."""
    m = 120
    a, b = k.x * m + .10 * k.noise(9), k.y * m + .10 * k.noise(9)
    ia, ib = np.floor(a).astype(int) % m, np.floor(b).astype(int) % m
    over = (ia + ib) % 2 == 0
    fa, fb = a % 1 - .5, b % 1 - .5
    # Thick threads never lie in groups, or the cloth shows a tartan from afar.
    def threads():
        t = k.r.normal(0, .07, m)
        return 1 + t - (np.roll(t, 1) + np.roll(t, -1) + np.roll(t, 2) + np.roll(t, -2)) / 4
    ta, tb = threads()[ia] + .05 * k.noise(.9, 7), threads()[ib] + .05 * k.noise(7, .9)
    warp = np.sqrt(np.clip(1 - (fa / (.52 * ta)) ** 2, 0, 1)) * (.55 + .45 * np.cos(fb * np.pi)) * ta
    weft = np.sqrt(np.clip(1 - (fb / (.52 * tb)) ** 2, 0, 1)) * (.55 + .45 * np.cos(fa * np.pi)) * tb
    h = np.where(over, np.maximum(warp, .45 * weft), np.maximum(weft, .45 * warp))
    d = .30 * (h - .7) + .20 * (np.where(over, ta, tb) - 1)
    return dict(colour=rgb(d, (-.1, 0, .12)), rough=1 + 0 * h, height=.20 * k.blur(h, .09), deep=.30)


@layer(.36, slopes=True)
def storePile(k):
    """Velvet, moquette and carpet: tips of cut pile, crushed this way and that."""
    tip = .6 * k.band(.95, wide=.9) + .6 * k.noise(.8)   # one size only would draw worms
    crush = k.noise(34, 50)
    d = .07 * tip + .075 * np.tanh(crush) + .025 * k.noise(5)
    return dict(colour=rgb(d, (-.12, .02, .1)), rough=1 + 0 * d, height=.13 * tip + .10 * k.noise(9), deep=.55)


@layer(.24, slopes=True)
def storeWool(k):
    """Fulled wool: blanket, serge and baize. The weave is felted over."""
    f = sum(k.warp(k.noise(a, b), 1.2 * k.noise(6), 1.2 * k.noise(6)) for a, b in ((.35, 3.2), (3.2, .35))) / 1.4
    fluff = k.noise(2.2)
    rib = np.sin(2 * np.pi * (k.x + k.y) * 110) * .5
    d = .06 * f + .05 * fluff + .02 * rib + .03 * k.noise(26)
    return dict(colour=rgb(d, (-.08, 0, .1)), rough=1 + 0 * d, height=.05 * f + .06 * fluff + .025 * rib, deep=.4)


@layer(.12, slopes=True)
def storeRope(k):
    """Manila rope of three strands: v runs along the rope, u round it. One
    strand crosses every 15 mm; three strands are 72 mm round, a rope 23 mm thick."""
    p = (k.x * 5 + k.y * 8)
    t = p % 1 - .5
    strand = np.sqrt(np.clip(1 - (t / .52) ** 2, 0, 1))
    yarn = .5 + .5 * np.cos(2 * np.pi * (k.x * 20 - k.y * 34 + 1.2 * t))
    hair = k.noise(.4, 3.4)
    h = 3.0 * strand + .35 * yarn * strand + .06 * hair
    d = .42 * (strand - .75) + .10 * (yarn - .5) + .10 * hair + .05 * k.noise(18)
    return dict(colour=rgb(d, (-.16, .02, .2)), rough=1 + 0 * d, height=h, deep=2.6)


# --- wear -------------------------------------------------------------------------
@layer(.8)
def storeWear(k):
    """The shared masks of wear, each with mean one half. Read by the page under
    any material that has `wear`: red the smears of hands, green fine scratches,
    blue specks and dust, alpha tarnish and stain in clouds."""
    def half(a):
        a = np.argsort(np.argsort(a.ravel())).reshape(a.shape) / a.size
        return a
    smear = half(k.warp(k.noise(16, 26), 12 * k.noise(40), 12 * k.noise(40)) + .55 * k.noise(6, 9) + .25 * k.band(1.1, .55, .4) * smooth(.2, 1.2, k.noise(18)))
    scr = np.zeros((k.n, k.n))
    for _ in range(2600):
        x, y, a, l = k.r.random() * k.n, k.r.random() * k.n, k.r.random() * np.pi, k.r.gamma(2, 14) / k.mm
        s = np.arange(0, l, .5)
        c = k.r.normal(0, .004) * s
        i, j = (y + s * np.sin(a + c)).astype(int) % k.n, (x + s * np.cos(a + c)).astype(int) % k.n
        scr[i, j] = np.maximum(scr[i, j], k.r.random() ** 2 * np.sin(np.pi * np.arange(len(s)) / max(1, len(s))))
    scr = .5 + .5 * np.clip(gaussian_filter(scr, .55, mode='wrap') * 1.6, 0, 1)
    speck = smooth(1.7, 3.2, k.band(1.6, wide=.6)) + .55 * smooth(2.0, 3.0, k.band(5, wide=.6))
    dust = .42 + .10 * np.tanh(k.noise(50)) + .55 * speck
    stain = half(k.noise(60) + .45 * k.noise(9) + .2 * k.noise(2.5))
    return dict(raw=np.dstack([smear, scr - scr.mean() + .5, dust - dust.mean() + .5, stain]))


@layer(1.7)
def storeFloor(k):
    """Composition laid wet and trowelled: Litosilo. Beside H1598: the tone is
    nearly even, the shine is broken into ragged flecks of 10 to 60 mm where the
    trowel closed the face, dull between them."""
    move = 22 * k.noise(130), 22 * k.noise(130)
    fleck = k.warp(k.noise(48, 26) + .55 * k.noise(14, 9), *move)
    shut = smooth(-.5, 1.1, fleck)
    cloud = k.noise(240)
    grit = k.noise(3.4)
    return dict(colour=rgb(.07 * cloud + .07 * k.noise(60) - .05 * shut + .035 * grit),
                rough=1.16 - .34 * shut + .05 * cloud + .03 * grit,
                height=.10 * k.warp(k.noise(70, 40), *move) + .020 * fleck + .010 * grit)


@layer(2.4)
def storeSoot(k):
    """Dirt of the stokehold over any ground: soot in clouds, oil and wet that
    ran down and dried, wiped places where hands and shovels pass. v runs UP,
    so that the runs hang down. Where oil ran the face shines, soot is dull."""
    cloud = k.noise(420, 300) + .55 * k.noise(110) + .25 * k.noise(26)
    run = smooth(.5, 2.6, k.warp(k.noise(16, 760, 1.4), 7 * k.noise(120, 420))) * smooth(-.4, 1.0, k.noise(300, 420))
    thin = smooth(1.5, 2.9, k.warp(k.noise(3.5, 380, 1.2), 5 * k.noise(60, 200)))
    wiped = smooth(.6, 2.6, k.noise(150, 70) + .25 * k.noise(14, 30))
    speck = smooth(2.0, 3.4, k.band(9, wide=.7))
    d = -.17 * cloud - .55 * run - .35 * thin + .30 * wiped - .45 * speck
    return dict(colour=rgb(d, (-.05, 0, .07)), base=.36, rough=1.05 + .07 * cloud - .42 * run - .20 * thin - .18 * wiped + .10 * speck,
                height=.05 * k.noise(26) + .03 * k.noise(7) + .05 * speck - .02 * run)


@layer(.6, slopes=True)
def storeTread(k):
    """Chequered iron plate under boots and shovels: short bars, turned each
    way by turns, worn bright on top; coal dust and oil trodden black between."""
    m = 20
    gx, gy = k.x * m, k.y * m
    ix, iy = np.floor(gx).astype(int), np.floor(gy).astype(int)
    fx, fy = gx - ix - .5, gy - iy - .5
    s = np.where((ix + iy) % 2 == 0, 1, -1)
    a, b = (fx + s * fy) / np.sqrt(2), (fx - s * fy) / np.sqrt(2)
    mm = k.tile * 1000 / m
    side = np.abs(b) * mm
    end = np.maximum(np.abs(a) * mm - 9.5, 0)
    far = np.hypot(side, end)                       # from the spine of the bar
    bar = 1 - smooth(1.6, 4.4, far)
    pack = smooth(.2, 1.6, k.noise(70) + .4 * k.noise(18))      # dust trodden up to the tops
    worn = np.clip(bar * (1 - .75 * pack) * smooth(-2.2, .2, k.noise(120, 90)), 0, 1)
    scrape = smooth(1.9, 3.0, k.warp(k.noise(130, .9, 1.2), 0, 8 * k.noise(120))) * bar
    top = np.clip(worn * .85 + .3 * scrape, 0, 1)
    grit = k.noise(2.2)
    c = np.exp(np.log(.030) * (1 - top) + np.log(.52) * top + .16 * grit * (1 - top) + .06 * grit)
    oil = smooth(.7, 1.7, k.noise(95)) * (1 - top)
    return dict(colour=c[..., None] * np.array([1.02, 1, .97]), base=.22, metal=smooth(.35, .75, top),
                rough=1.35 - .72 * top - .55 * oil + .05 * grit, height=1.4 * bar * (1 - .35 * pack) + .06 * grit * (1 - top), deep=2.5)


# New layers go last: the place in this file is the seed of the noise.
@layer(.8, 2048)
def storeBeech(k):
    """Beech, stained and varnished: close and quiet, no figure to speak of.
    What tells it are the rays, short dark spindles 1 to 4 mm long along the
    grain. The stain went in unevenly: soft darker drifts, seen on the chairs
    sold in 2012 and 2015."""
    rate = 150 * k.x + 5 * k.noise(130, 1500, 2.2)
    line = np.exp(-(((rate % 1) - .5) / .16) ** 2)
    fleck = k.pores(.075, 2.4, .45, .4 + 1.2 * smooth(-1.2, 1.4, k.noise(40, 220)))
    drift = k.noise(34, 130)
    d = -.035 * line - .30 * fleck + .055 * drift + .04 * k.noise(90, 600) + .022 * k.noise(1.4, 45)
    return dict(colour=rgb(d, (-.22, .03, .26)), rough=1 + .06 * fleck + .03 * k.noise(6, 60), height=-.008 * fleck)


@layer(1.2, 2048)
def storePlanished(k):
    """Planished sheet, the bright casing of the engine cylinders (Fig. 54): cold
    hammered and rolled to a dull mirror. What tells it is the light, which bends in
    slow swells as wide as a hand, drawn out up the sheet; close by, fine lines of the
    rolls and of the wiping rag, and thin clouds of blue oxide. v runs up the sheet."""
    swell = .12 * k.noise(260, 600, 2.6) + .004 * k.band(62, 90, .4)      # mm: a few tenths of a degree. More looks like cement
    roll = k.noise(.9, 130) * smooth(-.8, 1.4, k.noise(90, 260))
    rag = k.warp(k.noise(60, 1.1), 0, 14 * k.noise(150)) * smooth(.3, 1.7, k.noise(120, 90))
    oxide = np.tanh(k.noise(170, 1200))                                    # in long bands up the sheet, never in spots
    drop = smooth(3.0, 3.6, k.band(5, wide=.5))                            # dried spots of oil
    d = .004 * oxide + .008 * roll + .004 * rag - .03 * drop              # hardly a cloud: in Fig. 54 it is even
    return dict(colour=rgb(d, (.10, 0, -.12)), rough=1 - .02 * oxide + .04 * roll + .03 * rag + .15 * drop, height=swell + .0006 * roll)


@layer(.6, 2048)
def storeTurned(k):
    """Turned steel at work under oil: very fine rings of the tool, u round the work
    and v along it, and over them an even film of oil with a few thin runs along the
    work. Nothing as wide as a hand may stand in shine or height: clouds in the film
    and a swell of .3 mm made it mottled clay (lead, 25 December). The form of the
    work alone draws the light."""
    ring = k.band(420, .55, .4) + .4 * k.band(420, 1.6, .4)
    run = smooth(2.3, 3.3, k.band(3.2, 260, .45))                                  # oil creeping along it
    scratch = smooth(2.6, 3.8, k.warp(k.noise(.7, 60), 3 * k.noise(90)))
    d = .035 * ring - .22 * run + .06 * scratch
    return dict(colour=rgb(d, (.05, 0, -.10)), rough=1 + .07 * ring - .12 * run + .10 * scratch, height=.0016 * ring + .010 * k.blur(run, 1.2))


@layer(.9, 2048)
def storeHammered(k):
    """A forging, black-finished and oiled. Its colour is even: no scale, flake or pit may
    stand as a spot of colour, or it reads as granite (lead, 25 December). The marks of
    the hammer are shallow and a thumb wide, the skin has a fine tooth, and both are
    seen where the light glides over them, in relief and gloss alone."""
    mark = k.warp(k.noise(17, 13, 2.6), 3 * k.noise(30))
    tooth = k.band(1.5, wide=.4)
    d = .012 * k.noise(1.4) + .010 * k.noise(220, 260)
    return dict(colour=rgb(d, (-.05, 0, .06)), rough=1 + .035 * tooth + .030 * mark, height=.022 * mark + .0016 * tooth)


# The gloss paint of the engine castings: engine-columns. Sand under it, drowned but not gone.
def _cream(k):
    grain = k.blur(k.band(2.6, wide=.5), 1.1)
    swell = k.noise(48, 60, 2.2)
    peel = k.noise(7, 11, 2.4)
    drag = k.warp(k.band(5, 240, .45), 6 * k.noise(80, 200)) * smooth(-.6, 1.6, k.noise(90, 200))
    d = .030 * k.noise(150, 220) + .018 * k.noise(45, 100) + .010 * k.noise(14, 22) + .009 * grain + .008 * peel
    return d, .06 * grain + .09 * k.noise(40, 90) + .05 * drag, .020 * grain + .095 * swell + .012 * peel + .014 * drag


@layer(1.5, 2048)
def storeEnamel(k):
    """Several coats of oil gloss on cast iron, laid thick with a brush: the grain of
    the sand is rounded off, the soft swells of the mould show in the shine. Hands and
    cotton waste leave a dull film in patches; pits of the casting are filled, not gone."""
    d, r, h = _cream(k)
    spot = smooth(3.7, 4.3, k.band(2.4, wide=.4))     # oil thrown by the cranks, dried on
    film = smooth(.5, 2.4, k.noise(110, 190)) * (.7 + .3 * k.noise(9, 60))
    pit = k.blur(smooth(3.3, 4.0, k.band(7, wide=.35)), 1.6)
    # Paint that sagged as it was laid on, and thin runs of oil wiped off again: hardly there, all downward.
    run = smooth(1.5, 3.0, k.band(7, 900, .4)) * smooth(-.2, 1.4, k.noise(60, 260))
    return dict(colour=rgb(d - .30 * spot - .085 * film - .16 * pit - .10 * run, (-.10, .02, .35)), rough=1 + r + .16 * film - .10 * run, height=h - .10 * pit + .05 * run)


@layer(1.0, 2048)
def storeWeep(k):
    """The same paint in the metre below a joint or an oil box: v = 1 is the joint, and at
    v = 0 the paint is clean. Brown oil creeps out along the joint and comes down in
    threads, each running until it is spent; dust stays on it. `u` repeats, v must not."""
    d, r, h = _cream(k)
    n, down = k.n, (1 - k.y) * 1000                    # mm below the joint
    oil = np.zeros((n, n))
    for _ in range(38):
        x, long, wide = k.r.random(), 50 + 620 * k.r.random() ** 3.2, 1.3 + 3.6 * k.r.random() ** 2
        way = np.cumsum(k.r.standard_normal(n)); way = gaussian_filter(way - np.linspace(way[0], way[-1], n), 60, mode='wrap')
        way = way / max(1e-6, np.abs(way).max()) * 5 * k.r.random()       # mm to either side, by height
        off = np.abs((k.x - x - way[:, None] / 1000 + .5) % 1 - .5) * 1000
        t = np.clip(down / long, 0, 1.2)
        body = np.exp(-(off / (wide * (1.25 - .45 * t))) ** 2) * (1 - smooth(.55, 1.0, t)) * (.35 + .65 * k.r.random())
        bead = np.exp(-(off / wide) ** 2 - ((down - long * .95) / (wide * 3)) ** 2) * .22
        oil = np.maximum(oil, np.maximum(body * .8, bead))
    creep = (1 - smooth(0, 20 + 9 * np.clip(k.noise(60, 400), -1.6, 2), down)) * .60   # along the joint itself
    haze = np.exp(-down / 130) * .16 * smooth(-1.2, 1.6, k.noise(80, 200))
    a = np.clip(np.maximum(oil, creep) + haze, 0, 1) * smooth(0, 60, k.y * 1000)
    a = np.clip(a * (1 + .18 * k.noise(9, 40)), 0, 1)
    return dict(colour=rgb(d - .95 * a, (-.22, .03, .42)), rough=1 + r - .30 * a + .10 * a * k.noise(14), height=h + .030 * k.blur(oil, 1.2))


# Dark oil paint where a casting goes down into the floor plates: engine-bed.
@layer(1.0, 2048)
def storeBedFoot(k):
    """v = 1 is the edge the oil comes over, v = .544 the floor plates. Runs from above, and
    at the floor what boots, mops and dust leave there: a grey-brown film, ragged above,
    greasy and black in the corner itself. `u` repeats, v must not."""
    d, r, h = _cream(k)
    n, down, up = k.n, (1 - k.y) * 1000, (k.y - .544) * 1000          # mm below the edge, mm over the floor
    oil = np.zeros((n, n))
    for _ in range(22):
        x, long, wide = k.r.random(), 60 + 520 * k.r.random() ** 2.2, 1.4 + 4.2 * k.r.random() ** 2
        way = np.cumsum(k.r.standard_normal(n)); way = gaussian_filter(way - np.linspace(way[0], way[-1], n), 60, mode='wrap')
        way = way / max(1e-6, np.abs(way).max()) * 5 * k.r.random()
        off = np.abs((k.x - x - way[:, None] / 1000 + .5) % 1 - .5) * 1000
        t = np.clip(down / long, 0, 1.2)
        oil = np.maximum(oil, np.exp(-(off / (wide * (1.25 - .45 * t))) ** 2) * (1 - smooth(.6, 1.0, t)) * (.4 + .6 * k.r.random()))
    edge = 62 * np.exp(.38 * np.clip(k.noise(110, 700), -2, 2))
    film = np.exp(-np.maximum(up, 0) / edge) * (.62 + .13 * np.clip(k.noise(45, 16), -2, 2) + .07 * k.noise(5, 24))
    splash = smooth(2.7, 3.4, k.band(3.2, wide=.45)) * np.exp(-np.maximum(up, 0) / 90) * .5
    grease = 1 - smooth(0, 26, up + 6 * k.noise(70))
    dirt = np.clip(film + splash, 0, 1) * (1 - .8 * grease)
    c = rgb(d - .85 * oil - .45 * grease, (-.10, .02, .30)) * (1 + dirt[..., None] * np.array([.95, .72, .42]))
    return dict(colour=c, base=.48, rough=1 + r - .28 * oil - .20 * grease + .80 * dirt, height=h + .03 * k.blur(oil, 1.2) + .02 * dirt * k.noise(3))


# Last in the file on purpose: a layer's seed is its place in the row.
@layer(1.0, 2048)
def storeEnamelFoot(k):
    """The paint of storeEnamel in the metre over the flange of a foot: v = 0 is the flange, and at
    v = .9 it is clean. Oil and dust lie in the corner itself, a thin grey-brown film with a
    ragged edge stands a hand high, splashes over it. `u` repeats, v must not."""
    d, r, h = _cream(k)
    up = k.y * 1000
    # `up` runs along the hollow of the fillet: its deepest part is at 60 to 90 mm.
    corner = np.exp(-((up - 72 - 10 * np.clip(k.noise(90, 600), -2, 2)) / 34) ** 2) * np.clip(.62 + .22 * k.noise(60, 30), .15, 1)
    reach = 80 * np.exp(.40 * np.clip(k.noise(120, 700), -2, 2))
    film = np.exp(-np.maximum(up - 70, 0) / reach) * smooth(-40, 80, up) * np.clip(.34 + .13 * k.noise(40, 20) + .06 * k.noise(6, 24), 0, 1)
    splash = smooth(2.6, 3.4, k.band(3.4, wide=.45)) * np.exp(-up / 240) * .55
    a = np.clip(.40 * corner + film + splash, 0, 1) * (1 - smooth(700, 900, up))
    return dict(colour=rgb(d - .60 * a, (-.12, .02, .24)), rough=1 + r + .45 * film - .20 * corner, height=h + .02 * a * k.noise(3))


# --- writing -------------------------------------------------------------------------
def write(name, out, k, slopes):
    if 'raw' in out:
        Image.fromarray((np.clip(out['raw'], 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{name}.color.png')
        flat = np.zeros((k.n, k.n, 4), np.uint8)
        flat[...] = (128, 128, 255, 128)
        Image.fromarray(flat).save(f'{OUT}/{name}.normal.png')
        remember({name: [.5, .5, .5]})
        return dict(mean=[.5, .5, .5])
    c = out['colour']
    base = out.get('base', BASE)   # lower where a few bright places stand on black
    c = c / c.mean((0, 1)) * base
    for _ in range(4):   # what is cut off at the top is given back
        c = np.clip(c, 0, 1)
        c = c / c.mean((0, 1)) * base
    c = np.clip(c, 0, 1)
    r = out['rough'] / out['rough'].mean()
    h = np.broadcast_to(out['height'], (k.n, k.n)).astype(float)
    sx, sy = ((np.roll(h, -1, a) - np.roll(h, 1, a)) / (2 * k.mm) for a in (1, 0))
    nrm = np.dstack([-sx, -sy, np.ones_like(h)])
    nrm /= np.linalg.norm(nrm, axis=2, keepdims=True)
    # y runs up the tile here and down in the file.
    colour = np.dstack([c, np.clip(r * .5, 0, 1)])[::-1]
    Image.fromarray((colour * 255 + .5).astype(np.uint8)).save(f'{OUT}/{name}.color.png')
    if slopes:
        w = out.get('deep', 1)
        below = np.clip((k.blur(h, w * 1.2) - h) / w, 0, 1) + .6 * np.clip((k.blur(h, w * .4) - h) / w, 0, 1)
        occ = np.clip(1 - 2.2 * below, .15, 1)
        px = np.dstack([nrm[..., 0] * .5 + .5, nrm[..., 1] * .5 + .5, occ, np.clip(np.broadcast_to(out.get('metal', 0.), h.shape), 0, 1)])[::-1]
        tag = PngImagePlugin.PngInfo()
        tag.add_text('maps', 'occlusion metal')
        Image.fromarray((px * 255 + .5).astype(np.uint8)).save(f'{OUT}/{name}.normal.png', pnginfo=tag)
    else:
        px = np.dstack([nrm * .5 + .5, np.full_like(h, .5)])[::-1]
        Image.fromarray((px * 255 + .5).astype(np.uint8)).save(f'{OUT}/{name}.normal.png')
    mean = [float(v) for v in (np.round(c * 255) / 255).mean((0, 1))]
    remember({name: mean})
    lum = c @ [.2126, .7152, .0722]
    return dict(mean=[round(v, 4) for v in mean], swing=round(float(lum.std() / lum.mean()), 3), steep=round(float(np.degrees(np.arctan(np.hypot(sx, sy).std()))), 1))


if __name__ == '__main__':
    path = os.path.join(HERE, 'store.json')
    info = json.load(open(path)) if os.path.exists(path) else {}
    for i, (name, (draw, tile, n, slopes)) in enumerate(MAKERS.items()):
        if len(sys.argv) > 1 and name not in sys.argv[1:]:
            continue
        k = Kit(n, tile, 1912 + 7 * i)
        info[name] = dict(tile=tile, pixels=n, slopes=slopes, **write(name, draw(k), k, slopes))
        print(name, info[name], flush=True)
    # The commonest tone of the older drawings that keep their layer and take
    # their colour from the store: `*` names in store.mjs.
    ground = {}
    for name in OLD:
        p = f'{OUT}/{name}.color.png'
        if os.path.exists(p):
            c = np.asarray(Image.open(p).convert('RGB')).reshape(-1, 3) / 255
            # Mean of the lightest quarter: the face, not the grooves.
            g = c.mean(1); ground[name] = [round(float(v), 4) for v in c[g >= np.quantile(g, .75)].mean(0)]
    with open(os.path.join(HERE, 'store-ground.json'), 'w', newline='\n') as f:
        f.write('{\n' + ',\n'.join(f' {json.dumps(k)}: {json.dumps(v)}' for k, v in ground.items()) + '\n}\n')
    info = {k: info[k] for k in MAKERS if k in info}
    with open(path, 'w', newline='\n') as f:
        f.write('{\n' + ',\n'.join(f' {json.dumps(k)}: {json.dumps(v)}' for k, v in info.items()) + '\n}\n')
