// White marble clock on the chimneypiece of the first-class smoking room.
//
// H1548, our own clock seen by its camera and laid beside hers (1 dot of the print is 18 mm there): a case .22 broad on
// a foot of .39 to .41, its sides sweeping out to it, and a white dial nearly as broad as the case, dark at the middle.
// Read on the plane of the wall, behind it, all comes out a fifth too large. Fig. 82, a retouched
// plate, adds the flat cap that stands over on all sides, the ring of the dial, a curved line under it and the height,
// 1.1 of the breadth. Neither shows hands or figures: those, the depth and the works are inferred.
// Metres. x to the room, y to the viewer's right, z up from the shelf. crew/props/clock-smoking.md.
import {works} from '../works.mjs';
import {clockTime} from './clock-honour-glory.mjs';

const STONE = 'store/marble-white', WHITE = 'store/enamelled-iron', INK = 'store/black-paint', BRASS = 'store/brass-lacquered', GLASS = 'store/glass-clear', TAU = Math.PI * 2;
export const SIZE = {case: .22, foot: .41, high: .245, dial: .156};
const H = SIZE.case / 2, F = SIZE.foot / 2, D = .070, R = SIZE.dial / 2, FACE = D + .001, MID = .120;
const ASIDE = .0192, PLANE = [D - .021, D - .016], on = (x, aside = 0) => [x, 0, MID - aside], WAY = [-1, 0, 0];
// Motion work behind the dial, as in the other clocks: 12 into 36 and 12 into 48 make one turn of twelve.
const W = works({
  driver: {part: 'minute', unit: 'turns', from: 0, to: 12, rest: 0, secs: 43200, by: 'its own works, wound by a steward: inferred'},
  drives: {set: {part: 'minute', unit: 'turns', from: 0, to: 12, rest: 0, secs: 120, by: 'set by hand; the time is a guess'}},
  parts: {minute: {turn: WAY, at: on(PLANE[0])}, between: {turn: WAY, at: on(PLANE[1], ASIDE)}, hour: {turn: WAY, at: on(PLANE[1])}},
  links: [
    {gear: ['minute', 'between'], name: 'first', teeth: [12, 36], module: .0008, form: 'cycloid', width: .003},
    {gear: ['between', 'hour'], name: 'second', teeth: [12, 48], module: .00064, form: 'cycloid', width: .003}],
  ends: {hour: [0, 360, .001]}, turns: {hour: [1, 1e-6], minute: [12, 1e-6]},
});

export default {
  name: 'clock-smoking', label: 'Marble clock of the first-class smoking room',
  evidence: 'H&W H1548; The Shipbuilder 1911, Fig. 82', status: 'sister', ship: 'Olympic',
  note: 'Breadths of case, foot and dial from H1548, good to .02; height and cap from Fig. 82. Depth, figures, hands and works are inferred.',
  mount: 'table', budget: 5200, wear: 1, material: STONE,
  options: {time: '10.53', form: 'plain'},
  forms: {far: {with: {form: 'far'}, at: 6, budget: 2600}},
  look: [.05, 0, .14],
  photos: [
    {file: 'harland-wolff/H1548.jpg', crop: [590, 455, 645, 492], note: 'On its shelf, Olympic', light: 'lamp'},
    {file: '../cleanTitanic2/evidence/magazine/figures/p0272_fig_82.jpg', crop: [2000, 940, 2120, 1030], note: 'Fig. 82, retouched', light: 'lamp'}],
  works: W,

  draw(g, p) {
    const far = p.with.form === 'far';
    stone(g, far); face(g, far);
    const [h, m] = clockTime(p.with.time), min = (h % 12) * 60 + (m || 0), cut = {far: true, points: 4, rim: .002};
    const about = (aside, turn, draw) => { const c = Math.cos(turn * TAU), s = Math.sin(turn * TAU); g.at({X: [0, c, -s], Y: [0, s, c], Z: [1, 0, 0], o: [0, 0, MID - aside], flip: false}, draw); };
    p.move('hour', () => { about(0, 0, () => { g.mat(BRASS); g.turn([[.0028, PLANE[1]], [.0028, FACE + .0022]], 10); }); W.teeth(g, 'hour', cut); about(0, min / 720, () => hand(g, FACE + .0024, .044, .0036)); });
    p.move('minute', () => { about(0, 0, () => { g.mat(BRASS); g.turn([[.0022, PLANE[0]], [.0022, FACE + .0040], [.0030, FACE + .0044], [.0002, FACE + .0054]], 10); }); W.teeth(g, 'minute', {...cut, rim: .0014}); about(0, (min % 60) / 60, () => hand(g, FACE + .0042, .067, .0026)); });
    p.move('between', () => { about(ASIDE, 0, () => { g.mat(BRASS); g.turn([[.0016, PLANE[0]], [.0016, PLANE[1] + .002]], 8); }); W.teeth(g, 'between', {...cut, link: 'first'}); W.teeth(g, 'between', {...cut, link: 'second', rim: .0009}); });
  },
};

