// Doors, windows and wall lamps of the after deck houses, put where the photographs
// of Titanic have them. The plan data guessed most of them: three square windows on
// every wall. This module mends the plan in place, once, when it is loaded; every
// module that draws or reads those walls imports it (owner's notes 24, 25, 26, 31).
//
// How a station was read: fresh/crew/tools/houses-rect.py lays a photograph on the
// plane of a wall. st0386 was taken a little from aft and its camera in compare.json
// is fitted to the ship's side, so each wall was set by its own two corners: the
// officers' mess by 110.25 and 115.05, both 1.05 forward of the reading.
import {plan, POOP_FRONT} from './plan.mjs';
import {readings} from './readings.mjs';
import {FRONT} from './side.mjs';
import {ENTRY_HOUSE} from './photo-places.mjs';

const HOUSE = plan.houses.boat, E3 = v => Math.round(v * 1e3) / 1e3;

// Clears the openings of a wall between a and b, and cuts new ones. `k` is the axis
// the wall runs along (0 or 1) and `at` its place on the other. A wall keeps its room:
// an opening that would run over the end of a room is refused.
export function cut(walls, {k, at, from, to, openings, room}) {
  const on = w => (!room || w.room === room) && Math.abs(w.p[1 - k] - at) < .02 && Math.abs(w.q[1 - k] - at) < .02 && Math.min(w.p[k], w.q[k]) > from - .02 && Math.max(w.p[k], w.q[k]) < to + .02;
  const old = walls.filter(on); if (!old.length) throw Error(`No wall at ${at} from ${from} to ${to}`);
  const first = walls.indexOf(old[0]), point = v => k ? [at, v] : [v, at], runs = [];
  for (const w of [...old].sort((a, b) => Math.min(a.p[k], a.q[k]) - Math.min(b.p[k], b.q[k]))) {
    const a = Math.min(w.p[k], w.q[k]), b = Math.max(w.p[k], w.q[k]), last = runs.at(-1);
    if (last && last.w.room === w.room && a - last.b < .011) last.b = b; else runs.push({a, b, w});
  }
  const left = [...openings], fresh = [];
  for (const r of runs) {
    const {opening, ...blank} = r.w; void opening; let from = r.a;
    const put = (a, b, o) => { if (b - a > .001) fresh.push({...blank, p: point(E3(a)), q: point(E3(b)), ...o && {opening: {...o, start: E3(a), end: E3(b)}}}); };
    for (const o of left.filter(o => o.mid > r.a && o.mid < r.b).sort((a, b) => a.mid - b.mid)) {
      const {mid, w, ...rest} = o, a = mid - w / 2, b = mid + w / 2; if (a < from + .02 || b > r.b - .02) throw Error(`Opening at ${mid} does not fit its wall ${r.a} to ${r.b}`);
      put(from, a); put(a, b, rest); from = b; left.splice(left.indexOf(o), 1);
    }
    put(from, r.b);
  }
  if (left.length) throw Error('No room for the opening at ' + left[0].mid);
  for (const w of old) walls.splice(walls.indexOf(w), 1);
  walls.splice(first, 0, ...fresh);
}

