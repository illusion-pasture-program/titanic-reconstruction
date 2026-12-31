"""Takes frames of the 1997 film for study and measures them.

    python fresh/crew/look/study.py [scene ...]

Frames and sheets go to fresh/out/look/film/, which git leaves out. Only the
numbers are kept, in fresh/crew/look/film.json. Nothing here is read by the page.
"""
import json
import os
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from measure import measure, patch, together

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / 'out/look/film'
FILM = os.environ.get('FILM1997', r'D:\movies\!movies\Titanic (1997)\Titanic (1997) h264-1080p DTS-6ch.mkv')


def seconds(t):
    s = 0
    for v in t.split(':'):
        s = s * 60 + float(v)
    return s


def frame(t):
    """One frame as a file. The film is BT.709, and is turned to RGB as such."""
    f = OUT / (t.replace(':', '').replace('.', '_') + '.png')
    if not f.exists():
        f.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(seconds(t)), '-i', FILM, '-an', '-sn', '-frames:v', '1',
                        '-vf', 'scale=in_color_matrix=bt709:in_range=tv:out_range=pc,format=rgb24', str(f)], check=True)
    return f


def read(f):
    return np.asarray(Image.open(f).convert('RGB'), np.float32) / 255


def sheet(name, times, wide=640, cols=3):
    font = ImageFont.truetype('arial.ttf', 18)
    pics = [Image.open(frame(t)).convert('RGB') for t in times]
    high = round(wide * pics[0].height / pics[0].width)
    out = Image.new('RGB', (wide * cols, high * -(-len(pics) // cols)))
    for i, (p, t) in enumerate(zip(pics, times)):
        out.paste(p.resize((wide, high), Image.LANCZOS), (i % cols * wide, i // cols * high))
        ImageDraw.Draw(out).text((i % cols * wide + 6, i // cols * high + high - 24), t, 'white', font, stroke_width=2, stroke_fill='black')
    out.save(OUT.parent / f'film-{name}.jpg', quality=90)


def edges():
    """How the picture falls off to its edges, over the whole film: the mean of
    all tiles of the contact sheets of crew/film.mjs, darkest left out."""
    folder, tiles = HERE.parents[1] / 'out/film1997', []
    for s in sorted(folder.glob('sheet-*.jpg')):
        a = np.asarray(Image.open(s).convert('L'), np.float32) / 255
        for y in range(0, a.shape[0] - 169, 170):
            for x in range(0, a.shape[1] - 399, 400):
                t = a[y:y + 170, x:x + 400]
                if .12 < t.mean() < .8:
                    tiles.append(t / t.mean())
    if not tiles:
        return None
    m = np.mean(tiles, 0)
    m = (m + m[:, ::-1]) / 2
    h, w = m.shape
    top = m[: h // 2]  # the time is written at the foot of each tile
    at = lambda y, x: round(float(top[int(y * h):int(y * h) + 12, int(x * w):int(x * w) + 24].mean() / top[-14:, w // 2 - 30:w // 2 + 30].mean()), 3)
    return {'pictures': len(tiles), 'corner': at(0, 0), 'side': at(.42, 0), 'top': at(0, .47), 'quarter': at(.2, .2)}


def main():
    book = json.loads((HERE / 'scenes.json').read_text('utf8'))
    keep = HERE / 'film.json'
    out = json.loads(keep.read_text('utf8')) if keep.exists() else {'scenes': {}}
    want = sys.argv[1:] or list(book['scenes'])
    with ThreadPoolExecutor(6) as pool:
        list(pool.map(frame, [t for n in want for t in book['scenes'][n]['at']]))
        for n in want:
            s = book['scenes'][n]
            all_ = list(pool.map(lambda t: measure(read(frame(t))), s['at']))
            out['scenes'][n] = {'what': s['what'], 'mood': s['mood'], 'time': s['time'], 'all': together(all_), 'frames': dict(zip(s['at'], all_))}
            sheet(n, s['at'])
    out['anchors'] = {k: {**v, **patch(read(frame(v['at'])), v['box'])} for k, v in book.get('anchors', {}).items()}
    out['edges'] = edges()
    out['about'] = 'Measured by study.py from the owner\'s copy of the film; see measure.py for what each number means.'
    keep.write_text(json.dumps(out, indent=1), 'utf8')
    for n in want:
        a = out['scenes'][n]['all']
        z = a['zones']
        print(f"{n:15}", 'p1-99', *(f"{a['luma'][k]:.2f}" for k in ('p1', 'p10', 'p25', 'p50', 'p75', 'p90', 'p99')), '| ab dark', z['dark']['a'], z['dark']['b'], 'mid', z['middle']['a'], z['middle']['b'], 'light', z['light']['a'], z['light']['b'],
              '| white', a.get('whites', {}).get('lab'), 'skin', a.get('skin', {}).get('lab'), 'grain', list(a['grain'].values()), 'glow', (a.get('glow') or {}).get('at_1_2_4_8'), 'stops', a['stops_90_10'])
    for k, v in out['anchors'].items():
        print(k, v['rgb'], v['lab'])
    print(out['edges'])


if __name__ == '__main__':
    main()
