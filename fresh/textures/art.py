"""The pictures of the ship: tapestry, oils, painted windows, bills of the lines.

    python fresh/textures/art.py [--sheet artHall,artOils,artPrints,artGlass] [--look]

The originals lie in textures/art/, painted by Codex with its image tool; what hung where, by which
evidence, with prompt and date, is in crew/art.json. Nothing here is a genuine work: "after the manner of".
This script squares each up to the size it has on the ship, sets the lettering of the bills, and lays them
on four sheets of 2,048 in the new packing (crew/TEXTURES.md). textures/art-sheets.json says where each lies.
"""
import json
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, PngImagePlugin

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..'))
from texlib import OUT, remember  # noqa: E402

ART, N, PAD = os.path.join(HERE, 'art'), 2048, 6
FONTS = os.path.join(os.environ.get('WINDIR', 'C:/Windows'), 'Fonts')
FACE = {'copper': os.path.join(FONTS, 'COPRGTB.TTF'), 'century': os.path.join(FONTS, 'CENTURY.TTF'), 'old': os.path.join(HERE, '..', 'app', 'papers', 'type', 'OldStandard-Bold.otf')}
CREAM, INK = (232, 222, 192), (30, 34, 38)


def fit(name, w, h, middle=.5):
    """The original, cut to the shape w to h, never pulled by more than 1 per cent. `middle` 0 keeps the head."""
    im = Image.open(os.path.join(ART, name + '.png')).convert('RGB')
    a, b = im.width / im.height, w / h
    if abs(a / b - 1) > .01:
        if a > b:
            k = round(im.height * b); x = (im.width - k) // 2
            im = im.crop((x, 0, x + k, im.height))
        else:
            k = round(im.width / b); y = round((im.height - k) * middle)
            im = im.crop((0, y, im.width, y + k))
    return im


def words(im, text, y, high, face='copper', fill=CREAM, wide=.88, space=0.0):
    """One line, middle at y, capitals `high`, all as shares of the height; narrowed if it would pass `wide`."""
    d, size = ImageDraw.Draw(im), high * im.height / .70
    while True:
        f = ImageFont.truetype(FACE[face], max(6, round(size)))
        gap = space * size
        long = sum(d.textlength(c, font=f) + gap for c in text) - gap
        if long <= wide * im.width:
            break
        size *= .97
    x = (im.width - long) / 2
    for c in text:
        step = d.textlength(c, font=f)
        if c == '\u00b7':                           # Copperplate has no middle dot and would print an empty box
            m, r = (x + step / 2, y * im.height), size * .075
            d.ellipse([m[0] - r, m[1] - r, m[0] + r, m[1] + r], fill=fill)
        else:
            d.text((x, y * im.height), c, font=f, fill=fill, anchor='lm')
        x += step + gap


def mounted(name, w, h, box, mount, deep=1):
    """A picture on its mount: `box` is left, top, right, bottom as shares. `deep` over 1 deepens a pale one."""
    s = 1700 / max(w, h); W, H = round(w * s), round(h * s)
    im = Image.new('RGB', (W, H), mount)
    a, b, c, d = round(box[0] * W), round(box[1] * H), round(box[2] * W), round(box[3] * H)
    im.paste(fit(name, c - a, d - b).resize((c - a, d - b), Image.LANCZOS).point(lambda v: round(255 * (v / 255) ** deep)), (a, b))
    ImageDraw.Draw(im).rectangle([a - 5, b - 5, c + 4, d + 4], outline=tuple(round(v * .55) for v in CREAM), width=2)
    return im


def bill(name, w, h, *lines, middle=.5):
    im = fit(name, w, h, middle)
    s = 1700 / max(im.size)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    for text, y, high, o in lines:
        words(im, text, y, high, **o)
    return im


def olympic():
    return bill('bill-olympic', 1.29, .99, ('WHITE STAR LINE', .085, .075, dict(fill=(246, 236, 206), space=.06)), ('OLYMPIC & TITANIC', .905, .046, dict(fill=(238, 214, 150), space=.05)), ('45,000 TONS EACH \u00b7 THE LARGEST STEAMERS IN THE WORLD', .963, .021, dict(space=.04)))


def australia():
    return bill('bill-australia', .66, .75, ('AUSTRALIA', .795, .080, dict(fill=(238, 220, 168), space=.02)), ('CAPETOWN', .893, .056, dict(fill=(238, 220, 168), space=.04)), ('WHITE STAR LINE', .960, .022, dict(space=.12)))


def american():
    im = mounted('bill-american', .74, .52, (.095, .135, .905, .865), (150, 143, 122))
    words(im, 'AMERICAN LINE', .070, .054, fill=(38, 34, 30), space=.10)
    words(im, 'UNITED STATES MAIL STEAMERS', .933, .036, fill=(38, 34, 30), space=.05)
    return im


