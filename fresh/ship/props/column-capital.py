"""The carving of the hall columns' capitals as pictures: true slopes, hollows and
the grain of one block of oak, worked out from _column-capital.mjs by _carve.py.
Each order by itself: they stand in the same place and would darken each other."""
from _carve import OAK, carved


def draw():
    return {**carved('capital-corinthian', OAK), **carved('capital-ionic', OAK), **carved('capital-square', OAK)}
