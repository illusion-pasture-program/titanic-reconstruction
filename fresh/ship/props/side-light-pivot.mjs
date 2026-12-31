// The large light that turns on two pins: Utley's, in the staterooms of C and D and in
// the second-class saloon. After two of them still in the Big Piece of Titanic, and
// after two loose holders, artifacts 87/0180 and 00/0348. Page: crew/props/side-light.md.
//
// Why the hole is round and the glass is not: everything of the holder lies within one
// circle about the middle, so it turns through the round ring without a sash or a hinge.
// The straight sides close against two flat pieces between ring and holder, on the left
// one from outside, on the right one from inside, or it could not turn: inferred; from
// outside the two flat pieces are seen in the Big Piece.
import {works} from '../works.mjs';
import {PLATE} from '../structure/lights.mjs';
import {TAU, LEAD, TURNS, BOLT, DARK, RUBBER, FINE, facing, flat, stem, ringNut, glassOf, tilted, backing, room, seatRing} from './_side-light.mjs';

// Outline: a circle of radius R cut off at both sides at W. Glass 19 x 24.5 in clear.
export const HOLE = .3555, AXIS = .105, IN = .075, OUT = .135;         // AXIS: glass .13 behind the outer face of the plate, st0406
export const CLEAR = [.2415, .311], HOLDER = [.2775, .342], BODY = [.2800, .346], CASE = [.2920, .357];
const FLANGE = .425, CIRCLE = .395, SCREWS = 22;                  // both read on the Big Piece
const LUG = .252, FACE_X = .150, STEM = .100, BLOCK = [.293, .312], NUT = LUG + (BLOCK[1] - LUG); // where the nut bears
const STAY = [.156, -.366];

// m steps over each round end, k along each straight side.
export const outline = ([w, R], m, k) => {
  const a = Math.acos(w / R), r = [];
  for (const s of [0, Math.PI]) {
    for (let i = 0; i <= m; i++) { const t = s + a + (Math.PI - 2 * a) * i / m; r.push([R * Math.cos(t), R * Math.sin(t)]); }
    for (let i = 1; i < k; i++) { const t = -a + 2 * a * i / k, q = s ? 1 : -1; r.push([q * w, q * w * Math.tan(t)]); }
  }
  return r;
};
// Stage by stage, for both sides at once is one hand too many: right, then left.
const S = [[0, 14, 21], [21, 35, 42]];
const hand = (to, law) => ({name: 'hand to ' + to, cam: ['hand', to], law: [[-1, law[0][1]], ...law, [101, law.at(-1)[1]]]});
const parts = {hand: {turn: [1, 0, 0], at: [0, 0, 0], hidden: true}, light: {turn: [0, 0, 1], at: [AXIS, 0, 0]}, stay: {turn: [0, 1, 0], at: [STAY[0], 0, STAY[1]]}}, links = [], touch = [];
[1, -1].forEach((s, i) => {
  const [a, m, e] = S[i];
  parts['bolt-' + i] = {turn: [0, 0, 1], at: [FACE_X, s * LUG, 0], on: 'light'};
  parts['run-' + i] = {slide: [0, s, 0], on: 'bolt-' + i, hidden: true};
  parts['nut-' + i] = {turn: [0, s, 0], at: [FACE_X, s * LUG, 0], on: 'run-' + i};
  touch.push(['bolt-' + i, 'nut-' + i, 'thread', {at: [FACE_X, s * (NUT + .014), 0], on: 'bolt-' + i, r: .034}], ['bolt-' + i, 'light', 'its pin in the lugs', {at: [FACE_X, s * LUG, 0], on: 'light', r: .024}], ['light', 'frame', 'its pins in the blocks', {at: [AXIS, 0, s * .373], r: .036}]);
  links.push(hand('nut-' + i,[[a, 0], [m, 360 * TURNS]]), hand('run-' + i, [[a, 0], [m, TURNS * LEAD]]), hand('bolt-' + i, [[m, 0], [e, s * -180]]));
});
links.push(hand('stay', [[42, 0], [48, 118]]), hand('light', [[48, 0], [100, 90]]));

