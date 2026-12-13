"""Unscaled plan and elevation crops. Origins stay in full-sheet pixels."""
from pathlib import Path
from PIL import Image
import json

root = Path(__file__).resolve().parents[1]
sources = json.loads((root / 'data/evidence/plan-registration.json').read_text())['sources']
out = root / 'evidence/aft-stairs'
out.mkdir(exist_ok=True)
Image.MAX_IMAGE_PIXELS = None
windows = {}
for source, rows in {
    'plateIII': [
        ('aftGrand-A', 4270, 4872)
    ],
    'plateIV': [
        ('aftGrand-B', 4282, 1007),
        ('aftGrand-C', 4271, 2311),
        ('aftSecond-B', 2227, 1025),
        ('aftSecond-C', 2221, 2325),
        ('aftSecond-D', 2226, 3543),
        ('aftSecond-E', 2095, 4832)
    ],
    'naraProfile': [
        ('aftGrand-nara-a', 5294, 6489),
        ('aftGrand-nara-b', 5282, 8081),
        ('aftGrand-nara-c', 5280, 9653),
        ('aftGrand-profile', 5290, 3015),
        ('aftSecond-nara-b', 3106, 8071),
        ('aftSecond-nara-c', 3112, 9636),
        ('aftSecond-profile', 3100, 3220)
    ],
    'plateV': [
        ('aftSecond-F', 1932, 1051)
    ]
}.items():
    with Image.open(sources[source]) as plate:
        for key, x, y in rows:
            w, h = 330, (390 if key == 'aftSecond-profile' else 250)
            windows[key] = [x-w, y-h]
            plate.crop((x-w, y-h, x+w, y+h)).save(out / (key+'.png'))
(out / 'windows.json').write_text(json.dumps(windows, indent=2)+'\n')
