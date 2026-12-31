// The photographed staterooms of B deck: B-57 and B-63 (one design, oak with dark
// cloth), B-59 (oak with figured cloth), B-60 (mahogany) and B-64 (white). B-58 is
// in first-b58.mjs, the parlour B-51 in rooms/restaurant-suites.mjs.
//
// Heights and door places come from one solution of the cameras together
// (out/suites-b/joint.py): the plan holds the corners, doors seen from both sides
// hold the rooms to each other. The prints of B-57 and B-63 disagree by 2 to 4 in
// 100 in height. B-57's is the far finer one, and tied to B-63 it misses a place
// kept out of the fit by 4.2 dots, alone by 1.2 (held.py): so B-57 stands alone and
// B-63, the same design, takes its heights. Flat of the ceiling: B-57 2.522, B-58
// 2.518, B-64 2.527, B-60 2.558; drawn 2.530, sure to .04 (variants.py). The camera
// looks aft and inboard in every print, so the forward wall and the ship's side of
// each room follow the walls that are seen.
import {place, mix} from '../core.mjs';
import {curtain, window, casing, plate, facesOf, straight, bent} from '../rooms/restaurant-lib.mjs';
import {carpet, pelmet} from './first-kit.mjs';
import {PI, CLOTH, across, piece, boss, raised, dado, oakCap, braided, cloth, oakCase, pilaster, oakFace, fieldFace, reliefFace, plainFace, hang, jambs, airPlate, silkLeaves, silkShaped, overhead, sheet, rect, frame, face, strip, free, range} from './suite-kit.mjs';

export const FLAT = 2.530, CAP = 1.585, CASE = 2.229, HEAD = 2.114;
const WARM = [1, .74, .46], NAMES = {57: 'H1724 (Harland & Wolff), Titanic B-57', 59: 'H1732 and H1725 (Harland & Wolff), Titanic B-59', 60: 'H1726 (Harland & Wolff), Titanic B-60', 63: 'Harland & Wolff, Titanic B-63 (st0228, number not known)', 64: 'H1729 (Harland & Wolff), Titanic B-64'};
const OAK = {wood: 'store/oak', dark: 'store/oak-dark', lock: 'store/nickel-plate', knob: 'store/nickel-plate'}, MAHOGANY = {wood: 'store/mahogany', dark: 'store/mahogany-dark', lock: 'store/nickel-plate', knob: 'store/nickel-plate'}, WHITE = {wood: 'store/enamel-white', dark: 'store/enamel-white', lock: 'store/bronze-dark', knob: 'store/bronze-dark'};
export const ROOMS = ['57', '59', '60', '63', '64'].map(n => 'cabin-b-' + n);
const press = n => `b-${n === 60 || n === 64 ? 'port' : 'starboard'}-cabin-block-aft-of-private-promenade-observed-wrr-${{57: 12, 59: 11, 60: 11, 63: 10, 64: 10}[n]}`;
export const PRESSES = [57, 59, 60, 63, 64].map(press);
export const TAKES = [...ROOMS.flatMap(r => ['wall', 'door', 'floor', 'lamp', 'things'].map(p => `cabins/B/${r}#${p}`)), ...PRESSES.filter(r => /port/.test(r)).map(r => `cabins/B/${r}#door`)];
const view = (name, eye, target, fov = 72) => ({name, group: 'First-class cabins', eye, target, fov});
export const views = {
  'first-b57': view('B-57, from the window', [140.0, -13.0, 24.0], [137.6, -9.2, 23.6]), 'first-b57-out': view('B-57, towards the window', [137.4, -9.0, 24.05], [140.0, -13.2, 23.5]),
  'first-b59': view('B-59, from the window', [136.4, -13.0, 24.0], [134.0, -9.2, 23.6]), 'first-b63': view('B-63, from the window', [132.7, -13.0, 23.95], [130.3, -9.2, 23.55]),
  'first-b60': view('B-60, from the window', [136.3, 13.1, 24.05], [134.4, 9.6, 23.5]), 'first-b64': view('B-64, from the window', [132.7, 13.1, 24.0], [130.3, 9.4, 23.6]), 'first-b64-out': view('B-64, towards the window', [130.2, 9.0, 24.0], [132.5, 13.2, 23.4]),
};

// The door between two of these rooms stands where the pictures have it, not quite where the plan has it.
// Every number is Y, or X, of the edges of the opening. B-57's print puts its door at -10.870 and -10.170;
// the like door of B-63, read apart from it, at -10.855 and -10.172.
const DOORS = {'57/59': [-10.870, -10.170], '59/63': [-10.750, -10.050], '60/64': [10.168, 10.868]};
const pick = (Q, n, w, list) => w.ops.map(o => {
  if (o.type !== 'door') return o;
  const [a, b] = list?.[Math.round(o.a * 10) / 10] ?? [o.a, o.b]; return {...o, a, b, hi: HEAD};
});
function build(s, n, k, title, draw) {
  const id = 'cabin-b-' + n, base = 'first/b' + n, ev = NAMES[n], Q = facesOf(id, undefined, straight(id)), real = facesOf(id), outer = real.walls.find(w => Math.min(Math.abs(w.p[1]), Math.abs(w.q[1])) > 13.6), at = Q.at;
  s.part({id: base, name: `First-class stateroom B-${n}`, parent: 'first', material: k.wood, evidence: ev, status: 'photograph', note: title});
  const P = (m, o) => ({id: `${base}-${m}`, parent: base, material: k.wood, evidence: ev, status: 'photograph', ...o});
  const xs = Q.ring.map(p => p[0]), ys = Q.ring.map(p => p[1]), port = ys[0] > 0, X = [Math.min(...xs), Math.max(...xs)], out = port ? Math.max(...ys) : Math.min(...ys), inn = port ? 8.747 : -8.747;
  // Edge of the entry against the room, and the walls by what they are: `after`, `inner`
  // with the wardrobe, `fore`, `pier` the after side of the entry, `end` with the corridor door.
  const E = Q.ring.find(p => p[0] > X[0] + .1 && p[0] < X[1] - .1)[0], by = port ? {inner: 0, pier: 1, end: 2, fore: 3, after: 5} : {fore: 1, end: 2, pier: 3, inner: 4, after: 5};
  const W = Object.fromEntries(Object.entries(by).map(([m, i]) => [m, Q.walls[i]]));
  // Along each wall: from X or Y to its x.
  const along = {after: y => port ? out - y : inn - y, fore: y => port ? y - 6.285 : y - out, inner: x => port ? x - X[0] : E - x};
  draw({s, n, id, base, k, ev, Q, real, outer, at, P, port, X, out, inn, E, W, along, box: [X[0], Math.min(out, inn), X[1], Math.max(out, inn)]});
}

