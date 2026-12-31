// The drop doors of the tank top, Harland and Wolff's own pattern, for every
// breadth of opening. The works of an object cannot change with an option, so
// each size has a short file of its own that calls `door()`.
// Sizes and evidence: crew/props/watertight-door.md.
//
// Axes: x out of the bulkhead, y to the right as one faces the gear, z up from
// the sill. It is drawn as it stood until the collision: raised.
//
// Places on the bulkhead are from H1471 (Olympic), to about .02 m: what lies flat
// on it is read by the plane of the opening. What stands off it depends on the
// lens, which is not known: to about .05 m. Forms: H1471, H1487 and Fig. 21.
import {works} from '../works.mjs';
import {place} from '../core.mjs';
import {aim, alongY} from '../rooms/machinery-kit.mjs';

const PITCH = 2 * .0254, M = PITCH / Math.PI, RAD = Math.PI / 180, TAU = 2 * Math.PI; // 2 in: 41 to 42 teeth in the height of the plate, counted in three pictures
const PINION = 12, WHEEL = 20, WORM_R = .05;                   // teeth: Fig. 21, by the angle between them, 12 to 13 and 19 to 22
const SX = .30, SZ = 2.15, UX = SX - WHEEL * M / 2 - WORM_R;   // the shaft across the door, and the upright one behind its wheel
const U = .23;                                                // the upright shaft, worm and wheel, from the jamb: H1471, by the plane of the bulkhead
const LOW = 1.06, BEVEL = {teeth: [20, 20], module: .0064};   // the square for the crank; bevels: pitch about 20 mm in Fig. 21, one to one inferred. In H1471 they look wider, .10, but would cut the bulkhead here
const TRIP = .025;                                            // how far the rod is lifted: "a very small amount" (Wilding q20450), inferred
const SECS = 28, FREE = .53, HELD = [[0, 0], [.25, 1], [SECS - .5, 1], [SECS, 0]]; // Wilding q20442; report: 25 to 30 s
const TAPER = 1 / 16, STEP = .005;                            // wedges: 1 in 16, each pair 5 mm further out than the one below it, or they could not pass

