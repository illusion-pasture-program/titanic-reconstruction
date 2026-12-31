"""Sheets for all-photos.mjs: each pair is her photograph and ours from the same place, eight to a sheet."""
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw

Image.MAX_IMAGE_PIXELS = None
at = Path(sys.argv[1])
pairs = json.loads((at / 'pairs.json').read_text(encoding='utf-8'))
W, H, GAP, HEAD, EACH = 500, 400, 8, 16, 8


def cell(path):
    im = Image.open(path).convert('RGB')
    im.thumbnail((W, H), Image.LANCZOS)
    return im


for old in at.glob('sheet-*.jpg'):
    old.unlink()
for n in range(0, len(pairs), EACH):
    part = pairs[n:n + EACH]
    rows = (len(part) + 1) // 2
    sheet = Image.new('RGB', (4 * W + 3 * GAP, rows * (H + HEAD + GAP)))
    pen = ImageDraw.Draw(sheet)
    for i, p in enumerate(part):
        x, y = (i % 2) * 2 * (W + GAP), (i // 2) * (H + HEAD + GAP)
        pen.text((x + 2, y + 2), p['set'], fill=(255, 220, 0))
        sheet.paste(cell(p['file']), (x, y + HEAD))
        sheet.paste(cell(at / (p['set'] + '.png')), (x + W, y + HEAD))
    name = at / f'sheet-{n // EACH + 1:02d}.jpg'
    sheet.save(name, quality=90)
    print(name.as_posix(), ', '.join(p['set'] for p in part))