// What every room has: carpet, lamps, the entry's own low ceiling behind a lintel.
function floor(c, kind, note) { const {s, P, real, at} = c; s.part(P('floor', {name: 'Carpet', material: 'firstCarpet', note: 'Stand-in: ' + note}), g => carpet(g, real.ring, (x, y) => at(x, y, .005), {kind, seam: c.X[0] + 2.1})); }
function lintel(g, c, wood, low = 2.43) {
  const {at, E, X, inn, port, Q} = c, s = port ? 1 : -1, Y = [inn, inn - s * .09].sort((a, b) => a - b), end = port ? 6.285 : -6.285, ys = [inn - s * .09, end].sort((a, b) => a - b), H = overhead(g, at), R = H.box(E, ys[0], X[1], ys[1]);
  g.mat(wood); g.box([E, Y[0], at(E, 0, low)[2]], [X[1], Y[1], at(E, 0, FLAT + .03)[2]], {bevel: .004, skip: '+z', step: .3});
  H.down(R, low + .02); H.mould(R, [[0, low - .035], [.010, low - .030], [.020, low - .008], [.040, low + .010], [.045, low + .02]]);
  H.mould(H.inset(R, .10), [[0, low + .02], [.006, low + .010], [.022, low + .008], [.032, low + .014], [.036, low + .02]]);
  void Q;
}
const brackets = (g, c, wood, low = 2.43) => { // sawn brackets under the lintel, H1724
  const {at, E, X, inn, port} = c, s = port ? 1 : -1, d = .22; g.mat(wood);
  for (const [x, e] of [[E, 1], [X[1], -1]]) { const pts = [[0, 0], [0, -d], [.022, -d], [.030, -d * .72], [.060, -d * .50], [.115, -d * .30], [.150, -.022], [.170, 0]], q = pts.map(([u, z]) => [x + e * u, z]); for (const [y, f] of [[inn - s * .02, port], [inn - s * .07, !port]]) g.fill(e > 0 ? [...q] : [...q].reverse(), ([u, z]) => at(u, y, low + z), {flip: f, step: .2}); g.loft([.02, .07].map(t => q.slice(1).map(([u, z]) => at(u, inn - s * t, low + z))), {flip: (e > 0) !== port}); }
};
const lampAt = (g, at, x, y, z, big = true, power = 3.4) => { g.put(big ? 'first/bowl' : 'first/bowl-small', ...at(x, y, z)); g.lamp(at(x, y, z - (big ? .15 : .10)), WARM, power, big ? .1 : .05); };
// A bracket on a wall whose outward side is `turn`.
const sconce = (g, at, x, y, up, turn, lit = true) => { g.put('first/bracket', ...at(x, y, up), turn); if (lit) for (const j of [-1, 1]) g.lamp(at(x + .10 * Math.cos(turn) - j * .09 * Math.sin(turn), y + .10 * Math.sin(turn) + j * .09 * Math.cos(turn), up - .02), WARM, .6, .045); };
// Two windows of the ship's side. No print shows them: sash, casing and curtains by those of B-58.
function sashes(g, w, wood, mat) {
  for (const o of w.ops) {
    window(g, o, {d: .07, wood, cols: 1, rows: 2, bar: .03, thick: .026, glass: null}); g.mat('portInside'); plate(g, rect(o.a + .036, o.lo + .036, o.b - .036, o.hi - .036), -.058);
    for (const u of [.28, .72]) for (const v of [.14, .38, .62, .86]) g.port([mix(o.a, o.b, u), -.045, mix(o.lo, o.hi, v)], [0, 1, 0], Math.sqrt((o.b - o.a - .072) * (o.hi - o.lo - .072) / 8 / PI));
    g.mat(wood); casing(g, o, 0, .05, .02);
    const e = .13, W = o.b - o.a, z0 = o.lo - .14, from = g.uv.length, [R, S] = CLOTH[mat] ?? [1, 1]; g.mat(mat); curtain(g, o.a - e, o.a + W * .34, z0, 2.29, .03, {folds: 4, deep: .032, tie: -1, tieAt: 1.46}); curtain(g, o.b - W * .34, o.b + e, z0, 2.29, .034, {folds: 4, deep: .032, tie: 1, tieAt: 1.46}); pelmet(g, o.a - e - .02, o.b + e + .02, 2.295, .012, {drop: .17, out: .085, mat, edge: 'firstLine'});
    for (let i = from; i < g.uv.length; i += 2) { g.uv[i] /= R; g.uv[i + 1] /= S; }
  }
}
// The oak corridor door: slats low down, a slotted plate over it (H1724, st0228).
const slatFace = (g, k, w, h) => { oakFace(g, k, w, h, {rows: [[.565, 1.636], [1.729, 1.995]]}); slats(g, k, .078, .218, w - .078, .490); };
// That of B-59 is the door of her other walls with high slats for the lower panel: H1725.
const fieldSlats = (g, k, w, h) => { fieldFace(g, k, w, h, {low: false}); g.mat(k.wood); face(g, .092, .181, w - .092, .853, 0); slats(g, k, .092, .215, w - .092, .800); };
const slats = (g, k, a, u, b, v) => {
  const n = Math.round((b - a - .02) / .038), q = (b - a - .02) / n;
  g.mat('firstDark'); face(g, a, u, b, v, .0008); g.mat(k.wood); frame(g, rect(a, u, b, v), 0, [[.006, 0], [.004, .008], [-.004, .008], [-.010, .002]]); for (let i = 0; i < n; i++) g.box([a + .010 + i * q + .013, .001, u + .008], [a + .010 + (i + 1) * q - .013, .009, v - .008], {bevel: .003, skip: '-y-z+z', step: .3});
};
const doorEnd = (g, c, k, F, {plateZ = 2.325, plateX = .02, trim} = {}) => { const {W} = c, w = W.end, o = {...w.ops[0], hi: HEAD - .02}; o.a = Math.max(o.a, .010); o.b = Math.min(o.b, w.l - .010); jambs(g, o, k.wood, -.10, 0); hang(g, o, 'a', k, [k, F], [WHITE, plainFace]); trim?.(o); airPlate(g, w.l / 2 - plateX, plateZ, {w: .47, h: .125}); };

