// The engine casing: the shaft from the cylinder tops up through D, C, B, A and
// the boat deck to the skylight, x 95.4 to 102.4, y -3.12 to 3.12.
//
// What is known of it.
// - Its walls and that nothing crosses it: deck plans of the ship (NARA 5722336),
//   where it is an empty box marked "Reciprocating engine casing", and the
//   Elevation of the engine rooms of the class, which has no beam in it above D.
// - The skylight over it: boat deck plan and photographs; topside.mjs draws it.
// - Steel ladders "straight up" inside it to the boat deck, for the engineers and,
//   by an emergency door on E, for the second class; "it is a slope, but it is a
//   steel runged ladder": E. Wilding, British inquiry, 19890 to 19896 and 19919
//   to 19922. He puts them at the forward end of the engine room.
// - Doors in its walls: the same deck plans. On the boat deck to the tank rooms
//   either side, x 96.5 to port and 96.1 to starboard; on A to starboard, x 100.5.
// - The heater for the feed water high at bulkhead K, and the chain blocks on
//   their rails over the cylinders: the Elevation.
// Inferred: where in the shaft the ladders stood, their landings, rails and lamps.
import {place, mix} from '../core.mjs';
import {deckZ, FLOORS} from '../plan.mjs';
import {level, slope, rail} from './machinery-floors.mjs';
import {bar, drum, studs, casing, bracket, aim, top} from './machinery-kit.mjs';
import {UPPER} from '../engine/galleries.mjs';

const PI = Math.PI, FL = FLOORS.engine, A = 95.406, B = 102.413, W = 3.12, IN = W - .06, X0 = 97.6, X1 = 98.7, AFT = [96.0, X0], FORE = [X1, 100.3];
// Two lanes of ladders on the port side above D, one over the other in turn.
const LANE = [2.13, 2.70], WIDE = .46, INNER = 1.84, GALLERY = UPPER, MID = 12.98; // the lowest stands on the upper gallery of the engines
const INQUIRY = 'E. Wilding, British inquiry, 19890-19896, 19919-19922: sloping steel ladders inside the casing up to the boat deck', PLANS = 'Deck plans of the ship, NARA 5722336';
const Z = d => deckZ(d, 98.5);
export const DOORS = [{deck: 'boat', side: 1, x: 96.49}, {deck: 'boat', side: -1, x: 96.1}, {deck: 'A', side: -1, x: 100.5}];
export const LANDINGS = [
  {id: 'mid', z: MID, x: AFT, y: [.30, 1.56]}, {id: 'D', z: Z('D'), x: FORE, y: [1.05, IN - .10]}, {id: 'C', z: Z('C'), x: AFT, y: [INNER, IN - .10]},
  {id: 'B', z: Z('B'), x: FORE, y: [INNER, IN - .10]}, {id: 'A', z: Z('A'), x: AFT, y: [INNER, IN - .10]}, {id: 'boat', z: Z('boat'), x: FORE, y: [1.05, IN - .10]}];
// Each flight: foot, head, and the way the man on it faces away from.
export const FLIGHTS = [[.65, GALLERY, MID, -1], [1.30, MID, Z('D'), 1], [LANE[0], Z('D'), Z('C'), -1], [LANE[1], Z('C'), Z('B'), 1], [LANE[0], Z('B'), Z('A'), -1], [LANE[1], Z('A'), Z('boat'), 1]];

