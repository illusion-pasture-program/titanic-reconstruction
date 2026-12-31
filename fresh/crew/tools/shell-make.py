"""The table of the shell from the readings.

  python fresh/crew/tools/shell-make.py <readings.json> <folder of photo.json> <fresh/crew/runs/shell.json> [form.json]

Seams: the readings of Titanic's photographs, each weighed by the error of its
camera. Butts: readings of one butt in several photographs joined. What was not
seen is filled by the rules written in `rules`, and marked inferred.
"""
import importlib.util, json, os, sys
import numpy as np
here = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('read', os.path.join(here, 'shell-read.py')); rd = importlib.util.module_from_spec(spec); spec.loader.exec_module(rd)
src, folder, out = sys.argv[1:4]; D = json.load(open(src)); F = json.load(open(os.path.join(here, '../../ship/frames.json')))['x']; fx = np.array(sorted(F.values()))
FILE = {}; CAM = {}
for k in ('H1561', 'H1560', 'H1569', 'H1559', 'st0406', 'H1501', 'H1502'):
    j = json.load(open(os.path.join(folder, k.lower() + '.json'))); FILE[k] = j['file']; CAM[k] = dict(ship=j['ship'], side='port' if j['side'] > 0 else 'starboard', file=j['file'], camera=[round(v, 5) for v in j['camera']], size=j['size'], marks=j['marks'], outlines=j.get('outlines', {}), rms_px=round(j['rms_px'], 2), rms_m_x_z=[round(v, 3) for v in j['rms_m']])
# Error of a reading, metres (x, z). Larger where the lights lie high above the plate read.
ERR = {'H1561': (.12, .12), 'H1560': (.08, .08), 'H1569': (.4, .22), 'H1559': (.25, .15), 'st0406': (.15, .12), 'H1501': (.1, .06), 'H1502': (.17, .12)}
HAIR = 3.5   # an edge weaker than this is not trusted
r2 = lambda v: round(float(v), 2)

# ---- seams
seams, spread = [], []
for k in rd.LOW:
    pts = [(p[0], p[1], ERR[t['photo']][1], t['photo']) for t in D['seams'] if t['strake'] == k and t['ship'] == 'Titanic' for p in t['points'] if p[2] >= 5]
    lo, hi = (0, 258) if k != 'K' else (229, 256); xs = np.array(sorted({x for x, _ in rd.LOW[k]} | set(np.arange(max(6, lo), hi, 12.)))); line = []
    P = np.array([p[:3] for p in pts]) if pts else np.zeros((0, 3));
    def at(x):
        """Median-steady straight fit of the readings within 9 m (15 m in the long straight middle)."""
        n = np.abs(P[:, 0] - x) < (15 if 40 < x < 235 else 9) if len(P) else np.zeros(0, bool)
        if n.sum() < 3 or not ((P[n, 0] <= x + 2).any() and (P[n, 0] >= x - 2).any()): return None
        a = P[n]; w = 1 / a[:, 2] ** 2; A = np.stack([np.ones(len(a)), a[:, 0] - x], 1)
        for _ in range(6): c = np.linalg.lstsq(A * np.sqrt(w)[:, None], a[:, 1] * np.sqrt(w), rcond=None)[0]; e = np.abs(a[:, 1] - A @ c); w = 1 / a[:, 2] ** 2 / (1 + (e / .15) ** 2)
        return float(c[0])
    ends = max(p for p, _ in rd.LOW[k]), min(p for p, _ in rd.LOW[k])
    for x in xs:
        z = at(x)
        if ends[1] <= x <= ends[0]: line.append([r2(x), r2(z if z is not None else rd.low(k, x)), z is not None])
    # split into stretches of one status
    i = 0
    while i < len(line) - 1:
        s = line[i][2] and line[i + 1][2]; j = i + 1
        while j < len(line) - 1 and (line[j][2] and line[j + 1][2]) == s: j += 1
        a, b = line[i][0], line[j][0]; ev = sorted({p[3] for p in pts if a - 9 < p[0] < b + 9})
        seen = [t['side'] for t in D['seams'] if t['strake'] == k and t['ship'] == 'Titanic' and any(a <= p[0] <= b and p[2] >= 5 for p in t['points'])]
        seams.append(dict(strake=k, edge='lower edge of the outer plate', line=[p[:2] for p in line[i:j + 1]], side='both', seen_on=sorted(set(seen)), status='photograph' if s else 'inferred', evidence=ev if s else ['read by eye between, or carried on from, the neighbouring stretches; section of Fig. 14 for its height amidships'])); i = j
    for x in np.arange(3, 257, 3.):  # the same seam in two photographs
        n = {}
        for p in pts:
            if abs(p[0] - x) < 1.6: n.setdefault(p[3], []).append(p[1] - rd.low(k, p[0]))
        v = [np.mean(a) for a in n.values()]; m = list(n)
        for i in range(len(v)):
            for j in range(i): spread.append((m[i], m[j], v[i] - v[j]))

