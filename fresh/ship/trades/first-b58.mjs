// B-58 from Titanic's own photograph H1728. B-60 beside it is in suite-rooms.mjs;
// what `room` still can do in dark wood was its stand-in.
//
// The photographer's camera, fitted to the walls, doors and cornice of the
// plan: eye at x 139.898, y 13.108, 1.567 over the deck, in front of the after
// window of the two; turned .610 from athwart to aft; level, the plate shifted.
// Forty readings lie within a pixel or two of the plan. So heights here are
// read, not guessed: rail .57, panels from .70 to 2.17, dark line 2.387,
// ceiling 2.50 over the deck, .14 under the deck above.
// The vessel's side, the forward wall and the inner side of the entry are not
// in the picture. They follow the walls that are.
import {place, mix} from '../core.mjs';
import {range, facesOf, straight, bent, sheet, rect, curtain, window, casing, face, plate, strip, frame} from '../rooms/restaurant-lib.mjs';
import {PI, WHITE, DARK, damask, hung, dado, rails, doorCase, leaf, sill, lining, carpet, pelmet, runOn, piece, line} from './first-kit.mjs';
import {ceiling, TOP, HALL} from './first-ceiling.mjs';

const H58 = 'H1728 (Harland & Wolff), Titanic B-58. The museum calls it B 38; doors and walls agree with B-58 of the plan';
export const HEAD = 2.12;
export const B58 = 'cabin-b-58', PRESS = 'b-port-cabin-block-aft-of-private-promenade-observed-wrr-12';
export const TAKES = [...[B58].flatMap(r => ['wall', 'door', 'floor', 'lamp', 'things'].map(p => `cabins/B/${r}#${p}`)), ...['wall', 'door', 'floor', 'lamp'].map(p => `cabins/B/${PRESS}#${p}`)];
const WARM = [1, .74, .46];

// The page's camera for the same picture: level, with the plate shifted.
export const CAMERA = {eye: [139.8984, 13.1078, 22.473 + 1.5667], turn: .6098, focal: 831.6, size: [1292.8, 757.2], crop: [0, 0, 1200, 908]};
export const views = {
  'first-b58-photo': {name: 'B-58, as photographed', group: 'First-class cabins', eye: CAMERA.eye, target: [CAMERA.eye[0] - Math.sin(CAMERA.turn), CAMERA.eye[1] - Math.cos(CAMERA.turn), CAMERA.eye[2]], focal: CAMERA.focal, size: CAMERA.size, crop: CAMERA.crop, fov: 62, lamp: .0003, exposure: 150, haze: 0},
  // H1728 is lit by the windows behind the camera. The three ten-thousandths of
  // lamp are inferred: something lights the clothes room, which is white there.
  'first-b58': {name: 'B-58, from the door', group: 'First-class cabins', eye: [140.1, 8.9, 24.09], target: [138.1, 12.6, 23.4], fov: 72},
};

export function b58(s) {
  s.part({id: 'first/b58', name: 'First-class stateroom B-58', parent: 'first', material: 'firstWhite', evidence: H58, status: 'photograph', note: 'Three walls in the picture, the others by likeness'});
  room(s, B58, 'first/b58', WHITE, H58); press(s); b58Things(s);
}

// Openings of this model: the plan's, with the head and the jamb of the picture.
function openings(id, w) {
  return w.ops.map(o => {
    if (o.type !== 'door') return o;
    if (id === B58 && w.i === 0) return {...o, a: 2.12, hi: HEAD, big: true};
    if (id === B58 && (w.i === 5 || w.i === 1 || w.i === 2)) return {...o, hi: HEAD, big: true};
    return o;
  });
}