// --- B-57 and B-63 ---------------------------------------------------------------------
// Panels of the dado, H1724. Beside the bed the lower ones end at .80 and a plain board follows; what the bed hides
// under it is drawn as a third row. On the after wall they run on: st0228 has their edge down to .29.
const ROWS = [[.200, 1.125], [1.190, 1.383]], SHORT = [[.200, .725], [.800, 1.125], [1.190, 1.383]], FOOT = 2.385, STEP = .115;
function oakRoom(c, o) {
  const {s, n, k, P, Q, at, W, along, X, inn, out, E, box, id, outer} = c, A = o.after.map(along.after).sort((a, b) => a - b), edge = A[0] - .103;
  floor(c, 'carpetPlain', 'a dark ground with a small pale lattice is seen; its own pattern waits for its maker');
  const oakWall = (g, a, b, sides, {y = 0, cols, top = FOOT, rows = ROWS} = {}) => { if (b - a < .04) return; dado(g, k, a, b, {cap: CAP - .02, rows, y, cols}); g.at(place(0, y, 0), () => { cloth(g, 'suiteCloth', rect(a, CAP - .02, b, top), 0); if (sides) braided(g, a, CAP + .006, b, top - .004, {sides, knots: b - a > .3}); }); oakCap(g, k, a, b, {y}); };
  const over = (g, d, y = 0) => { cloth(g, 'suiteCloth', rect(d.a - .104, CASE - .02, d.b + .104, FOOT), y); braided(g, d.a - .104, CASE, d.b + .104, FOOT - .004, {sides: 't', knots: false, y: y + .002}); };
  s.part(P('walls', {name: 'Oak dado, dark cloth and braid', material: 'store/oak', note: 'After wall and the wall of the wardrobe, as photographed. The after wall stands .115 farther into the room from its door outwards: .11 to .13 by the solutions, .08 by the examiner'}), g => {
    bent(g, id, () => g.at(W.after.m, () => {
      const w = W.after, d = {a: A[0], b: A[1], lo: 0, hi: HEAD};
      oakWall(g, 0, edge, 'rtb', {rows: SHORT}); g.mat(k.wood); g.quad([edge, STEP, 0], [0, -STEP, 0], [0, 0, FOOT], {step: .3}); oakWall(g, A[1] + .103, w.l, 'rltb', {y: STEP}); over(g, d, STEP);
      jambs(g, d, k.wood, -.05, STEP); oakCase(g, k, d, {y: STEP, head: CASE}); if (o.hangs) hang(g, d, 'a', k, [k, oakFace], o.back, {y: -.04});
      if (n === 63) { g.mat(k.wood); strip(g, A[1] + .103, w.l, 1.18, [[0, -.04], [.02, -.03], [.03, 0], [.02, .03], [0, .04]].map(([a, z]) => [a + STEP, z])); }
    }));
    g.at(W.inner.m, () => { const w = W.inner, d = {a: along.inner(o.robe[1]), b: along.inner(o.robe[0]), lo: 0, hi: HEAD}; oakWall(g, d.b + .103, w.l, 'rltb', {rows: SHORT}); if (d.a > .16) oakWall(g, 0, d.a - .103, ''); over(g, d); jambs(g, d, k.wood, -.10); oakCase(g, k, d, {head: CASE}); hang(g, d, 'a', k, [k, oakFace], [WHITE, plainFace]); });
  });
  s.part(P('walls-unseen', {name: 'Oak not in the picture', status: 'inferred', material: 'store/oak', note: 'Forward wall, ship’s side and most of the entry: as the walls that are seen'}), g => {
    const between = (g, w, list) => { for (const [a, b] of free(w.l, list, 0, .103)) oakWall(g, a, b, b - a > .3 ? 'rltb' : ''); for (const d of list) { over(g, d); jambs(g, d, k.wood, -.05); oakCase(g, k, d, {head: CASE}); } };
    bent(g, id, () => g.at(W.fore.m, () => between(g, W.fore, pick(Q, n, W.fore))));
    g.at(W.pier.m, () => { const l = pick(Q, n, W.pier); between(g, W.pier, l); for (const d of l) hang(g, d, 'b', k, [k, oakFace], [WHITE, plainFace]); });
    g.at(W.end.m, () => { g.mat(k.wood); sheet(g, W.end.l, FOOT, [{...W.end.ops[0], hi: HEAD - .02}]); doorEnd(g, c, k, slatFace); });
    g.at(outer.m, () => { const w = outer, side = w.ops; for (const [a, b] of free(w.l, side, [0, CAP], .06)) oakWall(g, a, b, 'rltb'); for (const q of side) { const a = q.a - .06, b = q.b + .06, z = q.lo - .03; dado(g, k, a, b, {cap: z, rows: [[.200, z - .16]]}); g.mat(k.wood); face(g, a, q.hi, b, FOOT); for (const [u, v] of [[a, q.a], [q.b, b]]) face(g, u, z, v, q.hi); face(g, q.a, z, q.b, q.lo); } sashes(g, w, k.wood, 'suiteCloth'); });
  });
  s.part(P('ceiling', {name: 'Ceiling and cornice', material: 'suiteField', note: o.title}), g => bent(g, id, () => {
    const H = overhead(g, at), R = H.box(X[0] + STEP, box[1], X[1], box[3]), T = FLAT, w = 'store/enamel-white';
    g.mat(k.wood); g.box([X[0], box[1], at(X[0], 0, FOOT)[2]], [X[0] + STEP, box[3], at(X[0], 0, FLAT)[2]], {skip: '-x+z', step: .3});
    H.mould(R, [[0, FOOT - .012], [.006, FOOT - .010], [.010, FOOT + .006], [.022, FOOT + .018], [.026, FOOT + .030], [.040, FOOT + .036], [.052, FOOT + .056], [.056, FOOT + .064]]);
    g.mat(w); H.mould(R, [[.056, FOOT + .064], [.060, FOOT + .072], [.110, FOOT + .080], [.150, FOOT + .096], [.170, FOOT + .102], [.176, FOOT + .096], [.200, FOOT + .094], [.212, FOOT + .102], [.235, T - .004], [.245, T]]);
    g.mat('suiteField'); H.down(H.inset(R, .245), T, .3); const F = o.field, [fx0, fx1, fy0, fy1] = F.box, ch = F.chamfer, f = ch ? [[fx0 + ch, fy1], [fx1 - ch, fy1], [fx1, fy1 - ch], [fx1, fy0 + ch], [fx1 - ch, fy0], [fx0 + ch, fy0], [fx0, fy0 + ch], [fx0, fy1 - ch]] : H.box(fx0, fy0, fx1, fy1);
    g.mat(w); H.mould(f, [[-.085, T], [-.080, T - .008], [-.030, T - .020], [-.012, T - .024], [0, T - .034], [.004, T - .046], [.020, T - .050], [.092, T - .050], [.100, T - .046], [.108, T - .030], [.116, T - .034], [.140, T - .032], [.200, T - .014], [.226, T - .010], [.236, T - .014], [.248, T - .010], [.254, T]]);
    // Ribs between the cornice and the field. Those of the outboard end are the mirror of the inner ones.
    const rib = (p, q) => H.mould([p, q], [[-.105, T], [-.098, T - .010], [-.058, T - .022], [-.044, T - .030], [-.040, T - .045], [.040, T - .045], [.044, T - .030], [.058, T - .022], [.098, T - .010], [.105, T]], {closed: false});
    const m = (fy0 + fy1) / 2; for (const y of F.across) { rib([X[0] + STEP + .20, y], [fx0 + .01, y]); if (F.fore?.(y) ?? true) rib([fx1 - .01, y], [X[1] - .20, y]); }
    for (const x of F.along) { rib([x, box[1] + .20], [x, fy0 + .01]); rib([x, fy1 - .01], [x, box[3] - .20]); }
    o.stencil?.(g, H, f, m);
    for (const [x, y] of o.roses ?? []) { g.at(place(...at(x, y, T)), () => g.turn([[0, -.016], [.008, -.014], [.012, -.008], [.018, -.010], [.026, -.007], [.029, -.001], [.030, 0]], 12)); }
    lintel(g, c, k.dark); brackets(g, c, k.wood);
  }));
  s.part(P('lights', {name: 'Lamps', material: 'firstLine', status: 'photograph', note: 'Stand-ins: an opal bowl .28 to .30 across in a cast rim, and bell shades of pressed glass, are seen'}), g => {
    lampAt(g, at, ...o.lamp, FLAT); lampAt(g, at, (E + X[1]) / 2, inn + (inn > 0 ? -.75 : .75), 2.45, false, 1.5); sconce(g, at, X[0] + .002, o.sconce[0], o.sconce[1], 0);
  });
  s.part(P('gear', {name: 'Hooks, push and pocket', material: 'store/nickel-plate'}), g => {
    g.put('first/hook', ...at(X[0] + STEP + .004, o.hook[0], o.hook[1]), 0); g.put('first/hook', ...at(o.over, inn - .004, 1.73), -PI / 2); g.put('first/push', ...at(X[0] + .002, o.push[0], o.push[1]), 0); g.put('prop/switch-plate-first', ...at(X[0] + STEP + .031, o.plate, 1.52), 0, {stand: 'first/push'}); g.put('prop/net-pocket', ...at(o.net[0], inn - .012, o.net[1]), -PI / 2, {with: {swing: 62}});
  });
  void out;
}
const boxes = { // ends of a stencilled panel in the ceiling of B-57
  oblong: (g, H, x0, y0, x1, y1, square) => {
    const z = FLAT - .0012; for (const [y, d] of [[y0, 1], [y1, -1]]) H.band('arcs', d < 0 ? [[x0, y], [x1, y]] : [[x1, y], [x0, y]], 0, .10, z, {closed: false});
    if (Math.abs(y1 - y0) < .3) return; for (const p of [[[x0, y0 + .10], [x0, y1 - .10]], [[x1, y1 - .10], [x1, y0 + .10]]]) H.band('wave', p, 0, .038, z, {closed: false}); if (square) H.lay('square', square, .21, .21, z, square[2] ?? 0);
  },
};
export function b57(s) {
  build(s, 57, OAK, 'Two walls and the entry in the picture, the others by likeness', c => oakRoom(c, {
    after: DOORS['57/59'], robe: [139.025, 139.677], hangs: true, back: [OAK, fieldFace], lamp: [138.76, -11.12], sconce: [-9.31, 1.965], hook: [-11.30, 1.88], push: [-9.404, 1.16], net: [137.935, 1.24], over: 137.445, plate: -10.13,
    title: 'H1724 laid flat on the level of the ceiling (out/photos/b57/ceil.png): a field of eight sides, ribs, stencils. Outboard of y -11.8 nothing is seen; there it is the mirror of the inner end',
    field: {box: [137.69, 139.72, -12.81, -9.30], chamfer: .50, across: [-10.06, -10.51, -11.60, -12.05], along: [138.48, 138.93]},
    stencil: (g, H, f, m) => {
      const z = FLAT - .0012; H.band('scroll', H.inset(f, .30), 0, .052, z); H.band('scroll', H.inset(f, .405), 0, .052, z);
      for (const [x, y] of [[138.705, -9.30 - .38], [138.705, -12.81 + .38], ...[-.75, 0, .75].flatMap(d => [[137.69 + .38, m + d], [139.72 - .38, m + d]])]) H.lay('wheel', [x, y], .155, .155, z - .0006);
      for (const [a, b, q] of [[137.28, 137.63, 1], [139.79, 140.15, 0]]) { boxes.oblong(g, H, a, m - .40, b, m + .40, [(a + b) / 2, m, PI / 4]); for (const y of [-10.285, -11.825]) boxes.oblong(g, H, a, y - .055, b, y + .055); for (const [y, e] of [[-9.10, -1], [-13.0, 1]]) { H.lay('square', [q ? a + .10 : b - .10, y, 0], .21, .21, z); H.band('arcs', e < 0 ? [[b, -9.86], [a, -9.86]] : [[a, -12.25], [b, -12.25]], 0, .10, z, {closed: false}); } }
      for (const y of [-9.08, -13.03]) H.band('arcs', [[138.60, y + .05], [138.81, y + .05]], 0, .10, z, {closed: false});
    },
  }));
}
export function b63(s) {
  const roses = [130.24, 130.55].flatMap(x => [-11.20, -11.575].map(y => [x, y]));
  build(s, 63, OAK, 'The design of B-57 with a square field in the ceiling and other furniture', c => oakRoom(c, {
    after: [-10.855, -10.172], robe: [131.729, 132.381], hangs: true, back: [WHITE, plainFace], lamp: [131.52, -11.30], sconce: [-9.21, 1.985], hook: [-11.37, 1.89], push: [-9.347, 1.22], net: [130.624, 1.21], over: 130.136, plate: -10.12,
    title: 'Read in the print by its own camera: a square field, two ribs aft and one forward, small carved flowers without holes. The outboard end is the mirror of the inner one',
    field: {box: [130.76, 132.30, -12.80, -9.82], chamfer: 0, across: [-10.36, -10.83, -11.79, -12.26], along: [131.42, 131.77], fore: y => y > -10.5 || y < -12.1},
    roses: [...roses, [130.25, -10.67], [130.25, -11.95], [132.55, -10.02], [132.55, -10.22], [132.55, -12.4], [132.55, -12.6]],
    stencil: (g, H, f) => { g.mat('firstLine'); for (const q of [.385, .525]) H.mould(H.inset(f, q), [[0, FLAT - .0012], [.004, FLAT - .0012]]); },
  }));
}

