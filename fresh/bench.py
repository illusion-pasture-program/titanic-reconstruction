"""Lays out what the bench has photographed: see bench.mjs, which calls this.

    python fresh/bench.py photos <photos.json> <folder>   sizes, and the piece of each picture that shows the object
    python fresh/bench.py sheet <sheet.json>              one sheet, the evidence first
"""
import json
import os
import re
import sys

from PIL import Image, ImageDraw, ImageFont, ImageOps

Image.MAX_IMAGE_PIXELS = None
TILE, GAP, COLS = (640, 480), 8, 4


def font(size, bold=False):
    for f in ('segoeuib.ttf' if bold else 'segoeui.ttf', 'arial.ttf'):
        try:
            return ImageFont.truetype(f, size)
        except OSError:
            pass
    return ImageFont.load_default()


def photos(path, folder):
    with open(path, encoding='utf8') as f:
        list_ = json.load(f)
    for i, p in enumerate(list_):
        im = Image.open(p['path'])
        p['pixels'] = list(im.size)
        c = p.get('crop')
        if c and not (0 <= c[0] < c[2] <= im.width and 0 <= c[1] < c[3] <= im.height):
            raise SystemExit(f'crop {c} of {p["file"]} lies outside the picture, which is {im.width} x {im.height}')
        im = im.crop(c) if c else im
        if im.mode.startswith('I'):
            im = im.point(lambda v: v / 257).convert('L')
        im = im.convert('RGB')
        im.thumbnail((1200, 900) if min(im.size) > 60 else im.size, Image.LANCZOS)
        p['cut'] = os.path.join(folder, f'evidence-{i + 1}.jpg')
        im.save(p['cut'], quality=93)
    with open(path, 'w', encoding='utf8') as f:
        json.dump(list_, f)


def tile(im, label, colour=(235, 232, 222), grey=False):
    """The whole picture, never cut, on a dark ground with its name."""
    t = Image.new('RGB', TILE, (24, 24, 26))
    im = im.convert('L').convert('RGB') if grey else im.convert('RGB')
    im = ImageOps.contain(im, TILE, Image.LANCZOS)
    t.paste(im, ((TILE[0] - im.width) // 2, (TILE[1] - im.height) // 2))
    d, f = ImageDraw.Draw(t, 'RGBA'), font(19)
    w = d.textlength(label, font=f)
    d.rectangle([0, 0, w + 16, 28], fill=(0, 0, 0, 170))
    d.text((8, 2), label, font=f, fill=colour)
    return t


def wrap(d, text, f, width):
    line, out = '', []
    for w in text.split():
        if line and d.textlength(line + ' ' + w, font=f) > width:
            out.append(line)
            line = w
        else:
            line = (line + ' ' + w).strip()
    return out + [line]


def sheet(path):
    with open(path, encoding='utf8') as f:
        s = json.load(f)
    taken, gold = {(t['key'], t['graded']): t for t in s['tiles']}, (244, 204, 120)
    tiles, proof = [], s['pictures']
    # The picture with the camera goes first, and ours from the same place next to it.
    first = next((p for p in proof if p.get('points') or p.get('eye')), proof[0] if proof else None)
    show = ([first] if first else []) + [p for p in proof if p is not first]

    def evidence(p):
        return tile(Image.open(p['cut']), 'EVIDENCE ' + os.path.basename(p['file']) + (', ' + p['note'] if p.get('note') else ''), gold)
    if show:
        tiles.append(evidence(show[0]))
    if ('photo', 0) in taken:
        tiles.append(tile(Image.open(taken['photo', 0]['file']), taken['photo', 0]['label'], grey=True))
        a, b = Image.open(show[0]['cut']).convert('L'), Image.open(taken['photo', 0]['file']).convert('L')
        b = b.resize(a.size, Image.LANCZOS)
        tiles.append(tile(Image.blend(a, b, .5), 'the two laid over each other'))
    tiles += [evidence(p) for p in show[1:6]]
    for t in s['tiles']:
        if t['key'] != 'photo':
            tiles.append(tile(Image.open(t['file']), t['label'], gold if t['graded'] else (235, 232, 222)))
    big, small = font(34, True), font(19)
    width = COLS * TILE[0] + (COLS + 1) * GAP
    d = ImageDraw.Draw(Image.new('RGB', (8, 8)))
    lines = [(l, (215, 212, 204)) for l in wrap(d, '   ·   '.join(s['facts']), small, width - 40)]
    for n in s['notes']:
        lines += [(l, (240, 190, 90)) for l in wrap(d, 'Note: ' + n, small, width - 40)]
    for g in s['gate'] or []:
        lines += [(l, (255, 96, 80) if g['weight'] >= 3 else (240, 190, 90)) for l in wrap(d, f"Propmaster's gate, weight {g['weight']}: {g['text']}", small, width - 40)]
    head = 58 + 26 * len(lines)
    rows = (len(tiles) + COLS - 1) // COLS
    out = Image.new('RGB', (width, head + rows * (TILE[1] + GAP) + GAP), (12, 12, 13))
    d = ImageDraw.Draw(out)
    d.text((16, 8), f"{s['label']}  ({s['name']})", font=big, fill=(255, 255, 255))
    for i, (l, c) in enumerate(lines):
        d.text((16, 54 + 26 * i), l, font=small, fill=c)
    for i, t in enumerate(tiles):
        out.paste(t, (GAP + i % COLS * (TILE[0] + GAP), head + GAP + i // COLS * (TILE[1] + GAP)))
    had = [int(m[1]) for f in os.listdir(s['book']) if (m := re.match(r'round-(\d+)\.jpg$', f))]
    n = max(had, default=0) + 1
    for name in (f'round-{n:02d}.jpg', 'sheet.jpg'):
        out.save(os.path.join(s['book'], name), quality=90)
    print(f"round {n}: {os.path.join(s['book'], 'sheet.jpg')}")


if __name__ == '__main__':
    {'photos': photos, 'sheet': sheet}[sys.argv[1]](*sys.argv[2:])
