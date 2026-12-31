"""Drawn pieces of the armchair: its cover and its gimp. Both repeat."""
from _cloth_b58 import BRAID, CLOTH, braid, trellis


def draw():
    return {'cloth': (trellis(), CLOTH), 'gimp': (braid(), BRAID)}
