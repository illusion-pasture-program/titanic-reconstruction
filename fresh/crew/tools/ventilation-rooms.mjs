// What air every room of the plan needs, and where it gets none from a fan: why.
// For the laying (ventilation-runs.mjs) and the test (tests/fresh-air.test.js).
//
// The rule. A Cunarder's builders give the figures (The Shipbuilder, scans p0137 to p0140,
// Mauretania, 1907; `similar`): fresh air changed 6 to 8 times an hour, foul air drawn from
// galleys, pantries, bathrooms and lavatories at least 15 times. For Olympic and Titanic
// the same paper has the system in words only (1911, p0298 and p0299): warm air by electric
// fans and trunks to third class, to the passages and staterooms of first and second,
// suction fans for lavatories, galleys and pantries. No number of hers is known. A later check
// from another yard: Gelria, 1914, had the air changed twelve times an hour by her exhaust fans
// (Shipbuilder vol. 10, 1914, p. 17), between the two rates taken here.
import {rooms, inside, deckZ, above, stripsAt, DECKS} from '../../ship/plan.mjs';

export const RATE = {fresh: 7, foul: 15};
export const AREA = r => Math.abs(r.ring.reduce((s, p, i) => { const q = r.ring[(i + 1) % r.ring.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
export const box = r => { const X = r.ring.map(p => p[0]), Y = r.ring.map(p => p[1]); return [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)]; };
export const volume = r => { const [a, b, c, d] = box(r), x = (a + b) / 2, up = above(r.d), h = r.d === 'boat' ? 2.6 : Math.max(2, Math.min(3.4, deckZ(up, Math.max(5, Math.min(250, x))) - deckZ(r.d, x))); return AREA(r) * h; };

const FOUL = /lavator|water closet|bathroom|toilet|washroom|sanitary|electric bath|isolation bath|hospital bath|galley$|kitchen|pantry|scullery|bakery (ovens|preparation)|third-class bakery|food preparation|washing up|preparing meals|vegetable (washing|preparation)|meat preparation|salad preparation|pastry workroom|drying room|clothes pressing|shampooing|steam room|bar service|^bar$/i;
// No fan, and why. The first that fits. [what, list, reason]
const NONE = [
  [/^uptake|uptake and ventilation|^casing$|fan trunk|ventilation (shaft|trunk)|ventilation and light|machinery skylight|air escape/i, 'natural', 'It is an air shaft or casing itself, open at the top'],
  [/ventilation machinery|fan room|^ventilation$|ventilation room|heating plant/i, 'natural', 'It holds the fans, and they draw through it'],
  [/lift bank|lift machinery|food lift|mail hoist|electrical trunk/i, 'natural', 'A shaft: air passes with the lift and at its doors'],
  [/hatch|ash handling|coal|coke store|fuel bunker|chain (stowage|locker)|peak store|water tank|water storage|brine return|oil tanks|discharge recess|engine water tank/i, 'natural', 'Bunker, tank, locker or shaft: no one stays there'],
  [/(bacon|cheese|beef|egg|fish|fruit store|ice cream|ice store|ice-making|milk|mutton|poultry|meat thawing|cold store|small ice|butter|flowers store|cold provisions)/i, 'natural', 'A cold or insulated chamber: its air is cooled by brine pipes and must not be changed'],
  [/promenade$|promenade access|sheltered promenade|bridge lookout|ship navigation|steering|deck access|third-class access|gangway entrance|stores entrance|verandah|draught lobby|class boundary|entrance vestibule/i, 'natural', 'Open to the weather, or a door between it and the inside'],
  [/ladder reservation|unresolved|unidentified|service cell|sanitary cell|equipment enclosure/i, 'unknown', 'What this space was is not known'],
  [/linen (storage|store|locker|cupboard|room)|cupboard|^storage$|locker|probable store|deck (games|equipment) storage|service recess|office closet|^store closet$|coat storage|cloakroom|telephone booth|^store$|service store|store extension|deck store|after store|fore store|stores at the stem|china store|glass store|silverware|cutlery|bread store|food store|wine store|flour store|grocers bulk|vegetable store|second-class service store|third-class store|store or service|paint store|plumber and engineer|lamp maintenance|confectionery store|engineers’ stores|bakery service bay|luggage store/i, 'natural', 'A store or closet: air through its door from the passage or room beside it'],
  [/squash|athletic court/i, 'natural', 'Open at the top into its gallery'],
  [/G-deck engineering workshop/i, 'natural', 'Open to the engine room, whose fans supply it'],
  [/emergency generating/i, 'natural', 'In the turbine casing, open at the top'],
  [/wardrobe|dressing cubicle|pool cubicle|sanitary stall/i, 'open', 'Part of the room beside it: the partition or door leaves air through'],
  [/stair|entrance hall|service staircase/i, 'natural', 'Open from deck to deck by its stairs, to the doors and the skylight above'],
  [/connecting passage|cabin access|cabin corridor|transverse passage|suite circulation|restaurant stores passage|service passage|pantry service space|lavatory passage|passage ·|lobby at|entrance to the turkish|mail and baggage lobby|players|first-class corridor|cold store passage/i, 'open', 'A passage: the air of the passage it opens into'],
];
const BOAT = [[/silent|isolated wireless/i, 'unknown', 'Built without a window against noise. No plan or text seen says how it had air'], [/./, 'natural', 'In a house on the boat deck: windows, skylights and doors to the open air']];
const LIST = new Map();
// {list: 'fan', way: 'fresh' | 'foul', rate} or {list: 'natural' | 'open' | 'unknown', reason}
export function need(r) {
  if (LIST.has(r.id)) return LIST.get(r.id);
  const say = v => (LIST.set(r.id, v), v), t = `${r.purpose ?? ''}`, foul = FOUL.test(t) && !/administration|passage|coal|sanitary (stall|cell)/i.test(t) || /pantry/i.test(t);
  if (r.d === 'boat') { const [, list, reason] = BOAT.find(([re]) => re.test(t + ' ' + r.name)); return say({list, reason}); }
  if (['orlop', 'lowerOrlop', 'tankTop'].includes(r.d)) return say({list: 'natural', reason: 'Hold, machinery space or store below G: hatches, casings and the fans of the boiler and engine rooms'});
  if (!foul) for (const [re, list, reason] of NONE) if (re.test(t)) return say({list, reason});
  // A small closet beside a lavatory is a stall in it: the partitions stop short of the ceiling.
  if (/water closet$/i.test(t) && AREA(r) < 2.2) { const host = hostOf(r); if (host) return say({list: 'open', with: host.id, reason: 'A stall: its partition stops short of the ceiling, and the grating of the lavatory draws from it'}); }
  return say(foul ? {list: 'fan', way: 'foul', rate: RATE.foul} : {list: 'fan', way: 'fresh', rate: RATE.fresh});
}
export function hostOf(r) {
  const [a, b, c, d] = box(r), m = [(a + b) / 2, (c + d) / 2], on = rooms.filter(q => q.d === r.d && q !== r && /lavator|toilet|washroom|bathroom|sanitary/i.test(q.purpose ?? '') && AREA(q) > 2.2);
  for (const [dx, dy] of [[0, 0], [b - a, 0], [a - b, 0], [0, d - c], [0, c - d], [2 * (b - a), 0], [2 * (a - b), 0], [0, 2 * (d - c)], [0, 2 * (c - d)]]) { const q = on.find(o => inside(o.ring, m[0] + dx, m[1] + dy)); if (q) return q; }
  return null;
}
// Rooms that stand in the ship as a photograph shows them. No trunk is led through them;
// what air they get comes through a grating in a wall, from the trunk behind it.
export const PHOTO = new Set(['d-dining', 'd-reception', 'd-entry-starboard', 'd-entry-port', 'a-lounge', 'a-reading', 'a-palm-starboard', 'a-palm-port', 'a-smoke', 'a-entrance', 'a-after-entrance', 'b-first-entrance', 'b-restaurant', 'b-cafe', 'b-reception', 'b-second-smoke', 'c-library', 'd-second', 'd-second-hall', 'c-3general', 'c-3smoke', 'c-3lobby', 'd3-saloon', 'd3-promenade', 'f-third-dining-aft', 'f-third-dining-forward', 'grand-entrance', 'gymnasium', 'b-port-private-promenade-by-b52-b54-b56', 'b-starboard-private-promenade-by-b51-b53-b55', 'b-glazed-1', 'b-glazed--1', 'cabin-b-51', 'cabin-b-57', 'cabin-b-58', 'cabin-b-59', 'cabin-b-60', 'cabin-b-63', 'cabin-b-64', 'cabin-a-37', 'b-second-main', 'b-second-aft', 'c-second-entrance', 'c-second-aft', ...rooms.filter(r => /turkish|swimming|shampoo|cooling|squash|electric bath/i.test((r.purpose ?? '') + r.name)).map(r => r.id)]);
// Every room with a mouth of the air system in it: {room id: [mouths]}. A mouth that was laid
// for a room names it; an older one counts for the room it lies in.
export function served(entries) {
  const out = new Map(), put = (id, e) => (out.get(id) ?? out.set(id, []).get(id)).push(e);
  for (const e of entries) {
    if (e.sys !== 'air' || e.path || !e.at || !['outlet', 'inlet'].includes(e.what)) continue; if (e.room) { put(e.room, e); continue; }
    const [x, y, z] = e.at; let d = null; for (const q of DECKS) if (stripsAt(q, x).length && deckZ(q, x, y) < z - .5) d = q; const r = d && rooms.filter(q => q.d === d && inside(q.ring, x, y)).sort((a, b) => AREA(a) - AREA(b))[0]; if (r) put(r.id, e);
  }
  return out;
}
export const DECKED =DECKS.slice(DECKS.indexOf('G'), DECKS.indexOf('boat'));
