"""Lays the pictures of tour.mjs on sheets, two in a row, each with its name.

    python fresh/crew/look/tour.py <prefix->
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parents[2] / 'out'
W, H, GAP, LINE = 1200, 675, 16, 44


def font(size):
    try:
        return ImageFont.truetype('segoeui.ttf', size)
    except OSError:
        return ImageFont.load_default()


for s in json.load(open(OUT / f'{sys.argv[1]}sheets.json', encoding='utf8')):
    cells = [(f, t) for f, t in s['cells'] if (OUT / f).exists()]
    if not cells:
        continue
    rows = (len(cells) + 1) // 2
    page = Image.new('RGB', (2 * W + 3 * GAP, 70 + rows * (H + LINE + GAP)), (18, 18, 20))
    d = ImageDraw.Draw(page)
    d.text((GAP, 14), s['title'], font=font(34), fill=(240, 236, 226))
    for i, (f, t) in enumerate(cells):
        x, y = GAP + (i % 2) * (W + GAP), 70 + (i // 2) * (H + LINE + GAP)
        page.paste(Image.open(OUT / f).convert('RGB').resize((W, H), Image.LANCZOS), (x, y))
        d.text((x + 4, y + H + 6), t, font=font(24), fill=(200, 196, 186))
    path = OUT / 'stage3' / f"{s['name']}.jpg"
    page.save(path, quality=88)
    print(path.name, f'{len(cells)} pictures')
