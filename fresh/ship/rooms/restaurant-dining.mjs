// The à la carte restaurant. Fig. 78 and p. 72 of The Shipbuilder 1911
// describe Olympic's; Titanic's was larger and reached the ship's side.
import {place, mix} from '../core.mjs';
import {itemsIn} from '../plan.mjs';
import {SCREEN, isBow, wallAt} from '../cafe-places.mjs';
import {onFrame} from './steel-rooms.mjs';
import {PI, range, facesOf, face, sheet, rect, oval, arched, frame, frameBand, band, strip, stripBand, free, SKIRT, RAIL, SMALL, BOLD, around, window, casing, door, curtain, pelmet, beam, onCeiling, plate, leafAt} from './restaurant-lib.mjs';

const ID = 'b-restaurant';
const SB = 'The Shipbuilder 1911, Fig. 78 and p. 72', GA = 'General arrangement, B deck';
const HEAD = 2.36, TOP = 2.26, DADO = .74;
// The curtains are caught at 1.47 over the floor in Fig. 78, by the panels beside both windows, each by a
// band of its own silk: no metal is to be seen there. They were at 1.05, before a bent gilt bar.
const TIED = 1.47;
// The two beams across the ship and the four columns under them. The plan reads
// the columns at 66.34 and 71.14 to port, 66.31 and 70.83 to starboard. One beam
// crosses both rows, so both stand on the frame nearest to their mean: 69 and 64 aft.
const ACROSS = [66.33, 70.985].map(onFrame), ROWS = [3.702, -4.575];

// The walls by what they are, not by their number in the ring: the bow has as many pieces
// as cafe-places.mjs gives it.
const level = (w, k, v) => Math.abs(w.p[k] - v) < .02 && Math.abs(w.q[k] - v) < .02;
const isShell = w => level(w, 1, 13.78), isBuffet = w => level(w, 0, 75.632), isScreen = w => level(w, 0, SCREEN), isGlazed = w => level(w, 1, -8.61);