def leyland():
    im = mounted('bill-leyland', .53, .59, (.13, .135, .87, .85), (52, 47, 44))
    words(im, 'LEYLAND LINE', .070, .060, wide=.80, space=.05)
    words(im, 'LIVERPOOL \u00b7 BOSTON', .905, .030, space=.08)
    words(im, 'NEW ORLEANS', .955, .022, space=.12)
    return im


def redstar():
    im = mounted('bill-redstar', .53, .59, (.06, .14, .94, .875), (138, 42, 34))
    words(im, 'RED STAR LINE', .075, .062, space=.04)
    words(im, 'ANTWERP \u00b7 NEW YORK', .937, .036, space=.08)
    return im


def atlantic():
    im = mounted('bill-atlantic', .53, .59, (.06, .14, .94, .875), (34, 52, 66))
    words(im, 'ATLANTIC TRANSPORT LINE', .075, .046, space=.02, wide=.90)
    words(im, 'LONDON \u00b7 NEW YORK', .937, .036, space=.08)
    return im


# Both are a middle grey in RMG 20507 (sky 171 of the steamer, 209 of the sail beside a mount of 233),
# and burnt out to white in the room as they were painted.
def steamer():
    im = mounted('print-steamer', .555, .47, (.16, .16, .84, .84), (56, 52, 45), 2.4)
    words(im, 'WHITE STAR LINE', .085, .040, fill=(204, 190, 152), space=.10)
    words(im, 'ROYAL MAIL STEAMERS', .915, .034, fill=(204, 190, 152), space=.10)
    return im


def sail():
    return mounted('print-sail', .43, .46, (.10, .09, .90, .87), (206, 198, 176), 3)


def emigrants():
    return bill('bill-emigrants', .5, 1, ('WHITE STAR', .065, .040, dict(fill=INK, space=.04)), ('LINE', .125, .040, dict(fill=INK, space=.16)), ('TO AMERICA', .895, .036, dict(fill=(122, 38, 30), space=.05)), ('SOUTHAMPTON \u00b7 QUEENSTOWN \u00b7 NEW YORK', .948, .014, dict(fill=INK, space=.03)))


def dominion():
    return bill('bill-dominion', .5, 1, ('DOMINION', .060, .046, dict(fill=(24, 44, 62), space=.03)), ('LINE', .125, .040, dict(fill=(24, 44, 62), space=.16)), ('TO CANADA', .900, .040, dict(space=.05)), ('LIVERPOOL \u00b7 QUEBEC \u00b7 MONTREAL', .953, .015, dict(space=.04)))


def harbour():
    return bill('bill-harbour', .5, 1, ('NEW YORK', .070, .050, dict(fill=(84, 34, 26), space=.03)), ('EVERY WEDNESDAY', .130, .019, dict(fill=(84, 34, 26), space=.10)), ('WHITE STAR LINE', .905, .030, dict(fill=(62, 24, 20), space=.04)), ('SOUTHAMPTON \u00b7 CHERBOURG \u00b7 QUEENSTOWN', .952, .014, dict(fill=(62, 24, 20), space=.03)))


# --- the sheets ----------------------------------------------------------------------------------
# name, picture, x, y, width, height in pixels; width and height on the ship in metres; what it is of.
def oil(n, w, h, m=.5):
    return lambda: fit(n, w, h, m)


HALL = [('tapestry', oil('tapestry-reception', 2.24, 1.36), 0, 0, 1613, 979, 2.24, 1.36, 'wool'), ('plymouth', oil('plymouth', 1.727, .787), 0, 991, 1727, 787, 1.727, .787, 'oil'),
        ('steamer', steamer, 1625, 0, 411, 348, .555, .47, 'print'), ('sail', sail, 1625, 360, 411, 440, .43, .46, 'print'), ('night', oil('print-night', .405, .205), 1739, 991, 297, 150, .405, .205, 'print'),
        ('medalB51', oil('medal-b51', 1, 1), 1739, 1153, 297, 297, .233, .233, 'print'), ('medalAdam', oil('medal-adam', 1, 1), 1739, 1462, 297, 297, .19, .19, 'print')]
OILS = [('ruin', oil('ruin', .83, 1), 0, 0, 706, 850, .7586, .914, 'oil'), ('nymphs', oil('nymphs', .74, 1), 718, 0, 629, 850, .6764, .914, 'oil'), ('musicians', oil('musicians', 29, 54), 1359, 0, 677, 1260, .7366, 1.3716, 'oil'),
        ('portrait', oil('portrait', .78, 1), 0, 862, 663, 850, .7129, .914, 'oil'), ('flowers', oil('flowers', 29, 36), 675, 862, 672, 834, .7366, .914, 'oil')]
