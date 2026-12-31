// Register of everything that takes or gives water, and the stacks that serve it.
//   node fresh/crew/tools/fixtures.mjs        writes fresh/crew/runs/fixtures.json
//
// Research for the plumbing crew. Nothing in the ship reads this file.
//   1  fixtures  the model's items, corrected by the plans (tables below)
//   2  stacks    groups above one another, each with a way down that was tested
//                against wells, casings, doors, windows and public rooms
//   3  mains     lanes fore and aft, tested against rooms and watertight bulkheads
// Positions: x forward of the after perpendicular, y to port, z up from the keel.
import {execFileSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {fileURLToPath} from 'node:url';
import {plan, rooms, roomOf, roomAt, deckZ, deckHalf} from '../../ship/plan.mjs';

const WATERLINE = 10.54;                       // 34 ft 7 in, load draught
const LAYERS = ['boat', 'A', 'B', 'C', 'D', 'E', 'F', 'G'];
const r3 = v => Math.round(v * 1000) / 1000;
const WSL = 'White Star plan of first class, December 1911', NARA = 'NARA deck view', P4 = 'Shipbuilder 1911, Plate IV', P5 = 'Shipbuilder 1911, Plate V';
const roomSource = d => 'boatABC'.includes(d) ? [NARA + ' ' + d, 'measured'] : [d === 'F' || d === 'G' ? P5 : P4, 'sister'];

// --- 1. fixtures -------------------------------------------------------------
// What the plans say against the model. DROP takes surplus items of a room.
const DROP = [
  ['e-3gents-6', 'wc', 1, 'Plate IV draws 6'], ['e-2ladies-wc-4', 'wc', 1, 'Plate IV draws 4'],
  ['e-aft-bath-3', 'bath', 1, 'Plate IV draws 3 bathrooms here'],
  ['g-firemen-lavatory-at-g-level', 'wc', 3, 'Plate V labels this Firemen wash place'],
  ['e-bath-gentlemen-3', 'bath', 1, 'WCs of the gentlemen’s lavatory stand here on both plans'],
  ['e-bath-gentlemen-4', 'bath', 1, 'WCs of the gentlemen’s lavatory stand here on both plans'],
  ['f-bath-l-compartment-below-shampoo', 'wash', 1, 'L on Plate V is a locker'],
  ['f-bath-l-compartment-attendants', 'wash', 1, 'L on Plate V is a locker'],
  ['f-racquet-perimeter-l-labelled-compartment', 'wash', 1, 'L on Plate V is a locker'],
];
// Missing from the model. x, y at the middle of the fixture as nearly as the
// plan allows; `placed` says whether the plan draws the fixture or only its room.
const ADD = [];
const add = (kind, d, x, y, room, source, status, note, placed = 'room') => ADD.push({kind, d, x, y, room, source, status, note, placed});
for (const y of [.1, -.4, -1.5]) add('wc', 'E', 28.0, y, null, P4, 'inferred', 'Ladies’ lavatory at No. 5 hatch. The room is drawn, the number of WCs is not');
add('wash', 'E', 28.9, -.9, null, P4, 'inferred', 'Ladies’ lavatory at No. 5 hatch');
add('bath', 'E', 30.4, -.1, null, P4, 'sister', 'Bathroom at No. 5 hatch, missing with its walls');
add('bath', 'E', 30.4, -2.0, null, P4, 'sister', 'Bathroom at No. 5 hatch, missing with its walls');
for (const y of [.7, -.1, -.9]) add('wc', 'E', 137.3, y, null, WSL, 'measured', 'First-class gentlemen’s lavatory; the model has baths 3 and 4 here', 'drawn');
add('bath', 'E', 137.0, -2.3, null, WSL, 'measured', 'Fourth bathroom of this lavatory; both plans agree', 'drawn');
add('bath', 'E', 133.6, -1.2, null, WSL, 'measured', 'Third bathroom, aft of the lavatory', 'drawn');
add('wc', 'E', 77.0, 8.3, 'e-waiters-lavatory', P4, 'sister', 'Plate IV draws 4, model 2');
add('wc', 'E', 78.2, 8.3, 'e-waiters-lavatory', P4, 'sister', 'Plate IV draws 4, model 2');
add('wc', 'E', 160.4, 6.6, null, P4, 'sister', 'Midship stewards: Plate IV draws 8 and a bath, model 7');
add('bath', 'E', 160.4, 5.9, null, P4, 'sister', 'Midship stewards’ bath');
add('bath', 'E', 50.6, 1.4, 'e-2gents', P4, 'sister', 'Second bathroom of the second-class gentlemen');
for (const id of ['f-aft-no5-bath-upper', 'f-aft-no5-bath-lower', 'f-aft-bath-core-bath-2', 'f-aft-turbine-port-bath-1', 'f-aft-turbine-port-bath-2', 'f-aft-turbine-starboard-bath-1', 'f-aft-turbine-starboard-bath-2', 'f-engineers-port-aft-bathroom']) {
  const r = roomOf(id); add('bath', 'F', r3(r.mid[0]), r3(r.mid[1]), id, P5, 'sister', 'The model gives this bathroom a basin and no bath');
}
// Urinals: a slatted stand with rounded stalls on the White Star plan. Second
// class, third class and crew: no plan shows them, so none are listed.
for (const [d, x, y, n] of [['A', 196.3, 1.9, 2], ['B', 126.4, 2.4, 2], ['C', 126.0, -1.9, 2], ['C', 194.3, 2.1, 2], ['D', 194.6, 2.2, 2], ['E', 136.7, 2.0, 2], ['E', 195.4, -1.5, 2]])
  for (let i = 0; i < n; i++) add('urinal', d, x, r3(y - .7 * i), null, WSL, 'measured', 'Slatted stand with rounded stalls; the model has none in the ship', 'drawn');
for (const id of ['f-bath-unlabelled-cubicle-swimming-01', 'f-bath-unlabelled-cubicle-swimming-02']) { const r = roomOf(id); add('shower', 'F', r3(r.mid[0]), r3(r.mid[1]), id, P5 + '; Lome 1911 names showers here', 'inferred', 'Drawn with a curved mark, no label; the model has peg seats'); }
{ const p = plan.baths.pool; add('pool', 'F', p.x, p.y, 'f-swimming', P5 + '; Fig. 88; Lome 1911', 'sister', 'Filtered sea water, warmed by a steam coil; showers fresh', 'drawn'); }
// Ash ejector trunks lettered A.E. or ASH EJ on Plate V, and their outlets.
for (const [x, y] of [[163, 8.9], [168.4, 13], [185, 13], [162.9, -12], [169.5, -12.3], [185.5, -12.5], [115.7, 12.5], [114.7, -12.5]]) add('ashEjector', 'F', x, y, null, P5, 'sister', 'Trunk lettered A.E. or ASH EJ. The Shipbuilder gives ten ejectors; eight letters are read', 'drawn');
for (const x of [169, 169.9, 182.4]) add('ashOutlet', 'E', x, r3(-deckHalf('E', x)), null, 'Rigging plan, yard no. 401, close view 3: dots at frames 44, 45 and 58', 'inferred', 'Nearly 1 m above E. Beside the ASH EJ trunks, so read as their outlets, not as sanitary discharges', 'drawn');

const FIRST = /first-class stateroom|private bathroom|private sitting/, CREW = /crew|steward|firem|seamen|greaser|engineer|officer|captain|pilot|storemen|carpenter|boatswain|arms|waiter|chef|purser|surgeon|doctor|medical|hospital|isolation|postal|barber|manager|musician|wireless|deck hands|lamp|cook|barman|bak/i;
const LAV = /lavator|bathroom|water closet|washroom|toilet|sanitary|wash place/i;
const FOOD = /galley|pantry|kitchen|scullery|bak|wash(ing)? up|vegetable|potato|butcher|larder|bar\b|café|confection/i;
function klass(r, x) {
  const s = r.purpose + ' ' + r.name + ' ' + r.id;
  if (/third-class|^d3-|third/i.test(s) && !/third officer/i.test(s)) return 'third';
  if (/second-class|\be-2|\bd2-|second/i.test(s) && !/second officer|second-engineer/i.test(s)) return 'second';
  if (FIRST.test(r.purpose) || /first-class|convertible/i.test(s)) return 'first'; if (CREW.test(s)) return 'crew'; if (FOOD.test(s)) return 'service';
  if (r.d === 'boat') return 'crew'; if ('ABC'.includes(r.d)) return 'first';
  if (r.d === 'D') return x > 166 ? 'first' : 'second'; if (r.d === 'E') return x > 84 && x < 205 ? 'first' : 'second'; return x < 82 ? 'second' : 'crew';
}
const NEED = {wc: ['saltCold'], urinal: ['saltCold'], bath: ['saltHot', 'saltCold', 'freshHot', 'freshCold'], shower: ['freshHot', 'freshCold'], sink: ['freshHot', 'freshCold'], boilerPot: ['freshCold', 'steam'], bubbler: ['freshCold'], pool: ['saltCold', 'steam'], ashEjector: ['saltCold'], stall: ['freshHot', 'freshCold'], tank: ['freshCold'], hydrant: ['saltCold']};
const DRAIN = {wc: 'soil', urinal: 'soil', bath: 'waste', shower: 'waste', sink: 'waste', bubbler: 'waste', pool: 'to the side', ashEjector: 'its own outlet in the side', stall: 'waste', boilerPot: 'waste', tank: 'overflow', ashOutlet: 'sea', scupper: 'sea'};
// How a basin is served. First class on Boat to D: hot and cold (index of the
// White Star plan). E is left out of that line and draws the folding sign.
function basin(r, k, x, y) {
  if (LAV.test(r.purpose + r.name)) return {form: 'fixed', needs: ['freshHot', 'freshCold'], drain: 'waste', status: 'sister', why: 'Lome 1911: the basins have hot and cold fresh water'};
  if (r.d === 'boat') return {form: 'fixed', needs: ['freshCold'], drain: 'waste', status: 'inferred', why: 'A fresh-water tank behind No. 1 funnel served the officers (Book b126)'};
  if (k === 'first' && r.d !== 'E') {
    const inner = Math.abs(y) < 6.8, form = r.d === 'D' ? inner && x < 198 ? 'fixed' : 'folding' : r.d === 'C' ? x > 168 ? inner && x < 196 ? 'fixed' : 'folding' : 'fixed, two bowls' : r.d === 'B' && x > 126 && x < 136 && inner ? 'fixed, two bowls' : 'not read';
    return {form, needs: ['freshHot', 'freshCold'], drain: 'waste', status: 'measured', why: WSL + ', index: Boat, A, B, C and D have hot and cold water'};
  }
  if (k === 'first') return {form: 'folding', needs: [], drain: 'can, emptied by hand', status: 'inferred', why: WSL + ': the index leaves E out of hot and cold water, and every basin there has the folding sign'};
  if (k === 'second') return {form: 'folding', needs: [], drain: 'can, emptied by hand', status: 'inferred', why: 'Modern account of the Compactom basin, filled and emptied by the steward (Wikipedia, notes 8 and 9). No plan draws the basins'};
  if (k === 'third') return {form: 'folding', needs: [], drain: 'can, emptied by hand', status: 'inferred', why: 'Same account, note 21: only rooms for families and single women had basins, filled by hand from a small tank on the wall'};
  if (k === 'service') return {form: 'fixed', needs: ['freshHot', 'freshCold'], drain: 'waste', status: 'inferred', why: 'Working rooms'};
  return {form: 'folding', needs: [], drain: 'can, emptied by hand', status: 'unresolved', why: 'No record of water in crew cabins'};
}
const fixtures = [], gone = [];
const left = new Map(DROP.map(([id, kind, n, why]) => [id + '/' + kind, {n, why}]));
const near = (d, x, y) => roomAt(d, x, y) ?? rooms.filter(r => r.d === d).map(r => { const b = roomOf(r.id).box; return {r, s: Math.max(0, b[0] - x, x - b[2]) + Math.max(0, b[1] - y, y - b[3])}; }).sort((p, q) => p.s - q.s)[0].r;
function put({kind, d, x, y, room, source, status, note, model, id, placed}) {
  const r = room ? roomOf(room) : {...near(d, x, y), d}, k = klass(r, x), f = {id, kind, deck: d, room: room ?? null, near: room ? undefined : r.id, class: k, at: [r3(x), r3(y), r3(deckZ(d, x))], needs: NEED[kind] ?? [], drain: DRAIN[kind] ?? 'none', model, status, placed, evidence: source, note};
  if (kind === 'sink' && FOOD.test(r.purpose)) f.needs = [...f.needs, 'steam'];
  if (kind === 'wash') { const b = basin(/lavatory/i.test(note ?? '') ? {...r, purpose: 'lavatory'} : r, k, x, y); f.form = b.form; f.needs = b.needs; f.drain = b.drain; f.water = b.why; f.waterStatus = b.status; }
  fixtures.push(f);
}
for (const d of [...LAYERS, 'orlop', 'tankTop']) for (const i of plan.houses[d].items) {
  if (!['wash', 'bath', 'wc', 'sink', 'tank', 'boilerPot', 'bubbler', 'stall'].includes(i.kind)) continue;
  const q = left.get(i.parent + '/' + i.kind);
  if (q?.n) { q.n--; gone.push({id: i.id, kind: i.kind, deck: d, why: q.why}); continue; }
  const r = roomOf(i.parent), [source, best] = roomSource(d), drawnWsl = klass(r, i.x) === 'first' && 'ABCDE'.includes(d);
  // The room is on a plan. The fixture is drawn, or lettered, only for some.
  const label = /wc|bath/.test(i.kind) && !/firem|seamen|crew-wc/.test(i.parent);
  const status = label ? drawnWsl ? 'measured' : best : drawnWsl && i.kind === 'wash' ? 'measured' : 'inferred';
  put({kind: i.kind, d, x: i.x, y: i.y, room: i.parent, source: drawnWsl ? WSL + '; ' + source : source, status, placed: label || drawnWsl ? 'room and number drawn, place in the room set by the model' : 'room only', model: 'as built', id: i.id});
}
ADD.forEach((a, i) => put({...a, model: 'missing', id: 'add/' + a.d + '/' + a.kind + '-' + (i + 1)}));
// Fire hydrants and scuppers: no record of number or place. A rule, not a find.
const both = (d, xs, y, make) => { for (const x of xs) for (const s of [1, -1]) if (deckHalf(d, x) > 2) put({d, x, y: s * y(d, x), room: null, status: 'inferred', model: 'missing', ...make, id: `rule/${d}/${make.kind}-${x}${s > 0 ? 'p' : 's'}`}); };
for (const [d, xs] of [['A', [60, 82, 104, 124, 142, 160, 178, 196]], ['B', [60, 82, 104, 122, 142, 160, 178, 196]], ['C', [15, 30, 52, 75, 104, 122, 142, 160, 178, 196, 214, 230]], ['D', [30, 52, 75, 104, 122, 142, 160, 178, 196, 214]], ['E', [30, 52, 75, 104, 122, 142, 160, 178, 196, 214]], ['F', [30, 52, 75, 104, 122, 142, 160, 178, 196, 214]]])
  both(d, xs, (d, x) => Math.min(6.2, deckHalf(d, x) - 1.5), {kind: 'hydrant', source: 'US inquiry, Smith: a hydrant on the deck. No list of them', placed: 'rule: one each side, about 20 m apart'});
for (const [d, xs] of [['C', [15, 21, 26, 32, 215, 221, 226, 231]], ['B', [4, 236, 246]], ['A', [60, 80, 100, 120, 140, 160]], ['boat', [60, 80, 100, 120, 140, 160, 180]]])
  both(d, xs, (d, x) => deckHalf(d, x) - .3, {kind: 'scupper', source: 'British inquiry, Joughin: a scupper outside a door on E. No list of them', placed: 'rule: about every 6 m in the wells, 20 m on the long decks'});

// --- 2. stacks ----------------------------------------------------------------
const seg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
// Holes in a deck: casings, stair wells, hatches, lifts, the pool.
const HOLES = {}; const hole = (d, a, b, lo, hi, name) => (HOLES[d] ??= []).push({a, b, lo, hi, name});
for (const c of [...plan.cuts, ...plan.cargo.hatches, ...plan.wells.seats]) hole(c.d ?? c.deck, c.a, c.b, c.lo, c.hi, c.name);
for (const d of LAYERS) {
  if (d !== 'boat' && d !== 'F' && d !== 'G') hole(d, 167.8, 169.95, -3.05, 3.05, 'first-class lifts');
  for (const [a, b] of [[106.14, 120.26], [141.54, 155.57], [176.94, 191.11], [95.41, 102.41], [76.14, 81.38]]) hole(d, a, b, -3.12, 3.12, 'casing');
  hole(d, 73.3, 76.1, -3.1, 3.1, 'electrical trunk'); hole(d, 55.3, 57.1, -3.1, 3.1, 'vent stack');
}
{ const p = plan.baths.pool; hole('F', p.a, p.b, p.lo, p.hi, 'pool'); }
// Pipes rise inside a boiler casing only between fan trunk and uptake, .9 m wide
// (board #181). The ladder is in the port one, so pipes take the starboard one.
const BAYS = [[107.73, 108.65], [117.05, 117.97], [143.84, 144.76], [152.86, 153.78], [179.28, 180.2], [188.34, 189.26]];
const bay = (x, y, m, out = -3.02) => BAYS.find(([a, b]) => x > a + m && x < b - m && y > out + m && y < -1.8 - m);
// Space other trades have reserved on the board, as it stands today.
const TAKEN = JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL('../board.mjs', import.meta.url)), 'read', '--kind', 'reserve', '--limit', '5000', '--json'], {encoding: 'utf8', maxBuffer: 1e8})).filter(e => e.box && !e.who.startsWith('plumbing') && !['withdrawn', 'done'].includes(e.state));
const taken = (x, y, z0, z1, m) => TAKEN.find(({box: b}) => x > b[0] - m && x < b[3] + m && y > b[1] - m && y < b[4] + m && z1 > b[2] && z0 < b[5]);
const inHole = (d, x, y, m) => bay(x, y, 0, -3.6) ? undefined : (HOLES[d] ?? []).find(h => x > h.a - m && x < h.b + m && y > h.lo - m && y < h.hi + m);
const PUBLIC = /reception|dining saloon|à la carte|café|lounge|conversation|smoking|library|reading|swimming|turkish|entrance hall|private sitting|enclosed promenade|private enclosed|social/i;
const EASY = /lavator|bath|water closet|washroom|toilet|pantry|service|store|linen|locker|scullery|cupboard|dressing|recess|wash/i;
const NEVER = /stair|lift|hatch|casing|steam gen|turbine|propulsion|power gen|uptake|tunnel|hoist|trunk/i;
const kindOf = r => NEVER.test(r.purpose) && !/recess/.test(r.purpose) ? 'never' : PUBLIC.test(r.purpose) ? 'public' : EASY.test(r.purpose) ? 'easy' : 'plain';
const seen = new Map();
function room(d, x, y) { const k = d + Math.round(x * 20) + ',' + Math.round(y * 20); if (!seen.has(k)) seen.set(k, roomAt(d, x, y)); return seen.get(k); }
const furn = {}; for (const d of LAYERS) furn[d] = plan.houses[d].items.filter(i => !['wc', 'bath', 'wash', 'sink'].includes(i.kind));
const inItem = (i, x, y, m) => { const c = Math.cos(i.angle), s = Math.sin(i.angle), dx = x - i.x, dy = y - i.y; return Math.abs(dx * c + dy * s) < i.length / 2 + m && Math.abs(-dx * s + dy * c) < i.breadth / 2 + m; };
// A box of half-width h standing on deck d against a wall: its price, or Infinity.
function shaft(d, x, y, h) {
  const no = [Infinity]; if (taken(x, y, deckZ(d, x) - .1, deckZ(LAYERS[LAYERS.indexOf(d) - 1] ?? d, x) - .1, h)) return no;
  if (bay(x, y, h)) return [.6, {room: 'boiler casing, starboard bay', corner: true, hits: [], public: false}];
  if (bay(x, y, 0, -3.6) || inHole(d, x, y, h + .02)) return no;
  const q = room(d, x, y); if (!q) return no;
  const kind = kindOf(q); if (kind === 'never') return no;
  const r = roomOf(q.id), n = r.walls.map(w => ({w, s: seg([x, y], w.p, w.q)})).sort((a, b) => a.s - b.s);
  if (n[0].s < h + .03 || n[0].s > h + .28) return no;
  for (const {w} of n) for (const o of w.openings) {
    const e = [(w.q[0] - w.p[0]) / w.length, (w.q[1] - w.p[1]) / w.length], at = v => [w.p[0] + e[0] * v, w.p[1] + e[1] * v];
    if (seg([x, y], at(o.a), at(o.b)) < h + (o.type === 'door' ? .45 : .2)) return no;
  }
  const corner = !!n[1] && n[1].s < h + .32, hits = furn[d].filter(i => Math.abs(i.x - x) < 2 && Math.abs(i.y - y) < 2 && inItem(i, x, y, h * .8)).map(i => i.kind);
  return [(kind === 'public' ? 24 : kind === 'easy' ? .3 : 1.6) + (corner ? 0 : .8) + hits.length * 2.5, {room: q.id, corner, hits, public: kind === 'public'}];
}
// Watertight bulkheads: a drain may not cross one below its top. J to C end at
// E, so the deckhead of E is free there; the others go on to D. [on F and above, below]
const BULK = {P: [10.973, 10.973], O: [28.346, 28.346], N: [44.806, 44.806], M: [64.008, 65.017], L: [81.382, 81.382], K: [102.413, 102.413], J: [113.386, 113.386], H: [131.674, 131.674], G: [148.207, 149.047], F: [167.071, 166.421], E: [183.794, 183.794], D: [199.135, 200.254], C: [215.798, 215.798], B: [229.033, 231.343], A: [248.859, 248.859]};
const wall = (d, p, q) => Object.entries(BULK).find(([k, [f, g]]) => { const b = d === 'G' ? g : f; return (d === 'G' || d === 'F' || d === 'E' && !'JHGFEC'.includes(k)) && (p - b) * (q - b) <= 0; })?.[0];
const STEP = .2, REACH = 14, TOP = .15;
class Heap { a = []; push(v) { const a = this.a; let i = a.push(v) - 1; while (i) { const p = i - 1 >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } } pop() { const a = this.a, t = a[0], l = a.pop(); if (a.length) { a[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1][0] < a[c][0]) c++; if (a[i][0] <= a[c][0]) break; [a[c], a[i]] = [a[i], a[c]]; i = c; } } return t; } }
// From under deck `top`, starting anywhere within 1.6 m of (x0, y0), down to the
// side of the ship under deck `out`. A layer is the deckhead of a deck.
function route(top, x0, y0, h, out, members) {
  const from = LAYERS.indexOf(top) + 1, last = LAYERS.indexOf(out) + 1, cost = new Map(), back = new Map(), heap = new Heap(), price = new Map();
  const key = (l, i, j) => l * 1e6 + (i + 500) * 1000 + j + 500, X = i => x0 + i * STEP, Y = j => y0 + j * STEP;
  const go = (l, i, j, c, b, how) => { const k = key(l, i, j); if (c < (cost.get(k) ?? Infinity)) { cost.set(k, c); back.set(k, [b, l, i, j, how]); heap.push([c, l, i, j]); } };
  for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) if (Math.abs(Y(j)) < deckHalf(top, X(i)) - .4 && !inHole(top, X(i), Y(j), h)) go(from, i, j, Math.hypot(i, j) * STEP * .4, null, 'start');
  while (heap.a.length) {
    const [c, l, i, j] = heap.pop(), k = key(l, i, j); if (c > cost.get(k) + 1e-9) continue;
    const d = LAYERS[l], x = X(i), y = Y(j);
    if (l === last && Math.abs(y) > deckHalf(d, x) - .5) { const path = []; let q = k; while (q != null) { const b = back.get(q); path.push({l: b[1], x: r3(X(b[2])), y: r3(Y(b[3])), how: b[4]}); q = b[0]; } return {cost: r3(c), path: path.reverse()}; }
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = i + di, b = j + dj, nx = X(a), ny = Y(b); if (Math.abs(a * STEP) > REACH || Math.abs(ny) > deckHalf(d, nx) - .3) continue;
      const hit = inHole(d, nx, ny, 0); if (inHole(LAYERS[l - 1], nx, ny, h) || hit && hit.name !== 'pool' || di && wall(d, x, nx)) continue;
      const z = deckZ(LAYERS[l - 1], nx) - .1 - TOP; if (taken(nx, ny, z - .45, z, h * .7)) continue;
      const q = room(d, nx, ny); go(l, a, b, c + STEP * ((q && kindOf(q) === 'public' ? 2.2 : .5) * (di ? 2 : 1)), k, 'run');
    }
    if (l < last) {
      const p = price.get(k) ?? shaft(d, x, y, h); price.set(k, p);
      if (p[0] < Infinity) { const pull = members.filter(m => m.deck === d).reduce((s, m) => Math.max(s, Math.hypot(m.at[0] - x, m.at[1] - y)), 0); go(l + 1, i, j, c + p[0] + pull * .3, k, 'drop'); }
    }
  }
  return null;
}
// Groups: on one deck by links, then deck to deck where the middles stand close.
function groups(list, link, over) {
  const mid = g => [g.reduce((s, f) => s + f.at[0], 0) / g.length, g.reduce((s, f) => s + f.at[1], 0) / g.length], out = [];
  for (const d of LAYERS) {
    const open = list.filter(f => f.deck === d);
    while (open.length) {
      const g = [open.pop()];
      for (let i = 0; i < g.length; i++) for (let j = open.length - 1; j >= 0; j--) if (Math.hypot(open[j].at[0] - g[i].at[0], open[j].at[1] - g[i].at[1]) < link && Math.abs(open[j].at[0] - g[0].at[0]) < 6 && !wall('F', open[j].at[0], g[i].at[0])) g.push(...open.splice(j, 1));
      const m = mid(g), s = out.map(o => ({o, r: Math.hypot(o.m[0] - m[0], o.m[1] - m[1])})).filter(q => q.r < over && !wall('F', q.o.m[0], m[0])).sort((a, b) => a.r - b.r)[0];
      if (s) s.o.g.push(...g); else out.push({m, g: [...g]});
    }
  }
  return out;
}
const wet = fixtures.filter(f => ['soil', 'waste'].includes(f.drain) && LAYERS.includes(f.deck));
const HEAVY = new Set(['wc', 'urinal', 'bath', 'shower', 'sink', 'stall', 'boilerPot', 'bubbler']);
const heavy = wet.filter(f => HEAVY.has(f.kind) || f.form === 'fixed' && f.waterStatus === 'sister'), cabins = wet.filter(f => !heavy.includes(f));
const stacks = [];                // top of a pipe below the plating: a cross run lies between the beams
function solve(list, name, h, link, over, bore) {
  for (const {g} of groups(list, link, over)) {
    const decks = LAYERS.filter(d => g.some(f => f.deck === d)), top = decks[0], upper = g.filter(f => !'FG'.includes(f.deck)), low = g.filter(f => 'FG'.includes(f.deck));
    const t = g.filter(f => f.deck === top), lead = t.some(f => f.drain === 'soil') ? t.filter(f => f.drain === 'soil') : t;
    const x = lead.reduce((s, f) => s + f.at[0], 0) / lead.length, y = lead.reduce((s, f) => s + f.at[1], 0) / lead.length, out = upper.length ? 'E' : 'F';
    const s = {id: '', kind: name, at: [r3(x), r3(y)], box: r3(2 * h), bore, decks, count: g.length, members: g.map(f => f.id), lower: upper.length && low.length ? 'fixtures on F or G stand below this outlet: their own drain' : undefined, way: null};
    stacks.push(s);
    if (top === 'G') { s.way = {result: 'below the waterline, needs a tank and pump'}; continue; }
    const best = route(top, x, y, h, out, g); if (!best) { s.way = {result: 'no way found'}; continue; }
    let run = 0; const path = [], drops = [], runs = {}, P = best.path; let room0 = 9;
    P.forEach((p, i) => {
      const d = LAYERS[p.l], q = P[i - 1], n = P[i + 1]; if (p.how === 'drop') run = 0;
      if (p.how === 'run') { const st = Math.hypot(p.x - q.x, p.y - q.y); run += st; runs[d] = r3((runs[d] ?? 0) + st); }
      const z = deckZ(LAYERS[p.l - 1], p.x) - .1 - TOP - run / 50; room0 = Math.min(room0, z - (h > .1 ? .13 : .05) - deckZ(d, p.x));
      if (!q || !n || p.how === 'drop' || n.how === 'drop' || (n.x - p.x) * (p.y - q.y) !== (n.y - p.y) * (p.x - q.x)) path.push([p.x, p.y, r3(z)]);
      if (p.how === 'drop') drops.push({deck: LAYERS[p.l - 1], x: p.x, y: p.y, ...shaft(LAYERS[p.l - 1], p.x, p.y, h)[1]});
    });
    const end = path.at(-1), start = path[0], far = {};
    for (const f of upper.length ? upper : g) { const at = f.deck === top ? {x: start[0], y: start[1]} : drops.find(v => v.deck === f.deck) ?? {x: start[0], y: start[1]}; far[f.deck] = r3(Math.max(far[f.deck] ?? 0, Math.hypot(f.at[0] - at.x, f.at[1] - at.y))); }
    const shift = r3(Object.entries(runs).filter(([d]) => LAYERS.indexOf(d) <= LAYERS.indexOf(out)).reduce((v, [, n]) => v + n, 0));
    s.way = {result: 'found', shift, path, drops, runs, farthest: far, outlet: {x: end[0], y: end[1], z: end[2], aboveWater: r3(end[2] - (h > .1 ? .13 : .05) - WATERLINE), afterFDrop: out === 'F' && end[0] > 149 && end[0] < 183.8 ? r3(end[2] - (h > .1 ? .13 : .05) - .457 - WATERLINE) : undefined}, headroom: r3(room0), publicRooms: [...new Set(drops.filter(v => v.public).map(v => v.room))], furniture: drops.filter(v => v.hits.length).map(v => v.deck + ' ' + v.room + ': ' + v.hits)};
  }
}
solve(heavy, 'soil', .2, 3, 4, 'soil 102 mm, vent 76 mm, four supplies');
solve(cabins, 'cabin waste', .06, 2.2, 1.6, 'waste 38 mm, hot and cold 19 mm');
stacks.sort((a, b) => a.kind === b.kind ? a.at[0] - b.at[0] : a.kind < b.kind ? 1 : -1);
const no = {}, byId = new Map(fixtures.map(f => [f.id, f]));
for (const s of stacks) { s.id = (s.kind === 'soil' ? 'S' : 'W') + String(no[s.kind] = (no[s.kind] ?? 0) + 1).padStart(2, '0'); for (const m of s.members) byId.get(m).stack = s.id; }

