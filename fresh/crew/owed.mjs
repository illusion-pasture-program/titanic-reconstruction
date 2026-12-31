// What each class of room is owed, and what each system must reach: the two tables, and the
// count of what stands against them. Held by tests/fresh-owed.test.js and
// tests/fresh-whole-systems.test.js.
//
//   node fresh/crew/owed.mjs             what is missing today, by thing and class
//   node fresh/crew/owed.mjs --shrink    strike from the list what has since been built
//
// What is missing stands in owed-missing.json. That list may only grow shorter: --shrink
// lowers and strikes, and never adds. PACK=<pack> counts another build; the list is struck
// for things only from fresh-draft, the build everyone shares, and for runs at any time.
//
// For makers. A thing counts by the name of its kind (`kind` below; what follows @ is free).
// It belongs to the room of its part if the part is called cabins/<deck>/<room>[/...], else
// to the room it stands in. Name the part so wherever a thing hangs on a wall between two
// rooms, and for a number, which hangs outside its room.
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {partOf} from '../app/bits.ts';
import {plan, rooms, roomOf, itemsIn, inside} from '../ship/plan.mjs';
import {entries, listOf} from '../ship/networks.mjs';
import {SOURCES} from '../ship/systems.mjs';
import {TABLE_FROM, tabled} from '../ship/trades/cabin-third-rule.mjs';
import {AREA, PHOTO, need, served} from './tools/ventilation-rooms.mjs';

const at = p => fileURLToPath(new URL(p, import.meta.url)), json = p => JSON.parse(readFileSync(at(p), 'utf8')), L = v => [].concat(v ?? []);
export const LIST = at('./owed-missing.json'), SHARED = 'fresh-draft', PACK = process.env.PACK ?? SHARED;
export const packed = existsSync(at(`../../public/${PACK}/spots.bin`)) && existsSync(at(`../../public/${PACK}/ship.json`));

// --- rooms ---------------------------------------------------------------------
export const CLASSES = ['first', 'convertible', 'second', 'third', 'uncertain', 'crew'];
export const classOf = (p = '') => /convertible/.test(p) ? 'convertible' : /first-class stateroom|unnumbered stateroom/.test(p) ? 'first' : /second-class stateroom/.test(p) ? 'second' : /third-class stateroom/.test(p) ? 'third' : /stateroom/.test(p) ? 'uncertain' : /sleeping|cabin$|quarters|accommodation|pilot|places/.test(p) && !/lavator|wash|access/.test(p) ? 'crew' : null;

// Berths by room (tools/fittings-places.mjs).
const places = new Map(json('./runs/fittings.json').places.map(p => [p.room, p])), berths = r => places.get(r.id)?.berths ?? 0;
// How many of the crew sleep in a room, by the plan: eleven of their rooms are not in that list.
const sleepers = r => itemsIn(r.id).reduce((s, i) => s + (/^(steerage|cot|bunk)$/.test(i.kind) ? 2 : /^(berth|bed|singleRack)$/.test(i.kind) ? 1 : 0), 0);
const one = () => 1, all = (...c) => Object.fromEntries(c.map(k => [k, one])), each = (f, ...c) => Object.fromEntries(c.map(k => [k, f]));

// 23 small rooms along the port side of E are called second class by the plan data. Plate IV
// writes 3RD CLASS PERMANENT over them, and the British report has its 19 second-class rooms
// of E to starboard: they are owed what third class is.
export const thirdPermanent = r => r.d === 'E' && /second-class stateroom/.test(r.purpose) && roomOf(r.id).mid[1] > 0;

// Fifteen small first-class rooms in which White Star's plan of December 1911 draws neither sofa nor
// chair, while it draws every other piece in them. The plan wins (the lead, 24 December 2026):
// no seat is owed there. As read: runs/cabins-first-plan.json; kept true by tests/fresh-cabin-first.test.js.
const unseated = new Set([...['aft', 'middle', 'forward'].flatMap(a => ['port', 'starboard'].map(b => `boat-unnumbered-stateroom-${a}-${b}-as-drawn`)), ...['b-3', 'b-4', 'b-54', 'b-93', 'b-94', 'b-95', 'b-96', 'e-43', 'e-44'].map(k => 'cabin-' + k)]);

