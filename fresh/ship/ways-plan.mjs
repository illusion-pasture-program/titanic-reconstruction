// Stairs that the plan data lacks: their openings, flights and the walls that give way.
// plan.mjs calls waysPlan() once, before the rooms are read. The stairs are drawn in trades/ways.mjs.
//
// The broad third-class stair from E down to both dining saloons on F (#103). The Shipbuilder
// 1911, Plates IV and V, draw it as two stairs back to back over bulkhead H, two lanes each:
//   port half       foot aft, open to the after saloon; head forward
//   starboard half  foot forward, open to the forward saloon; head aft
// On F the heavy stroke of the bulkhead goes round them: at y 3 from the bulkhead forward, across the
// fore end of the port half, aft along the middle line, across the after end of the starboard
// half, forward again. So the bulkhead stays whole up to E, and no saloon joins the other
// below that deck. The British report gives the stair 20 ft over all; 6.1 m between the plates here
// is 6.22. Read within .1 along and across; F reads .55 aft of the ship and is laid on bulkhead H.
export const DINING = {
  a: 129.96, b: 132.46,           // edges of the openings in E: clear of the beams at 129.845 and 132.588
  in: .05, out: 2.86,             // each opening from the middle line outward: the girders of E lie at 3
  after: 129.925, fore: 132.495,  // where the bulkhead stands across the ends
  side: 3.11,                     // and along the sides, outside the pillars at 3
  risers: 13,
};

// A flight with `n` risers and n - 1 treads: the deck it comes to is its last step.
export function flightRun({id, title, group, from, to, start, finish, lo, hi, width, n, reason, drawn}) {
  const run = [finish[0] - start[0], finish[1] - start[1]], length = Math.hypot(...run), e = run.map(v => v / length), w = width / 2, across = Math.abs(e[1]) > .5, rise = (hi - lo) / n, go = length / (n - 1);
  const at = (s, k) => [start[0] + e[0] * s - e[1] * w * k, start[1] + e[1] * s + e[0] * w * k], corners = [at(0, -1), at(length, -1), at(length, 1), at(0, 1)], X = corners.map(p => p[0]), Y = corners.map(p => p[1]);
  return {id, key: id, across, title, group, from, to, x: (start[0] + finish[0]) / 2, y: (start[1] + finish[1]) / 2, a: Math.min(...X), b: Math.max(...X), lo: Math.min(...Y), hi: Math.max(...Y), length, width, sign: Math.sign(run[across ? 1 : 0]), parent: null, reason, corners, edge: false, count: n, hypothesis: false, drawn,
    c: {name: id, from, to, top: hi, bottom: lo, flights: [{start, finish, lo, hi, treads: Array.from({length: n - 1}, (_, i) => ({polygon: [at(go * i, -1), at(go * (i + 1), -1), at(go * (i + 1), 1), at(go * i, 1)], z: lo + rise * (i + 1)}))}]}};
}
const box = (a, b, lo, hi) => [[a, lo], [b, lo], [b, hi], [a, hi]];

function dining(plan, deckZ) {
  const D = DINING, F = plan.houses.F, H = plan.bulkheads, mid = (D.in + D.out) / 2, lane = (D.out - D.in) / 4;
  // The openings. `framed`: the beams they cut are carried by the steel at their sides (hull-runs.mjs).
  for (const [k, name] of [[1, 'third dining port'], [-1, 'third dining starboard']]) {
    const [lo, hi] = [k * D.in, k * D.out].sort((p, q) => p - q);
    plan.cuts.push({deck: 'E', name, kind: 'stairs', a: D.a, b: D.b, lo, hi, from: 'F', outline: box(D.a, D.b, lo, hi), margin: 3, framed: true});
    const [foot, head] = k > 0 ? [D.a, D.b] : [D.b, D.a];
    for (const [i, part] of [[-1, 'inner'], [1, 'outer']]) plan.runs.push(flightRun({id: `third-dining-${k > 0 ? 'port' : 'starboard'}-${part}`, title: `Third-class dining stairs · ${k > 0 ? 'port' : 'starboard'}, ${part} lane`, group: 'Third class', from: 'F', to: 'E',
      start: [foot, k * (mid + i * lane)], finish: [head, k * (mid + i * lane)], lo: deckZ('F', foot), hi: deckZ('E', head), width: 2 * lane - .08, n: D.risers, drawn: 'trades/ways.mjs',
      reason: k > 0 ? 'Foot in the after saloon, head forward on E.' : 'Foot in the forward saloon, head aft on E.'}));
  }
  // Bulkhead H on F, led round them.
  const i = H.findIndex(b => b.id === 'Bulkhead H' && b.d === 'F' && b.a[1] < -D.side && b.b[1] > D.side); if (i < 0) throw Error('ways-plan: no piece of bulkhead H across the dining stair');
  const old = H[i], x = old.a[0], z0 = deckZ('F', x), z1 = old.h0, S = D.side, way = [old.a, [x, -S], [D.after, -S], [D.after, 0], [D.fore, 0], [D.fore, S], [x, S], old.b];
  H.splice(i, 1, ...way.slice(1).map((b, k) => ({...old, a: way[k], b, z0, z1: z0, h0: z1, h1: z1})));
  // The wall of each saloon stands open before the foot of its own stair.
  for (const [room, k] of [['f-third-dining-aft', 1], ['f-third-dining-forward', -1]]) {
    const n = F.walls.findIndex(w => w.room === room && Math.abs(w.p[0] - w.q[0]) < .01 && Math.min(w.p[1], w.q[1]) < -3 && Math.max(w.p[1], w.q[1]) > 3); if (n < 0) throw Error('ways-plan: no wall of ' + room);
    const w = F.walls[n], X = w.p[0], Y = Math.max(w.p[1], w.q[1]), marks = [-Y, k > 0 ? .06 : -Y + .12, k > 0 ? Y - .12 : -.06, Y].sort((p, q) => p - q), foot = m => m > marks[1] && m < marks[2];
    F.walls.splice(n, 1, ...marks.slice(1).map((y, j) => ({...w, p: [X, marks[j]], q: [X, y], ...(foot((marks[j] + y) / 2) ? {opening: {type: 'loading', sill: 0, height: 2.30, status: 'measured', source: 'The Shipbuilder 1911, Plate V: the lanes of the stair open into the saloon'}} : {})})));
  }
}

