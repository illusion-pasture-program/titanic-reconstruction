// Titanic's Turkish bath on F deck, starboard, x 148.2 to 167.07.
//
// Plate V of The Shipbuilder, and so the plan data, show Olympic's: a cooling room at the ship's
// side. On Titanic it lay inboard, along the casing, with mock ports behind its screens; outside
// it a passage, and at the ship's side two shampooing rooms, an air escape with a stair, and one
// electric bath. Source: the plan of F, March 1912, seen in two modern redrawings only
// (jmilford-titanic.com, Paul Lee), scaled on bulkheads G, F and E (.0199 m a dot) and the casing.
//
// Three things that were not told to it bear it out: st0278, whose camera finds the after wall at
// 159.85 (+-.09) and the end wall at 156.36 (+-.07) from the frames alone (crew/photos/turkish.json);
// the wreck still of 2005, door and dome in the after wall and a mock window on the inboard one;
// the side lights of the hull, which stand where the plan has them, none before the cooling room.
//
// Where the photograph and the plan differ the photograph is followed: couches, chairs, dividers.
const SRC = 'Titanic, plan of F deck, March 1912 (redrawn: jmilford-titanic.com, Paul Lee)';
const HULL = -14.021, CASE = -6.242, IN = -3.928, OUT = -9.0, PASS = -10.17;
const END = 156.327, AFT = 159.862, FORE = 167.071, LOBBY = 165.28, SPLIT = 159.40, STAIR = 162.61, BATH = 164.47, // the redrawn plan reads 164.38; the large side light at 164.136 needs .33 clear
 VEST = -5.2;

