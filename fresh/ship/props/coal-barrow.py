"""Three drawn pieces of the coal barrow: the outside of its tray, the inside,
and the broken face of a lump of coal.

Both sides of the tray are the same piece, mirrored about the middle of the
lip and of the back: x = 0 is the middle of the lip, x = LONG the middle of the
back; y = 0 the floor of the tray, y = 400 the rim. The .mjs lays it round.

Every mark has its cause. Coal slides forward over the lip, so the front plate
is scoured in lines up and down, brightest at the lip; shovels strike the rim;
dust packs into the lowest corner, where nothing slides. Outside, the plate is
rubbed by men and by coal falling past it, and is paler than the black bunker
behind it: so it stands in the stokehold of Aquitania (plate 58). How the marks
lie is inferred. Colours are those of the store: tread-bright, iron-sooted,
steel-worn, coal-dust, iron-scorched."""
import numpy as np

from strokes import Sheet, blur

LONG, TALL = 1444, 400
SIDE = (266, 1144)        # where the side begins and ends along the piece
PLATE, SOOT, STEEL, DUST, SCORCH = range(5)
MATS = [dict(colour=(.062, .060, .057), rough=.60, metal=0), dict(colour=(.036, .0345, .033), rough=.74, metal=0),
        dict(colour=(.29, .28, .265), rough=.44, metal=1), dict(colour=(.030, .029, .028), rough=.95, metal=0),
        dict(colour=(.055, .049, .044), rough=.76, metal=0)]
COAL = [dict(colour=(.027, .0265, .026), rough=.46, metal=0), dict(colour=(.031, .030, .029), rough=.55, metal=0), dict(colour=(.036, .0345, .033), rough=.75, metal=0)]


def step(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def field(s):
    Y, X = np.mgrid[0:s.H.shape[0], 0:s.H.shape[1]]
    return (X + .5) * s.px, s.h - (Y + .5) * s.px


def dents(s, seed, n, inward):
    """Blows of coal and of door frames: shallow, broad, all to one side."""
    rng, (x, y) = np.random.default_rng(seed), field(s)
    for _ in range(n):
        a, b, r = rng.uniform(0, s.w), rng.uniform(40, 360), rng.uniform(22, 60)
        d = np.hypot((x - a) / rng.uniform(.8, 1.5), y - b) / r
        s.H += inward * r * .05 * np.exp(-d * d * 1.6)


def outside():
    s = Sheet(LONG, TALL, 2.4)
    x, y = field(s)
    fine, mid, wide = s.noise(6, octaves=2), s.noise(34, octaves=3), s.noise(170, octaves=3)
    down, level = s.noise(7, 120, octaves=2), s.noise(46, 16, octaves=3)
    s.H += .10 * s.noise(8, octaves=2)
    dents(s, 5, 13, -1)
    # Rivets of the side to the turned edges of front and back plate.
    for x0 in (SIDE[0] + 17, SIDE[1] - 17):
        for y0 in range(30, 360, 46):
            s.rivet(x0, y0, r=6, mat=PLATE)
    # Soot low down and under the rim, where no sleeve and no coal rubs.
    soot = .75 * step(110, 0, y) + .42 * step(300, 366, y) + .30 * step(240, 60, x)
    s.M[soot + .20 * down > .60 + .14 * mid + .34 * fine] = SOOT
    s.M[(.30 + .20 * wide + .16 * down > .52 + .10 * mid + .34 * fine) & (y < 340)] = SCORCH
    # Rubbed through along the belly of the side and at the corners.
    rub = .16 * np.exp(-((y - 235) / 75) ** 2) + .62 * np.exp(-((x - SIDE[0]) / 12) ** 2) + .55 * np.exp(-((x - SIDE[1]) / 16) ** 2)
    s.M[rub + .20 * level > .74 + .10 * mid + .34 * fine] = STEEL
    s.tone *= (1 + .5 * np.clip(rub, 0, .5)).astype(np.float32)
    # The band round the rim: worn bright at the lip, less and less toward the back.
    band, bright = y > 368, .80 - .52 * step(120, 700, x) + .5 * step(385, 398, y)
    s.M[band] = PLATE
    s.M[band & (bright + .3 * level > .56 + .20 * mid + .45 * fine)] = STEEL
    s.tone *= np.clip(1 + .16 * wide + .12 * mid + .10 * down, .5, 1.5).astype(np.float32)
    return s, MATS


def inside():
    s = Sheet(LONG, TALL, 2.4, seed=1909)
    x, y = field(s)
    fine, mid, wide = s.noise(6, octaves=2), s.noise(34, octaves=3), s.noise(170, octaves=3)
    score = s.noise(4, 170, octaves=2)
    s.H += .08 * s.noise(8, octaves=2) + .10 * score * step(330, 200, x)
    dents(s, 8, 15, 1)
    # Bright by sliding: all of the lip, half of the front, a third of the sides.
    slid = .82 * step(330, 150, x) * (.55 + .45 * step(40, 330, y)) + .34 * step(120, 330, y)
    s.M[:] = PLATE
    s.M[slid + .40 * score > .58 + .12 * mid + .30 * fine] = STEEL
    dust = step(120, 10, y) * .8 + .6 * np.exp(-((x - SIDE[0]) / 22) ** 2) * step(300, 60, y) + .6 * np.exp(-((x - SIDE[1]) / 40) ** 2)
    s.M[dust > .52 + .16 * mid + .34 * fine] = DUST
    s.tone *= np.clip(1 + .18 * wide + .16 * mid + .14 * score, .45, 1.5).astype(np.float32)
    return s, MATS


def coal():
    """A broken face: bright and dull bands along the bed, small steps where it
    parted across them, dust in the hollows."""
    s = Sheet(240, 240, 1.6)
    x, y = field(s)
    bed, cross, mid, fine = s.noise(75, 11, octaves=3), s.noise(16, 48, octaves=2), s.noise(30, octaves=3), s.noise(5, octaves=2)
    # Hollows of the break, as broad shells, and the thin steps of the bed.
    s.H += 1.1 * np.abs(mid) + .5 * bed + .35 * cross + .20 * fine
    s.H += .45 * step(-.04, .04, np.sin((y + 5 * mid + 3 * cross) / 5.2) - .55)
    s.H = blur(s.H.astype(np.float32), .6)
    s.M[.40 * bed + .25 * mid + .8 * fine > -.05] = 1
    s.M[mid + .6 * fine > .62] = 2
    s.tone *= np.clip(1 + .10 * bed + .14 * mid + .10 * fine, .5, 1.6).astype(np.float32)
    return s, COAL


def draw():
    return {'out': outside(), 'in': inside(), 'coal': coal()}