// The rule. `to`: how many of it a room of that class is owed.`not`: classes that are not
// owed it, and why. `like`: the kinds that count, those that stand already among them.
export const OWED = [
  {what: 'seat', kind: 'prop/chair-cane, sofa-berth-second, form-deal', like: /(chair|sofa|sofaBerth|settee|stool|bench|easy|tub|flap-seat|form|form-deal)\b(?!.*lamp)|suiteSofa|salonChair|settee-|sofa-|chair-/i, but: /deck-chair|curtain/, to: {...all('first', 'convertible', 'second', 'crew'), first: r => +!unseated.has(r.id), second: r => +!thirdPermanent(r)}, not: {third: 'A flap seat is known for some rooms only (H1359)'}, status: 'sister', source: 'Shipbuilder 1911 Figs. 99 and 108 (first); second-class cabin, other/gaps-quarters/img/cE89.jpg; crew: inferred, a form or chair to a room', issue: 773, reason: 'Filled from the plan, which draws no loose chair; second-class sofa made, not yet placed'},
  {what: 'wardrobe or hook', kind: 'prop/wardrobe-second, hook-double-dark', like: /wardrobe|hook|press\b|lockers/i, but: /hook-deck|lamp-hook/, to: all('first', 'convertible', 'second', 'third', 'crew'), status: 'sister', source: 'White Star plan of December 1911 (first); 1935 sale, lots 3017 to 3067 (second), 2834 to 2880 (hooks); other/gaps-quarters/img/c3cabin.jpg (third)', issue: 774, reason: 'The plan gives a wardrobe in first class only; no hook has been placed'},
  {what: 'table', kind: 'prop/table-crew', like: /table|desk|dressing/i, but: /lamp-table|desk-lamp|tablet/, to: {...all('first', 'crew'), crew: r => +(sleepers(r) >= TABLE_FROM || tabled(r))}, not: {'crew, rooms for fewer than six': 'The sale list of 1935 names a table for the men from six in a room up (2622, 2628, 2663). Of the smaller rooms it names one for some and none for others: owed where it does (first, second and chief officer, musicians, purser’s clerks, carpenter, boatswain’s mates, bakers, three junior engineers, senior second engineer: TABLED in cabin-third-rule.mjs), not where it does not (twenty-two other cabins of engineers, boatswain, joiner, lamp trimmer, chefs, mail clerks, stewardesses)', convertible: 'The writing flap of the washstand cabinet serves (cE90); none of the lots 3017 to 3067 of 1935, cabins of E deck, names a table', second: 'The washstand cabinet is the only table seen (cE89)', third: 'None in any picture of a cabin (c3cabin, H1359)'}, status: 'sister', source: 'Letters of the White Star plan of December 1911; Shipbuilder 1911 Fig. 99; crew: inferred', issue: 773, reason: 'Not placed where the plan gives no letter'},
  {what: 'lifebelt', kind: 'prop/lifebelt', like: /\/lifebelt(?!-)/i, to: each(berths, ...CLASSES), status: 'measured', source: 'British report: 3,560 aboard; the certificate gives one to each berth. In first class on the wardrobe (Crawford). That third class and crew kept them in the room is inferred', issue: 799, reason: 'Only one crew room has any'},
  {what: 'push', kind: 'prop/push-plate, push-bell', like: /\/push|lamp-bell|switches|switch-plate-first/i /* the plate by the door of a suite: three switches and, lowest, a push (props/switch-plate-first.mjs) */, to: each(berths, 'first', 'convertible', 'second'), not: {third: 'No evidence', crew: 'No evidence'}, status: 'sister', source: 'Shipbuilder 1911 p0305: 1,500, on the plate of the light switch, within reach of each berth', issue: 3101, reason: 'Drawn only in rooms made by hand'},
  {what: 'switch', kind: 'prop/push-plate, switches-second', like: /switch|push-plate/i, to: all('first', 'convertible', 'second'), not: {third: 'Unresolved: no switch in any picture', crew: 'Unresolved: no switch in any picture'}, status: 'sister', source: 'Shipbuilder 1911 p0305 and Fig. 111; st0229; briefs/electrical.md, rule 6 (1.35 m above the deck, on the handle side)', issue: 802, reason: 'Drawn in two rooms only'},
  {what: 'heater', kind: 'prop/heater-cabin', like: /heater/i, to: all('first', 'convertible'), not: {second: 'Warm air from the trunks (p0298)', third: 'Warm air from the trunks (p0298)', crew: 'Steam, or the trunks (#3105)'}, status: 'sister', source: 'Shipbuilder 1911 p0298 and Fig. 128: one in each first-class room; British report: 562. Convertible rooms are inferred', issue: 800, reason: 'Drawn in B-58 only'},
  {what: 'lamp', kind: 'any lamp that burns', lamps: true, to: all(...CLASSES), status: 'sister', source: 'Shipbuilder 1911 p0305: electric light in every room', issue: 0, reason: 'No lamp stands in the room'},
  {what: 'door number', kind: 'prop/door-number', like: /door-number|\/number-plate/i, door: true, to: all('first', 'convertible', 'second', 'third', 'uncertain'), not: {crew: 'A sign with words, not a number'}, status: 'sister', source: 'H1529.jpg, H1645.jpg: white oval plate; the number from the plan. Its place on a cabin door is inferred', issue: 801, reason: 'No plate is placed; where runs/fittings.json gives no number it is still to be read from the class plans'},
  {what: 'air', kind: 'a mouth in runs/ventilation.json with `room`', laid: true, to: each(r => +(need(r).list === 'fan'), ...CLASSES), status: 'measured', source: 'British report and Shipbuilder 1911 p0298, p0299: 64 fans for the rooms; which room by which way: tools/ventilation-rooms.mjs. All other rooms: tests/fresh-air.test.js', issue: 134, reason: 'No mouth laid in the room'},
];

