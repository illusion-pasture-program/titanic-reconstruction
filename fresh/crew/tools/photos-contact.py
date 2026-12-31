"""Numbered sheets of pictures, to sort them by eye.

    python fresh/crew/tools/photos-contact.py <out-stem> <list.txt> [across] [down]

list.txt: one `name<TAB>path` a line. Writes <out-stem>-01.jpg and so on.
"""
import sys
from PIL import Image, ImageDraw, ImageFont

Image.MAX_IMAGE_PIXELS = None
stem, path = sys.argv[1:3]
across = int(sys.argv[3]) if len(sys.argv) > 3 else 6
down = int(sys.argv[4]) if len(sys.argv) > 4 else 5
W, H, T = 320, 244, 22
rows = [l.rstrip('\n').split('\t') for l in open(path, encoding='utf-8') if l.strip()]
font = ImageFont.truetype('arialbd.ttf', 17)
for k in range(0, len(rows), across * down):
    sheet = Image.new('RGB', (across * W, down * (H + T)), 'white')
    d = ImageDraw.Draw(sheet)
    for i, (name, file) in enumerate(rows[k:k + across * down]):
        x, y = i % across * W, i // across * (H + T)
        d.text((x + 4, y + 1), name, fill='black', font=font)
        try:
            im = Image.open(file)
            im.draft('RGB', (W * 2, H * 2))
            im = im.convert('RGB')
            im.thumbnail((W - 4, H - 2), Image.LANCZOS)
            sheet.paste(im, (x + 2, y + T))
        except Exception as e:
            d.text((x + 4, y + 40), str(e)[:36], fill='red', font=font)
    out = f'{stem}-{k // (across * down) + 1:02d}.jpg'
    sheet.save(out, quality=88)
    print(out)
