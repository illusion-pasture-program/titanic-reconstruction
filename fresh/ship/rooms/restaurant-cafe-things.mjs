// What the Café Parisien has many of: its trellis, rings, ceiling lattice, wheels, lamps,
// and the ladder work of the window recesses. Forms and sizes from H&W H1733 (st0213) at
// 5934 dots across, findings of crew/photos/cafe.json by number. On a wall at y = 0,
// facing +y, foot at z = 0 unless it says otherwise; ceiling pieces hang from z = 0.
import {place, mix} from '../core.mjs';
import {PI, range, rect, frame, hung, plate, oval, SMALL} from './restaurant-lib.mjs';

const H33 = 'H&W H1733 (st0213): Titanic’s Café Parisien';
// Flat bar from a to b [x, z], front and two edges.
export function bar(g, a, b, w = .027, y0 = .010, y1 = .022) {
  const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d); if (l < .012) return;
  const n = [-d[1] / l * w / 2, d[0] / l * w / 2], P = (p, s, y) => [p[0] + n[0] * s, y, p[1] + n[1] * s], f = (A, B, D) => g.quad(A, B.map((v, k) => v - A[k]), D.map((v, k) => v - A[k]), {step: .65});
  f(P(b, -1, y1), P(a, -1, y1), P(b, 1, y1)); f(P(a, -1, y1), P(b, -1, y1), P(a, -1, y0)); f(P(b, 1, y1), P(a, 1, y1), P(b, 1, y0));
}
// Lozenges w broad and h high, cut off at the rectangle and at a round `hole` [x, z, radius].
export function lozenges(g, x0, z0, x1, z1, w, h, {thick = .022, y0 = .008, y1 = .018, hole = null} = {}) {
  const round = (a, b) => {
    const d = [b[0] - a[0], b[1] - a[1]], e = hole && [a[0] - hole[0], a[1] - hole[1]], A = d[0] ** 2 + d[1] ** 2, B = hole && d[0] * e[0] + d[1] * e[1], q = hole ? B * B - A * (e[0] ** 2 + e[1] ** 2 - hole[2] ** 2) : -1;
    if (q <= 0) return bar(g, a, b, thick, y0, y1);
    const at = t => [a[0] + d[0] * t, a[1] + d[1] * t], s = (-B - Math.sqrt(q)) / A, t = (-B + Math.sqrt(q)) / A;
    if (s >= 1 || t <= 0) return bar(g, a, b, thick, y0, y1);
    if (s > 0) bar(g, a, at(s), thick, y0, y1); if (t < 1) bar(g, at(t), b, thick, y0, y1);
  };
  const k = h / w, W = x1 - x0;
  for (const s of [1, -1]) for (let c = -Math.ceil(W * k / h) * h; c < z1 - z0; c += h) {
    const Z = x => z0 + c + (s > 0 ? x - x0 : x1 - x) * k, X = z => s > 0 ? x0 + (z - z0 - c) / k : x1 - (z - z0 - c) / k;
    let a = s > 0 ? [x0, Z(x0)] : [x1, Z(x1)], b = s > 0 ? [x1, Z(x1)] : [x0, Z(x0)];
    if (a[1] < z0) a = [X(z0), z0]; if (b[1] > z1) b = [X(z1), z1]; if (b[1] - a[1] < .015) continue;
    round(a, b);
  }
}
export const arc = (g, cx, cz, r, w, n = 20, a0 = 0, a1 = 2 * PI, y0 = .010, y1 = .022) => { const T = range(a1, a0, n), c = (q, y) => T.map(a => [cx + q * Math.cos(a), y, cz + q * Math.sin(a)]); g.loft([c(r + w / 2, y0), c(r + w / 2, y1)]); g.loft([c(r + w / 2, y1), c(r - w / 2, y1)]); g.loft([c(r - w / 2, y1), c(r - w / 2, y0)]); };
const spokes = (g, cx, cz, r0, r1, list, w = .024, y0 = .010, y1 = .021) => { for (const a of list) bar(g, [cx + r0 * Math.cos(a), cz + r0 * Math.sin(a)], [cx + r1 * Math.cos(a), cz + r1 * Math.sin(a)], w, y0, y1); };
const down = {X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0], o: [0, 0, 0], flip: false}; // the wall's plane laid under a ceiling

