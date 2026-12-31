// Frame of a rowing machine: two rails, a foot board with its strap, and the seat that rolls.
//
// The seat runs on four white rollers, two to an axle, on ledges inside the rails; the ends of the
// ledges stop it. The rower pushes himself off from the board and pulls the two oars (gym-oar).
//
// Axes: x from the end by the foot board to the far end, y across, z up from the deck.
import {works} from '../works.mjs';
import {FINE, TAU, BLACK, BRIGHT, STEEL, HIDE, range, mix, sides, turnY, bar, nut, slab, strap, place} from './_gym.mjs';

const WOOD = 'store/mahogany-dark', L = 1.53, W = .121, T = .014, LEDGE = .116, R = .0275, SEAT = {x: 1.20, a: .088, y: .090}, AX = LEDGE + R + .0004, STEP = .52, WAY = [-.44, .10];

export const drive = works({
  parts: {seat: {slide: [1, 0, 0], limits: WAY}, ...Object.fromEntries([['front', -1], ['back', 1]].map(([k, s]) => [k, {turn: [0, 1, 0], at: [SEAT.x + s * SEAT.a, 0, AX], on: 'seat'}]))},
  links: ['front', 'back'].map(k => ({name: k, rope: [k, 'seat'], radius: R, winds: 1})), // they roll: the way of the seat is the round of the roller
  touch: [['front', -1], ['back', 1]].flatMap(([k, s]) => [[k, 'seat', 'the axle in its two brackets', {at: [SEAT.x + s * SEAT.a, 0, AX], r: .13, on: 'seat'}], [k, 'frame', 'the rollers stand on the ledges', {at: [SEAT.x + s * SEAT.a, 0, LEDGE], r: .12, on: 'seat'}]]),
  driver: {part: 'seat', unit: 'metres', from: WAY[0], to: WAY[1], rest: 0, secs: 1.3, by: 'the legs of the rower'},
});

