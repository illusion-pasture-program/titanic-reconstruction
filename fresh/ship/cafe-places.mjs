// Where things stand in the Café Parisien of Titanic and in the wall it shares with the
// restaurant and the reception room. One table, laid into the plan, so that both faces of
// that wall have the same openings.
//
// How it was settled (crew/runs/photo-cafe-b.json, crew/photos/cafe.json, cafe-service.json):
//   along the ship  H1733's camera stands on the beams, and a beam stands on every frame. By
//              itself that is sure only up to a whole number of frames. The windows seen from
//              outside (side.mjs) say which: laid on them, the after edges of twelve piers of
//              the ship's side fall within .27 dots; one frame or one window off, .7 to 8.
//              The forward wall then comes out at 87.5, where the plan of B has it.
//   the bow    So the photograph has the bow of the restaurant and the lights forward of it
//              about 1.1 m forward of both plans (NARA B, Shipbuilder April 1912, Fig. 2). Their
//              distances from one another agree with the plans to .05. The photograph is of
//              the ship as built, and is followed.
//   behind the camera  The three lights abaft the bow are as far from it as Fig. 2 has them.
export const LINE = -8.61, AFT = 61.878, FORE = 87.623, SIDE = -13.78;
// Restaurant's forward partition: hidden in the photographs between 74.95 and 75.6; NARA B.
export const SCREEN = 75.16;
export const BOW = {x: 69.40, half: 2.70, deep: 1.12};
// Half breadth of the fields along the curve from its middle: wide light, narrow light,
// lattice, arched panel, lattice, and the lattice that runs out to the straight wall.
export const FIELDS = [.40, .94, 1.21, 1.99, 2.30];
const LIGHT = {sill: .93, height: 1.05}; // glass .98 to 1.94 over the deck
export const TRIO = [-.69, 0, .69].map((d, i) => ({d, w: i === 1 ? .54 : .33})), TRIOS = [65.25, 74.03];
export const ARCHES = {x: [77.80, 79.42, 81.05, 82.70], w: .60, sill: .76, height: 1.26};
export const DOORS = [{x: 76.32, w: 1.24, to: 'restaurant passage', status: 'photograph'}, {x: 85.78, w: 1.40, to: 'reception room', status: 'photograph'}];
export const AFTER_DOOR = {y: -11.30, w: .76}; // NARA B and Shipbuilder April 1912, Fig. 3
const SRC = 'H&W H1733 (st0213), st0216; plan of B';

const R3 = v => Math.round(v * 1e3) / 1e3;
export const RADIUS = (BOW.half ** 2 + BOW.deep ** 2) / 2 / BOW.deep;
const CY = LINE - BOW.deep + RADIUS, END = RADIUS * Math.asin(BOW.half / RADIUS);
const onArc = s => [R3(BOW.x + RADIUS * Math.sin(s / RADIUS)), R3(CY - RADIUS * Math.cos(s / RADIUS))];
export const CURVE = [-END, ...[...FIELDS].reverse().map(s => -s), ...FIELDS, END].map((s, i, l) => i === 0 ? [R3(BOW.x - BOW.half), LINE] : i === l.length - 1 ? [R3(BOW.x + BOW.half), LINE] : onArc(s));
// y of the middle line of the wall at x: straight, or out along the bow.
export const wallAt = x => Math.abs(x - BOW.x) >= BOW.half ? LINE : CY - Math.sqrt(RADIUS ** 2 - (x - BOW.x) ** 2);
export const isBow = w => [w.p, w.q].some(p => p[1] < LINE - .02 && p[1] > -12) && [w.p, w.q].every(p => p[1] > -12);