function room(s, id, base, k, ev) {
  // The partitions give way to the windows in their last half metre, which H1728 does not
  // show (its camera sees the after wall to y 12.2). The dressing is measured along the
  // straight wall and bent onto the slant.
  const Q = facesOf(id, undefined, straight(id)), real = facesOf(id), outer = real.walls.find(w => Math.min(Math.abs(w.p[1]), Math.abs(w.q[1])) > 13.6), at = Q.at, B = id === B58, [X0, Y0, X1, Y1] = [Q.ring[0][0], Q.ring[0][1], Q.ring[4][0], Q.ring[4][1]], E = Q.ring[1][0];
  const P = (n, o) => ({id: `${base}-${n}`, parent: base, material: k.wood, evidence: ev, status: 'photograph', ...o});
  s.part(P('floor', {name: 'Carpet', material: 'firstCarpet', note: 'Trellis of 62 mm with lines darker than the ground, and a seam every 27 inches: H1728 laid flat. H1726 shows one like it. Both plates, which see red and deep green as dark, have it pale: the drab fawn is inferred'}), g => carpet(g, real.ring, (x, y) => at(x, y, .005), B ? {} : {seam: 139.04 - 5 * .686}));
  s.part(P('walls', {name: 'Panelling'}), g => {
    for (const w of Q.walls.slice(0, 3)) g.at(w.m, () => (w.i === 0 ? inner : entry)(g, w, openings(id, w), k, B));
    bent(g, id, () => g.at(Q.walls[5].m, () => side(g, Q.walls[5], openings(id, Q.walls[5]), k, B)));
  });
  s.part(P('walls-unseen', {name: 'Panelling not in the picture', status: 'inferred', note: 'Follows the inner and the after wall: same rails, arches and strips. The camera stood against the ship’s side, so nothing of these walls is known'}), g => {
    bent(g, id, () => g.at(Q.walls[3].m, () => forward(g, Q.walls[3], openings(id, Q.walls[3]), k, B))); g.at(outer.m, () => windows(g, outer, k));
  });
  // Cornice and ceiling of the room itself, a plain rectangle; the entry has a
  // lower ceiling behind a lintel.
  s.part(P('ceiling', {name: 'Ceiling and cornice', material: 'firstCeiling', note: B ? 'Laid out from H1728 set flat on the level of the ceiling. The after half, behind the camera, is a mirror of the other' : 'White, with a border and an oval of leaves: H1726, read by eye'}), g => bent(g, id, () => ceiling(g, Q, k, B)));
  s.part(P('lights', {name: 'Lamps', material: 'firstLine', note: 'Bowl, small bowl of the entry and the bracket at the bed are in H1728. Candle power after the lights brief'}), g => {
    const c = [(X0 + X1) / 2, (Y0 + Y1) / 2]; g.put('first/bowl', ...at(...c, TOP)); g.lamp(at(...c, TOP - .14), WARM, 3.6, .1); const e = [(E + X1) / 2, Y0 - .66]; g.put('first/bowl-small', ...at(...e, HALL)); g.lamp(at(...e, HALL - .10), WARM, 1.6, .05);
    const side = (x, y, turn) => { g.put('first/bracket', ...at(x, y, 1.700), turn); for (const j of [-1, 1]) g.lamp(at(x + .085 * Math.cos(turn) - j * .09 * Math.sin(turn), y + .085 * Math.sin(turn) + j * .09 * Math.cos(turn), 1.68), WARM, .7, .045); };
    // At the bed: stem read in H1728 at 7200 pixels (#2089). No picture shows the
    // other wall: the lamp hangs in the middle of the broad panel, clear of the
    // washstand's glass cupboard.
    side(X0 + .002, B ? 9.582 : 9.546, 0); side(X1 - .002, B ? 10.86 : 11.98, PI);
  });
}

const cut = (g, w, ops, k, top = 2.40) => { g.mat(k.wood); sheet(g, w.l, top, ops, {rows: [.02, .13, .30, .6, 1.2, 1.8, 2.2]}); };
// `shift`: where the figure of the silk stands in a panel, as `silk` in
// first-kit.mjs has it, measured in H1728 (crew/props/silk-b58.md). Every panel in
// the picture is centred, on an oval or between two, and the ovals stand level all
// round, 2.00 to 2.05 up. Panels out of the picture follow that rule.
const upper = (g, k, a, b, kind, shift = kind === 'arch' ? [0, .140] : [0, .152]) => damask(g, k, a, b, .708, kind === 'arch' ? 2.185 : 2.166, k.orn ? kind : 'ogee', shift);
function strips(g, k, a, b) { g.mat(k.wood); frame(g, rect(a, .708, b, 2.166), 0, [[0, 0], [-.003, .004], [-.008, .004], [-.011, .0006]]); if (!k.orn) return; g.mat(k.line); line(g, rect(a, .708, b, 2.166), 0, .006, .0052); g.put('first/bowdrop', (a + b) / 2, .001, 2.153, PI / 2); }

