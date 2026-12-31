// What lay underfoot in every room of the plan, against what the model draws.
//
//   node fresh/crew/tools/flooring-audit.mjs      first: reads the built ship
//   node fresh/crew/tools/flooring-rooms.mjs      then: writes runs/flooring.json
//
// Heights, areas and origins come from the plan, so the file can be made again
// when decks move (#66, #184). Rules are tried from the top; the first wins.
import {readFileSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {rooms, roomOf, deckZ, raisedAt} from '../../ship/plan.mjs';
import {classAt} from '../../ship/air.mjs';
import {MODULES} from '../../ship/modules.mjs';

const own = {}; for (const [k, load] of Object.entries(MODULES)) { const m = await load(); for (const i of m.rooms ?? []) own[i] = k; }
const now = new Map(JSON.parse(readFileSync(new URL('../../out/flooring-audit.json', import.meta.url), 'utf8')).map(e => [e.id, e]));
const S = 'Shipbuilder 1911 ', LIT = S + 'p0213', FILM = 'film ';

// The coverings. t: metres over the steel, underlay included. All of the
// thicknesses are inferred: no source gives one for the ships.
const U = .019, K = {
  tiles: {t: U + .006, of: 'linoleum tiles on Litosilo'}, sheet: {t: U + .005, of: 'sheet linoleum on Litosilo'}, carpet: {t: U + .010, of: 'carpet on Litosilo'},
  litosilo: {t: U, of: 'bare Litosilo, floated, no joints, coved .06 up steel walls'}, ceramic: {t: U + .013, of: 'ceramic tiles in cement'}, wood: {t: .064, of: 'planks on steel'}, holdwood: {t: .064, of: 'ceiling boards on bearers'},
  steel: {t: 0, of: 'bare steel, painted or coated'}, plate: {t: .012, of: 'chequered plates on bearers'}, grating: {t: .035, of: 'open grating'}, none: {t: 0, of: 'no floor'},
};
const CENTRE = 'centred on the room both ways, cut under the border', DOOR = 'whole tile at the main door, cut at the far wall', LOOM = 'first strip along the inboard wall, cut at the shell', SHIP = 'seams fore and aft, one plank on the centre line', NONE = 'none';
const q = (kind, pattern, colours, status, source, more = {}) => ({kind, pattern, colours, status, source, border: 'none', start: NONE, ...more});

const HALL = q('tiles', 'plain pale squares, a dark star at every fourth tile, staggered', 'near white, black', 'sister', S + 'Figs 73, 74', {tile: .435, border: 'one plain row by the wall', start: 'on the axis of the stair'});
const HALL2 = q('tiles', 'chequer: dark squares with a light cross, light squares framed', 'dark and light; hue not known', 'sister', S + 'Fig. 112', {tile: .31, border: 'plain strip', start: 'on the axis of the stair'});
const CABIN1 = {};
const photo = (ids, pattern, colours, status, source) => { for (const i of ids) CABIN1[i] = q('carpet', pattern, colours, status, source, {start: CENTRE, border: 'none seen'}); };
photo(['cabin-b-60'], 'small lattice of four-lobed flowers', 'pale; hue not known', 'photograph', 'st0227');
photo(['cabin-b-59'], 'close foliage', 'dark; hue not known', 'photograph', 'st0222, st0223');
photo(['cabin-b-64'], 'small figure, close', 'middle grey in the photograph', 'photograph', 'st0229');
photo(['cabin-b-58', 'cabin-b-38'], 'small figure, close', 'middle grey in the photograph', 'inferred', 'st0221 shows one of the two');
photo(['cabin-b-51'], 'dark, close figure', 'dark', 'photograph', 'st0283');
photo(['cabin-b-63', 'cabin-c-63', 'cabin-c-56', 'cabin-c-76', 'cabin-c-80', 'cabin-c-84', 'cabin-b-40'], 'lozenge, trellis or small figure: see the plate for the room', 'hue not known', 'sister', S + 'Figs 96 to 103');

const BY = {
  'grand-entrance': HALL, 'a-entrance': HALL, 'a-after-entrance': HALL, 'b-first-entrance': HALL, 'grand-port': HALL, 'grand-starboard': HALL,
  'd-dining': q('tiles', 'interlaced straps and medallions', 'light blue, dark red, gold (named by Bryant); dark in the plate', 'sister', S + 'p0262, Fig. 75, Plate II', {tile: .75, border: 'plain band along walls and round bays', start: 'on the centre line, amidships of the room'}),
  'd-reception': q('carpet', 'Axminster, dark mottled scroll, with bordered rugs laid on it', 'dark; red with blue and gold (named by Bryant)', 'sister', S + 'p0262, Fig. 77', {start: LOOM}),
  'b-restaurant': q('carpet', 'Axminster, diagonal trellis of garlands, Louis Seize', 'rose (Rose du Barri, second hand)', 'sister', S + 'p0263, Fig. 78', {start: CENTRE}),
  'b-reception': q('tiles', 'squares with rugs laid on them', 'not known', 'inferred', 'modern account (Bryant)', {tile: .46, start: CENTRE}),
  'b-cafe': q('wood', 'narrow planks fore and aft, a perforated plate along the windows', 'dark wood', 'photograph', 'st0213', {start: SHIP}),
  'a-lounge': q('carpet', 'large scrolls and shells', 'dark; hue not known', 'sister', S + 'Fig. 79', {start: CENTRE}),
  'a-reading': q('carpet', 'plain, fine border line', 'dark pink (named by Bryant)', 'sister', S + 'Fig. 81', {border: 'fine line .3 from the wall', start: CENTRE}),
  'a-smoke': q('tiles', 'squares in frames with a floral centre', 'dark red and blue (tiles from the wreck, second hand)', 'sister', S + 'Fig. 82', {tile: .305, border: 'plain strip along walls and fireplace', start: CENTRE}),
  gymnasium: q('tiles', 'plain with a small dark square each foot', 'near white, brown (named by Bryant)', 'photograph', 'st0217', {tile: .305, start: CENTRE}),
  'f-swimming': q('ceramic', 'speckled walk, dark coping', 'blue and white linoleum by Bryant; dark mottled in the photograph', 'inferred', 'st0280 shows the look, not the material', {}),
  'f-turkish-cooling': q('ceramic', 'four-lobed leaf and star', 'hue not known', 'sister', S + 'Fig. 87; st0278 seems to show a lattice instead', {tile: .35, start: CENTRE}),
  'g-squash': q('holdwood', 'close boards', 'dark, white lines', 'sister', S + 'Fig. 89', {}),
  'c-library': q('carpet', 'Wilton', 'hue not known', 'sister', S + 'p0291, Figs 115, 116', {start: CENTRE}),
  'b-second-smoke': q('tiles', 'light ground, dark lozenge clusters, thin lines', 'hue not known', 'sister', S + 'p0291, Fig. 117', {tile: .29, start: CENTRE}),
  'd-second': q('tiles', 'framed squares, each with a long hexagon, light strips between', 'hue not known', 'sister', S + 'Fig. 113', {tile: .66, border: 'plain strip', start: CENTRE}),
  'grand-machinery': q('steel', 'plates', 'grey', 'inferred', 'by use'),
  'navigation-bridge': q('wood', 'planks, a grating at the telegraphs and wheel', 'pale', 'inferred', 'as the boat deck, st0403', {start: SHIP}),
  'officers': q('litosilo', 'passage and spaces between the officers’ rooms', 'red', 'inferred', LIT),
};
for (const i of ['a-palm-starboard', 'a-palm-port']) BY[i] = q('tiles', 'large chequer', 'light brown and beige by Beveridge, orange and white by Bryant', 'sister', S + 'Fig. 85', {tile: .46, start: CENTRE});
for (const i of ['second-house', 'a-second-entrance', 'b-second-aft', 'b-second-main', 'c-second-entrance', 'c-second-aft', 'd-second-hall']) BY[i] = {...HALL2, status: i === 'b-second-main' || i === 'second-house' ? 'sister' : 'inferred'};
for (const i of ['c-3general', 'c-3smoke', 'f-third-dining-aft','f-third-dining-forward']) BY[i] = q('litosilo', 'plain, dark, polished; no figure', 'dark; hue not known', 'sister', S + 'Figs 118, 119');

const RULES = [
  [/uptake|casing|machinery skylight|lift bank|ventilation shaft|ventilation trunk|light and air|ventilation and light|fan trunk|electrical trunk|mail lift|mail hoist|food lift|sheltered promenade|class boundary/i, () => q('none', 'an open shaft: a grating or nothing at this deck', '', 'inferred', 'plan')],
  [/^steam generation/, () => q('plate', 'chequered plates .9 by 1.8, on under the boilers, cut round the saddles', 'dark steel, ash', 'sister', S + 'Fig. 44, Plate VI (place and height; plate size and chequer inferred)', {tile: .914, border: 'closed against saddles, boilers and side', start: 'joints on frames'})],
  [/^main propulsion|turbine and condensers|^power generation/, () => q('plate', 'chequered plates .9 by 1.8, gratings round beds and hot pipes', 'steel, oiled', 'sister', S + 'Fig. 53, Plate VII', {tile: .914, start: 'joints on frames'})],
  [/shaft tunnel|shaft passage|watertight access|pipe tunnel/, () => q('plate', 'one line of chequered plates over the tank top', 'steel', 'inferred', 'by use', {tile: .914, start: 'joints on frames'})],
  [/refrigerated cargo|cold holds|beef|mutton|meat and poultry|bacon|poultry and game|fish store|milk|egg|ice|butter|thawing|cold store|cold provisions|fruit|flowers/i, r => q('litosilo', 'cement or lead over cork, falls to a drain, wood gratings laid on it', 'grey', 'inferred', 'usual for cold rooms; no source for the ship')],
  [/cargo hold|cargo on|lower hold|baggage|luggage|mail stowage|bulk|provisions|grocer|dry goods|flour|bottle|mineral|empties|empty|valuables|vegetable store|potato store|produce|store extension/i, r => ['tankTop', 'lowerOrlop', 'orlop'].includes(r.d) ? q('holdwood', 'ceiling boards .23 wide', 'bare pine', 'inferred', 'usual; no source for the ship', {start: SHIP}) : q('litosilo', 'plain', 'red', 'inferred', LIT)],
  [/chain (locker|stowage)|locker, chain/i, () => q('steel', 'bare plate', 'coated black', 'sister', 'Lee: bare steel beside the chain locker')],
  [/mail sorting|registered mail/, () => q('litosilo', 'plain', 'red', 'inferred', LIT)],
  [/tank enclosure|water tank|water storage|oil tank|brine|switchboard|fan room|ventilation machinery|ventilation room|^ventilation$|heating plant|emergency generating|workshop|engineers’ stores|ice-making|forepeak|peak store|stores at the stem|bunker hatch|carpentry|paint store|lamp maintenance|plumber|ash handling/i, () => q('steel', 'bare plate, chequered at machines', 'painted grey', 'inferred', 'by use')],
  [/promenade access|deck access|bridge lookout/, () => q('wood', 'planks as the deck outside', 'pale', 'inferred', S + 'p0213', {start: SHIP})],
  [/^enclosed first-class promenade|^private enclosed promenade/, r => q('wood', 'planks .11 to .13 wide, one cross plank at the door, perforated strip .15 by the windows', 'pale, dark seams', /private/.test(r.purpose) ? 'photograph' : 'inferred', 'st0230, st0282', {start: SHIP})],
  [/covered third-class promenade/, () => q('litosilo', 'plain', 'red', 'inferred', LIT)],
  [/Turkish|dressing lobby/, () => q('ceramic', 'small tiles', 'not known', 'unresolved', 'Shipbuilder p0277 tells of the walls only')],
  [/dressing cubicle|pool cubicle|electric light treatment/, () => q('ceramic', 'as the room beside it', 'not known', 'unresolved', 'no picture opened')],
  [/galley|kitchen|scullery|bakery|baker|larder|pantry|washing|food prep|meat prep|salad|vegetable (prep|wash)|confection|pastry|butcher|preparing meals|fuel bunker|coke|pastry/i, r => /coke|fuel/.test(r.purpose) ? q('steel', 'bare plate', 'black', 'inferred', 'by use') : q('ceramic', 'plain squares, coved at the walls, a gutter and drain, loose wood gratings at ranges and sinks', 'red-brown', 'inferred', 'usual; no source for the ship', {tile: .152, start: DOOR})],
  [/^private bathroom|^bathroom|^office closet|private lavatory|officers’ washroom|hospital bath|isolation bath/, r => q('tiles', 'small chequer or dot', 'white with a dark figure', 'unresolved', 'no picture opened; the present octagon tile is a guess', {tile: .152, start: DOOR})],
  [/closet|lavator|washroom|toilet|sanitary/, r => { const c = cls(r); return c === 'first' || c === 'second' ? q('ceramic', 'small tiles', 'white with a dark figure', 'unresolved', 'no picture opened', {tile: .10, start: DOOR}) : q('litosilo', 'plain, falls to a scupper', 'red', 'inferred', LIT); }],
  [/stairs|stair lobby|staircase hall/i, r => cls(r) === 'third' ? q('litosilo', 'plain', 'red', 'inferred', LIT + '; colour ' + FILM + '1:43:54') : q('tiles', 'plain squares', 'not known', 'inferred', 'as the halls', {tile: .305, start: DOOR})],
  [/barber/, () => q('tiles', 'framed squares', 'green and cream (tiles sold as Olympic’s; seller’s word)', 'sister', 'dealer’s page', {tile: .152, start: CENTRE})],
  [/passenger enquiries|gangway entrance|draught lobby|entrance hall|vestibule|entrance vestibule/, r => cls(r) === 'third' ? q('litosilo', 'plain', 'red', 'inferred', LIT) : q('tiles', 'as the hall beside it', 'near white, black', 'inferred', 'as Fig. 74', {tile: .435, border: 'plain row', start: DOOR})],
  [/first-class corridor|cabin corridor|cabin access|suite circulation|connecting passage|transverse passage|service recess/, r => q('tiles', 'plain or small figure', 'not known', 'inferred', 'modern account: no runners on B and C; the film lays a patterned runner over a pale floor at 1:44:00', {tile: .305, border: 'plain strip each side', start: 'on the middle line of the passage'})],
  [/^first-class stateroom|private sitting|wardrobe room|unnumbered stateroom/, r => CABIN1[r.id] ?? q('carpet', 'close small figure, fitted wall to wall', 'dark; several colourways', 'ABC'.includes(r.d) ? 'sister' : 'inferred', S + 'Figs 95 to 111', {start: LOOM})],
  [/convertible/, () => q('tiles', 'as second class, with a carpet square laid when let as first', 'not known', 'inferred', S + 'p0293; modern account: E43 to E88 carpeted as first', {tile: .305, start: DOOR})],
  [/second-class stateroom|class uncertain/, r => q('tiles', 'plain squares, two colours', 'green and cream possible (dealer)', /second/.test(r.purpose) ? 'sister' : 'inferred', S + 'p0293: “linoleum tiles”', {tile: .152, start: DOOR})],
  [/third-class (stateroom|dining|bar|store|pantry|smoking|social)|^third-class/, () => q('litosilo', 'plain, no joints', 'salmon to brick red', 'inferred', LIT + '; Beveridge, second hand; colour ' + FILM + '1:43:54')],
  [/steering|navigation|chart|pilot/, () => q('tiles', 'green and cream squares', 'green, cream', 'inferred', 'the same tile is said to lie in Britannic’s wheelhouse (dealer)', {tile: .152, start: CENTRE})],
  [/captain|officer|wireless|surgeon|doctor|purser|restaurant manager|smoking room$|mess room$|musicians/i, r => /sitting|day room|purser|surgeon|doctor|manager/.test(r.purpose) ? q('carpet', 'plain carpet square on linoleum', 'dark', 'inferred', 'by rank; no source') : q('sheet', 'plain', 'brown or green', 'inferred', 'by rank; no source')],
  [/hospital|isolation|medical|surgery/, () => q('litosilo', 'plain, coved', 'red', 'inferred', LIT)],
  [/passengers’ personal staff/, () => q('sheet', 'not known', 'not known', 'unresolved', 'Bryant: not known')],
  [/bar service|^bar$|first-class bar|beverage/, r => ({...q('tiles', 'as the room it serves', 'not known', 'inferred', 'by use', {tile: .305, start: DOOR})})],
  [/cloak|coat|telephone/, () => q('tiles', 'as the hall beside it', 'near white, black', 'inferred', 'by place', {tile: .435, start: DOOR})],
];
function cls(r) {
  const p = r.purpose ?? '';
  if (/first.class/i.test(p)) return 'first'; if (/second.class/i.test(p)) return 'second'; if (/third.class/i.test(p)) return 'third';
  if (/crew|firemen|stoker|greaser|trimmer|steward|engineer|seamen|cook|chef|staff|officer|store/i.test(p)) return 'crew';
  return classAt(r.d, roomOf(r.id).mid[0]);
}
// The covering each drawn material stands for.
const FAMILY = {cement: 'cement', carpet: 'carpet', floorTile: 'ceramic', lino: 'sheet', steelGrey: 'steel', linoRed: 'litosilo', secondThirdFloor: 'litosilo', machCheck: 'plate', diningFloor: 'tiles', stairsFloor: 'tiles', scrubbed: 'holdwood', receptionCarpet: 'carpet', secondHall: 'tiles', secondDining: 'tiles', tiles: 'tiles', restCarpet: 'carpet', loungeCarpet: 'carpet', teakDeck: 'wood', linoCheck: 'tiles', restTile: 'tiles', secondWilton: 'carpet', secondSmokeFloor: 'tiles', restCafeFloor: 'wood', loungePlain: 'carpet', loungeCheck: 'tiles', bathsWalk: 'ceramic', restLozGreen: 'carpet', bathsLino: 'tiles', bathsFloor: 'ceramic', restLozRed: 'carpet', restLozBlue: 'carpet', bathsCourtFloor: 'holdwood', bathsMosaic: 'ceramic'};
const STUDIED = new Set(['smoking', 'lounge', 'dining', 'restaurant', 'baths', 'second', 'stairs']);

const out = [], tally = {}, add = (k, r, a) => { const t = tally[k] ??= {rooms: 0, m2: 0}; t.rooms++; t.m2 += a; };
for (const r of rooms) {
  const R = roomOf(r.id), a = now.get(r.id), p = r.purpose ?? '', fit = BY[r.id] ?? RULES.find(([re]) => re.test(p))?.[1](r) ?? q('litosilo', 'plain, no joints', 'red', 'inferred', LIT + '; colour ' + FILM + '1:43:54');
  const k = K[fit.kind], mats = Object.entries(a.mats).sort((m, n) => n[1] - m[1]), mat = mats[0]?.[0] ?? null, fam = FAMILY[mat] ?? null;
  let verdict, why;
  if (fit.kind === 'none') { verdict = mat && a.points ? 'wrong' : 'ok'; why = mat && a.points ? 'a floor is drawn across an open shaft' : 'open shaft'; }
  else if (!a.points && !mat) { verdict = 'not measured'; why = 'too small to sample'; }
  else if (!mat) { verdict = 'missing'; why = 'nothing underfoot'; }
  else if (mat === 'canvas') { verdict = 'missing'; why = 'the roof under the room comes up through its floor'; }
  else if (fit.status === 'unresolved') { verdict = 'generic'; why = 'the record does not say'; }
  else if (/^(boiler-room|turbine-eng|reciprocating-eng)/.test(r.id)) { verdict = 'wrong'; why = 'height: see machines'; }
  else if (fam !== fit.kind && !(fam === 'sheet' && fit.kind === 'litosilo')) { 
    // Wrong only against a source. Two guesses that differ are a doubt.
    verdict = fit.status !== 'inferred' || mat === 'cement' && fit.kind === 'litosilo' ? 'wrong' : 'doubtful'; why = `${mat} for ${k.of}`;
  }
  else if (!own[r.id]) { verdict = 'generic'; why = 'one pattern for the whole class, laid from the ship’s zero'; }
  else { verdict = STUDIED.has(own[r.id]) || fit.status !== 'inferred' ? 'ok' : 'generic'; why = verdict === 'ok' ? 'right covering; border, start and hue still to do' : 'right covering, pattern guessed'; }
  const z = deckZ(r.d, R.mid[0], 0) + raisedAt(r.d, ...R.mid);
  out.push({id: r.id, d: r.d, name: r.name, kind: fit.kind, of: k.of, pattern: fit.pattern, ...(fit.tile ? {tile: fit.tile} : {}), colours: fit.colours, border: fit.border, start: fit.start, thick: k.t, area: +R.area.toFixed(1), deck: +z.toFixed(3), status: fit.status, ...(fit.status === 'sister' ? {ship: 'Olympic'} : {}), source: fit.source, now: mat, by: own[r.id] ?? 'none', verdict, why});
  add('verdict ' + verdict, r, R.area); add('kind ' + fit.kind, r, R.area); add('status ' + fit.status, r, R.area); if (verdict === 'wrong' || verdict === 'doubtful') add(`${verdict}: ${why}`, r, R.area);
}
const miss = Object.keys(BY).concat(Object.keys(CABIN1)).filter(i => !rooms.some(r => r.id === i));
const about = {
  what: 'What lay on the floor of each room of the plan, and what the model draws there.', made: 'node fresh/crew/tools/flooring-audit.mjs, then node fresh/crew/tools/flooring-rooms.mjs',
  thick: 'metres over the steel deck, underlay included; every thickness is inferred', deck: 'height of the steel deck at the middle of the room, from the plan data on the day of making', tile: 'side of one tile or repeat, scaled by eye from the plate unless the source gives it',
  start: 'where the first tile, strip or plank lies. Inferred everywhere except the halls', status: 'the weaker of covering and pattern', now: 'material of the built pack', by: 'module that draws the room itself; none = cabins.mjs', verdict: 'ok; generic: right kind, guessed pattern, or no source to judge by; wrong: against a source; doubtful: my inference differs from the model’s guess; missing; not measured',
};
const outside = [
  {where: 'first-class passages, A to E', of: K.tiles.of, thick: K.tiles.t, status: 'inferred', source: 'second hand: no runners on B and C', now: 'carpet on A to D; cement on E'},
  {where: 'second-class passages, C to F', of: K.tiles.of, thick: K.tiles.t, status: 'inferred', source: 'as the cabins, ' + S + 'p0293', now: 'lino'},
  {where: 'third-class and crew passages; working passage on E', of: K.litosilo.of, thick: K.litosilo.t, status: 'inferred', source: LIT + '; colour ' + FILM + '1:43:54', now: 'linoRed; cement'},
  {where: 'third-class space forward on E', of: 'wood deck 3 1/2 in', thick: .089, status: 'sister', source: 'Lee, E deck', now: 'linoRed'},
  {where: 'boat, A, B promenades', of: 'planks .127 wide, .064 thick, short of the side by a bare steel gutter', gutter: {boat: .25, A: .22, B: .30}, thick: .064, status: 'sister', source: S + 'Fig. 14; p0213; st0403', now: 'teakDeck to the edge'},
  {where: 'well decks, forecastle, poop', of: 'planks .152 wide in the wells', thick: .076, status: 'inferred', source: 'modern accounts', now: 'teakDeck'},
];
writeFileSync(new URL('../runs/flooring.json', import.meta.url), '{"role":"flooring","about":' + JSON.stringify(about, null, 1) + ',\n"outside":' + JSON.stringify(outside, null, 1) + ',\n"rooms":[\n' + out.map(e => JSON.stringify(e)).join(',\n') + '\n]}\n');
for (const [k, v] of Object.entries(tally).sort((a, b) => a[0].split(' ')[0].localeCompare(b[0].split(' ')[0]) || b[1].m2 - a[1].m2)) console.log(k, '|', v.rooms, 'rooms |', v.m2.toFixed(0), 'm2');
console.log('ids not in the plan:', miss.join() || 'none');
if (process.argv.includes('--rest')) for (const e of out.filter(e => e.kind === 'litosilo' && e.pattern === 'plain, no joints' && !/third/.test(e.name))) console.log(e.d, e.id, '|', rooms.find(r => r.id === e.id).purpose);