// --- B-59 ------------------------------------------------------------------------------
export function b59(s) {
  build(s, 59, OAK, 'After wall, bed and half the ceiling in two pictures; the rest by likeness', c => {
    const {s, k, P, Q, at, W, along, X, inn, E, box, id, outer} = c, cap = 1.557, foot = 2.415, D = DOORS['59/63'].map(along.after).sort((a, b) => a - b), PW = .092, rows = [[.205, 1.012], [1.105, 1.325]], G = {pitch: .345, gap: .105, draw: raised, cap: cap - .02, rows};
    floor(c, 'carpetPlain', 'small dark foliage is seen; its own pattern waits for its maker');
    const wall = (g, a, b, {posts = [], pads = true} = {}) => {
      if (b - a < .04) return; const cuts = [a, ...posts.flatMap(p => [p - PW / 2, p + PW / 2]), b]; for (let i = 0; i < cuts.length; i += 2) dado(g, k, cuts[i], cuts[i + 1], G);
      for (const p of posts) { g.mat(k.wood); face(g, p - PW / 2, 0, p + PW / 2, cap); pilaster(g, k, p - PW / 2, p + PW / 2, cap - .022, {y: .016}); }
      g.mat(k.wood); strip(g, a, b, cap, [[0, -.036], [.008, -.032], [.012, -.018], [.028, -.012], [.034, 0], [.030, .006], [0, .008]]); strip(g, a, b, 1.385, [[0, -.012], [.007, -.009], [.009, 0], [.005, .009], [0, .011]]);
      if (pads) for (let i = 0; i < cuts.length; i += 2) { g.mat('store/oak-dark'); if (cuts[i + 1] - cuts[i] > .2) g.quad([cuts[i + 1] - .02, .0008, 1.040], [cuts[i] - cuts[i + 1] + .04, 0, 0], [0, 0, .030], {step: .3}); }
      cloth(g, 'suiteFloral', rect(a, cap - .02, b, foot), 0, {top: foot});
    };
    const portal = (g, d, face_, back, hung, y0 = -.05) => {
      jambs(g, d, k.wood, y0); g.mat(k.wood); g.box([d.a, 0, d.hi], [d.b, .012, foot], {bevel: .002, skip: '-y', step: .3}); frame(g, rect(d.a + .02, 2.185, d.b - .02, 2.300), .012, [[.004, 0], [.002, .005], [-.003, .005], [-.008, .001]]); strip(g, d.a, d.b, 2.150, [[.012, -.010], [.022, -.006], [.024, .004], [.012, .010]]); across(g, 'dentiloak', d.a, d.b, 2.345, .022, .0135);
      g.box([d.a - .10, 0, 2.355], [d.b + .10, .045, 2.385], {bevel: .008, skip: '-y'}); for (const x of [d.a - .006 - PW, d.b + .006]) { pilaster(g, k, x, x + PW, 2.352, {y: .022, band: 1.45}); } if (face_) hang(g, d, hung, k, [k, face_], back);
    };
    s.part(P('walls', {name: 'Oak dado, pilasters and figured cloth', material: 'store/oak', note: 'After wall as in H1732, the wall of the wardrobe as in both prints'}), g => {
      bent(g, id, () => g.at(W.after.m, () => { const w = W.after, d = {a: D[0], b: D[1], lo: 0, hi: 2.136}, e = PW + .006; wall(g, 0, D[0] - e); wall(g, D[1] + e, w.l, {posts: [along.after(-11.225), along.after(-12.24)]}); portal(g, d, fieldFace, [OAK, oakFace], 'a', -.04); }));
      g.at(W.inner.m, () => { const w = W.inner, o = pick(Q, 59, w)[0], d = {...o, hi: 2.136}, e = PW + .006; wall(g, d.b + e, w.l); if (d.a > .13) wall(g, 0, d.a - e); portal(g, d, fieldFace, [WHITE, plainFace], 'a', -.10); });
    });
    s.part(P('walls-unseen', {name: 'Oak not in the picture', status: 'inferred', material: 'store/oak', note: 'Forward wall, ship’s side and entry: as the after wall. Its door to B-57 stands where H1724 has it'}), g => {
      bent(g, id, () => g.at(W.fore.m, () => { const w = W.fore, l = w.ops.map(o => { const [a, b] = o.a < 4 ? DOORS['57/59'].map(along.fore) : [o.a, o.b]; return {...o, a, b, hi: 2.136}; }), e = PW + .006; for (const [a, b] of free(w.l, l, 0, e)) wall(g, a, b); for (const d of l) portal(g, d, d.a < 4 ? null : fieldFace, [WHITE, plainFace], 'a'); }));
      g.at(W.pier.m, () => wall(g, 0, W.pier.l)); g.at(W.end.m, () => { g.mat(k.wood); sheet(g, W.end.l, 2.43, [{...W.end.ops[0], hi: HEAD - .02}]); doorEnd(g, c, k, fieldSlats, {plateZ: 2.25, plateX: .07}); });
      g.at(outer.m, () => { const w = outer; for (const [a, b] of free(w.l, w.ops, [0, cap], .06)) wall(g, a, b); for (const q of w.ops) { const a = q.a - .06, b = q.b + .06, z = q.lo - .03; dado(g, k, a, b, {...G, cap: z, rows: [[.205, z - .16]]}); g.mat(k.wood); face(g, a, q.hi, b, foot); for (const [u, v] of [[a, q.a], [q.b, b]]) face(g, u, z, v, q.hi); face(g, q.a, z, q.b, q.lo); } sashes(g, w, k.wood, 'suiteFloral'); });
    });
    s.part(P('ceiling', {name: 'Cornice and beams', material: 'store/oak', note: 'Broad beams fore and aft over y -9.76 and -11.19, undersides 2.505; ribs athwart .505 apart; white plaster 2.59: two corners seen in both H1732 and H1725, whose sight lines pass 3 and 6 mm apart (out/suites-b/tri.py). The third broad beam is inferred'}), g => bent(g, id, () => {
      const H = overhead(g, at), R = H.box(X[0], box[1], X[1], box[3]), T = 2.590, WALL = .345; g.mat('store/enamel-white'); H.down(H.inset(R, WALL - .02), T, .25);
      // The crown, and the beam that lies along the wall over it: its inner edge .345 from the after wall.
      g.mat(k.wood); H.mould(R, [[0, 2.40], [.010, 2.403], [.016, 2.412], [.016, 2.436], [.062, 2.440], [.070, 2.452], [.070, 2.466], [.086, 2.472], [.098, 2.488], [.120, 2.500], [.126, 2.508], [WALL - .030, 2.508], [WALL - .022, 2.514], [WALL - .014, 2.514], [WALL - .008, 2.522], [WALL - .008, T - .012], [WALL, T]]);
      // Wedges under the crown, .135 apart.
      const L = [[R[3], R[0], 1, 0], [R[0], R[1], 0, -1], [R[1], R[2], -1, 0]]; for (const [p, q, nx, ny] of L) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.floor((l - .2) / .135), ex = (q[0] - p[0]) / l, ey = (q[1] - p[1]) / l; for (let i = 0; i <= m; i++) { const t = .1 + (l - .2 - m * .135) / 2 + i * .135, o = at(p[0] + ex * t, p[1] + ey * t, 0); g.at({X: [-ex, -ey, 0], Y: [nx, ny, 0], Z: [0, 0, 1], o, flip: false}, () => { const tri = [[.016, 2.438], [.058, 2.438], [.016, 2.408]]; for (const [x, f] of [[-.026, true], [.026, false]]) g.fill(f ? tri : [...tri].reverse(), ([y, z]) => [x, y, z], {flip: false, step: 1}); g.quad([.026, .016, 2.408], [-.052, 0, 0], [0, .042, .030], {step: 1}); }); } }
      const rail = (p, q, w, low) => H.mould([p, q], [[-w - .012, T], [-w - .010, T - .014], [-w, T - .022], [-w, low + .012], [-w + .012, low], [w - .012, low], [w, low + .012], [w, T - .022], [w + .010, T - .014], [w + .012, T]], {closed: false, step: .4});
      const main = [-9.76, -11.19, -12.62], q = WALL - .02; for (const y of main) rail([X[0] + q, y], [X[1] - q, y], .062, 2.505);
      const cuts = [box[1] + q, ...main.flatMap(y => [y]).sort((a, b) => a - b), box[3] - q]; for (const x of [134.125, 134.635, 135.145, 135.64, 136.145]) for (let i = 0; i + 1 < cuts.length; i++) rail([x, cuts[i] + (i ? .06 : 0)], [x, cuts[i + 1] - (i + 2 < cuts.length ? .06 : 0)], .036, 2.535);
      lintel(g, c, k.dark); brackets(g, c, k.wood);
    }));
    s.part(P('lights', {name: 'Lamps', material: 'firstLine', note: 'Stand-ins: an opal bowl .27 across and, on the wall, two candles with shades are seen'}), g => { lampAt(g, at, 135.05, -11.19, 2.505); lampAt(g, at, (E + X[1]) / 2, -7.4, 2.45, false, 1.5); sconce(g, at, X[0] + .002, -12.42, 2.02, 0); });
    s.part(P('gear', {name: 'Net pocket', material: 'store/nickel-plate'}), g => { g.put('prop/net-pocket', ...at(134.47, inn - .012, 1.16), -PI / 2, {with: {swing: 62}}); g.put('first/hook', ...at(133.86, inn - .004, 1.73), -PI / 2); g.put('prop/switch-plate-first', ...at(X[0] + .024, -10.03, 1.445), 0, {stand: 'first/push'}); });
    canopyBed(c, {wood: 'store/oak', cloth: 'firstSatin', x: 134.40, y: -9.40, long: 1.92, wide: 1.30, head: 'after', top: 2.41, note: 'Stand-in. Oak, turned posts on square pedestals, a foot of pointed arches on balusters, curtains with a braid: H1732'});
  });
}

