# Camera of a deck photograph: steel-cam.py of the steel colleague, with three things more.
#   python fresh/crew/tools/decks-cam.py <shot> [<shot> ...]      names of files in fresh/out/decks-close/shots
# A number may be an unknown with a step, "p+0.133"; `size`: [[P, Q, metres, spread], ...] is a length
# between two pixels on a plane, held softly; `held`: [[x, y, z, u, v], ...] are points kept out of the
# fit, whose misses are printed. Rows of planks: `planks`: {px: [[u, v], ...], n: seams between, w: .133}.
import importlib.util, json, os, re, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sp = importlib.util.spec_from_file_location('steelcam', os.path.join(HERE, 'steel-cam.py')); S = importlib.util.module_from_spec(sp); sp.loader.exec_module(S)
TAB = {}
def Z(d, x):      # as in steel-cam.py, looked up once
    if d not in TAB:
        ok = [i for i, v in enumerate(S.M['z'][d]) if v is not None]; g = np.arange(0, 262, .05); TAB[d] = np.interp(g, S.FX[ok], [S.M['z'][d][i] for i in ok])
    t = min(max(float(x), 0), 261) / .05; i = int(t); return TAB[d][i] + (TAB[d][i + 1] - TAB[d][i]) * (t - i)
S.Z = Z
SHOTS =os.path.join(HERE, '../../out/decks-close/shots')

class Shot(S.Shot):
    def val(s, q, v):
        if not isinstance(v, str): return v
        m = re.fullmatch(r'([A-Za-z]\w*)([+-][\d.]+)?', v); return q[10 + s.names.index(m[1])] + float(m[2] or 0)
    def off(s, q, which=None):
        r = super().off(q, which); out, lab = r if which else (r, None); more = []; ml = []
        pl = s.c.get('planks')
        if pl:      # seams of planks fall w apart; free place of the first
            y = np.array([s.onplane(q, u, v, 'z', [s.d, 0])[1] for u, v in pl['px']]); n = np.arange(len(y)) if 'n' not in pl else np.array(pl['n'])
            t = np.sign(y[-1] - y[0]) * pl['w'] * n; more += list((y - t - (y - t).mean()) / pl.get('spread', .01) * s.c.get('px', 3)); ml += [('plank', i) for i in n]
        for x, z, u, v in s.c.get('across', []):      # an athwart line at x, z over the deck, passes the pixel
            x, z = s.val(q, x), s.val(q, z); g = s.ray(q, u, v); k = (x - q[0]) / (g[0] or 1e-9); y0 = float(np.clip(q[1] + g[1] * k, -15, 15)); h = Z(s.d, x) + z
            more.append(s.line(s.proj(q, [[x, y0 - .5, h], [x, y0 + .5, h]]), u, v)); ml.append(('across', x, z))
        for p, a, z, m, sd in s.c.get('size', []):      # upright length m between pixels p and a of a thing standing on the deck at p
            g = s.onplane(q, *p, 'z', [s.d, 0]); h = s.onplane(q, *a, 'x' if abs(s.cam(q)[0][0]) > .7 else 'y', g[0] if abs(s.cam(q)[0][0]) > .7 else g[1]); more.append((h[2] - g[2] - m) / sd * s.c.get('px', 3)); ml.append(('size', m))
        out = np.concatenate([out, np.array(more, float)]) if more else out
        return (out, lab + ml) if which else out

if __name__ == '__main__':
    for name in sys.argv[1:]:
        f = os.path.join(SHOTS, name + '.json'); s = Shot(f); q = s.solve(); o, lab = s.off(q, 1); se = np.sqrt(np.diag(s.cov)); n = sum(1 for l in lab if l[0] not in ('plank', 'size'))
        print('==', name, (s.W, s.H), 'eye', q[:3].round(3), '+-', se[:3].round(2), 'over deck', round(q[2] - S.Z(s.d, q[0]), 3), 'turn', np.degrees(q[3:6]).round(2), 'focal', round(float(np.exp(q[6])), 3), 'shift', q[7:9].round(3), 'rms px', round(float(np.sqrt((o[:n] ** 2).mean())), 2), 'of', n)
        print('  ' + '  '.join(f'{k} {float(s.val(q, k)):.3f}+-{se[10 + i]:.3f}' for i, k in enumerate(s.names)))
        print('  off:', ' '.join(f'{l[0][0]}{l[1]:.1f}:{v:.1f}' if not isinstance(l[1], str) else f'{l[1]}:{v:.1f}' for l, v in zip(lab, o)))
        held = [(p, s.proj(q, [s.val(q, p[0]), s.val(q, p[1]), S.Z(s.d, p[0]) + s.val(q, p[2])])) for p in s.c.get('held', [])]
        if held: print('  held out:', '  '.join(f'({p[0]},{p[1]},{p[2]}) {a[0] - p[3]:+.1f} {a[1] - p[4] if p[4] is not None else float("nan"):+.1f}' for p, a in held))
        for k, r in s.c.get('readings', {}).items():
            P = [s.onplane(q, u, v, r['plane'], r['at']) for u, v in r['px']]
            print('  ' + k + ' | ' + '  '.join(f'{p[0]:.2f} {p[1]:.2f} {p[2] - S.Z(s.d, np.clip(p[0], 5, 250)):.3f}' for p in P))
        json.dump({'eye': q[:3].tolist(), 'q': q.tolist(), 'names': s.names, 'rms': float(np.sqrt((o[:n] ** 2).mean())), 'n': n}, open(f.replace('.json', '.cam.json'), 'w'))