// Two stacks standing in one another on a deck, and fixtures inside a reserve.
const overlaps = [];
for (let i = 0; i < stacks.length; i++) for (let j = 0; j < i; j++) for (const p of stacks[i].way.drops ?? []) for (const q of stacks[j].way.drops ?? []) { const m = (stacks[i].box + stacks[j].box) / 2 - .01; if (p.deck === q.deck && Math.abs(p.x - q.x) < m && Math.abs(p.y - q.y) < m) overlaps.push([stacks[j].id, stacks[i].id, p.deck, p.room]); }
const blocked = fixtures.filter(f => f.model === 'as built' || f.placed === 'drawn').map(f => [f.id, taken(f.at[0], f.at[1], f.at[2] + .1, f.at[2] + 2, .1)]).filter(v => v[1]).map(([id, e]) => [id, '#' + e.id, e.topic]);

// --- 3. mains -----------------------------------------------------------------
// What a straight lane meets: rooms it enters, wells and bulkheads it crosses.
function lane(id, role, what, d, a, b, lo, hi, drop0, drop1, note) {
  const up = LAYERS[LAYERS.indexOf(d) - 1], meets = new Map(), holes = new Set(), boxes = [];
  for (let x = a; x <= b; x += .25) for (const y of [lo + .02, (lo + hi) / 2, hi - .02]) { const r = room(d, x, y); if (r) meets.set(r.id, (meets.get(r.id) ?? 0) + .25 / 3); const h = inHole(d, x, y, 0); if (h) holes.add(h.name); if (Math.abs(y) > deckHalf(d, x)) holes.add('outside the shell'); }
  for (let x = a; x < b - .01;) { const e = Math.min(b, x + 12), top = [x, e].map(v => deckZ(up, v) - .1); boxes.push([r3(x), lo, r3(Math.min(...top) - drop1), r3(e), hi, r3(Math.max(...top) - drop0)]); x = e; }
  const others = TAKEN.filter(({box: t}) => boxes.some(q => q[0] < t[3] && q[3] > t[0] && q[1] < t[4] && q[4] > t[1] && q[2] < t[5] && q[5] > t[2])).map(e => '#' + e.id + ' ' + e.who);
  return {id, role, what, deck: d, boxes, others, enters: [...meets].map(([k, v]) => [k, r3(v)]).filter(v => v[1] > .1), holes: [...holes], bulkheads: Object.entries(BULK).filter(([k, [f]]) => f > a && f < b && (d === 'F' || !'JHGFEC'.includes(k))).map(([k]) => k), note};
}
const FOUR = 'fresh cold 76, fresh hot 64, salt cold 102, salt hot 76', F = 'plumbing-fresh';
const mains = [
  lane('M1', F, FOUR, 'E', 104.8, 214, 5.3, 5.7, .25, .5, 'Outboard edge of the port working passage'),
  lane('M2', F, FOUR + ', aft', 'E', 24, 81, 4.03, 4.43, .25, .5, 'After passage, outboard of the main duct of ventilation'),
  lane('M3', F, FOUR + ', link past the engine casing', 'F', 80.8, 102.8, 8.6, 9, .25, .5, 'Port passage of F. On E the engine casing fills y -6.9 to 6.9'),
  lane('M4', F, 'fire and wash-deck main 102', 'E', 102.8, 211.2, -7, -6.7,.25, .45, 'Outboard edge of the starboard passage'),
  lane('M5', F, 'fire and wash-deck main 102, aft', 'E', 63.2, 102.8, -8.3, -8, .25, .45, 'Outboard edge of the starboard passage aft'),
];
for (const [n, a, b] of [[5, 166.5, 183.7], [4, 149.1, 166.3], [3, 131.8, 148.9], [2, 113.5, 131.5], [1, 102.5, 113.3]]) for (const s of [1, -1]) mains.push({id: 'B' + n + (s > 0 ? 'p' : 's'), role: 'plumbing-pumps', what: 'one main of 254 with flanges of 394, one bilge line of 89', deck: 'tankTop', boxes: [[a, s > 0 ? 2.3 : -3, 1.62, b, s > 0 ? 3 : -2.3, 2.24]], enters: ['boiler room ' + n], holes: [], bulkheads: [], note: 'Under the stokehold plates between the saddles. One main each side: the Wreck Report has two independent mains'});