export const COOLING = 'f-turkish-cooling', ELECTRIC = 'f-electric-bath';
// Rooms of the plan data that were not on Titanic, with their walls, doors and things.
const GONE = ['f-bath-unlabelled-compartment-below-shampoo', 'f-bath-linen-compartment-below-shampoo', 'f-bath-l-compartment-below-shampoo', 'f-bath-wc-below-shampoo'];
const box = (a, b, lo, hi) => [[a, lo], [b, lo], [b, hi], [a, hi]];
const ROOMS = [
  [COOLING, 'Turkish baths · cooling room', [[END, OUT], [FORE, OUT], [FORE, VEST], [LOBBY, VEST], [LOBBY, IN], [AFT, IN], [AFT, CASE], [END, CASE]]],
  ['f-turkish-shampoo-aft', 'Shampooing room · aft', box(END, SPLIT, HULL, PASS)],
  ['f-turkish-shampoo-forward', 'Shampooing room · forward', box(SPLIT, STAIR, HULL, PASS)],
  ['f-turkish-vestibule', 'Entrance to the Turkish baths', box(LOBBY, FORE, VEST, IN)],
  ['f-turkish-passage', 'Passage · Turkish baths', box(END, LOBBY, PASS, OUT)],
  ['f-turkish-lobby', 'Lobby at bulkhead F · Turkish baths', box(LOBBY, FORE, PASS, OUT)],
  ['f-turkish-escape', 'Air escape and stair', box(STAIR, BATH, HULL, PASS)],
  [ELECTRIC, 'Electric bath', box(BATH, FORE, HULL, PASS)],
];
export const NEW = ROOMS.map(r => r[0]);
// Doors: on a wall, from a to b, the room whose leaf it is, and to which side it swings.
// `curtain`: an opening without a leaf; the plan draws a wavy line in it.
const V = (x, a, b, shared, door) => ({p: [x, a], q: [x, b], shared, door}), W = (y, a, b, shared, door) => ({p: [a, y], q: [b, y], shared, door});
const S = 'f-turkish-', SA = S + 'shampoo-aft', SF = S + 'shampoo-forward', VE = S + 'vestibule', PA = S + 'passage', LO = S + 'lobby', ES = S + 'escape', TE = S + 'temperate', FAN = 'f-ventilation-fan-room-aft-bath-compartment';
const WALLS = [
  // Cooling room
  W(CASE, END, AFT, [COOLING]),
  V(AFT, CASE, IN, [COOLING], {a: -5.30, b: -4.62, swing: 1}),                   // seen in the wreck under its dome; leads to a locker in the casing
  W(IN, AFT, 163.214, [COOLING, FAN]), W(IN, 163.214, LOBBY, [COOLING]),
  V(LOBBY, VEST, IN, [COOLING, VE], {a: -4.93, b: -4.27, swing: -1}),
  W(VEST, LOBBY, FORE, [COOLING, VE]), W(IN, LOBBY, FORE, [VE], {a: 165.72, b: 166.38, swing: -1}),
  V(FORE, VEST, IN, [VE]), V(FORE, OUT, VEST, [COOLING]),
  W(OUT, END, LOBBY, [COOLING, PA]), W(OUT, LOBBY, FORE, [COOLING, LO], {a: 165.40, b: 166.06, swing: 1}),
  V(END, OUT, CASE, [TE, COOLING]),
  // Passage and lobby
  V(END, PASS, OUT, [TE, PA], {a: -10.03, b: -9.13, curtain: true}), V(LOBBY, PASS, OUT, [PA, LO], {a: -9.98, b: -9.34, swing: 1}), V(FORE, PASS, OUT, [LO]),
  // At the ship's side
  V(END, HULL, PASS, [TE, SA]), V(SPLIT, HULL, PASS, [SA, SF]), V(STAIR, HULL, PASS, [SF, ES]), V(BATH, HULL, PASS, [ES, ELECTRIC]), V(FORE, HULL, PASS, [ELECTRIC]),
  W(PASS, END, SPLIT, [PA, SA], {a: 157.20, b: 158.08, curtain: true}), W(PASS, SPLIT, STAIR, [PA, SF], {a: 160.52, b: 161.24, curtain: true}),
  W(PASS, STAIR, BATH, [PA, ES]), W(PASS, BATH, LOBBY, [PA, ELECTRIC], {a: 164.54, b: 165.22, curtain: true}), W(PASS, LOBBY, FORE, [LO, ELECTRIC]),
];
// Things: [kind, x, y, length, breadth, height, angle]. A canvas chair looks along +y at angle 0, a
// couch has its head at +x, a basin and a closet their back at -y.
const Q = Math.PI / 2, COUCH = [1.80, .62, .55], SLING = [.60, .85, .70], TABLE = [.42, .42, .50];
const couch = (x, y, a) => ['divan', x, y, ...COUCH, a], chair = (x, y, a) => ['sling', x, y, ...SLING, a], table = (x, y) => ['damascus', x, y, ...TABLE, 0];
const THINGS = {
  [COOLING]: [
    // Outboard row: far edges of two couches at 161.31 and 162.68 in st0278, 1.37 apart; the plan
    // has the three .6 farther aft, 1.35 apart. Feet at y -6.5.
    couch(161.62, -7.40, -Q), couch(162.99, -7.40, -Q), couch(164.36, -7.40, -Q), chair(160.96, -7.02, 0), chair(162.33, -7.02, 0), chair(163.70, -7.02, 0), table(160.50, -8.42), table(162.28, -8.42), table(163.67, -8.42),
    // Inboard row: the foot of its first couch shows at the right edge of st0278, x 161.35 to 161.9,
    // opposite the outboard one. Its foot reads .2 farther outboard than a couch 1.80 long against
    // the wall allows. The second couch, the chairs and the forward end: plan only.
    couch(161.62, -4.89, Q), couch(162.99, -4.89, Q), chair(161.05, -4.95, 2 * Q), chair(162.42, -4.95, 2 * Q), table(160.45, -4.22), table(162.30, -4.20),
    chair(166.35, -5.80, Q), chair(166.35, -6.80, Q), table(166.62, -6.30), chair(165.03, -8.45, 0), chair(166.40, -8.05, Q),
    ['bubbler', 163.70, -4.22, .765, .344, 1.914, 2 * Q], ['toiletTable', 159.25, -8.65, 1.25, .60, 1.60, 0], ['bathScreens', 157.45, -7.60, 2.10, 2.60, 1.99, 0],
  ],
  [SA]: [['plinth', 158.90, -12.88, 1.80, .60, .81, Q], ['wash', 159.11, -11.35, .65, .48, 1.65, Q]],
  [SF]: [['plinth', 162.10, -12.88, 1.80, .60, .81, Q], ['wash', 162.32, -11.55, .65, .48, 1.65, Q]],
  [ELECTRIC]: [['cabinetOpen', 165.74, -12.09, 2.04, .986, 1.644, Q]],
  [TE]: [couch(153.86, -6.90, 0), couch(153.00, -13.50, 0), chair(153.36, -8.15, -Q), chair(153.36, -9.68, -Q), ...[-7.05, -8.42, -10.65, -11.95].map(y => chair(155.75, y, Q))],
  // To port, Paul Lee's F deck: two assistant second stewards inboard, clothes pressing room
  // outside them. The basins stand as the plan has them; the rest of the furniture is inferred.
  'f-electric-bath-centre': [['wash', 160.082, 6.498, .65, .48, 1.65, 3.142], ['bunk', 160.90, 4.06, 1.94, .73, 1.97, 0], ['cabinet', 163.38, 5.05, 1.09, .51, 1.17, Q]],
  'f-electric-bath-port': [['wash', 160.082, 9.566, .65, .48, 1.65, 3.142]],
};
const E3 = v => Math.round(v * 1e3) / 1e3;