// Moves the ends of an opening, and with them the ends of the blank wall beside it.
export function resize(walls, w, k, a, b) {
  const o = w.opening, old = [o.start, o.end], to = [E3(a), E3(b)], on = v => Math.abs(v.p[1 - k] - w.p[1 - k]) < 2e-3 && Math.abs(v.q[1 - k] - w.q[1 - k]) < 2e-3;
  for (const v of walls) if (on(v) && (v === w || !v.opening)) for (const e of ['p', 'q']) old.forEach((x, i) => { if (Math.abs(v[e][k] - x) < 2e-3) v[e] = v[e].map((c, j) => j === k ? to[i] : c); });
  [o.start, o.end] = to;
}
// Windows of the lounge and the reading room. The plan had them from .71 to 2.48, inferred.
// Clear casements outside and leaded lights inside hang in one opening, as in the smoking
// room close by (H1519, H1520, Olympic): st0399 (Titanic) has the frame from 1.06 to 2.75 or
// a little more, its bar at 2.39; inside, Olympic's own woodwork at Alnwick (taken square on, scaled
// by the 1.46 between two windows) has glass from 1.00 to 1.03 up, Fig. 79 .96. The boat deck lies
// 2.896 up here. Frame 1.01 broad with 1.46 from middle to middle: the woodwork; st0399 agrees.
// Fig. 80 and the woodwork have those in the slanting sides of a bay three quarters as broad.
// The reading room: Fig. 81 has the foot on the cap of the dado; head as in the lounge, inferred;
// widths as the plan had them.
export const LOUNGE = {w: .97, slant: .76, sill: 1.08, head: 2.74, bar: 2.39, reading: .87};
function lounging(walls, w) {
  const o = w.opening, L = LOUNGE, sill = w.room === 'a-reading' ? L.reading : L.sill;
  if (w.room === 'a-lounge') {
    const old = [w.p, w.q], m = [0, 1].map(j => (w.p[j] + w.q[j]) / 2), l = Math.hypot(w.q[0] - w.p[0], w.q[1] - w.p[1]), k = (o.start === undefined ? L.slant : L.w) / l;
    const to = old.map(p => p.map((c, j) => E3(m[j] + (c - m[j]) * k))), near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 2e-3;
    for (const v of walls) if (v === w || !v.opening && v.room === w.room) for (const e of ['p', 'q']) { const i = old.findIndex(p => near(p, v[e])); if (i >= 0) v[e] = [...to[i]]; }
    if (o.start !== undefined) [o.start, o.end] = [w.p[0], w.q[0]].sort((a, b) => a - b);
  }
  Object.assign(o, {sill, height: E3(L.head - sill), status: w.room === 'a-reading' ? 'Fig. 81, Olympic' : 'st0399; Alnwick, Olympic'});
}
// How far the plate of the houses abaft the first-class entrance stands out from the line of the plan.
export const PLATE = .049;
// Doorway from the after deck into each veranda, st0401. The plan data had 5.4 to 7.5 from
// the middle line, inferred. The photograph was taken on the tongue of A that runs aft
// between the wells (NARA 5722336): no side of the locker shows beside its corner. From
// there the doorway lies 5.0 to 7.5 from the middle line and is 2.4 high, corners .42.
export const VERANDA = {x: 56.054, y: 6.275, w: 2.45, h: 2.42, r: .42};
export const RECESS_WINDOW = {x: 95.07, y: 6.745, w: .63, foot: .87, h: 1.43};