// w, h: clear opening. hand: the gear stands to the right (1) or left (-1).
// tank: tank top below the sill. rods: 'one' | 'two' | 'low'.
// inward: the float hangs on the side of the door (Fig. 21), else outside (H1487).
// room: height over the sill that is free, where a deck or pipe is too low for
//   the cylinder of the photographs. Two rods then take hold lower on the plate.
// bare: no room beside the door for wheel, clutch, lever, magnet and float.
//   Where they stood is not known, so they are left out: UNRESOLVED.
// bell: its place, y from the jamb on the side of the gear; else beyond the other jamb.
// why: what stands in the way over the door, for the note.
export function door({name, w, h, hand = -1, tank = .762, rods = 'one', inward = hand < 0, clean = false, room, bare = false, bell = -w - .33, why = 'the deck is too low', where, more = {}}) {
  const J = w / 2, s = hand, LIFT = h + .04, K = h / 2.038;
  const END = rods === 'low' && room ? Math.min(2.30, room - .02 - LIFT) : 2.30, LG = Math.min(2.15, END - .09), CX = room && rods === 'two' ? .150 : .125; // top of the rack and of the cylinders in the plate; how far the rods stand off
  const SEAT = rods === 'one' ? END + .085 : room && rods === 'two' ? room - 2 * LIFT - .26 : h + .049, CY = rods === 'one' ? 2.45 + LIFT : SEAT + LIFT + .10, CTOP = CY + LIFT + (room ? .14 : .22); // where the rod takes hold of the plate, foot and head of the cylinder
  const at = (x, y, z) => [x, s * (J + y), z];                  // y from the jamb on the side of the gear
  const PIVOT = at(SX, .50, 2.225), PIN = at(SX, 1.06, 2.095), PRESS = at(SX, .50, SZ);
  const HAND = at(.16, .985, 1.485), HORN = at(SX, 1.06, 1.485);
  const d = inward ? -1 : 1, ARM = at(SX, 1.06 - .07 * d, .75), ARMROD = at(SX, 1.06, .733), ARMEND = at(SX, 1.06 + .35 * d, .648), FLOATPIN = at(SX, 1.06 + .35 * d, .521 - tank);
  const TURNS = LIFT / (PINION * PITCH) * WHEEL, tilt = Math.asin(TRIP / .14) / RAD;
  const falls = {part: 'plate', unit: 'metres', from: 0, to: -LIFT, law: {travel: LIFT, secs: SECS, free: FREE}}, off = ['clutch', 'worm', 'bevels'];
  const drive = bare ? works({
    driver: {...falls, by: 'let go from the bridge: its own weight, held back by the cataract'},
    drives: {fall: {...falls, by: 'let go from the bridge: its own weight, held back by the cataract'}, raise: {part: 'plate', unit: 'metres', from: -LIFT, to: 0, after: 'fall', secs: 200, by: 'by hand; the gear for it is not known here, the time is a guess'}},
    parts: {plate: {slide: [0, 0, 1], limits: [-LIFT, 0]}, shaft: {turn: [0, 1, 0], at: [SX, 0, SZ]}},
    links: [{name: 'teeth', rack: ['shaft', 'plate'], teeth: PINION, module: M, toward: [-1, 0, 0], width: .105}],
    ends: {plate: [0, -LIFT, .01]}, turns: {shaft: [LIFT / (PINION * PITCH), .02]},
    touch: [['shaft', 'frame', 'its bearings'], ...glands()],
  }) : works({
    driver: {part: 'crank', reads: 'plate', unit: 'turns', from: 0, to: -TURNS, rest: 0, secs: 200, by: 'two men at the handle; the time is a guess'},
    drives: {
      fall: {...falls, without: [...off, 'byhand', 'byfloat'], also: {pull: HELD.map(([t, k]) => [t, k * TRIP])}, by: 'let go from the bridge: its own weight, held back by the cataract'},
      raise: {part: 'crank', reads: 'plate', unit: 'turns', from: 0, to: TURNS, after: 'fall', secs: 200, by: 'two men at the handle; the time is a guess'},
      hand: {...falls, without: [...off, 'byfloat'], also: {hand: HELD.map(([t, k]) => [t, k * tilt])}, by: 'let go by the hand lever beside the door'},
      float: {...falls, without: [...off, 'byhand'], also: {water: [[0, .41], [1, .56], [SECS, .60]]}, by: 'let go by the float, with water .46 to .61 over the tank top'},
    },
    parts: {
      plate: {slide: [0, 0, 1], limits: [-LIFT, 0]},
      shaft: {turn: [0, 1, 0], at: [SX, 0, SZ]},
      wheel: {turn: [0, 1, 0], at: at(SX, U, SZ)},
      worm: {turn: [0, 0, 1], at: at(UX, U, 1.5)},
      crank: {turn: [1, 0, 0], at: at(.2, U, LOW)},
      lever: {turn: [s, 0, 0], at: PIVOT, limits: [0, 4]},
      press: {slide: [0, s, 0]},
      pull: {slide: [0, 0, 1]},
      hand: {turn: [0, -1, 0], at: HAND, limits: [0, 15]},
      arm: {turn: [d * s, 0, 0], at: ARM, limits: [0, 26]},
      float: {slide: [0, 0, 1]},
      floatrod: {rod: [['float', FLOATPIN], ['arm', ARMEND]]},
      water: {slide: [0, 0, 1], hidden: true},
    },
    links: [
      {name: 'bevels', gear: ['crank', 'worm'], ...BEVEL, width: .018},
      {name: 'worm', worm: ['worm', 'wheel'], teeth: WHEEL, module: M, radius: WORM_R, starts: 1, hand: 'right', width: .06},
      {name: 'clutch', clutch: ['wheel', 'shaft']},
      {name: 'teeth', rack: ['shaft', 'plate'], teeth: PINION, module: M, toward: [-1, 0, 0], width: .105},
      {name: 'weight', lever: ['lever', 'pull'], pin: PIN},
      {name: 'lets go', lever: ['lever', 'press'], pin: PRESS},
      {name: 'byhand', lever: ['hand', 'pull'], pin: HORN},
      {name: 'byfloat', lever: ['arm', 'pull'], pin: ARMROD},
      {name: 'hangs', rod: ['float', 'arm'], pins: [FLOATPIN, ARMEND]}, // pinned at both ends, for the end of the arm swings .02 aside
      {name: 'swims', float: ['water', 'float'], low: .41, high: .56},
    ],
    ends: {plate: [0, -LIFT, .01]}, turns: {shaft: [LIFT / (PINION * PITCH), .02]},
    touch: [
      ['wheel', 'shaft', 'turns loose on it', {at: at(SX, .30, SZ), r: .16}], ['shaft', 'frame', 'its bearings'], ['press', 'shaft', 'slides on its end', {at: at(SX, .41, SZ), r: .07}],
      ['press', 'wheel', 'the plate that holds the discs together', {at: at(SX, .41, SZ), r: .19}], ['press', 'lever', 'the set screw bears on it', {at: at(SX, .465, SZ), r: .04}],
      ...[1.92, 2.83, 1.215].map(z => ['worm', 'frame', 'its bearings', {at: at(UX, U, z), r: .06}]), ['crank', 'frame', 'its bearing', {at: at(.235, U, LOW), r: .06}],
      ['lever', 'frame', 'its pin', {at: PIVOT, r: .07}], ['lever', 'pull', 'the pin of the slotted link', {at: PIN, r: .05}],
      ['hand', 'frame', 'its pin', {at: at(.16, 1.0, 1.485), r: .06}], ['hand', 'pull', 'the horn under the collar', {at: HORN, r: .05}],
      ['arm', 'frame', 'its pin', {at: ARM, r: .05}], ['arm', 'pull', 'the arm under the collar', {at: ARMROD, r: .06}], ['arm', 'floatrod', 'the pin of the float rod', {at: ARMEND, r: .05, on: 'arm'}], ['float', 'floatrod', 'the pin on the float', {at: FLOATPIN, r: .05, on: 'float'}],
      ['pull', 'frame', 'the plunger of the magnet', {at: at(SX, 1.06, 2.35), r: .06}], ['pull', 'frame', 'its guide', {at: at(SX, 1.06, .665), r: .03}], ['float', 'frame', 'it rests and is guided on its stand', {at: at(SX, 1.06 + .35 * d, .15 - tank), r: .09}],
      ...glands(),
    ],
  });
  function ys() { return rods === 'one' ? [0] : [-.19 * w, .19 * w]; }
  function glands() { return ys().flatMap(y => rods === 'low' ? [['plate', 'frame', 'the rod in its gland', {at: [CX, y, LG + LIFT], r: .09, on: 'plate'}]] : [['plate', 'frame', 'the rod in its gland', {at: [CX, y, CY], r: .06}]]); }

  const paint = clean ? 'store/gloss-white-cast~1' : 'store/grey-paint-cast~1'; // the sooted white of the store is clouded all over, so the stokeholds take its plain machine grey, inferred; plain: in H1471 and H1487 the castings are of one even tone. Dirt is drawn where it lies
  return {
    name, label: 'Watertight door', mount: 'wall', up: tank + .36, budget: 18000, wear: 1, material: paint, works: drive,
    evidence: 'Harland and Wolff photographs H1471 and H1487 (Olympic); The Shipbuilder 1911, Fig. 21; British inquiry q20427 to 20456, Wilding', status: rods === 'low' || room ? 'inferred' : 'sister', ship: 'Olympic',
    note: `Clear opening ${w} by ${h} m, measured.${where ? ' ' + where : ''} ${rods === 'low' ? 'INFERRED: the deck is too low for cylinders over the door, so they stand in the plate, as in the patent of 1913, later than the ship.' : room ? `INFERRED: ${why} for the single cylinder of the photographs, so two stand lower and hold the plate lower down.` : 'The cylinders over the door are out of the photographs: length and seat inferred.'}${bare ? ' UNRESOLVED: no room beside it for wheel, clutch, lever, magnet and float; where they stood is not known, so they are left out.' : ''} Wedges and discs inferred from their description. Worked: ${bare ? 'B for the next way' : 'G and H at the crank, B for the next way'}.`,
    options: {form: 'plain', guards: true, cut: false, rise: 4.2, crank: 'stowed'}, look: [.2, s * (J + .1), 1.75],
    forms: {near: {with: {form: 'near'}, at: 2, budget: 54000}, far: {with: {form: 'far'}, at: 8, budget: 3600}},
    ...(bare ? {} : {joints: {magnet: at(.2, 1.08, 3.0), upper: at(UX, U, 4.2)}}),
    ...more,
    draw: (g, p) => draw(g, p, {w, h, J, s, d, K, LIFT, END, LG, CX, SEAT, CY, CTOP, room, bare, tank, rods, at, belly: bell, ys: ys(), drive, paint, clean, PIVOT, PIN, HAND, ARM, ARMROD, ARMEND, FLOATPIN}),
  };
}