// A bed under a canopy, plain and of right size: the beds of B-59 and B-64 wait for their makers.
function canopyBed(c, {wood, cloth: mat, x, y, long, wide, top, foot = 1.0, note}) {
  const {s, P, at, X, port} = c, d = port ? 1 : -1, x1 = x + long / 2, ys = [y - wide / 2, y + wide / 2], in_ = d > 0 ? ys[1] : ys[0], x0 = X[0] + .01, z = u => at(x, y, u)[2], box = (a, b, o) => g => g.box([a[0], a[1], z(a[2])], [b[0], b[1], z(b[2])], {bevel: .006, step: .4, ...o});
  s.part(P('bed', {name: 'Bed under a canopy', material: wood, status: 'photograph', note}), g => {
    g.mat(wood); for (const py of ys) { box([x1 - .045, py - .045, 0], [x1 + .045, py + .045, 1.20])(g); g.at(place(x1, py, z(1.20)), () => g.turn([[.036, 0], [.040, .03], [.026, .06], [.030, .10], [.028, .5], [.024, top - 1.40], [.034, top - 1.36], [.038, top - 1.32]], 14)); }
    box([x1 - .02, ys[0], .30], [x1 + .02, ys[1], foot])(g); box([x0, ys[0], .30], [x0 + .04, ys[1], 1.335])(g); for (const py of ys) box([x0, py - .015, .36], [x1, py + .015, .60])(g);
    box([x0, ys[0] - .05, top - .13], [x1 + .05, ys[0] - .015, top])(g); box([x0, ys[1] + .015, top - .13], [x1 + .05, ys[1] + .05, top])(g); box([x1 + .015, ys[0] - .015, top - .13], [x1 + .05, ys[1] + .015, top])(g);
    g.mat('linen'); box([x0 + .04, ys[0] + .02, .50], [x1 - .02, ys[1] - .02, .72], {bevel: .03})(g); for (const q of [-.27, .27]) box([x0 + .06, y + q - .24, .72], [x0 + .52, y + q + .24, .88], {bevel: .07})(g);
    g.mat(mat); box([x0 + .55, ys[0] + .01, .70], [x1 - .025, ys[1] - .01, .80], {bevel: .035})(g);
    const from = g.uv.length, [R, S] = CLOTH[mat] ?? [1, 1], M = d > 0 ? {X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [0, in_ + .01, z(0)], flip: false} : {X: [-1, 0, 0], Y: [0, -1, 0], Z: [0, 0, 1], o: [0, in_ - .01, z(0)], flip: false}, u = v => d > 0 ? v : -v;
    // Three curtains: at the head, at the foot, and round the corner of the foot.
    g.at(M, () => { const hangs = (a, b, tie) => { const [p, q] = [u(a), u(b)].sort((m, n) => m - n); curtain(g, p, q, .30, top - .12, 0, {folds: 5, deep: .05, tie: tie * d, tieAt: .95}); }; hangs(x0 + .06, x0 + .34, -1); hangs(x1 - .40, x1 - .04, 1); });
    for (let i = from; i < g.uv.length; i += 2) { g.uv[i] /= R; g.uv[i + 1] /= S; }
  });
}