// Rooms made after a photograph follow it: they are owed what is listed here and nothing else
// (NIGHT-ROUND.md). Lamp and air are asked of them like of any other room.
export const SEEN = {'cabin-a-37': ['seat', 'push'], 'cabin-b-57': ['seat', 'push'], 'cabin-b-58': ['seat', 'push', 'heater'], 'cabin-b-59': ['seat', 'push'], 'cabin-b-60': ['seat', 'push'], 'cabin-b-63': ['seat', 'push'], 'cabin-b-64': ['seat', 'push']};
// PHOTO also takes in, by name, the staff rooms of the baths, which no photograph shows.
export const pictured = r => PHOTO.has(r.id) && classOf(r.purpose) !== 'crew';

const G = 4, name = k => k.replace(/[@!].*/, ''), far = (p, a, b) => { const u = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1]) / (u[0] ** 2 + u[1] ** 2 || 1))); return Math.hypot(p[0] - a[0] - t * u[0], p[1] - a[1] - t * u[1]); };
let kept;
// Everything that stands in the built ship, by room. Reads the finished pack, draws nothing.
export function standing() {
  if (kept) return kept;
  const ship = json(`../../public/${PACK}/ship.json`), b = readFileSync(at(`../../public/${PACK}/spots.bin`)), grid = new Map(), byId = new Map();
  for (const r of rooms) {
    const R = roomOf(r.id), q = {id: r.id, d: r.d, ring: R.ring, z: R.z, h: R.height ?? 2.6, area: AREA(r), things: new Map(), lamps: 0, doors: []}; byId.set(r.id, q);
    for (let i = Math.floor((R.box[0] - .2) / G); i <= Math.floor((R.box[2] + .2) / G); i++) for (let j = Math.floor((R.box[1] - .2) / G); j <= Math.floor((R.box[3] + .2) / G); j++) { const k = i + '/' + j; (grid.get(k) ?? grid.set(k, []).get(k)).push(q); }
  }
  for (const h of Object.values(plan.houses)) for (const w of h.walls) if (/door/.test(w.opening?.type ?? '')) for (const id of new Set([w.room, ...w.shared ?? []])) { const q = byId.get(id); if (q && classOf(roomOf(id)?.purpose ?? rooms.find(r => r.id === id).purpose)) q.doors.push(w); }
  const own = id => byId.get(/^cabins\/[^/]+\/([^/]+)/.exec(id ?? '')?.[1]);
  const near = (x, y, z, up = .15) => (grid.get(Math.floor(x / G) + '/' + Math.floor(y / G)) ?? []).filter(q => z > q.z - .12 && z < q.z + q.h + up);
  const first = (l, z) => l.sort((a, b) => Math.abs(z - a.z - 1.1) - Math.abs(z - b.z - 1.1) || a.area - b.area)[0];
  const edge = (q, x, y) => Math.min(...q.ring.map((p, i) => far([x, y], p, q.ring[(i + 1) % q.ring.length])));
  const find = (x, y, z) => { const l = near(x, y, z); return first(l.filter(q => inside(q.ring, x, y)), z) ?? l.map(q => [edge(q, x, y), q]).filter(e => e[0] < .15).sort((a, b) => a[0] - b[0])[0]?.[1]; };
  const doors = [...byId.values()].flatMap(q => q.doors.map(w => [w, q])), atDoor = (x, y, z) => doors.filter(([, q]) => z > q.z - .12 && z < q.z + q.h).map(([w, q]) => [far([x, y], w.p, w.q), q]).filter(e => e[0] < .8).sort((a, b) => a[0] - b[0])[0]?.[1];
  const count = new Map(), plates = OWED.find(o => o.door).like;
  for (const s of ship.stands) {
    const n = name(s.kind); count.set(n, (count.get(n) ?? 0) + s.count);
    for (let k = s.first; k < s.first + s.count; k++) {
      const p = [0, 4, 8].map(i => b.readFloatLE(k * 80 + i)), part = ship.parts[partOf(b.readUInt32LE(k * 80 + 28))]?.id, q = own(part) ?? (plates.test(n) ? atDoor(...p) : find(...p));
      if (q) q.things.set(n, (q.things.get(n) ?? 0) + 1);
    }
  }
  for (const l of ship.lamps) { const q = own(l.part) ?? find(...l.p); if (q) q.lamps++; }
  return kept = {byId, count, parts: ship.parts.map(p => p.id), lamps: ship.lamps.length};
}