function draw(g, p, o) {
  const {h, J, s, d, K, LIFT, END, LG, CX, SEAT, CY, CTOP, room, bare, tank, rods, at, belly, ys, drive, paint, clean, PIVOT, PIN, HAND, ARM, ARMROD, ARMEND, FLOATPIN} = o;
  const far = p.with.form === 'far', near = p.with.form === 'near', guards = p.with.guards && !p.with.cut, seg = n => far ? Math.max(6, Math.round(n / 2.2)) : near ? Math.max(16, Math.round(n * 1.55)) : n; // near: no round thing shows its corners from .3 m
  const STEEL = 'store/steel-forged', BRIGHT = 'store/steel-worn', IRON = 'store/iron-cast', OILY = 'store/iron-oily', DIRT = clean ? 'store/iron-oily' : 'store/coal-dust';
  const HID = far || guards && !near, P = near ? 3 : 2; // wheel and worm stand behind their cover; from 2 m on their teeth are not seen
  g.step = far ? 9 : 1;
  // Boxes and bars with y from the jamb on the side of the gear, or (`mid`) from the middle.
  const span = (a, b, y) => [[a[0], Math.min(y(a[1]), y(b[1])), a[2]], [b[0], Math.max(y(a[1]), y(b[1])), b[2]]], edge = v => near || !far && v >= .007 ? {bevel: v} : {}; // from 2 m on an edge of 4 mm is under two pixels
  const box = (a, b, v = .004) => { const [q, r] = span(a, b, y => s * (J + y)); g.box(q, r, edge(v)); }, mid = (a, b, v = .004) => { const [q, r] = span(a, b, y => y); g.box(q, r, edge(v)); };
  const bar = (a, b, r, n = 10) => g.tube(!near && Math.hypot(...a.map((v, i) => v - b[i])) < .8 ? [a, b] : [0, .5, 1].map(t => a.map((v, i) => v + (b[i] - v) * t)), r, far ? 4 : seg(n), {caps: !far});
  const drum = (m, r, a, b, n = 24, v = .004) => g.at(m, () => g.turn(far ? [[0, a], [r, a], [r, b], [0, b]] : [[0, a], [r - v, a], [r, a + v], [r, b - v], [r - v, b], [0, b]], seg(n)));
  // A wide disc has flat ends whose figure runs straight across, not in a whirl.
  const disc = (m, r, a, b, n, v = .006) => g.at(m, () => { if (far) v = 0; const k = seg(n), ring = Array.from({length: k}, (_, i) => [(r - v) * Math.cos(i / k * TAU), (r - v) * Math.sin(i / k * TAU)]); g.turn(v ? [[r - v, a], [r - v * .3, a + v * .3], [r, a + v], [r, b - v], [r - v * .3, b - v * .3], [r - v, b]] : [[r, a], [r, b]], k); g.fill(ring, ([x, y]) => [x, y, b], {step: 9}); g.fill(ring, ([x, y]) => [x, y, a], {step: 9, flip: true}); });
  const along = (y, x = SX, z = SZ) => alongY(x, 0, z), Y = y => s * (J + y), pair = (a, b) => [Math.min(Y(a), Y(b)), Math.max(Y(a), Y(b))];
  const spool = (r, a, b, n, v, x = SX, z = SZ) => { const [q, t] = pair(a, b); drum(along(0, x, z), r, q, t, n, v); };
  // A nut with rounded top on the end of its bolt, looking out of the bulkhead. Near: the end of the bolt is round, and so is the washer.
  const bolt = (x, y, z, r = .017) => { if (far) return; g.at(aim([x, y, z], [1, 0, 0]), () => {
    if (!near) return g.turn([[r, 0], [r, r * .85], [r * .5, r * 1.1], [0, r * 1.45]], 6, {crease: 32});
    g.turn([[r * 1.12, 0], [r * 1.12, .0015], [r * 1.05, .0025], [r * .8, .0025]], 20); g.turn([[r, .002], [r, r * .8], [r * .84, r], [r * .4, r]], 6, {crease: 32}); g.turn([[r * .48, r - .001], [r * .48, r * 1.38], [r * .36, r * 1.5], [0, r * 1.55]], 12);
  }); };
  // The outline drawn in by v all round.
  const inset = (R, v) => R.map((p, i) => { const q = R[(i + R.length - 1) % R.length], r = R[(i + 1) % R.length], n = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }, a = n(q, p), b = n(p, r), k = v / Math.max(.4, 1 + a[0] * b[0] + a[1] * b[1]); return [p[0] + (a[0] + b[0]) * k, p[1] + (a[1] + b[1]) * k]; });
  // A slab with a given outline: `ring` in two directions, drawn between a and b of the third. `v`: its edges taken off, in the near form.
  const slab = (ring, lift, a, b, v = 0) => {
    const area = ring.reduce((t, q, i) => { const r = ring[(i + 1) % ring.length]; return t + q[0] * r[1] - r[0] * q[1]; }, 0), R = area < 0 ? [...ring].reverse() : ring, e = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(([u, v, t]) => lift(u, v, t).map((c, i) => c - lift(0, 0, 0)[i]));
    const right = e[0][0] * (e[1][1] * e[2][2] - e[1][2] * e[2][1]) - e[0][1] * (e[1][0] * e[2][2] - e[1][2] * e[2][0]) + e[0][2] * (e[1][0] * e[2][1] - e[1][1] * e[2][0]) > 0;
    if (!near) v = 0; const S = v ? inset(R, v) : R, sharp = R.map((_, i) => i).filter(i => { const q = R[(i + R.length - 1) % R.length], p = R[i], r = R[(i + 1) % R.length], a = Math.atan2(p[1] - q[1], p[0] - q[0]), b = Math.atan2(r[1] - p[1], r[0] - p[0]); return !near || Math.cos(b - a) < .85; }); // round runs stay smooth
    g.fill(S, ([u, w]) => lift(u, w, b), {flip: !right}); g.fill(S, ([u, w]) => lift(u, w, a), {flip: right});
    g.loft((v ? [[S, a], [R, a + v], [R, b - v], [S, b]] : [[R, a], [R, b]]).map(([Q, t]) => Q.map(([u, w]) => lift(u, w, t))), {closeU: true, flip: !right, creaseRow: v ? [1, 2] : [], creaseCol: sharp});
  };
  const flat = (ring, a, b, v = 0) => slab(ring, (u, w, t) => [t, s * (J + u), w], a, b, v);        // outline (y from the jamb, z), thickness along x
  const arc = (cy, cz, r, a, b, n) => Array.from({length: n + 1}, (_, i) => { const t = (a + (b - a) * i / n) * RAD; return [cy + r * Math.cos(t), cz + r * Math.sin(t)]; });
  // A cast plate on the bulkhead with round corners and a raised rim, as under every bearing in H1471.
  const pad = (y0, z0, y1, z1, t, nuts, r = .024) => {
    const n = near ? 8 : 2, ring = (e, r) => [...arc(y1 - e - r, z1 - e - r, r, 0, 90, n), ...arc(y0 + e + r, z1 - e - r, r, 90, 180, n), ...arc(y0 + e + r, z0 + e + r, r, 180, 270, n), ...arc(y1 - e - r, z0 + e + r, r, 270, 360, n)];
    if (far) return box([0, y0, z0], [t, y1, z1]); flat(ring(0, r), 0, near ? t : t + .006); if (near) flat(ring(.012, r - .008), t - .001, t + .006); for (const [y, z, q = .015] of nuts) bolt(t + .006, Y(y), z, q);
  };
  // Part of a hoop round the shaft, from -to to +to degrees off the front.
  const hoop = (r0, r1, y0, y1, to, n = 20) => { const [a, b] = pair(y0, y1), k = seg(n), q = Array.from({length: k + 1}, (_, i) => (-to + 2 * to * i / k) * RAD), P = (r, t, y) => [SX + r * Math.cos(t), y, SZ + r * Math.sin(t)]; g.loft(q.map(t => [P(r0, t, a), P(r1, t, a), P(r1, t, b), P(r0, t, b)]), {closeU: true, creaseCol: [0, 1, 2, 3]}); for (const [t, f] of [[q[0], 1], [q[k], -1]]) { const c = [P(r0, t, a), P(r1, t, a), P(r1, t, b), P(r0, t, b)], n = [Math.sin(t) * f, 0, -Math.cos(t) * f], v = c.map(p => g.vertex(p, n, [0, 0])); if (f < 0) { g.tri(v[0], v[1], v[2]); g.tri(v[0], v[2], v[3]); } else { g.tri(v[0], v[2], v[1]); g.tri(v[0], v[3], v[2]); } } };
  const levels = [.02, .43, .84, 1.24, 1.64, 2.0].map(z => z * K), front = i => .115 + STEP * i;

  // --- the frame, one heavy casting, bolted to the bulkhead ---------------------
  g.mat(paint);
  const TOP = 3.74, LIP = .038, OUT = .12, NUT = .083; // H1471: rim round the opening .04 wide; edge of the flange; line of the nuts
  if (far) mid([0, -J - OUT, -.105], [.06, J + OUT, -.04]);
  else {
    // The foot: flange with round corners, and the strip with its row of bolts.
    const r = .035, n = near ? 10 : 3; slab([[-J - OUT, -.038], ...arc(-J - OUT + r, -.105 + r, r, 180, 270, n), ...arc(J + OUT - r, -.105 + r, r, 270, 360, n), [J + OUT, -.038]], (y, z, t) => [t, y, z], 0, .024);
    mid([.02, -J - .055, -.092], [.066, J + .055, -.042], .007);
    const k = J > .55 ? 11 : 7; for (let i = 0; i < k; i++) bolt(.066, (i - (k - 1) / 2) * 2 * J / k, -.066, .021); // counted: H1471 7, Fig. 21 11
  }
  // The rim round the opening on which the plate seats, round at all four corners.
  const R = .10, n4 = near ? 14 : 4;
  for (const q of [-1, 1]) mid([0, q * J, far ? 0 : R - .008], [.045, q * (J + LIP), far ? h : h - R + .008], .007); // their ends run into the corners, or a seam shows
  for (const [a, b] of [[-LIP, 0], [h, h + LIP]]) mid([0, far ? -J : -J + R - .008, a], [.045, far ? J : J - R + .008, b], .007);
  if (!far) for (const q of [-1, 1]) for (const [z, u] of [[R, -1], [h - R, 1]]) {
    const P = (r, i) => { const t = i / n4 * Math.PI / 2; return [q * (J - R + r * Math.cos(t)), z + u * r * Math.sin(t)]; }, form = near ? [[0, R], [.038, R], [.045, R + .007], [.045, R + LIP - .007], [.038, R + LIP], [0, R + LIP]] : [[0, R], [.043, R], [.045, R + LIP], [0, R + LIP]], rows = Array.from({length: n4 + 1}, (_, i) => form.map(([x, r]) => [x, ...P(r, i)]));
    g.loft(rows, {flip: q * u < 0, creaseCol: near ? [1, 2, 3, 4] : [1, 2]});
  }
  for (const q of [-1, 1]) {
    const side = (a, b, v) => { const y = t => q * (J + t); const [m, n] = span(a, b, y); g.box(m, n, edge(v ?? .004)); }, y = t => q * (J + t);
    // Flange, body of the guide, and the strip that holds the plate in.
    side([0, far ? LIP : .058, -.04], [.024, OUT, TOP], .006); side([.024, .062, -.04], [.10, .104, TOP - .01], .008); if (!far) side([.082, .037, -.03], [.10, .064, TOP - .01], .003);
    // Between rim and guide lies the way of the plate: there the dirt stays.
    if (!far) { g.mat(DIRT); side([.0, LIP - .002, -.04], [.012, .060, TOP - .02]); g.mat(paint); }
    if (!far) {
      // A round rib runs up the line of the nuts, and swells to a boss under each.
      const k = near ? 12 : 4; g.loft([-.036, TOP - .014].map(z => Array.from({length: k + 1}, (_, i) => { const t = Math.PI * i / k; return [.099 + .015 * Math.sin(t), y(NUT - .017 * Math.cos(t)), z]; })), {flip: q < 0});
      const boss = z => { g.at(aim([.073, y(NUT), z], [1, 0, 0]), () => g.turn(near ? [[.035, 0], [.035, .036], [.0335, .0395], [.031, .0415], [.020, .0425]] : [[.035, 0], [.035, .037], [.020, .0425]], near ? 24 : 7)); bolt(.115, y(NUT), z, .0235); };
      for (let i = 0; i < 5; i++) for (const t of [1 / 3, 2 / 3]) boss(levels[i] + (levels[i + 1] - levels[i]) * t);
      for (const z of [2.75, 3.05, 3.68]) boss(z);
      // Six lugs a side, round about their nut, faced behind to a taper.
      levels.forEach((z, i) => {
        const f = front(i), a = .038, e = near ? .150 : .156, c = [[f - a * TAPER, z - a], [e, z - a], [e, z + a], [f + a * TAPER, z + a]], round = i < 5 ? arc(NUT, z, a, -90, 90, near ? 14 : 5) : [[.064, z - a], [.064, z + a]];
        slab(c, (x, v, t) => [x, y(t), v], -.02, .064);
        if (near) slab([[-.02, z - a], ...round, [-.02, z + a]], (v, w, t) => [t, y(v), w], f + .0045, .156, .003); // the face is one piece, its edge taken off all round
        if (i < 5) { slab([[.062, z - a], ...round, [.062, z + a]], (v, w, t) => [t, y(v), w], .06, e); bolt(.156, y(NUT), z, .0235); }
      });
      // The ear beside the guide with its window: the edge swings out, a block stands across it.
      const E = (r, a, b) => slab(r, (v, z, t) => [t, y(v), z], a, b);
      E([[.10, 3.02], [.122, 3.02], [.128, 2.93], [.148, 2.85], [.172, 2.77], [.182, 2.68], [.182, 2.59], [.10, 2.59]], 0, .03);
      E([[.158, 2.59], [.182, 2.59], [.180, 2.52], [.166, 2.46], [.140, 2.41], [.122, 2.36], [.10, 2.36], [.10, 2.46], [.142, 2.49]], 0, .03);
      side([.024, .10, 2.59], [.10, .182, 2.665], .009); bolt(.006, y(.129), 2.545, .019);
    }
    else { // far: the same row of bosses and lugs, each a stub with its nut in one
      const stub = (x0, x1, z, r) => g.at(aim([x0, y(NUT), z], [1, 0, 0]), () => g.turn([[r, 0], [r, (x1 - x0) * .6], [0, x1 - x0]], 5));
      levels.forEach((z, i) => { side([front(i), -.02, z - .038], [.156, .118, z + .038]); if (i < 5) { stub(.155, .19, z, .023); for (const t of [1 / 3, 2 / 3]) stub(.098, .15, z + (levels[i + 1] - z) * t, .033); } });
      for (const z of [2.75, 3.05, 3.68]) stub(.098, .15, z, .033);
      slab([[.10, 3.02], [.122, 3.02], [.148, 2.85], [.182, 2.68], [.180, 2.52], [.122, 2.36], [.10, 2.36]], (v, z, t) => [t, y(v), z], 0, .03);
    }
    // Bearing of the shaft: a casting between two bolts, with a web out to the boss.
    const gear = q === s, r = gear ? .078 : .073, [a, b] = (gear ? [.022, .148] : [-.006, .096]).map(v => y(v)).sort((m, n) => m - n);
    if (far) side([.10, .04, 1.96], [.30, .11, 2.34]);
    else {
      const pt = [[.10, 1.955], [.156, 1.955], [.170, 1.965], [.172, 2.03], [.225, 2.075], [.30, 2.10], [.30, 2.20], [.225, 2.225], [.176, 2.262], [.170, 2.335], [.156, 2.345], [.10, 2.345]];
      slab(pt, (x, z, t) => [x, y(t), z], .040, .118, .004); bolt(.171, y(.080), 1.995, .0235); bolt(.171, y(.080), 2.302, .0235);
    }
    g.at(along(0), () => g.turn(far ? [[r, a], [r, b]] : [[.036, a], [.050, a], [.052, a + .003], [r - .010, a + .003], [r - .003, a + .006], [r, a + .013], [r, b - .013], [r - .003, b - .006], [r - .010, b - .003], [.052, b - .003], [.050, b], [.036, b]], seg(24)));
  }
  if (guards) { // hood over the pinion on its stay, cover of the worm wheel
    { bar([.200, -J - .083, 2.302], [.302, -J - .05, 2.294], .012, 8); bar([.200, J + .083, 2.302], [.302, J + .05, 2.294], .012, 8); bar([.302, -J - .055, 2.294], [.302, J + .055, 2.294], .012, 8); }
    const c = -J - .0975, e = -J + .0975; hoop(.118, .125, c, e, 118, 20); if (near) for (const y of [c, e - .010]) hoop(.123, .1305, y, y + .010, 118, 22);
    // The ends of the cover: flat plates, so that their figure runs straight.
    const cheek = (r, a, b) => { const k = near ? 40 : far ? 10 : 20; slab([...arc(SX, SZ, .188, -122, 122, k), ...arc(SX, SZ, r, 122, -122, k >> 1)], (x, z, t) => [x, Y(t), z], a, b); };
    if (!bare) hoop(.187, .195, .160, .310, 122, 24); if (!bare) { cheek(.052, .160, .165); cheek(.074, .305, .310); if (!far) hoop(.193, .2005, .160, .172, 122, 24); if (near) hoop(.193, .2005, .300, .310, 122, 24); }
  }
  const stowed = p.with.crank !== 'shipped'; if (!bare) beside(); bell();
  // All that stands beside the door.
  function beside() {
  // Bearings of the upright shaft, each on its plate.
  g.mat(paint);
  for (const [z, z0, z1, e] of [[1.92, 1.672, 1.955, .043], [2.83, 2.70, 2.90, .046]]) {
    pad(U - .098, z0, U + .098, z1, .013, [[U - e - .012, z0 + .032], [U + e + .012, z0 + .032], [U - e - .012, z1 - .036], [U + e + .012, z1 - .036]]);
    slab([[.018, z0 + .05], [.018, z + .03], [UX + .036, z + .03], [UX + .036, z - .032], [UX - .03, z - .05]], (x, v, t) => [x, Y(U + t), v], -.026, .026); g.at(place(UX, Y(U), 0), () => g.turn([[.024, z - .036], [.038, z - .036], [.041, z - .032], [.041, z + .030], [.038, z + .034], [.024, z + .034]], seg(16)));
  }
  // The bracket of the crank: a bolted plate, two webs, the upper bearing, and a forked front that runs down to the boss.
  pad(.137, 1.193, .377, 1.503, .013, [[.165, 1.472, .017], [.349, 1.472, .017], [.349, 1.224, .017], [.165, 1.31, .017]]);
  if (far) box([.016, U - .076, .99], [.222, U + .076, 1.25]);
  else {
    for (const q of [-1, 1]) slab([[.017, 1.478], [.030, 1.478], [.070, 1.40], [.135, 1.32], [.215, 1.275], [.240, 1.255], [.240, 1.185], [.017, 1.185]], (x, z, t) => [x, Y(U + q * t), z], .066, .084, .003);
    box([.017, U - .070, 1.190], [.205, U + .070, 1.245], .010); g.at(place(UX, Y(U), 0), () => g.turn([[.024, 1.182], [.052, 1.182], [.056, 1.188], [.056, 1.252], [.050, 1.262], [.024, 1.262]], seg(18)));
    // The fork: two legs from the webs to the boss, and between them an apron hollowed over the bevels.
    const lean = Math.atan2(1.24 - LOW, .046) / RAD, k = near ? 10 : 4;
    for (const q of [-1, 1]) slab([[.0848, 1.262], [.066, 1.262], [.062, 1.18], [.032, LOW + .018], [.046, LOW - .004], [.0848, 1.155]], (v, z, t) => [t, Y(U + q * v), z], .206, .250, .003);
    const row = i => { const t = i / k; return [.2055 + .030 * t * t, 1.203 - (1.203 - LOW - .03) * t]; }; // it begins over the round edge of the ledge, or a slit shows
    for (const [u, f] of [[0, 1], [-.006, -1]]) g.loft(Array.from({length: k + 1}, (_, i) => { const [x, z] = row(i), w = .063 - .028 * i / k; return [-1, 1].map(q => [x + u, Y(U) + q * w, z]); }), {flip: f > 0});
    g.at(aim([.196, Y(U), LOW], [1, 0, 0]), () => g.turn([[.019, 0], [.040, 0], [.046, .006], [.046, .054], [.043, .060], [.034, .062], [.032, .056], [.019, .056]], seg(20)));
  }
  // The bracket of the weighted lever: a plate with four bolts, a ledge and a stout boss.
  pad(.446, 2.080, .624, 2.395, .015, [[.476, 2.362, .017], [.594, 2.362, .017], [.476, 2.118, .017], [.594, 2.118, .017]]);
  if (!far) { box([.015, .452, 2.082], [.050, .618, 2.096], .003); drum(aim([.018, PIVOT[1], PIVOT[2]], [1, 0, 0]), .046, 0, .258, 18, .008); slab([[.018, 2.10], [.018, 2.30], [.10, 2.262], [.19, 2.24], [.19, 2.20]], (x, z, t) => [x, Y(.50 + t), z], -.012, .012); }
  // The magnet: a flat-sided case with a cap and a flanged foot on a plate with a round head (Fig. 21), and the pipes of its wires.
  if (far) { box([0, .96, 2.25], [.018, 1.27, 2.70]); box([.018, .955, 2.32], [.40, 1.205, 2.60]); }
  else {
    flat([[.972, 2.25], [1.262, 2.25], [1.27, 2.258], [1.27, 2.60], ...arc(1.115, 2.575, .157, 12, 168, near ? 28 : 7), [.96, 2.60], [.96, 2.258]], 0, .018, .003);
    for (const y of [1.0, 1.236]) { bolt(.018, Y(y), 2.283, .017); bolt(.018, Y(y), 2.60, .017); }
    box([.018, .960, 2.332], [.395, 1.205, 2.598], .014); box([.018, .942, 2.312], [.410, 1.223, 2.333], .004); box([.03, .968, 2.596], [.385, 1.197, 2.606], .004);
    drum(place(.24, Y(1.082), 2.604), .036, 0, .022, 14, .008);
    if (near) for (const x of [.06, .37]) for (const y of [.955, 1.21]) g.at(aim([x, Y(y), 2.313], [0, 0, -1]), () => g.turn([[.014, 0], [.014, .012], [0, .014]], 6, {crease: 20}));
    for (const [x, y] of [[.055, 1.165], [.36, 1.180]]) drum(place(x, Y(y), 2.604), .018, 0, .030, 10, .004);
    g.at(place(SX, PIN[1], 0), () => g.turn([[.016, 2.314], [.016, 2.296], [.026, 2.296], [.030, 2.302], [.030, 2.314]], seg(12)));
  }
  g.mat('store/galvanised'); bar(at(.2, 1.08, 2.61), at(.2, 1.08, 3.0), .013, 8); if (!far) { bar(at(.055, 1.165, 2.62), at(.055, 1.165, 3.0), .009, 7); g.tube([at(.36, 1.18, 2.62), at(.36, 1.18, 2.70), at(.33, 1.175, 2.77), at(.09, 1.165, 2.83), at(.055, 1.165, 2.88)], .009, seg(7)); }
  // Bracket of the hand lever: a bent plate with two bolts and a long sleeve for the spindle.
  g.mat(paint); if (far) box([0, .965, 1.40], [.016, 1.035, 1.62]);
  else {
    flat([[.962, 1.44], [.962, 1.585], [.985, 1.60], [1.035, 1.555], [1.085, 1.475], [1.085, 1.405], [1.045, 1.40], [1.0, 1.43]], 0, .014, .003); bolt(.014, Y(.992), 1.562, .016); bolt(.014, Y(1.056), 1.432, .016);
    box([.014, .985, 1.462], [.15, 1.030, 1.508], .006); spool(.027, .974, 1.040, 14, .005, HAND[0], HAND[2]);
  }
  // Bracket of the arm: its pin, and the shelf that guides the foot of the rod.
  { const y = 1.06 - .07 * d, z = ARM[2]; if (far) box([0, y - .05, z - .09], [.016, y + .05, z + .09]);
    else {
      const e = 1.06, q = -d; flat([[y + .075 * q, z + .075], [y + .10 * q, z + .055], [y + .085 * q, z - .01], [y - .01 * q, z - .105], [e - .055 * q, z - .105], [e - .055 * q, z - .075], [y - .035 * q, z - .06], [y + .035 * q, z + .035]], 0, .016, .003); bolt(.016, Y(y + .068 * q), z + .028, .016); bolt(.016, Y(e - .02 * q), z - .090, .013);
      drum(aim([.016, ARM[1], ARM[2]], [1, 0, 0]), .026, 0, .258, 12); const [m, n] = [Y(e - .05), Y(e + .05)].sort((a, b) => a - b), zz = z - .093;
      g.box([.014, m, zz], [SX - .0125, n, zz + .014], edge(.003)); g.box([SX + .0125, m, zz], [SX + .040, n, zz + .014], edge(.003)); for (const [a, b] of [[m, Y(e) - .0125], [Y(e) + .0125, n]]) g.box([SX - .0125, a, zz], [SX + .0125, b, zz + .014], {});
    } }
  // Two pegs, and on them the crank, off its square: H1471, H1487, lying there two different ways.
  { g.mat(STEEL); for (const [y, z] of [[.985, 1.284], [1.250, 1.284]]) { bar([0, Y(y), z], [.078, Y(y), z + .004], .009, 7); drum(aim([.002, Y(y), z], [1, 0, 0]), .019, 0, .008, 8, .002); } if (stowed) handle(([a, b]) => [.045, Y(1.305 - a), 1.308 - b]); }
  const FX = SX, FY = ARMEND[1], T = -tank; g.mat(IRON);
  if (!far) g.at(place(FX, FY, T), () => { for (let i = 0; i < 3; i++) { const t = i / 3 * TAU + .5, c = Math.cos(t), v = Math.sin(t); g.tube([[.045 * c, .045 * v, .188], [.12 * c, .12 * v, .17], [.17 * c, .17 * v, .012], [.21 * c, .21 * v, .006]], .009, 6, {caps: true}); } g.turn([[.012, .10], [.022, .10], [.022, .18], [.055, .185], [.055, .194], [.012, .194]], 12); });
  }
  // The crank: a bar of 30 mm bent square, .40 to the socket and .62 the other way.
  function handle(to) {
    g.mat(BRIGHT); const P = (a, b) => to([a, b]), c = near ? 9 : 3, bend = Array.from({length: c + 1}, (_, i) => { const t = i / c * Math.PI / 2; return P(.34 + .045 * Math.sin(t), .045 - .045 * Math.cos(t)); });
    g.tube([P(.085, 0), P(.21, 0), ...bend, P(.385, .33), P(.385, .62)], .0145, seg(9), {caps: true}); const a = P(0, 0), b = P(1, 0), dir = b.map((v, i) => v - a[i]);
    g.at(aim(a, dir), () => g.turn([[.020, 0], [.027, 0], [.029, .003], [.029, .095], [.024, .106], [.015, .116]], seg(12))); g.at(aim(a, dir), () => g.turn([[.020, 0], [.020, .03], [0, .03]].reverse(), 4, {crease: 20}));
  }
  // The bell that rang before they fell. Report: one near each door; its form is not known.
  function bell() { const b = [0, s * (J + belly), 2.50]; g.mat(OILY); g.at(aim(b, [1, 0, 0]), () => { drum(place(0, 0, 0), .03, 0, .045, 10); }); mid([0, b[1] - .045, 2.34], [.05, b[1] + .045, 2.42]); g.mat('store/gunmetal'); g.at(aim([.032, b[1], b[2]], [1, 0, 0]), () => g.turn([[.074, 0], [.076, .003], [.070, .022], [.045, .038], [.012, .043], [.012, .05], [0, .052]], seg(18))); }

  // --- cataract: what stands still --------------------------------------------
  if (rods === 'low') { // the rods hang from a bracket and the plate slides up round them
    const top = LG + LIFT + .07, HEAD = Math.max(LG - .045, LIFT + .006); /* clear of the bottom of its cylinder when raised */ g.mat(paint); for (const y of ys) mid([0, y - .05, top - .03], [.17, y + .05, top + .02], .006);
    g.mat(BRIGHT); for (const y of ys) { bar([CX, y, HEAD], [CX, y, top], .012, 10); if (p.with.cut) g.at(place(CX, y, HEAD), () => g.turn([[0, 0], [.038, 0], [.038, .016], [0, .016]], seg(14))); }
  } else for (const y of ys) {
    const r = rods === 'one' ? .068 : .056, top = CTOP; g.mat(paint);
    g.at(place(CX, y, 0), () => g.turn(far ? [[0, CY], [r, CY], [r, top], [0, top]] : [[.017, CY - .02], [.032, CY - .02], [.032, CY], [r + .018, CY], [r + .018, CY + .022], [r, CY + .024], [r, top - .024], [r + .018, top - .022], [r + .018, top], [.03, top], [.026, top + .02], [0, top + .02]], seg(rods === 'two' ? 10 : 16)));
    for (const z of [Math.max(CY + .25, LIFT + 2.22 + .06), top - .25]) /* over the raised plate and the cheeks of its rack */ mid([0, y - r - .05, z - .03], [CX - r + .004, y + r + .05, z + .03], .003); // seats behind it, clear of the bore
    if (!far) { g.mat('store/copper-dull'); const b = [CX + r - .004, y]; g.tube([[b[0], b[1], CY + .05], [b[0] + .05, b[1], CY + .05], [b[0] + .05, b[1], CY + .05 + FREE], [b[0], b[1], CY + .05 + FREE]], .009, seg(7)); } // the by-pass of the last two feet
  }

  // --- the plate: cast, five panels high, two across, the rack down its middle --
  p.move('plate', () => {
    const top = h + .037, X = .069, web = .195, L = LIFT, CHEEK = Math.min(2.22, END - .06), sunk = rods === 'two' && !!room;
    g.mat(paint); g.at(place(0, 0, L), () => {
      mid([.0472, -J - .055, -.035], [X, J + .055, top], .003);
      for (const y of [-1, 1]) {
        const strip = (a, b, v) => { const [m, n] = span(a, b, t => y * t); g.box(m, n, edge(v)); };
        strip([X, .060, -.022], [web, .075, top], .004);
        if (!far) { slab([[.075, top - .02], [.075, CHEEK], [.10, CHEEK - .04], [.17, top]], (u, v, t) => [t, y * u, v], X - .012, X + .012); strip([X, .060, top], [web, .075, CHEEK], .004); strip([X, J - .036, -.03], [X + .014, J - .024, top - .005], .002); }
        // Ribs: next to nothing at the edge, deeper toward the rack, and swelling into its cheek (H1471).
        const e = J - .026, deep = u => .088 + .082 * (e - u) / (e - .075), swell = near ? [[.075, .192], [.081, .184], [.092, .176], [.112, deep(.112) + .003]] : [[.075, .188], [.092, .175]];
        [-.022, ...levels.slice(1, 5).map(z => z + .012), top - .018].forEach(z => { // cut where a cylinder stands in the plate
          const c = Math.abs(ys[0]), G = sunk ? .085 : .046, low = !far && (rods === 'low' || sunk && z > SEAT - .15), rib = r => slab(r, (u, v, t) => [v, y * u, t], z, z + .017);
          if (low) { rib([[.075, X], ...swell, [c - G, deep(c - G)], [c - G, X]]); rib([[c + G, X], [c + G, deep(c + G)], [e, deep(e)], [e, X]]); } else rib(far ? [[.075, X], [.075, .182], [e, .088], [e, X]] : [[.075, X], ...swell, [e, deep(e)], [e, X]]);
        });
        // Wedges, faced to the taper of the lugs; the higher the further out.
        if (!far) levels.forEach((z, i) => { const f = front(i) - .0002, a = .04; slab([[X, z - a], [f - a * TAPER, z - a], [f + a * TAPER, z + a], [X, z + a]], (x, v, t) => [x, y * (J + t), v], -.018, .030); });
      }
      mid([X - .01, -.0525, -.022], [.173, .0525, END], 0);
      if (far && rods !== 'low') { g.mat(BRIGHT); for (const y of ys) bar([CX, y, sunk ? SEAT : top], [CX, y, CY + .1], .015); return; }
      if (rods === 'one') { drum(place(CX, 0, 0), .042, END, END + .085, 14, .008); g.mat(BRIGHT); bar([CX, 0, END + .08], [CX, 0, CY + .12], .014, 10); if (p.with.cut) g.at( /* the piston: inside, out of sight */place(CX, 0, CY + .12), () => g.turn([[0, 0], [.055, 0], [.055, .03], [0, .03]], seg(14))); }
      if (rods === 'two') for (const y of ys) { const top = SEAT - .012; mid([.06, y - .045, top - .02], [CX + .04, y + .045, top + .012]); g.at(place(CX, y, top + .012), () => g.turn([[.05, 0], [.022, .075], [.016, .075]], seg(10))); g.mat(BRIGHT); bar([CX, y, top - .10], [CX, y, CY + .12], .016, 10); for (const z of [-.055, -.095]) g.at(place(CX, y, top + z), () => g.turn([[.016, 0], [.030, 0], [.030, .032], [.016, .032]], far ? 4 : 6, {crease: 20})); if (p.with.cut) g.at(place(CX, y, CY + .12), () => g.turn([[0, 0], [.045, 0], [.045, .03], [0, .03]], seg(14))); g.mat(paint); }
      if (rods === 'low') for (const y of ys) g.at(place(CX, y, 0), () => g.turn(far ? [[0, 0], [.05, 0], [.05, LG]] : [[0, -.02], [.05, -.02], [.05, LG - .05], [.058, LG - .05], [.058, LG - .02], [.03, LG - .02], [.03, LG], [.013, LG]], seg(16)));
    });
    g.mat(BRIGHT); drive.teeth(g, 'plate', {link: 'teeth', from: L - SZ - .022, to: L - SZ + END - .002, rim: .012, far, points: P});
  });

  // --- shaft, wheel with the case of the clutch, worm ---------------------------
  p.move('shaft', () => {
    g.mat(STEEL); { const [a, b] = [-s * (J + .092), Y(bare ? .152 : .41)].sort((m, n) => m - n); drum(along(0), .035, a, b, 18, .002); }
    g.mat(IRON); if (!far) { const {inner} = drive.teeth(g, 'shaft', {link: 'teeth', rim: .012, width: .108, points: P}); drum(along(0), inner + .0004, -.054, .054, 20, .001); }
    g.mat(STEEL); if (!far) for (const y of [-1, 1]) { const e = y === s ? .018 : -.010; drum(along(0), .050, ...[y * (J + e), y * (J + e - .032)].sort((m, n) => m - n), 14); } // collars
    if (p.with.cut && !bare) { g.mat(BRIGHT); for (let i = 0; i < 5; i++) spool(.160, .336 + i * .012, .3405 + i * .012, 28, .001); }
  });
  if (bare) return;
  p.move('wheel', () => {
    g.mat(OILY); if (HID) { if (!far) spool(WHEEL * M / 2, U - .03, U + .03, 24, .002); }
    else { const {inner} = drive.teeth(g, 'wheel', {rim: .016, points: guards ? 2 : P, sides: !guards}); spool(inner + .0004, U - .012, U + .012, 24, .002); } if (!far) spool(.068, .172, .316, 18);
    g.mat(paint); const [a, b] = pair(.324, .410), out = s > 0 ? b : a, back = s > 0 ? a : b, t = -s;
    // The case: a plate next to the wheel, a wall with a flange, and a lip that leaves the middle open for the press.
    const line = far ? [[0, back], [.19, back], [.19, out], [0, out]] : [[0, back], [.190, back], [.195, back - .005 * t], [.195, out + .012 * t], [.191, out + .003 * t], [.182, out], [.078, out], [.078, out + .010 * t], [.180, out + .010 * t], [.180, back - .012 * t], [0, back - .012 * t]];
    if (p.with.cut) { g.mat(STEEL); for (let i = 0; i < 5; i++) { const [m, n] = pair(.330 + i * .012, .3345 + i * .012); g.at(along(0), () => g.turn([[.060, m], [.180, m], [.180, n], [.060, n], [.060, m]], seg(28), {crease: 10})); } }
    else g.at(along(0), () => g.turn(s > 0 ? line : [...line].reverse(), seg(24)));
    if (!far && !p.with.cut) { g.mat(STEEL); for (let i = 0; i < 6; i++) { const q = i / 6 * TAU, c = [SX + .15 * Math.cos(q), out, SZ + .15 * Math.sin(q)]; g.at(aim(c, [0, s, 0]), () => g.turn([[.012, 0], [.012, .012], [0, .014]], 6, {crease: 20})); } }
  });
  p.move('worm', () => {
    g.mat(OILY); if (!far) drive.thread(g, 'worm', {link: 'worm', from: -.12, to: .12, segments: near ? 20 : 14, far: HID});
    g.mat(STEEL); bar([UX, Y(U), LOW + .06], [UX, Y(U), Math.max(3.2, p.with.rise)], .022, 12); if (!far) drive.teeth(g, 'worm', {link: 'bevels', rim: .010, points: 2, far: !near});
    if (!far) for (const [z, l] of [[2.93, .10], [1.958, .022]]) g.at(place(UX, Y(U), z), () => g.turn([[.022, 0], [.038, 0], [.042, .004], [.042, l - .004], [.038, l], [.022, l]], seg(16)));
  });
  p.move('crank', () => {
    g.mat(STEEL); if (!far) drive.teeth(g, 'crank', {link: 'bevels', rim: .010, points: 2, far: !near}); bar([UX + .05, Y(U), LOW], [.264, Y(U), LOW], .0185, 12);
    box([.262, U - .019, LOW - .019], [.318, U + .019, LOW + .019], .003); // the square, .038 across in H1471
    if (!stowed) handle(([a, b]) => [.290 + a, Y(U), LOW - b]);
  });

  // --- what lets it go -----------------------------------------------------------
  const SCREW = .462;
  p.move('press', () => { g.mat(STEEL); if (far) return; spool(.070, .402, .430, 20); spool(.026, .430, SCREW, 14); if (p.with.cut) spool(.165, .392, .404, 28); });
  p.move('lever', () => {
    g.mat(paint); if (!far) { g.at(aim([SX - .020, PIVOT[1], PIVOT[2]], [1, 0, 0]), () => g.turn([[0, 0], [.034, 0], [.040, .005], [.040, .036], [.054, .038], [.054, .044], [.032, .046], [0, .046]], seg(18))); bolt(SX + .026, PIVOT[1], PIVOT[2], .028); }
    flat([[.482, 2.225], [.518, 2.225], [.518, 2.132], [.482, 2.132]], SX - .014, SX + .014, .002); // the short arm, with its set screw
    flat([[.50, 2.25], [.535, 2.235], [.575, 2.142], [1.085, 2.120], [1.085, 2.070], [.555, 2.094], [.50, 2.20]], SX - .008, SX + .008, .002);
    disc(aim([.235, Y(.785), 2.108], [1, 0, 0]), .114, 0, .13, 28, .008); /* by its breadth beside ours in H1471 */ g.mat(STEEL); bar(at(SX, .53, SZ), at(SX, SCREW, SZ), .010, 8);
    if (!far) { g.at(aim(at(SX, .519, SZ), [0, s, 0]), () => g.turn([[.018, 0], [.018, .014], [0, .016]], 6, {crease: 20})); g.mat(paint); drum(aim([.235 + .13, Y(.785), 2.108], [1, 0, 0]), .014, 0, .010, 8, .002); g.mat(STEEL); }
    bar([SX - .02, PIN[1], PIN[2]], [SX + .02, PIN[1], PIN[2]], .008, 8);
  });
  p.move('pull', () => {
    g.mat(STEEL); const y = PIN[1]; bar([SX, y, .56], [SX, y, 2.055], .011, 8); if (far) return; g.mat(paint); for (const x of [-.018, .011]) g.box([SX + x, y - .019, 2.03], [SX + x + .007, y + .019, 2.245], edge(.001)); g.box([SX - .018, y - .019, 2.02], [SX + .018, y + .019, 2.056], edge(.002)); g.box([SX - .018, y - .019, 2.222], [SX + .018, y + .019, 2.252], edge(.002)); g.mat(STEEL); bar([SX, y, 2.252], [SX, y, 2.42], .012, 8);
    for (const z of [1.498, ARMROD[2] + .021]) g.at(place(SX, y, z), () => g.turn([[.011, 0], [.024, 0], [.024, .02], [.011, .02]], seg(10)));
  });
  p.move('hand', () => {
    g.mat(STEEL); const [x, , z] = HAND; bar(at(x, .945, z), at(x, 1.078, z), .013, 10);
    if (!far) for (const y of [1.046, 1.074]) { const a = Y(y - .0035), b = Y(y + .0035); g.box([x - .012, Math.min(a, b), z - .012], [SX + .022, Math.max(a, b), z + .0128], edge(.001)); }
    flat([[.944, 1.51], [.970, 1.51], [.970, 1.25], [.944, 1.25]], x - .006, x + .006); g.mat(BRIGHT); bar(at(x, .957, 1.13), at(x, .957, 1.26), .012, 10); // forged flat, round where the hand takes it
  });
  p.move('arm', () => {
    g.mat(paint); const a = 1.06 - .07 * d, e = 1.06 + .35 * d, q = [[a - .02 * d, .682], [1.06, .6634], [e + .02 * d, .582], [e + .02 * d, .532], [1.06, .622], [a - .02 * d, .638]].map(([y, z]) => [y, z + ARM[2] - .66]);
    for (const x of [-.018, .012]) flat(q, SX + x, SX + x + .006); g.mat(STEEL); bar([.26, ARM[1], ARM[2]], [.33, ARM[1], ARM[2]], .009, 8); bar([SX - .022, ARMEND[1], ARMEND[2]], [SX + .022, ARMEND[1], ARMEND[2]], .007, 8);
  });
  const FX = SX, FY = ARMEND[1], T = -tank;
  p.move('float', () => {
    // 18 in across and 12 high (Wilding), soldered sheet, with its rod.
    g.mat('store/galvanised'); const b = T + .196; g.at(place(FX, FY, b), () => g.turn(!near ? [[0, .004], [.2286, .004], [.2286, .301], [0, .301]] : [[0, .008], [.222, .008], [.226, 0], [.2305, 0], [.2305, .008], [.2286, .010], [.2286, .295], [.2305, .297], [.2305, .305], [.226, .305], [.222, .297], [.05, .297], [.05, .303], [0, .303]], far ? 14 : near ? 40 : 26)); if (far) return;
    g.mat(STEEL); bar([FX, FY, T + .07], [FX, FY, b + .01], .010, 8); for (const x of [-.017, .011]) g.box([FX + x, FY - .012, b + .302], [FX + x + .006, FY + .012, b + .338], edge(.001)); bar([FX - .02, FY, FLOATPIN[2]], [FX + .02, FY, FLOATPIN[2]], .005, 6);
  });
  p.move('floatrod', () => { g.mat(STEEL); bar([FX, FY, FLOATPIN[2] - .008], [FX, FY, ARMEND[2] + .012], .008, 8); });
}
