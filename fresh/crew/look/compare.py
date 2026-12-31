"""Film, before and after side by side, with the same numbers of all three.
Run by proof.mjs; by itself it takes the pictures that are there.

    python fresh/crew/look/compare.py [--only stairs,cabin] [--round 3]
"""
import json
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

from measure import measure
from study import frame, read

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / 'out'


def arg(k):
    return sys.argv[sys.argv.index('--' + k) + 1] if '--' + k in sys.argv else None


def off(m, film):
    """How far a picture stands from its scene in the film: of tone, in steps
    of 255 over seven levels; of colour, in Lab over the three zones, each by
    how much of the film's scene it fills."""
    tone = sum(abs(m['luma'][k] - film['luma'][k]) for k in ('p5', 'p10', 'p25', 'p50', 'p75', 'p90', 'p95')) / 7 * 255
    colour = part = 0
    for z, w in m['zones'].items():
        f = film['zones'][z]
        if w['share'] > .004 and f['share'] > .004:
            colour += ((w['a'] - f['a']) ** 2 + (w['b'] - f['b']) ** 2) ** .5 * f['share']
            part += f['share']
    return {'tone': round(tone, 1), 'colour': round(colour / max(part, .01), 1)}


def gleam(m):
    """The brightest fifth of the picture and the wood in it, each by itself."""
    n3 = lambda v: ' '.join(f'{x:.0f}' for x in v)
    t = f"brightest fifth L a b {n3([m['bright'][k] for k in 'Lab'])}, white-hot {m['bright']['blown'] * 100:.1f}%"
    return t + (f", wood {n3(m['wood']['lab'])}, lit wood {n3(m['wood']['lit'])}" if m.get('wood') else '')


def said(m):
    z = m['zones']
    return 'levels ' + ' '.join(f"{m['luma'][k]:.2f}" for k in ('p5', 'p25', 'p50', 'p75', 'p95')) + '  a,b ' + '  '.join(f"{n} {z[n]['a']:.0f},{z[n]['b']:.0f}" for n in z)


def one(f):
    return measure(read(Path(f)))


def measured(files):
    """Measures only pictures that are new since the last time."""
    keep = OUT / 'look/measured.json'
    book = json.loads(keep.read_text('utf8')) if keep.exists() else {}
    names = {f: f"{f}|{f.stat().st_mtime_ns}|{(HERE / 'measure.py').stat().st_mtime_ns}" for f in files}
    todo = [f for f in names if names[f] not in book]
    if todo:
        with ProcessPoolExecutor(6) as pool:
            book.update(zip((names[f] for f in todo), pool.map(one, map(str, todo))))
    book = {names[f]: book[names[f]] for f in names} | {k: v for k, v in book.items() if '-after' not in k}
    keep.write_text(json.dumps(book), 'utf8')
    return {f: book[n] for f, n in names.items()}


def main():
    pairs =json.loads((HERE / 'pairs.json').read_text('utf8'))['pairs']
    film = json.loads((HERE / 'film.json').read_text('utf8'))['scenes']
    keep = HERE / 'proof.json'
    book = json.loads(keep.read_text('utf8')) if keep.exists() else {'pairs': {}, 'rounds': {}}
    only = (arg('only') or '').split(',') if arg('only') else None
    font, small = ImageFont.truetype('arial.ttf', 20), ImageFont.truetype('consola.ttf', 15)
    W, H, rows = 960, 408, {}
    here = [p for p in pairs if (not only or p['name'] in only) and all((OUT / f"look-{p['name']}-{s}.png").exists() for s in ('before', 'after'))]
    known = measured([f for p in here for f in (frame(p['film']), *(OUT / f"look-{p['name']}-{s}.png" for s in ('before', 'after')))])
    for p in here:
        files = {s: OUT / f"look-{p['name']}-{s}.png" for s in ('before', 'after')}
        scene, got = film[p['scene']]['all'], {s: (f, known[f]) for s, f in {'film': frame(p['film']), **files}.items()}
        book['pairs'][p['name']] = {'film': p['film'], 'scene': p['scene'], **{s: m for s, (_, m) in got.items() if s != 'film'}, 'off': {s: {'frame': off(got[s][1], got['film'][1]), 'scene': off(got[s][1], scene)} for s in files}}
        row = Image.new('RGB', (W * 3, H + 46 + 18), '#101010')
        for i, s in enumerate(('film', 'before', 'after')):
            f, m = got[s]
            row.paste(Image.open(f).convert('RGB').resize((W, H), Image.LANCZOS), (i * W, 0))
            d = ImageDraw.Draw(row)
            label = f"{p['name']}: film {p['film']}" if s == 'film' else f"{s}, off the scene by {off(m, scene)['tone']} in tone, {off(m, scene)['colour']} in colour"
            d.text((i * W + 6, H + 2), label, 'white', font)
            d.text((i * W + 6, H + 26), said(m), '#c8c8c8', small)
            d.text((i * W + 6, H + 43), gleam(m), '#c8c8c8', small)
        rows[p['name']] = row
        row.save(OUT / f"look/pair-{p['name']}.jpg", quality=90)
        o = book['pairs'][p['name']]['off']
        print(f"{p['name']:13} off scene {o['before']['scene']['tone']:5.1f} {o['before']['scene']['colour']:4.1f} -> {o['after']['scene']['tone']:5.1f} {o['after']['scene']['colour']:4.1f}   frame -> {o['after']['frame']['tone']:5.1f} {o['after']['frame']['colour']:4.1f}")
        print('              scene ' + said(scene) + '\n              after ' + said(got['after'][1]))
        for k, m in (('scene', scene), ('frame', got['film'][1]), ('after', got['after'][1])):
            if m.get('bright'):
                print(f'              {k} ' + gleam(m))
    done = book['pairs'].values()
    mean = {s: {k: round(sum(v['off'][s]['scene'][k] for v in done) / max(1, len(done)), 1) for k in ('tone', 'colour')} for s in ('before', 'after')}
    print('all pairs:', mean)
    if arg('round'):
        book['rounds'][arg('round')] = {'mean': mean, **{k: v['off']['after']['scene'] for k, v in book['pairs'].items()}}
    keep.write_text(json.dumps(book, indent=1), 'utf8')
    names = list(rows)
    for n in range(0, len(names), 6):
        part = [rows[k] for k in names[n:n + 6]]
        s = Image.new('RGB', (W * 3, (H + 64) * len(part)))
        for i, r in enumerate(part):
            s.paste(r, (0, i * (H + 64)))
        s.save(OUT / f'look/proof-{n // 6 + 1}.jpg', quality=88)
    chosen = [p['name'] for p in pairs if p.get('sheet') and p['name'] in rows]
    if not only and chosen:
        s = Image.new('RGB', (W * 3, (H + 64) * len(chosen)))
        for i, k in enumerate(chosen):
            s.paste(rows[k], (0, i * (H + 64)))
        (OUT / 'stage3').mkdir(exist_ok=True)
        s.save(OUT / 'stage3/look-sheet.jpg', quality=92)


if __name__ == '__main__':
    main()