// The round stair of the galleys, x 80.64, y 2.13, from the main galley on D past C to the à la
// carte galley on B, and past A to the boat deck (#108). Place, size and doors: Plate IV for D (open
// to the galley forward, at its port end), NARA 5722336 for C (no door), B (door to port, to the
// galley there), A (no door) and the boat deck (door to port). Inferred: the way it turns, and where it
// begins. 13.5 steps to a turn up to B and 15.6 above it bring the foot to the opening on D and the
// steps level with B and the boat deck to their doors: 30 risers to B, 32 more to the raised
// roof (`up` over the boat deck) that the house of funnel 4 stands on (st0394).
export const SPIRAL = {x: 80.638, y: 2.135, r: .65, post: .055, first: -5, up: .838, to: [['B', 30, 80 / 3], ['boat', 32, 23.125]], door: {D: [2.02, 2.98], B: [80.55, 81.20], boat: [80.39, 81.05]}};
export const spiralTop = deckZ => deckZ('boat', SPIRAL.x) + SPIRAL.up;
// Its steps: number, middle of each in degrees from forward to port, height; `level`: the deck there.
export function spiralSteps(deckZ) {
  const S = SPIRAL, out = []; let z = deckZ('D', S.x), i = 0, turn = S.first;
  for (const [d, n, by] of S.to) { const z1 = d === 'boat' ? spiralTop(deckZ) : deckZ(d, S.x), z0 = z; for (let k = 1; k <= n; k++) out.push({i: ++i, by, turn: turn += by, z: z0 + (z1 - z0) * k / n, rise: (z1 - z0) / n, ...(k === n ? {level: d} : {})}); z = z1; }
  return out;
}
// Cuts an opening from `a` to `b` in the wall of a room that runs along axis k (0: fore and aft).
function opened(walls, room, k, at, a, b, opening) {
  const n = walls.findIndex(w => w.room === room && !w.opening && Math.abs(w.p[1 - k] - at) < .02 && Math.abs(w.q[1 - k] - at) < .02 && Math.min(w.p[k], w.q[k]) < a && Math.max(w.p[k], w.q[k]) > b); if (n < 0) throw Error(`ways-plan: no wall of ${room} at ${at}`);
  const w = walls[n], up = w.q[k] > w.p[k], pt = v => k ? [w.p[0], v] : [v, w.p[1]], cuts = [w.p, pt(up ? a : b), pt(up ? b : a), w.q];
  walls.splice(n, 1, ...[0, 1, 2].map(i => ({...w, p: cuts[i], q: cuts[i + 1], ...(i === 1 ? {opening: {start: a, end: b, sill: 0, height: 2.02, status: 'measured', ...opening}} : {})})));
}
function round(plan) {
  const S = SPIRAL;
  // As a shaft it got a round casing on each deck, between the steps and their doors. The corner of the turbine casing is its wall.
  for (const c of plan.cuts) if (c.name === 'steer engineer stair port') c.kind = 'stairs';
  opened(plan.houses.D.walls, 'd-galley', 1, 81.382, ...S.door.D, {type: 'loading', source: 'The Shipbuilder 1911, Plate IV: open to the galley'});
  opened(plan.houses.B.walls, 'b-restaurant-galley', 0, 2.912, ...S.door.B, {type: 'door', source: 'NARA 5722336, B'});
}