# The edges of X and Y come from the table of the heavy rows (shell-band.json), as heights over
# deck C. Read on their own, as above, they went wrong: H1560 shows at 232 to 252 a dark seam
# .3 to .6 over deck C, taken for the foot of Y, and it is the seam over Y; the line drawn
# from it to amidships carried every row with it.
BAND = json.load(open(os.path.join(here, '../runs/shell-band.json')))['levels']; form = json.load(open(sys.argv[4] if len(sys.argv) > 4 else os.path.join(folder, 'form.json')))
deck = lambda x: float(np.interp(x, form['xs'], [np.nan if v is None else v for v in form['decks']['C']]))
seams = [s for s in seams if s['strake'] not in ('X', 'Y')]
for k, name in (('Y', 'Y foot'), ('X', 'X foot')):
    for z in BAND[name]:
        a, b = z['at'][0][0], z['at'][-1][0]; X = sorted({a, b} | {p[0] for p in z['at']} | set(np.arange(6 * np.ceil(a / 6), b, 6.))); X = [x for x in X if 0 <= x <= 259.5]
        seams.append(dict(strake=k, edge='lower edge of the outer plate', line=[[r2(x), r2(deck(x) + np.interp(x, *zip(*z['at'])))] for x in X], side='both', status=z['status'], evidence=[z['evidence']], over_deck_C=True))

# ---- butts
def frame(x): i = int(np.argmin(np.abs(fx - x))); f = [n for n, v in F.items() if v == fx[i]][0]; return f, r2(x - fx[i])
def join(kind, ship):
    g = [b for b in D['butts'] if b['kind'] == kind and b['ship'] == ship]; done = []
    for b in sorted(g, key=lambda b: ERR[b['photo']][0]):
        for d in done:
            if d['side'] == b['side'] and d['strake'] == b['strake'] and abs(d['r'][0]['x'] - b['x']) < .75: d['r'].append(b); break
        else: done.append(dict(side=b['side'], strake=b['strake'], r=[b]))
    res = []
    for d in done:
        best = {}
        for b in d['r']:
            if b['photo'] not in best or b['strength'] > best[b['photo']]['strength']: best[b['photo']] = b
        R = [b for b in best.values() if b['strength'] >= HAIR] or list(best.values()); w = np.array([1 / ERR[b['photo']][0] ** 2 for b in R]); x = float((w * [b['x'] for b in R]).sum() / w.sum()); ok = R[0]['strength'] >= HAIR
        f, off = frame(x); a = R[0]; res.append(dict(strake=d['strake'], side=d['side'], x=r2(x), z=a['z'], status=('photograph' if ship == 'Titanic' else 'sister') if ok else 'unresolved', ship=ship, error=r2(1 / np.sqrt(w.sum())), frame=f, from_frame=off, evidence=[f"{b['photo']} x {b['x']} strength {b['strength']}" for b in best.values()], readings={b['photo']: b['x'] for b in R}))
    return res
T, O = join('butt', 'Titanic'), join('butt', 'Olympic'); st, so = join('strap end', 'Titanic'), join('strap end', 'Olympic')
for b in T:   # two butts of one strake nearer than 3 m: the weaker evidence is not believed
    for c in T:
        if c is not b and b['strake'] == c['strake'] and b['side'] == c['side'] and abs(b['x'] - c['x']) < 3 and b['error'] > c['error'] and b['status'] == 'photograph': b.update(status='unresolved', note=f"stands {abs(b['x'] - c['x']):.1f} m from another butt of its strake that is better seen")
pairs = [(a, b, B['readings'][a] - B['readings'][b]) for B in T for a in B['readings'] for b in B['readings'] if a < b]
def stat(L):
    o = {}
    for a, b, d in L: o.setdefault(' and '.join(sorted((a, b))), []).append(d if a < b else -d)
    return {k: dict(n=len(v), mean=r2(np.mean(v)), rms=r2(np.sqrt(np.mean(np.square(v))))) for k, v in o.items()}

