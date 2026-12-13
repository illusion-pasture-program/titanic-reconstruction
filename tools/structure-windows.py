"""Unscaled plan and elevation crops. Origins stay in full-sheet pixels."""
from pathlib import Path
from PIL import Image
import json

root = Path(__file__).resolve().parents[1]
sources = json.loads((root / 'data/evidence/plan-registration.json').read_text())['sources']
out = root / 'evidence/structures'
out.mkdir(exist_ok=True)
Image.MAX_IMAGE_PIXELS = None
windows = {}
for source, rows in {
    'plateIV': [
        ('f-B', 9450, 650, 690, 650),
        ('f-C', 8500, 1840, 1610, 880),
        ('f-D', 8500, 3050, 1600, 880),
        ('f-E', 8320, 4360, 1600, 880),
        ('a-B', 1320, 490, 1590, 1060),
        ('a-C', 1240, 1770, 1680, 1100),
        ('a-D', 1240, 3000, 1720, 1080),
        ('a-E', 1130, 4310, 1730, 1020),
    ],
    'plateV': [
        ('f-F', 8240, 560, 1580, 860),
        ('f-G', 8240, 1900, 1570, 800),
        ('f-orlop', 8200, 3220, 1550, 720),
        ('f-lowerOrlop', 9000, 4020, 810, 500),
        ('a-F', 930, 560, 1670, 980),
        ('a-G', 920, 1820, 1710, 1020),
        ('a-orlop', 545, 3160, 2270, 900),
        ('a-tankTop', 300, 4360, 2680, 1160),
    ],
    'naraProfile': [
        ('f-nara-b', 10700, 7720, 820, 720),
        ('f-nara-c', 9790, 9190, 1780, 990),
        ('f-profile', 9780, 2740, 1790, 1300),
        ('a-nara-b', 2110, 7490, 1770, 1140),
        ('a-nara-c', 2060, 9060, 1790, 1140),
        ('a-profile', 1470, 2780, 2540, 1220),
    ],
    'plateIII': [
        ('a-profileIII', 740, 1810, 2380, 1130),
        ('f-profileIII', 8450, 1740, 1730, 1180),
    ],
}.items():
    with Image.open(sources[source]) as plate:
        for key, x, y, w, h in rows:
            windows[key] = [x, y]
            plate.crop((x, y, x+w, y+h)).save(out / (key+'.png'))
(out / 'windows.json').write_text(json.dumps(windows, indent=2)+'\n')