// `housed`: houses.mjs draws what stands in the opening, and cabins.mjs leaves it alone.
const SIDE = 'st0386', arch = (mid, status, more = {}) => ({mid, w: .66, type: 'window', sill: .80, height: 1.57, arched: true, housed: true, glass: 'window', status, ...more});
const door = (mid, status, more = {}) => ({mid, w: .76, type: 'door', sill: 0, height: 1.93, status, ...more});
// Panes (`panes`, drawn by houses.mjs). 'fan', without a word here: three lights broad and three
// high, and over them a small arch with two rays. So Rau has the second-class house close by
// (Olympic), and so are the gymnasium's (st0400). In the house of funnel 3 and the
// engineers' smoking room no picture shows a bar (st0386 is too small): inferred.
// 'two': one light under the arch and one below it, corners of the foot round. So Rau has the
// after wall of the house by the engine skylight, and st0394 (Titanic) its broad frame and round corners.
// The second-class house: Rau (Olympic) for size and place, st0256 and `stern` for the
// same arched windows on Titanic.
// Sill and head were .17 higher (Rau: foot 28.87, head 30.40). In st0393 and st0394 the wall
// is blank from its forward corner to x 62.35, so Titanic's pair stands 1.05 aft of
// Olympic's (62.95 and 61.16), with their distance kept.
const tall = (mid, status) => arch(mid, status, {w: .76, sill: .75, height: 1.50});
if (!HOUSE.mended) {
  HOUSE.mended = true; const W = HOUSE.walls, at = (k, at, from, to, openings, room) => cut(W, {k, at, from, to, openings, room});
  // Second-class entrance. After wall: one arched window amidships (stern, st0249).
  // The square opening beside it is higher: it belongs to a trunk on the roof.
  at(1, 55.876, -3.16, 3.16, [arch(0, 'stern and st0249', {w: .62})], 'second-house');
  for (const s of [-1, 1]) at(0, s * 3.16, 55.876, ENTRY_HOUSE.b, [door(57.738, 'inferred', {w: 1.05, height: 2.02}), tall(60.11, s > 0 ? 'inferred' : 'Rau, Olympic'), tall(61.90, s > 0 ? 'st0256' : 'Rau, Olympic')], 'second-house');
  // House of funnel 4: a door with a grille aft (st0394), and three low openings
  // abreast of the funnel. Both st0393 and st0394 put those at 75.5 to 78, not at 81.5.
  at(1, 71.314, -3.057, 3.057, [door(.45, 'st0394', {height: 1.834, leaf: 'steel', grille: 'small', hand: 'port'})], 'games-store');
  // They are narrow, with as much plate between them as they are broad; each side by its
  // own picture, set against the corner of the house and the lamps in the same picture.
  const low = {'-1': [76.40, 77.08, 77.95], 1: [76.45, 77.42, 78.40]}, slits = k => low[k].map(mid => ({mid, w: .46, type: 'window', sill: .39, height: .77, glass: 'void', status: k < 0 ? 'st0393' : 'st0394'}));
  for (const y of [-3.057, 3.057]) { at(0, y, 81.382, 85.282, y < 0 ? [door(84.261, 'NARA', {w: .80, height: 1.834, leaf: 'steel'})] : [], 'fan-forward'); at(0, y, 76.139, 81.382, [...slits(Math.sign(y)), ...y > 0 ? [door(80.72, 'NARA', {w: .66, sill: .838, deck: true, height: 1.834, leaf: 'steel'})] /* level with the raised roof; head of the round stair from the galley, ways-plan.mjs; in st0394 the motor of the fan hides the place */ : []], 'turbine-top'); }
  // The second door to starboard has a louvre in its head: st0393.
  for (const w of W) if (w.opening?.type === 'door' && w.room === 'fan-flat' && Math.abs(w.p[1] + 3.057) < .02) w.opening.grille = true;
  // On the side doors of this house the plate for the hand stands at the after edge, on both sides (st0393, st0394).
  for (const w of W) if (w.opening?.type === 'door' && [w.p, w.q].every(p => p[0] > 71.35 && p[0] < 85.3 && Math.abs(Math.abs(p[1]) - 3.057) < .02)) w.opening.hand = 'aft';
  // Those side doors lie flush in the wall and are painted with it: only a hair line and a
  // long dark handle show (st0393, st0394). Drawn in trades/deck-walls.mjs.
  for (const w of W) if (w.opening?.type === 'door' && [w.p, w.q].every(p => p[0] > 71.35 && p[0] < 74.5 && Math.abs(Math.abs(p[1]) - 3.057) < .02)) Object.assign(w.opening, {housed: true, leafed: true});
  // Houses abreast of the engine skylight. The round fitting between window and
  // corner is a lamp on the wall, not a light through it.
  // Measured on the wall itself, in breadths of the window (.61): crown .27 to .32 over the
  // middle of the lamp; to port 1.6 from the lamp and .3 clear of the ladder, to starboard only
  // .94 from the lamp and 2.1 from the corner. Rau has the starboard one near its lamp too (Olympic).
  for (const s of [-1, 1]) at(1, 94.172, s < 0 ? -6.68 : 3.12, s < 0 ? -3.12 : 6.68, [arch(s < 0 ? -4.68 : 4.216, 'st0393/0394', {w: .61, sill: 1.22, height: 1.04, panes: 'two'})], s < 0 ? 'after-tank' : 'port-tank');
  // The door of the port tank room. NARA 5722336 and The Shipbuilder have it forward of the rail across the
  // deck, at about 97.3, hung at the forward edge and opening outward. At 96.02, inferred, a stanchion of that
  // rail stood before it. It stands as far forward as the drinking-water tank within lets it (its after side,
  // inferred, is at 97.33 and its pipes are solved). The starboard one, drawn at 96.5, stays at 95.02 for its tank.
  at(0, 6.68, 94.172, 102.413, [door(96.80, 'inferred', {w: .80, height: 2.02, leaf: 'steel', hand: 'aft'})], 'port-tank');
  at(0, -6.68, 97.045, 102.413, [arch(98.25, SIDE), door(99.55, 'inferred', {w: .80, leaf: 'steel'}), arch(101.0, SIDE)], 'engineers-smoking');
  // House of funnel 3: pantry one arched window; mess one, and a lower square opening
  // forward, of which the rail hides the foot. No door: on the NARA plan the ladder to A
  // lies along this wall, and the mess is entered through its after wall, at y -5.5.
  at(0, -5.066, 107.547, 110.247, [arch(108.4, SIDE)], 'officers-pantry');
  at(0, -6, 110.247, 115.052, [arch(111.0, SIDE), arch(114.45, SIDE + ' for place and head; NARA 5722336 for no door; the sill is inferred', {w: .74, sill: .95, height: 1.05, arched: false})], 'officers-mess');
  // After wall of A, st0374 by its own camera: a flush white door between two pairs of
  // screens under the deck, and outside them an arched window (to port mirrored).
  for (const w of plan.houses.A.walls) if (w.opening && Math.abs(w.p[0] - 53.161) < .01 && Math.abs(w.q[0] - 53.161) < .01) {
    const o = w.opening; if (o.type === 'door') o.leaf = 'steel'; else Object.assign(o, o.sill > 1.9 ? {housed: true, glass: 'screen'} : {housed: true, arched: true, sill: 1.25, height: 1.05});
    o.status = 'st0374';
  }
  // What trades/deck-windows.mjs hangs, each measured in Titanic's photographs. `fitted`:
  // front.mjs leaves the hole empty; `leafed`: its door is that trade's. The front of the ship
  // is drawn from the readings and the rooms from the plan, so both are set, alike.
  for (const list of [{boat: W, A: plan.houses.A.walls}, {boat: readings.boat.walls, A: readings.A.walls}]) {
    const all = (d, test) => list[d].filter(w => w.opening && test(w, w.opening)), along = (w, k, at) => Math.abs(Math.abs(w.p[1 - k]) - at) < .02 && Math.abs(Math.abs(w.q[1 - k]) - at) < .02;
    // Officers' windows: frame 1.11 to 2.095 over the deck (st0403, st0286). The hole is the plate's, behind its flange.
    for (const w of all('boat', (w, o) => along(w, 0, 6.79) && o.type !== 'door' && o.sill > 1 && o.start > 160 && o.end < 194.9)) Object.assign(w.opening, {fitted: 'officers', type: 'window', sill: 1.13, height: .925});
    // Their doors: a leaf .672 broad, .18 to 1.918, in a frame of .048 within the hole (st0403; port mirrored, inferred).
    for (const w of all('boat', (w, o) => along(w, 0, 6.79) && o.sill < .05 && o.end > 179 && o.end < 180.5)) { resize(list.boat, w, 0, w.opening.end - .782, w.opening.end); Object.assign(w.opening, {fitted: 'door', leafed: true, height: 1.96}); }
    // French windows of the staterooms on A, FRONT.A in side.mjs; the sides after the front, inferred.
    const FRENCH = FRONT.A;
    for (const w of all('A', (w, o) => o.sill > .9 && (along(w, 1, 199.313) || along(w, 0, 9.362) && o.start > 165))) { const k = along(w, 1, 199.313) ? 1 : 0, m = (w.opening.start + w.opening.end) / 2; resize(list.A, w, k, m - FRENCH.w / 2, m + FRENCH.w / 2); Object.assign(w.opening, {fitted: 'french', sill: FRENCH.sill, height: E3(FRENCH.head - FRENCH.sill)}); }
  }
  for (const w of plan.houses.A.walls) if (w.opening?.type === 'window' && /^a-(lounge|reading)$/.test(w.room)) lounging(plan.houses.A.walls, w);
  // Windows of A 36 and its bath, seen edge on in st0312: feet .96, heads 2.53 to 2.58 over the
  // deck. The plan data gave every such window .98 and 1.19 for want of evidence. Their
  // stations stay: seen so flat, one dot is .13 m along the wall. A 37 to starboard mirrored.
  for (const w of plan.houses.A.walls) if (w.opening?.type === 'window' && [w.p, w.q].every(p => Math.abs(Math.abs(p[1]) - 9.777) < .02 && p[0] > 89.6 && p[0] < 95.1)) Object.assign(w.opening, {sill: .96, height: 1.60, status: w.p[1] > 0 ? 'st0312' : 'st0312, mirrored'});
  // The gymnasium's door, st0400: the plate runs on to 154.21, where the plan had the hole
  // from 153.83; the leaf hangs at the forward jamb and stands before the wall of the porch.
  for (const list of [W, readings.boat.walls]) for (const w of list) if (w.room === 'gymnasium' && w.opening?.type === 'door' && Math.abs(w.p[1] + 8.382) < .02 && Math.abs(w.q[1] + 8.382) < .02) { resize(list, w, 0, 154.26, 155.04); Object.assign(w.opening, {leafed: true, height: 2.17, status: 'st0400'}); }
  for (const w of plan.houses.A.walls) if (w.opening?.type === 'door' && Math.abs(w.p[0] - 53.161) < .01 && Math.abs(w.q[0] - 53.161) < .01) Object.assign(w.opening, {leafed: true, housed: true, height: 2.07});
  for (const k of [-1, 1]) cut(plan.houses.A.walls, {k: 1, at: VERANDA.x, from: k < 0 ? -12 : 3.1, to: k < 0 ? -3.1 : 12, room: k < 0 ? 'a-palm-starboard' : 'a-palm-port', openings: [{mid: k * VERANDA.y, w: VERANDA.w, type: 'door', sill: 0, height: VERANDA.h, housed: true, leafed: true, status: k < 0 ? 'st0401' : 'st0401, mirrored'}]});
  // Arched window of cabin A-36 in the wall that closes the port recess aft, st0399 by deck-a's
  // camera (board 2309): edge at 7.06, foot .87, crown 2.30. A bay hides its inner side; the bend
  // of its head has a radius of .31. A-37 to starboard mirrored, inferred.
  for (const k of [-1, 1]) cut(plan.houses.A.walls, {k: 1, at: RECESS_WINDOW.x, from: k < 0 ? -7.33 : 6.19, to: k < 0 ? -6.19 : 7.33, room: k < 0 ? 'cabin-a-37' : 'cabin-a-36', openings: [{mid: k * RECESS_WINDOW.y, w: RECESS_WINDOW.w, type: 'window', sill: RECESS_WINDOW.foot, height: RECESS_WINDOW.h, arched: true, housed: true, status: k > 0 ? 'st0399' : 'st0399, mirrored: inferred'}]});
  // The side of the locker (4.56) meets the wall beside that doorway: divided there, or the
  // half metre outside the locker is taken for its inside and gets no plate.
  for (const w of plan.houses.A.walls.filter(w => !w.opening && [w.p, w.q].every(p => Math.abs(p[0] - VERANDA.x) < .02))) {
    const y = Math.sign(w.p[1]) * 4.56, [lo, hi] = [w.p[1], w.q[1]].sort((a, b) => a - b); if (y < lo + .02 || y > hi - .02) continue;
    plan.houses.A.walls.push({...w, p: [w.p[0], y], q: [...w.q]}); w.q = [w.q[0], y];
  }
  for (const w of W) if (w.opening?.type === 'door' && ['games-store', 'fan-flat', 'deck-store', 'after-tank', 'port-tank', 'officers-mess', 'officers-pantry', 'deck-chairs', 'fan-forward'].includes(w.room)) w.opening.leaf ??= 'steel';
}

