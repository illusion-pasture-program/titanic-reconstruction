"""Reduce the public-domain Natural Earth 1:110m physical outline for a small wall map.
Uses the local naturalearth_lowres shapefile supplied as a pyogrio test fixture.
Rebuild optional, no runtime dependencies. Only coastlines, no political boundaries.
"""
from pathlib import Path
import json
import pyogrio
from pyogrio.raw import read
from shapely import from_wkb, union_all, make_valid

path = Path(pyogrio.__file__).parent / 'tests/fixtures/naturalearth_lowres/naturalearth_lowres.shp'
assert pyogrio.read_info(path)['crs'] == 'EPSG:4326'
shapes = read(path, columns=[])[2]
coast = union_all(make_valid(from_wkb(shapes))).simplify(.42)
rings = []
for poly in coast.geoms:
    if poly.geom_type != "Polygon" or poly.area < 1.5:
        continue
    rings.append([[round(x, 2), round(y, 2)] for x, y in poly.exterior.coords])
assert len(rings) > 30
dst = Path(__file__).resolve().parents[1] / "data/evidence/chart-coast.json"
dst.write_text(json.dumps({"source": "Natural Earth 1:110m via pyogrio naturalearth_lowres, dissolved and simplified. Public domain.", "rings": rings}, separators=(",", ":")) + "\n",encoding="utf-8")
print(len(rings), dst.stat().st_size)
