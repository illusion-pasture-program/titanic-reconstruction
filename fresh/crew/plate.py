"""Prints our light as a plate of 1912 did, and says what is left. See plate.mjs.

    python fresh/crew/plate.py <folder> [name of the pair, `plate`]

What a plate does, and where the numbers come from:
- Colour. Silver bromide by itself sees up to about 500 nm: `ordinary`. Dyed with
  erythrosine or eosine it sees up to 590 nm (`ortho`), the more so behind a yellow
  glass (`filter`). Nothing sold for daily work saw red; a panchromatic plate
  (Wratten, 1906) was rare: `pan`. The shares below are of our three primaries.
- Hardness. A negative developed to about 1, printed on paper of 1.3 to 1.8, reads
  as a steep S between the black and the white of the paper. In the grey numbers of a
  scan that is a slope of about .5 x hardness for ten times the light. The fit may
  leave this only at a price (HARD), or it would explain away every fault of ours.
Found by the fit: exposure, hardness, the greys of black and white, the kind of
plate. By stuffs of KNOWN colour only, and so that a few wrong ones do not
pull it (soft loss). A thing in question never judges itself.
"""
import json
import os
import re
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.optimize import least_squares

sys.path.insert(0, os.path.dirname(__file__))
from photos import load  # noqa: E402

sys.stdout.reconfigure(encoding='utf-8')
PLATES = {'ordinary': (0, .12, .88), 'ortho': (.02, .43, .55), 'filter': (.06, .72, .22), 'pan': (.24, .66, .10)}
HARD, SPREAD = 3.5, .22  # steepness of the S for ten times the light, and how far it is let go (natural log)
# Paints and woods whose colour is known from makers' lists, pieces that are left,
# or usage, and that the scan can hold against each other.
KNOWN = re.compile(r'white|cream|enamel|paint$|buff|funnel|black|antifoul|deckWood|teak|oak|sky|canvas|linen|deckhead|plaster|marble|tile', re.I)
# Never judges: glass and water mirror what stood there on the day; the sky's weather is not ours.
NOT = re.compile(r'glass|port|pane|sea|water|sky', re.I)


def curve(q, x):
    lo, hi, at, steep = q
    return lo + (hi - lo) / (1 + np.exp(-np.exp(steep) * (x - at)))


def light(png, log):
    a = np.asarray(Image.open(png).convert('RGB'), np.float32) / 255
    return np.exp2(a * (log[1] - log[0]) + log[0])


def fit(rows, hers, known, only=None):
    """rows: [(name, count, (our light without the sun, what the sun adds), her grey)]. Returns the best plate; the last number is the strength of the sun, 1 as ours."""
    lo0, hi0 = np.quantile(hers, .003), np.quantile(hers, .997)
    best = None
    use = [r for r in rows if known(r)]
    n = np.array([r[1] for r in use], float)
    w = np.sqrt(n / n.sum())
    y = np.array([r[3] for r in use])
    for name, mix in PLATES.items():
        if only and name != only:
            continue
        shade, sun = np.dot([r[2][0] for r in use], mix), np.dot([r[2][1] for r in use], mix)

        def off(q):
            a = (curve(q[:4], np.log10(np.maximum(shade + q[4] * sun, 1e-9))) - y) * w / .04
            return np.concatenate([np.sign(a) * np.sqrt(2 * (np.sqrt(1 + (a / w * .5) ** 2) - 1)) * w * 2,
                                   [(q[3] - np.log(HARD)) / SPREAD, (q[0] - lo0) / .05, (q[1] - hi0) / .05, (q[4] - 1) * .1]])
        x = np.log10(np.maximum(shade + .5 * sun, 1e-9))
        for at, strong in ((np.median(x), .9), (np.quantile(x, .2), .5), (np.quantile(x, .8), .9), (np.median(x), .1)):
            s = least_squares(off, [lo0, hi0, at, np.log(HARD), strong], x_scale=[.05, .05, .3, .2, .3], bounds=([-1, 0, -20, 0, 0], [.6, 2, 20, 3, 1.5]))
            if best is None or s.cost < best[0]:
                best = (s.cost, name, s.x)
    return best