export default {
  name: 'gym-rower', label: 'Frame of the rowing machine', evidence: 'H1730 (Titanic, 1912), print st0217, by its fitted camera; st0231, Titanic', status: 'photograph',
  note: 'Rails with their step, feet, turned cross bars, foot board with strap, buckle and stay, white rollers, dished seat and the white oval on the outer rail are seen; the oval is not legible. The strips of brass on the ledges are inferred.',
  mount: 'floor', budget: 6000, wear: 1, material: WOOD, options: {form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 2, budget: 12500}, far: {with: {form: 'far'}, at: 10, budget: 900}}, look: [.75, 0, .15], works: drive,
  photos: [{file: 'harland-wolff/H1730.jpg', crop: [370, 675, 630, 870], note: 'Titanic, 1912', light: 'day'}],
  draw(g, p) {
    const F = FINE[p.with.form] ?? FINE.plain, n = v => sides(F, v), box = (a, b, bevel = .002) => g.box(a, b, {bevel: F.far ? 0 : bevel}); g.step = .4; g.mat(WOOD);
    // Rails: high along the way of the seat, a step down beside the foot board, the far end cut in
    // a hollow down to its foot; under them three feet with a gap between.
    const arc = (x0, z0, x1, z1, k) => F.far ? [[x1, z1]] : range(0, Math.PI / 2, 5).slice(1).map(q => k ? [mix(x0, x1, Math.sin(q)), mix(z0, z1, 1 - Math.cos(q))] : [mix(x0, x1, 1 - Math.cos(q)), mix(z0, z1, Math.sin(q))]);
    const P = [[0, 0], [.10, 0], ...arc(.10, 0, .125, .028, false), [STEP - .075, .028], ...arc(STEP - .075, .028, STEP - .055, 0, true), [STEP + .03, 0], ...arc(STEP + .03, 0, STEP + .055, .028, false), [L - .165, .028], ...arc(L - .165, .028, L - .14, 0, true), [L, 0], [L, .034], ...arc(L, .034, L - .052, .098, true), [L - .052, .118], [L - .062, .138], [STEP + .012, .138], [STEP, .128], [STEP, .100], [.030, .100], ...arc(.030, .100, 0, .060, false)];
    for (const s of [1, -1]) { slab(g, P, s * W - T, s * W + T); const y = s * (W - T); box([STEP + .06, Math.min(y, y - s * .030), LEDGE - .020], [L - .075, Math.max(y, y - s * .030), LEDGE], .001); if (!F.far) { for (const x of [STEP + .06, L - .087]) box([x, Math.min(y, y - s * .030), LEDGE - .001], [x + .012, Math.max(y, y - s * .030), LEDGE + .014], .001); } }
    if (!F.far) { g.mat('store/brass-dull'); for (const s of [1, -1]) { const y = s * (W - T - .0245); g.box([STEP + .073, y - .0035, LEDGE - .0002], [L - .088, y + .0035, LEDGE + .0002], {}); } g.mat('store/enamel-white'); g.at({X: [1, 0, 0], Y: [0, 0, 1], Z: [0, -1, 0], o: [1.02, -W - T, .086], flip: false}, () => g.loft([[1, 0], [1, .0012], [.0, .0016]].map(([k, z]) => range(0, TAU, F.near ? 24 : 14).slice(0, -1).map(q => [.017 * k * Math.cos(q), .026 * k * Math.sin(q), z])), {closeU: true}));
      for (const s of [1, -1]) for (const [x, z] of [[.055, .055], [.40, .062], [STEP + .02, .060], [L - .03, .026], [L - .10, .070]]) nut(g, F, [x, s * (W + T), z], [0, s, 0], .0055); }
    // Turned cross bars.
    g.mat(WOOD); for (const [x, z] of [[.075, .055], [.455, .066], [L - .10, .070]]) turnY(g, x, z, F.far ? [[.018, -W + T], [.018, W - T]] : [[.014, -W + T - .001], [.016, -.095], [.020, -.070], [.017, -.028], [.014, -.014], [.021, -.010], [.021, -.004], [.016, -.002], [.016, .002], [.021, .004], [.021, .010], [.014, .014], [.017, .028], [.020, .070], [.016, .095], [.014, W - T + .001]], n(18));
    // Foot board: leans to the near end, round at its upper corners, on two cleats.
    const tilt = .95, B = {X: [0, 1, 0], Y: [-Math.sin(tilt), 0, Math.cos(tilt)], Z: [Math.cos(tilt), 0, Math.sin(tilt)], o: [.405, 0, .050], flip: false}, w = .103, H = .240; g.at(B, () => {
      const E = [[-w, 0], [w, 0], [w, .095], [w + .012, .145], ...range(0, Math.PI / 2, F.far ? 1 : 6).map(q => [w - .035 + .047 * Math.cos(q), H - .047 + .047 * Math.sin(q)]), ...range(Math.PI / 2, Math.PI, F.far ? 1 : 6).map(q => [-w + .035 + .047 * Math.cos(q), H - .047 + .047 * Math.sin(q)]), [-w - .012, .145], [-w, .095]]; g.fill(E, ([x, y]) => [x, y, .010], {step: 9}); g.fill(E, ([x, y]) => [x, y, -.010], {step: 9, flip: true}); g.loft([-.010, .010].map(z => E.map(([x, y]) => [x, y, z])), {closeU: true});
      if (F.far) return; for (const s of [1, -1]) box([s * .070 - .012, .02, -.034], [s * .070 + .012, .19, -.0095]); g.mat(HIDE); // strap over both feet, through two slots; its buckle, and the stay in the middle
      const Y = t => .140 + .020 * Math.sin(t * TAU), way = range(0, 1, F.near ? 26 : 14).map(t => [mix(-.112, .112, t), Y(t), .0115 + .040 * Math.abs(Math.sin(t * TAU)) ** .8]); strap(g, way, [0, .96, .28], .024, .0035); for (const s of [1, -1]) { strap(g, [[s * .112, Y(0), .0115], [s * .1185, Y(0), .004], [s * .1185, Y(0), -.008], [s * .108, Y(0), -.0125]], [0, 1, 0], .024, .0035); }
      g.mat('store/brass-dull'); { const q = way[Math.round(way.length * .16)]; for (const [a, b] of [[[-.012, -.016], [.012, -.016]], [[.012, -.016], [.012, .016]], [[.012, .016], [-.012, .016]], [[-.012, .016], [-.012, -.016]]]) bar(g, [q[0] + a[0], q[1] + a[1], q[2] + .003], [q[0] + b[0], q[1] + b[1], q[2] + .003], .0021, 5); } g.mat(BRIGHT); bar(g, [0, .110, .010], [0, .173, .010], .006, 8); for (const y of [.117, .167]) g.at(place(0, y, .010), () => g.turn([[.010, 0], [.010, .005], [0, .009]], n(12)));
    });
    p.move('seat', () => {
      // Dished seat, cheeks under it that carry the axles.
      const z = AX + R + .016, N = F.far ? 4 : F.near ? 18 : 9, C = F.far ? 2 : 6, top = (u, v) => z + .040 + .008 * v * v - .013 * Math.cos(v * Math.PI / 2) * (1 - .55 * u) - .006 * Math.cos(v * Math.PI * 1.5) ** 2 * (1 - Math.abs(v)); g.mat(WOOD); const half = v => .118 - .012 * v * v - .030 * v ** 10, rows = range(-1, 1, N).map(v => range(-1, 1, C).map(u => [SEAT.x + half(v) * u, .160 * v, top(u, v)]));
      g.loft(rows); const low = rows.map(r => r.map(([x, y]) => [x, y, z + .004])); g.loft(low, {flip: true}); for (const j of [0, C]) g.loft([low.map(r => r[j]), rows.map(r => r[j])], {flip: j === 0}); for (const i of [0, N]) g.loft([low[i], rows[i]], {flip: i > 0});
      for (const s of [1, -1]) { if (!F.far) box([SEAT.x - .104, s * .062 - .008, z - .020], [SEAT.x + .104, s * .062 + .008, z + .005]); g.mat(BLACK); for (const e of [1, -1]) box([SEAT.x + e * SEAT.a - .010, s * .0745 - .0022, AX - .011], [SEAT.x + e * SEAT.a + .010, s * .0745 + .0022, z + .006], .0008); g.mat(WOOD); }
    });
    for (const [k, s] of [['front', -1], ['back', 1]]) p.move(k, () => { const x = SEAT.x + s * SEAT.a; g.mat(STEEL); turnY(g, x, AX, [[0, -.1055], [.0065, -.105], [.0065, -.1015], [.0045, -.101], [.0045, .101], [.0065, .1015], [.0065, .105], [0, .1055]], n(10)); g.mat('store/porcelain'); for (const e of [1, -1]) turnY(g, x, AX, [[.0047, e * SEAT.y - .009], [R - .004, e * SEAT.y - .009], [R, e * SEAT.y - .005], [R, e * SEAT.y + .005], [R - .004, e * SEAT.y + .009], [.0047, e * SEAT.y + .009]], n(28)); });
  },
};