// --- goods lifts (#587) ------------------------------------------------------------
// The Shipbuilder 1911, p. 307, all by Waygood, worked by push buttons at each deck:
//   stores      10 cwt, "from the storerooms to the saloon deck, 33 ft 6 in"; Fig. 131 (H1528)
//   restaurant  3 cwt, "from the saloon to the bridge deck, 19 ft 6 in", cage 1 ft 7 x 2 ft 2 x 2 ft 6
//   officers    3 cwt, in the officers' pantry; HOIST GEAR on NARA's boat deck beside its shaft
//   mail        8 cwt, "forward for raising mail bags"; boxes on Plate V, G and orlop
//   engineers   not in the text: an H on Plate IV D and a box under it in the engineers' office on E
// `box` is the inside of the shaft. `stops` have a door on the side `face` ('+y': port); one that
// is only passed has none. `rest`: where the car stands. `sill`: height of car floor and landing over the deck.
// `car` x, y, height; `weight` thickness, breadth, height, on the side `by` of the car.
// Machine 'head': sheave over the shaft. 'beside': sheave on a platform on `deck`, as in H1528.
// Boxes are drawn up to .5 apart from deck to deck; each shaft stands where walls and bulkheads of ours leave it upright.
export const LIFTS = [
  {id: 'stores', name: 'Stores lift', cwt: 10, box: [65.10, 8.62, 66.50, 9.62], decks: ['orlop', 'G', 'F', 'E', 'D'], stops: {orlop: '-x', G: '-x', D: '+x'}, rest: 'D', sill: 0, car: [.98, .72, 1.25], open: true, weight: [.09, .70, .90], by: '+y', pit: .34, gate: .96, high: 1.93, machine: 'beside', deck: 'D', r: .258, status: 'measured', evidence: 'The Shipbuilder 1911, p. 307 and Fig. 131 (H1528), Olympic; Plates IV and V', note: 'The three push buttons in the picture are engraved UP, DOWN and STOP. Stops on orlop, G and D by the plans. That the picture shows D, looking aft, is inferred from the side light, the stair and the plan'},
  {id: 'restaurant', name: 'Restaurant lift', cwt: 3, box: [83.84, 5.80, 84.53, 6.60], decks: ['D', 'C', 'B'], stops: {D: '-x', B: '-x'}, rest: 'B', sill: .70, car: [.483, .660, .762], weight: [.05, .40, .42], by: '+x', pit: 0, gate: .62, high: .80, top: 2.25, machine: 'head', r: .15, status: 'measured', evidence: 'The Shipbuilder 1911, p. 307: load, travel and cage; Plate IV D; NARA 5722336 C, H in C 142', note: 'Height of the hatches, doors and winding gear inferred'},
  {id: 'engineers', name: 'Lift to the engineers’ pantry', cwt: 3, box: [84.31, 10.64, 84.95, 11.48], decks: ['E', 'D'], stops: {E: '+y', D: '+y'}, rest: 'D', sill: .70, car: [.44, .60, .762], weight: [.05, .40, .42], by: '+x', pit: 0, gate: .54, high: .80, top: 2.25, machine: 'head', r: .14, status: 'inferred', evidence: 'The Shipbuilder 1911, Plate IV: H on D, box on E', note: 'The text does not name it. Its purpose, size of car and gear after the restaurant lift'},
  {id: 'officers', name: 'Officers’ pantry lift', cwt: 3, box: [107.72, -3.01, 108.42, -2.13], decks: ['D', 'C', 'B', 'A', 'boat'], stops: {D: '-y', boat: '-y'}, rest: 'boat', sill: .70, car: [.483, .660, .762], weight: [.05, .40, .42], by: '+x', pit: 0, gate: .46, high: .80, top: 2.25, machine: 'head', r: .15, inside: 'Uptake 3', status: 'inferred', evidence: 'The Shipbuilder 1911, p. 307: a 3-cwt lift in the officers’ pantry; box on Plate IV D; HOIST GEAR on NARA 5722336, boat deck, x 106.3 to 107.8', note: 'Within the casing of uptake 3. That the box on D is its shaft is inferred. The gear belongs in the cell abaft the shaft, where our ventilator v-3aft/s goes up; until that is settled it stands over the shaft'},
  {id: 'mail', name: 'Mail lift', cwt: 8, box: [200.32, -5.74, 201.34, -4.79], decks: ['orlop', 'G'], stops: {orlop: '+x', G: '+x'}, rest: 'orlop', sill: 0, car: [.72, .74, 1.0], open: true, weight: [.09, .62, .50], by: '+y', pit: .02, gate: .80, high: 1.95, top: 2.22, walled: true, machine: 'head', r: .23, status: 'measured', evidence: 'The Shipbuilder 1911, p. 307: 8 cwt, forward, for mail bags; Plate V: box in the post office on G and in the mail room', note: 'That these boxes are the mail lift, and that it ends on G, is inferred. A second box beside it on orlop may be its gear; here that stands over the shaft'},
];
// Heights, places and rope of a lift with its car floor at z. Everything along two axes: u from the car
// towards the weight, and z. Lengths are true, so a rope that changed its length would show.
export function liftAt(L, deckZ, z) {
  const [a, lo, b, hi] = L.box, mx = (a + b) / 2, my = (lo + hi) / 2, k = L.by[1] === 'x' ? 0 : 1, s = L.by[0] === '+' ? 1 : -1, first = L.decks[0], last = L.decks.at(-1), at = d => deckZ(d, mx) + L.sill;
  const far = k ? (s > 0 ? hi : lo) : (s > 0 ? b : a), near = k ? (s > 0 ? lo : hi) : (s > 0 ? a : b), stops = Object.keys(L.stops).map(at), low = Math.min(...stops), high = Math.max(...stops), [cx, cy, ch] = L.car, long = k ? cy : cx, floor = deckZ(first, mx) - L.pit;
  const w = far - s * (L.weight[0] / 2 + .025), c = near + s * (long / 2 + .035), hang = z + ch + .04, sheave = {r: L.r};
  const K = high + floor + L.weight[2] + .20 + (L.pit ? .1 : .05), wTop = K - z;
  let path, wheels;
  if (L.machine === 'head') {
    const r = Math.abs(w - c) / 2, m = (w + c) / 2, zs = deckZ(last, mx) + L.top - r - .05 - (L.cwt > 3 ? .10 : .12); wheels = [{u: m, z: zs, r, drive: true}];
    path = [[c, hang], [c, zs], ...arc(m, zs, r, Math.PI, 0, s), [w, wTop]]; Object.assign(sheave, {u: m, z: zs, r});
  } else {
    // H1528, read through the fitted camera (crew/props/hoist.md): the sheave on its platform beyond the stair, .45 over
    // the deck, rope circle .31; the outer pulley B 2.44 over the deck, .73 nearer the shaft, circle .258. Both strands
    // lean 22 degrees. C, which takes the weight's strand, is behind a plate: its size follows from that strand and the weight.
    const r = L.r, z0 = deckZ(L.deck, mx), A = {u: c + s * r, z: z0 + 2.437, r}, B = {u: far + s * 1.092, z: z0 + 2.437, r}, C = {u: w + s * .358, z: z0 + 2.42, r: .358}, D = {u: far + s * 1.822, z: z0 + .45, r: .31, drive: true};
    // Over B and round under D the rope turns one way, over C the other, so that strand crosses to the upper side of C.
    const out = tangent(B, D, -1, -1, s), back = tangent(D, C, -1, 1, s); wheels = [A, B, C, D];
    path = [[c, hang], [c, A.z], ...arc(A.u, A.z, r, Math.PI, Math.PI / 2, s), ...arc(B.u, B.z, r, Math.PI / 2, out.from, s), ...arc(D.u, D.z, D.r, out.to, back.from, s), ...arc(C.u, C.z, C.r, back.to, Math.PI, s), [w, wTop]]; Object.assign(sheave, D, {wrap: out.to - back.from});
  }
  let length = 0; for (let i = 1; i < path.length; i++) length += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
  return {k, s, c, w, low, high, floor, hang, wTop, path, wheels, sheave, length, turn: (z - low) / sheave.r, carBox: k ? [mx - cx / 2, c - cy / 2, mx + cx / 2, c + cy / 2] : [c - cx / 2, my - cy / 2, c + cx / 2, my + cy / 2], weightBox: k ? [mx - L.weight[1] / 2, w - L.weight[0] / 2, mx + L.weight[1] / 2, w + L.weight[0] / 2] : [w - L.weight[0] / 2, my - L.weight[1] / 2, w + L.weight[0] / 2, my + L.weight[1] / 2], mid: k ? mx : my};
}
// Points on a wheel from angle t0 to t1; 0 points to the weight (u, s), PI/2 up.
function arc(u, z, r, t0, t1, s) { const n = Math.max(2, Math.ceil(Math.abs(t1 - t0) / .2)); return Array.from({length: n + 1}, (_, i) => { const t = t0 + (t1 - t0) * i / n; return [u + s * r * Math.cos(t), z + r * Math.sin(t)]; }); }
// The straight strand from one wheel to the next: p and q are +1 where the rope turns to the left, -1 to the
// right. Gives the angles at which it leaves the first and meets the second.
function tangent(P, Q, p, q, s) { const du = s * (Q.u - P.u), dz = Q.z - P.z, l = Math.hypot(du, dz), way = Math.atan2(dz, du) - Math.asin((q * Q.r - p * P.r) / l), wrap = t => Math.atan2(Math.sin(t), Math.cos(t)), side = v => wrap(way - v * Math.PI / 2); let from = side(p), to = side(q); if (p < 0 && q > 0 && from > 0) from -= 2 * Math.PI; return {from, to}; }

