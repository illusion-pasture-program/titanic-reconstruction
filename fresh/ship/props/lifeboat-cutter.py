"""The drawn pieces of the emergency cutter: those of the 30 ft boat, without the
round plate, whose words would be another boat's."""
from lifeboat import MATS, flag, hull, named


def draw():
    return {'hull': (hull(), MATS), 'name': (named('S.S. TITANIC'), MATS), 'port': (named('LIVERPOOL'), MATS), 'flag': (flag(), MATS)}
