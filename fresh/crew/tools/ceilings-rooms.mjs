// Classifies every room of the plan by what hung over it and writes runs/ceilings.json.
import {readFileSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
const R = 'file:///';
const {rooms, roomOf} = await import(R + 'fresh/ship/plan.mjs');
const {MODULES} = await import(R + 'fresh/ship/modules.mjs');
const own = {}; for (const [k, load] of Object.entries(MODULES)) { const m = await load(); for (const i of m.rooms ?? []) own[i] = k; }
const S = 'Shipbuilder 1911', RMG = 'rmg.co.uk rmgc-object-';
const src = {
  frame: [S + ' p0211 Fig. 14, p0213; builders photograph p0225 Fig. 31 (grounds fixed to the beam flanges)', 'sister'],
  second: ['RMG G10780 and G10779 (' + RMG + '20504, 20503): rivets and beams bare in second-class cabins', 'sister'],
  third: ['RMG G10782, G10783, G10784 (' + RMG + '20506, 20507, 20508)', 'sister'],
  first: [S + ' Figs 99, 100, 107 to 111: ordinary first-class cabins with cased beams and panels between', 'sister'],
};
const FLAT = {
  'd-dining': ['plaster, Jacobean strapwork', S + ' p0260, Fig. 75, Fig. 31', 'sister'], 'd-reception': ['plaster', S + ' Plate II, Fig. 77', 'sister'],
  'd-second': ['plaster, strapwork', S + ' Figs 113, 114', 'sister'], 'b-restaurant': ['plaster, trellis and garlands', S + ' p0263, Fig. 78', 'sister'],
  'b-reception': ['plaster', 'as the restaurant', 'inferred'], 'a-lounge': ['plaster', S + ' Fig. 79', 'sister'], 'a-reading': ['plaster', S + ' Fig. 81', 'sister'], 'a-smoke': ['plaster', S + ' Fig. 82', 'sister'],
  'grand-entrance': ['plaster fields, thin ribs', S + ' Fig. 73; film 0:57:30', 'sister'], 'a-entrance': ['plaster fields, ribs', S + ' Figs 73, 74', 'sister'],
  'cabin-b-58': ['plaster relief', 'photograph st0221 (B-58 or B-38)', 'photograph'], 'cabin-b-38': ['plaster relief', 'photograph st0221 (B-58 or B-38)', 'photograph'], 'cabin-b-60': ['plaster relief', 'photograph st0227', 'photograph'],
  'cabin-b-63': ['plaster, stepped field', 'photograph st0228, number doubtful; Fig. 100 shows Olympic B-63 with cased beams', 'photograph'], 'cabin-b-64': ['plaster relief', 'photograph st0229', 'photograph'],
  'cabin-b-59': ['dark timber ribs both ways, white panels', 'photographs st0222, st0223', 'photograph'],
  'cabin-c-56': ['plaster relief', S + ' Fig. 96', 'sister'], 'cabin-c-80': ['plaster, oval', S + ' Fig. 103', 'sister'], 'cabin-c-76': ['coffers', S + ' Fig. 101', 'sister'], 'cabin-c-84': ['shallow ribs', S + ' Fig. 102', 'sister'], 'cabin-b-40': ['plaster relief', S + ' Fig. 97', 'sister'],
};
for (const i of ['grand-port', 'grand-starboard', 'a-first-lifts', 'b-first-entrance', 'a-after-entrance', 'a-forward-first-class-starboard-vestibule', 'a-forward-first-class-port-vestibule', 'd-entry-starboard', 'd-entry-port']) FLAT[i] = ['plaster fields, ribs', 'as the stair halls of Figs 73, 74', 'inferred'];
for (const i of ['cabin-b-51', 'cabin-b-53', 'cabin-b-55', 'cabin-b-52', 'cabin-b-54', 'cabin-b-56', 'cabin-c-55', 'cabin-c-57', 'cabin-c-62', 'cabin-c-64']) FLAT[i] = ['plaster', 'as the other suites, B-58 to B-64', 'inferred'];
const CASED = {
  gymnasium: ['photographs st0217, st0218', 'photograph'], 'second-house': [S + ' Fig. 112', 'sister'], 'b-second-main': ['RMG G10776 (' + RMG + '20500)', 'sister'],
  'c-library': [S + ' Figs 115, 116', 'sister'], 'b-second-smoke': [S + ' Fig. 117', 'sister'], 'a-palm-starboard': [S + ' Fig. 85, photograph st0284', 'photograph'], 'a-palm-port': [S + ' Fig. 85, photograph st0284', 'photograph'],
  'b-cafe': ['photograph st0213', 'photograph'], 'b-port-private-promenade-by-b52-b54-b56': ['photographs st0230, st0282', 'photograph'], 'b-starboard-private-promenade-by-b51-b53-b55': ['photographs st0230, st0282', 'photograph'],
  'cabin-c-63': [S + ' Fig. 99', 'sister'],
};
for (const i of ['a-second-entrance', 'b-second-aft', 'c-second-entrance', 'c-second-aft', 'd-second-hall']) CASED[i] = ['as the second-class hall on B, RMG G10776', 'inferred'];
const FIRSTPUB = /first-class (corridor|stateroom)|private sitting|suite circulation|cabin access|connecting passage|cabin corridor|transverse passage|promenade access|enclosed first-class promenade|cloakroom|barber|enquir|purser and passenger|dining for passengers|musicians|unnumbered stateroom|wardrobe/;
const OFFICER = /officer|captain|chart|pilot|navigation and|steering|wireless/;
const kinds = {}, out = [];
for (const r of rooms) {
  const p = r.purpose, id = r.id, d = r.d, q = roomOf(id); let k, type, mat, s, st;
  if (FLAT[id]) { type = 'flat'; [mat, s, st] = FLAT[id]; k = /cabin/.test(id) ? 'suites with plaster ceilings' : 'first- and second-class public rooms, plaster'; }
  else if (/cooling room/.test(p)) { type = 'cased'; mat = 'gilt beams, red panels'; s = S + ' p0277, Fig. 87'; st = 'sister'; k = 'Turkish baths'; }
  else if (/Turkish/.test(p)) { type = 'bare'; mat = 'painted steel or tile, not known'; s = 'no picture of these rooms opened'; st = 'unresolved'; k = 'Turkish baths, hot rooms'; }
  else if (CASED[id]) { type = 'cased'; mat = 'cased beams, panels between'; [s, st] = CASED[id]; k = 'public rooms with cased beams'; }
  else if (/convertible/.test(p)) { type = 'bare'; mat = 'painted steel'; s = src.second[0] + '; the Olympic outer cabin E90 is of this kind'; st = 'inferred'; k = 'convertible cabins, E'; }
  else if (/^first-class stateroom/.test(p)) { type = 'cased'; mat = 'white cased beams, panels between'; s = src.first[0]; st = 'ABC'.includes(d) ? 'sister' : 'inferred'; k = 'ordinary first-class cabins'; if (st === 'inferred') k += ', D and E'; }
  else if (/^second-class stateroom/.test(p)) { type = 'bare'; mat = 'painted steel'; [s, st] = src.second; if (d !== 'E') st = 'inferred'; k = 'second-class cabins'; }
  else if (FIRSTPUB.test(p)) { type = 'cased'; mat = 'white cased beams, panels between'; s = 'film 1:31:07, 1:44:04 for the corridors; otherwise as the cabins beside them'; st = /corridor|passage|access|circulation/.test(p) ? 'film' : 'inferred'; k = 'first-class passages, wardrobes, offices'; }
  else if (OFFICER.test(p) && d === 'boat') { type = 'cased'; mat = 'boards between beams'; s = 'no picture opened'; st = 'unresolved'; k = 'officers and bridge'; }
  else if (/third-class (dining|smoking|social|stair)|covered third/.test(p)) { type = 'bare'; mat = 'painted steel; girder cased in the smoking room'; [s, st] = src.third; if (/covered third/.test(p)) st = 'inferred'; k = 'third-class public rooms'; }
  else if (/swimming bath/.test(p)) { type = 'bare'; mat = 'painted steel'; s = S + ' Fig. 88, photograph st0280'; st = 'photograph'; k = 'swimming bath'; }
  else if (/third-class stateroom/.test(p)) { type = 'bare'; mat = 'painted steel'; s = 'a fortiori from the second-class cabins; film 0:28:04'; st = 'inferred'; k = 'third-class cabins'; }
  else if (/bath|closet|lavator|washroom|sanitary|toilet|cubicle/.test(p)) { type = 'bare'; mat = 'painted steel'; s = 'no picture opened; as second-class cabins'; st = 'inferred'; k = 'baths, closets, lavatories'; }
  else if (/casing|uptake|skylight|ventilation|trunk|shaft|lift|tunnel/.test(p)) { type = 'bare'; mat = 'steel'; s = src.frame[0]; st = 'inferred'; k = 'casings, trunks, shafts'; }
  else { type = 'bare'; mat = 'painted steel'; s = 'a fortiori from the second-class cabins'; st = 'inferred'; k = 'crew, stores, galleys, machinery, holds'; }
  const light = ['boat', 'A'].includes(d) || false; // rooms on A lie under the boat deck, rooms on B under A
  const beam = ['A', 'B', 'boat'].includes(d) ? .152 : .254, raised = r.rise != null || d === 'boat' || ['a-lounge', 'a-reading', 'a-smoke'].includes(id), under = .10 + beam;
  const h = {under_beam: +under.toFixed(3)};
  // Heights are metres below the walking surface of the deck above, with the model's .10 of deck.
  const lining = type === 'flat' ? under + .036 : type === 'cased' ? under + .02 : null;
  const e = {id, d, kind: k, type, lined: type !== 'bare', below: raised ? null : lining && +lining.toFixed(3), clear: raised ? null : +(q.height + .10 - (lining ?? under)).toFixed(2), model: +q.height.toFixed(2), of: mat, status: st, source: s, drawn: own[id] ?? 'none'};
  if (raised) { e.note = 'under its own roof'; }
  if (['a-lounge', 'a-reading', 'a-smoke'].includes(id)) { e.clear = 3.73; e.model = id === 'a-lounge' ? 3.72 : 3.73; e.note = 'raised roof; 12 ft 3 in clear by the text of the Shipbuilder. What the hollow above holds is not recorded'; }
  if (['cabin-b-58', 'cabin-b-38', 'cabin-b-63'].includes(id)) { e.status = 'inferred'; e.note = 'the photograph is of one of two cabins, or its number is doubtful'; }
  out.push(e); (kinds[k] ??= []).push(e);
}
for (const k in kinds) { const v = kinds[k], c = {}; for (const e of v) c[e.d] = (c[e.d] ?? 0) + 1; const cl = v.map(e => e.clear).filter(Boolean); console.log(k, '|', v[0].type, '|', v.length, JSON.stringify(c), '|', [...new Set(v.map(e => e.status))].join('/'), '| clear', Math.min(...cl), Math.max(...cl)); }
const cnt = f => out.filter(f).length;
console.log('total', out.length, 'flat', cnt(e => e.type === 'flat'), 'cased', cnt(e => e.type === 'cased'), 'bare', cnt(e => e.type === 'bare'));
console.log('undrawn by module: flat', cnt(e => e.type === 'flat' && e.drawn === 'none'), 'cased', cnt(e => e.type === 'cased' && e.drawn === 'none'), 'bare', cnt(e => e.type === 'bare' && e.drawn === 'none'));
const by = {}; for (const e of out.filter(e => e.drawn === 'none')) (by[e.d + ' ' + e.type] ??= []).push(e); for (const k in by) console.log(k, by[k].length, 'area', by[k].reduce((s, e) => s + roomOf(e.id).area, 0).toFixed(0));
console.log('flat undrawn', out.filter(e => e.type === 'flat' && e.drawn === 'none').map(e => e.id).join());
console.log('missing ids', [...Object.keys(FLAT), ...Object.keys(CASED)].filter(i => !rooms.some(r => r.id === i)).join());
console.log('low', out.filter(e => e.clear && e.clear < 2).map(e => e.id + ' ' + e.clear).slice(0, 30).join(', '), out.filter(e => e.clear && e.clear < 2).length);
console.log(out.filter(e => /e-90|e-89/.test(e.id)).map(e => e.id + e.kind).join());
const about = {
  what: 'Issue #32: what hung over each of the rooms of the plan.',
  below: 'metres from the walking surface of the deck above down to the show face of the lining (flat) or of the cased beam (cased). null for bare steel and for rooms under a roof of their own.',
  frame: 'Follows runs/hull.json: the model has .10 of deck, then beams .254 under B to G and .152 under boat and A (that last depth is a guess of hull). Steel ends .354 or .252 down. Girders go .30 lower.',
  clear: 'height left under the lining or the beam, on deck data of 22 December 2026, before F and G drop (#184)',
  hollow: 'flat: the full depth of the beam, but only athwart, between beams .914 apart; nothing passes fore and aft except through a beam or beside a girder. cased: only between plating and panel, about .10 to .17 down, athwart. bare: none, the run shows and is drawn.',
  types: {flat: 'lining under all beams', cased: 'each beam boxed, panels fixed up between', bare: 'plating, beams and girders painted and in view'},
  drawn: 'module that draws the room itself; none = the underside of the deck is what one sees now',
};
writeFileSync('fresh/crew/runs/ceilings.json', '{"role":"ceilings","about":' + JSON.stringify(about, null, 1) + ',\n"passages":' + JSON.stringify([
  {where: 'first-class passages on A, B and C', type: 'cased', below: {A: .272, B: .272, C: .374}, status: 'film', source: 'film 1:31:07, 1:44:04; no photograph of one found'},
  {where: 'first-class passages on D and E', type: 'cased', below: {D: .374, E: .374}, status: 'inferred', source: 'as those above'},
  {where: 'second-class passages on D, E and F', type: 'bare', below: null, status: 'inferred', source: 'as the cabins, RMG G10780, G10779'},
  {where: 'working passage on E, third-class and crew passages', type: 'bare', below: null, status: 'film', source: 'film 1:31:52, 2:02:46, 0:27:44, 1:43:58: beams, two round ducts, guarded lamps'},
  {where: 'open promenades on A and B, well deck spaces', type: 'bare', below: null, status: 'sister', source: 'Shipbuilder 1911 Fig. 84'},
], null, 1) + ',\n"rooms":[\n' + out.map(e => JSON.stringify(e)).join(',\n') + '\n]}\n');
const H = JSON.parse(readFileSync('fresh/crew/runs/hull.json', 'utf8'));
const {deckZ} = await import(R + 'fresh/ship/plan.mjs'); for (const i of ['E/3F', 'B/1F', 'A/9A', 'boat/3A', 'G/2F']) { const b = H.runs.find(r => r.id === 'steel/beam/' + i); if (b) console.log(i, 'top', (deckZ(i.split('/')[0], b.path[0][0]) - b.path[0][2] - b.size[1] / 2).toFixed(3), 'bottom', (deckZ(i.split('/')[0], b.path[0][0]) - b.path[0][2] + b.size[1] / 2).toFixed(3)); }