// What stood at the bow in the restaurant goes with it: tables of two, the round one, their chairs.
const MOVED = [[157, 178, 1.02], [179, 183, .55]];
export function cafePlaces(H) {
  const room = id => H.rooms.find(r => r.id === id), onLine = p => Math.abs(p[1] - LINE) < .002, inBow = p => p[1] < LINE - .002 && p[1] > -12;
  for (const [id, run] of [['b-restaurant', CURVE], ['b-cafe', [...CURVE].reverse()]]) {
    const r = room(id), at = r.ring.findIndex(inBow) - 1, n = r.ring.filter(inBow).length + 2;
    if (at < 0 || n < 5) throw Error(id + ': its ring has no bow to move');
    r.ring = [...r.ring.slice(0, at), ...run, ...r.ring.slice(at + n)];
  }
  const old = H.rooms.filter(r => ['b-restaurant', 'b-reception'].includes(r.id)), was = 74.925;
  for (const r of old) r.ring = r.ring.map(p => Math.abs(p[0] - was) < .002 ? [SCREEN, p[1]] : p);
  // The wall itself is written anew.
  const mine = w => w.shared?.includes('b-cafe') && [w.p, w.q].every(p => onLine(p) || inBow(p)), gone = H.walls.filter(mine);
  if (!gone.length) throw Error('No wall between the café and the restaurant');
  H.walls = H.walls.filter(w => !mine(w));
  for (const w of H.walls) for (const k of ['p', 'q']) if (Math.abs(w[k][0] - was) < .002 && w.shared?.includes('b-reception')) w[k] = [SCREEN, w[k][1]];
  const put = (owner, p, q, opening) => H.walls.push({room: owner, p, q, shared: [owner, 'b-cafe'], ...(opening ? {opening} : {})});
  const glazed = o => ({type: 'window', status: 'photograph', source: SRC, plain: true, glass: 'glass', ...o});
  // Openings [middle, breadth, record] along one straight stretch.
  const stretch = (a, b, holes) => {
    const at = v => [R3(v), LINE], marks = holes.map(([m, w, o]) => ({a: m - w / 2, b: m + w / 2, o})).sort((p, q) => p.a - q.a);
    let x = a; const solid = to => { for (const [u, v] of x < SCREEN && to > SCREEN ? [[x, SCREEN], [SCREEN, to]] : [[x, to]]) if (v - u > .001) put((u + v) / 2 < SCREEN ? 'b-restaurant' : 'b-reception', at(u), at(v)); };
    for (const m of marks) { if (m.a < x - .001) throw Error(`café wall: an opening at ${m.a.toFixed(2)} runs into the one before it`); solid(m.a); put(m.a < SCREEN ? 'b-restaurant' : 'b-reception', at(m.a), at(m.b), {...m.o, start: R3(m.a), end: R3(m.b)}); x = m.b; }
    solid(b);
  };
  const trio = (x, status) => TRIO.map(t => [x + t.d, t.w, glazed({...LIGHT, status})]);
  stretch(AFT, CURVE[0][0], trio(TRIOS[0], 'inferred'));
  stretch(CURVE.at(-1)[0], FORE, [...trio(TRIOS[1], 'photograph'), ...ARCHES.x.map(x => [x, ARCHES.w, glazed({sill: ARCHES.sill, height: ARCHES.height, arched: true})]), ...DOORS.map(d => [d.x, d.w, {type: 'door', sill: 0, height: 2.0, status: d.status, source: SRC}])]);
  for (let i = 1; i < CURVE.length; i++) {
    const p = CURVE[i - 1], q = CURVE[i], k = i - FIELDS.length - 1; // 0 the wide light, -1 and 1 the narrow ones
    if (Math.abs(k) > 1) { put('b-restaurant', p, q); continue; }
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), w = k ? .37 : .62, on = s => [R3(p[0] + (q[0] - p[0]) * s / l), R3(p[1] + (q[1] - p[1]) * s / l)], a = on((l - w) / 2), b = on((l + w) / 2);
    put('b-restaurant', p, a); put('b-restaurant', a, b, glazed(LIGHT)); put('b-restaurant', b, q);
  }
  // Single door in the after wall.
  const after = H.walls.find(w => w.shared?.includes('b-cafe') && !w.opening && w.p[0] === AFT && w.q[0] === AFT), lo = R3(AFTER_DOOR.y - AFTER_DOOR.w / 2), hi = R3(AFTER_DOOR.y + AFTER_DOOR.w / 2);
  if (!after) throw Error('The café has no after wall');
  const [y0, y1] = [after.p[1], after.q[1]].sort((a, b) => a - b);
  H.walls.splice(H.walls.indexOf(after), 1, {...after, p: [AFT, y0], q: [AFT, lo]}, {...after, p: [AFT, lo], q: [AFT, hi], opening: {type: 'door', start: lo, end: hi, sill: 0, height: 2.0, status: 'measured', source: 'NARA plan of B'}}, {...after, p: [AFT, hi], q: [AFT, y1]});
  // Furniture.
  for (const i of H.items) if (i.parent === 'b-restaurant') { const n = +i.id.split('-').pop(), m = MOVED.find(([a, b]) => n >= a && n <= b); if (m) i.x = R3(i.x + m[2]); }
  H.items = [...H.items.filter(i => i.parent !== 'b-cafe'), ...tables()];
}