// Inner wall, with the wardrobe door: arch, broad panel, arch.
function inner(g, w, ops, k, B) {
  cut(g, w, ops, k); rails(g, k, 0, w.l, ops); for (const [a, b, n, s] of [[.030, .385, 'arch', [0, .141]], [.503, 1.459, 'rect', [.5, .152]], [1.557, 1.955, 'arch', [0, .181]]]) upper(g, k, a, b, n, s); for (const [a, b] of [[.04, .43], [.50, 1.46], [1.53, 1.98]]) dado(g, k, a, b);
  for (const o of ops) { if (!B) { sill(g, o); continue; } doorCase(g, k, o); sill(g, o); lining(g, o, k); leaf(g, o, k, k, 'b', {band: 'lines'}); }
  // Over the pillows, u .205, foot 1.50 up, H1728 has a bar with a ball and an
  // anchor-shaped foot. No triple hook: its own maker is asked for it (#2130).
  if (B) g.put('prop/net-pocket', .9954, .0015, 1.0374, PI / 2, {with: {swing: 62}}); // place read from H1728 (#2157); its watch hook has turned on its screw
}
// The dark side of the door, heights read along its near edge in H1728.
const POLISHED = {arch: true, band: false, s: .080, mid: [.770, .920]};
// After wall: panel over the bed, door to the next room, arch with a hook,
// narrow strip with a bow, broad panel.
function side(g, w, ops, k, B) {
  cut(g, w, ops, k); rails(g, k, 0, w.l, ops);
  for (const [a, b, n, s] of [[.10, .47, 'arch'], [.72, 1.995, 'rect', [0, .155]], [2.227, 2.61, 'arch', [0, .139]], [3.945, 4.753, 'rect', [.25, .149]]]) upper(g, k, a, b, n, s);
  for (const [a, b] of [[.554, .634], [2.079, 2.158]]) strips(g, k, a, b); for (const [a, b] of [[.08, .60], [.70, 1.93], [2.02, 2.65], [3.70, 4.90]]) dado(g, k, a, b);
  for (const o of ops) { sill(g, o); if (!B) { g.mat(k.wood); casing(g, o, 0, .07, .022); lining(g, o, k, -.10, 0); leaf(g, o, k, WHITE, 'b', POLISHED, {}); continue; } doorCase(g, k, o); lining(g, o, k, -.05); leaf(g, o, k, DARK, 'b', {}, POLISHED); }
  g.put('first/hook', 2.4175, .004, 1.80, PI / 2);   // middle of the arch, read from the plate (#2129)
  g.put('first/push', 4.193, .002, 1.206, PI / 2);
}
function forward(g, w, ops, k, B) {
  cut(g, w, ops, k); const m = 2.462; rails(g, k, 0, w.l, ops);
  if (B) { dado(g, k, .12, 1.16, .708, 2.166); dado(g, k, 1.26, 2.30, .708, 2.166); dado(g, k, .12, 1.16); dado(g, k, 1.26, 2.30); }
  const list = B ? [[2.70, 3.53, 'rect'], [3.65, 4.03, 'arch'], [4.32, 5.62, 'rect'], [5.91, 6.29, 'arch'], [6.42, 7.35, 'rect']] : [[2.55, 3.72, 'rect'], [4.82, 5.20, 'arch'], [5.45, 6.72, 'rect'], [6.95, 7.33, 'arch']];
  for (const [a, b, n] of list) { upper(g, k, a, b, n); dado(g, k, a - .03, b + .03); } if (B) for (const [a, b] of [[4.14, 4.22], [5.72, 5.80]]) strips(g, k, a, b);
  for (const o of ops) { if (!o.big) { sill(g, o); continue; } doorCase(g, k, o); lining(g, o, k, -.05); }      // each room lines its half of the wall
  if (B) g.put('first/hook', 3.84, .004, 1.80, PI / 2); // in B-60 the mirror of the dressing table stands there
  g.put('first/notice', B ? .62 : 1.75, .004, 1.50, PI / 2); void m;
}
// Ship's side: two windows with curtains drawn back, a damask panel between.
function windows(g, w, k) {
  const ops = w.ops; cut(g, w, ops, k); rails(g, k, 0, w.l, ops); const [p, q] = ops;
  upper(g, k, p.b + .24, q.a - .24, 'rect'); dado(g, k, p.b + .16, q.a - .16); for (const o of ops) dado(g, k, o.a - .06, o.b + .06);
  for (const o of ops) {
    window(g, o, {d: .07, wood: k.wood, cols: 1, rows: 2, bar: .03, thick: .026, glass: null}); g.mat('portInside'); plate(g, rect(o.a + .036, o.lo + .036, o.b - .036, o.hi - .036), -.058);
    // Daylight. Rays sent out at random seldom find two small windows and leave
    // the room in streaks; so the pane is closed to them and eight openings,
    // together as large as it, let the sky in, as at a side light.
    for (const u of [.28, .72]) for (const v of [.14, .38, .62, .86]) g.port([mix(o.a, o.b, u), -.045, mix(o.lo, o.hi, v)], [0, 1, 0], Math.sqrt((o.b - o.a - .072) * (o.hi - o.lo - .072) / 8 / PI));
    g.mat(k.wood); casing(g, o, 0, .05, .02); if (k.orn) { g.mat(k.line); line(g, rect(o.a, o.lo, o.b, o.hi), 0, .057, .0035); }
    const e = .13, W = o.b - o.a, z0 = o.lo - .12, z1 = 2.27; hung(g, () => { curtain(g, o.a - e, o.a + W * .36, z0, z1, .03, {folds: 4, deep: .032, tie: -1, tieAt: 1.42}); curtain(g, o.b - W * .36, o.b + e, z0, z1, .034, {folds: 4, deep: .032, tie: 1, tieAt: 1.42}); pelmet(g, o.a - e - .02, o.b + e + .02, 2.275, .012, {drop: .17, out: .085, mat: 'firstCurtain', edge: 'firstLine'}); });
  }
}
// The entry: door of the private passage, and the door to the corridor.
function entry(g, w, ops, k, B) {
  if (w.i === 1) { cut(g, w, ops, k); rails(g, k, 0, w.l, ops, {rail: !ops.length}); const o = ops[0]; if (!o) { for (const [a, b] of [[.14, 1.16], [1.28, 2.32]]) { dado(g, k, a, b, .708, 2.166); dado(g, k, a, b); } return; } dado(g, k, .14, o.a - .14, .30, 2.166); dado(g, k, o.b + .12, w.l - .06, .30, 2.166); sill(g, o); leaf(g, o, k, WHITE, 'b'); if (B) { doorCase(g, k, o); lining(g, o, k); } else { g.mat(k.wood); casing(g, o, 0, .07, .022); lining(g, o, k, -.10, 0); } return; }
  cut(g, w, ops, k, HALL); const o = ops[0]; if (!o) return; const a = o.a, b = Math.min(o.b, w.l), c = (a + b) / 2, h = o.hi, O = {...o, b};
  g.mat(k.wood); strip(g, 0, w.l, h + .012, [[0, -.012], [.016, -.010], [.020, .002], [.014, .012], [0, .014]]); lining(g, O, k, -.10, 0); sill(g, O);
  // B-58 has the door made after its own photograph. B-60's is not in any picture.
  if (B) g.put('prop/door-corridor-louvred', c, 0, h / 2, PI / 2, {with: {breadth: .724, hand: 1, walk: true}});
  else leaf(g, O, k, WHITE, 'b', {louvre: true, low: .175, mid: [.835, 1.085], stop: true}, {louvre: true, low: .175, mid: [.835, 1.085]});
  // Fluted band, then the grille with a tablet each side.
  const z = h + .055, T = .107; if (k.orn) { runOn(g, 'flute', [[0, h + .048], [w.l, h + .048]], 0, 0, .030, .002, false); for (const x of [Math.max(.008, a + .012), Math.min(b, w.l) - T - .012]) piece(g, 'small', x, z + .004, x + T, z + .130, .002); }
  const x0 = c - .235, x1 = c + .235, n = 29, q = (x1 - x0 - .024) / n, slots = range(0, n - 1, n - 1).map(i => [x0 + .012 + i * q + q * .27, z + .016, x0 + .012 + i * q + q * .73, z + .114]); g.mat('dark'); face(g, x0 + .004, z + .006, x1 - .004, z + .124, .0008); g.mat(k.wood);
  g.fill([[x0, z], [x1, z], [x1, z + .130], [x0, z + .130]], ([x, v]) => [x, .005, v], {flip: true, step: 9, holes: slots}); frame(g, rect(x0, z, x1, z + .130), 0, [[.004, 0], [.003, .008], [-.004, .008], [-.006, .005]]);
}