export function restaurant(s) {
  const F = facesOf(ID, w => isShell(w) ? .17 : .05), H = F.H, at = F.at, one = t => F.walls.filter(w => t(w.w));
  const P = (id, o) => ({parent: 'restaurant/room', status: 'sister', ship: 'Olympic', evidence: SB, material: 'restWalnut', id: 'restaurant/room-' + id, ...o});
  s.part({id: 'restaurant/room', name: 'À la carte restaurant', parent: 'restaurant', material: 'restWalnut', evidence: GA, status: 'measured'});
  s.part(P('floor', {name: 'Carpet of the restaurant', material: 'restCarpet', note: 'Axminster in Rose du Barri. The trellis is laid diagonally, as in the figure'}), g => {
    g.fill(F.ring, ([x, y]) => at(x, y, .006), {step: .45, uv: ([x, y]) => [(x + y) * .7071, (y - x) * .7071]});
  });
  s.part(P('ceiling', {name: 'Plaster ceiling of the restaurant', material: 'restPlaster', note: 'Garlands in low relief. Their exact course is simplified: a trellis over the middle and ovals in the bays'}), g => ceiling(g, F));
  s.part(P('beams', {name: 'Moulded beams', material: 'restWalnutDeep', note: 'Set out over the piers of Titanic’s plan, on frames 69 and 64 aft. The figure shows few and wide bays, so the other beams are above the plaster'}), g => {
    const z = H, X = ACROSS, Y = ROWS, o = {w: .20, d: .17, wood: 'restWalnutDeep', carved: 'restWalnutDeep', soffit: 'restPlaster', k: 1};
    for (const y of Y) for (const [a, b] of [[y > 0 ? 61.93 : 61.93, 75.58]]) beam(g, at(a, y, z), at(b, y, z), o);
    for (const x of X) { beam(g, at(x, -4.67, z), at(x, wallAt(x) + .11, z), o); beam(g, at(x, 3.6, z), at(x, -4.47, z), o); beam(g, at(x, 13.6, z), at(x, 3.8, z), o); }
    beam(g, at(61.93, 8.6, z), at(75.58, 8.6, z), {...o, w: .16, d: .13});
  });
  s.part(P('walls', {name: 'Walnut panelling', note: 'French walnut with carved and gilt mouldings. Heights from the figure'}), g => { for (const w of F.walls) g.at(w.m, () => wall(g, w, H, F)); });
  s.part(P('cornice', {name: 'Cornice of the restaurant', material: 'restWalnutDeep'}), g => {
    const p = around(F, 0), o = {closed: true, step: .6}, up = p.map(([x, y, z]) => [x, y, z]);
    g.mould([[0, HEAD - .10], [.010, HEAD - .095], [.014, HEAD - .08], [.004, HEAD - .07]], up, o);
    g.mould([[0, HEAD + .012], [.020, HEAD + .018], [.026, HEAD + .036], [.030, HEAD + .036]], up, o);
    g.mould([[.030, HEAD + .064], [.05, HEAD + .066], [.05, HEAD + .078]], up, o);
    g.mould([[.095, HEAD + .150], [.112, HEAD + .158], [.112, HEAD + .178], [.12, HEAD + .19]], up, o);
    // The carved frieze lay in the plane of the walnut behind it, and patches of either showed
    // from step to step. It stands .004 out, where the moulding under it ends.
    g.mat('restGiltCarved'); band(g, up, [.004, HEAD - .070], [.004, HEAD + .0132], 2, o); band(g, up, [.05, HEAD + .078], [.095, HEAD + .150], 1, o);
    g.mat('restPlaster'); g.mould([[.12, HEAD + .19], [.135, HEAD + .23], [.17, HEAD + .26], [.23, H - .004]], up, o);
  });
  s.part(P('dentils', {name: 'Dentils', material: 'restWalnutDeep'}), g => {
    for (const w of F.walls) { if (w.l < .3) continue; g.at(w.m, () => { const n = Math.round(w.l / .5); for (let i = 0; i < n; i++) g.put('restaurant/dentils', (i + .5) * w.l / n, .030, HEAD + .037, 0, {scale: [w.l / n / .5, 1, 1]}); }); }
  });
  s.part(P('columns', {name: 'Fluted columns', material: 'restWalnut', status: 'sister', note: 'Places from Titanic’s plan, moved .2 to .5 m forward on to the frames of the two beams. The gilt garland climbs in a spiral as in the figure'}), g => {
    for (const x of ACROSS) for (const y of ROWS) g.at(place(...at(x, y)), () => column(g, H - .165));
  });
  s.part(P('buffet', {name: 'Buffet', material: 'restWalnut', solid: true, note: 'Middle recess between glazed cabinets, as in the figure. Its length follows the three units on Titanic’s plan'}), g => g.at(one(isBuffet)[0].m, () => buffet(g, H)));
  s.part(P('curtains', {name: 'Curtains', material: 'restSilk', note: 'Fawn silk with flowered borders and embroidered pelmets'}), g => {
    for (const w of [...one(isGlazed), ...one(isShell)]) { g.at(w.m, () => {
      const O = w.ops; O.forEach((o, k) => { const e = isShell(w.w) ? .10 : .05, l = o.a - e, r = o.b + e, z1 = Math.min(o.hi + .02, 2.245);
        g.mat('restSilk'); curtain(g, l, l + .20, .10, z1, .03, {folds: 3, deep: .045, tie: -1, tieAt: TIED, border: 'restSilkBorder', band: 'restSilk'}); g.mat('restSilk'); curtain(g, r - .20, r, .10, z1, .03, {folds: 3, deep: .045, tie: 1, tieAt: TIED, border: 'restSilkBorder', band: 'restSilk'});
        pelmet(g, l - .01, r + .01, 2.262, .012, {drop: .23, out: .085, mat: 'restSilkBorder', edge: 'restGilt'});
        // Oval between two sprays of leaves, on the pelmet (Fig. 78). What is carved in the oval is not to be read.
        g.mat('restGilt'); g.at(place((l + r) / 2, .105, 2.20), () => { plate(g, oval(0, 0, .045, .06, 24), .004); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) leafAt(g, [s * (.05 + i * .035), -.004, .006 * i], [s * .9, 0, i % 2 ? -.40 : .44], [i % 2 ? .40 : -.44, 0, s * .9], .075 - i * .006, .028, [0, 1, 0]); frame(g, oval(0, 0, .055, .07, 20), 0, [[0, 0], [-.002, .012], [-.012, .014], [-.016, .004]]); }); }); }); }
    // The bow has one run of curtains, drawn back at the two ends.
    const curve = one(isBow), first = curve.findIndex(w => w.ops.length), last = curve.findLastIndex(w => w.ops.length);
    for (const [i, side] of [[first - 2, 1], [last + 2, -1]]) g.at(curve[i].m, () => { g.mat('restSilk'); curtain(g, .04, curve[i].l - .04, .10, 2.24, .03, {folds: 5, deep: .05, tie: side, tieAt: TIED, border: 'restSilkBorder', band: 'restSilk'}); });
    for (const w of curve.slice(first - 2, last + 3)) g.at(w.m, () => pelmet(g, -.004, w.l + .004, 2.262, .012, {drop: .20, out: .07, mat: 'restSilkBorder', edge: 'restGilt', scallops: 1}));
  });
  // Lamps.
  s.part(P('lights', {name: 'Hanging lights', material: 'restGilt'}), g => {
    const mid = (ACROSS[0] + ACROSS[1]) / 2, bowls = [[64.1, 11.1], [73.3, 11.1], [64.1, 6.1], [73.3, 6.1], [mid, 11.1], [mid, -6.7], [64.1, -6.6], [73.2, -6.6], [66.0, 1.9], [66.0, -2.5], [73.2, 1.7], [73.2, -2.4]];
    for (const [x, y] of bowls) { g.put('restaurant/bowl', ...at(x, y, H - .005)); g.lamp(at(x, y, H - .33), [1, .72, .42], 5, .1); }
    for (const [x, y] of [[mid, 6.1], [69.4, -.4]]) { g.put('restaurant/crown', ...at(x, y, H - .005)); g.lamp(at(x, y, H - .36), [1, .72, .42], 9, .15); }
  });
  // Furniture.
  const items = itemsIn(ID), k = {cover3: ['round', .74], cover4: ['round', .896], cover5: ['round', .906], cover6: ['round', .948]};
  const own = {parent: 'restaurant/room', status: 'measured', evidence: GA + '. Forms from ' + SB, note: 'Places from Titanic’s plan'};
  s.part({...own, id: 'restaurant/room-tables', name: 'Tables of the restaurant', material: 'restDamask'}, g => {
    for (const i of items) {
      if (i.kind === 'cover2') g.put('restaurant/cloth-two', ...at(i.x, i.y), i.angle); else if (i.kind === 'square4') g.put('restaurant/cloth-four', ...at(i.x, i.y), i.angle);
      else if (k[i.kind]) g.put('restaurant/cloth-round', ...at(i.x, i.y), i.angle, {scale: [k[i.kind][1] / .9, k[i.kind][1] / .9, 1]}); else continue;
      const [sx, sy] = i.kind === 'cover2' ? [.79, .60] : i.kind === 'square4' ? [1.24, .93] : [k[i.kind][1], k[i.kind][1]]; g.put('restaurant/shade', ...at(i.x, i.y), i.angle, {scale: [sx, sy, 1]});
      g.put('restaurant/lamp', ...at(i.x, i.y, .755), 0, {scale: 1.3}); g.lamp(at(i.x, i.y, .755 + .345), [1, .58, .44], .8, .06);
    }
  });
  s.part({...own, id: 'restaurant/room-chairs', name: 'Chairs of the restaurant', material: 'restWalnut'}, g => {
    const tables = items.filter(i => k[i.kind] || i.kind === 'cover2' || i.kind === 'square4');
    for (const i of items.filter(i => i.kind === 'rose')) {
      const a = i.angle + PI / 2, c = Math.cos(a), q = Math.sin(a); g.put('restaurant/rose', ...at(i.x - c * .05, i.y - q * .05), a);
      const t = tables.reduce((m, t) => Math.hypot(t.x - i.x, t.y - i.y) < Math.hypot(m.x - i.x, m.y - i.y) ? t : m), d = (t.x - i.x) * c + (t.y - i.y) * q;
      const half = t.kind === 'cover2' ? (Math.abs(Math.sin(i.angle - t.angle)) > .5 ? .395 : .29) : t.kind === 'square4' ? (Math.abs(Math.sin(i.angle - t.angle)) > .5 ? .62 : .465) : k[t.kind][1] / 2;
      if (d > .1 && d < 1.3) g.put('restaurant/place', ...at(i.x + c * (d - half + .15), i.y + q * (d - half + .15), .756), a);
    }
  });
  s.part({...own, id: 'restaurant/room-waiters', name: 'Dumb waiters', material: 'restWalnut'}, g => { for (const i of items.filter(i => i.kind === 'tea')) g.put('restaurant/waiter', ...at(i.x, i.y), i.angle); });
}

