"""The oak surround of the clock: what is drawn on its carving, and not built.

Slopes, hollows and heights that the triangles leave out, worked out by
crew/props/clock-surround/scripts/relief.py (maps -> surface -> _clock-surround.bin and
_clock-surround.npz), one sheet to each piece in each of its three forms, and the wood of
the clock laid on them (_clock_wood.py). Raise ROUND by one when the .npz is made anew:
the bench keeps a drawing until this file changes.
"""
ROUND = 6

import os

import cv2
import numpy as np

from _clock_wood import Made, wood

HERE = os.path.dirname(os.path.abspath(__file__))
SHEET = {'near': 1.05, 'plain': 1.9, 'far': 3.8}       # relief.py's, mm to a pixel
UNIT = {'near': .4, 'plain': .9, 'far': 2.6}
ALONG = ('lunette', 'griffins', 'garland', 'spandrel-l', 'spandrel-r')      # planks laid across; the others stand


def draw():
    f, out = np.load(HERE + '/_clock-surround.npz'), {}
    for k in f.files:
        if not k.endswith('/n'):
            continue
        name = k[:-2]
        piece, form = name.split('/')
        unit = piece.startswith('unit-')
        n = f[k] / 127.
        n = np.dstack([n, np.sqrt(np.maximum(1 - (n ** 2).sum(2), .0144))])
        o, z, m = f[name + '/o'] / 255., f[name + '/z'] / 2., f[name + '/m'] / 255.
        px = (UNIT if unit else SHEET)[form]
        h, w = o.shape
        y, x = np.indices((h, w))
        # Against the plain arch, in H1577 (out/maker-clock/tones.py): round field .60, capitals
        # .49, but griffins .18, drops .29, corners .49. All stained alike, ours gave the first
        # two .45 and .37 and the others more than hers; so these two are left lighter.
        bare = unit or piece.startswith(('lunette', 'capital'))
        c, r = wood((x + .5) * px, (h - y - .5) * px, z, o if unit else o * m + np.clip(o, .02, 1) ** (.15 if bare else .35) * (1 - m), px, turn=piece in ALONG or unit, figure=.25 if unit else .5, deep=.78 if bare else .6)
        # The baked light knows what the mesh knows. On the carving this channel holds the
        # fine hollows and half of the broad ones, which the mirrored room would light
        # otherwise (#1677); on the board, whose points keep clear of the leaves, all.
        fine = np.clip(o / np.maximum(cv2.GaussianBlur(np.float32(o), (0, 0), max(.6, 5 / px)), .05), .4, 1) * np.clip(o, .02, 1) ** (.2 if bare else .4)
        # In the plate the open board of the round field is as light as the frame (.5 of
        # white): only the strip along a leaf is dark, not the whole of it.
        occ = fine * m + np.clip(o, .02, 1) ** (.25 if bare else .5) * (1 - m)
        out[name.replace('/', '-')] = (Made(px, colour=c, normal=n, rough=r, metal=np.zeros((h, w)), occ=occ), None)
    return out