// Outer corners of the after houses that are round and not square. cabins.mjs ends its
// walls r short of them, upper.mjs rounds the roof and trades/deck-walls.mjs draws the
// plate. st0393 and st0394 show both after corners of the house of funnel 4; Rau
// (Olympic) shows it too, and the corners of the houses fore and aft of it. The radius
// is that of the officers' house.
export const ROUNDED = [-1, 1].flatMap(s => [
  {d: 'boat', x: 71.314, y: s * 3.057, r: .30, roof: 'games-store', seen: 'st0393 and st0394'},
  {d: 'boat', x: ENTRY_HOUSE.b, y: s * 3.16, r: ENTRY_HOUSE.r, roof: 'second-house', forward: true, seen: 'NARA'},
  {d: 'boat', x: 94.172, y: s * 6.68, r: .30, roof: s < 0 ? 'after-tank' : 'port-tank', seen: 'Rau, Olympic', sister: true},
  // On A the block of A 36 and A 37 with their baths, and the cloak rooms by the lounge: drawn
  // round in Titanic's own plan (NARA), to both sides. st0312 has the corner at 89.68 as a broad
  // quarter round, st0399 the one at 95.07, .4 of radius; the plan gives .4 to .5.
  {d: 'A', x: 89.683, y: s * 9.777, r: .40, seen: s > 0 ? 'NARA; st0312' : 'NARA'},
  {d: 'A', x: 95.07, y: s * 9.777, r: .40, forward: true, seen: s > 0 ? 'NARA; st0399' : 'NARA'},
  {d: 'A', x: s > 0 ? 111.274 : 111.419, y: s * 8.34, r: .40, seen: 'NARA'}, // to starboard the room begins .145 farther forward
]);
// How far a wall of deck d is cut back at p.
// The third-class entrance on C under the poop is round at its two outer corners: POOP_FRONT.
export const roundAt = (d, p) => d === 'C' && Math.hypot(22.994 - p[0], 4.291 - Math.abs(p[1])) < .03 ? POOP_FRONT.corner : ROUNDED.find(c => c.d === d && Math.hypot(c.x - p[0], c.y - p[1]) < .03)?.r ?? 0;

