// What closes her ends from inside, where decks, plating and stem bar meet. Walk-2, note 173:
// light stood in at the tip of the bow, first down the stem and then along the edge of deck B.
// Every plate deck was joined to the side by an angle bar, the sides at the stem by a breasthook,
// and the narrow bottom of a peak was filled with cement. That is common practice of plate
// shipbuilding; no drawing we hold shows these pieces of her, so sizes are inferred.
// Test: tests/fresh-light-leaks.test.js, "from no room at her ends ...".
import {both} from './front.mjs';
import {deckZ} from './plan.mjs';
import {foreEnd, half, keelAt} from './sheets.mjs';
import {mix} from './core.mjs';

const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
const LEG = .10, PLATE = .004;
export function endPlates(s, netHalf) {
  s.part({id: 'hull/end-plates', name: 'Breasthook, stringer angle and peak cement', parent: 'hull', material: 'steelWhite', evidence: 'Common practice of plate shipbuilding: the deck is joined to the side by an angle, the sides at the stem by a breasthook, the foot of a peak is filled with cement', status: 'inferred', region: 'inner-hull'}, () => both(s, g => {
    // Rows of points, each from bow to stern alike; the side that looks along `to` is drawn.
    const lay = (rows, to) => { const V = rows.map(r => r.map(p => g.vertex(p, to, [p[0], p[1] + p[2]]))); for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < rows[i].length; j++) {
      const [a, b, c, d] = [rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]], u = c.map((v, k) => v - a[k]), v = d.map((w, k) => w - b[k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], up = n[0] * to[0] + n[1] * to[1] + n[2] * to[2] > 0, [A, B, C, D] = [V[i][j], V[i][j + 1], V[i + 1][j + 1], V[i + 1][j]];
      if (up) { g.tri(A, B, C); g.tri(A, C, D); } else { g.tri(A, C, B); g.tri(A, D, C); } } };
    const under = x => deckZ('B', x) - .1, tip = foreEnd(under(259)) - .09;
    // The skin stands .035 within the shell, at the very stem .003 past the middle.
    // Right forward the skin is drawn in straight pieces between these columns (hull.mjs, `below`), up to 6 mm within the curve: a corner
    // of the breasthook laid on the curve stood outside it, took the day between skin and shell, and shone white at the very tip (note 173).
    const last = z => foreEnd(z) - .08, own = (x, z) => x >= last(z) ? .003 : Math.max(half(x, z) - .035, 0), COLS = [254, 256, 258, 259];
    const skin = (x, z) => { if (x <= 254) return own(x, z); const C = [...COLS, last(z)], i = Math.min(C.length - 1, C.findIndex(c => c >= x) < 0 ? C.length - 1 : C.findIndex(c => c >= x)), [a, b] = [C[i - 1], C[i]], t = Math.min(1, (x - a) / (b - a)); return Math.max(0, Math.min(own(x, z), own(a, z) + (own(b, z) - own(a, z)) * t) - .002); };
    // The angle under deck B, from the front of the forecastle to the breasthook: a leg on the deck, one on the side, its toe on the plating.
    const X = [...range(220.95, 252, 78), ...range(252.3, tip, 22)], at = (off, down) => X.map(x => { const z = under(x) - down; return [x, -Math.max(skin(x, z) - off, 0), z]; });
    lay([at(LEG, PLATE), at(.012, PLATE)], [0, 0, -1]); lay([at(.012, PLATE), at(.012, LEG)], [0, 1, 0]); lay([at(.012, LEG), at(-.003, LEG + .004)], [0, 0, -1]);
    // The breasthook: a plate from side to side, .75 m long, its after edge turned down.
    const H = range(tip - .75, tip, 8), low = PLATE * 2, hook = H.map(x => [x, -Math.max(skin(x, under(x)), 0), under(x) - low]); lay([hook, hook.map(p => [p[0], .004, p[2]])], [0, 0, -1]);
    const [x0, y0, z0] = hook[0]; lay([[[x0, y0, z0], [x0, .004, z0]], [[x0, y0, z0 - LEG], [x0, .004, z0 - LEG]]], [-1, 0, 0]);
    // Cement in the foot of the peak, forward of the inner bottom: under it the two skins stood open to the bottom plates.
    g.mat('cement'); const foot = x => Math.max(1.6, keelAt(x) + .4) + .02, F = range(243, 258, 30), wide = F.map(x => [x, -(half(x, foot(x)) - .02 > 0 ? half(x, foot(x)) - .02 : .003), foot(x)]); lay([wide, wide.map(p => [p[0], .004, p[2]])], [0, 0, 1]);
    // Right aft the inner skin begins at x 5. The peak stores on G and E go on to the stern post, before bare plates (seen from inside, black).
    g.mat('steelWhite'); const inn = (x, z) => Math.max(Math.min(half(x, z), netHalf(x, z)) - .03, .004), aft = [.35, .6, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5.06];
    const lining = (lo, hi, n, X) => lay(range(0, 1, n).map(t => X.map(x => { const z = mix(lo(x), hi(x), t); return [x, -inn(x, z), z]; })), [0, 1, 0]);
    lining(x => deckZ('G', x) - .02, x => deckZ('F', x) - .09, 16, aft); lining(x => deckZ('E', x) - .02, x => deckZ('D', x) - .09, 16, aft.slice(0, 3));
    // The floor there ends short of the side, and so does the deckhead: a waterway below, an angle above.
    for (const [z, to] of [[x => deckZ('G', x) + .012, 1], [x => deckZ('F', x) - .1 - PLATE, -1]]) lay([aft.map(x => [x, -inn(x, z(x)), z(x)]), aft.map(x => [x, -Math.max(inn(x, z(x)) - .14, 0) + (inn(x, z(x)) < .14 ? .004 : 0), z(x)])], [0, 0, to]);
    for (const [d, over] of [['G', 'F'], ['E', 'D']]) { const x = aft[0], Z = range(deckZ(d, x) - .02, deckZ(over, x) - .09, 8); lay([Z.map(z => [x, -(inn(x, z) + .012), z]), Z.map(z => [x, .004, z])], [1, 0, 0]); }
  }));
}
