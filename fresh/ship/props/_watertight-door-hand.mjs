// The hand-worked watertight doors of E, F and the orlop: a plate that slides sideways on
// rollers, two racks on it, and one upright shaft with two pinions whose head stands in the
// deck above, where a box spanner turns it. Evidence and sizes: crew/props/watertight-door-hand.md.
//
// Axes: x out of the bulkhead, y to the right as one faces the gear, z up from the sill.
// `hand`: the plate goes to the right (1) or to the left (-1). It is drawn open, as the
// doors stood until the collision.
//
// RMG: the builder's model SLR3033 at Greenwich, 1:4, read at 3.59 mm to the dot; whose
// ship is not known. H1598: Olympic, E, bulkhead K, starboard, the plain after side.
import {works} from '../works.mjs';
import {place} from '../core.mjs';
import {aim} from '../rooms/machinery-kit.mjs';

const PITCH = 1.5 * .0254, M = PITCH / Math.PI, TEETH = 12, R = TEETH * M / 2; // RMG: 37.3 mm over nine teeth, so 1 1/2 in; twelve teeth counted
export const TURN = TEETH * PITCH;             // the plate goes .457 m for a turn of the key
const BOLT = .0205;                            // of a nut, to its corners: beside H1598 .0235 came out a quarter too large
const LAP = .035;                             // the plate laps the opening: under the lugs,
export const tail = out => Math.max(.115, out + .03); // and beyond the shaft (RMG .14), so that the racks stay in mesh when it is shut
export const SX = .135;                        // the shaft, off the face it stands before; `out`: how far outside the opening (RMG .055 to .07)
export const FACE = .05, BARE = .03;           // the door is hung on the face of a partition as cabins.mjs draws it; where only the bulkhead stands, it reaches back to that
const HEAD = .15, LOW = .185, UNDER = .20;     // guides over the opening (H1598: bolts .11 over it); the racks over the sill and under the head (RMG .17 and .20)
const SHAFT = .023, ROLL = .06;                // RMG: 1 3/4 in; rollers .12
const LEVELS = [.30, .72, 1.13, 1.53, 1.92];   // H1598: lugs .41 apart; the lowest, out of the picture there, carried on
export const KEY = {long: 1.0, up: .35, sunk: -.018, neck: .044, clear: .003}; // the box spanner; its foot in the clips; head of the square and its foot in the socket; the spanner off the deck: inferred
export const travel = w => w + LAP + .005;
export const turns = w => travel(w) / TURN;
export const SECS = 45;                        // two turns, and the key to fetch: the time flood/openings.mjs gives them

// Options: clear opening w by h; hand; plate 'cast' or 'steel'; rise: the deck above over the
// sill; kx, ky: where the key hangs; lie: the way its wall looks, degrees; arm: half the length of its cross handle.
const made = new Map();
export function train(o) {
  const name = JSON.stringify([o.w, o.h, o.out, o.hand, o.rise, o.kx, o.ky]); if (made.has(name)) return made.get(name);
  const {w, h, hand: s, rise} = o, T = travel(w), N = turns(w), Y = s * (w / 2 + o.out), go = [SX - o.kx, Y - o.ky, KEY.clear - KEY.up], far = Math.hypot(...go);
  const rack = {teeth: TEETH, module: M, toward: [-1, 0, 0], width: .05}, from = 0, to = s * N;
  const W = works({
    driver: {part: 'key', reads: 'plate', unit: 'turns', from, to, secs: SECS, set: {carry: far}, by: 'the box spanner, from the deck above'},
    drives: {door: {part: 'foot', reads: 'plate', unit: 'turns', from, to, secs: SECS, without: ['square'], by: 'a spanner on the hexagon of the shaft, at the door'}},
    parts: {
      plate: {slide: [0, s, 0], limits: [-T, 0]},
      shaft: {turn: [0, 0, 1], at: [SX, Y, h - UNDER]},
      foot: {turn: [0, 0, 1], at: [SX, Y, LOW]},
      wheel1: {turn: [1, 0, 0], at: [.051, s * (T - w * .33), .012 + ROLL], on: 'plate'},
      wheel2: {turn: [1, 0, 0], at: [.051, s * (T + w * .33), .012 + ROLL], on: 'plate'},
      carry: {slide: go.map(v => v / far), hidden: true},
      key: {turn: [0, 0, 1], at: [o.kx, o.ky, rise + KEY.up], on: 'carry'},
    },
    links: [
      {name: 'square', clutch: ['key', 'shaft']},
      {name: 'upper', rack: ['shaft', 'plate'], ...rack},
      {name: 'lower', rack: ['foot', 'plate'], ...rack},
      // Rolling on the track: a roller to the right turns clockwise as one faces it.
      ...[1, 2].map(i => ({name: `roll${i}`, rope: [`wheel${i}`, 'plate'], radius: ROLL, winds: -s})),
    ],
    ends: {plate: [0, -T, .001]}, turns: {key: [N, .001]},
    touch: [
      ['shaft', 'frame', 'its bearing on the guide', {at: [SX, Y, h + .11], r: .07}],
      ['foot', 'frame', 'its bearing at the foot', {at: [SX, Y, .03], r: .07}],
      ['foot', 'shaft', 'one shaft, drawn in two lengths'],
      ['key', 'shaft', 'the box of the key on the square of the shaft', {at: [SX, Y, rise + .01], r: .04}],
      ['wheel1', 'plate', 'on its pin'], ['wheel2', 'plate', 'on its pin'],
    ],
  });
  made.set(name, W); return W;
}