function lifts(plan, deckZ) {
  for (const L of LIFTS) {
    const [a, lo, b, hi] = L.box;
    // The well is open from its lowest deck up; the casing of an uptake is open already.
    if (!L.inside) for (const [i, d] of L.decks.entries()) if (i) plan.cuts.push({deck: d, name: 'lift ' + L.id, kind: 'lift', a, b, lo, hi, from: L.decks[i - 1], outline: box(a, b, lo, hi), margin: 3, framed: true});
  }
  // Bulkhead M goes round the stores lift on orlop and G: there the shaft stands before it, open aft.
  const S = LIFTS[0], [, y0, x1, y1] = S.box, e = .02, H = plan.bulkheads;
  for (const d of ['orlop', 'G']) {
    const i = H.findIndex(b => b.id === 'Bulkhead M' && b.d === d && Math.min(b.a[1], b.b[1]) < y0 - .1 && Math.max(b.a[1], b.b[1]) > y1 + .1); if (i < 0) throw Error('ways-plan: no piece of bulkhead M behind the stores lift on ' + d);
    const old = H[i], x = old.a[0], way = [old.a, [x, y0 - e], [x1 + e, y0 - e], [x1 + e, y1 + e], [x, y1 + e], old.b]; H.splice(i, 1, ...way.slice(1).map((b, k) => ({...old, a: way[k], b})));
  }
  // Two cupboards, placed by inference, make room: one stood in the restaurant shaft, one before the officers' hatch.
  for (const [d, id, k, v] of [['B', 'B/b-restaurant-galley/pantry-3', 'y', 8.40], ['boat', 'boat/officers-pantry/cabinet-2', 'x', 109.45]]) { const i = plan.houses[d].items.find(i => i.id === id); if (!i) throw Error('ways-plan: no ' + id); i[k] = v; }
  // Hatches of the officers' lift, from the pantry on D and from their own on the boat deck.
  const O = LIFTS.find(L => L.id === 'officers'), ox = (O.box[0] + O.box[2]) / 2, hatch = {type: 'loading', sill: O.sill, height: O.high, status: 'inferred', source: 'The pantries on both decks lie to starboard of the shaft'};
  opened(plan.houses.D.walls, 'd-pantry1-starboard', 0, -3.179, ox - O.gate / 2, ox + O.gate / 2, hatch);
  opened(plan.houses.boat.walls, 'uptake-3', 0, -3.118, ox - O.gate / 2, ox + O.gate / 2, hatch);
  // Walls that the plan has round the mail lift, open at its doors.
  const M = LIFTS.at(-1), my = (M.box[1] + M.box[3]) / 2, g = M.gate / 2;
  opened(plan.houses.G.walls, 'g-mail-hoist', 1, 201.398, my - g, my + g, {type: 'loading', height: M.high, status: 'inferred', source: 'Side of the door inferred'});
  opened(plan.houses.orlop.walls, 'orlop-mail', 1, 201.398, my - g, my + g, {type: 'loading', height: M.high, status: 'inferred', source: 'Side of the door inferred'});
  void deckZ;
}