const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
function stone(g, far) {
  g.mat(STONE); g.step = 1;
  g.box([-D - .014, -F, 0], [D + .014, F, .022], {bevel: .003});
  // The case with its swept sides in one piece: half its outline from the foot to under the cap.
  const n = far ? 5 : 12, side = [[F - .012, .022], [F - .012, .034], ...range(0, 1, n).slice(1).map(t => { const q = t * Math.PI / 2; return [H + (F - .012 - H) * (1 - Math.sin(q)), .034 + .076 * (1 - Math.cos(q))]; }), [H, SIZE.high - .030]];
  const ring = [...[...side].reverse().map(([y, z]) => [-y, z]), ...side], N = ring.length;     // over the foot from left to right, seen from the room
  const grain = ([y, z]) => [y, z];
  // Its front has a square hole, and in that a ring down to the round one of the dial.
  const q = R + .0075, n1 = far ? 24 : 40, round = range(0, TAU, n1).slice(0, -1);
  g.fill(ring, ([y, z]) => [D, y, z], {holes: [[-q, MID - q, q, MID + q]], uv: grain, step: 1});
  g.loft([a => q / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), () => R + .006].map(r => round.map(a => [D, r(a) * Math.cos(a), MID + r(a) * Math.sin(a)])), {closeU: true, uv: (i, j) => [round[j % n1] * R, i * .01]});
  g.fill(ring, ([y, z]) => [-D, y, z], {uv: grain, step: 1, flip: true});
  const at = [0]; for (let i = 1; i < N; i++) at.push(at[i - 1] + Math.hypot(ring[i][0] - ring[i - 1][0], ring[i][1] - ring[i - 1][1]));
  g.loft([-D, D].map(x => ring.map(([y, z]) => [x, y, z])), {creaseCol: [1, side.length - 1, side.length, N - 2], uv: (i, j) => [i * 2 * D, at[j]]});
  // Moulding under the cap, and the cap.
  g.box([-D - .008, -H - .008, SIZE.high - .034], [D + .008, H + .008, SIZE.high - .024], {bevel: .003});
  g.box([-D - .020, -H - .0225, SIZE.high - .024], [D + .020, H + .0225, SIZE.high], {bevel: .004});
  // Curved line under the dial, as a bead that stands on the face.
  if (!far) g.tube(range(-1, 1, 12).map(t => [D + .001, t * .062, MID - .072 - .024 * Math.sqrt(Math.max(0, 1 - t * t * .9))]), .0022, 5, {caps: true});
}
// Brass ring, white dial, black Roman figures, glass.
function face(g, far) {
  const N = far ? 24 : 44, x = FACE;
  g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [0, 0, MID], flip: false}, () => {
    g.mat(BRASS); g.turn(far ? [[R + .010, D - .001], [R + .004, D + .009], [R, x]] : [[R + .011, D - .001], [R + .011, D + .003], [R + .008, D + .008], [R + .003, D + .009], [R, D + .006], [R, x]], N);
    const ring = (q, d) => Array.from({length: N}, (_, i) => { const a = i / N * TAU; return g.vertex([q * Math.cos(a), q * Math.sin(a), d], [0, 0, 1], [q * Math.cos(a), q * Math.sin(a)]); }), disc = (rs, d) => { const Q = rs.map(q => ring(q, d)); for (let j = 0; j + 1 < Q.length; j++) for (let i = 0; i < N; i++) { const k = (i + 1) % N; g.tri(Q[j][i], Q[j + 1][i], Q[j + 1][k]); g.tri(Q[j][i], Q[j + 1][k], Q[j][k]); } };
    g.mat(WHITE); disc([.0045, .03, .06, R], x);
    g.mat(INK);
    const stroke = (a, x0, r0, x1, r1, w) => { const c = Math.cos(a), s = Math.sin(a), l = Math.hypot(x1 - x0, r1 - r0), n = [(r1 - r0) / l * w / 2, -(x1 - x0) / l * w / 2], v = [[x0 + n[0], r0 + n[1]], [x1 + n[0], r1 + n[1]], [x1 - n[0], r1 - n[1]], [x0 - n[0], r0 - n[1]]].map(([p, q]) => g.vertex([p * c + q * s, -p * s + q * c, x + .0004], [0, 0, 1], [p, q])); g.tri(v[0], v[1], v[2]); g.tri(v[0], v[2], v[3]); };
    const IN = .050, OUT = .068, wide = {I: .0042, V: .0088, X: .0088};
    'XII I II III IIII V VI VII VIII IX X XI'.split(' ').forEach((t, i) => {
      const a = i / 12 * TAU; let u = -[...t].reduce((s, c) => s + wide[c], 0) / 2;
      for (const c of t) { const m = u + wide[c] / 2, h = wide[c] / 2 - .0012; if (c === 'I') stroke(a, m, IN, m, OUT, .0018); else if (c === 'V') { stroke(a, m - h, OUT, m, IN, .0018); stroke(a, m + h, OUT, m, IN, .0008); } else { stroke(a, m - h, OUT, m + h, IN, .0018); stroke(a, m + h, OUT, m - h, IN, .0008); } u += wide[c]; }
    });
    if (!far) for (let i = 0; i < 60; i++) stroke(i / 60 * TAU, 0, .0725, 0, i % 5 ? .0745 : .0755, i % 5 ? .0006 : .0013);
    g.mat(GLASS); disc([.0002, .04, R], x + .0066);
  });
}
// A plain hand with a swelling two thirds out, and a short tail.
function hand(g, z, long, w) {
  g.mat(INK);
  const S = [[-.014, .0007], [-.009, w * .5], [-.003, w], [.003, w], [.008, w * .45], [long * .6, w * .45], [long * .74, w], [long * .86, w * .35], [long, .0002]];
  for (let i = 0; i + 1 < S.length; i++) { const [a, u] = S[i], [b, v] = S[i + 1], q = [[-u, a], [u, a], [v, b], [-v, b]].map(([p, r]) => g.vertex([p, r, z], [0, 0, 1], [p, r])); g.tri(q[0], q[1], q[2]); g.tri(q[0], q[2], q[3]); }
}
