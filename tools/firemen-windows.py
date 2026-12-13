"""Unscaled plan and elevation crops. Origins stay in full-sheet pixels."""
from pathlib import Path
from PIL import Image
import json

root = Path(__file__).resolve().parents[1]
sources = json.loads((root / 'data/evidence/plan-registration.json').read_text())['sources']
out = root / 'evidence/firemen'
out.mkdir(exist_ok=True)
Image.MAX_IMAGE_PIXELS = None
windows = {}
for source, rows in {
    'plateIV': [('D', 9200, 3190, 780, 570), ('E', 9050, 4520, 760, 550)],
    'plateV': [('F', 8980, 720, 720, 545), ('G', 8950, 2030, 740, 545),
               ('orlop', 8950, 3310, 720, 540), ('lowerOrlop', 8940, 4040, 720, 450),
               ('tankTop', 7500, 4410, 2170, 990)],
    'plateIII': [('profileIII', 8120, 1990, 1910, 1030)],
    'naraProfile': [('profile', 9270, 2920, 2100, 1130)]
}.items():
    with Image.open(sources[source]) as plate:
        for key, x, y, w, h in rows:
            windows[key] = [x, y]
            plate.crop((x, y, x+w, y+h)).save(out / (key+'.png'))
(out / 'windows.json').write_text(json.dumps(windows, indent=2)+'\n')
