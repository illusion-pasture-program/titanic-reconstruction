"""Drawn piece of the net pocket: half the bag laid flat, a knotted net of white
cord, with what is seen through its holes painted dark. For the plain and the far
form; the near form has the cords themselves. Mesh 12.2 broad and 15.3 high, cord
about 3: H1728 set flat (crew/props/net-pocket.md)."""
from strokes import Sheet, dome, prof

COLS, ROWS, MX, MY = 13, 8, 12.2, 7.65      # columns of half the bag, half rows
CORD, HOLE = range(2)
# The cord is store/cotton-white. The hole is the mean of what the plate shows
# through it: the dark inside of the bag and, further, the silk of the wall.
MATS = [dict(colour=(.73, .70, .64), rough=.92), dict(colour=(.135, .112, .085), rough=.95)]


def draw():
    s = Sheet(COLS * MX, ROWS * MY, .6, over=3, mat=HOLE)
    at = lambda i, j: (i * MX / 2, ROWS * MY - j * MY)
    for j in range(ROWS):
        for i in range(-1, 2 * COLS + 2):
            if (i + j) % 2 == 0:
                for d in (-1, 1):
                    s.path([at(i, j), at(i + d, j + 1)], 1.9, dome(1.9, 1.7), mode='max', mat=CORD)
    for j in range(ROWS + 1):
        for i in range(-1, 2 * COLS + 2):
            if (i + j) % 2 == 0:
                s.disc(*at(i, j), 2.7, dome(2.7, 2.8), ry=2.4, mode='max', mat=CORD)
    return {'net': (s, MATS)}
