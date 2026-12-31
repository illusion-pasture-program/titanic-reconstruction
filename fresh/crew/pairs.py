# The owner's picture beside the one in a folder of fresh/crew/retake.mjs, sixteen notes to a sheet.
#   python fresh/crew/pairs.py <folder under fresh/out> [55,56]
import glob, json, os, sys
from PIL import Image, ImageChops, ImageDraw, ImageStat
folder = sys.argv[1]; only = set(sys.argv[2].split(',')) if len(sys.argv) > 2 else None
W, H, rows, cols = 480, 270, 8, 2; tiles = []
for p in sorted(glob.glob(f'fresh/out/{folder}/*-after.png'), key=lambda p: int(os.path.basename(p).split('-')[0])):
    i = os.path.basename(p).split('-')[0]
    if only and i not in only: continue
    a, b = (Image.open(q).convert('RGB').resize((W, H)) for q in (f'fresh/crew/feedback/{i.zfill(4)}.jpg', p))
    d = sum(ImageStat.Stat(ImageChops.difference(a, b)).mean) / 3; text = json.load(open(f'fresh/crew/feedback/{i.zfill(4)}.json', encoding='utf8'))['text']
    t = Image.new('RGB', (W * 2 + 8, H + 24), 'black'); t.paste(a, (0, 24)); t.paste(b, (W, 24)); ImageDraw.Draw(t).text((4, 6), f'{i}  {text[:125]}', fill='white'); tiles.append(t)
    if d < 3: print('hardly changed:', i, round(d, 1), text[:70])
for s in range(0, len(tiles), rows * cols):
    sheet = Image.new('RGB', (cols * (W * 2 + 8), rows * (H + 24)))
    for k, t in enumerate(tiles[s:s + rows * cols]): sheet.paste(t, ((k % cols) * (W * 2 + 8), k // cols * (H + 24)))
    name = f'fresh/out/{folder}/sheet-{s // (rows * cols) + 1}.jpg'; sheet.save(name, quality=85); print(name)
