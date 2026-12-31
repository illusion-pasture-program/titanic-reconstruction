// A-37 by her own two pictures (Father Browne, st0375 and st0376), and A-36, its mirror on the
// plan. What each picture shows, and how well, is in crew/photos/a37.json; the joinery with its
// sizes in cabin-kit.mjs. Only the after wall, its step, and the bed's end of the inboard wall
// are in the pictures, and a piece of the forward wall in the glass of the dresser. The other
// walls follow them: inferred.
//
// These walls are NOT the pattern of the ordinary cabin: six pictures of Olympic's have narrow
// panels from skirting to cornice and no dado. The furniture is (crew/briefs/cabins-first.md).
import {place} from '../core.mjs';
import {roomOf, itemsIn} from '../plan.mjs';
import {flatOf} from '../overhead.mjs';
import {RECESS_WINDOW} from '../house-plan.mjs';
import {PI, SIZES, divide, dado, field, border, cornice, cap, skirting, arris, plugs} from './cabin-kit.mjs';
import {sheet, reveal} from '../rooms/restaurant-lib.mjs';
import {WHITE, carpet, doorFace, leaf, lining, lock, sill} from './first-kit.mjs';

export const A37 = 'cabin-a-37', A36 = 'cabin-a-36';
export const takes = [A37, A36].flatMap(id => ['wall', 'door', 'floor', 'lamp', 'things'].map(p => `cabins/A/${id}#${p}`));
const EV = 'st0375 and st0376 (Father Browne, Titanic A-37)', PLAIN = {...WHITE, orn: false, wood: SIZES.paint}, WARM = [1, .74, .46];
// Metres on the plan of A-37. The step: NARA sheet A, where the wall of the house comes in
// aft and turns outboard; its arris by the camera.
export const STEP = {y: -8.20, face: 89.923}, TURN = 4 * PI / 180;
// TURN: the marks of st0375 disagree. Walls and outlines of the dresser want 5 to 6 degrees (+- 1.3). With
// the saved camera the jamb in its glass wants about 2, and the outlines then lie 11 dots off, not 9.
// Camera and dresser solved together with both kinds of marks give 2.7 +- 1.2, but only with the step .2 m
// off its place in NARA; with the step held there, the jamb misses NARA's by .17 to .29 m at any turn tried
// up to 4. So 2 is no better founded, and 4 stays (out/cabin-third/joint.py, joint-saved.py, joint-step.py).
const [X0, X1, Y0, Y1, L0, L1, B] = [89.733, 92.89, -9.727, -6.243, 92.99, 95.02, -7.277];

export const views = {
  'first-a37': {name: 'A-37, from the washstand', group: 'First-class cabins', eye: [92.55, -7.75, 26.62], target: [89.8, -7.45, 26.25], fov: 72},
  'first-a37-forward': {name: 'A-37, towards the door', group: 'First-class cabins', eye: [90.55, -8.1, 26.65], target: [92.9, -7.3, 26.3], fov: 74},
  'first-a36': {name: 'A-36, the mirror of A-37', group: 'First-class cabins', eye: [92.55, 7.75, 26.62], target: [89.8, 7.45, 26.25], fov: 72},
};
const MIRROR = {X: [1, 0, 0], Y: [0, -1, 0], Z: [0, 0, 1], o: [0, 0, 0], flip: true}, SAME = place(0, 0, 0);

export function a37(s) { room(s, A37, 1); room(s, A36, -1); }

