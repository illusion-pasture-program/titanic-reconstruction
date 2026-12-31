// The crew's end of C, forward of No. 1 hatch, as Titanic's own sheet has it.
//
// The plan data ran the inboard wall of the greasers' mess on to the lamp trimmer's room, so that
// its corner stood in the wheel of the starboard capstan engine (board #3508), and it had no bread
// locker. NARA 5722336, shelter deck C, read on the scan at full size (13249 dots across, 40.6 dots
// a metre), scaled on walls the data already has: x 235.478, 238.112 and 240.83. Good to +-.1.
//
//   starboard  the wall ends at 237.345, steps outboard to the line of the lamp trimmer's inboard
//              wall and runs forward on that line
//   port       "CREWS BREAD LOCKER": 233.19 to 237.41, between the passage and that same line on
//              its own side, a door from the passage; the seamen's mess lies behind it
//   between    a dotted line at 237.35 from wall to wall, and in it on the middle line a door,
//              its leaf dotted too, hung to port and opening forward
//
// The owner's aligned plan data (fresh/data/ship.json) stay as they are: this mends the copy in
// memory. plan.mjs calls it once, after roomDoors(). tests/fresh-crew-fore.test.js
export const SOURCE = 'NARA 5722336 · C deck, scaled off the scan, +-.1 m';
const STEP = 237.34, AFT = 233.19, IN = 3.93, PORT = 4.931, STBD = -4.738, LAMPS = 238.112, LOCKER = 'c-bread-locker';

// What the dotted line was is not written on the sheet. A light screen of steel lattice is inferred, and
// its height: under the air duct and the cable tray, which cross it at 2.1 over the deck and more.
// `door`: drawn .95 wide between the leaf and its arc; the door signs of this sheet measure about .1 to
// .15 more than the doors of the data beside them.
export const SCREEN = {deck: 'C', x: STEP, from: -IN, to: IN, high: 2.05, door: {from: -.23, to: .57, high: 1.98, hung: 'port'}, status: 'inferred', evidence: 'NARA 5722336, C: a dotted line with a dotted door leaf in it'};

const near = (a, b) => Math.abs(a - b) < .004;