// The clothes room beyond the wardrobe door: plain and pale.
function press(s) {
  const Q = facesOf(PRESS), at = Q.at, base = 'first/b58-press';
  s.part({id: base, name: 'Wardrobe of B-58', parent: 'first/b58', material: 'firstWhite', evidence: H58, status: 'photograph', note: 'Plain pale walls and a folded luggage stand are seen through the door. Shelf and rail are inferred; no hook is seen'}, g => {
    carpet(g, Q.ring, (x, y) => at(x, y, .005)); g.mat('firstCeiling'); g.fill(Q.ring, ([x, y]) => at(x, y, 2.42), {flip: true, step: .4});
    for (const w of Q.walls) g.at(w.m, () => { const ops = w.ops.map(o => ({...o, b: o.a + .606, hi: HEAD})); g.mat('firstCeiling'); sheet(g, w.l, 2.42, ops); for (let x = .62; x < w.l - .2; x += .62) if (!ops.some(o => x > o.a - .05 && x < o.b + .05)) g.box([x - .001, 0, .13], [x + .001, .0012, 2.42], {skip: '-y'}); g.mat('firstDark'); for (const [a, b] of ops.length ? [[ops[0].b + .06, w.l]] : [[0, w.l]]) g.box([a, 0, 0], [b, .014, .12], {bevel: .003, skip: '-y'}); g.mat('firstWhite'); for (const o of ops) casing(g, o, 0, .045, .016); });
    g.mat('firstWhite'); const x0 = Q.ring[0][0], z = at(x0, 0, 0)[2]; g.box([x0, 7.55, z + 1.86], [x0 + 1.5, 8.02, z + 1.885], {bevel: .003}); g.mat('brass'); g.tube([[x0 + .01, 7.95, z + 1.78], [x0 + 1.5, 7.95, z + 1.78]], .011, 8);    // Folded stand with straps, against the outer wall.
    g.at(place(139.225, 7.72, z), () => { g.mat('mahogany'); for (const y of [-.0, .05]) for (const x of [-.012, .25]) g.box([x - .012, y - .011, 0], [x + .012, y + .011, .78 - y], {bevel: .003}); g.mat('firstValance'); for (let i = 0; i < 5; i++) g.box([-.014, .052, .10 + i * .155], [.25, .056, .145 + i * .155], {}); });
    g.put('cabins/lamp', ...at(...Q.r.mid, 2.418)); g.lamp(at(...Q.r.mid, 2.26), WARM, 1.8, .05);
  });
}

