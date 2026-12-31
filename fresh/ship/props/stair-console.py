"""The carving of one scroll of the bracket as pictures: true slopes, hollows and
the grain of one block of oak, worked out from _stair-console.mjs by _carve.py.

props.py does not see when that file changes. Count this up with every change of
the form, or the ship keeps the old picture on the new carving. Form: 10
"""
from _carve import OAK, carved


def draw():
    return carved('stair-console', OAK)