export function shaft(s, part) {
  part('shaft', 'Engine casing above the boat deck', 'machWhite', `${PLANS}; boat deck and profile`, 'measured', 'Stiffeners inferred', g => {
    // The house over the boat deck, up to the roof that carries the skylight.
    // It stands on the length below, which ends .10 under the deck: a slit let the sun in.
    casing(g, A, B, -W, W, top('boat', (A + B) / 2), deckZ('boat', 98.9) + 2.75, {every: .9});
  });
  part('ladders', 'Ladders in the engine casing', 'machPlate', `${INQUIRY}; ${PLANS}, for the doors they lead to`, 'inferred', 'That they were there, and sloping, is sworn to. Their place in the shaft, landings and rails are inferred', g => {
    tower(s, g, {id: 'machinery/engine-casing', x: [X0, X1], flights: FLIGHTS, landings: LANDINGS.map(l => ({...l, wall: IN, open: l.id === 'boat', legs: l.id === 'mid' ? GALLERY : null}))});
    // Gallery along the after wall at the boat deck, to both doors, and on A across
    // to the door on the starboard side.
    const zb = Z('boat'), za = Z('A'), e = .03, back = A + .17;
    level(g, [back, -IN + .10, AFT[1] - .55, IN - .10], zb, [], {run: 'x'}); level(g, [AFT[1] - .55, 1.05, X1, INNER - .02], zb, [], {run: 'y'});
    rail(g, [[FORE[1] - e, IN - .13], [FORE[1] - e, 1.05 + e], [AFT[1] - .55 - e, 1.05 + e], [AFT[1] - .55 - e, -IN + .13]], zb); rail(g, [[AFT[1] - .55 - e, IN - .13], [AFT[1] - .55 - e, INNER - .05], [X1, INNER - .05]], zb);
    level(g, [back, -IN + .10, AFT[0], IN - .10], za, [], {run: 'x'}); level(g, [AFT[0], -IN + .10, 101.1, -2.10], za, [], {run: 'y'});
    g.mat('machPlate'); for (const [z, x0, x1, y] of [[zb, back, AFT[1] - .55, 0], [za, back, AFT[0], 0]]) for (const v of [-2.4, -.8, .8, 2.4]) g.box([A + .06, v + y - .006, z - .20], [x1, v + y + .006, z - .112], {step: .5});
    for (let x = 96.6; x < 101.2; x += 1.1) g.box([x - .006, -IN, za - .20], [x + .006, -2.10, za - .112], {step: .5});
  });
  // The doors themselves, shut, seen from within.
  part('casing-doors', 'Doors of the engine casing', 'machWhite', PLANS, 'measured', 'Places measured. Plate doors with clips, inferred', g => {
    for (const d of DOORS) { const z = Z(d.deck), y = d.side * (IN - .002), o = v => y - d.side * v, h = 1.75, w = .36; g.mat('store/steel-worn'); g.box([d.x - w, o(.045), z + .21], [d.x + w, o(.057), z + .21 + h - .04], {bevel: .003, step: .5}); g.mat('machPlate'); for (const [a, b, p, q] of [[-w - .05, -w, .17, .21 + h], [w, w + .05, .17, .21 + h], [-w, w, .17, .21], [-w, w, .17 + h, .21 + h]]) g.box([d.x + a, y, z + p], [d.x + b, o(.05), z + q], {step: .5});
      g.mat('store/brass-dull'); for (const k of [.5, 1.05, 1.6]) { g.at(aim([d.x + w - .07, o(.057), z + k], [0, -d.side, 0]), () => drum(g, .018, 0, .04, 10)); g.box([d.x + w - .08, o(.085), z + k - .012], [d.x + w + .035, o(.097), z + k + .012], {bevel: .003}); } g.mat('machPlate'); for (const k of [.45, 1.65]) g.box([d.x - w - .03, o(.05), z + k - .02], [d.x - w + .22, o(.066), z + k + .02], {bevel: .003}); }
  });
  part('heater', 'Direct-contact feed heater', 'machLag', 'Elevation of the engine rooms, Olympic class: upright at bulkhead K, 1.7 across, from 16.4 to 20.1', 'sister', 'Height, breadth and place scaled. Fittings and pipes simplified', g => {
    const x = 101.38, z = 16.45; g.step = .5; g.at(place(x, 0, 0), () => {
      g.mat('machLag'); g.turn([[.80, z + .34], [.83, z + .36], [.83, z + 1.4], [.83, z + 2.5], [.80, z + 2.52]], 36); g.mat('machCast'); g.turn([[0, z - .06], [.30, z - .04], [.62, z + .08], [.78, z + .24], [.79, z + .34], [.80, z + .345]], 36); g.turn([[.80, z + 2.52], [.90, z + 2.53], [.90, z + 2.59], [.89, z + 2.60], [.90, z + 2.61], [.90, z + 2.67], [.80, z + 2.68], [.74, z + 2.95], [.55, z + 3.25], [.28, z + 3.45], [.16, z + 3.50], [.16, z + 3.62], [.24, z + 3.63], [.24, z + 3.68], [0, z + 3.68]], 36); g.mat('machSteel'); studs(g, .86, 28, .016, .03, z + 2.67);
      g.mat('store/brass-dull'); for (const k of [.9, 1.9]) g.turn([[.83, z + k - .02], [.838, z + k - .018], [.838, z + k + .018], [.83, z + k + .02]], 36); // bands of the lagging
    });
    // Brackets on the bulkhead, float box with its glass, and the gauge.
    g.mat('machPlate'); for (const y of [-.55, .55]) { g.box([B - .07, y - .02, z - 1.2], [B - .06, y + .02, z + .6], {}); const ring = [[x - .45, z + .16], [B - .06, z - 1.1], [B - .06, z + .16]]; for (const k of [-1, 1]) g.fill(ring, ([p, q]) => [p, y + k * .012, q], {step: .5, flip: k > 0}); g.box([x - .5, y - .08, z + .13], [B - .06, y + .08, z + .155], {step: .5}); }
    g.mat('machCast'); g.box([x - 1.06, -.17, z + .75], [x - .80, .17, z + 1.25], {bevel: .03}); g.mat('store/brass-dull'); bar(g, [x - 1.0, .25, z + .75], [x - 1.0, .25, z + 1.35], .012, 8); for (const k of [.75, 1.35]) bar(g, [x - 1.0, .25, z + k], [x - .80, .12, z + k], .010, 6);
    g.put('prop/engine-gauge', x - .83, -.02, z + 1.72, PI, {with: {of: 'heater', R: .10, says: 'HEATER', lo: 0, hi: 30, by: 5, value: 5}});
    // Its pipes lie on their runs, in machinery-laid.mjs: the feed from the surface heater,
    // the steam from the exhaust of the dynamos, and the fall of the water to the pumps.
    // What was drawn here took steam from nowhere over K and led the water into the floor.
  });
  part('blocks', 'Lifting blocks over the cylinders', 'machSteel', 'Elevation of the engine rooms, Olympic class: geared chain blocks on a fore and aft rail under D, x 95 to 96.4, chains to 13.0', 'sister', 'Pattern of the block inferred', g => {
    for (const q of [-1, 1]) for (const [x, low] of [[95.05, 13.05], [96.4, 13.9]]) block(g, x, q * 5.2, 15.63, low);
  });
  part('casing-lamps', 'Lamps in the engine casing', 'machPlate', 'No picture known', 'inferred', 'One at each landing and one across from it', g => {
    for (const l of LANDINGS.slice(1)) { const m = mix(...l.x, .5); bracket(g, m, IN, l.z + 2.25, -PI / 2, 9); bracket(g, m, -IN, l.z + 2.25, PI / 2, 9); }
  });
}