// Trellis is drawn into the part it belongs to, so that every bar takes the light where it
// is. As set-down things with one light each it came out brown on a white wall, and white
// beside the windows. What stays a thing is small, or there by the hundred.
const FORMS = new Map();
export function set(g, name, x, y, z, turn = 0, [a, b, c] = [1, 1, 1], ...more) {
  const C = Math.cos(turn), S = Math.sin(turn), step = g.step, f = FORMS.get(name); if (!f) throw Error(`The café has no form ${name}`);
  g.mat('restIvory'); g.at({X: [C * a, S * a, 0], Y: [-S * b, C * b, 0], Z: [0, 0, c], o: [x, y, z], flip: false}, () => f(g, ...more)); g.step = step;
}
export function cafeKinds(s) {
  const tr = {material: 'restIvory', evidence: H33, status: 'photograph'}, form = (name, about, draw) => FORMS.set(name, draw);
  form('lattice', {...tr, label: 'Narrow lozenge lattice of the café', note: 'Unit .25 by 1.86 m between two posts'}, g => { lozenges(g, -.115, 0, .115, 1.86, .1265, .165); for (const x of [-.115, .115]) bar(g, [x, 0], [x, 1.86], .02, 0, .026); });
  form('pier', {...tr, label: 'Steep lattice on the piers between the windows', note: 'Unit .28 by 1.86 m; lozenges .11 broad and .40 high'}, g => { lozenges(g, -.13, 0, .13, 1.86, .11, .40, {thick: .015}); for (const x of [-.13, .13]) bar(g, [x, 0], [x, 1.86], .02, 0, .024); });
  // #12: two arches one in the other and a small one; bars cut between the rings; ten rungs.
  for (const ringed of [false, true]) form('arch' + (ringed ? '-ringed' : ''), {...tr, label: 'Arched trellis of the café', note: 'Unit .76 by 1.86 m, sprung at 1.47 m' + (ringed ? ', a ring in each spandrel' : '')}, g => {
    const R = .355, Z = 1.47, r1 = .235, r2 = .115;
    for (const x of [-R, R]) bar(g, [x, 0], [x, Z], .030, .004, .026); bar(g, [-.37, 1.848], [.37, 1.848], .024, 0, .024); bar(g, [-.37, .012], [.37, .012], .024, 0, .024);
    arc(g, 0, Z, R, .030, 20, 0, PI, .004, .026); arc(g, 0, Z, r1, .026, 16, 0, PI); arc(g, 0, Z, r2, .026, 12, 0, PI);
    spokes(g, 0, Z, r1 + .013, R - .015, range(0, PI, 10).slice(1, -1)); spokes(g, 0, Z, r2 + .013, r1 - .013, range(0, PI, 8).slice(1, -1));
    for (const x of [-r1, -r2, 0, r2, r1]) bar(g, [x, 0], [x, Z], .026, .010, .021);
    for (let i = 0; i <= 10; i++) bar(g, [-R + .015, Z - i * .135], [R - .015, Z - i * .135], .026, .008, .019);
    if (ringed) for (const x of [-.322, .322]) arc(g, x, 1.795, .034, .018, 12);
  });
  // #8: rings .16 across, .08 apart, so that each passes over two on either hand.
  s.kind('restaurant/cafe-rings', {...tr, label: 'Frieze of rings', note: 'Unit .48 m long, six rings .16 m across'}, g => { for (let i = 0; i < 6; i++) arc(g, -.20 + i * .08, .08, .071, .018, 20, 0, 2 * PI, .004, i % 2 ? .012 : .018); });
  // #4: sunk squares up each reveal of a recess, .13 apart.
  form('ladder', {...tr, label: 'Ladder work of a window recess', note: 'Unit .20 by 2.08 m, rungs .13 m apart'}, g => { for (const x of [-.0675, .0675]) bar(g, [x, 0], [x, 2.08], .065, 0, .007); for (let i = 0; i <= 16; i++) bar(g, [-.035, .02 + i * .1275], [.035, .02 + i * .1275], .022, 0, .007); });
  // #5: the gear by which the sash was wound.
  form('rack', {...tr, label: 'Toothed rack of a sliding window', note: 'Unit 1 m high, 45 teeth'}, g => { g.box([-.012, 0, 0], [.012, .008, 1], {skip: '-y', step: 9}); for (let i = 0; i < 45; i++) g.box([-.010, .008, (i + .25) / 45], [.010, .018, (i + .75) / 45], {skip: '-y', step: 9}); });
  // #6: the framed field under a sill.
  form('apron', {...tr, label: 'Field under a window sill', note: 'Unit 1.00 by .55 m: uprights and lozenges'}, g => { g.step = 9; frame(g, rect(-.5, 0, .5, .55), 0, [[0, 0], [0, .022], [-.03, .022], [-.03, 0]]); for (const x of [-.25, 0, .25]) bar(g, [x, .03], [x, .52], .022, 0, .018); for (let i = 0; i < 4; i++) lozenges(g, -.47 + i * .235 + (i ? .005 : 0), .03, -.235 + i * .235 - (i < 3 ? .005 : 0), .52, .115, .245, {thick: .014, y0: .002, y1: .010}); });
  // #14: one long composition under the three lights, in three pieces.
  const squares = (g, a, b, z, h, n) => { bar(g, [a, z], [b, z], .018); bar(g, [a, z + h], [b, z + h], .018); for (let i = 0; i <= n; i++) bar(g, [mix(a, b, i / n), z], [mix(a, b, i / n), z + h], .016); };
  form('dado', {...tr, label: 'Lozenge field under a narrow light', note: 'Unit .52 by .46 m'}, g => { squares(g, -.26, .26, 0, .085, 5); squares(g, -.26, .26, .375, .085, 5); lozenges(g, -.26, .09, .26, .37, .13, .14, {thick: .016}); });
  form('dado-wheel', {...tr, label: 'Wheel with rays under the wide light', note: 'Unit .78 by .46 m'}, g => {
    squares(g, -.39, .39, 0, .085, 7); squares(g, -.39, .39, .375, .085, 7); arc(g, 0, .23, .128, .020, 24); arc(g, 0, .23, .062, .018, 16); spokes(g, 0, .23, .071, .118, range(0, 2 * PI, 12).slice(0, -1), .014);
    for (const e of [-1, 1]) for (let i = -4; i <= 4; i++) { const a = PI / 2 + i * .19, r0 = .138, z = .1375 / Math.sin(a); if (z > r0 + .01) bar(g, [r0 * Math.cos(a), .23 + e * r0 * Math.sin(a)], [z * Math.cos(a), .23 + e * z * Math.sin(a)], .013); }
    for (const e of [-1, 1]) for (let i = -2; i <= 2; i++) bar(g, [e * .136 * Math.cos(i * .22), .23 + .136 * Math.sin(i * .22)], [e * .38, .23 + i * .065], .014);
  });
  // #13: a cast plate with upright slots cut through; what is behind it is black.
  s.kind('restaurant/cafe-louvre', {...tr, label: 'Slotted plate under a light', note: 'Unit .44 by .12 m, 13 slots .08 high'}, g => { g.box([-.22, 0, 0], [.22, .010, .12], {bevel: .003, skip: '-y', step: 9}); g.mat('dark'); g.step = 9; for (let i = 0; i < 13; i++) { const x = -.192 + i * .032; g.fill([[x - .006, .026], [x + .006, .026], [x + .006, .094], [x, .100], [x - .006, .094], [x, .020]].sort((p, q) => Math.atan2(p[1] - .06, p[0] - x) - Math.atan2(q[1] - .06, q[0] - x)), ([u, v]) => [u, .0105, v], {flip: true, step: 9}); } });
  // #15: iron cover along the foot of the wall, ovals on its slope, slots in front.
  s.kind('restaurant/cafe-foot', {material: 'restGrating', label: 'Pierced iron cover at the foot of the wall', evidence: H33, status: 'photograph', note: 'Unit .60 m long, .115 high. What it hides is asked of the networks (board #2769)'}, g => {
    g.step = 9; g.mould([[0, .115], [.030, .108], [.052, .088], [.060, .070], [.060, 0]].reverse(), [[.3, 0, 0], [-.3, 0, 0]]); g.mat('soot');
    for (let i = 0; i < 4; i++) { const c = -.225 + i * .15; for (let j = 0; j < 4; j++) g.quad([c - .045 + j * .022 + .007, .0607, .022], [-.009, 0, 0], [0, 0, .036]); g.fill(oval(c + .062, .040, .010, .020, 10), ([u, v]) => [u, .0607, v], {flip: true, step: 9}); }
  });
  // #24 to #28: ceiling.
  // One screen to a bay, X and Z its half sizes; the lozenges run on to the ring of the wheel
  // that stands at `wheel` along it, and the stubs go on to the beams.
  form('bay', {...tr, label: 'Lozenge screen of a ceiling bay'}, (g, X, Z, wheel) => { g.at(down, () => { g.step = 9; const n = Math.max(1, Math.round(2 * X / .115)); for (const e of [-1, 1]) for (let i = 0; i < n; i++) { const x = -X + (i + .5) * 2 * X / n; bar(g, [x - .008, e * Z], [x + .008, e * (Z + .050)], .017, .002, .013); } for (const z of [-Z + .02, Z - .02]) bar(g, [-X, z], [X, z], .034, 0, .016); for (const x of [-X + .017, X - .017]) bar(g, [x, -Z], [x, Z], .034, 0, .016); lozenges(g, -X + .034, -Z + .037, X - .034, Z - .037, .233, .111, {thick: .017, y0: .002, y1: .013, hole: wheel === undefined ? null : [wheel, 0, .272]}); }); });
  s.kind('restaurant/cafe-wheel', {...tr, label: 'Wheel of the ceiling', note: '.57 m across, twelve flat spokes, a shallow cup in the middle; face down'}, g => { hung(g); g.at(down, () => { g.step = 9; arc(g, 0, 0, .270, .030, 32, 0, 2 * PI, 0, .022); arc(g, 0, 0, .115, .016, 24, 0, 2 * PI, 0, .024); spokes(g, 0, 0, .122, .256, range(0, 2 * PI, 12).slice(0, -1), .020, .003, .015); }); g.at({X: [1, 0, 0], Y: [0, -1, 0], Z: [0, 0, -1], o: [0, 0, 0], flip: false}, () => g.turn([[.112, .018], [.075, .012], [.045, .016], [0, .018]], 24)); });
  s.kind('restaurant/cafe-drop', {...tr, label: 'Turned drop of a ceiling wheel', note: 'Where no lamp hangs; from z = 0'}, g => { hung(g); g.at({X: [1, 0, 0], Y: [0, -1, 0], Z: [0, 0, -1], o: [0, 0, 0], flip: false}, () => g.turn([[.040, .010], [.036, .022], [.020, .030], [.026, .045], [.022, .062], [.008, .082], [0, .088]], 14)); });
  s.kind('restaurant/cafe-globe', {...tr, label: 'Bare lamp of the café', note: 'Rose, cup of leaves curled outward, globe .083 m across with the tip below; .24 m in all, from z = 0'}, g => { hung(g);
    g.at({X: [1, 0, 0], Y: [0, -1, 0], Z: [0, 0, -1], o: [0, 0, 0], flip: false}, () => { g.turn([[.045, 0], [.045, .012], [.030, .024], [.018, .032], [.018, .070], [.026, .082], [.026, .150], [.018, .155]], 16); for (let i = 0; i < 6; i++) { const a = i * PI / 3, c = Math.cos(a), q = Math.sin(a), rows = [[.018, .085, .010], [.030, .110, .016], [.044, .128, .014], [.052, .126, .004]]; g.loft(rows.map(([r, z, w]) => [-1, 0, 1].map(e => [r * c - q * w * e, r * q + c * w * e, z])), {both: true}); } });
    g.mat('restBulb'); g.at(place(0, 0, -.240), () => g.turn([[0, 0], [.004, .006], [.022, .010], [.036, .024], [.0415, .046], [.036, .068], [.022, .082], [.015, .092]], 16));
  });
  // #23: under the girder: two frame spaces long, four rails, blocks between them, lozenges in the middle.
  form('girder-lattice', {...tr, label: 'Lattice under the girder', note: 'Unit two frame spaces, 1.829 m, by .50 m; face down'}, g => { g.at(down, () => { g.step = 9; const L = .9144;
    for (const z of [-.225, -.140, .140, .225]) bar(g, [-L, z], [L, z], Math.abs(z) > .2 ? .036 : .024, 0, .026); for (const x of [-L + .025, L - .025]) bar(g, [x, -.23], [x, .23], .05, 0, .020);
    for (const e of [-1, 1]) for (let i = 0; i < 18; i++) { const x = mix(-L + .09, L - .09, i / 17); g.box([x - .015, 0, e * .165 + (e < 0 ? -.034 : 0)], [x + .015, .016, e * .165 + (e < 0 ? 0 : .034)], {skip: '-y', step: 9}); }
    lozenges(g, -L + .05, -.125, L - .05, .125, .216, .125, {thick: .016, y0: .002, y1: .014}); }); });
}
// Forms without a kind: they fit an opening.
export function louvred(g, x0, x1, z0, z1, y, pitch = .034) { const n = Math.round((z1 - z0) / pitch); for (let i = 0; i < n; i++) { const z = z0 + i * (z1 - z0) / n; g.quad([x1, y - .012, z + .004], [x0 - x1, 0, 0], [0, .016, (z1 - z0) / n * .8], {back: true, step: 1}); } }
export function caned(g, x0, x1, z0, z1, y) { g.at(place(0, y, 0), () => lozenges(g, x0, z0, x1, z1, (x1 - x0) / 5, (x1 - x0) / 5, {thick: .010, y0: 0, y1: .006})); }
void plate; void SMALL;
