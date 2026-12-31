# Contact sheets of the stills, to choose from: python decks-contact.py <first> <last> [across]
import os, sys
from PIL import Image, ImageDraw
V = '../cleanTitanic2/evidence/video-every-picture/stills/'
a, b, n = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]) if len(sys.argv) > 3 else 7
ids = [f'st{i:04d}' for i in range(a, b + 1) if os.path.exists(V + f'st{i:04d}.png')]
w, h = 1960 // n, 190 * 7 // n
sheet = Image.new('RGB', (w * n, h * -(-len(ids) // n)), 'black'); d = ImageDraw.Draw(sheet)
for k, i in enumerate(ids):
    im = Image.open(V + i + '.png').convert('L'); im.thumbnail((w - 4, h - 4)); x, y = k % n * w, k // n * h
    sheet.paste(im, (x, y)); d.rectangle((x, y, x + 42, y + 11), fill='black'); d.text((x + 2, y), i, fill='yellow')
out = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), f'../../out/decks-close/contact-{a}.jpg'))
os.makedirs(os.path.dirname(out), exist_ok=True); sheet.save(out, quality=88); print(out, sheet.size)