# ---- what was not seen
PITCH = 9.144; seen = {}
for b in T:
    if b['status'] == 'photograph': seen.setdefault((b['side'], b['strake']), []).append(b['x'])
half = lambda x: float(((fx[:-1] + fx[1:]) / 2)[np.argmin(np.abs((fx[:-1] + fx[1:]) / 2 - x))])
fill = []
SIDE = ['Z', 'Y', 'X', 'W', 'V', 'U', 'T', 'S', 'R', 'Q', 'P', 'N', 'M', 'L', 'K']
def top(k, x): return rd.low(k, x) + rd.tall(k, x)
def band(k, x):
    if k in rd.LOW: return [r2(rd.low(k, x)), r2(top(k, x))]
    if k == 'Z': return [r2(top('Y', x)), r2(top('Y', x) + 1.6)]
    if k == 'J': return [r2(rd.low('K', x) - .9), r2(rd.low('K', x))]
    up = [a for a, b in rd.UNDER.items() if b == k][0]; dn = rd.ORDER[rd.ORDER.index(k) + 1]; return [r2(top(dn, x)), r2(rd.low(up, x))]
for n, k in enumerate(SIDE):
    port = sorted(seen.get(('port', k), [])); star = sorted(seen.get(('starboard', k), []))
    ends = (229, 256) if k == 'K' else (3, 257); known = sorted(port + [x for x in star if all(abs(x - p) > 3 for p in port)])
    if not known: known = [half(129.4 + (n % 3) * PITCH / 3)]
    allx = [(x, x in port) for x in known]
    P = lambda x: PITCH if 60 < x < 205 else 7.6
    for a, b in zip(known, known[1:]):
        m = max(1, round((b - a) / P((a + b) / 2)))
        for i in range(1, m): allx.append((half(a + (b - a) * i / m), False))
    x = known[0]
    while x - P(x) > ends[0]: x -= P(x); allx.append((half(x), False))
    x = known[-1]
    while x + P(x) < ends[1]: x += P(x); allx.append((half(x), False))
    for x, on_port in sorted(allx):
        for side, s in (('port', port), ('starboard', star)):
            if any(abs(x - y) < 3 for y in s): continue
            own = 'the same butt read on the other side' if any(abs(x - y) < .01 for y in known) else 'plates of 30 ft amidships and 25 ft at the ends, counted between butts that were read'
            fill.append(dict(strake=k, side=side, x=r2(x), z=band(k, x), status='inferred', evidence=[own], frame=frame(x)[0], from_frame=frame(x)[1]))
cnt = lambda L: {s: sum(b['status'] == s for b in L) for s in ('measured', 'photograph', 'maker', 'sister', 'inferred', 'unresolved') if any(b['status'] == s for b in L)}
gaps = []
for (s, k), v in seen.items(): v = sorted(v); gaps += [dict(side=s, strake=k, from_=a, to=b, length=r2(b - a)) for a, b in zip(v, v[1:]) if b - a < 11]