export function drawDoor(g, p) {
  const o = p.with, {w, h, hand: s, rise} = o, J = w / 2, T = travel(w), OUT = o.out, TAIL = tail(OUT), Y = s * (J + OUT), W = p.works, far = o.form === 'far', near = o.form === 'near', steel = o.plate === 'steel';
  const seg = n => near ? Math.round(n * 1.7) : n, PAINT = 'store/gloss-white-cast~1', DARK = 'store/iron-cast', FORGED = 'store/steel-forged', WORN = 'store/steel-worn', OILY = 'store/iron-oily';
  const zs = LEVELS.map(z => z * h / 2.012), hi = h - UNDER, end = 1.5 * w + .05 + TAIL, start = -(J + .12);
  // Boxes with y outward from the middle of the opening, the way the plate opens. `at`: moved so far.
  const box = (a, b, v = .003, more = {}) => g.box([a[0], Math.min(s * a[1], s * b[1]), a[2]], [b[0], Math.max(s * a[1], s * b[1]), b[2]], {bevel: near ? v : v > .004 ? v : 0, step: 9, ...more});
  g.step = far ? 9 : 1;
  if (far) {
    g.mat(PAINT); box([0, start, h], [.06, end, h + HEAD], 0, {skip: '-x-y+y'}); box([0, start, 0], [.06, -J, h], 0, {skip: '-x-z+z-y+y'});
    p.move('plate', () => box([.024, T - J, .016], [.05, T + J + TAIL, h], 0, {skip: '-x-z+z'}));
    g.mat(FORGED); g.tube([[SX, Y, .02], [SX, Y, rise - .05]], SHAFT, 3);
    g.mat(DARK); box([0, start, 0], [.08, end, .05], 0, {skip: '-x-z-y+y'});
    for (const k of ['shaft', 'foot', 'wheel1', 'wheel2', 'key']) p.move(k, () => {});
    return;
  }
  const spin = (x, y, m, n, v = 0) => g.at(place(x, y, 0), () => g.turn(m, seg(n), v ? {crease: v} : {}));
  // A bolt with its hexagon, looking along `dir`.
  const bolt = (x, y, z, r = .012, dir = [1, 0, 0]) => g.at(aim([x, y, z], dir), () => near ? (g.turn([[r, 0], [r, r * .8], [r * .82, r], [r * .5, r]], 6, {crease: 32}), g.turn([[r * .55, r - .001], [r * .55, r * 1.3], [0, r * 1.42]], 10)) : g.turn([[r, 0], [r, r * .9], [0, r * 1.25]], 6, {crease: 32}));
  const rivet = (x, y, z, r = .009) => g.at(aim([x, y, z], [1, 0, 0]), () => g.turn([[r, 0], [r * .75, r * .5], [0, r * .75]], near ? 10 : 5));
  const row = (a, b, pitch) => { const n = Math.max(1, Math.round(Math.abs(b - a) / pitch)); return Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n); };

  // --- the frame, bolted through the bulkhead --------------------------------------------
  g.mat(PAINT);
  const B = BARE - FACE - .002, L = -2 * FACE - .002; // back of the frame, and far end of the lining
  box([B, start, h], [.022, end, h + HEAD]); box([B, start, .012], [.022, -J, h]); box([B, J, .012], [.022, J + .115, h]);
  box([.022, start, h + .08], [.046, end, h + HEAD]); box([.022, start, .012], [.046, -(J + .041), h + .08]);
  box([.046, start, h + .068], [.060, end, h + HEAD]); box([.046, start, .046], [.060, -(J + .041), h + .068]);
  // The lining of the opening, through the bulkhead; its corners are round (H1598).
  for (const q of [-1, 1]) box([L, q * J, 0], [B, q * (J + .016), h + .016], .002); box([L, -J, h], [B, J, h + .016], .002);
  for (const q of [-1, 1]) { const n = near ? 6 : 3, r = .03, P = Array.from({length: n + 1}, (_, i) => { const t = i / n * Math.PI / 2; return [q * (J - r + r * Math.cos(t)), h - r + r * Math.sin(t)]; }), ring = [...P, [q * J, h]];
    g.loft([P.map(([y, z]) => [L, y, z]), P.map(([y, z]) => [.022, y, z])], {flip: q > 0}); for (const [x, f] of [[L, q > 0], [.022, q < 0]]) g.fill(f ? [...ring].reverse() : ring, ([y, z]) => [x, y, z], {step: 9, flip: x < 0 }); }
  g.mat(WORN); box([L, -J, 0], [.022, J, .012], .002);           // the sill, trodden bright
  g.mat(DARK);
  box([.022, start, 0], [.066, end, .012]); box([0, J, 0], [.022, end, .012]); box([0, start, 0], [.022, -J, .012]); box([.066, start, 0], [.080, end, .046]); // track and lip
  for (const y of row(start + .04, end - .04, .114)) if (Math.abs(y - J - OUT) > .055) bolt(.060, s * y, h + .11, BOLT);
  for (const z of row(.10, h - .02, .134)) if (zs.every(q => Math.abs(q - z) > .06)) bolt(.060, -s * (J + .075), z, BOLT);
  for (const y of row(J + .22, end - .05, .20)) bolt(.080, s * y, .026, .009);
  // Five lugs, faced behind to a taper: the edge of the plate runs in under them.
  for (const z of zs) {
    const a = .0425, A = [[.060, -(J + .115)], [.078, -(J + .115)], [.078, -(J + .012)], [.072, -J], [.050, -J], [.0465, -(J + .034)], [.0465, -(J + .041)], [.060, -(J + .041)]], C = A.map(([x, y]) => [x, s * y]), ring = s > 0 ? C : [...C].reverse();
    const l = s > 0 ? 1 : -1; void l; g.loft([z - a, z + a].map(t => ring.map(([x, y]) => [x, y, t])), {closeU: true, creaseCol: ring.map((_, i) => i)}); g.fill(ring, ([x, y]) => [x, y, z + a], {step: 9}); g.fill(ring, ([x, y]) => [x, y, z - a], {step: 9, flip: true});
    for (const q of near ? [-.021, .021] : [0]) bolt(.078, -s * (J + .078), z + q, near ? .012 : .014);
  }
  // The plain side: the ends of the bolts with their nuts round the opening.
  // Each has a collar long enough to reach the bare bulkhead where no partition stands before it.
  // In H1598 the nuts are about .04 across the corners, so of 7/8 in bolts, and painted over with the bulkhead.
  g.mat(PAINT);
  const nut = (y, z) => { g.at(aim([-FACE - BARE, y, z], [-1, 0, 0]), () => g.turn(near ? [[.018, 0], [.018, FACE - BARE + .002], [0, FACE - BARE + .002]] : [[.016, 0], [.016, FACE - BARE + .002]], near ? 9 : 5)); bolt(-2 * FACE - .002, y, z, BOLT, [-1, 0, 0]); };
  for (const y of row(-(J - .05), J - .05, .114)) nut(y, h + .11);
  for (const q of [-1, 1]) for (const z of row(.10, h + .11, .134)) nut(q * (J + .075), z);
  // A sloping plate covers the track where people step through (RMG).
  g.mat(WORN); { const C = [[.081, .046], [.081, .062], [.096, .064], [.19, .010], [.19, 0]], a = Math.min(-s * J, s * J), b = -a; g.loft([a, b].map(y => C.map(([x, z]) => [x, y, z])), {creaseCol: [1, 2, 3], flip: true}); for (const [y, f] of [[a, false], [b, true]]) g.fill([...C, [.081, 0]].reverse(), ([x, z]) => [x, y, z], {step: 9, flip: f}); }
  // Bearings of the shaft: on the upper guide, and its footstep.
  g.mat(DARK); const hub = (z0, z1, r, x) => { spin(SX, Y, [[SHAFT, z0], [r - .004, z0], [r, z0 + .004], [r, z1 - .004], [r - .004, z1], [SHAFT, z1]], 14); g.box([x, Y - .028, z0 + .006], [SX - SHAFT - .004, Y + .028, z1 - .006], {bevel: near ? .003 : 0, step: 9}); for (const q of [-1, 1]) { g.box([x, Y + q * .028, z0 + .01], [x + .012, Y + q * .058, z1 - .01], {step: 9}); bolt(x + .012, Y + q * .044, (z0 + z1) / 2, .010); } };
  hub(h + .078, h + .142, .042, .060); hub(0, .056, .044, .080);

  // --- the plate, drawn open -------------------------------------------------------------
  p.move('plate', () => g.at(place(0, s * T, 0), () => {
    const e0 = -(J + LAP), e1 = J + TAIL, F = .040, rib = (y0, z0, y1, z1, x = .062) => box([F, y0, z0], [x, y1, z1], .006);
    g.mat(PAINT); box([.024, e0, .016], [F, e1, h + .075], .003);
    const b0 = .245, b1 = hi - .06, c = (e0 + e1) / 2, a = -(J - .015);
    if (steel) {
      // Wrought steel (British report: E): flat edge strips and two angles, riveted.
      for (const [y0, y1] of [[a, a + .055], [e1 - .055, e1]]) { box([F, y0, b0], [.048, y1, b1]); for (const z of row(b0 + .04, b1 - .04, .115)) rivet(.048, s * (y0 + y1) / 2, z); }
      for (const z of [b0 + .028, b1 - .028]) { box([F, a + .055, z - .028], [.048, e1 - .055, z + .028]); for (const y of row(a + .10, e1 - .10, .115)) rivet(.048, s * y, z); }
      for (const y of [a + (e1 - a) * .34, a + (e1 - a) * .66]) { box([F, y - .032, b0 + .056], [.049, y + .032, b1 - .056]); box([.049, y - .032, b0 + .056], [.092, y - .023, b1 - .056]); for (const z of row(b0 + .10, b1 - .10, .115)) rivet(.049, s * (y + .010), z); }
    } else {
      // Cast iron, ribbed (British report: F and orlop); two panels by two, as RMG.
      for (const z of [b0, b1 - .018, h - .012]) rib(a, z, e1, z + .018); const m = (b0 + b1) / 2; rib(a, m - .009, e1, m + .009, .070);
      for (const y of [a, c - .010, e1 - .018]) for (const [z0, z1] of [[b0 + .018, m - .009], [m + .009, b1 - .018]]) rib(y, z0, y + (y === c - .010 ? .020 : .018), z1, y === c - .010 ? .070 : .062);
    }
    // Wedges by the after edge, each strip with its bolts (RMG).
    g.mat(DARK); for (const [z0, z1] of [[.36, .48], [.74, .86], [1.14, 1.26], [1.50, 1.62]].map(q => q.map(z => z * h / 2.012))) { box([.062, e1 - .020, z0], [.070, e1, z1]); if (steel) box([.048, e1 - .020, z0], [.062, e1, z1]); for (const t of [.2, .5, .8]) rivet(.070, s * (e1 - .010), z0 + (z1 - z0) * t, .008); }
    // Ears and bolts that hold the racks.
    for (const z of [LOW, hi]) for (const y of row(e0 + .07, e1 - .045, w / 3)) for (const q of [-1, 1]) { box([F, y - .017, z + (q > 0 ? .0255 : -.048)], [.054, y + .017, z + (q > 0 ? .048 : -.0255)]); bolt(.054, s * y, z + q * .037, .008); }
    // The pins of the rollers.
    g.mat(WORN); for (const q of [-1, 1]) g.tube([[F, s * q * w * .33, .012 + ROLL], [.066, s * q * w * .33, .012 + ROLL]], .010, seg(8), {caps: true});
  }));
  // The racks run in the plate's own frame at rest, and are cut by works.mjs.
  const lo = -(J + .020) + T - (J + OUT), up = J + TAIL - .002 + T - (J + OUT), reach = s > 0 ? {from: -up, to: -lo} : {from: lo, to: up};
  for (const link of ['upper', 'lower']) p.move('plate', () => { g.mat(OILY); W.teeth(g, 'plate', {link, ...reach, width: .05, rim: SX - R - M * 1.157 - .040, points: near ? 5 : 2}); });
  for (const [k, q] of [['wheel1', -1], ['wheel2', 1]]) p.move(k, () => { g.mat('store/brass-polished'); g.at(aim([.042, s * (T + q * w * .33), .012 + ROLL], [1, 0, 0]), () => g.turn([[.010, 0], [ROLL - .003, 0], [ROLL, .003], [ROLL, .015], [ROLL - .003, .018], [.044, .018], [.040, .014], [.022, .014], [.019, .018], [.010, .018]], seg(16))); });

  // --- the shaft ---------------------------------------------------------------------------
  const pinion = (part, z) => { g.mat(OILY); const t = W.teeth(g, part, {width: .055, rim: .012, points: near ? 6 : 3}); spin(SX, Y, [[t.inner + .001, z + .0275], [t.inner + .001, z + .024], [SHAFT, z + .024]].reverse(), 12); spin(SX, Y, [[t.inner + .001, z - .024], [SHAFT, z - .024]], 12); spin(SX, Y, [[SHAFT, z + .023], [.040, z + .023], [.040, z + .044], [.036, z + .048], [SHAFT, z + .048]], 14); spin(SX, Y, [[SHAFT, z - .042], [.036, z - .042], [.040, z - .038], [.040, z - .023], [SHAFT, z - .023]], 14); };
  const BOSS = h * .50, top = rise - KEY.sunk, neck = rise - KEY.neck;
  p.move('foot', () => { pinion('foot', LOW); g.mat(FORGED); g.tube([[SX, Y, .012], [SX, Y, BOSS]], SHAFT, seg(10), {caps: true}); spin(SX, Y, [[SHAFT, BOSS - .035], [.032, BOSS - .035], [.032, BOSS - .028], [SHAFT, BOSS - .028]], 12); g.mat(WORN); g.at(place(SX, Y, 0), () => g.turn([[SHAFT, BOSS - .028], [.034, BOSS - .028], [.034, BOSS + .028], [SHAFT, BOSS + .028]], 6, {crease: 32})); });
  p.move('shaft', () => {
    pinion('shaft', hi); g.mat(FORGED); g.tube([[SX, Y, BOSS], [SX, Y, neck]], SHAFT, seg(10), {caps: true});
    const c = h + .22; spin(SX, Y, [[SHAFT, c], [.034, c], [.037, c + .004], [.037, c + .046], [.034, c + .050], [.034, c + .058], [.037, c + .062], [.037, c + .104], [.034, c + .108], [SHAFT, c + .108]], 14); // the muff that joins the length through the deck
    g.mat(WORN); g.box([SX - .014, Y - .014, neck - .002], [SX + .014, Y + .014, top], {bevel: near ? .002 : 0, step: 9});
  });
  // The box spanner, in its clips on the deck above.
  p.move('key', () => {
    const z = rise + KEY.up, t = z + KEY.long; g.mat(FORGED);
    g.at(place(o.kx, o.ky, 0, o.lie * Math.PI / 180), () => {
      for (let i = 0; i < 4; i++) g.at(place(0, 0, 0, i * Math.PI / 2), () => g.box([.0145, -.0215, z], [.0215, .0145, z + .062], {bevel: near ? .0015 : 0, step: 9}));
      g.turn([[0, z + .062], [.0275, z + .062], [.0275, z + .074], [.0155, z + .092], [.0155, t - .03], [.023, t - .022], [.023, t + .022], [0, t + .026]], seg(12));
      g.tube([[0, -o.arm, t], [0, -.02, t], [0, .02, t], [0, o.arm, t]], .012, seg(9), {caps: true});
    });
  });
}