// --- B-64 ------------------------------------------------------------------------------
export function b64(s) {
  build(s, 64, WHITE, 'After wall, half the inner wall and half the ceiling in the picture; the other walls by likeness', c => {
    const {s, k, P, Q, at, W, along, X, inn, E, box, id, outer} = c, silk = 'suiteTrellis', LO = .800, HI = 2.190, DH = 2.183;
    floor(c, 'carpet', 'a pale ground with small flowers in rows .18 apart is seen; its own pattern waits for its maker');
    const base = (g, l, ops) => { g.mat(k.wood); sheet(g, l, 2.545, ops, {rows: [.02, .13, .4, .66, .8, 1.5, 2.2, 2.4]}); for (const [a, b] of free(l, ops, .3, .03)) strip(g, a, b, 0, [[0, 0], [.016, 0], [.016, .100], [.010, .112], [0, .116]]); };
    const rails = (g, l, ops, pad = .10) => { for (const [a, b] of free(l, ops, .6, pad)) { g.mat(k.wood); strip(g, a, b, .768, [[0, -.034], [.006, -.030], [.010, -.012], [.024, -.004], [.026, .010], [.018, .020], [.006, .026], [0, .030]]); strip(g, a, b, .700, [[0, -.016], [.012, -.012], [.016, 0], [.012, .012], [0, .016]]); across(g, 'reel', a, b, .670, .0109, .0006); if (b - a > .3) { const m = Math.max(1, Math.round((b - a) / 1.0)), q = (b - a) / m; for (let i = 0; i < m; i++) { g.mat(k.wood); frame(g, rect(a + i * q + .05, .165, a + (i + 1) * q - .05, .600), 0, [[.004, 0], [.002, .006], [-.005, .006], [-.012, -.0002]]); } } } };
    // Frieze: flutes between a line of beads and the dentils, dark flowers over the piers.
    const frieze = (g, l, ops, bosses = [], skip = []) => { for (const [a, b] of free(l, skip.map(([a, b]) => ({a, b, lo: 0, hi: 3})), 0, 0)) { across(g, 'flute', a, b, 2.410, .1256, .0010); across(g, 'reel', a, b, 2.281, .0109, .0008); } for (const x of bosses) piece(g, 'patera', x - .05, 2.295, x + .05, 2.395, .006); };
    const portal = (g, d, F, B, hung, y0, open) => {
      jambs(g, d, k.wood, y0); g.mat(k.wood); casing(g, d, 0, .022, .012); strip(g, d.a - .10, d.b + .10, 2.272, [[0, -.010], [.014, -.006], [.018, .004], [.012, .010], [0, .012]]); across(g, 'reel', d.a, d.b, 2.250, .0109, .0008);
      piece(g, 'griffins', d.a + .005, 2.288, d.b - .005, 2.288 + (d.b - d.a - .01) * 118 / 690, .003); for (const x of [d.a - .099, d.b + .011]) { g.mat(k.wood); g.box([x, 0, .12], [x + .088, .009, 2.262], {bevel: .003, skip: '-y', step: .4}); frame(g, rect(x + .010, 1.60, x + .078, 2.225), .009, [[.002, 0], [0, .003], [-.003, .003], [-.005, 0]]); piece(g, 'candelabrum', x + .012, 1.665, x + .076, 2.205, .0098); piece(g, 'anthemion', x + .002, 2.288, x + .086, 2.406, .003); }
      if (F) hang(g, d, hung, k, [k, F], B, {y: y0 < -.08 ? -.05 : -.03, up: 1.02, open});
    };
    const auto = (g, w, ops, pad = .12) => { for (const [a, b] of free(w.l, ops, [LO, HI], pad)) { const l = b - a - .10; if (l < .2) continue; const m = l > 2.1 ? 2 : 1, q = l / m; for (let i = 0; i < m; i++) silkLeaves(g, k, silk, a + .05 + i * q + (i ? .04 : 0), LO, a + .05 + (i + 1) * q - (i < m - 1 ? .04 : 0), HI); } };
    s.part(P('walls', {name: 'White panelling with silk', material: 'store/enamel-white', note: 'After and inner wall as in H1729'}), g => {
      bent(g, id, () => g.at(W.after.m, () => { const w = W.after, [a, b] = [10.196, 10.908].map(along.after).sort((p, q) => p - q), d = {a, b, lo: 0, hi: DH}, Y = along.after, skip = [[a - .10, b + .10]]; base(g, w.l, [d]); rails(g, w.l, [d], .10); for (const [p, q] of [[8.835, 10.050], [11.060, 11.460], [11.680, 13.020], [13.140, 13.640]]) silkLeaves(g, k, silk, Y(q), LO, Y(p), HI, {cx: Y(11.255)}); g.mat(k.wood); frame(g, rect(Y(11.62), LO, Y(11.52), HI), 0, [[0, 0], [-.002, .004], [-.006, .004], [-.009, .0004]]); piece(g, 'candelabrum', Y(11.602), 1.62, Y(11.538), 2.16, .0012); frieze(g, w.l, [], [8.84, 11.06, 11.44, 11.69].map(Y), skip); portal(g, d, reliefFace, [WHITE, plainFace], 'b', -.05); }));
      g.at(W.inner.m, () => { const w = W.inner, A = along.inner, d = {...pick(Q, 64, w)[0], hi: DH}; base(g, w.l, [d]); rails(g, w.l, [d], .10); for (const [p, q] of [[129.655, 130.035], [130.105, 131.115], [131.185, 131.53]]) silkLeaves(g, k, silk, A(p), LO, A(q), HI, {cx: A(130.61)}); frieze(g, w.l, [], [129.70, 130.06].map(A), [[d.a - .10, d.b + .10]]); portal(g, d, reliefFace, [WHITE, plainFace], 'b', -.10); });
    });
    s.part(P('walls-unseen', {name: 'White panelling not in the picture', status: 'inferred', material: 'store/enamel-white', note: 'Forward wall, ship’s side and entry: as the after wall. The door to B-60 stands where H1726 has it'}), g => {
      bent(g, id, () => g.at(W.fore.m, () => { const w = W.fore, l = w.ops.map(o => { const [a, b] = DOORS['60/64'].map(along.fore); return {...o, a, b, hi: HEAD}; }), d = l[0]; base(g, w.l, l); rails(g, w.l, l); auto(g, w, [...l, {a: 2.30, b: 2.46, lo: 0, hi: 3}]); frieze(g, w.l, l, [], [[d.a - .10, d.b + .10]]); portal(g, {...d}, null, null, 'a', -.05); }));
      g.at(W.pier.m, () => { const w = W.pier, l = pick(Q, 64, w).map(o => ({...o, hi: DH})); base(g, w.l, l); rails(g, w.l, l); auto(g, w, l); frieze(g, w.l, l, [], l.map(d => [d.a - .10, d.b + .10])); for (const d of l) portal(g, d, reliefFace, [WHITE, plainFace], 'a', -.10); });
      g.at(W.end.m, () => { g.mat(k.wood); sheet(g, W.end.l, 2.45, [{...W.end.ops[0], hi: HEAD - .02}]); doorEnd(g, c, k, reliefFace); });
      g.at(outer.m, () => { const w = outer; base(g, w.l, w.ops); rails(g, w.l, w.ops, .06); auto(g, w, w.ops, .20); frieze(g, w.l, []); sashes(g, w, k.wood, silk); });
    });
    s.part(P('ceiling', {name: 'Cornice and ceiling', material: 'store/enamel-white', note: 'H1729 on the level 2.530: dentils, four rows of beads and one of leaves round the room, a lozenge round the lamp, a medallion before its point. The far half is the mirror of the near one'}), g => bent(g, id, () => {
      const H = overhead(g, at), R = H.box(X[0], box[1], X[1], box[3]), T = FLAT, w = 'store/enamel-white'; g.mat(w); H.down(H.inset(R, .112), T, .22);
      H.mould(R, [[0, 2.411], [.010, 2.413], [.014, 2.419]]); run0(g, H, R); g.mat(w); H.mould(R, [[.016, 2.456], [.030, 2.460], [.034, 2.470], [.050, 2.478], [.056, 2.486]]); H.mould(R, [[.056, 2.494], [.074, 2.498], [.100, 2.516], [.106, 2.524], [.112, T]]);
      const lift = (a, b, d = .012) => { g.mat(w); H.mould(R, [[a, T], [a + .004, T - d], [b - .004, T - d], [b, T]]); }; lift(.44, .50); lift(.66, .85); lift(1.02, 1.10);
      for (const q of [.465, .825, 1.055]) H.band('reel', R, q, .0109, T - .0132); H.band('leaves', R, .690, .034, T - .0132); H.band('reel', R, 1.180, .0109, T - .0012);
      const L = [[130.83, 11.25], [131.60, 12.61], [132.37, 11.25], [131.60, 9.89]]; g.mat(w); H.mould(L, [[-.050, T], [-.046, T - .012], [.040, T - .012], [.046, T]]); H.band('leaves', L, 0, .034, T - .0132); H.band('reel', L, -.038, .0109, T - .0132);
      for (const [x, e] of [[130.52, 1], [132.68, 1]]) { H.lay('medallion', [x, 11.25], .19, .42, T - .0014); for (const q of [-1, 1]) H.lay('tablet', [x, 11.25 + q * .40], .29, .064, T - .0014, PI / 2); void e; }
      lintel(g, c, w);
    }));
    s.part(P('lights', {name: 'Lamps', material: 'firstLine', note: 'The cut bowl .28 across with its cone is that of B-58; on the wall two candles with pleated shades are seen: stand-in'}), g => { lampAt(g, at, 131.60, 11.23, FLAT); lampAt(g, at, (E + X[1]) / 2, 7.95, 2.45, false, 1.5); sconce(g, at, X[0] + .002, 12.44, 1.86, 0); });
    s.part(P('gear', {name: 'Hook, switches and pocket', material: 'store/nickel-plate'}), g => { g.put('first/hook', ...at(X[0] + .004, 11.26, 1.90), 0); g.put('first/hook', ...at(129.85, inn + .004, 1.65), PI / 2); g.put('prop/switch-plate-first', ...at(X[0] + .024, 10.145, 1.495), 0, {stand: 'first/push'}); g.put('prop/net-pocket', ...at(130.61, inn + .002, 1.13), PI / 2, {with: {swing: 62}}); });
    canopyBed(c, {wood: 'store/mahogany-dark', cloth: silk, x: 130.66, y: 9.40, long: 1.94, wide: 1.30, top: 2.405, note: 'Stand-in. Dark wood with fine inlaid lines, a canopy with a scalloped edge, striped and flowered curtains: H1729'});
  });
}
// The dentils stand upright under the cornice: the band is laid on a face, not on the soffit.
function run0(g, H, R) { H.upright('dentil', R, .014, 2.418, 2.456); }

