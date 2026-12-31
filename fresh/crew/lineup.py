"""Lays the three pictures of a line-up one below the other. Called by lineup.mjs."""
import os
import sys
from PIL import Image, ImageDraw, ImageFont

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../out')
tag, names = sys.argv[1], sys.argv[2:]
pics = [Image.open(f'{OUT}/lineup-{tag}-{l}.png').convert('RGB') for l in ('lamp', 'day', 'white')]
W, H = pics[0].size
out = Image.new('RGB', (W, 34 + 3 * (H + 6)), (30, 30, 30))
d = ImageDraw.Draw(out)
d.text((8, 6), 'From the left: ' + ', '.join(names) + '. Lamp, daylight, white light', font=ImageFont.truetype('segoeui.ttf', 18), fill='white')
for i, p in enumerate(pics):
    out.paste(p, (0, 34 + i * (H + 6)))
path = os.path.normpath(f'{OUT}/props/lineup-{tag}.jpg')
out.save(path, quality=92)
print(path)