export function turkishPlan(F, floor) {
  const redo = new Set([...GONE, ...NEW]), mine = id => redo.has(id), empty = new Set([...redo, ...Object.keys(THINGS)]);
  const fan = {type: 'door', start: -3.35, end: -2.624};
  F.rooms = F.rooms.filter(r => !mine(r.id));
  // Walls go that stand on a room of mine, and the fan room's side to it with the door that opened there.
  F.walls = F.walls.filter(w => !mine(w.room) && !w.shared?.some(mine) && !(w.room === FAN && w.p[1] === IN && w.q[1] === IN) && !(w.room === FAN && w.p[0] === 163.214 && w.q[0] === 163.214));
  F.leaves = F.leaves.filter(l => !mine(l.room) && !(l.room === FAN && Math.abs(l.y - IN) < .01));
  F.items = F.items.filter(i => !empty.has(i.parent));
  for (const [id, name, ring] of ROOMS) { const xs = ring.map(p => p[0]), ys = ring.map(p => p[1]); F.rooms.push({id, name, purpose: name, skin: 'cream', rise: null, a: Math.min(...xs), b: Math.max(...xs), lo: Math.min(...ys), hi: Math.max(...ys), ring, source: SRC, status: 'Plan interpretation'}); }
  for (const {p, q, shared, door} of [...WALLS, {p: [163.214, IN], q: [163.214, 1.168], shared: [FAN], door: {a: fan.start, b: fan.end, swing: 1}}]) {
    const k = p[0] === q[0] ? 1 : 0, at = v => k ? [p[0], v] : [v, p[1]], add = (a, b, more = {}) => b - a > .01 && F.walls.push({room: shared[0], p: at(a), q: at(b), shared, ...more});
    if (!door) { add(p[k], q[k]); continue; }
    add(p[k], door.a); add(door.a, door.b, {opening: {type: 'door', start: door.a, end: door.b, sill: 0, height: 2.02, status: door.curtain ? 'curtain' : 'inferred', source: SRC}}); add(door.b, q[k]);
    if (door.curtain) continue;
    const c = E3((door.a + door.b) / 2), w = E3(door.b - door.a), h = E3(c - (w / 2 - .088)), [x, y] = at(h), [cx, cy] = at(c);
    F.leaves.push({x, y, cx, cy, dx: k ? 0 : 1, dy: k, width: w, hinge: 1, reverse: false, travel: 1.571, sign: door.swing, room: shared[0]});
  }
  for (const [parent, list] of Object.entries(THINGS)) list.forEach(([kind, x, y, length, breadth, height, angle], i) => F.items.push({kind, x, y, z: E3(floor(x)), length, breadth, height, angle, parent, id: `F/${parent}/${kind}-${i + 1}`}));
  const named = (id, name) => Object.assign(F.rooms.find(r => r.id === id), {name, purpose: name, source: SRC});
  named('f-electric-bath-centre', 'Assistant second stewards · 2 places'); named('f-electric-bath-port', 'Clothes pressing room');
}