// --- B-60 ------------------------------------------------------------------------------
export function b60(s) {
  build(s, 60, MAHOGANY, 'After wall, half the inner wall and most of the ceiling in the picture; the other walls by likeness', c => {
    const {s, k, P, Q, at, W, along, X, inn, E, box, id, outer} = c, silk = 'suiteDamask', LO = .800, HI = 2.246, DH = 2.127;
    floor(c, 'carpet', 'a lattice of .112 on a pale ground is seen; its own pattern waits for its maker');
    const base = (g, l, ops) => { g.mat(k.wood); sheet(g, l, 2.33, ops, {rows: [.02, .13, .4, .66, .8, 1.5, 2.2]}); for (const [a, b] of free(l, ops, .3, .05)) strip(g, a, b, 0, [[0, 0], [.018, 0], [.018, .110], [.012, .124], [0, .130]]); for (const [a, b] of free(l, ops, .6, .15)) { strip(g, a, b, .730, [[0, -.060], [.006, -.054], [.010, -.030], [.026, -.018], [.030, .006], [.024, .022], [.012, .034], [.008, .046], [0, .052]]); const m = Math.max(1, Math.round((b - a) / .95)), q = (b - a) / m; for (let i = 0; i < m && b - a > .3; i++) frame(g, rect(a + i * q + .05, .19, a + (i + 1) * q - .05, .60), 0, [[.006, 0], [.004, .008], [-.004, .008], [-.014, -.0002]]); } };
    const portal = (g, d, F, B, hung, y0, o = {}) => { // eared architrave, head panel with a flower between two brackets, its own small cornice
      jambs(g, d, k.wood, y0); const w = .105; g.mat(k.wood); g.mould([[w, 0], [w, .026], [w - .010, .034], [w - .022, .030], [w - .030, .020], [.034, .020], [.026, .026], [.014, .024], [.008, .012], [0, .010], [0, 0]], [[d.a, 0], [d.a, d.hi], [d.b, d.hi], [d.b, 0]].map(([x, z]) => [x, 0, z]), {up: [0, 1, 0]});
      // Read in st0227 by the camera of the joint solution: panel 2.211 to 2.332, brackets 2.25 to 2.398, and the crown of the wall breaking forward over them to 2.473.
      const top = 2.398, z = d.hi + w - .030, cx = (d.a + d.b) / 2, H = [cx - .300, 2.214, cx + .300, 2.330]; g.box([d.a - .110, 0, z], [d.b + .110, .020, top], {bevel: .003, skip: '-y', step: .4}); frame(g, rect(...H), .020, [[.010, 0], [.006, .012], [-.004, .012], [-.014, .001]]); boss(g, cx, 2.272, .106, .066, .0225, 'suiteOrnDark');
      for (const m of [d.a - .060, d.b + .060]) { g.box([m - .042, .02, 2.250], [m + .042, .044, top], {bevel: .008, skip: '-y'}); piece(g, 'anthemion', m - .038, 2.262, m + .038, top - .010, .0448, {mat: 'suiteOrnDark'}); }
      g.mould([[0, 0], [.050, 0], [.052, .012], [.066, .020], [.074, .040], [.090, .050], [.096, .064], [.096, .076], [0, .076], [0, 0]], [[d.b + .110, top], [d.a - .110, top]].map(([x, u]) => [x, 0, u]), {up: [0, 0, 1]}); for (const x of [d.a - .110, d.b + .110]) g.box([x - .004, 0, top], [x + .004, .094, top + .074], {bevel: .002, skip: '-y'}); if (F) hang(g, d, hung, k, [k, F], B, {y: -.05, ...o});
    };
    const auto = (g, w, ops, pad = .20) => { for (const [a, b] of free(w.l, ops, [LO, HI], pad)) { const l = b - a - .08; if (l < .25) continue; const m = l > 2.1 ? 2 : 1, q = l / m; for (let i = 0; i < m; i++) silkShaped(g, k, silk, a + .04 + i * q + (i ? .07 : 0), LO, a + .04 + (i + 1) * q - (i < m - 1 ? .07 : 0), HI); } };
    s.part(P('walls', {name: 'Mahogany panelling with silk', material: 'store/mahogany', note: 'After and inner wall as in H1726'}), g => {
      bent(g, id, () => g.at(W.after.m, () => { const w = W.after, Y = along.after, [a, b] = DOORS['60/64'].map(Y).sort((p, q) => p - q), d = {a, b, lo: 0, hi: DH}; base(g, w.l, [d]); for (const [p, q, m] of [[8.840, 10.010, 9.76], [11.010, 11.570, 11.29], [11.720, 13.010, 12.365], [13.14, 13.66, 13.40]]) silkShaped(g, k, silk, Y(q), LO, Y(p), HI, {cx: Y(m)}); portal(g, d, plainFace, [WHITE, reliefFace], 'b', -.05, {open: -PI / 2 * .985}); }));
      g.at(W.inner.m, () => { const w = W.inner, A = along.inner, d = {...pick(Q, 60, w)[0], hi: DH}; base(g, w.l, [d]); for (const [p, q] of [[133.345, 133.74], [133.885, 135.13]]) silkShaped(g, k, silk, A(p), LO, A(q), HI); portal(g, d, plainFace, [WHITE, plainFace], 'b', -.10); });
    });
    s.part(P('walls-unseen', {name: 'Mahogany not in the picture', status: 'inferred', material: 'store/mahogany', note: 'Forward wall, ship’s side and entry: as the after wall'}), g => {
      bent(g, id, () => g.at(W.fore.m, () => { const w = W.fore, l = pick(Q, 60, w).map(o => ({...o, hi: DH})); base(g, w.l, l); auto(g, w, l); for (const d of l) portal(g, d, d.a > 3 ? null : plainFace, [WHITE, plainFace], 'a', -.05); }));
      g.at(W.pier.m, () => { base(g, W.pier.l, []); auto(g, W.pier, []); }); g.at(W.end.m, () => { g.mat(k.wood); sheet(g, W.end.l, 2.45, [{...W.end.ops[0], hi: HEAD - .02}]); doorEnd(g, c, k, plainFace); });
      g.at(outer.m, () => { const w = outer; g.mat(k.wood); sheet(g, w.l, 2.33, w.ops, {rows: [.02, .13, .6, 1.2, 1.8, 2.2]}); for (const [a, b] of [[0, w.l]]) strip(g, a, b, 0, [[0, 0], [.018, 0], [.018, .110], [.012, .124], [0, .130]]); auto(g, w, w.ops, .20); sashes(g, w, k.wood, silk); });
    });
    s.part(P('ceiling', {name: 'Frieze, cove and ceiling', material: 'store/enamel-white', note: 'H1726 on the levels of the joint solution: mahogany frieze to 2.476, a plain cove to 2.558, a border of leaves, a broken oval of 1.95 between beads. The ends out of the picture are the mirror of the others'}), g => bent(g, id, () => {
      const H = overhead(g, at), R = H.box(X[0], box[1], X[1], box[3]), T = 2.580, w = 'store/enamel-white', C = 2.558;
      g.mat(k.wood); H.mould(R, [[0, 2.300], [.012, 2.304], [.018, 2.318], [.012, 2.330], [.012, 2.412], [.020, 2.416], [.028, 2.434], [.044, 2.446], [.050, 2.462], [.050, 2.476], [.030, 2.476]]);
      g.mat(w); H.mould(R, [[.030, 2.472], [.040, 2.502], [.070, 2.528], [.120, 2.546], [.200, 2.555], [.280, C]]); H.mould(R, [[.280, C], [.284, C - .010], [.294, C - .010]]); H.band('vine', R, .294, .090, C - .006); g.mat(w); H.mould(R, [[.384, C - .008], [.396, C - .008], [.404, T - .010], [.440, T - .006], [.446, T]]); H.down(H.inset(R, .446), T, .22);
      for (const q of [.520, .590]) H.band('reel', R, q, .0109, T - .0012);
      // One quarter of the oval, from its waist up to its end, and the other three as mirrors.
      const O = [135.03, 11.24], a = .975, hx = y => a * Math.sqrt(1 - (y / 1.80) ** 2), S = hx(.92), q = [...range(.08, .92, 7).map(y => [hx(y), y]), [S, 1.00], [S - .10, 1.00], [S - .10, 1.08], ...range(0, PI / 2, 9).slice(1).map(t => [(S - .10) * Math.cos(t), 1.08 + .66 * Math.sin(t)])];
      const up = [...q, ...[...q].reverse().slice(1).map(([x, y]) => [-x, y])], clean = [...up, ...up.map(([x, y]) => [-x, -y])].reverse().map(([x, y]) => [O[0] + x, O[1] + y]);
      g.mat(w); H.mould(clean, [[0, T], [.004, T - .022], [.014, T - .028], [.024, T - .026], [.030, T - .018]], {step: 9}); H.band('leaves', clean, .030, .046, T - .0185, {step: 9}); g.mat(w); H.mould(clean, [[.076, T - .018], [.084, T - .024], [.096, T - .020], [.112, T - .006], [.116, T]], {step: 9}); H.band('reel', clean, .130, .0109, T - .0012, {step: 9}); H.band('reel', clean, -.055, .0109, T - .0012, {step: 9}); H.band('reel', clean, .260, .0109, T - .0012, {step: 9});
      lintel(g, c, k.dark);
    }));
    s.part(P('lights', {name: 'Lamps', material: 'firstLine', note: 'Stand-ins: an opal bowl on the ceiling, a carved wall lamp with two hanging shades over the bed and one with two candles over the sofa are seen'}), g => { lampAt(g, at, 135.03, 11.25, 2.575); lampAt(g, at, (E + X[1]) / 2, 7.95, 2.45, false, 1.5); sconce(g, at, X[0] + .002, 9.43, 1.665, 0); sconce(g, at, X[0] + .002, 12.41, 1.90, 0); });
    s.part(P('gear', {name: 'Hook, push and pocket', material: 'store/nickel-plate'}), g => { g.put('first/hook', ...at(X[0] + .004, 11.29, 1.81), 0); g.put('first/hook', ...at(133.46, inn + .004, 1.65), PI / 2); g.put('prop/switch-plate-first', ...at(X[0] + .024, 13.08, 1.455), 0, {stand: 'first/push'}); g.put('first/push', ...at(X[0] + .002, 9.44, 1.23), 0); g.put('prop/net-pocket', ...at(134.11, inn + .002, 1.065), PI / 2, {with: {swing: 62}}); });
  });
}