PRINTS = [('emigrants', emigrants, 0, 0, 400, 800, .5, 1, 'print'), ('dominion', dominion, 412, 0, 400, 800, .5, 1, 'print'), ('harbour', harbour, 824, 0, 400, 800, .5, 1, 'print'),
          ('redstar', redstar, 1236, 0, 394, 439, .53, .59, 'print'), ('atlantic', atlantic, 1642, 0, 394, 439, .53, .59, 'print'),
          ('olympic', olympic, 0, 812, 1032, 792, 1.29, .99, 'print'), ('australia', australia, 1044, 812, 528, 600, .66, .75, 'print'), ('leyland', leyland, 1584, 812, 424, 472, .53, .59, 'print'), ('american', american, 1044, 1424, 592, 416, .74, .52, 'print')]
FIG = (.474, 1.064)
GLASS = [('ship0', oil('ship-0', 1, 1), 0, 0, 900, 900, 1.08, 1.08, 'glass'), ('ship1', oil('ship-1', 1, 1), 0, 912, 900, 900, 1.08, 1.08, 'glass')] + [
    (n, oil('glass-' + n, *FIG), 912 + (i % 3) * 352, (i // 3) * 775, 340, 763, *FIG, 'glass') for i, n in enumerate(('harp', 'dancer', 'grove', 'piper', 'sheaf', 'landscape'))] + [
    (n, oil(n, .42, .91), 912 + i * 234, 1550, 222, 481, .42, .91, 'glass') for i, n in enumerate(('niche-left', 'niche-right'))]
SHEETS = {'artHall': HALL, 'artOils': OILS, 'artPrints': PRINTS, 'artGlass': GLASS}
# Roughness, and height in metres from the darkest to the lightest stroke of what is finer than a finger.
STUFF = {'wool': (.93, .0007), 'oil': (.50, .00030), 'print': (.62, 0), 'glass': (.20, -.0012)}


def slopes(grey, w, h, tall):
    """True slopes of the relief read from the strokes: only what is finer than some millimetres stands out."""
    a = np.asarray(grey, float) / 255
    low = np.asarray(grey.filter(ImageFilter.GaussianBlur(4)), float) / 255
    z = np.clip((a - low) * 2, -1, 1) * tall
    gx, gy = np.gradient(z, axis=1) / (w / a.shape[1]), np.gradient(z, axis=0) / (h / a.shape[0])
    n = np.dstack([-gx, gy, np.ones_like(z)])       # rows run down, v up
    return n / np.linalg.norm(n, axis=2, keepdims=True)


def main(only, look):
    path = os.path.join(HERE, 'art-sheets.json')
    at = {}
    rng = np.random.default_rng(1912)
    for sheet, rows in SHEETS.items():
        taken = np.zeros((N, N), bool)
        colour, normal = np.full((N, N, 4), .3), np.zeros((N, N, 4))
        normal[..., :2], normal[..., 2] = .5, 1
        for name, make, x, y, w, h, W, H, stuff in rows:
            assert x + w + PAD <= N and y + h + PAD <= N, (name, 'does not fit')
            assert abs((w / h) / (W / H) - 1) < .02, (name, w / h, W / H)
            assert not taken[y:y + h, x:x + w].any(), (name, 'lies over another'); taken[y:y + h, x:x + w] = True
            at[name] = dict(sheet=sheet, u=[x / N, (x + w) / N], v=[1 - (y + h) / N, 1 - y / N], w=W, h=H)
            if sheet not in only:
                continue
            im = make().resize((w, h), Image.LANCZOS)
            c = np.asarray(im).astype(float) / 255
            c = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
            rough, tall = STUFF[stuff]
            n = slopes(im.convert('L'), W, H, tall)
            edge = ((PAD if y else 0, PAD), (PAD if x else 0, PAD), (0, 0))
            box = np.s_[y - edge[0][0]:y + h + PAD, x - edge[1][0]:x + w + PAD]
            colour[box] = np.pad(np.dstack([c, np.full((h, w), rough / 2)]), edge, 'edge')
            normal[box] = np.pad(np.dstack([n[..., :2] * .5 + .5, np.ones((h, w)), np.zeros((h, w))]), edge, 'edge')
        if sheet not in only:
            continue
        # The colours are linear in 8 bits: a grain of half a step keeps the dark grounds from standing in bands.
        colour[..., :3] += rng.uniform(-.5, .5, (N, N, 1)) / 255
        Image.fromarray((np.clip(colour, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{sheet}.color.png')
        tag = PngImagePlugin.PngInfo(); tag.add_text('maps', 'occlusion metal')
        Image.fromarray((np.clip(normal, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{sheet}.normal.png', pnginfo=tag)
        remember({sheet: colour[..., :3][taken].mean(0)})
        print(sheet, f'{taken.mean():.0%} used')
        if look:
            to = os.path.join(HERE, '..', 'out', 'art', f'sheet-{sheet}.png')
            Image.fromarray((np.clip(colour[..., :3], 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)).save(to)
    with open(path, 'w') as f:
        json.dump(at, f, indent=1)


if __name__ == '__main__':
    a = sys.argv[1:]
    main(a[a.index('--sheet') + 1].split(',') if '--sheet' in a else list(SHEETS), '--look' in a)