// The same for two places farther aft (owner's notes 155, 159 and 167).
//   D  The firemen's wash place and W.C.s. Plate IV (Olympic, 39.45 dots a metre there) carries both on inboard, under
//      the after end of the stair to C, 1.9 to 2.1 broad. The data ended them .70 and 1.36 broad, at the after edge of the
//      opening in C, as if their wall went up through the flight; what was left to port was a slot that led nowhere. The
//      flight climbs aft, so the wall passes under it. under-stairs.mjs draws that wall and closes the under side.
//      Port at 229.90 on the plate; to starboard, where our stair stands .66 farther forward, 229.56 to 229.76.
//      The wash place's fore wall is .034 farther aft than in the data: the plate leaves .65 there before the quarters.
//   C  A partition with a door across the passage on either side, .5 forward of the hospital's after wall. The
//       data left both out, and one looked from the passage straight into the back of the forecastle's bulkhead.
//       Scaled on the hospital's walls: 222.05 +-.05 aft of the scan's grid is 222.25 here, between the door of
//       the third-class stair and that of the hospital. Hinged at the hospital, opening aft.
export const CROSS = {x: 222.25, in: 2.133, out: 4.442, door: [2.205, 2.965], source: SOURCE};
function aft({C}) {
  for (const k of [1, -1]) {
    const room = k > 0 ? 'c-fore-vest-port' : 'c-fore-vest-starboard', X = CROSS.x, [a, b] = CROSS.door, wall = (p, q, more) => { const [u, v] = [k * p, k * q].sort((m, n) => m - n); C.walls.push({room, p: [X, u], q: [X, v], shared: [room], ...more?.([u, v])}); };
    wall(CROSS.in, a); wall(a, b, ([start, end]) => ({opening: {type: 'door', start, end, sill: 0, height: 2.02, status: 'symbol', source: SOURCE}})); wall(b, CROSS.out);
    C.leaves.push({x: X, y: +(k * (a + .088)).toFixed(3), cx: X, cy: +(k * (a + b) / 2).toFixed(3), dx: 0, dy: 1, width: +(b - a).toFixed(3), hinge: k, reverse: false, travel: 1.571, sign: k, room});
  }
}
// `was`, `to`: the inboard wall in the data and where it stands now; `fore`, the same for the wall on the gangway.
export const WASH = [{room: 'd-crew-wash', k: 1, was: 228.363, to: 229.88, under: 'fire-p', fore: [232.287, 232.253]}, {room: 'd-crew-wc', k: -1, was: 229.023, to: 229.70, under: 'fire-s', fore: [232.287, 232.287]}];
const IN_D = 3.023, OUT_D = 5.381, WELL_D = 229.203; // inboard and outboard end of that wall; bulkhead of the third-class space
function washPlaces({D}) {
  for (const {room, k, was, to, under, fore: [f0, f1]} of WASH) {
    const r = D.rooms.find(q => q.id === room), on = (p, x, y) => near(p[0], x) && near(p[1], k * y), take = (a, b) => { const i = D.walls.findIndex(w => on(w.p, ...a) && on(w.q, ...b) || on(w.p, ...b) && on(w.q, ...a)); if (i < 0) throw Error(`crew-fore-plan: no wall of ${room} from ${a} to ${b}`); return D.walls.splice(i, 1)[0]; };
    const add = (shared, p, q, more) => { [p, q] = [p, q].map(([x, y]) => [x, k * y]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); D.walls.push({room: shared[0], p, q, shared, ...more}); };
    take([was, IN_D], [was, OUT_D]); add([room], [to, IN_D], [to, OUT_D], {under, source: 'Shipbuilder 1911 · Plate IV'});
    take([was, IN_D], [WELL_D, IN_D]); add(['d3-promenade', room], [was, IN_D], [WELL_D, IN_D]); add([room], [WELL_D, IN_D], [to, IN_D]);
    take([was, OUT_D], [f0, OUT_D]); add([room], [to, OUT_D], [f1, OUT_D]);
    r.ring = r.ring.map(([x, y]) => [near(x, was) ? to : near(x, f0) ? f1 : x, y]); r.b = Math.max(...r.ring.map(p => p[0]));
    if (f0 !== f1) { for (const w of D.walls) if (w.shared?.includes(room)) for (const e of ['p', 'q']) if (near(w[e][0], f0)) w[e] = [f1, w[e][1]]; for (const l of D.leaves) if (l.room === room) for (const e of ['x', 'cx']) if (near(l[e], f0)) l[e] = f1; for (const i of D.items) if (i.parent === room && i.x > f0 - 1) i.x = +(i.x + f1 - f0).toFixed(3); }
  }
}
export function crewFore({C, D}) {
  aft({C}); washPlaces({D});
  const W = C.walls, room = id => { const r = C.rooms.find(r => r.id === id); if (!r) throw Error('crew-fore-plan: no ' + id); return r; };
  const gone = (id, p, q) => { const i = W.findIndex(w => w.shared.includes(id) && [0, 1].every(k => near(w.p[k], p[k]) && near(w.q[k], q[k]))); if (i < 0) throw Error(`crew-fore-plan: no wall of ${id} from ${p} to ${q}`); W.splice(i, 1); };
  const add = (shared, p, q, more) => W.push({room: shared[0], p, q, shared, ...more});
  const outline = (id, ring) => { const r = room(id), X = ring.map(p => p[0]), Y = ring.map(p => p[1]); Object.assign(r, {ring, a: Math.min(...X), b: Math.max(...X), lo: Math.min(...Y), hi: Math.max(...Y), source: SOURCE}); };

  // Starboard: the mess of the greasers steps back round the capstan engine. Its door stays.
  gone('c-greaser', [237.185, -IN], [LAMPS, -IN]); gone('c-greaser', [LAMPS, STBD], [LAMPS, -IN]);
  add(['c-greaser'], [237.185, -IN], [STEP, -IN]); add(['c-greaser'], [STEP, STBD], [STEP, -IN]); add(['c-greaser'], [STEP, STBD], [LAMPS, STBD]);
  outline('c-greaser', [[235.478, -IN], [STEP, -IN], [STEP, STBD], [LAMPS, STBD], [LAMPS, -7.601], [235.478, -8.289]]);
  // Its table stood .03 from the new wall: .08 outboard, midway between that wall and the ship's side.
  C.items.find(i => i.id === 'C/c-greaser/mess-1').y -= .08;

  // Port: the locker, taken from the mess of the seamen abaft 235.478 and from the passage before it.
  gone('c-seamen', [232.798, IN], [235.478, IN]); gone('c-seamen', [235.478, IN], [235.478, PORT]); gone('c-seamen', [235.478, PORT], [LAMPS, PORT]);
  const door = [234.83, 235.614];
  add(['c-seamen'], [232.798, IN], [AFT, IN]); add(['c-seamen', LOCKER], [AFT, IN], [AFT, PORT]); add(['c-seamen', LOCKER], [AFT, PORT], [STEP, PORT]); add(['c-seamen'], [STEP, PORT], [LAMPS, PORT]);
  add([LOCKER], [AFT, IN], [door[0], IN]); add([LOCKER], [door[0], IN], [door[1], IN], {opening: {type: 'door', start: door[0], end: door[1], sill: 0, height: 2.02, status: 'symbol', source: SOURCE}}); add([LOCKER], [door[1], IN], [STEP, IN]);
  add([LOCKER], [STEP, IN], [STEP, PORT]);
  outline('c-seamen', [[229.881, 5.453], [231.019, 5.453], [231.019, IN], [AFT, IN], [AFT, PORT], [LAMPS, PORT], [LAMPS, 7.601], [235.368, 8.316], [232.624, 8.965], [229.881, 9.561]]);
  C.rooms.push({id: LOCKER, name: 'Crew’s bread locker', purpose: 'bread store for the crew', skin: 'cream', rise: null, a: AFT, b: STEP, lo: IN, hi: PORT, ring: [[AFT, IN], [STEP, IN], [STEP, PORT], [AFT, PORT]], source: SOURCE, status: 'Plan interpretation'});
  // The leaf opens into the passage and hangs by its fore edge, as the sheet draws it.
  const m = (door[0] + door[1]) / 2; C.leaves.push({...C.leaves.find(l => l.room === 'c-seamen'), x: +(door[1] - .088).toFixed(3), cx: +m.toFixed(3), width: +(door[1] - door[0]).toFixed(3), room: LOCKER});
}