// Two stairs forward that the plan data left out. Plates IV and V.
//   third   F to E, two lanes side by side, foot aft and head forward. On F the plate leads the heavy
//           stroke of bulkhead D round it (measured), so its foot lies abaft D. The one door of D on F
//           is not marked. It stands here in the port passage beside the squash court (inferred: the
//           only other way through to port; Boxhall, q15754 to 15759, has it on the port side).
//           The cabin outside the bay has its door in the partition forward, on the passage: Plate V.
//   crew    E to D and D to C behind bulkhead B, side by side. On E a cabin closes the starboard
//           end and on C the door is at the port end, so the one climbs to starboard and the other
//           back to port, with the small lobby T.R.S. on D between them. The lower one ends short of the
//           cabin that stands behind it on E, as on the plate; that makes it steep, about 51 degrees.
// The plates read .55 (F) and .65 (E) aft of the ship here; each is laid on its bulkhead. The well on
// C ends at the wall of the surgery, .4 short of the plate. Inferred: the number of steps.
export const FORWARD = {
  third: {a: 202.15, b: 204.72, lo: 5.76, hi: 7.72, risers: 13, side: 5.65, port: 7.845, fore: 204.845, door: [3.2765, 4.1235]},
  crew: {low: {a: 228.13, b: 229.05, foot: 1.42, head: -.76, risers: 13}, high: {a: 226.84, b: 227.76, foot: -1.30, head: 1.30, risers: 15, well: -.62},
    lobby: {a: 226.72, b: 229.17, lo: -3.02, hi: 1.47, door: [-2.20, -1.50], wc: 'd-crew-wc'}},
};
// The walls of the lobby on D: port, aft, starboard, each from one end to the other. On Plate IV its starboard wall
// is one line with the inboard wall of the firemen's W.C., read at -2.77; ours of the W.C. is at -3.02 and stays, so
// the lobby reaches to it and draws only the piece abaft it. At -2.75 a slot .27 wide stood open between them.
export function crewLobby(plan) {
  const B = FORWARD.crew.lobby, on = plan.houses.D.walls.filter(w => (w.shared ?? [w.room]).includes(B.wc) && [w.p, w.q].every(p => Math.abs(p[1] - B.lo) < .02)); if (!on.length) throw Error(`ways-plan: no wall of ${B.wc} at ${B.lo}`);
  const from = Math.min(...on.flatMap(w => [w.p[0], w.q[0]]));
  return [[[B.a, B.hi], [B.b, B.hi]], [[B.a, B.lo], [B.a, B.hi]], [[B.a, B.lo], [from, B.lo]]];
}
function forward(plan, deckZ) {
  const T = FORWARD.third, m = (T.lo + T.hi) / 2, w = (T.hi - T.lo) / 2, cut = (deck, name, from, a, b, lo, hi) => plan.cuts.push({deck, name, kind: 'stairs', a, b, lo, hi, from, outline: box(a, b, lo, hi), margin: 3, framed: true});
  cut('E', 'third forward', 'F', T.a, T.b, T.lo, T.hi);
  for (const [k, part] of [[-1, 'inner'], [1, 'outer']]) plan.runs.push(flightRun({id: 'third-forward-' + part, title: `Third-class stairs forward, F to E · ${part} lane`, group: 'Third class', from: 'F', to: 'E',
    start: [T.a, m + k * w / 2], finish: [T.b, m + k * w / 2], lo: deckZ('F', T.a), hi: deckZ('E', T.b), width: w - .06, n: T.risers, reason: 'Plate V, F: closed forward and at the sides, open aft. Plate IV, E: open forward.'}));
  // Bulkhead D round the bay, deck to deck. Its three pieces to port, with the old doorway, give way to these.
  const H = plan.bulkheads, X = 200.254, own = H.filter(b => b.id === 'Bulkhead D' && b.d === 'F' && Math.abs(b.a[0] - X) < .01 && Math.abs(b.b[0] - X) < .01 && b.a[1] > 3.1), over = own.find(b => b.z0 > deckZ('F', X) + 1.5);
  if (own.length !== 3 || !over) throw Error('ways-plan: bulkhead D on F is not as it was read');
  const outer = Math.max(...own.map(b => b.b[1])), inner = Math.min(...own.map(b => b.a[1])), foot = own.find(b => b !== over), piece = (p, q, lift = 0) => { const z = (d, x) => +(deckZ(d, x) + (d === 'F' ? foot.z0 - deckZ('F', X) + lift : foot.h0 - deckZ('E', X))).toFixed(3); return {...foot, a: p, b: q, z0: z('F', p[0]), z1: z('F', q[0]), h0: z('E', p[0]), h1: z('E', q[0])}; };
  for (const b of own) H.splice(H.indexOf(b), 1);
  H.push(piece([X, inner], [X, T.door[0]]), piece([X, T.door[0]], [X, T.door[1]], over.z0 - foot.z0), piece([X, T.door[1]], [X, T.side]), piece([X, T.side], [T.fore, T.side]), {...piece([T.fore, T.side], [T.fore, T.port]), bay: true} /* the head of a bay: parts no two compartments fore and aft of it, for rules that go by x alone */, piece([T.fore, T.port], [X, T.port]), piece([X, T.port], [X, outer]));
  // The linen store keeps its lining .2 off the plating, which leaves room for stiffeners. That of the cabin lies on
  // the plating, which has none lengthwise: the passage to its door is .72 broad on Plate V, from bulkhead to wall.
  const W = plan.houses.F.walls, cabin = 'f-third-racquet-perimeter-port-outer-aft', line = W.filter(w => w.room === cabin && Math.abs(w.p[1] - 7.99) < .01 && Math.abs(w.q[1] - 7.99) < .01), store = W.find(w => w.room === 'f-racquet-perimeter-linen-store' && Math.abs(w.p[0] - 204.845) < .01 && Math.abs(w.q[1] - 5.434) < .01), end = W.find(w => w.room === cabin && Math.abs(w.p[0] - 202.952) < .01 && Math.abs(w.p[1] - 7.99) < .01 && Math.abs(w.q[1] - 8.502) < .01);
  if (line.length !== 3 || !store || !end) throw Error('ways-plan: the walls by bulkhead D on F are not as they were read');
  const on = 7.90, side = 8.56, moved = ([x, y]) => [x, Math.abs(y - 7.99) < .01 && x > 200.2 ? on : Math.abs(y - 8.502) < .01 && x > 202.9 && x < 207.1 ? side : y];
  W.splice(W.indexOf(line[0]), 3, {...line[0], q: line[2].q}); for (const w of W) if (w.room === cabin || w.room === 'f-third-racquet-perimeter-port-outer-middle') { w.p = moved(w.p); w.q = moved(w.q); }
  for (const id of [cabin, 'f-third-racquet-perimeter-port-outer-middle']) { const r = plan.houses.F.rooms.find(r => r.id === id); r.ring = r.ring.map(moved); r.lo = Math.min(...r.ring.map(p => p[1])); }
  const y = [on, 7.95, 8.51, side]; W.splice(W.indexOf(end), 1, ...[0, 1, 2].map(i => ({...end, p: [end.p[0], y[i]], q: [end.p[0], y[i + 1]], ...(i === 1 ? {opening: {type: 'door', start: y[1], end: y[2], sill: 0, height: 2.02, status: 'symbol', hinge: 'unchecked', source: 'The Shipbuilder 1911, Plate V'}} : {})})),
    {...end, p: [end.p[0], T.port], q: end.p}, {...store, p: store.q, q: [store.q[0], T.side]});
  const {low, high} = FORWARD.crew, mid = q => (q.a + q.b) / 2, one = (id, title, from, to, q) => plan.runs.push({...flightRun({id, title, group: 'Crew', from, to, start: [mid(q), q.foot], finish: [mid(q), q.head], lo: deckZ(from, mid(q)), hi: deckZ(to, mid(q)), width: q.b - q.a - .04, n: q.risers, reason: 'Plate IV: one flight on E, two on D, one on C.'}), alone: true});
  cut('D', 'crew forward low', 'E', low.a, low.b, low.head, low.foot); cut('C', 'crew forward high', 'D', high.a, high.b, high.well, high.head);
  one('crew-forward-ED', 'Stair behind bulkhead B, E to D', 'E', 'D', low); one('crew-forward-DC', 'Stair behind bulkhead B, D to C', 'D', 'C', high);
  const room = plan.houses.C.rooms.find(r => r.id === 'c-centre-stair'); if (room) room.name = 'Stair from D';
}