function ceiling(g, F) {
  const H = F.H, at = F.at;
  g.fill(F.ring, ([x, y]) => at(x, y, H), {flip: true, step: .45});
  const z = H - .002, X = [62.1, ...ACROSS, 75.4], Y = [[13.5, 8.6], [8.6, 3.7], [3.7, -4.575], [-4.575, -8.45]];
  g.mat('restGarland');
  for (let i = 0; i < 3; i++) Y.forEach(([y1, y0], j) => {
    const a = X[i] + (i ? .14 : .30), b = X[i + 1] - (i < 2 ? .14 : .30), c = y0 + (j === 3 ? .30 : .14), d = y1 - (j ? .14 : .30);
    const box = [[a, c], [b, c], [b, d], [a, d]].reverse().map(([x, y]) => at(x, y, z));
    if (i === 0 && j === 2) return stairBay(g, F, z);
    g.mat('restPlaster'); g.mould([[-.02, 0], [-.012, -.014], [.004, -.018], [.018, -.008], [.024, 0]], box, {closed: true, step: .5});
    const cx = (a + b) / 2, cy = (c + d) / 2;
    g.mat('restGarland');
    if (j === 2) { // Trellis of crossed garlands over the middle of the room.
      const n = 2, wx = b - a, wy = d - c; for (let u = 0; u < n; u++) for (let v = 0; v < 4; v++) { const x0 = a + wx * u / n, x1 = a + wx * (u + 1) / n, y2 = c + wy * v / 4, y3 = c + wy * (v + 1) / 4; onCeiling(g, [at(x0, y2, z), at(x1, y3, z)], .11, 0); onCeiling(g, [at(x0, y3, z), at(x1, y2, z)], .11, 0, {drop: .006}); }
      g.mat('restPlaster'); for (let u = 0; u <= n; u++) for (let v = 0; v <= 4; v++) rosette(g, at(Math.min(b, Math.max(a, a + wx * u / n)), c + wy * v / 4, z), u === 1 || (u + v) % 1 === 0 ? .10 : .07);
      for (let u = 0; u < n; u++) for (let v = 0; v < 4; v++) rosette(g, at(a + wx * (u + .5) / n, c + wy * (v + .5) / 4, z), .13);
    } else {
      const A = (b - a) / 2 - .35, C = (d - c) / 2 - .35; onCeiling(g, range(2 * PI, 0, 48).slice(0, -1).map(t => at(cx + A * Math.cos(t), cy + C * Math.sin(t), z)), .16, 0, {closed: true});
      g.mat('restPlaster'); g.mould([[-.012, 0], [-.006, -.012], [.006, -.012], [.012, 0]], range(2 * PI, 0, 48).slice(0, -1).map(t => at(cx + (A - .14) * Math.cos(t), cy + (C - .14) * Math.sin(t), z)), {closed: true, step: .6});
      for (const [u, v] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) rosette(g, at(cx + u * A, cy + v * C, z), .11);

    }
  });
}
const stairBay = (g, F, z) => { // Aft bay is narrowed by the casing of the second class stair.
  g.mat('restGarland'); for (let v = 0; v < 4; v++) { const y0 = -4.4 + v * 1.98, y1 = y0 + 1.98, a = 64.35, b = 66.19; onCeiling(g, [F.at(a, y0, z), F.at(b, y1, z)], .11, 0); onCeiling(g, [F.at(a, y1, z), F.at(b, y0, z)], .11, 0, {drop: .006}); g.mat('restPlaster'); rosette(g, F.at((a + b) / 2, (y0 + y1) / 2, z), .13); g.mat('restGarland'); }
};
const rosette = (g, o, r) => g.at({X: [1, 0, 0], Y: [0, -1, 0], Z: [0, 0, -1], o, flip: false}, () => { g.turn([[r, 0], [r * .92, r * .10], [r * .75, r * .12], [r * .66, r * .06], [r * .4, r * .16], [r * .15, r * .24], [0, r * .25]], 18); });