// Tables: round .86, square .75, .70 high, four chairs to each, armchairs and side chairs mixed.
// [x, y, round, status]. Those the photographs do not reach go on at the same step.
export const STAND = {x: 78.88, y: -11.27, long: 1.15, broad: .80};
export const DRESSER = {from: -11.79, to: -10.36, deep: .42, top: 1.70};
export const RUNNER = {a: 62.5, b: 84.4, lo: -11.75, hi: -10.43};
export const TABLES = [
  ...[[63.2, -9.95, 1, 'inferred'], [65.2, -9.95, 0, 'inferred'], [67.3, -10.35, 1, 'photograph'], [69.3, -10.30, 0, 'photograph'], [71.1, -10.40, 1, 'photograph'], [73.2, -9.95, 0, 'inferred'], [77.4, -9.95, 1, 'inferred'], [79.75, -9.95, 0, 'inferred'], [81.8, -9.95, 1, 'inferred']],
  ...[63.1, 65.1, 67.2, 69.1, 71.2, 73.3, 75.3, 77.3, 79.3, 81.3, 83.3].map((x, i) => [x, -12.55,i % 2 && i < 5 || i >= 5 ? 1 : 0, x > 67 && x < 73.5 ? 'photograph' : 'inferred']),
];
const SIZE = {wickerSide: [.48, .492, .84], wickerArm: [.60, .58, .84]};
// Seats read in H1733, in the order forward, aft, port, starboard: a armchair, s side chair,
// - none. The one forward of the table under the camera would fill the foreground; none is there.
const SEATS = {'67.3,-10.35': 'ssas', '67.2,-12.55': 'asaa', '65.1,-12.55': '-sas'};
export function tables() {
  const out = [], add = (kind, x, y, angle, [length, breadth, height], status) => out.push({kind, x: R3(x), y: R3(y), z: 22.4, length, breadth, height, angle, parent: 'b-cafe', id: `B/b-cafe/${kind}-${out.length + 1}`, status, inferred: status === 'inferred'});
  add('cafeStand', STAND.x, STAND.y, 0, [STAND.long, STAND.broad, 1.37], 'photograph');
  TABLES.forEach(([x, y, round, status], n) => {
    add(round ? 'cafeRound' : 'cafe', x, y, 0, round ? [.86, .86, .70] : [.75, .75, .70], status);
    const d = round ? .62 : .58, bow = y - .0 > -11.5 && Math.abs(x - BOW.x) < 1.2; // before the deepest part of the bow no chair goes behind the table
    [[d, 0, 1.571], [-d, 0, -1.571], [0, d, 3.142], [0, -d, 0]].forEach(([u, v, a], k) => { const seen = SEATS[[x, y]]?.[k]; if (seen === '-' || !seen && k === 2 && bow) return; const arm = seen ? seen === 'a' : (n * 2 + k) % 5 < 3; add(arm ? 'wickerArm' : 'wickerSide', x + u, y + v, a, arm ? SIZE.wickerArm : SIZE.wickerSide, status); });
  });
  return out;
}
