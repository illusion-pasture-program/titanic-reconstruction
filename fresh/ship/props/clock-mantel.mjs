// Mahogany clock on the chimneypieces of the parlour suites.
//
// H&W st0283, Titanic's parlour B-51, shows it: a dark upright case whose top is one low arch from side to
// side with a heavy moulding over it, a foot moulding, bracket feet that spread, open between them, and a
// white dial in a broad bright ring, its hands at ten past nine. Read on the enlarged print, 1 dot = 2.6 mm
// by the shelf and the height of .28 read before (rooms/parlour-b51.mjs), good to .01. No lead is to be
// seen, so it is taken to have works of its own. Inferred: depth, figures, form of the hands, back. That
// the other parlours had the same clock is inferred too.
// Metres. x to the room, y to the viewer's right, z up from the shelf.
import {works} from '../works.mjs';
import {clockHands, clockwork, glass, romanDial, roundCase} from '../bridge/clocks.mjs';

const WOOD = 'store/mahogany', BRASS = 'store/brass-lacquered', PI = Math.PI, S = .978;
export const SIZE = {wide: .168 * S, foot: .216 * S, high: .280 * S, dial: .114 * S, middle: .161 * S, deep: .105};
export const DRAWN = 9 + 1 / 6;
const H = SIZE.wide / 2, B = SIZE.deep / 2, R = SIZE.dial / 2, Z = SIZE.middle, FACE = B + .004, EAVE = .011;
const FOOT = .036, SPRING = .214 * S, TOP = SIZE.high - EAVE, RISE = TOP - SPRING;
const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
// The arch is part of a circle through both shoulders and the crown.
const RAD = (H * H + RISE * RISE) / (2 * RISE), HALF = Math.asin(H / RAD), arch = (n, out = 0) => range(-HALF, HALF, n).map(a => [(RAD + out) * Math.sin(a), TOP - RAD + (RAD + out) * Math.cos(a)]);