function room(s, id, k) {
  const r = roomOf(id), top = flatOf(id), base = 'first/' + id.slice(6).replace('-', ''), own = k > 0, at = (x, y, z = 0) => [x, y, r.floor(x) + z], M = own ? SAME : MIRROR;
  const ev = own ? EV : EV + '; the plan has A-36 as the mirror of A-37', P = (n, o, draw) => s.part({id: `${base}-${n}`, parent: base, material: SIZES.paint, evidence: ev, status: 'inferred', ...o}, g => g.at(M, () => draw(g)));
  s.part({id: base, name: `First-class cabin ${id.slice(6).toUpperCase()}`, parent: 'first', material: SIZES.paint, evidence: ev, status: own ? 'photograph' : 'inferred'});
  // A wall from p to q, the room on its left.
  const wall = (g, p, q, draw) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], z = r.floor(p[0]); g.at({X: [e[0], e[1], (r.floor(q[0]) - z) / l], Y: [-e[1], e[0], 0], Z: [0, 0, 1], o: [p[0], p[1], z], flip: false}, () => { const was = g.step; g.step = Math.min(was, .25); draw(l); g.step = was; }); };
  const dress = (g, l, ops, list) => { dado(g, l, ops, list ?? []); field(g, l, top, ops, list ?? []); for (const o of ops) border(g, o); };
  const spans = (l, ops) => { const out = []; let a = 0; for (const o of [...ops].sort((p, q) => p.a - q.a)) { out.push(...divide(a, o.a - .03)); a = o.b + .03; } return [...out, ...divide(a, l)]; };
  const open = (a, b, lo = 0, hi = 2.02, type = 'door') => ({a, b, lo, hi, type});

  P('floor', {name: 'Carpet', material: 'firstCarpetPlain', evidence: 'Dark, with a small mottled figure: st0375. The cloth is that of the piece from a C deck stateroom', note: 'The figure in the picture has no lines. That carpet has a trellis, so it is not the same'}, g => { for (const R of [[[X0, Y1], [X0, STEP.y], [STEP.face, STEP.y], [STEP.face, Y0], [X1, Y0], [X1, Y1]].reverse(), [[L0, B], [L1, B], [L1, Y1], [L0, Y1]]]) carpet(g, R, (x, y) => at(x, y, .005), {seam: X0, kind: 'carpetPlain'}); });
  P('after', {name: 'After wall with its step', status: own ? 'photograph' : 'inferred', note: 'Broad double-framed panel behind the dresser, flat stile, plain field to the corner; the dado of dark wood, mahogany by its likeness to the furniture'}, g => {
    wall(g, [X0, Y1], [X0, STEP.y], l => { const u = y => Y1 - y, list = [[u(-6.31), u(-6.805), 'plain'], [u(-6.956), u(-8.149)]]; dress(g, l, [], list); g.mat(SIZES.paint); g.box([0, 0, SIZES.cap], [SIZES.strip, .010, SIZES.cornice[0]], {bevel: .002, skip: '-y-z+z'}); g.quad([u(-6.870) + .0015, .0008, SIZES.panel[0]], [-.003, 0, 0], [0, 0, SIZES.panel[1] - SIZES.panel[0]]); plugs(g, u(-6.943)); g.put('prop/push-bell', u(-6.725), .001, 1.41, PI / 2, {stand: 'first/push'}); g.put('prop/lamp-bell-cabin', u(-7.566), .002, 1.925, PI / 2); });
    const c = SIZES.chamfer; // return and front of the step stop short of the arris
    for (const [p, q, list] of [[[X0, STEP.y], [STEP.face - c, STEP.y], []], [[STEP.face, STEP.y - c], [STEP.face, Y0], [[.075, 1.40]]]]) wall(g, p, q, l => { g.mat(SIZES.wood); sheet(g, l, SIZES.capFoot + .01); g.mat(SIZES.paint); g.at(place(0, 0, SIZES.capFoot + .01), () => sheet(g, l, top - SIZES.capFoot - .01)); field(g, .001, top, [], list); dado(g, .001, [], list); });
    g.at(place(STEP.face, STEP.y, r.floor(STEP.face)), () => arris(g, top));
    g.mat(SIZES.wood); g.at(place(0, 0, r.floor(STEP.face)), () => { for (const run of [cap, skirting]) run(g, [[STEP.face, Y0], [STEP.face, STEP.y], [X0, STEP.y]]); });
  });
  P('walls', {name: 'Other walls', note: 'After the after wall. Of the inboard one st0376 shows the dado with its groove and a white field over the bed; of the forward one the glass shows the panel over the door, the height of the panels and the cornice'}, g => {
    const W = open(90.837 - STEP.face, 91.787 - STEP.face, .98, 2.17, 'window'), D = open(-7.136 - Y0, -6.385 - Y0);
    wall(g, [STEP.face, Y0], [X1, Y0], l => { dress(g, l, [W], spans(l, [W])); g.mat(SIZES.paint); reveal(g, W, .05); });
    wall(g, [X1, Y0], [X1, Y1], l => { dress(g, l, [D], spans(l, [D])); g.put('prop/switch-plate-first', D.a - .10, .002, 1.73, PI / 2, {stand: 'first/push'}); });
    wall(g, [X1, Y1], [X0, Y1], l => { dress(g, l, [], spans(l, [])); g.put('prop/net-pocket', X1 - 90.36, .0015, 1.17, PI / 2); });
    const T = open(93.655 - L0, 94.355 - L0), C = open(L1 - 94.828, L1 - 94.038), I = open(Y1 + 6.385, Y1 + 7.136), m = -RECESS_WINDOW.y - B, A = open(m - RECESS_WINDOW.w / 2, m + RECESS_WINDOW.w / 2, RECESS_WINDOW.foot, RECESS_WINDOW.foot + RECESS_WINDOW.h, 'window');
    wall(g, [L0, B], [L1, B], l => { dress(g, l, [T], spans(l, [T])); sill(g, T, 'carpetPlain'); lining(g, T, PLAIN, -.10, 0); leaf(g, T, PLAIN, PLAIN, 'b'); });
    wall(g, [L1, B], [L1, Y1], l => { dress(g, l, [A], []); g.mat(SIZES.paint); reveal(g, A, .05); });
    wall(g, [L1, Y1], [L0, Y1], l => { dress(g, l, [C], spans(l, [C])); sill(g, C, 'carpetPlain'); lining(g, C, PLAIN, -.10, 0); // The hall of the after stair draws the other face of this leaf; the page swings the two as one.
      g.leaf([C.a + .003, -.05], [C.b - .003, -.05], '', () => g.at(place(C.a + .003, -.032, .008), () => { const w = C.b - C.a - .006; doorFace(g, PLAIN, w, C.hi - .012, {louvre: true, lock: 'lo'}); lock(g, PLAIN, w, .89, 'lo'); })); });
    wall(g, [L0, Y1], [L0, B], l => { dress(g, l, [I], spans(l, [I])); sill(g, I, 'carpetPlain'); lining(g, I, PLAIN, -.10, 0); leaf(g, I, PLAIN, PLAIN, 'b'); });
  });
  P('ceiling', {name: 'Ceiling and cornice', note: 'Not in the picture but for the cornice in the glass. A flat lining under the beams: overhead.mjs'}, g => {
    const ring = [[X0, Y1], [X0, STEP.y], [STEP.face, STEP.y], [STEP.face, Y0], [X1, Y0], [X1, Y1]], hall = [[L0, Y1], [L0, B], [L1, B], [L1, Y1]];
    for (const R of [ring, hall]) { g.mat(SIZES.paint); g.fill(R, ([x, y]) => at(x, y, top), {flip: true, step: .35}); cornice(g, [...R].reverse().map(([x, y]) => at(x, y)), top); }
  });
  P('lamps', {name: 'Lamps', material: 'firstLine', note: 'One in the lobby and one in the middle of the room, both inferred: no picture shows a ceiling'}, g => { for (const [x, y, p] of [[91.35, -8.0, 2.4], [94.0, -6.76, 1.2]]) { g.put('first/bowl-small', ...at(x, y, top)); g.lamp(at(x, y, top - .10), WARM, p, .05); } });
  P('things', {name: 'Furniture', material: SIZES.wood, status: own ? 'photograph' : 'inferred', note: 'Places from the plan, corrected by the picture: table, chair, basket and reading lamp through its solved camera. Upper berth, wardrobe and washstand are the stock pieces of the ordinary cabins; of these three only the foot of the berth is in the pictures. The turn of the dressing table, 4 degrees, is a middle way: its outlines want 5 to 6, the doorway in its glass about 2'}, g => {
    const put = (n, x, y, turn = 0, z = 0, more = {}) => g.put('prop/' + n, ...at(x, y, z), turn, more), item = n => { const i = itemsIn(id).find(q => q.kind === n); return [i.x, -Math.abs(i.y)]; }, OFF = .035;   // clear of the cap of the dado
    put('dressing-table-cabin', 90.035, -7.555, own ? TURN : 0);
    for (const [x, y, hand] of [[90.79, -6.63, own ? -1 : 1], [90.93, -9.33, own ? 1 : -1]]) {
      const bed = {hand, wide: .762, slope: (r.floor(x + .95) - r.floor(x - .95)) / 1.9};
      put('bed-scroll', x, y, 0, 0, {with: {...bed, guard: 'long'}}); g.put('prop/bedding-cabin', ...at(x, y), 0, {with: {...bed, bed: 'pile'}});
    }
    put('berth-pullman', 90.79, Y1 - .003, -PI / 2);
    put('wardrobe-first', X1 - OFF, item('wardrobe')[1], PI); put('washstand-first', X1 - OFF, -8.05, PI);
    // The chair faces the room: st0375 looks into it (its maker, 22 ribs within 1.2 px).
    put('chair-wicker-tub', 90.63, -8.36, .45);
    if (own) { put('basket-paper', 89.89, -7.49); put('lamp-reading-flex', X0, -6.635, 0, 1.06); }
  });
}