// Ladders one over the other between two lines x[0] and x[1], each from landing to
// landing. A landing is bracketed from the plating to port, whose inner side below it
// is at `wall`, or stands on `legs` from that height; `open`: a gallery joins it.
// `hand` -1 sets the whole to starboard, with the same figures.
function tower(s, g, {id, x: [X0, X1], flights, landings, hand = 1}) {
  if (hand < 0) { flights = flights.map(([y, ...f]) => [-y, ...f]); landings = landings.map(l => ({...l, y: [-l.y[1], -l.y[0]], out: -1, wall: -l.wall})); }
  flights.forEach(([y, z0, z1, dir], i) => { const [a, b] = dir < 0 ? [X1, X0] : [X0, X1]; slope(s, g, {id: `${id}/${i + 1}`, foot: [a, y, z0], head: [b, y, z1], wide: WIDE, side: [-dir, 0], tread: .08, past: .95, rung: .27}); });
  for (const l of landings) {
    const [x0, x1] = l.x, [y0, y1] = l.y; level(g, [x0, y0, x1, y1], l.z, [], {run: 'y'});
    const near = x0 === X1 ? x0 : x1, far = x0 === X1 ? x1 : x0, on = flights.filter(f => Math.abs(f[1] - l.z) < .01 || Math.abs(f[2] - l.z) < .01).map(f => [f[0] - WIDE / 2 - .05, f[0] + WIDE / 2 + .05]).sort((p, q) => p[0] - q[0]);
    // Rails at every edge that a man could step off, open where a ladder comes or goes.
    const e = .03, side = near + (near === x0 ? e : -e), sb = l.out === -1, i0 = sb ? y1 - e : y0 + e, o0 = sb ? y0 + e : y1 - e /* the free edge, and the one at the plating */; if (!l.open) rail(g, [[side, i0], [far + (far === x0 ? e : -e), i0], [far + (far === x0 ? e : -e), o0]], l.z);
    let at = y0 + e; for (const [p, q] of [...on, [y1 - e, y1]]) { if (p - at > .12) rail(g, [[side, at], [side, p]], l.z); at = Math.max(at, q); }
    if (l.legs) { rail(g, [[x0 + e, y1 - e], [x1 - e, y1 - e]], l.z); g.mat('machPlate'); for (const x of [x0 + .05, x1 - .05]) for (const y of [y0 + .05, y1 - .10]) g.box([x - .035, y - .035, l.legs + .002], [x + .035, y + .035, l.z - .05], {step: .6}); continue; }
    // Bracketed from the plating: a bar under each end and a knee below it.
    g.mat('machPlate'); for (const x of [x0 + .06, (x0 + x1) / 2, x1 - .06]) { g.box([x - .006, y0, l.z - .20], [x + .006, sb ? y1 : l.wall, l.z - .112], {step: .5}); if (sb) g.box([x - .006, l.wall, l.z - .20], [x + .006, y0, l.z - .112], {step: .5}); g.at(place(x, 0, 0), () => { const ring = [[l.wall, l.z - .20], [l.wall, l.z - .95], [sb ? y1 - .15 : y0 + .15, l.z - .20]]; if (!sb) ring.reverse(); for (const k of [-1, 1]) g.fill(ring, ([y, z]) => [k * .006, y, z], {step: .5, flip: k < 0}); }); }
  }
}