export default {
  name: 'clock-mantel', label: 'Mantel clock of a parlour suite', evidence: 'H&W, st0283: Titanic’s parlour B-51', status: 'photograph',
  note: 'Outline, dial and feet from the print. Depth, figures, the form of the hands and the works are inferred; so is the same clock in the other parlours.',
  mount: 'table', budget: 7000, wear: 1, material: WOOD,
  options: {form: 'plain', hour: DRAWN}, forms: {far: {with: {form: 'far'}, at: 4, budget: 1300}}, joints: {}, look: [B, 0, .14],
  photos: [{file: '../cleanTitanic2/evidence/video-every-picture/stills/st0283.png', crop: [480, 360, 610, 495], note: 'B-51 of Titanic', light: 'day'}],
  works: works(clockwork([FACE, 0, Z], 'its own works, wound by a steward: inferred')),
  draw(g, p) {
    const far = p.with.form === 'far', n = far ? 8 : 24; g.step = 1; g.mat(WOOD);
    // Case: front, back, and one skin over sides and arch, with a small round to the front edge.
    const outline = e => [[-H + e, FOOT], ...arch(n, -e).map(([y, z]) => [Math.max(-H + e, Math.min(H - e, y)), z]), [H - e, FOOT]];
    const skin = [[-B, 0], [B - .003, 0], [B - .0009, .0009], [B, .003]], N = n + 3, rows = skin.map(([x, e]) => outline(e).map(([y, z]) => [x, y, z]));
    const at = [0]; rows[0].forEach((q, i) => { if (i) at.push(at[i - 1] + Math.hypot(q[1] - rows[0][i - 1][1], q[2] - rows[0][i - 1][2])); });
    g.loft(rows, {creaseCol: [1, N - 2], uv: (i, j) => [skin[i][0], at[j]]});
    g.fill(outline(.003), ([y, z]) => [B, y, z], {uv: q => q, flip: true}); g.fill(outline(0), ([y, z]) => [-B, y, z], {uv: q => q});
    // The moulding over the arch: a fillet, a hollow and a round, returned along the sides of the case.
    const eave = far ? [[0, B + .008], [EAVE, B + .010], [EAVE, -B - .002], [0, -B - .002]]
      : [[-.004, B - .001], [-.004, B + .003], [-.001, B + .004], ...range(0, PI / 2, 4).map(t => [-.001 + .006 * (1 - Math.cos(t)), B + .004 + .005 * Math.sin(t)]), [.0062, B + .0098], [EAVE - .0018, B + .0098], [EAVE - .0005, B + .0092], [EAVE, B + .0078], [EAVE, -B - .002], [-.004, -B - .002]];
    const ribs = [...eave].reverse().map(([o, x]) => arch(n, o).map(([y, z]) => [x, y, z])); g.loft(ribs, {creaseRow: ribs.map((_, i) => i).filter(i => i < 5), uv: (i, j) => [i * .004, j / n * 2 * HALF * RAD]});
    for (const s of [-1, 1]) g.fill(eave.map(([o, x]) => [x, o]), ([x, o]) => [x, s * (RAD + o) * Math.sin(HALF), TOP - RAD + (RAD + o) * Math.cos(HALF)], {flip: s > 0, uv: q => q});
    // Foot moulding all round, and four bracket feet that spread to the corner.
    const F = SIZE.foot / 2, round = q => [[B + q, -H - q], [B + q, H + q], [-B - .001, H + q], [-B - .001, -H - q]];
    const step = far ? [[0, .052], [.010, .042], [.010, FOOT - .006], [-.02, FOOT - .006]] : [[0, .0535], [.002, .0520], [.0028, .0485], [.0050, .0455], [.0085, .0440], [.0100, .0420], [.0100, .0360], [.0085, .0345], [.0085, FOOT - .006], [-.02, FOOT - .006]];
    const base = step.map(([o, z]) => round(o).map(([x, y]) => [x, y, z])).reverse(); g.loft(base, {closeU: true, creaseCol: [0, 1, 2, 3], creaseRow: [1], uv: (i, j) => [i * .004, j * .15]});
    const plan = (z, far1) => { const t = z / (FOOT - .006), q = F - H - .0085, o = .0085 + q * (1 - t) ** 2.2; return far1 ? o : o; };
    for (const s of [-1, 1]) {
      const zs = range(0, FOOT - .006, far ? 2 : 6);
      // Front: a bracket whose inner edge is cut in a curve; side: the same, half as long.
      const inner = z => .030 + .022 * (z / (FOOT - .006)) ** 2.4, front = zs.map(z => { const o = plan(z); return [[B + o, s * (H + o - inner(z)), z], [B + o, s * (H + o), z]]; }), side = zs.map(z => { const o = plan(z); return [[B + o, s * (H + o), z], [B + o - inner(z), s * (H + o), z]]; });
      g.loft(front, {flip: s < 0, both: true, uv: (i, j) => [front[i][j][2], front[i][j][1]]}); g.loft(side, {flip: s < 0, both: true, uv: (i, j) => [side[i][j][2], side[i][j][0]]});
      g.loft(zs.map((z, i) => [[B + plan(z) - .009, front[i][0][1], z], front[i][0]]), {flip: s < 0, both: true}); // the thickness of the board, seen from below and from the middle
      const rear = zs.map(z => { const o = plan(z); return [[-B + inner(z), s * (H + o), z], [-B, s * (H + o), z]]; }); g.loft(rear, {flip: s < 0, both: true, uv: (i, j) => [rear[i][j][2], rear[i][j][0]]});
      g.box([-B, s > 0 ? H - .012 : -H - .008, 0], [-B + .014, s > 0 ? H + .008 : -H + .012, FOOT - .005], {bevel: .001});
    }
    // Dial in its ring, with the hinge of the glass to the left and its catch to the right.
    g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [0, 0, Z], flip: false}, () => {
      g.mat(BRASS); roundCase(g, far ? [[R + .010, B], [R + .007, B + .010], [R, FACE]] : [[R + .0105, B - .001], [R + .0105, B + .0028], [R + .0090, B + .0042], [R + .0078, B + .0076], [R + .0056, B + .0102], [R + .0032, B + .0106], [R + .0014, B + .0092], [R + .0006, B + .0072], [R, FACE]], far ? 20 : 56);
      if (!far) { for (const z of [-.007, .007]) g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [B + .0035, -R - .0125, z], flip: false}, () => g.turn([[0, -.0055], [.0022, -.0052], [.0022, .0052], [0, .0055]], 8)); g.box([B, R + .010, -.004], [B + .004, R + .016, .004], {bevel: .001}); }
      romanDial(g, R, FACE, {far, h: R * .19}); clockHands(g, p, R, FACE + .0006, p.with.hour, {far}); glass(g, R + .0008, B + .0092, .0022, far);
    });
    // Two winding holes with brass eyes, below the middle.
    if (!far) for (const s of [-1, 1]) { g.mat(BRASS); g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [FACE + .0003, s * R * .33, Z - R * .30], flip: false}, () => g.turn([[.0024, 0], [.0024, .0006], [.0015, .0006]], 12)); g.mat('store/ink-black'); g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [FACE + .0004, s * R * .33, Z - R * .30], flip: false}, () => g.turn([[.0016, 0], [0, .0001]], 12)); }
  },
};