SECTION = dict(about='Section amidships, Shipbuilder Fig. 14 (evidence/plans/section.jpg), 100.5 px per metre. Heights above the keel at the lowest of the sheer.', status='maker',
    side=[dict(strake=k, layer=l, top=r2((3298 - a) / 100.5), low=r2((3298 - b) / 100.5)) for k, l, a, b in [('Z', 'inner of two', 1042, 1222), ('Y', 'outer of two', 1203, 1406), ('X', 'outer', 1380, 1566), ('W', 'inner', 1542, 1663), ('V', 'outer', 1637, 1818), ('U', 'inner', 1795, 1928), ('T', 'outer', 1904, 2105), ('S', 'inner', 2080, 2249), ('R', 'outer', 2224.5, 2361), ('Q', 'inner', 2338, 2504), ('P', 'outer', 2481, 2636), ('N', 'inner', 2612, 2769), ('M', 'outer', 2747, 2909), ('L', 'inner', 2889, 3051)]],
    bottom=dict(landings_from_centre=[.50, 2.11, 3.55, 5.10, 6.56, 8.12, 9.62, 10.84], strakes=['keel plate', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H J K round the bilge'], lie='clinker', note='the letters round the bilge are inferred: one landing there is not clear in the drawing'),
    doubling_at_bilge=dict(from_y=11.97, to_y=13.5), bilge_keel_y=13.1)
doc = dict(about='Shell plating of Titanic. x metres forward of the after perpendicular, z up from the keel. A plate is a strake between two butts. Made by fresh/crew/tools/shell-make.py; do not edit by hand.',
    letters=dict(order='keel plate, A to Z without I and O, from the keel up', status='maker', evidence='Fig. 14 counts to Z; Y and Z as the doubled sheer strakes, X at the saloon lights, and the landings J/K and K/L are named in the literature on the wreck', note='A to H, J, K at the bilge: inferred'),
    cameras=CAM, section=SECTION,
    laps=dict(side='in and out: V T R P M K and X Y outside; W U S Q N L inside; the inner plate runs on behind the outer by .19 to .27 m at both edges', bottom='clinker', butts='lapped, the forward plate outside; the lap shows as a strip about .28 m wide. In Y and Z the two thicknesses have butts apart, under a strap with cut corners', status=dict(side='maker', butts='photograph', strap='photograph')),
    rivets=dict(about='Read from Olympic in dry dock, H1501 and H1502, laid flat at 220 px per metre (the photographs give 20 to 48), and seen alike on Titanic in st0406. Metres, good to about .01.', status='sister',
        doubled_band=dict(heads='snap heads, standing proud', along_landing_pitch=.117, rows_lower_edge_X='3, and 4 near x 153 to 156', rows_landing_ZY=4, rows_landing_YX=4, lap_butt_X=dict(columns=6, width=.57, pitch=.115), strap=dict(columns_each_side=7, field_width=.64, gap_between_fields=1.2, corners='cut at the lower end', pitch=.12), frames=dict(columns='1, doubled at some frames', pitch=.173)),
        below_X=dict(heads='flush: no head can be seen in H1501, H1502, st0406, H1560 or H1561'), limit='x from about 32 to at least 214 in the band. The band steps down in strips toward both ends: H1559 shows rivet rows stopping at x 39.6, 42.7, 31'),
    tall={k: dict(bow=v[0], midships_and_aft=v[1]) for k, v in rd.TALL.items()},
    rules=['Seams: outer plate from `line` up to line + tall; the strake between two outer ones is the inner.', 'Inferred butts: plates of 10 frames of 36 in amidships (Olympic straps, read, stand 9.1 to 9.3 m apart) and 7.6 m beyond x 60 and 205, counted evenly between butts that were read, each put midway between two frames.', 'A butt read on one side only is given to the other side as inferred.', 'An edge under %.1f times the noise, or within 3 m of a better butt of its strake, is unresolved.' % HAIR],
    tests=dict(same_butt_in_two_photographs=stat(pairs), same_seam_in_two_photographs=stat(spread)),
    counts=dict(butts_titanic=cnt(T), butts_inferred=len(fill), butts_olympic=cnt(O), strap_ends_titanic=cnt(st), strap_ends_olympic=cnt(so), seam_stretches=cnt(seams), seam_metres={s: round(sum(t['line'][-1][0] - t['line'][0][0] for t in seams if t['status'] == s)) for s in ('photograph', 'inferred')}),
    seams=seams, butts=[{k: v for k, v in b.items() if k != 'readings'} for b in sorted(T, key=lambda b: (b['side'], SIDE.index(b['strake']) if b['strake'] in SIDE else 99, b['x']))], strap_ends=[{k: v for k, v in b.items() if k != 'readings'} for b in st], plate_lengths_read=gaps,
    inferred_butts=fill, olympic=dict(note='Yard no. 400. For comparison; not Titanic.', butts=[{k: v for k, v in b.items() if k != 'readings'} for b in O], strap_ends=[{k: v for k, v in b.items() if k != 'readings'} for b in so], seams=[dict(photo=t['photo'], side=t['side'], strake=t['strake'], points=[p[:2] for p in t['points'] if p[2] >= 5]) for t in D['seams'] if t['ship'] == 'Olympic']))
json.dump(doc, open(out, 'w'), indent=1)
print(json.dumps(doc['counts'], indent=1)); print(json.dumps(doc['tests'], indent=1)); print('lengths', sorted(g['length'] for g in gaps))
off = [b['from_frame'] for b in T if b['status'] == 'photograph' and b['error'] < .13]; sp = [float(np.diff(fx)[max(0, np.searchsorted(fx, b['x']) - 1)]) for b in T if b['status'] == 'photograph' and b['error'] < .13]
print('distance from the nearest frame, as part of a space', np.histogram(np.abs(np.array(off)) / sp, bins=5, range=(0, .5)), 'mean', np.mean(np.abs(np.array(off)) / sp))
by = {}
for b in T + fill: by.setdefault((b['side'], b['x'] // 1), []).append(b['strake'])