// The casing over the turbine room, up through the base of the after funnel. The
// same witness: "similar" ladders there. From E, above the change-over valves, to the
// boat deck; how one came to E from the room below is not known, and is left out.
// They stand to starboard: the forward corner to port is taken by the round stair of the
// engineers, from C to the boat deck, and the main section of the class shows the steam
// pipe of the emergency dynamos going up on that side too.
const TX = [78.1, 79.2] /* .1 abaft the light and air trunk, for the man on them */, TW = {E: 3.057, D: 3.057, C: 3.057, B: 3.057, A: 2.357, boat: 3.057}, TD = Object.keys(TW), TZ = d => deckZ(d, 78.75); // half breadths: the deck plans
export const TURBINE = {
  landings: TD.map((d, i) => ({id: d, z: TZ(d), x: i % 2 ? [77.0, TX[0]] : [TX[1], 80.45], y: [1.06, Math.min(TW[d], TW[TD[Math.max(0, i - 1)]]) - .16], wall: TW[TD[Math.max(0, i - 1)]] - .06})),
  flights: TD.slice(1).map((d, i) => [i % 2 ? 1.90 : 1.35, TZ(TD[i]), TZ(d), i % 2 ? 1 : -1])};
export function turbineShaft(s, part) {
  part('ladders', 'Ladders in the turbine casing', 'machPlate', INQUIRY, 'inferred', 'That there were ladders like those of the engine casing is sworn to. Their place, landings and rails are inferred; the way from the turbine room up to E is not known and left out', g => tower(s, g, {id: 'machinery/turbine-casing', x: TX, hand: -1, ...TURBINE}));
  part('casing-lamps', 'Lamps in the turbine casing', 'machPlate', 'No picture known', 'inferred', 'One at each landing', g => { for (const l of TURBINE.landings.slice(0, -1)) bracket(g, mix(...l.x, .5), .06 - TW[l.id], l.z + 2.1, PI / 2, 9); });
}

