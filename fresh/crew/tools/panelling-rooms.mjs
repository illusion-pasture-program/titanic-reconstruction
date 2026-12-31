// One line for every room and passage: what its walls were lined with, how the
// lining is divided, where it ends under the ceiling, and what fits behind it.
// Writes runs/panelling.json. Heights come from the plan data and from
// runs/ceilings.json, so run it again when decks move (#184).
//   node fresh/crew/tools/panelling-rooms.mjs
import {readFileSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {rooms, roomOf, plan, deckZ, headAt} from '../../ship/plan.mjs';
import {classAt} from '../../ship/air.mjs';

const run = n => JSON.parse(readFileSync(new URL(`../runs/${n}.json`, import.meta.url), 'utf8'));
const over = Object.fromEntries(run('ceilings').rooms.map(r => [r.id, r])), boxes = run('electrical').entries.filter(e => e.id.startsWith('el/box/'));
const SLAB = .10, HALF = .049, r3 = v => v == null ? null : +v.toFixed(3);
const S = 'Shipbuilder 1911 ', T = 'photograph ';

// Kinds of lining. `pitch` is centre to centre of upright panels; `dado` the top of its rail.
const KINDS = {
  firstOrdinary: {wood: 'white enamel', pitch: .41, field: .31, from: .17, to: 2.35, dado: null, status: 'sister', source: S + 'Figs 107, 108, 109, 111; the same pictures on White Star plan, December 1911, captioned "B 21 / C 9 and similar"', note: 'One tall panel, corners rounded at both ends, no dado and no frieze. Pitch .40 to .46.'},
  firstBoards: {wood: 'white enamel', pitch: .30, field: .22, from: .12, to: null, dado: null, status: 'sister', source: S + 'Fig. 110 (C-117), Fig. 109 right-hand wall', note: 'Upright boards with pairs of beads, seen on some walls of inside rooms. Which walls is inferred.'},
  second: {wood: 'white enamel', pitch: .75, field: .70, from: .15, to: null, dado: null, status: 'sister', source: S + 'p0290; RMG G10779, G10780', note: 'Finish by words. Sheet width inferred.'},
  third: {wood: 'white paint on upright boards', pitch: .10, field: .10, from: .10, to: null, dado: null, status: 'film', source: 'film 0:27:44, 1:43:19; British inquiry q2844 to 2869 for wood', note: 'Pine only in secondary books.'},
  crew: {wood: 'white paint on upright boards', pitch: .10, field: .10, from: .10, to: null, dado: null, status: 'inferred', source: 'as third class'},
  firstWay: {wood: 'white enamel', pitch: .86, field: .70, from: .15, to: null, dado: .80, status: 'film', source: 'film 1:31:07, 1:44:00; secondary: Beveridge p. 264 by way of Wikipedia', note: 'Pilasters and arches over doors on B and C. No contemporary picture found.'},
  secondWay: {wood: 'white enamel', pitch: .75, field: .70, from: .15, to: null, dado: null, rail: .95, status: 'inferred', source: 'as the cabins'},
  plainWay: {wood: 'white paint on upright boards or steel', pitch: .20, field: .18, from: .10, to: null, dado: null, rail: .95, status: 'film', source: 'film 1:31:52, 2:02:46: rail on both sides'},
  tile: {wood: 'white tile', dado: null, status: 'inferred', source: 'as the model'}, steel: {wood: 'painted steel', dado: null, status: 'inferred', source: 'as the model'},
  closet: {wood: 'white paint', dado: null, status: 'unresolved', source: 'no picture opened'},
};
// Rooms with a character of their own. dado null where no rail was seen.
const suite = (style, wood, dado, status, source, note) => ({kind: 'suite', style, wood, dado, status, source, note});
const OWN = {
  'cabin-b-51': suite('Adams', 'white', .80, 'photograph', T + 'st0283'), 'cabin-b-57': suite('not named; oak in square panels', 'dark oak', 1.54, 'photograph', T + 'st0220 (H1724)'),
  'cabin-b-58': suite('Louis Seize by later writers', 'white with silk or paper', .65, 'unresolved', T + 'st0221 (H1728)', 'The picture is B-58 or B-38'), 'cabin-b-59': suite('Old Dutch by later writers', 'dark oak, figured frieze', 1.50, 'photograph', T + 'st0222, st0226 (H1725)'),
  'cabin-b-60': suite('Queen Anne by later writers', 'polished dark wood, patterned panels', null, 'photograph', T + 'st0227 (H1726)'), 'cabin-b-63': suite('as B-57', 'dark oak, plain dark field', 1.50, 'unresolved', T + 'st0228', 'Number of the picture doubtful'),
  'cabin-b-64': suite('Empire by later writers', 'pale, lozenge paper', .75, 'photograph', T + 'st0229 (H1729)'),
  'cabin-c-55': suite('Regence by later writers', 'unknown', null, 'unresolved', 'web summaries only'),
};
const F = (style, wood, dado, source) => suite(style, wood, dado, 'sister', S + source);
Object.assign(OWN, {'cabin-b-38': F('Louis Seize', 'white', .74, 'p0283, Fig. 95'), 'cabin-b-40': F('Empire', 'white', .74, 'p0283, Fig. 97'), 'cabin-c-56': F('Louis Quatorze', 'pale wood', .72, 'Fig. 96'), 'cabin-c-63': F('not named', 'dark figured wood', null, 'Fig. 99'), 'cabin-c-76': F('Italian Renaissance', 'dark wood', null, 'Fig. 101'), 'cabin-c-80': F('Georgian', 'dark matched veneer', null, 'Fig. 103'), 'cabin-c-84': F('Adams', 'white, fluted frieze', null, 'Fig. 102')});
const hall = (wood, dado, status, source) => ({kind: 'public', wood, dado, status, source});
Object.assign(OWN, {
  'a-lounge': hall('carved boiseries, wood not named in 1911', .71, 'sister', S + 'p0270, Figs 79, 80'), 'a-reading': hall('white', .71, 'sister', S + 'p0270, Fig. 81'), 'a-smoke': hall('mahogany, pearl inlay', .80, 'sister', S + 'p0270, Fig. 82'),
  'd-dining': hall('white, Jacobean', .90, 'sister', S + 'p0260, Fig. 75, Plate II'), 'd-reception': hall('white, Jacobean', .90, 'sister', S + 'p0262, Fig. 77'), 'b-restaurant': hall('French walnut, light fawn brown, floor to ceiling', null, 'sister', S + 'p0263, Fig. 78'),
  'b-reception': hall('white, Georgian', null, 'measured', 'Shipbuilder April 1912 Fig. 4 (builder’s illustration) and p. 224'), 'b-cafe': hall('ivory trellis', null, 'photograph', T + 'st0213'),
  'd-second': hall('oak', 1.06, 'sister', S + 'p0288, Figs 113, 114'), 'c-library': hall('sycamore over mahogany dado', .94, 'sister', S + 'p0290, Figs 115, 116'), 'b-second-smoke': hall('oak', .86, 'sister', S + 'p0291, Fig. 117'),
  'c-3general': hall('pine, white enamel, dark dado', .95, 'sister', S + 'p0293, Fig. 119'), 'c-3smoke': hall('oak', .94, 'sister', S + 'p0293'), 'f-third-dining-aft': hall('white enamel on steel', null, 'sister', S + 'p0293, Fig. 118'), 'f-third-dining-forward': hall('white enamel on steel', null, 'sister', S + 'p0293, Fig. 118'),
});
const SAN = /bath|closet|lavator|wash|toilet|urinal|shower/i, KIT = /galley|kitchen|scullery|bak(er|ing)|butcher|pastry|pantry/i, STEEL = /store|stow|hold|cargo|coal|bunker|tank|tunnel|locker|baggage|mail|chain|machin|engine room|fan|uptake|casing|refriger|boiler|linen|trunk|lift/i;
const kindOf = r => {
  const p = `${r.purpose} ${r.name}`; if (KIT.test(p) && !/staff|room for/i.test(p)) return 'tile'; if (SAN.test(p)) return 'closet'; if (STEEL.test(p) && !/room for|cabin|stateroom/i.test(p)) return 'steel';
  if (/first.class/i.test(p)) return 'firstOrdinary'; if (/second.class/i.test(p)) return 'second'; if (/third.class/i.test(p)) return 'third'; return 'crew';
};
// Height of the wall's top over its own deck: under the lining or cased beam, else to the plating.
const topOf = (id, d, x) => { const c = over[id], bare = headAt(d, x) - deckZ(d, x); return d === 'boat' ? null : c?.below == null ? bare : bare + SLAB - c.below; };

const out = [], count = {}; let doors = 0, cut = 0, narrow = 0;
for (const { id } of rooms) {
  const r = roomOf(id), own = OWN[id], k = own ? own.kind : kindOf(r), K = own ?? KINDS[k], top = topOf(id, r.d, r.mid[0]), now = r.d === 'boat' ? null : headAt(r.d, r.mid[0]) - deckZ(r.d, r.mid[0]);
  count[k] = (count[k] ?? 0) + 1;
  // Does an edge of a door or window fall in the field of a panel, as the texture is laid now (bays of .86)?
  if (k === 'firstOrdinary') for (const w of r.walls) { const n = Math.max(1, Math.round(w.length / .86)); for (const o of w.openings) for (const v of [o.a, o.b]) { doors++; const f = v / w.length * n % 1; if (f > .10 && f < .90) cut++; } if (w.length > .12 && w.length < .43) narrow++; }
  const side = r.walls.some(w => w.open.length && ['C', 'D', 'E', 'F', 'G'].includes(r.d));
  out.push({id, d: r.d, kind: k, style: K.style, wood: K.wood, dado: K.dado, pitch: K.pitch, field: K.field, from: K.from, to: K.to && top ? r3(Math.min(K.to, top - .12)) : undefined, top: r3(top), modelTop: r3(now), behind: {partition: 2 * HALF, side: side ? .03 : undefined}, status: K.status, source: K.source, note: K.note});
}

// Boxes of electrical against the walls of the plan.
const near = boxes.map(b => {
  let best = null; const [x, y] = b.at;
  for (const w of plan.houses[b.deck]?.walls ?? []) { const l = Math.hypot(w.q[0] - w.p[0], w.q[1] - w.p[1]); if (l < .02) continue; const t = Math.max(0, Math.min(1, ((x - w.p[0]) * (w.q[0] - w.p[0]) + (y - w.p[1]) * (w.q[1] - w.p[1])) / l / l)), q = Math.hypot(x - w.p[0] - t * (w.q[0] - w.p[0]), y - w.p[1] - t * (w.q[1] - w.p[1])); if (!best || q < best.off) best = {off: q, door: false}; }
  const door = (plan.houses[b.deck]?.walls ?? []).some(w => w.opening?.type === 'door' && Math.min(Math.hypot(w.p[0] - x, w.p[1] - y), Math.hypot(w.q[0] - x, w.q[1] - y)) < .475);
  return {id: b.id, off: r3(best?.off), door};
});
const E = plan.houses.E.rooms.filter(r => /first-class (stateroom|cabin)/i.test(r.purpose)), wrong = {};
for (const { id, d } of rooms) { const r = roomOf(id), p = `${r.purpose} ${r.name}`, m = /(first|second|third)-class (stateroom|cabin)/i.exec(p); if (!m) continue; const c = m[1].toLowerCase(), w = classAt(d, r.mid[0]); if (c !== w) wrong[`${d} ${c} cabins, passage lined as ${w}`] = (wrong[`${d} ${c} cabins, passage lined as ${w}`] ?? 0) + 1; }
const checks = {roomsByKind: count, doorAndWindowEdges: doors, edgesInsideAPanel: cut, wallPiecesUnderHalfABay: narrow, passagesByX: wrong, boxes: {all: near.length, onAWall: near.filter(b => b.off != null && b.off < .15).length, over_a_door: near.filter(b => b.door).length}, firstCabinsOnE: E.length};
writeFileSync(new URL('../runs/panelling.json', import.meta.url), JSON.stringify({role: 'panelling', about: {top: 'metres from the deck to where the lining ends: under the flat lining or cased beam of runs/ceilings.json, else to the plating', modelTop: 'where walls end today', dado: 'top of the rail', pitch: 'centre to centre of upright panels; fit whole panels between corner, door and window', behind: 'clear depth: between the two faces of a partition; side is what the model leaves now between its shell (.12 in) and the lining (.15 in). The real frames are .254 deep, so the lining should stand .30 in'}, kinds: KINDS, checks, boxes: near, rooms: out}).replaceAll('},{"id"', '},\n{"id"') + '\n');
console.log(JSON.stringify(checks, null, 1));