// --- counts and file -----------------------------------------------------------
const tally = (list, f) => list.reduce((o, v) => { const k = f(v); o[k] = (o[k] ?? 0) + 1; return o; }, {});
const kinds = {}, basins = {}, found = stacks.filter(s => s.way.result === 'found');
for (const f of fixtures) { const k = kinds[f.kind] ??= {total: 0}; k.total++; k[f.status] = (k[f.status] ?? 0) + 1; }
for (const f of fixtures) if (f.kind === 'wash') { const k = basins[f.class] ??= {piped: 0, byHand: 0}; k[f.needs.length ? 'piped' : 'byHand']++; }
const counts = {fixtures: fixtures.length, status: tally(fixtures, f => f.status), placedFromPlan: fixtures.filter(f => f.placed === 'drawn').length, kinds, basins, missing: tally(fixtures.filter(f => f.model === 'missing'), f => f.kind), dropped: gone.length, notFoundToDrop: [...left].filter(([, v]) => v.n).map(([k, v]) => k + ' ' + v.n), stacks: tally(stacks, s => s.kind + ': ' + s.way.result), straight: tally(found, s => s.kind + ': ' + (found && drops1(s) ? 'straight' : 'shifted')), throughPublic: found.filter(s => s.way.publicRooms.length).map(s => s.id), throughFurniture: found.filter(s => s.way.furniture.length).length};
function drops1(s) { const [a] = s.way.drops; return !a || s.way.drops.every(d => Math.hypot(d.x - a.x, d.y - a.y) < .05); }
const file = {
  note: 'Research register for the plumbing crew, made by fresh/crew/tools/fixtures.mjs. Do not edit by hand. Status speaks of the fixture and its number, not of its place in the room: only `placed: drawn` has a place read from a plan.',
  shape: {fixture: 'id, kind, deck, room (or near), class, at [x, y, floor z], needs [freshCold freshHot saltCold saltHot steam], drain, stack, model (as built, missing), status, placed, evidence, note; basins also form, water, waterStatus', stack: 'id, kind, at, box (side of the square it needs), bore, decks, members, way {shift, path [x, y, z of the top of the pipe], drops by deck, runs by deckhead, farthest branch by deck, outlet, headroom, publicRooms, furniture}. Every way is inferred', main: 'id, role, what, deck, boxes, enters [room, metres], holes, bulkheads'},
  counts, dropped: gone, fixtures, stacks, overlaps, blocked, mains,
};
const dir = new URL('../runs/', import.meta.url); mkdirSync(dir, {recursive: true});
const rows = l => '[\n' + l.map(v => JSON.stringify(v)).join(',\n') + '\n]';
writeFileSync(new URL('fixtures.json', dir), '{\n' + Object.entries(file).map(([k, v]) => JSON.stringify(k) + ': ' + (Array.isArray(v) ? rows(v) : JSON.stringify(v, null, 1))).join(',\n') + '\n}\n');
console.log(JSON.stringify(counts, null, 1));