// One wall. The scheme of the figure: tall panels with broken corners in
// carved gilt frames, narrow panels between them, low panels below the rail.
function wall(g, w, H, F) {
  const l = w.l, bow = isBow(w.w), shell = isShell(w.w), after = w.i === 0 || w.i > F.walls.findIndex(v => isShell(v.w));
  g.mat('restWalnut'); sheet(g, l, H - .05, w.ops);
  for (const [a, b] of free(l, w.ops, 0, .085)) strip(g, a, b, 0, SKIRT);
  for (const [a, b] of free(l, w.ops, DADO, shell || !bow ? .06 : 0)) { strip(g, a, b, DADO, RAIL); g.mat('restGiltCarved'); stripBand(g, a, b, DADO, [.0, -.075], [.004, -.0275], 3); g.mat('restWalnut'); }   // it leans out to the rail: upright it lay in the wall
  for (const o of w.ops) {
    if (o.type === 'door') { g.mat('restWalnutDeep'); casing(g, o, 0, .085, .026); door(g, o, {wood: 'restWalnut', field: 'restWalnutPanel', trimMat: 'restGilt', light: isScreen(w.w) ? 'round' : false}); g.mat('restGiltCarved'); overdoor(g, o); g.mat('restWalnut'); continue; }
    if (shell) { window(g, o, {d: .11, wood: 'restWalnut', cols: 2, rows: 4, bar: .014}); }
    // The same sashes as the café has: one or three panes broad, three high (H1733).
    else window(g, o, {d: .048, wood: 'restWalnut', cols: o.b - o.a > .45 ? 3 : 1, rows: 3, bar: .012, thick: .022, glass: 'glass'});
    g.mat('restWalnut'); if (!bow) casing(g, o, 0, .045, .02);
    // Low panel under the light.
    lowPanel(g, o.a + (bow ? .03 : .0), o.b - (bow ? .03 : .0)); g.mat('restWalnut');
  }
  if (bow && !w.ops.length) { tall(g, .04, l - .04, false); return; }
  if (bow) return;
  if (isBuffet(w.w)) { const [d0, d1] = [w.ops[0], w.ops[1]], end = w.ops[2]; run(g, .06, d0.a - .13); run(g, d0.b + .13, 3.62); run(g, 9.38, d1.a - .13); run(g, end.b + .13, l - .05); return; }
  for (const [a, b] of free(l, w.ops, [.17, TOP], shell ? .12 : .07)) run(g, a + .035, b - .035, after);
}
const overdoor = (g, o) => { const c = (o.a + o.b) / 2; for (const s of [-1, 1]) for (let i = 0; i < 6; i++) leafAt(g, [c + s * (.04 + i * .05), .012, o.hi + .145 - i * .005], [s * .9, 0, i % 2 ? .45 : -.35], [i % 2 ? -.45 : .35, 0, s * .9], .10, .045, [0, 1, 0], false); g.mat('restGilt'); frame(g, oval(c, o.hi + .15, .05, .055, 20), 0, BOLD.map(([a, b]) => [a * .5, b])); };
function lowPanel(g, a, b) {
  if (b - a < .12) return;
  g.mat('restWalnutPanel'); face(g, a, .17, b, .62, .003); g.mat('restGilt'); frame(g, rect(a, .17, b, .62), .003, SMALL);
}
// `drop`: a string of husks down a narrow panel. Fig. 78 has it on the piers between windows. On a wall
// the narrow panels are plain and the drops hang beside the broad ones (Fig. 78, H1575, the saved wall).
function tall(g, a, b, wide, drop = !wide) {
  lowPanel(g, a, b);
  g.mat('restWalnutPanel'); face(g, a + .01, .81, b - .01, TOP - .01, .003);
  if (wide) {
    const n = .055, pts = rect(a, .80, b, TOP, n); g.mat('restGilt'); frame(g, pts, .003, [[0, 0], [0, .012], [-.010, .018], [-.014, .012]]); g.mat('restGiltCarved'); frameBand(g, pts, .003, -.014, -.048, 3, {h: .012}); g.mat('restGilt'); frame(g, pts, .003, [[-.048, .012], [-.054, .016], [-.062, .008], [-.066, 0]]);
    const i = rect(a + .13, .93, b - .13, TOP - .13, .04); frame(g, i, .004, [[0, 0], [-.003, .006], [-.010, .006], [-.013, 0]]);
  } else {
    g.mat('restGilt'); frame(g, rect(a, .80, b, TOP), .003, SMALL);
    const c = (a + b) / 2; if (drop && b - a > .16) { g.put('restaurant/husks-long', c, .003, 2.065, 0); frame(g, oval(c, 2.10, .028, .028, 14), .004, SMALL); }
  }
}
// Oval glass on the return walls, with a carved bow over it (Fig. 78, right).
function looking(g, c, z) {
  g.mat('mirror'); plate(g, oval(c, z, .30, .50, 36), .008); g.mat('restGilt'); frame(g, oval(c, z, .365, .565, 36), .003, [[0, 0], [-.004, .020], [-.014, .026], [-.020, .018]]); g.mat('restGiltCarved'); band(g, oval(c, z, .365, .565, 36).map(([x, v]) => [x, .003, v]), [-.020, .018], [-.055, .016], 3, {closed: true, up: [0, 1, 0]}); g.mat('restGilt'); frame(g, oval(c, z, .312, .512, 36), .003, [[0, .012], [-.004, .018], [-.012, .014], [-.014, .004]]);
  for (let i = -5; i <= 5; i++) leafAt(g, [c + i * .018, .022, z + .545], [Math.sin(i * .27), .1, Math.cos(i * .27)], [Math.cos(i * .27), 0, -Math.sin(i * .27)], .13 - Math.abs(i) * .009, .042, [0, 1, 0], false);
}
function run(g, a, b, glass = false) {
  const s = b - a, N = .20, gap = .05; if (s < .12) return;
  if (s < .62) return tall(g, a, b, s > .42);
  const n = Math.max(1, Math.round((s - N) / 1.35)), W = (s - (n + 1) * N - 2 * n * gap) / n;
  if (W < .45) { tall(g, a, b, true); return; }
  let x = a; for (let i = 0; i < n; i++) { tall(g, x, x + N, false, false); x += N + gap; tall(g, x, x + W, true); for (const u of [x - gap / 2, x + W + gap / 2]) g.put('restaurant/husks', u, .001, TOP - .14, 0); const c = x + W / 2; if (W > .6 && glass && n % 2 && i === n >> 1) looking(g, c, 1.52); else if (W > .6) { g.put('restaurant/bracket', c, .006, 1.60, PI / 2, {scale: 1.25}); g.lamp([c, .24, 1.82], [1, .72, .42], 2.2, .05); } x += W + gap; } tall(g, x, x + N, false, false);
}