// A geared block on a trolley that runs on the lower flange of a rail: `z` is the
// under side of that, `low` the bow of its hook.
function block(g, x, y, z, low) {
  g.step = .5; g.mat('machPlate');
  for (const s of [-1, 1]) { g.box([x - .16, y + s * .125, z - .20], [x + .16, y + s * .137, z + .13], {bevel: .003}); g.mat('machSteel'); for (const u of [-.09, .09]) g.at(aim([x + u, y + s * .125, z + .062], [0, -s, 0]), () => g.turn([[0, 0], [.055, 0], [.055, .012], [.045, .016], [.045, .055], [0, .056]], 16)); g.mat('machPlate'); }
  g.mat('machSteel'); bar(g, [x, y - .15, z - .16], [x, y + .15, z - .16], .020, 10); g.tube([[x, y, z - .16], [x, y, z - .30]], .018, 8);
  // Case with its two wheels: the small one lifts, the large one takes the hand chain.
  const c = z - .46; g.mat('machRed'); g.at(aim([x, y - .09, c], [0, 1, 0]), () => g.turn([[0, 0], [.12, 0], [.15, .02], [.15, .16], [.12, .18], [0, .18]], 22)); g.at(aim([x, y + .11, c], [0, 1, 0]), () => { g.turn([[.19, 0], [.205, .004], [.196, .02], [.205, .036], [.19, .04], [.17, .02], [.19, 0]], 28); for (let i = 0; i < 5; i++) { const t = i / 5 * 2 * PI; bar(g, [0, 0, .02], [.18 * Math.cos(t), .18 * Math.sin(t), .02], .012, 6); } }); g.mat('machSteel'); bar(g, [x, y - .11, c], [x, y + .16, c], .022, 10);
  chain(g, [x + .10, y, c - .05], [x + .015, y, low + .38], .020); chain(g, [x - .10, y, c - .05], [x - .10, y, low + .80], .020); for (const u of [-.20, .20]) chain(g, [x + u, y + .13, c], [x + u * .8, y + .13, low + .25], .013);
  g.tube(Array.from({length: 9}, (_, i) => { const t = PI * i / 8; return [x + .16 * Math.cos(t), y + .13, low + .25 - .14 * Math.sin(t)]; }), .006, 6);
  // Hook with its swivel.
  const h = low + .36; g.at(place(x + .015, y, h), () => g.turn([[0, -.12], [.035, -.11], [.045, -.05], [.04, .0], [.02, .02], [0, .02]], 14)); g.tube(Array.from({length: 13}, (_, i) => { const t = PI / 2 - 1.5 * PI * i / 12; return [x + .015 + .075 * Math.cos(t), y, h - .235 + .075 * Math.sin(t) + (i ? 0 : .06)]; }), t => mix(.024, .011, t), 9, {caps: true});
}
// Chain: links in turn flat and on edge.
function chain(g, a, b, wide) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), pitch = wide * 2.6, n = Math.max(1, Math.round(L / pitch)), r = wide * .22;
  for (let i = 0; i < n; i++) { const p = [0, 1, 2].map(k => mix(a[k], b[k], (i + .5) / n)), hi = pitch / 2 + r * .8, w = wide / 2, ring = [[w, hi - w], [0, hi], [-w, hi - w], [-w, -hi + w], [0, -hi], [w, -hi + w], [w, hi - w]]; g.tube(ring.map(([u, v]) => i % 2 ? [p[0] + u, p[1], p[2] + v] : [p[0], p[1] + u, p[2] + v]), r, 4); }
}