def main(d, name='plate'):
    p = json.load(open(os.path.join(d, name + '-net.json'), encoding='utf8'))
    w, h, step, wide = p['w'], p['h'], p['step'], p['across']
    whole_light = light(os.path.join(d, name + '-light.png'), p['log']) / p.get('unit', 1)
    without = os.path.join(d, name + '-shade.png')
    ours = light(without, p['log']) / p['unitShade'] if 'unitShade' in p and os.path.exists(without) else whole_light
    adds = np.maximum(whole_light - ours, 0)
    hers = np.asarray(load(p['file']).convert('L').resize((w, h), Image.LANCZOS), np.float32) / 255
    net = np.array(p['net'], float).reshape(-1, wide, 4)
    rows, cols = net.shape[:2]
    # mean over a cell of the net, ours in light, hers in grey
    r = max(1, step // 2 - 1)
    jj, ii = np.arange(rows) * step + step // 2, np.arange(cols) * step + step // 2
    cell = lambda a: np.stack([[a[max(0, j - r):j + r + 1, max(0, i - r):i + r + 1].mean((0, 1)) for i in ii] for j in jj])
    O, A, H = cell(ours), cell(adds), cell(hers[..., None])[..., 0]
    m = net[..., 0]
    whole = np.zeros(m.shape, bool)
    whole[1:-1, 1:-1] = np.all([m[1:-1, 1:-1] == m[1 + a:rows - 1 + a, 1 + b:cols - 1 + b] for a in (-1, 0, 1) for b in (-1, 0, 1)], 0)
    group = {}
    for j, i in zip(*np.nonzero(whole)):
        stuff, part = p['names'][int(m[j, i])], p['names'][int(net[j, i, 1])]
        key = (re.sub(r'~\d+$|(?<=deckWood)\d$', '', stuff), '/'.join(part.split('/')[:2]), 'sun' if net[j, i, 3] else 'shade')
        group.setdefault(key, []).append((j, i))
    table = []
    for k, at in group.items():
        if len(at) < 4:
            continue
        a = np.array(at)
        table.append([k, len(at), (np.median(O[a[:, 0], a[:, 1]], 0), np.median(A[a[:, 0], a[:, 1]], 0)), float(np.median(H[a[:, 0], a[:, 1]])), float(np.median(net[a[:, 0], a[:, 1], 2])), a])
    tone = p.get('tone') or {}
    anchors, never = re.compile(tone['known']) if tone.get('known') else KNOWN, re.compile(tone['not']) if tone.get('not') else None
    known = lambda r: bool(anchors.search(r[0][0])) and not NOT.search(r[0][0]) and not (never and never.search('|'.join(r[0])))
    if sum(map(known, table)) < 3:
        sys.exit(f'{p["set"]}: too few stuffs of known colour lie open here: ' + ', '.join(sorted({r[0][0] for r in table})))
    cost, plate, q = fit(table, hers, known, tone.get('plate'))
    mix, strong, q = PLATES[plate], float(q[4]), q[:4]
    ours = ours + strong * adds
    for r in table:
        r[2] = r[2][0] + strong * r[2][1]
    say = [f'{p["set"]}: plate {plate}, sun {strong:.2f} of ours, steepness {np.exp(q[3]):.1f} (usual {HARD}), black {q[0] * 255:.0f}, white {q[1] * 255:.0f}; {sum(map(known, table))} known stuffs, miss {np.sqrt(np.average([(curve(q, np.log10(max(np.dot(r[2], mix), 1e-9))) - r[3]) ** 2 for r in table if known(r)], weights=[r[1] for r in table if known(r)])) * 255:.0f} of 255; haze {p["look"].get("haze", .0002)}',
           'light: hers over ours, by that plate (<: her grey is too near its black or white to say more). * = judged by']
    out = []
    for r in sorted(table, key=lambda r: -r[1]):
        k = (curve(np.array([0, 1, q[2], q[3]]), np.log10(max(np.dot(r[2], mix), 1e-9))))
        grey = q[0] + (q[1] - q[0]) * k
        s = (r[3] - q[0]) / (q[1] - q[0])
        end = '<' if s < .04 else '>' if s > .96 else ''
        s = min(max(s, .04), .96)
        times = 10 ** (q[2] + np.log(s / (1 - s)) / np.exp(q[3])) / max(np.dot(r[2], mix), 1e-9)
        out.append({'stuff': r[0][0], 'part': r[0][1], 'sun': r[0][2] == 'sun', 'n': r[1], 'far': round(r[4], 1), 'hers': round(r[3] * 255), 'ours': round(float(grey) * 255), 'times': round(float(times), 2), 'end': end, 'known': known(r), 'light': [float(f'{v:.4g}') for v in r[2]]})
    for o in out[:46]:
        say.append(f'{"*" if o["known"] else " "} {o["stuff"][:24]:24} {o["part"][:30]:30} {"sun  " if o["sun"] else "shade"} n{o["n"]:5} {o["far"]:6.1f} m  hers {o["hers"]:3}  ours {o["ours"]:3}  x {o["end"]}{o["times"]:.2f}   light {" ".join(f"{v:.3f}" for v in o["light"])}')
    json.dump({'set': p['set'], 'plate': plate, 'mix': mix, 'sun': strong, 'curve': [float(v) for v in q], 'look': p['look'], 'unit': p['unit'], 'table': out}, open(os.path.join(d, name + '.json'), 'w', encoding='utf8'), indent=1)
    # The pair, both as prints, and by how much the light differs where the print can tell.
    x = np.log10(np.maximum(ours @ np.array(mix, np.float32), 1e-9))
    mine = np.clip(curve(q, x), 0, 1)
    s = np.clip((hers - q[0]) / (q[1] - q[0]), .04, .96)
    stops = np.clip((q[2] + np.log(s / (1 - s)) / np.exp(q[3]) - x) * 3.3219, -3, 3) / 3
    red = np.stack([1 - np.maximum(-stops, 0), 1 - np.abs(stops), 1 - np.maximum(stops, 0)], -1)  # blue: ours too light, red: ours too dark
    t = Image.new('RGB', (w * 2 + 6, h * 2 + 32), 'white')
    for n, a in enumerate((np.repeat(hers[..., None], 3, 2), np.repeat(mine[..., None], 3, 2), red, None)):
        if a is not None:
            t.paste(Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')), (n % 2 * (w + 6), 26 + n // 2 * (h + 6)))
    e, f = ImageDraw.Draw(t), ImageFont.truetype('arial.ttf', 19)
    e.text((4, 2), f'{p["set"]}   photograph | ours on the same plate ({plate})   |   below: blue = ours has too much light, red = too little, full colour three stops', fill='black', font=f)
    for n, s in enumerate(say[:1] + say[2:30]):
        e.text((w + 14, h + 40 + n * min(24, (h - 20) / 30)), s[:118], fill='black', font=ImageFont.truetype('consola.ttf', min(15, int((h - 20) / 36))))
    t.save(os.path.join(d, name + '.jpg'), quality=90)
    print('\n'.join(say))
    print(os.path.join(d, name + '.jpg'))


if __name__ == '__main__':
    main(*sys.argv[1:3])