function column(g, h) {
  g.mat('restWalnut'); g.turn([[.25, 0], [.25, .10], [.235, .115]], 8, {square: true}); g.mat('restWalnutDeep'); g.turn([[.235, .115], [.235, .117], [.21, .125], [.222, .15], [.212, .175], [.19, .185], [.196, .20], [.178, .215]], 28);
  // Shaft with sixteen hollow flutes.
  g.mat('restWalnut'); const N = 144, R = z => mix(.155, .137, Math.max(0, z - .6) / (h - .6)), ring = (z, f) => Array.from({length: N}, (_, i) => { const t = i / N * 2 * PI, k = R(z) - f * .021 * Math.sqrt(Math.max(0, .5 + .62 * Math.cos(t * 18)) / 1.12); return [k * Math.cos(t), k * Math.sin(t), z]; });
  g.loft([ring(.215, 0), ring(.25, 0), ring(.27, 1), ring(.7, 1), ring(1.3, 1), ring(h - .32, 1), ring(h - .30, 0), ring(h - .26, 0)], {closeU: true});
  g.mat('restGilt'); g.at(place(0, 0, h - .265), () => g.turn([[.137, 0], [.152, .008], [.152, .018], [.137, .026]], 28)); g.at(place(0, 0, .21), () => g.turn([[.158, 0], [.170, .008], [.170, .018], [.156, .028]], 28));
  // Garland.
  const turns = 2.6, q = t => { const z = .30 + t * (h - .62), a = t * turns * 2 * PI, r = R(z) + .012; return [r * Math.cos(a), r * Math.sin(a), z]; };
  g.tube(range(0, 1, 72).map(q), .006, 5);
  for (let i = 0; i < 190; i++) { const t = (i + .5) / 190, p = q(t), a = Math.atan2(p[1], p[0]), n = [Math.cos(a), Math.sin(a), 0], s = i % 2 ? 1 : -1, c = .75, z = s > 0 ? .85 : -.25, m = Math.hypot(c, z), A = [-n[1] * c / m, n[0] * c / m, z / m], S = [n[1] * A[2], -n[0] * A[2], n[0] * A[1] - n[1] * A[0]]; leafAt(g, p, A, S, .066, .032, n, false); if (i % 19 === 9) g.at({X: [-n[1], n[0], 0], Y: [0, 0, 1], Z: n, o: p, flip: false}, () => g.turn([[.022, 0], [.018, .010], [.008, .016], [0, .014]], 9)); }
  // Leaf capital.
  for (const [k, z, L, r] of [[0, h - .235, .13, .137], [1, h - .17, .14, .142]]) for (let i = 0; i < 12; i++) { const a = (i + k * .5) / 12 * 2 * PI, n = [Math.cos(a), Math.sin(a), 0], b = range(0, 1, 5).map(t => [r + .065 * t * t + (t > .8 ? .012 : 0), z + L * Math.sin(t * PI * .56)]); g.loft(b.map(([d, u], j) => [-1, 0, 1].map(e => { const wd = .038 * Math.sin((j / 5 * .8 + .12) * PI) * e; return [n[0] * (d - Math.abs(e) * .006) - n[1] * wd, n[1] * (d - Math.abs(e) * .006) + n[0] * wd, u]; })), {both: false}); }
  g.mat('restWalnut'); g.at(place(0, 0, h - .235), () => g.turn([[.135, 0], [.137, .08], [.155, .18], [.185, .20]], 24)); g.mat('restWalnutDeep'); g.at(place(0, 0, h - .036), () => g.turn([[0, 0], [.21, 0], [.235, .008], [.235, .036]], 4, {square: true})); // whole underneath: it was an open frame round the head of the bell
}