// --- furniture ---------------------------------------------------------------------------
// Places by the pictures. What is not yet made after its own picture is a plain
// piece of about the right size: the list of what is wanted is crew/briefs/suites.md.
export function furniture(s) {
  const put = (n, name, note, draw) => { const Q = facesOf('cabin-b-' + n); s.part({id: `first/b${n}-furniture`, name, parent: 'first/b' + n, material: n === 60 || n === 64 ? 'store/mahogany' : 'store/oak-plain', evidence: NAMES[n], status: 'photograph', note: 'Stand-ins, places by the picture. ' + note}, g => draw(g, (x, y, up = .005) => Q.at(x, y, up))); };
  // Light is kept at points. Those in the corners of the apron stand in the legs and see none, so it needs some between.
  const table = (g, at, x, y, w, d, h, wood, {turn = 0, legs = .022, sides = 0} = {}) => g.at(place(...at(x, y), turn), () => { g.mat(wood); if (sides) { const P = range(0, 2 * PI, sides).slice(0, -1).map(t => [w / 2 / Math.cos(PI / sides) * Math.cos(t + PI / sides), d / 2 / Math.cos(PI / sides) * Math.sin(t + PI / sides)]); g.fill(P, ([a, b]) => [a, b, h], {step: .2}); g.fill(P, ([a, b]) => [a, b, h - .025], {flip: true, step: .3}); g.mould([[0, h - .025], [.004, h - .012], [0, h]], [...P].map(([a, b]) => [a, b, 0]), {closed: true}); } else g.box([-w / 2, -d / 2, h - .025], [w / 2, d / 2, h], {bevel: .005, step: .2}); const a = w / 2 - .06, b = d / 2 - .06; for (const [u, v, x, y] of [[-1, -1, 1, 0], [1, 1, -1, 0], [1, -1, 0, 1], [-1, 1, 0, -1]]) g.quad([u * a, v * b, h - .10], [2 * a * x, 2 * b * y, 0], [0, 0, .075], {step: .035}); for (const i of [-1, 1]) for (const j of [-1, 1]) g.box([i * a - legs, j * b - legs, 0], [i * a + legs, j * b + legs, h - .025], {bevel: .004}); });
  put(57, 'Furniture of B-57', 'White iron bed, oblong oak table, oak chairs with an open back, sofa along the after wall; washstand and dressing table by the plan', (g, at) => {
    g.put('first/bed', ...at(137.955, -9.455)); g.put('first/chair-oak', ...at(138.40, -11.10), -1.19); g.put('first/chair-oak', ...at(139.95, -9.55), PI * .97); table(g, at, 138.325, -11.78, .505, .645, .74, 'store/oak-plain'); g.put('first/lamp-table', ...at(138.375, -11.62, .745), .4); g.put('first/settee-oak', ...at(137.36, -12.10)); g.put('first/wash-oak', ...at(140.265, -11.70), PI); g.put('first/dressing-oak', ...at(140.262, -12.76), PI);
  });
  put(63, 'Furniture of B-63', 'Oak bed with curtains under it, eight-sided table .60 across, two chairs, sofa; washstand and dressing table by the plan', (g, at) => {
    g.put('first/bed-oak-wide', ...at(130.66, -9.435)); table(g, at, 131.16, -11.65, .56, .56, .72, 'store/oak-plain', {sides: 8}); g.put('first/lamp-table', ...at(131.16, -11.60, .725), .4); g.put('first/chair-oak', ...at(131.126, -10.893), -1.2); g.put('first/chair-oak', ...at(132.70, -9.79), PI); g.put('first/chair-oak', ...at(130.72, -12.15), 1.1); g.put('first/settee-oak', ...at(130.06, -12.20)); g.put('first/wash-oak', ...at(132.92, -11.70), PI); g.put('first/dressing-oak', ...at(132.92, -12.76), PI);
  });
  put(59, 'Furniture of B-59', 'Table .66 by .48 on turned legs, tub chair in figured velvet, sofa; washstand and dressing table by the plan', (g, at) => {
    table(g, at, 134.50, -11.60, .66, .48, .73, 'store/oak-plain'); g.put('first/lamp-table', ...at(134.36, -11.52, .735), .4); g.put('first/chair-oak', ...at(134.80, -10.72), -2.6); g.put('first/settee-oak', ...at(133.72, -12.00)); g.put('first/wash-oak', ...at(136.54, -11.70), PI); g.put('first/dressing-oak', ...at(136.54, -12.76), PI);
  });
  put(60, 'Furniture of B-60', 'Mahogany bed with shaped ends, second bed, table .58 by .68, chairs with a shaped splat, round-backed armchair, sofa', (g, at) => {
    g.put('first/bed-panel', ...at(134.338, 9.435)); g.put('first/chair-splat', ...at(135.35, 9.69), .35); g.put('first/armchair', ...at(134.35, 11.13), 1.2); g.put('first/chair-splat', ...at(135.25, 11.95), 2.9); table(g, at, 134.51, 11.85, .52, .66, .72, 'store/mahogany'); g.put('first/lamp-table', ...at(134.53, 11.83, .725), .4); g.put('first/sofa', ...at(133.578, 11.99)); g.put('first/bed-single', ...at(134.40, 13.262)); g.put('first/dressing', ...at(136.545, 12.45), PI); g.put('first/wash', ...at(136.545, 11.45), PI);
  });
  put(64, 'Furniture of B-64', 'Oval table .70 by .61 with a brass gallery below, armchair with a round back, side chair with crossed splats, couch, second bed', (g, at) => {
    g.put('first/table', ...at(130.72, 11.81), 0, {scale: [1.20, 1.50, .96]}); g.put('first/lamp-table', ...at(130.98, 11.71, .715), .4); g.put('first/armchair', ...at(130.70, 11.17), 1.48); g.put('first/chair', ...at(131.80, 9.45), PI); g.put('first/sofa', ...at(129.93, 11.99)); g.put('first/bed-single', ...at(130.70, 13.262)); g.put('first/dressing', ...at(132.92, 12.45), PI); g.put('first/wash', ...at(132.92, 11.45), PI);
  });
}