// What is missing: thing > class > room > how many. `rooms`: how many rooms of a class.
export function missing({things = packed} = {}) {
  const out = {}, air = served([...listOf('ventilation').values()]), all = things ? standing().byId : null;
  for (const o of OWED) {
    if (!o.laid && !things) continue;
    out[o.what] = {};
    for (const r of rooms) {
      const c = classOf(r.purpose), f = o.to[c]; if (!f) continue;
      const seen = o.laid || o.lamps || !pictured(r) ? null : SEEN[r.id] ?? [];
      const owe = seen ? +seen.includes(o.what) : f(r); if (!owe) continue;
      const q = all?.get(r.id), has = o.laid ? +air.has(r.id) : o.lamps ? q.lamps : [...q.things].reduce((s, [k, n]) => s + (o.like.test(k) && !o.but?.test(k) ? n : 0), 0);
      if (has < owe) (out[o.what][c] ??= {})[r.id] = owe - has;
    }
  }
  return out;
}

// --- systems -------------------------------------------------------------------
// `end`: ids of its ends in the lists. `record`: how many there were; an object gives it by
// deck, null means no number is known, and then only the way to a source is asked.
// `stands`: kinds or parts that show an end in the built ship. `most`: never more than this.
const deckOf = id => /\/rule\/(\w+)\//.exec(id)?.[1] ?? (/passage/.test(id) ? 'E' : null);
export const SYSTEMS = [
  {what: 'cabin heaters', sys: 'el', end: /^el\/heater\//, record: 562, most: true, stands: /heater-cabin|heater-electric|^first\/heater/, kind: 'prop/heater-cabin', status: 'measured', source: 'British report: 562 electric heaters', issue: 3105, reason: 'Ten are supplied; one stands in a cabin'},
  {what: 'bell pushes', sys: 'signal', end: /^signal\/bell\/push\//, record: 1500, stands: /\/push|switches-second|switch-plate-first|lamp-bell/, kind: 'prop/push-plate, prop/push-bell', status: 'sister', source: 'Shipbuilder 1911 p0305: about 1,500', issue: 3101, reason: 'No list was ever written'},
  {what: 'bell indicator boards', sys: 'signal', end: /^signal\/bell\/board\//, record: 1, stands: /bell-board/, kind: 'prop/bell-board', status: 'inferred', source: 'Shipbuilder 1911 p0305. How many is unresolved: at least one', issue: 3101, reason: 'No list was ever written'},
  {what: 'clocks', sys: 'signal', end: /^signal\/clock\/dial\//, record: 48, stands: /(^|\/)(engine-)?clock(-(after|plain-stairs|honour-glory|dial)[^/]*)?$/, kind: 'prop/clock-dial', status: 'sister', source: 'Shipbuilder 1911 p0310: 48 Magneta dials', issue: 3106, reason: 'Dials stand without a wire; most are not placed'},
  {what: 'master clocks', sys: 'signal', end: /^signal\/clock\/master\//, record: 2, most: true, stands: /clock-master/, kind: 'prop/clock-master', status: 'sister', source: 'Shipbuilder 1911 p0310 and Fig. 134: two in the chart room', issue: 3106, reason: 'Only their box is laid'},
  {what: 'house telephones', sys: 'signal', end: /^signal\/house-phone\//, record: 50, stands: /house-phone/, kind: 'prop/house-phone', status: 'sister', source: 'Shipbuilder 1911 p0312: exchange of 50 lines on C', issue: 3106, reason: 'No list was ever written'},
  {what: 'loud telephones', sys: 'signal', end: /^signal\/(telephone\/|wheelhouse-phones|end\/signal\/phone)/, record: null, status: 'sister', source: 'Shipbuilder 1911 p0310 to p0314; the lists count sets, not stations'},
  {what: 'telegraphs', sys: 'signal', end: /telegraph\//, record: null, status: 'sister', source: 'Shipbuilder 1911 p0328, p0329'},
  {what: 'whistles', sys: 'signal', end: /^signal\/whistle-head\//, record: 2, status: 'sister', source: 'Shipbuilder 1911: two of the four chimes sound'},
  {what: 'hydrants', sys: 'salt', end: /^salt\/hydrant\//, deck: id => /hydrant\/(\w+)-\w-\d+$/.exec(id)?.[1] ?? deckOf(id), record: {boat: 14, A: 15, B: 8, C: 18, D: 8, E: 18, F: 18, G: 2}, stands: /\/hydrant-(deck|valve)/, kind: 'prop/hydrant-deck, prop/hydrant-valve', status: 'sister', source: 'Weather decks (boat 14, A 15, B 8 with poop and forecastle): measured on the plans in Titanic, A Modelmaker’s Manual, and st0312, st0399. C to F: hoses in the sale of Olympic, 1935, by deck, to within two or three. G: inferred, one each side. crew/props/hydrant-deck.md', issue: 3102, reason: 'Indoors and in the wells of C the places are inferred: hoses in the sale, no place known'},
  {what: 'drop doors', sys: 'door', end: /^door\//, sort: 'drop door', record: 12, most: true, stands: /^prop\/watertight-door(?!-hand)/, kind: 'prop/watertight-door', status: 'measured', source: 'British report, doors in bulkheads', issue: 90},
  {what: 'hand doors', sys: 'door', end: /^door\//, sort: 'hand door', record: 20, stands: /watertight-door-hand/, kind: 'prop/watertight-door-hand', status: 'sister', source: 'runs/openings.json after the British report and Plates IV and V', issue: 90, reason: 'Laid, not drawn'},
  {what: 'deck plates of the hand doors', sys: 'door', end: /^door\//, sort: 'deck plate', record: 20, stands: /door-deck-plate/,kind: 'prop/door-deck-plate', status: 'inferred', source: 'British report: worked at the door and from the deck above', issue: 90, reason: 'Laid, not drawn'},
  {what: 'coaling doors', sys: 'coal', end: /^coal\/door\//, record: 41, most: true, stands: /^coal-shoots\/[a-z]+-[\d.]+$/, kind: 'part coal-shoots/<side>-<x>', status: 'measured', source: 'Shipbuilder 1911, Plate V'},
  {what: 'fans for the rooms', sys: 'air', end: /^air\/(fan\/(?!stoke)|decks\/poop\/fan)/, record: 64, stands: /^topside\/fan|sirocco/, kind: 'prop/sirocco-fan', status: 'measured', source: 'British report and Shipbuilder 1911 p0298', issue: 131, reason: 'The rest are not found on any plan; those without a run have no trunk in the list yet (#134)'},
  {what: 'stokehold fans', sys: 'air', end: /^air\/fan\/stoke/, record: 12, most: true, status: 'measured', source: 'British report'},
  {what: 'boilers', sys: 'steam', end: /^steam\/boiler-/ /* the crew's galley has three for soup */, sort: 'boiler', record: 29, most: true, status: 'measured', source: 'British report', issue: 3121, reason: 'The header over ten inner boilers does not name them as a source'},
  {what: 'steam heating', sys: 'steam', end: /^steam\/heating\//, record: null, kind: 'prop/radiator-steam', status: 'unresolved', source: 'briefs/ventilation.md; how many is not known', issue: 3105, reason: 'No list was ever written'},
  {what: 'closets', sys: 'waste', end: /\/wc-\d+(\/trap)?$/, sort: 'closet', record: 284 /* 286 less two that were never there: D d-second-wc is the ventilation shaft V of Plate IV (ship/room-doors.mjs); F f-bath-wc-below-shampoo was Olympic's (ship/turkish-plan.mjs) */, status: 'measured', source: 'runs/fixtures.json', issue: 289, reason: 'No way to a soil stack'},
  {what: 'baths', sys: 'waste', end: /\/bath-\d+$/, sort: 'fixture', record: 150, status: 'measured', source: 'runs/fixtures.json', issue: 289, reason: 'No way to a stack'},
  {what: 'basins with a waste', sys: 'waste', end: /\/wash-\d+$/, sort: 'fixture', record: 514, status: 'measured', source: 'runs/fixtures.json: the other 502 were emptied by hand', issue: 289, reason: 'No way to a stack'},
  {what: 'urinals', sys: 'waste', end: /\/urinal-\d+$/, record: 14, most: true, stands: /urinal/, kind: 'prop/urinal', status: 'measured', source: 'White Star plan, December 1911: 14 stalls', issue: 289, reason: 'Drains are laid, nothing stands on them'},
  {what: 'taps', sys: 'fresh', end: /^fresh\/tap\//, record: null, status: 'inferred', source: 'briefs/plumbing-fresh.md'},
  {what: 'bilge suctions', sys: 'bilge', end: /./, sort: 'strum box', record: null, status: 'inferred', source: 'briefs/plumbing-pumps.md'},
  {what: 'oiled bearings', sys: 'oil', end: /./, sort: 'bearing', record: null, status: 'inferred', source: 'runs/machinery.json'},
  {what: 'davits', sys: 'rig', end: /./, sort: 'davit head', record: 32, most: true, stands: /^prop\/davit-welin/, each: k => /twin/.test(k) ? 2 : 1, kind: 'prop/davit-welin', status: 'measured', source: 'British report: 16 pairs'},
  {what: 'crane motors', sys: 'el', end: /^el\/crane\//, record: 8, most: true, stands: /^prop\/crane-(poop-|well|promenade|fore)/, kind: 'prop/crane-*', status: 'sister', source: 'Shipbuilder 1911: six of 2 1/2 t, two of 30 cwt', issue: 3120, reason: 'No cable is laid to them'},
  {what: 'cargo winches', sys: 'el', end: /^el\/winch\/cargo-/, record: 4, status: 'sister', source: 'Shipbuilder 1911: four of 3 t', issue: 3120, reason: 'No cable is laid to them'},
  {what: 'boat winches', sys: 'el', end: /^el\/winch\/boat-/, record: 4, stands: /^prop\/winch-boat/, kind: 'prop/winch-boat', status: 'sister', source: 'British report: four of 15 cwt, also on the emergency side', issue: 3120, reason: 'No cable is laid to them'},
  {what: 'passenger lifts', sys: 'el', end: /^el\/lift\//, record: 4, most: true, status: 'sister', source: 'Shipbuilder 1911: three first class, one second', issue: 3120, reason: 'No cable is laid to them'},
];
let ways;
export function systems({things = packed} = {}) {
  ways ??= (() => { const e = entries(), byId = new Map(e.map(q => [q.id, q])), after = new Map(); for (const q of e) for (const f of L(q.from)) (after.get(f) ?? after.set(f, []).get(f)).push(q); return {e, byId, after}; })();
  const {e, byId, after} = ways;
  // Follows a thing to its source: does it get there, and by any run at all? A thing that
  // is itself a beginning (a boiler, a suction, a door to a shoot) has its run after it.
  const up = id => { const got = {source: false, run: false}, todo = [id], seen = new Set(todo); while (todo.length) { const q = byId.get(todo.pop()); if (!q) continue; if (q.path) got.run = true; for (const f of L(q.from)) if (SOURCES.includes(f)) got.source = true; else if (!seen.has(f)) { seen.add(f); todo.push(f); } } got.run ||= (after.get(id) ?? []).some(q => q.path); return got; };
  return SYSTEMS.map(s => {
    const ends = e.filter(q => !q.path && q.sys === (s.of ?? s.sys) && s.end.test(q.id) && (!s.sort || q.what === s.sort)), got = ends.map(q => up(q.id)), bare = ends.filter((q, i) => !got[i].run);
    const out = {what: s.what, ends: ends.length, none: bare.length === ends.length, bare: bare.map(q => q.id), loose: ends.filter((q, i) => !got[i].source).map(q => q.id), short: {}};
    if (bare.length && !out.none) out.short['without a run'] = bare.length;
    if (s.deck) { const n = {}; for (const q of ends) n[s.deck(q.id)] = (n[s.deck(q.id)] ?? 0) + 1; for (const d in s.record) if ((n[d] ?? 0) < s.record[d]) out.short['laid on ' + d] = s.record[d] - (n[d] ?? 0); }
    else if (s.record != null && ends.length < s.record) out.short.laid = s.record - ends.length;
    if (s.stands && things) { const {count, parts} = standing(), all = typeof s.record === 'object' ? Object.values(s.record).reduce((a, b) => a + b) : s.record; out.stand = [...count].reduce((n, [k, v]) => n + (s.stands.test(k) ? v * (s.each?.(k) ?? 1) : 0), 0) + parts.filter(p => s.stands.test(p)).length; if (out.stand < all) out.short.standing = all - out.stand; }
    return out;
  });
}

// --- the list ------------------------------------------------------------------
export const list = () => JSON.parse(readFileSync(LIST, 'utf8'));
// Two lines of complaint: what is missing and not listed, what is listed and not missing.
export function against(was, now) {
  const grew = [], built = [];
  for (const k of new Set([...Object.keys(was), ...Object.keys(now)])) { const a = was[k] ?? 0, b = now[k] ?? 0; if (b > a) grew.push(`${k}: ${b} missing, ${a} listed`); if (b < a) built.push(`${k}: ${b} missing, ${a} listed`); }
  return {grew, built};
}
export const flatRooms = m => Object.fromEntries(Object.entries(m).flatMap(([w, cs]) => Object.values(cs).flatMap(rs => Object.entries(rs).map(([r, n]) => [`${w} > ${r}`, n]))));
export const flatSystems = a => Object.fromEntries(a.flatMap(s => [...s.none ? [[`${s.what} > no run at all`, 1]] : [], ...Object.entries(s.short).map(([k, n]) => [`${s.what} > ${k}`, n])]));
export const listedRooms = l => Object.fromEntries(l.rooms.map(o => [o.what, o.missing])), listedSystems = l => l.systems.map(s => ({what: s.what, none: s.none, short: s.short}));

const text = l => '{\n  "note": ' + JSON.stringify(l.note) + ',\n  "rooms": [\n' + l.rooms.map(o => `    {"what": ${JSON.stringify(o.what)}, "kind": ${JSON.stringify(o.kind)}, "issue": ${o.issue}, "reason": ${JSON.stringify(o.reason)}, "missing": {\n` + Object.entries(o.missing).map(([c, r]) => `      ${JSON.stringify(c)}: ${JSON.stringify(r)}`).join(',\n') + '\n    }}').join(',\n') + '\n  ],\n  "systems": [\n' + l.systems.map(s => '    ' + JSON.stringify(s)).join(',\n') + '\n  ]\n}\n';

if (process.argv[1] && fileURLToPath(import.meta.url) === fileURLToPath(new URL('file:///' + process.argv[1].replaceAll('\\', '/')))) {
  const m = missing(), s = systems(), sum = o => Object.values(o ?? {}).reduce((a, b) => a + b, 0), size = Object.fromEntries(CLASSES.map(c => [c, rooms.filter(r => classOf(r.purpose) === c).length]));
  console.log(`${PACK}${packed ? '' : ' (not built: only what is laid in the lists is counted)'}\nmissing, rooms/things`.padEnd(38) + '\n' + 'rooms of the class'.padEnd(24) + CLASSES.map(c => `${c} ${size[c]}`.padStart(16)).join(''));
  for (const o of OWED) if (m[o.what]) console.log(o.what.padEnd(24) + CLASSES.map(c => (o.to[c] ? `${Object.keys(m[o.what][c] ?? {}).length}/${sum(m[o.what][c])}` : '-').padStart(16)).join(''));
  for (const q of s) console.log(`${q.what.padEnd(32)} laid ${String(q.ends).padStart(4)}${q.stand == null ? '' : `, stands ${q.stand}`}${q.none ? ', NO RUN AT ALL' : ''}${Object.keys(q.short).length ? ', short ' + JSON.stringify(q.short) : ''}`);
  const begin = process.argv.includes('--begin'), why = new Map(SYSTEMS.map(q => [q.what, q]));
  if (begin) {
    if (existsSync(LIST)) throw Error('The list stands already. It can only be made shorter: --shrink');
    if (!packed || PACK !== SHARED) throw Error('The list begins from ' + SHARED);
    writeFileSync(LIST, text({note: 'What is owed and does not stand yet, by the tables in owed.mjs. May only grow shorter: node fresh/crew/owed.mjs --shrink. The number behind a room is how many are missing in it.', rooms: OWED.map(o => ({what: o.what, kind: o.kind, issue: o.issue, reason: o.reason, missing: m[o.what]})).filter(o => Object.keys(o.missing).length), systems: s.filter(q => q.none || Object.keys(q.short).length).map(q => ({what: q.what, kind: why.get(q.what).kind, issue: why.get(q.what).issue, reason: why.get(q.what).reason, none: q.none || undefined, short: q.short}))}));
  } else if (process.argv.includes('--shrink')) {
    const l = list(), shared = packed && PACK === SHARED, before = JSON.stringify(l);
    for (const o of l.rooms) { if (!shared && !OWED.find(q => q.what === o.what)?.laid) continue; for (const c in o.missing) { for (const r in o.missing[c]) { const n = Math.min(o.missing[c][r], m[o.what]?.[c]?.[r] ?? 0); if (n) o.missing[c][r] = n; else delete o.missing[c][r]; } if (!Object.keys(o.missing[c]).length) delete o.missing[c]; } }
    for (const o of l.systems) { const q = s.find(q => q.what === o.what); if (!q?.none) delete o.none; for (const k in o.short) { if (k === 'standing' && !shared) continue; const n = Math.min(o.short[k], q?.short[k] ?? 0); if (n) o.short[k] = n; else delete o.short[k]; } }
    l.rooms = l.rooms.filter(o => Object.keys(o.missing).length); l.systems = l.systems.filter(o => o.none || Object.keys(o.short).length);
    if (JSON.stringify(l) !== before) writeFileSync(LIST, text(l));
    console.log(JSON.stringify(l) === before ? 'nothing to strike' : 'struck from the list what has been built' + (shared ? '' : '; things only from ' + SHARED));
  }
}