// Forward wall, x from the starboard end. The buffet runs from y −2.55 to 2.25.
function buffet(g, H) {
  const x0 = 4.2, x1 = 9.1, C = 6.65, a = 5.92, b = 7.38, D = .60;
  // Counter.
  g.mat('restWalnutDeep');
  for (const [p, q, d] of [[x0, a, D - .10], [a, b, D], [b, x1, D - .10]]) {
    g.box([p, 0, .0], [q, d, .86], {bevel: .004, skip: '-y-z'}); g.at(place(0, d, 0), () => { const n = q - p > 1.6 ? 3 : 2, k = (q - p) / n; for (let i = 0; i < n; i++) { g.mat('restWalnutPanel'); face(g, p + i * k + .06, .16, p + (i + 1) * k - .06, .74, .003); g.mat('restGilt'); frame(g, rect(p + i * k + .05, .15, p + (i + 1) * k - .05, .75, .03), .002, SMALL); frame(g, oval(p + (i + .5) * k, .45, .12, .16, 22), .004, SMALL); } g.mat('restWalnutDeep'); strip(g, p, q, 0, SKIRT); });
    g.mat('restPeach'); g.box([p - (p === a ? .02 : 0), 0, .86], [q + (q === b ? .02 : 0), d + .03, .895], {bevel: .008, skip: '-y'}); g.mat('restWalnutDeep');
  }
  // Glazed cabinets on either hand.
  for (const [p, q] of [[x0, a - .10], [b + .10, x1]]) {
    const d = .34, z0 = .895, z1 = 2.20; g.mat('restWalnutDeep');
    g.box([p, 0, z0], [p + .05, d, z1], {bevel: .004, skip: '-y'}); g.box([q - .05, 0, z0], [q, d, z1], {bevel: .004, skip: '-y'}); g.box([p, 0, z1 - .06], [q, d, z1], {bevel: .004, skip: '-y'}); g.box([p, 0, z0], [q, d, z0 + .05], {skip: '-y'});
    g.mat('mirror'); face(g, p + .05, z0 + .05, q - .05, z1 - .06, .012);
    for (const z of [1.27, 1.60, 1.92]) { g.mat('glass'); g.quad([p + .05, .02, z], [q - p - .1, 0, 0], [0, d - .05, 0]); g.mat('restGilt'); g.box([p + .05, d - .035, z - .008], [q - .05, d - .028, z + .004], {skip: '-y'}); }
    // Glass, china and silver on the shelves.
    for (const [r, z] of [.947, 1.272, 1.602, 1.922].entries()) for (let i = 0; i < 11; i++) { const x = p + .13 + i * (q - p - .26) / 10; if ((i + r) % 4 === 1) { g.mat('china'); g.at({X: [1, 0, 0], Y: [0, .25, .968], Z: [0, .968, -.25], o: [x, .07, z + .105], flip: true}, () => g.turn([[0, 0], [.06, 0], [.10, .012], [.10, .016], [0, .006]].reverse(), 18)); } else { g.mat((i + r) % 5 === 2 ? 'silver' : 'restCrystal'); g.at(place(x, .13 + (i % 2) * .07, z), () => g.turn((i + r) % 3 ? [[0, 0], [.03, 0], [.004, .01], [.004, .07], [.03, .10], [.034, .14], [.028, .19], [.026, .19], [0, .10]] : [[0, 0], [.035, 0], [.045, .05], [.03, .11], [.014, .15], [.02, .20], [0, .22]], 10)); } }
    // Doors: gilt bars in squares.
    g.mat('restWalnutDeep'); const n = 3; for (let i = 0; i < n; i++) { const u = mix(p + .05, q - .05, i / n), v = mix(p + .05, q - .05, (i + 1) / n); g.at(place(0, d - .02, 0), () => { g.mat('restWalnutDeep'); for (const e of [[u, u + .028], [v - .028, v]]) g.box([e[0], 0, z0 + .05], [e[1], .022, z1 - .06], {bevel: .003, skip: '-y'}); g.box([u, 0, z0 + .05], [v, .022, z0 + .08], {skip: '-y'}); g.box([u, 0, z1 - .09], [v, .022, z1 - .06], {skip: '-y'}); g.mat('restGilt'); g.box([(u + v) / 2 - .004, .004, z0 + .08], [(u + v) / 2 + .004, .014, z1 - .09], {skip: '-y'}); for (let j = 1; j < 5; j++) { const z = mix(z0 + .08, z1 - .09, j / 5); g.box([u + .028, .004, z - .004], [v - .028, .014, z + .004], {skip: '-y'}); } g.mat('glass'); face(g, u + .028, z0 + .08, v - .028, z1 - .09, .007); }); }
    g.mat('restWalnutDeep'); g.mould([[0, 0], [.02, .006], [.026, .03], [.05, .045], [.055, .06], [0, .06]], [[q, 0, z1], [q, d, z1], [p, d, z1], [p, 0, z1]].reverse().reverse()); face(g, p, z1 + .055, q, z1 + .06, d); g.quad([p, 0, z1 + .06], [q - p, 0, 0], [0, d, 0]);
  }
  // Middle: an arched recess with a glass, scrolled pilasters and a carved head.
  const zs = .895, zh = 2.16; g.mat('restWalnutDeep'); plate(g, arched(a + .16, zs, b - .16, zh - .06, .34), .012);
  g.mat('restGilt'); frame(g, arched(a + .24, zs + .06, b - .24, zh - .14, .28), .014, SMALL); g.put('restaurant/bracket', C, .016, 1.52, PI / 2, {scale: 1.1}); g.lamp([C, .24, 1.70], [1, .72, .42], 2.2, .05);
  g.mat('restGiltCarved'); frameBand(g, arched(a + .16, zs, b - .16, zh - .06, .34), 0, .05, 0, 1, {h: .06, closed: false}); g.mat('restGilt'); g.mould([[.05, 0], [.05, .06]], arched(a + .16, zs, b - .16, zh - .06, .34).map(([x, z]) => [x, 0, z]), {up: [0, 1, 0]}); g.mould([[0, .06], [0, 0]], arched(a + .16, zs, b - .16, zh - .06, .34).map(([x, z]) => [x, 0, z]), {up: [0, 1, 0]});
  for (const x of [a + .03, b - .03]) { g.mat('restWalnutDeep'); g.box([x - .065, 0, zs], [x + .065, .20, zh - .10], {bevel: .006, skip: '-y'}); g.mat('restGilt'); g.at(place(0, .20, 0), () => { frame(g, rect(x - .045, zs + .06, x + .045, zh - .34), .001, SMALL); g.put('restaurant/husks', x, .001, 1.74, 0); }); g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [x - .06, 0, zh - .18], flip: false}, () => g.tube(range(0, 1, 26).map(t => { const q = .075 * (1 - t * .8), w = t * 3.6 * PI; return [.215 + q * Math.cos(w) * .9 - .02, q * Math.sin(w), .06]; }), .013, 6)); }
  g.mat('restWalnutDeep'); g.box([a - .06, 0, zh - .06], [b + .06, .26, zh + .06], {bevel: .012, skip: '-y'}); g.mat('restGiltCarved'); g.at(place(0, .262, 0), () => stripBand(g, a - .04, b + .04, zh, [0, -.045], [0, .045], 2));
  g.mat('restGilt'); g.at(place(C, .05, zh + .06), () => { for (let i = -4; i <= 4; i++) leafAt(g, [i * .035, .04, 0], [i * .16, .2, .95], [.95, 0, -i * .16], .13 - Math.abs(i) * .015, .05, [0, 1, 0]); });
  // Silver on the counter.
  g.mat('silver'); g.at(place(C, .32, zs), () => { g.turn([[0, 0], [.10, 0], [.09, .02], [.03, .05], [.035, .10], [.14, .16], [.19, .20], [.18, .205], [.10, .16], [0, .14]], 24); }); g.mat('fruit'); for (let i = 0; i < 14; i++) { const t = i * 2.4, r = .035 * Math.sqrt(i), z = zs + .20 + .06 * (1 - i / 14); g.at(place(C + r * Math.cos(t), .32 + r * Math.sin(t), z), () => g.turn([[0, -.035], [.026, -.022], [.036, 0], [.026, .024], [0, .032]], 10)); }
  for (const x of [C - .48, C + .48, 4.6, 8.7]) { g.mat('silver'); g.at(place(x, .40, zs), () => g.turn([[0, 0], [.055, 0], [.06, .01], [.04, .03], [.075, .09], [.07, .15], [.03, .19], [.012, .21], [0, .23]], 18)); }
  void H; void PI;
}
