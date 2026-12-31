"""Drawn pieces of the side chair: the trellis silk of the set and its gimp. Both repeat."""
from _trellis_b58 import SILK, fringe_gimp, trellis


def draw():
    pale, tie = dict(colour=(.560, .430, .275), rough=.60), dict(colour=(.250, .175, .095), rough=.60)
    return {'cloth': (trellis(), SILK), 'gimp': (fringe_gimp(), [pale, tie])}
