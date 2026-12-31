// The operator's chair: a turning captain's chair with a broad bent bow for arms and back in
// one, nine turned spindles, a dished seat, and four curved feet on castors.
//
// In Titanic's uncropped plate only the back of the bow shows, a bright curved edge at the
// foot. The rest follows the chair of the sister room (AWA Review 25, Fig. 2, Olympic 1911).
import {place} from '../core.mjs';
import {up, TAU} from './_marconi.mjs';

const WOOD = 'store/mahogany-dark', SEAT = .455;
export default {
  name: 'marconi-chair', label: 'Turning chair of the wireless operator', ship: 'Olympic',
  evidence: 'AWA Review 25 (2012), Fig. 2 (Olympic, 1911); the bow of Titanic’s in Fig. 1', status: 'sister',
  note: 'Form of bow and spindles from the sister ship’s room; heights by the body; feet and screw are out of both pictures and inferred.',
  mount: 'floor', budget: 7000, wear: 1, material: WOOD,
  options: {turn: 0}, joints: {}, look: [0, 0, .5],
  moving: {seat: {how: 'turn', at: [0, 0, 0], axis: [0, 0, 1], from: 0, to: TAU, rest: 0}}, photos: [],
  draw(g, p) {
    g.step = .12; g.mat(WOOD);
    // Feet: four curved arms from the hub, each on a castor.
    for (let k = 0; k < 4; k++) g.at(place(0, 0, 0, k * TAU / 4 + TAU / 8), () => {
      const top = [[.030, .215], [.095, .200], [.175, .140], [.235, .088], [.265, .076]], low = [[.030, .130], [.090, .130], [.160, .088], [.222, .052], [.265, .050]], half = [.021, .021, .019, .018, .019];
      g.mat(WOOD); g.loft(top.map(([x, z], i) => [[x, half[i], low[i][1]], [x, half[i], z], [x, -half[i], z], [x, -half[i], low[i][1]]]).map((r, i) => r.map(q => [q[2] === low[i][1] ? low[i][0] : q[0], q[1], q[2]])), {closeU: true, creaseCol: [0, 1, 2, 3, 4]}); g.quad([.265, -.019, .050], [0, .038, 0], [0, 0, .026]);
      g.mat('store/iron-japanned'); g.at(up(.247, 0, .034), () => g.turn([[.009, 0], [.009, .018]], 10)); g.at({X: [1, 0, 0], Y: [0, 0, 1], Z: [0, -1, 0], o: [.262, .009, .020], flip: false}, () => g.turn([[0, 0], [.018, .0005], [.020, .003], [.020, .015], [.018, .0175], [0, .018]], 18)); for (const s of [1, -1]) g.box([.243, s * .0105, .014], [.268, s * .0135, .042], {bevel: .001});
    });
    g.mat(WOOD); g.at(up(0, 0, .110), () => g.turn([[0, 0], [.030, .002], [.046, .014], [.049, .040], [.049, .095], [.040, .112], [.036, .135], [.030, .140]], 28));
    g.mat('store/steel-turned'); g.at(up(0, 0, .248), () => g.turn([[.016, 0], ...Array.from({length: 26}, (_, i) => [i % 2 ? .0165 : .0145, .003 + i * .0052]), [.016, .140]], 14, {crease: 90}));
    p.move('seat', () => {
      g.mat('store/iron-japanned'); for (const t of [TAU / 8, -TAU / 8]) g.at(place(0, 0, 0, t), () => g.box([-.17, -.018, SEAT - .058], [.17, .018, SEAT - .040], {bevel: .003})); g.at(up(0, 0, SEAT - .085), () => g.turn([[.024, 0], [.030, .004], [.034, .036]], 18));
      // Dished seat: rounder behind, straighter before.
      const edge = t => { const c = Math.cos(t), s = Math.sin(t); return [(c > 0 ? .215 : .225) * Math.sign(c) * Math.abs(c) ** (c > 0 ? .75 : .95), .235 * Math.sign(s) * Math.abs(s) ** .85]; }, N = 40, row = (k, z) => Array.from({length: N}, (_, i) => { const [x, y] = edge(i / N * TAU); return [x * k, y * k, typeof z === 'function' ? z(x * k, y * k) : z]; });
      const dish = (x, y) => SEAT - .012 * Math.max(0, 1 - ((x + .02) / .19) ** 2 - (y / .2) ** 2); g.mat(WOOD);
      g.loft([row(.90, SEAT - .040), row(.985, SEAT - .036), row(1, SEAT - .024), row(1, SEAT - .008), row(.98, SEAT), row(.86, dish), row(.6, dish), row(.3, dish), row(.02, dish)], {closeU: true}); g.fill(row(.9, 0).map(q => [q[0], q[1]]), ([x, y]) => [x, y, SEAT - .040], {flip: true, step: .2});
      // The bow, rising toward the back, and its spindles.
      const bow = t => { const a = Math.PI + (t - .5) * 4.35, c = Math.cos(a), s = Math.sin(a), rise = Math.max(0, -c); return [.262 * c - .004, .285 * s, .695 + .075 * rise ** 2]; }, M = 30, wide = t => .060 - .012 * Math.cos((t - .5) * TAU * 1) + (Math.abs(t - .5) > .42 ? .010 : 0);
      const rows = Array.from({length: M + 1}, (_, i) => { const t = i / M, q = bow(t), r = bow(Math.min(1, t + .01)), l = bow(Math.max(0, t - .01)), d = Math.hypot(r[0] - l[0], r[1] - l[1]), n = [(r[1] - l[1]) / d, -(r[0] - l[0]) / d], w = wide(t) / 2; return [[-w, .006], [-w * .8, .015], [w * .8, .015], [w, .006], [w, -.008], [w * .8, -.015], [-w * .8, -.015], [-w, -.008]].map(([o, z]) => [q[0] + n[0] * o, q[1] + n[1] * o, q[2] + z]); });
      g.loft(rows, {closeU: true}); for (const [r, s] of [[rows[0], 1], [rows.at(-1), -1]]) { const c = r.reduce((v, q) => v.map((x, k) => x + q[k] / 8), [0, 0, 0]), n = [.7, s * .7, 0], v0 = g.vertex(c, n, [0, 0]), ring = r.map(q => g.vertex(q, n, [q[1], q[2]])); ring.forEach((v, i) => s > 0 ? g.tri(v0, ring[(i + 1) % 8], v) : g.tri(v0, v, ring[(i + 1) % 8])); }
      for (let i = 0; i < 11; i++) { const t = .06 + i / 10 * .88, q = bow(t), a = Math.atan2(q[1] / .285, q[0] / .262), [ex, ey] = edge((a + TAU) % TAU), f = [ex * .90, ey * .90, SEAT - .004], at = k => f.map((v, j) => v + (q[j] - (j === 2 ? .012 : 0) - v) * k); g.tube([0, .10, .25, .5, .72, .9, 1].map(at), k => k < .02 ? .0085 : .0085 + .0055 * Math.sin(Math.min(1, k * 1.05) * Math.PI) ** 1.5, 8); }
    });
  },
};
