// Ceiling lamp of the first-class passages: a small bowl of cut glass under a pierced rim, close to the ceiling.
//
// SISTER for what it is: the sale list of Olympic, 1935, has nine cut-glass bowls some 2.26 m apart in one
// first-class passage on A (crew/briefs/lights.md; read there, the list itself not opened again here).
// PHOTOGRAPH for its form: the cut-glass bowl of Titanic's own B-58, H1728: diamonds, a dark gilt rim with a row of
// drops standing on it, a turned knob at the foot. INFERRED: that the bowls of the passages were of that pattern and
// this size, .23 across; one lamp of 16 candles in each (crew/briefs/lights.md, power .1 for a candle, 1.2 in a bowl).
import {place} from '../core.mjs';

const R = .108, DEEP = .092, TOP = -.050, TAU = Math.PI * 2;
export const DOWN = .172; // from the ceiling to the tip of the knob

export default {
  name: 'passage-bowl', label: 'Cut-glass bowl of a first-class passage',
  evidence: 'Sale list of Olympic, 1935: nine cut-glass bowls in a passage on A; form from H1728, Titanic B-58', status: 'sister', ship: 'Olympic',
  note: 'That the bowls had the pattern of B-58, their size and their one lamp are inferred.',
  mount: 'ceiling', budget: 5200, wear: 1, material: 'store/gilt-old',
  options: {far: false}, forms: {far: {with: {far: true}, at: 9}},
  joints: {wire: [0, 0, 0]}, look: [0, 0, -.09],
  as: [],
  photos: [{file: 'harland-wolff/H1728.jpg', note: 'Titanic, B-58: the bowl over the middle of the room', light: 'day'}],

  draw(g, p) {
    const far = p.with.far, n = far ? 14 : 40;
    // The plate on the ceiling, hollowed towards the rim.
    g.mat('store/gilt-old'); g.turn([[R * .92, TOP], [R * 1.02, TOP + .002], [R * 1.08, TOP + .009], [R * 1.075, TOP + .016], [R * 1.02, TOP + .022], [R * 1.05, TOP + .030], [R * 1.15, TOP + .038], [R * 1.19, TOP + .045], [R * 1.19, 0]], far ? 14 : 36);
    if (!far) for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; g.at(place(R * 1.115 * Math.cos(a), R * 1.115 * Math.sin(a), TOP + .010), () => g.turn([[.0005, -.010], [.0045, -.006], [.0065, .002], [.004, .010], [.002, .020]], 6)); }
    // Diamonds: rows of points in and out by turns, each row half a step on from the last.
    g.mat('firstCut'); const m = far ? 4 : 9, row = j => { const q = j / m * Math.PI / 2 * .965, r = R * Math.cos(q) ** .62, z = TOP - DEEP * Math.sin(q); return Array.from({length: n}, (_, i) => { const t = (i + (j % 2) / 2) / n * TAU, k = r * (far || i % 2 ? 1 : 1.032); return [k * Math.cos(t), k * Math.sin(t), z]; }); }, K = Array.from({length: m + 1}, (_, j) => row(j));
    const flat = (a, b, c) => { const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), q = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], h = Math.hypot(...q) || 1, M = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3 - TOP], s = q[0] * M[0] + q[1] * M[1] + q[2] * M[2] < 0 ? -1 : 1, v = [a, b, c].map(p => g.vertex(p, q.map(x => x / h * s), [0, 0])); if (s > 0) g.tri(...v); else g.tri(v[0], v[2], v[1]); };
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = K[j][i], b = K[j][(i + 1) % n], c = K[j + 1][(i + 1) % n], d = K[j + 1][i]; flat(a, b, d); flat(b, c, d); }
    // The knob that holds it at the foot.
    g.mat('store/gilt-old'); g.at(place(0, 0, TOP - DEEP), () => g.turn([[.0005, -.030], [.007, -.025], [.0105, -.017], [.007, -.009], [.012, -.005], [.022, -.002], [.026, .004], [.020, .010]], far ? 7 : 14));
    g.lamp([0, 0, TOP - DEEP - .045], [1, .72, .42], 1.2, .08);
  },
};
