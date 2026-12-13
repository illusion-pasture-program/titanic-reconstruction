# Cuts every find of tools/find-stairs.py out of its plan and lays them out on
# one sheet per deck, each with its number, for looking at.
#
#   python tools/stair-sheets.py <folder to write the sheets to> [deck ...]

import json
import sys
from pathlib import Path
from PIL import Image, ImageDraw

Image.MAX_IMAGE_PIXELS = None
ROOT = Path(__file__).resolve().parent.parent
INDEX = json.loads((ROOT / 'evidence/plans/index.json').read_text())
FINDS = json.loads((ROOT / 'data/evidence/stair-finds.json').read_text())['finds']
PX, X0, YTOP = INDEX['pxPerM'], INDEX['x0'], INDEX['yTop']
CELL, COLS, MARGIN = 300, 6, 2.0

out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
for deck in sys.argv[2:] or FINDS:
    finds = FINDS[deck]
    if not finds:
        continue
    plan = Image.open(ROOT / 'evidence/plans' / INDEX['plans'][deck]['file']).convert('RGB')
    sheet = Image.new('RGB', (CELL * COLS, CELL * ((len(finds) + COLS - 1) // COLS)), 'white')
    for k, f in enumerate(finds):
        cx, cy = (f['x0'] + f['x1']) / 2, (f['y0'] + f['y1']) / 2
        half = max(f['x1'] - f['x0'], f['y1'] - f['y0']) / 2 + MARGIN
        box = [int((cx - half - X0) * PX), int((YTOP - cy - half) * PX), int((cx + half - X0) * PX), int((YTOP - cy + half) * PX)]
        cell = plan.crop(box).resize((CELL, CELL), Image.LANCZOS)
        d = ImageDraw.Draw(cell)
        s = CELL / (2 * half)
        d.rectangle([(f['x0'] - cx + half) * s - 3, (cy + half - f['y1']) * s - 3, (f['x1'] - cx + half) * s + 3, (cy + half - f['y0']) * s + 3], outline=(255, 0, 0))
        d.rectangle([0, 0, CELL - 1, CELL - 1], outline=(0, 0, 0))
        d.rectangle([0, 0, 150, 13], fill=(255, 255, 160))
        d.text((3, 1), f"{f['id']}  x{cx:.0f} y{cy:+.0f}  {2 * half:.0f}m", fill=(0, 0, 0))
        sheet.paste(cell, ((k % COLS) * CELL, (k // COLS) * CELL))
    sheet.save(out / f'{deck}.png')
    print(deck, sheet.size)
