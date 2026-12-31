"""The painted figures of the boats, 0 to 9. Their form is inferred."""
from lifeboat import MATS, digits


def draw():
    return {'digits': (digits(), MATS)}