// Two bulkheads that the plan data draws straight across E, and the plates do not.
//   B   At the inboard end of the firemen's W.C. the heavy stroke steps aft and runs so to the ship's
//       side: 1.118 m, the middles of the ink over 105 and 94 rows of the scan, each to .02. Drawn so on
//       Plate IV and on the plan of E in the Baebler collection, which may go back to one drawing.
//       The W.C. reaches aft to it. That places it between frames 109F and 110F, as read.
//   M   From the port passage it goes forward round the potato store (heavy on both plans along the
//       passage), on round the store and the hoist (heavy on the second plan alone), and round the stair
//       to D (inferred: on D that plan has the arrow "D", down, at the forward end of the stair, so its
//       foot on E is aft, by the hoist, and the stroke begins again at the stair's outboard edge). It
//       lies in walls that the plan data has there. Store, hoist and both stairs stand abaft it.
export const STEPS = {
  B: {x: 229.033, to: 227.915, y: -3.26},
  M: [[64.008, 5.24], [65.473, 5.24], [65.473, 8.54], [66.533, 8.54], [66.533, 9.902], [67.3, 9.902], [67.3, 10.91], [64.008, 10.91]],
};
function steps(plan, deckZ) {
  const H = plan.bulkheads, W = plan.houses.E.walls, near = (a, b) => Math.abs(a - b) < .01, lay = (old, way, bay = () => false) => {
    const lift = old.z0 - deckZ('E', old.a[0]), top = old.h0 - deckZ('D', old.a[0]), z = (d, x, by) => +(deckZ(d, x) + by).toFixed(3);
    H.splice(H.indexOf(old), 1, ...way.slice(1).map((b, k) => ({...old, a: way[k], b, z0: z('E', way[k][0], lift), z1: z('E', b[0], lift), h0: z('D', way[k][0], top), h1: z('D', b[0], top), ...(bay(way[k], b) ? {bay: true} : {})})));
  };
  const wall = (room, p, q) => { const w = W.find(w => w.room === room && (near(w.p[0], p[0]) && near(w.p[1], p[1]) && near(w.q[0], q[0]) && near(w.q[1], q[1]) || near(w.q[0], p[0]) && near(w.q[1], p[1]) && near(w.p[0], q[0]) && near(w.p[1], q[1]))); if (!w) throw Error(`ways-plan: no wall of ${room} from ${p} to ${q}`); return w; };
  const B = H.filter(b => b.id === 'Bulkhead B' && b.d === 'E'), T = STEPS.B; if (B.length !== 1 || !near(B[0].a[0], T.x)) throw Error('ways-plan: bulkhead B on E is not as it was read');
  const [low, high] = [B[0].a, B[0].b].sort((p, q) => p[1] - q[1]); lay(B[0], [[T.to, low[1] - .5], [T.to, T.y], [T.x, T.y], high]); // its end is cut to the ship's side where it is drawn
  const aft = wall('e-firemen-water-closets', [T.x, -7.781], [T.x, -3.264]), out = -7.781 - (T.x - T.to) * (7.781 - 7.055) / (232.101 - T.x);
  W.splice(W.indexOf(aft), 1, {...aft, p: [T.to, +out.toFixed(3)], q: [T.to, -3.264]}, {...aft, p: [T.to, -3.264], q: [T.x, -3.264]});
  const wc = plan.houses.E.rooms.find(r => r.id === 'e-firemen-water-closets'); wc.a = T.to; wc.lo = +out.toFixed(3); wc.ring = wc.ring.map(([x, y]) => near(x, T.x) ? [T.to, near(y, -7.781) ? wc.lo : y] : [x, y]);
  const old = H.filter(b => b.id === 'Bulkhead M' && b.d === 'E' && Math.min(b.a[1], b.b[1]) < 5.24 && Math.max(b.a[1], b.b[1]) > 10.91); if (old.length !== 1) throw Error('ways-plan: bulkhead M on E is not as it was read');
  const [foot, side] = [old[0].a, old[0].b].sort((p, q) => p[1] - q[1]); lay(old[0], [foot, ...STEPS.M, side], (p, q) => near(p[0], q[0]) && !near(p[0], foot[0]));
  // With the bulkhead gone from between them, the store and its forward bin are one, as on both plans, with one door.
  W.splice(W.indexOf(wall('e-potato-store', [64.008, 5.24], [64.008, 8.54])), 1);
  const [a, door, b] = [[64.008, 64.38], [64.38, 65.101], [65.101, 65.473]].map(([p, q]) => wall('e-potato-bin', [p, 8.54], [q, 8.54])); W.splice(W.indexOf(door), 1); W.splice(W.indexOf(b), 1); a.p = [64.008, 8.54]; a.q = [65.473, 8.54];
}

