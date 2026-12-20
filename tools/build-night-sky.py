"""Rebuild the 1912 apparent positions. Run with Python, ephem 4.2.1, numpy and HYG v4.1."""
import csv
import json
import math
from pathlib import Path
import sys

import ephem
import numpy as np

# Ship's 23:40 through 02:18. Longitudes positive east, angles in radians.
observer = ephem.Observer()
observer.lat, observer.lon = '41:43:30', '-49:57:48'
observer.pressure = 0  # apply refraction only after rotating into the horizon frame
observer.elevation = 15
start = ephem.Date('1912/4/15 02:38')
seconds = 9480


def apparent(body, t):
    observer.date = start + t / 86400
    body.compute(observer)
    return [round(float(body.ra), 7), round(float(body.dec), 7)]


observer.date = start
data = dict(
    source="Adapted from David Nash / Astronexus, HYG v4.1, https://github.com/astronexus/HYG-Database/tree/main/hyg/CURRENT",
    license="CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/",
    epoch=str(start), seconds=seconds, latitude=float(observer.lat), longitude=float(observer.lon),
    sidereal=float(observer.sidereal_time()), stars=[], named={}, planets={},
)
width, height = 128, 64
faint = np.zeros((height, width))
with Path(sys.argv[1]).open(encoding='utf8', newline='') as stream:
    for row in csv.DictReader(stream):
        if row["id"] == "0" or float(row["mag"]) > 8.5:
            continue
        star = ephem.FixedBody()
        star._epoch = ephem.J2000
        star._ra, star._dec = float(row['rarad']), float(row['decrad'])
        star._pmra, star._pmdec = float(row['pmra'] or 0), float(row['pmdec'] or 0)
        if float(row["mag"]) > 6.5:
            ra, dec = apparent(star, seconds/2)
            x = int(width * ra / (2*math.pi)) % width
            y = int(height * (dec/math.pi + .5))
            faint[y, x] += 10**(-.4*(float(row["mag"])-6.5))
            continue
        if row['proper'] in ('Polaris', 'Vega', 'Arcturus', 'Capella', 'Sirius'):
            data['named'][row['proper']] = len(data['stars'])
        data['stars'].append(apparent(star, seconds/2) + [float(row['mag']), float(row['ci'] or .6)])

# A faint, diffuse stellar background. Convolve on the unit sphere so
# the RA seam and the equatorial poles do not appear as bright lines.
y, x = np.indices(faint.shape)
ra, dec = (x+.5)*2*math.pi/width, ((y+.5)/height-.5)*math.pi
unit = np.stack([np.cos(ra)*np.cos(dec), np.sin(ra)*np.cos(dec), np.sin(dec)], axis=-1).reshape(-1, 3)
sigma = math.radians(2.8)
density = np.concatenate([np.exp((block @ unit.T-1)/sigma**2) @ faint.ravel()
                          for block in np.split(unit, 32)])
data["background"] = dict(width=width, height=height,
                          pixels=np.rint(255*density/density.max()).astype(int).tolist())

for body, bv in [(ephem.Mercury(), .9), (ephem.Venus(), .82), (ephem.Mars(), 1.36),
                 (ephem.Jupiter(), .83), (ephem.Saturn(), 1.04)]:
    data['planets'][body.name] = apparent(body, 0) + [round(body.mag, 2), bv] + apparent(body, seconds)

# Check the whole interval, including a possible culmination between endpoints.
for body in (ephem.Sun(), ephem.Moon()):
    altitudes = []
    for t in range(0, seconds+1, 60):
        apparent(body, t)
        altitudes.append(math.degrees(body.alt))
    print(body.name, min(altitudes), max(altitudes))
    assert max(altitudes) < -18
print(len(data['stars']), 'stars')
path = Path(__file__).resolve().parents[1] / 'data/evidence/atlantic-sky-1912.json'
path.write_text(json.dumps(data, separators=(',', ':')) + '\n', encoding='utf8')