// Lamps on the walls of the houses: [x, y, height over the deck, way out, status].
// A round glass in an iron ring that looks out from the wall. Those by the officers and
// the gymnasium stand under a sheet that shuts them off from the bridge (st0403, st0400,
// H1523); those of the second-class entrance hang from a bent pipe (Rau, st0256). In
// st0386 they are the black dots beside the windows.
export const WALL_LAMPS = [
  {x: 182.50, y: -6.79, h: 1.90, out: [0, -1], hood: true, seen: 'st0403', on: 0}, {x: 189.95, y: -6.79, h: 1.93, out: [0, -1], hood: true, seen: 'st0403', on: 0},
  // To port one only: between the windows at 188.65 and 190.35, where a second was copied
  // from starboard, the wall is bare up to 2.0 in st0286, st0287 and st0288.
  {x: 183.30, y: 6.79, h: 1.90, out: [0, 1], hood: true, seen: 'inferred from starboard', on: 0},
  {x: 143.15, y: -8.382, h: 2.02, out: [0, -1], hood: true, seen: 'st0386'}, {x: 150.47, y: -8.382, h: 2.02, out: [0, -1], hood: true, seen: 'st0386 and st0400'},
  {x: 112.2, y: -6, h: 2.12, out: [0, -1], seen: 'st0386'},
  {x: 94.172, y: -5.71, h: 1.95, out: [-1, 0], seen: 'st0393'}, {x: 94.172, y: 5.71, h: 1.95, out: [-1, 0], seen: 'st0394'},
  {x: 71.314, y: -.35, h: 2.55, out: [-1, 0], seen: 'st0393'},
  {x: 73.0, y: -3.057, h: 2.60, out: [0, -1], seen: 'st0393'}, {x: 76.5, y: -3.057, h: 2.60, out: [0, -1], seen: 'st0393'},
  {x: 71.95, y: 3.057, h: 2.60, out: [0, 1], seen: 'st0394'}, {x: 77.0, y: 3.057, h: 2.60, out: [0, 1], seen: 'st0394'},
  {x: 55.876, y: -2.05, h: 2.16, out: [-1, 0], seen: 'st0249'}, {x: 55.876, y: 2.05, h: 2.16, out: [-1, 0], seen: 'st0249'},
  // Midway between the two windows, level with the foot of their fans (Rau): was .27 forward of that and .2 higher.
  {x: 61.01, y: -3.16, h: 1.95, out: [0, -1], pipe: true, seen: 'Rau', sister: true}, {x: 61.01, y: 3.16, h: 1.95, out: [0, 1], pipe: true, seen: 'st0256'},
];

// What stands on the roof of the second-class entrance: two trunks with a wide mouth
// aft, over its after corners, and between them, further forward, the house of the lift
// gear with a door aft and a round light to starboard. st0249 and st0331 show all three,
// `stern` and st0386 one each; the two broadside readings of the lift house agree with
// the lift under it, x 59.6 to 61.9.
export const TRUNKS = {a: 55.93, b: 57.5, lo: 1.30, hi: 2.98, h: 1.27, mouth: {lo: 1.42, hi: 2.76, foot: .08, head: 1.12}};
export const LIFT_HOUSE = {a: 58.9, b: 62.5, half: 1.0, h: 2.25, door: {y: .1, w: .52, h: 1.6}, light: {x: 60.05, h: 1.55, r: .18}};
