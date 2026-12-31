"""Carved garland under the hand rails: the two sheets, and _rail-leaf-band.json for
the .mjs.

    python fresh/ship/props/rail-leaf-band.py

The form is a sculpture, _garland.py: every leaf, berry and ribbon by itself, laid
out by measure after Rau's level and his raking rail. An earlier one was cut from a
height and a normal map of the raking rail (folder rail-leaf-band/): it kept the
outlines, but took his shading for height, and leaves became flat wood with cracks.
"""
import json
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from _garland import Garland, LONG, TALL  # noqa: E402
from _relief import Carving, blur, oak, store, unit  # noqa: E402

MM = .3                       # to a pixel of the sheet: the hand passes just over it


class Carved(Carving):
    """What _relief.py needs to know to draw a sheet, from the sculpture."""

    def __init__(self, which):
        self.g = Garland(which)
        self.w, self.h, self.px = LONG, TALL, self.g.px
        self.n, self.z = self.g.shown()
        self.shape, self.mask = self.z.shape, np.ones(self.z.shape, bool)

    def hollows(self, reach=14., ways=16):
        # A groove is cut in under the leaf's edge, which a field of heights cannot
        # hold. So less light reaches it than the field says. Judged by Rau's lines
        # and by the holes of H1576, which are black in full light.
        return super().hollows(reach, ways) ** 2.2

    def shown(self, s=0.):
        return unit(blur(np.float32(self.n), s / self.px)) if s > 0 else self.n


def wood(x, y):
    """Grain along the rail, mirrored about the middle so that it runs on."""
    return oak(turn=True)(np.minimum(x, LONG - x), y)


def draw():
    out = {}
    for which in ('level', 'raking'):
        c = Carved(which)
        out[which] = (c.piece(c.g.mesh('near'), MM, wood), None)
    return out


if __name__ == '__main__':
    form = dict(size=[LONG / 1000, TALL / 1000])
    for which in ('level', 'raking'):
        g = Garland(which); form[which] = {}
        for f in ('near', 'middle', 'far'):
            m = g.mesh(f); form[which][f] = store(m)
            print(which, f, len(m['f']), 'triangles to a face, highest', m['v'][:, 2].max().round(1), 'mm from the middle of the rail')
    with open(os.path.join(HERE, '_rail-leaf-band.json'), 'w') as o:
        json.dump(form, o, separators=(',', ':'))
