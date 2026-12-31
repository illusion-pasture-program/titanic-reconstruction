"""The two brass name plates of the boiler room telegraph, engraved and filled
with black. Words, places and sizes: The Shipbuilder 1911, Fig. 69, the right
hand instrument. The letters are drawn by hand from its plain block capitals.
Colour and gloss are the store's brass-dull and ink-black."""
import math

from strokes import Sheet, prof

MATS = [dict(colour=(.40, .29, .14), rough=.52, metal=1), dict(colour=(.022, .021, .020), rough=.6, metal=0)]


def arc(x, y, r, s, a, b, n=9):
    """Part of an oval, from angle a to b in degrees."""
    return [(x + r * math.cos(math.radians(a + (b - a) * i / (n - 1))), y + s * math.sin(math.radians(a + (b - a) * i / (n - 1)))) for i in range(n)]


# Block capitals on a height of 1: width, and the strokes.
F = {
    'A': (.70, [[(0, 0), (.35, 1), (.70, 0)], [(.12, .33), (.58, .33)]]),
    'B': (.60, [[(.34, .54), (0, .54), (0, 1), (.32, 1)] + arc(.32, .77, .23, .23, 90, -90), [(0, .54), (0, 0), (.34, 0)] + arc(.34, .27, .26, .27, -90, 90)]),
    'D': (.64, [[(0, 0), (0, 1), (.26, 1)] + arc(.26, .5, .38, .5, 90, -90, 13) + [(0, 0)]]),
    'E': (.52, [[(.52, 1), (0, 1), (0, 0), (.52, 0)], [(0, .52), (.44, .52)]]),
    'G': (.68, [arc(.35, .5, .35, .5, 48, 320, 17) + [(.66, .20), (.66, .46), (.40, .46)]]),
    'H': (.62, [[(0, 0), (0, 1)], [(.62, 0), (.62, 1)], [(0, .52), (.62, .52)]]),
    'I': (.0, [[(0, 0), (0, 1)]]),
    'L': (.50, [[(0, 1), (0, 0), (.50, 0)]]),
    'M': (.76, [[(0, 0), (0, 1), (.38, .16), (.76, 1), (.76, 0)]]),
    'N': (.64, [[(0, 0), (0, 1), (.64, 0), (.64, 1)]]),
    'O': (.72, [arc(.36, .5, .36, .5, 0, 360, 25)]),
    'P': (.58, [[(0, 0), (0, 1), (.32, 1)] + arc(.32, .74, .26, .26, 90, -90) + [(0, .48)]]),
    'R': (.60, [[(0, 0), (0, 1), (.33, 1)] + arc(.33, .75, .25, .25, 90, -90) + [(0, .50)], [(.33, .50), (.60, 0)]]),
    'S': (.58, [arc(.29, .755, .26, .245, 35, 270, 13)[:-1] + arc(.29, .265, .28, .265, 90, -145, 13)]),
    'T': (.60, [[(0, 1), (.60, 1)], [(.30, 1), (.30, 0)]]),
    'V': (.68, [[(0, 1), (.34, 0), (.68, 1)]]),
    '&': (.70, [[(.70, 0), (.17, .66)] + arc(.31, .79, .19, .20, 215, -30, 11) + [(.12, .44)] + arc(.26, .24, .25, .24, 130, 350, 11) + [(.68, .40)]]),
    ' ': (.30, []),
}


def text(s, words, x, y, h, w, r, gap=.27):
    """A line with its middle at x, `w` wide in all: the gaps make it so."""
    own = sum(F[c][0] for c in words) * h
    g = (w - own) / (len(words) - 1)
    u = x - w / 2
    for c in words:
        for line in F[c][1]:
            s.path([(u + a * h, y + b * h) for a, b in line], r, prof(('line', .22, -.35), ('flat', .5, 0)), mode='min', level=0, mat=1)
        u += F[c][0] * h + g


def plate(w, h):
    s = Sheet(w, h, .4)
    s.H += .012 * s.noise(60, .8)          # drawn along with emery when it was new
    s.rect(0, 0, w, h, prof(('ovolo', .7, .6), ('flat', 1, 0)), level=0)
    s.H -= .6
    return s


def used(s):
    s.mottle(.10, 22).soil(.55, reach=2, streak=0)
    return s


def draw():
    a = plate(220, 20.4)
    text(a, 'BOILER ROOM TELEGRAPHS', 110, 5.1, 10.2, 209, .85)
    b = plate(128, 21.4)
    text(b, 'EVERSHED & VIGNOLES LD', 64, 12.1, 5.6, 118, .5)
    text(b, 'LONDON', 64, 3.6, 5.0, 31, .48)
    return {'title': (used(a), MATS), 'maker': (used(b), MATS)}