// Two stairs by the second-class hall, both drawn on Plate IV and on the plan in the Baebler collection:
//   hospital  D to C to starboard, x 67 to 70: on D "UP" stands at its fore end. On C it comes up in a lobby
//             between the surgery and the passage. The girders over it lie at 8.48 there (hull-runs.mjs).
//   pantry    E to D, against the fore side of bulkhead M on E; on D between the hall's forward wall and the line
//             of the saloon's, open to the pantry's passage at its port end, where "D" (down) stands.
// So the hall's forward wall does not lie in the line of the saloon's: 1.03 m aft of it on Plate IV, about .83 on
// the other plan (one dot is .13). It stands .70 aft here, at 64.045, for on E bulkhead M (64.008) is in the way
// of more: both plans have the stair a little further aft on D than on E. Evidence: crew/briefs/ways.md.
// Inferred: the numbers of steps, the clear breadth of the pantry stair, the doors of the lobby on C.
export const AFT = {
  hospital: {a: 67.0, b: 69.03, lo: -9.58, hi: -8.62, foot: 70.14, head: 67.01, risers: 15, lobby: {a: 65.658, b: 69.077, hi: -8.379, door: [66.20, 66.86], aft: [-9.42, -8.70]}},
  pantry: {a: 64.10, b: 64.69, lo: -3.10, hi: -.05, foot: -2.95, head: -.05, risers: 13, wall: 64.045, line: 64.743},
};
function aft(plan, deckZ) {
  const {hospital: H, pantry: P} = AFT, D = plan.houses.D, cut = (deck, name, from, {a, b, lo, hi}) => plan.cuts.push({deck, name, kind: 'stairs', a, b, lo, hi, from, outline: box(a, b, lo, hi), margin: 3, framed: true});
  const one = (id, title, group, from, to, start, finish, width, n, reason) => plan.runs.push({...flightRun({id, title, group, from, to, start, finish, lo: deckZ(from, start[0]), hi: deckZ(to, finish[0]), width, n, reason}), alone: true});
  const y = (H.lo + H.hi) / 2, x = (P.a + P.b) / 2;
  cut('C', 'hospital', 'D', H); one('hospital-DC', 'Hospital stairs, D to C', 'Hospital', 'D', 'C', [H.foot, y], [H.head, y], H.hi - H.lo - .04, H.risers, 'Plate IV: "UP" at the fore end on D.');
  cut('D', 'pantry aft', 'E', P); one('pantry-ED', 'Stairs of the second-class pantry, E to D', 'Crew', 'E', 'D', [x, P.foot], [x, P.head], P.b - P.a - .02, P.risers, 'Plate IV: "D" at the port end on D.'); plan.runs.at(-1).close = true;
  opened(plan.houses.C.walls, 'c-second-front-starboard', 1, H.lobby.a, ...H.lobby.aft, {type: 'door', status: 'inferred', source: 'The way to the hospital stairs'});
  const hall = D.rooms.find(r => r.id === 'd-second-hall'), wall = D.walls.filter(w => w.room === 'd-second-hall' && Math.abs(w.p[0] - P.line) < .01 && Math.abs(w.q[0] - P.line) < .01);
  if (!hall || wall.length !== 1 || Math.abs(hall.b - P.line) > .01) throw Error('ways-plan: the forward wall of the second-class hall on D is not as it was read');
  const moved = p => Math.abs(p[0] - P.line) < .01 ? [P.wall, p[1]] : p; wall[0].p = moved(wall[0].p); wall[0].q = moved(wall[0].q); hall.ring = hall.ring.map(moved); hall.b = P.wall;
}

