// What lies on a clerk's place: a blotter in leather corners with a sheet half written on it, a pen
// on its rest, a rocker for blotting, a hand stamp with its ink pad, and a small pile of forms held
// by a brass weight. That such things lay here follows from the business of the office: receipts,
// slips and orders are kept (crew/briefs/purser.md, chapters 6 and 7). Which and how is inferred;
// the writing on the sheet cannot be read, for nothing invented is shown as real.
// Axes: x toward the clerk, y to his right, z up; origin in the middle of the blotter's back edge.
import {place} from '../core.mjs';

const W = .46, D = .33;
export default {
  name: 'purser-desk-set', label: 'Blotter, pen, stamp and forms',
  evidence: 'Receipts and orders of the office that are kept: crew/briefs/purser.md, chapters 6 and 7', status: 'inferred',
  note: 'No picture shows the desks of this office.',
  mount: 'table', budget: 2400, wear: 2, material: 'store/leather-green', options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 3, budget: 440}},
  joints: {}, look: [D / 2, 0, .02], photos: [], moving: {},
  draw(g, p) {
    const far = p.with.form === 'far', n = far ? 6 : 16, Y = W / 2; g.step = .5; const flat = (a, b, bevel = 0) => g.box(a, b, {bevel: far ? 0 : bevel});
    g.mat('store/leather-green'); flat([0, -Y, 0], [D, Y, .0040], .0010); g.mat('store/paper-white'); flat([.008, -Y + .008, .0040], [D - .008, Y - .008, .0046]);
    if (!far) { g.mat('store/leather-green'); for (const [x, y] of [[0, -1], [0, 1], [1, -1], [1, 1]]) { const c = [x ? D - .001 : .001, y * (Y - .001)], i = x ? -1 : 1, t = [c, [c[0] + i * .062, c[1]], [c[0], c[1] - y * .062]]; g.fill(i * y < 0 ? t : [t[0], t[2], t[1]], ([u, v]) => [u, v, .0052]); } }
    // The blotter has been used: ends of lines taken off wet, slanting as they were pressed, and four
    // blots. Marks, no writing.
    if (!far) { g.mat('store/ink-black'); const wave = i => { const s = Math.sin(i * 47.3 + 1.7) * 9731.17; return s - Math.floor(s); };
      for (let i = 0; i < 34; i++) { const x = .070 + .235 * wave(i), side = i % 3 ? 1 : -1, y = side * (.075 + .125 * wave(i + 50)), q = .10 + .25 * wave(i % 5 + 90), l = .004 + .012 * wave(i + 130), t = .0005 + .0005 * wave(i + 170); g.quad([x, y, .00475], [-l * Math.sin(q), l * Math.cos(q), 0], [-t * Math.cos(q), -t * Math.sin(q), 0], {step: 1}); }
      for (const [x, y, r] of [[.262, .118, .0042], [.115, .172, .0026], [.285, -.150, .0033], [.276, .132, .0014]]) g.fill(Array.from({length: 10}, (_, k) => { const a = k / 10 * 2 * Math.PI, o = r * (.8 + .35 * wave(k + r * 9000)); return [x + o * Math.cos(a), y + o * Math.sin(a)]; }), ([u, v]) => [u, v, .00478]); }
    // A bunch of keys on a ring, put down where the forms lie.
    if (!far) g.at(place(.275, -Y - .075, 0, .4), () => { g.mat('store/steel-worn'); g.tube(Array.from({length: 15}, (_, k) => { const a = k / 14 * 2 * Math.PI; return [.017 * Math.cos(a), .017 * Math.sin(a), .0030 + .0012 * Math.sin(a)]; }), .0011, 4);
      [-1.0, -.35, .25, .8, 1.5].forEach((q, i) => g.at(place(.017 * Math.cos(q), .017 * Math.sin(q), .0012 + .0011 * (i % 3), q + .25 * (i % 2 ? 1 : -1)), () => { const L = .042 + .007 * (i * 2 % 3); g.mat(i % 2 ? 'store/brass-satin' : 'store/steel-worn'); g.tube(Array.from({length: 9}, (_, k) => { const a = k / 8 * 2 * Math.PI; return [.006 + .0068 * Math.cos(a), .0060 * Math.sin(a), 0]; }), .0012, 4); g.tube([[.0128, 0, 0], [.0128 + L, 0, 0]], .0016, 5, {caps: true}); g.box([.0128 + L - .010, 0, -.0009], [.0128 + L - .002, .0075, .0009], {bevel: 0}); })); });
    // A sheet, begun: lines of ink too small to be read.
    g.at(place(.165, -.030, 0, .07), () => { g.mat('store/paper-cream'); flat([-.10, -.078, .0046], [.10, .078, .0050]); if (far) return; g.mat('store/ink-black'); for (let i = 0; i < 9; i++) { let y = -.062; const x = -.072 + i * .0125, end = i === 8 ? -.01 : .05 + .012 * Math.sin(i * 2.3); for (let k = 0; y < end; k++) { const l = .010 + .012 * Math.abs(Math.sin(i * 5.1 + k * 1.7)); g.quad([x - .0008, y, .00515], [.0016, 0, 0], [0, l, 0]); y += l + .005; } } });
    // Pen of dark wood with a steel nib, on a brass rest.
    g.at(place(.040, .02, 0), () => { g.mat('store/brass-satin'); for (const y of [-.05, .05]) flat([-.008, y - .004, .0046], [.008, y + .004, .012], .0010); g.mat('store/mahogany'); g.tube([[0, -.075, .0150], [0, .055, .0150]], .0034, far ? 4 : 10, {caps: true}); g.mat('store/steel-turned'); g.at({X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0], o: [0, .055, .0150], flip: false}, () => g.turn([[.0030, 0], [.0026, .016], [.0004, .034]], far ? 4 : 8)); });
    // Rocker: a bow of wood with blotting paper under it, a knob on top.
    g.at(place(.10, Y + .055, 0, .12), () => { const R = .11, a = .52, m = far ? 4 : 12, arc = r => Array.from({length: m + 1}, (_, i) => { const t = -a + 2 * a * i / m; return [r * Math.sin(t), R + .0005 - r * Math.cos(t)]; }), low = arc(R); g.mat('store/paper-white'); g.loft(low.map(([x, z]) => [[x, -.030, z], [x, .030, z]]), {both: true}); g.mat('store/oak-plain'); const top = [[low[0][0], .040], [low.at(-1)[0], .040]]; for (const y of [-.030, .030]) g.fill([...low, top[1], top[0]], ([x, z]) => [x, y, z], {flip: y > 0}); flat([-.058, -.034, .034], [.058, .034, .042], .002); g.mat('store/brass-lacquered'); g.at(place(0, 0, .042), () => g.turn([[.007, 0], [.005, .006], [.012, .016], [.012, .022], [.006, .028], [0, .029]], n)); });
    // Hand stamp and ink pad in its tin.
    g.mat('store/iron-japanned'); g.at(place(.24, Y + .060, 0, -.08), () => { flat([-.052, -.036, 0], [.052, .036, .009], .002); g.mat('store/ink-black'); flat([-.046, -.030, .009], [.046, .030, .0105], .001); });
    g.at(place(.165, Y + .110, 0), () => { g.mat('store/brass-lacquered'); g.turn([[.015, 0], [.015, .009], [.007, .011], [.007, .018]], n); g.mat('store/mahogany'); g.turn([[.0075, .018], [.010, .024], [.0085, .040], [.013, .056], [.0155, .066], [.0125, .078], [0, .082]], n); });
    // Forms under a weight.
    g.at(place(.13, -Y - .085, 0, -.05), () => { const k = far ? 1 : 5; for (let i = 0; i < k; i++) { g.mat(i % 2 ? 'store/paper-white' : 'store/paper-cream'); const h = .016 / k, e = far ? 0 : .0015 * Math.sin(i * 2.6); flat([-.095 + e, -.060 - e, i * h], [.095 + e, .060 - e, (i + 1) * h]); } g.mat('store/brass-satin'); g.at(place(-.02, .01, .016), () => g.turn([[.024, 0], [.024, .010], [.020, .013], [.006, .015], [.005, .022], [.010, .029], [.007, .036], [0, .038]], n)); });
  },
};