export default {
  name: 'side-light-pivot', label: 'Side light that turns on two pins',
  evidence: 'Two of these still in the Big Piece of Titanic, inside and outside; loose holders 87/0180 and 00/0348; Mark Chirnside for the size of the glass on Olympic', status: 'photograph',
  note: 'How the straight sides close, the grip of the nuts, the pitch of the thread and the thickness of the metal are inferred.',
  mount: 'wall', up: 1.5, budget: 5200, wear: 2, material: DARK, look: [.1, 0, 0],
  options: {form: 'plain', sea: false, room: false, lean: 0},
  forms: {near: {with: {form: 'near'}, at: 1.6, budget: 13000}, far: {with: {form: 'far'}, at: 12, budget: 1040}},
  photos: [{file: 'side-lights/pivot-holder-with-glass-00-0348.jpg', note: 'The holder with its bolts swung out, as when it is shut'}, {file: 'side-lights/big-piece-two-lights-inside-upright.jpg', crop: [592, 35, 1142, 645], note: 'In the Big Piece, turned the right way up',
    points: [[OUT, .292, -.2054, 1102, 490], [OUT, .292, .2054, 1084, 180], [OUT, -.292, -.2054, 675, 490], [OUT, -.292, .2054, 680, 195], [.014, .425, 0, 1132, 362], [.014, -.425, 0, 605, 355], [OUT + .010, .058, -.408, 940, 632], [OUT + .010, -.058, -.408, 846, 632], [OUT + .010, .058, .408, 914, 45], [OUT + .010, -.058, .408, 829, 47]]}],
  works: works({parts, links, touch, driver: {part: 'hand', unit: 'degrees', from: 0, to: 100, rest: 0, secs: 16, by: 'by hand: two ring nuts, the stay at the foot, then the light; the time is a guess'}}),
  draw(g, p) { tilted(g, p, () => light(g, p)); },
};
function light(g, p) {
    const F = FINE[p.with.form], far = p.with.form === 'far', near = p.with.form === 'near', m = near ? 20 : far ? 4 : 11, side = near ? 10 : far ? 3 : 6, n = 2 * (m + side), glass = glassOf(p.with), corners = [0, m, m + side, 2 * m + side];
    const circle = r => outline(HOLDER, m, side).map(([y, z]) => { const k = r / Math.hypot(y, z); return [y * k, z * k]; });
    // Rows of [x, ring], a closed profile with its outside on the right.
    const solid = rows => g.loft(rows.map(([x, r]) => r.map(([y, z]) => [x, y, z])), {closeU: true, ...flat(rows.map(([x, r]) => r.map(([y, z]) => [x, y, z]))), creaseRow: rows.map((_, i) => i).slice(1, -1), creaseCol: corners});
    const [B, C, H, I] = [BODY, CASE, HOLDER, CLEAR].map(o => outline(o, m, side));
    // The fixed part: spigot through the plate, round flange, straight-sided casing.
    if (p.with.room) { backing(g, room('pivot').plate, seatRing('pivot'), p.with.room); g.mat(DARK); solid([[0, circle(FLANGE)], [.012, circle(FLANGE)], [.014, circle(FLANGE - .002)], [.014, C], [OUT - .003, C], [OUT, C.map(([y, z]) => [y * .992, z * .992])], [OUT, B], [IN + .004, B]]); }
    g.mat(DARK);
    if (!p.with.room) solid([[.010, circle(HOLE - .012)], [-PLATE + .003, circle(HOLE - .009)], [-PLATE + .003, circle(HOLE - .002)], [0, circle(HOLE - .002)], [0, circle(FLANGE)], [.012, circle(FLANGE)], [.014, circle(FLANGE - .002)], [.014, C], [OUT - .003, C], [OUT, C.map(([y, z]) => [y * .992, z * .992])], [OUT, B], [.010, B], [.010, circle(HOLE - .012)]]);
    // The two flat pieces the straight sides close on.
    const z = Math.sqrt(BODY[1] ** 2 - BODY[0] ** 2) - .004;
    g.box([IN - .008, -BODY[0] - .003, -z], [IN - .001, -.263, z], {bevel: far ? 0 : .001}); for (const k of [1, -1]) { const w = [k * .026, k * z].sort((a, b) => a - b); g.box([OUT + .0005, .263, w[0]], [OUT + .005, BODY[0] + .006, w[1]], {bevel: far ? 0 : .001}); } // open at the lugs, which swing out through it
    if (!far) for (let i = 0; i < SCREWS; i++) { const a = (i + .5) / SCREWS * TAU; g.at(facing(.0138, CIRCLE * Math.cos(a), CIRCLE * Math.sin(a)), () => near ? g.turn([[.0105, 0], [.0105, .007], [.008, .0085], [.0055, .0085], [.005, .012], [.0003, .0125]], 6) : g.turn([[.0102, 0], [.009, .008], [.0003, .011]], 5)); }
    // Blocks that hold the pins, at the head and the foot.
    for (const s of [1, -1]) { const q = [s > 0 ? .3475 : -.408, s > 0 ? .408 : -.3475]; g.box([OUT - .058, -.058, q[0]], [OUT + .010, .058, q[1]], {bevel: far ? 0 : .003}); }
    // Forks at both sides for the bolts.
    if (!far) for (const s of [1, -1]) for (const k of [1, -1]) { const y = [s * BLOCK[0], s * BLOCK[1]].sort((a, b) => a - b), w = [k * .0095, k * .024].sort((a, b) => a - b); g.box([OUT - .035, y[0], w[0]], [FACE_X + .013, y[1], w[1]], {bevel: far ? 0 : .002}); }
    if (!far) for (const s of [1, -1]) { const y = [s * BLOCK[0], s * BLOCK[1]].sort((a, b) => a - b); g.box([OUT - .035, y[0], -.0095], [FACE_X - .012, y[1], .0095]); }
    // The stay at the foot: two prongs and a bar with a head, thrown down before the light can turn.
    if (!far) g.box([OUT + .010, -.040, STAY[1] - .012], [STAY[0] - .009, .040, STAY[1] + .012]);
    p.move('stay', () => {
      g.mat(DARK); if (far) return g.box([STAY[0] - .005, -.024, STAY[1]], [STAY[0] + .005, .024, STAY[1] + .090]);
      g.tube([[STAY[0], -.057, STAY[1]], [STAY[0], .057, STAY[1]]], .0085, F.t, {caps: true});
      // Lengths by the Big Piece: prongs 9 cm, the bar between them 12.5 with a head of 6.5.
      for (const y of [-.050, .050]) g.box([STAY[0] - .005, y - .0068, STAY[1]], [STAY[0] + .005, y + .0068, STAY[1] + .088], {bevel: .0015});
      g.box([STAY[0] - .005, -.009, STAY[1]], [STAY[0] + .005, .009, STAY[1] + .116], {bevel: .0015}); g.box([STAY[0] - .006, -.032, STAY[1] + .114], [STAY[0] + .006, .032, STAY[1] + .126], {bevel: .002});
    });
    p.move('light', () => {
      g.mat(DARK); const e = ([y, z], k) => { const r = Math.hypot(y, z); return [y * (1 + k / r), z * (1 + k / r)]; };
      const J = I.map(q => e(q, .007)), K = I.map(q => e(q, .012));
      solid([[IN + .006, I], [IN + .003, I.map(q => e(q, .003))], [IN + .003, H], [OUT - .003, H], [OUT, H.map(q => e(q, -.003))], [OUT, K], [OUT - .006, J], [IN + .038, J], [IN + .036, I], [IN + .006, I]]);
      if (!far) for (const s of [1, -1]) g.tube([[AXIS, 0, s * .339], [AXIS, 0, s * .386]], .0135, F.t + 4, {caps: true});
      if (!far) for (const s of [1, -1]) for (const k of [1, -1]) { const w = [k * .0090, k * .0205].sort((a, b) => a - b), y = [s * (LUG - .013), s * (LUG + .010)].sort((a, b) => a - b); g.box([OUT - .008, y[0], w[0]], [FACE_X + .006, y[1], w[1]], {bevel: far ? 0 : .003}); if (!far) g.tube([[FACE_X, s * LUG, w[0] - (k < 0 ? .002 : 0)], [FACE_X, s * LUG, w[1] + (k > 0 ? .002 : 0)]], .0045, F.t, {caps: true}); }
      // One inch of glass, bedded in the rim. Open rings, or the baker leaves it dark (#1616).
      for (const [x, s, mat] of [[IN + .008, -1, glass[0]], [IN + .033, 1, glass[1]]]) {
        if (!mat) continue; g.mat(mat); const N = [s, 0, 0], put = k => I.map(([y, z]) => g.vertex([x, y * k, z * k], N, [.5 + y * k / .8, .5 + z * k / .8])), o = g.vertex([x, 0, 0], N, [.5, .5]), a = put(.6), b = put(1.004), T = (i, j, k) => s > 0 ? g.tri(i, j, k) : g.tri(i, k, j);
        for (let i = 0; i < n; i++) { const j = (i + 1) % n; T(o, a[i], a[j]); T(a[i], b[i], b[j]); T(a[i], b[j], a[j]); }
      }
      if (!far) { g.mat(RUBBER); for (const s of [1, -1]) { const x = s > 0 ? OUT : IN; g.box([x - (s > 0 ? .0002 : .001), s > 0 ? .264 : -.276, -z], [x + (s > 0 ? .0005 : .003), s > 0 ? .276 : -.264, -.024]); g.box([x - (s > 0 ? .0002 : .001), s > 0 ? .264 : -.276, .024], [x + (s > 0 ? .0005 : .003), s > 0 ? .276 : -.264, z]); } }
    });
    [1, -1].forEach((s, i) => {
      // In the frame of a lug: X along the bolt, outward; Z across it.
      const L = {X: [0, s, 0], Y: [-s, 0, 0], Z: [0, 0, 1], o: [FACE_X, s * LUG, 0], flip: false};
      if (far) { p.move('bolt-' + i, () => { g.mat(DARK); g.at(L, () => g.box([0, -.008, -.012], [STEM, .008, .012])); }); p.move('nut-' + i, () => {}); return; }
      p.move('bolt-' + i, () => { g.mat(DARK); g.at(L, () => stem(g, 0, STEM, F)); });
      p.move('nut-' + i, () => { g.mat(DARK); g.at({X: [0, s, 0], Y: [0, 0, 1], Z: [s, 0, 0], o: L.o, flip: false}, () => ringNut(g, NUT - LUG + .0003, F, 1.5)); }); // its ring lies flat to the wall, as in the Big Piece
    });
}