// The four ash places (#3312): on E a room lettered ASH PLACE, under each on F a closet lettered A.E. or ASH EJ.
// (ash ejector), and a step ladder between them. The Shipbuilder 1911, Plates IV and V; the closet by the Turkish
// bath has its stair on Titanic's own plan too, and the starboard one stands behind the dresser that Paul Lee's plan
// of Titanic has at x 116.2. Neither deck draws a door to them, so none is made: the ladder is the only way.
// The two sheets lie .5 apart athwart, so places are taken from the ship's side. The ladder reaches farther inboard
// on F than its opening on E: foot inboard, head outboard. Seen on both decks at x 185 and 133, on F alone at 115, on
// E alone at 164. Inferred: number of steps, length of the opening (1.35 to 1.80 on the plates).
// The foot of the fourth stands .18 further out than read (10.48), or nobody could get by the wall before it.
export const ASH = [
  {n: 1, side: 1, a: 184.85, b: 185.50, head: 12.30, foot: 10.42, risers: 12}, {n: 2, side: 1, a: 132.76, b: 133.41, head: 12.35, foot: 10.45, risers: 12},
  {n: 3, side: -1, a: 114.42, b: 115.07, head: 12.40, foot: 10.50, risers: 12}, {n: 4, side: -1, a: 163.68, b: 164.33, head: 12.40, foot: 10.66, risers: 14},
];
const HATCH = 1.65;
function ash(plan, deckZ) {
  const {E, F} = plan.houses, HULL = -14.021, near = (a, b) => Math.abs(a - b) < .01;
  for (const {n, side, a, b, head, foot, risers} of ASH) {
    const x = (a + b) / 2, [lo, hi] = [side * head, side * (head - HATCH)].sort((p, q) => p - q), id = 'ash-' + n;
    plan.cuts.push({deck: 'E', name: 'ash ladder ' + n, kind: 'stairs', a, b, lo, hi, from: 'F', outline: box(a, b, lo, hi), margin: 3, framed: true});
    plan.runs.push({...flightRun({id, title: 'Step ladder of the ash place, F to E', group: 'Crew', from: 'F', to: 'E', start: [x, side * foot], finish: [x, side * head], lo: deckZ('F', x), hi: deckZ('E', x), width: b - a - .04, n: risers, reason: 'Plates IV and V.'}), alone: true, close: true});
  }
  // The dynamo and the fan in the closet at x 185 were a reading of the letters A.E. The plate has the ladder there.
  F.items = F.items.filter(i => i.parent !== 'f-third-no3-port-ae' && !/^F\/f-third-class-pantry-starboard\/(worktop-3|shelves-5)$/.test(i.id));
  const add = (H, id, name, purpose, ring, source) => { const X = ring.map(p => p[0]), Y = ring.map(p => p[1]); H.rooms.push({id, name, purpose, skin: 'paint', rise: null, a: Math.min(...X), b: Math.max(...X), lo: Math.min(...Y), hi: Math.max(...Y), ring, source, status: 'Plan interpretation'}); };
  // Starboard pantry on F: the closet comes out of its corner.
  const P = F.rooms.find(r => r.id === 'f-third-class-pantry-starboard'), C = [113.386, 116.14, -9.863], N = 'f-ash-starboard', V = 'The Shipbuilder 1911, Plate V; Paul Lee, annotated plan of F of Titanic (modern): a dresser stands against its forward wall';
  const corner = p => near(p[0], C[0]) && p[1] < -9.8, wall = F.walls.find(w => w.shared?.includes(P?.id) && near(w.p[0], C[0]) && near(w.q[0], C[0]) && Math.max(w.p[1], w.q[1]) < -9.8);
  if (!P || P.ring.filter(corner).length !== 2 || !wall) throw Error('ways-plan: the starboard pantry on F is not as it was read');
  P.ring = P.ring.filter(p => corner(p) || p[0] > C[1] || p[1] > C[2] - .01).map(p => corner(p) ? [C[1], p[1]] : p);
  add(F, N, 'Ash ejector · third-class pantry', 'ash handling', box(C[0], C[1], HULL, C[2]), V);
  wall.shared = wall.shared.map(id => id === P.id ? N : id);
  for (const w of F.walls) if (w.room === 'f-third-pantry-starboard-c-compartment' && near(w.p[1], C[2]) && near(w.q[1], C[2])) w.shared = [w.room, N];
  F.walls.push({room: N, p: [115.073, C[2]], q: [C[1], C[2]], shared: [N, P.id]}, {room: N, p: [C[1], HULL], q: [C[1], C[2]], shared: [N, P.id]});
  // Starboard on E, forward: the passage to two cabins is .95 broad; beyond it the ash place goes round a closet.
  const [x0, x1, x2, y0, y1] = [161.88, 162.68, 164.592, -6.99, -9.85], A = 'e-ash-starboard-forward', L = 'e-closet-ash-starboard-forward', S = 'The Shipbuilder 1911, Plate IV';
  add(E, A, 'Ash place · starboard, forward', 'ash handling', [[x0, HULL], [x2, HULL], [x2, y1], [x1, y1], [x1, y0], [x0, y0]], S);
  add(E, L, 'Closet by the ash place', 'store closet', box(x1, x2, y1, y0), S);
  E.walls.push({room: A, p: [x0, HULL], q: [x0, y0], shared: [A]}, {room: A, p: [x0, y0], q: [x1, y0], shared: [A]}, {room: A, p: [x1, y1], q: [x1, y0], shared: [A, L]}, {room: A, p: [x1, y1], q: [x2, y1], shared: [A, L]});
  const [d0, d1] = [162.74, 163.38]; E.walls.push({room: L, p: [x1, y0], q: [d0, y0], shared: [L]}, {room: L, p: [d0, y0], q: [d1, y0], shared: [L], opening: {type: 'door', start: d0, end: d1, sill: 0, height: 2.02, status: 'symbol', source: S}}, {room: L, p: [d1, y0], q: [x2, y0], shared: [L]});
  // Its leaf opens inward, hung at the after side: Plate IV.
  const w = d1 - d0; E.leaves.push({x: d0 + .088, y: y0, cx: (d0 + d1) / 2, cy: y0, dx: 1, dy: 0, width: w, hinge: 1, reverse: false, travel: 1.571, sign: -1, room: L});
}

// The three doorways round hatch 3 on the orlop: baggage, mails, specie. The plan data gives them 2.121 m, a symbol
// and no reading. From orlop to G it is 8 ft (British report), of which the beams of G take .25 under the plating:
// 2.05 m are left. The beams are right, the regular framing, stopped at the trunk of the hatch. No source is known
// for the height of a door in the holds; these get the 1.95 of the other hold doors of that deck in the plan data.
const HOLD_DOOR = 1.95;
// The hatch itself. Plate V draws it over the whole trunk, wall to wall, and the leaves of all three doors open over
// it: so its boards lie level with the deck and there is no coaming a leaf would strike (the plan data had .139, as
// on every deck). The water takes its lid from here too (flood/openings.mjs). The boards: trades/ways.mjs.
export const HATCH3 = 'orlop/No. 3 hatch';
function holds({houses: {orlop}, cargo}) {
  const lid = cargo.hatches.find(h => h.path === HATCH3); if (!lid) throw Error(`ways-plan: no ${HATCH3}`);
  Object.assign(lid, {head: 0, status: 'sister', source: 'The Shipbuilder 1911, Plate V (Olympic): the doors open over it'});
  const tall = orlop.walls.filter(w => w.opening?.type === 'door' && w.opening.height > 2.02); if (tall.length !== 3) throw Error(`ways-plan: ${tall.length} tall doors on the orlop, not 3`);
  for (const w of tall) Object.assign(w.opening, {height: HOLD_DOOR, status: 'inferred', source: 'Place: plan data. Height: under the beams of G; British report, 8 ft from orlop to G'});
}

// G, the open berths forward: the door at x 227.6 to 228.2 stands right abaft and under the beam of F at frame 109F, whose
// foot is 2.067 over the deck, and the frame of a door of 2.02 ends at 2.07: 8 mm in the steel. The beam is right, on the
// regular framing. The place of the door is a symbol without a reading and its height a rule, so the door gives way.
const LOW_DOORS = [{deck: 'G', room: 'g-forward-CB-14', x: 227.595, height: 2}];
function lowDoors({houses}) {
  for (const l of LOW_DOORS) {
    const of = houses[l.deck].walls.filter(w => w.opening?.type === 'door' && [w.room, ...w.shared ?? []].includes(l.room) && Math.abs(Math.min(w.p[0], w.q[0]) - l.x) < .02); if (!of.length) throw Error(`ways-plan: no door of ${l.room} at ${l.x}`);
    for (const w of of) Object.assign(w.opening, {height: l.height, status: 'inferred', source: 'Place: plan data. Height: under the beam of F at 109F'});
  }
}

export function waysPlan(plan, deckZ) { holds(plan); lowDoors(plan);dining(plan, deckZ); round(plan); lifts(plan, deckZ); forward(plan, deckZ); steps(plan, deckZ); aft(plan, deckZ); ash(plan, deckZ); }
