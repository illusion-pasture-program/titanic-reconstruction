"""Two tours side by side: what changed between two states of the ship.

  python fresh/crew/look/before.py tour-old- tour-new- <out name> broadside-day=Title [view-hour=Title ...]

Writes fresh/out/stage3/<out name>.jpg. A picture that one tour lacks is named and left out.
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

out = Path(__file__).resolve().parents[3] / 'fresh/out'
old, new, name, *views = sys.argv[1:]
W, H, G, T = 1100, 619, 10, 40
font = ImageFont.truetype('segoeui.ttf', 24)
rows = []
for v in views:
    key, _, title = v.partition('=')
    pair = [out / f'{p}{key}.png' for p in (old, new)]
    lost = [p.name for p in pair if not p.exists()]
    if lost:
        print('missing:', *lost)
        continue
    rows.append((title or key, pair))
sheet = Image.new('RGB', (W * 2 + G * 3, len(rows) * (H + T + G)), (17, 17, 20))
draw = ImageDraw.Draw(sheet)
for r, (title, pair) in enumerate(rows):
    y = r * (H + T + G)
    for c, p in enumerate(pair):
        x = G + c * (W + G)
        draw.text((x + 2, y + 4), f'{title}: {("before", "now")[c]}', fill=(225, 225, 215), font=font)
        sheet.paste(Image.open(p).convert('RGB').resize((W, H), Image.LANCZOS), (x, y + T))
sheet.save(out / f'stage3/{name}.jpg', quality=90)
print(out / f'stage3/{name}.jpg')
