"""Carved frieze of the boat-deck hall: the sheet, and _hall-frieze.json for the
.mjs. The form is that of beam-leaf-band, in _leafband.py.

    python fresh/ship/props/hall-frieze.py
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from _leafband import carving, ends_off, wood  # noqa: E402
from _relief import store  # noqa: E402

WIDE, TALL, DEEP = .45, .13, .025
MM = .6                       # to a pixel of the sheet: it hangs over head height
NEAR, FAR = 700, 130          # triangles
WALLS = 36                    # those of the two ends, which are left out
CALM = 3.4                    # mm of edge the mesh leaves to the drawn layer


def draw():
    c = carving(WIDE, TALL, DEEP)
    return {'band': (c.piece(c.mesh(NEAR + WALLS, calm=CALM), MM, wood(WIDE)), None)}


if __name__ == '__main__':
    c = carving(WIDE, TALL, DEEP)
    m, f = (ends_off(c.mesh(k + WALLS, calm=CALM, rim=r), WIDE) for k, r in ((NEAR, .4), (FAR, .9)))
    print(len(m['f']), len(f['f']), {k: round(v, 2) for k, v in m['error'].items()}, 'highest', round(c.deep, 1), c.report)
    with open(os.path.join(HERE, '_hall-frieze.json'), 'w') as o:
        json.dump(dict(size=[WIDE, TALL, DEEP], near=store(m), far=store(f, 1)), o, separators=(',', ':'))