const Z = at => (x, y, up = .005) => at(x, y, up);
function b58Things(s) {
  const Q = facesOf(B58), at = Z(Q.at), P = (n, o) => ({id: `first/b58-${n}`, parent: 'first/b58', material: 'mahogany', evidence: H58, status: 'photograph', ...o});
  s.part(P('furniture', {name: 'Furniture in the picture', note: 'Places read from the picture with the photographer’s camera, not from the plan'}), g => {
    g.put('first/bed', ...at(137.955, 9.515)); g.put('first/chair', ...at(139.294, 9.592), .694); g.put('first/armchair', ...at(138.15, 11.20), 1.255); g.put('first/chair', ...at(138.089, 12.153), -.773); // both side chairs: #2183
    g.put('first/table', ...at(138.30, 11.81), Math.atan2(.573, -.82)); g.put('first/lamp-table', ...at(138.2865, 11.8072, .745), Math.atan2(.573, -.82) + PI / 2); // read from its image in the polished top (#2156); it brings its light
    g.put('first/sofa', ...at(137.195, 11.99)); // a chaise longue, .44 m off the wall, with its one cushion (#2135, #2162); its `as` sets it there
    // White flex of the table lamp: from its joint over the edge as H1728 shows (#2160); from the seat of the sofa on, inferred.
    // It hangs soft: corners are cut twice, but for the one where it bends over the edge of the table.
    const soft = pts => { for (let n = 0; n < 2; n++) pts = [pts[0], ...pts.slice(1).flatMap((p, i) => [.25, .75].map(t => p.map((v, k) => mix(pts[i][k], v, t)))), pts.at(-1)]; return pts; };
    g.mat('firstCover'); g.tube([...soft([[138.255, 11.805, .842], [138.205, 11.862, .792], [138.143, 11.936, .7475], [138.143, 11.995, .747]]), ...soft([[138.135, 12.02, .69], [138.09, 12.05, .60], [138.03, 12.08, .53], [137.80, 12.12, .455], [137.45, 12.14, .45], [137.00, 12.15, .47]])].map(p => at(...p)), .0026, 5);
  });
  s.part(P('furniture-unseen', {name: 'Furniture not in the picture', status: 'inferred', evidence: 'General arrangement, B deck, for bed, washstand and dressing table; forms from H1728 and the sale list of 1935'}), g => {
    // The plan has this bed .94 m farther aft, where the head of the chaise longue stood when H1728 was taken.
    g.put('first/bed-single', ...at(138.90, 13.262), 0); g.put('first/wash', ...at(140.265, 11.70), PI); g.put('first/dressing', ...at(140.262, 12.76), PI);      // a little abaft of the plan, or the edge of H1728 would show the washstand
    g.put('first/heater', ...at(140.505, 9.75), PI);  });
}
