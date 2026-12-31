// Every room and passage that has no module of its own: walls, floors, doors,
// windows, side lights, lamps, stairs between decks, and what stood in them.
//
// Walls come from the plan as short pieces with a room on either side. Each
// side of each piece takes its finish from the room it faces; pieces in one
// line with one finish are joined and drawn as one panel.
import {place} from './core.mjs';
import {plan, rooms, roomOf, inside, inset, deckZ, deckOn, deckHalf, headAt, stripsAt, raisedAt, sheetOf, DECKS, LIFT_LOBBY, PASSAGE, UNDER} from './plan.mjs';
import {roundAt} from './house-plan.mjs';
import {UNDER_STAIRS, underStairs} from './under-stairs.mjs';
import {claimed} from './claims.mjs';
import {exposed, inPorch, classAt} from './air.mjs';
import {sheet, half} from './sheets.mjs';
import {casingWalls, drawCasing, openingsIn} from './casings.mjs';
import * as lights from './lights-inside.mjs';
import {netHalf} from './hull.mjs';
import {pane, mitred} from './fittings.mjs';
import {HEAD, PHOTO_WALLS, firstPanels, moulding, panelled, THIRD_PANELS} from './panels.mjs';
import {furnish} from './furnish.mjs';
import {hang, dropAt, passable, placeOver, said, showsAt} from './bare-steel.mjs';
import {finishedAt} from './finished.mjs';
import {airy, sees} from './lamp-air.mjs';
import {LOW, UNDER_LINING, drawFrieze, oakLobby, panelAt, strap} from './frieze.mjs';
import {boxedAt, ceilingAt, isLined} from './passage-trunks.mjs';
import {CASE, footOver, over} from './overhead.mjs';
import {HEAD as WAY_HEAD, backOfHead, boardsOn, heads, panelledAt, passageWall, topOf} from './passage-walls.mjs';
import {newOn} from './passage-decks.mjs';
import {lampsOf, litAt} from './passage-lamps.mjs';
import {HALL_LAMPS, X0, X1, Y} from './purser-plan.mjs';
import {doorGear} from './trades/door-gear.mjs';
import {numberOf} from './door-numbers.mjs';
import {hingeAt} from './first-doors.mjs';
import {eyeFor} from '../eyes.mjs';
import {steel, flight as steelRails, posts as railPosts} from './ways-rails.mjs';

const FACE = .05;
const LEVELS =['tankTop', 'lowerOrlop', 'orlop', 'G', 'F', 'E', 'D', 'C', 'B', 'A', 'boat'];

// A few of these rooms to look at. The rest are found on the deck plan.
export const views = Object.fromEntries(Object.entries({
  'Boat and A decks': {'boat-captain-sitting': 'Captain’s sitting room', 'boat-wheelhouse': 'Wheelhouse', 'boat-chart': 'Chart room', 'boat-marconi': 'Marconi room', 'cabin-a-23': 'First-class stateroom A-23'},
  'B and C decks': {'cabin-b-58': 'First-class stateroom B-58', 'cabin-c-86': 'First-class stateroom C-86', 'c-enquiry-office': 'Enquiry office'},
  'D deck': {'d-pantry1-port': 'First-class pantry', 'd-bakers': 'Bakery', 'd-hospital-ward-c': 'Hospital ward', 'd-watch-s': 'Firemen’s quarters'},
  'E, F and G decks': {'e-seamen-quarters': 'Seamen’s quarters', 'e-2s16': 'Second-class cabin, E deck', 'f-third-no3-room-04': 'Third-class cabin, F deck', 'e-saloon-waiters-quarters-aft-38-group': 'Saloon waiters’ quarters', 'g-vegetables': 'Vegetable store', 'g-baggage': 'Baggage room', 'g-greasers-quarters': 'Greasers’ quarters'},
}).flatMap(([group, list]) => Object.entries(list).map(([id, name]) => ['room-' + id, {...eyeFor(id), name, group}])));

// --- which room is at a point ------------------------------------------------
const hash = new Map();
const cell = (d, x, y) => d + '/' + Math.floor(x / 4) + '/' + Math.floor(y / 4);
for (const r of rooms) {
  const R = roomOf(r.id);
  for (let i = Math.floor(R.box[0] / 4); i <= Math.floor(R.box[2] / 4); i++) for (let j = Math.floor(R.box[1] / 4); j <= Math.floor(R.box[3] / 4); j++) { const k = r.d + '/' + i + '/' + j; if (!hash.has(k)) hash.set(k, []); hash.get(k).push(R); }
}
for (const l of hash.values()) l.sort((a, b) => a.area - b.area);
export const at = (d, x, y) => (hash.get(cell(d, x, y)) ?? []).find(R => inside(R.ring, x, y));
const cutsOn = d => plan.cuts.filter(c => c.deck === d && c.kind !== 'pool');

// --- finishes ----------------------------------------------------------------
const SANITARY = /bath|closet|lavator|wash|toilet|urinal|shower/i, KITCHEN = /galley|kitchen|scullery|bak(er|ing)|butcher|pastry|pantry|washing up|preparation|confection|grill|dairy|\bice\b/i;
const STORE = /store|stow|hold|cargo|coal|bunker|tank|tunnel|locker|baggage|luggage|mail|provision|chain|machin|engine|fan|ventil|uptake|casing|workshop|switch|refriger|propuls|boiler|power|cold|linen|drying|trunk|lift/i;
const isStore = r => STORE.test(r.purpose ?? '') && !/room for|sleeping|cabin|mess/i.test(r.purpose ?? '') || ['orlop', 'lowerOrlop', 'tankTop'].includes(r.d);
// Cold stores and wine rooms: cork behind boards of white pine, the wine lightly insulated, as in
// Mauretania (The Shipbuilder 1907, p. 143). That Titanic had the same boards is inferred.
export const insulated = r => Boolean(r) && ['G', 'orlop'].includes(r.d) && /^(fruit|milk|egg|ice (cream )?store|bacon|mutton|fish|poultry|w\.b\. beef|e\.c\. beef|meat and|small (fish|milk|ice)|bottle store)/i.test(r.purpose ?? '');
const thirdCabin = r => Boolean(r) && /third.class.*(stateroom|cabin|berth)/i.test(r.purpose ?? '');
// How far under the deck the panelling of such a cabin ends: at the foot of its deepest beam, with
// plain wall between the beams above it (BL24990/053, Olympic).
const underBeams = new Map();
const thirdDrop = (d, R, x, y) => {
  if (!underBeams.has(R.id)) { const [x0, y0, x1, y1] = R.box; underBeams.set(R.id, Math.max(0, ...over(d, x0 - .06, x1 + .06).beams.filter(b => b.y0 < y1 && b.y1 > y0).map(b => headAt(d, b.x) - b.foot + .012))); }
  return Math.max(dropAt(d, R, x, y), underBeams.get(R.id));
};
// An ordinary first-class cabin: white, tall narrow panels, no dado (panels.mjs). The rooms with a
// style of their own have modules of their own.
export const firstCabin = (r, d = r?.d) => Boolean(r) && /(first-class|convertible|unnumbered) stateroom/i.test(r.purpose ?? '') && wallOf(r, d, r.mid[0]) === 'firstPanel';
// Whether its walls are drawn after the photographs: the switch is in panels.mjs.
const asPictured = (r, d) => PHOTO_WALLS && firstCabin(r, d);
export function wallOf(r, d, x) {
  if (!r) return {first: 'firstPanel', second: 'secondPanel', third: 'thirdBoards', crew: 'thirdBoards'}[classAt(d, x)];
  if (/promenade/i.test(r.purpose) && r.d !== 'D') return 'white';
  if (KITCHEN.test(r.purpose) && !/staff|room for/i.test(r.purpose)) return 'store/gloss-white'; // painted plate: BL24990/038, pantry of Olympic; it was white tile, a guess
  if (isStore(r) || r.skin === 'paint' && r.d !== 'boat') return 'steelWhite';
  const c = classOf(r);
  if (SANITARY.test(r.purpose)) return c === 'first' ? 'secondPanel' : 'thirdBoards';
  if (['oak', 'walnut'].includes(r.skin)) return c === 'third' ? 'pineBoards' : 'oakPanel';
  // White panels in the cabins too: Byron's picture of Olympic's, and the plate of the booklet.
  return {first: 'firstPanel', second: 'secondPanel', third: /social|smok|general/i.test(r.purpose) ? 'pineBoards' : thirdCabin(r) ? 'secondPanel' : 'thirdBoards', crew: 'thirdBoards'}[c];
}
function classOf(r) {
  const p = (r.purpose ?? '') + ' ' + r.name;
  // `First-class stewards quarters` are the crew's: no carpet and no panels there.
  if (/^crew/i.test(r.purpose ?? '')) return r.d === 'boat' ? 'first' : 'crew';
  if (/first.class/i.test(p)) return 'first'; if (/second.class/i.test(p)) return 'second'; if (/third.class/i.test(p)) return 'third';
  if (/crew|seam|firem|trimm|greas|steward|stoker|cook|waiter|staff|engineer|leading|officer|captain|pilot/i.test(p)) return r.d === 'boat' ? 'first' : 'crew';
  return classAt(r.d, r.mid[0]);
}
function floorFor(r) {
  const p = r.purpose ?? '', c = classOf(r);
  if (KITCHEN.test(p) && !SANITARY.test(p)) return 'galleyTileDark'; // palette/galleys.mjs
  if (SANITARY.test(p) || KITCHEN.test(p)) return 'floorTile';
  if (/promenade|deck access|outside/i.test(p)) return 'teakDeck';
  if (isStore(r)) return ['tankTop', 'orlop', 'lowerOrlop'].includes(r.d) || /machin|engine|fan|tank|casing|uptake/i.test(p) ? 'steelGrey' : 'cement';
  if (/entrance|hall|lobby|vestibule|lounge|barber|enquir/i.test(p)) return c === 'third' ? 'linoRed' : 'linoCheck';
  // No carpet and no runner in the passages of first class: crew/tools/flooring-rooms.mjs.
  return {first: r.d === 'boat' || /corridor|passage|cabin access|circulation|service recess/i.test(p) ? 'lino' : 'carpet', second: /dining|entrance/i.test(p) ? 'linoCheck' : 'lino', third: /social|smok|dining/i.test(p) ? 'scrubbed' : 'linoRed', crew: 'cement'}[c];
}
// How a lining is laid on: some by the bay and the height of the wall.
const BAY = {firstPanel: .86, oakPanel: .86, secondPanel: .75, thirdBoards: .8, pineBoards: .8, storeBoards: .8};
export const lining = (m, l, h, turn = false) => { const bay = BAY[m]; if (!bay) return undefined; const k = Math.max(1, Math.round(l / bay)) / l; return ([s, t]) => [(turn ? l - s : s) * k, t / h]; };

// The bridge front draws its own weather faces and what is let into them.
// Within, its lining stands .085 from the line: trades/lower-kit.mjs reads the same list.
import {byFront} from './house-fronts.mjs';
import {built} from './bed-room.mjs';

export default function cabins(s) {
  const tally = {faces: 0, doors: 0, windows: 0, lights: 0, lamps: 0, things: 0};
  kinds(s);
  s.part({id: 'cabins', name: 'Rooms and passages', parent: 'hull', material: 'secondPanel', evidence: 'NARA 5722336 down to C deck; The Shipbuilder 1911, Plates IV and V, below it', status: 'sister', ship: 'Olympic'});
  for (const d of LEVELS) {
    if (!plan.houses[d]) continue;
    s.part({id: 'cabins/' + d, name: `Rooms on ${d === 'boat' ? 'the boat deck' : d.length === 1 ? 'deck ' + d : 'the ' + d.replace('tankTop', 'tank top').replace('lowerOrlop', 'lower orlop')}`, parent: 'cabins', material: 'secondPanel', ...sheetOf(d), region: 'cabins-' + d});
    const {faces, holes} = survey(d);
    walls(s, d, faces, tally); joinery(s, d, faces, holes, tally); shell(s, d, tally); floors(s, d); casings(s, d); lamps(s, d, tally); things(s, d, tally);
    emit(s, d);
  }
  stairs(s);
  if (process.argv.includes('--sizes')) console.log('cabins', JSON.stringify(tally));
}

// Each room is one part, so that every piece of the ship knows which room it
// belongs to. Passages and the open decks are cut into lengths of 24 m.
const piles = new Map(), LONG = 24;
// Each piece has a word, so that a trade can take it: wall (with skirting and
// cornice), shell (the lining on the ship's side, with its side lights), door,
// window, floor, ceiling (boat deck only), casing, lamp, things.
const to = (key, word, draw) => { if (!piles.has(key)) piles.set(key, []); piles.get(key).push([word, draw]); };
const stretch = (kind, x) => kind + '-' + Math.floor(x / LONG);
const homeOf = (d, x, y) => { const r = at(d, x, y); return exposed(d, x, y) ? stretch('out', x) : r && r.id !== 'officers' ? r.id : stretch('way', x); };
function emit(s, d) {
  const deck = d === 'boat' ? 'boat deck' : d.length === 1 ? 'deck ' + d : d.replace('tankTop', 'tank top').replace('lowerOrlop', 'lower orlop');
  for (const [key, list] of piles) {
    const m = /^(way|out|open)-(.*)$/.exec(key), r = m?.[1] === 'open' ? roomOf(m[2]) : m ? null : roomOf(key), a = m && !r ? +m[2] * LONG : 0;
    s.part({id: `cabins/${d}/${key}`, name: r ? r.name : `${m[1] === 'way' ? 'Passages' : 'Deckhouse sides and open deck'}, ${deck}, ${a} to ${a + LONG} m`, parent: 'cabins/' + d, material: r ? wallOf(r, d, r.mid[0]) : m[1] === 'way' ? 'secondPanel' : 'whitePlates',
      ...sheetOf(d, r), evidence: `${sheetOf(d, r).evidence}${r?.source ? ' (' + String(r.source).replaceAll(' · ', '; ') + ')' : ''}; finish after The Shipbuilder 1911 and photographs of Olympic`, region: m && m[1] !== 'way' ? 'out-cabins' : undefined,
      note: 'Walls, doors and furniture stand where the plan puts them. The finish, the pattern of the furniture and the lamps are inferred from the class and use of the room.'}, g => { for (const [word, f] of list) g.piece(word, f); });
  }
  piles.clear();
}

// The roof of the boat deck's houses over a point: the smallest where one stands in another.
const roofOver = (x, y) => plan.houses.boat.roofs.filter(r => x > r.a && x < r.b && y > r.lo && y < r.hi).sort((p, q) => (p.b - p.a) * (p.hi - p.lo) - (q.b - q.a) * (q.hi - q.lo))[0];
// Pieces of wall, each once, with what lies on either side.
export function survey(d) {
  const seen = new Set(), faces = new Map(), holes = [];
  for (const w of plan.houses[d].walls) {
    if (w.under) continue; // it passes under a flight: under-stairs.mjs draws it
    let [p, q] = [w.p, w.q]; if (p[0] > q[0] + 1e-4 || Math.abs(p[0] - q[0]) <= 1e-4 && p[1] > q[1]) [p, q] = [q, p];
    // Short of a round corner by a little more than its radius: a face grows by its own
    // thickness at a free end. The corner itself is in trades/deck-walls.mjs.
    const back = [p, q].map(v => roundAt(d, v)); if (back[0] || back[1]) { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; if (back[0]) p = p.map((v, i) => v + e[i] * (back[0] + FACE)); if (back[1]) q = q.map((v, i) => v - e[i] * (back[1] + FACE)); }
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), key = [...p, ...q].map(v => v.toFixed(2)).join();
    if (l < .02 || seen.has(key)) continue; seen.add(key);
    // The lift fronts are drawn with the grand staircase.
    if (claimed.has('a-first-lifts') && Math.abs(p[0] - 167.878) < .1 && Math.abs(q[0] - 167.878) < .1 && Math.abs(p[1]) < 3.1 && Math.abs(q[1]) < 3.1) continue;
    // The oak front of the enquiry office, both its faces, is drawn with its rooms: trades/purser.mjs.
    if (d === 'C' && claimed.has('c-enquiry-office') && Math.abs(p[1] + 9.542) < .01 && Math.abs(q[1] + 9.542) < .01 && p[0] > 155.37 && q[0] < 163.64) continue;
    const e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], right = [e[1], -e[0]], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], front = byFront(d, p, q);
    const sides = [1, -1].map(k => {
      const x = m[0] + right[0] * k * .15, y = m[1] + right[1] * k * .15, r = at(d, x, y), beyond = Math.abs(y) > deckHalf(d, x) + .02 || d === 'B' && !r && Math.abs(y) > 13.5 || /orlop/i.test(d) && x > PASSAGE.shaft.a && x < PASSAGE.shaft.b && Math.abs(y) < PASSAGE.shaft.half; // the trunk of the firemen's stairs is bare plate and no passage: machinery-passage.mjs
      // The forward end of B outside the cabins stands open to the weather (board 2222).
      // So does the after end of A: the map of air.mjs, half a metre coarse, stops short of the wall.
      // And the after end of B, round the second-class entrance: st0402 has a smooth white
      // wall there, and it had the matchboard of a cabin.
      const yard = !r && (d === 'B' && (x > 195.04 && Math.abs(y) > 9.72 || x < 43.78) || d === 'A' && x < 53.12); if (beyond || yard) return {k, air: d === 'B' || d === 'A' || d === 'boat', hull: !['A', 'B', 'boat'].includes(d)};
      return {k, r: r && !r.noWalls ? r : undefined, id: r?.id, own: r && claimed.has(r.id), air: (!r || r.noWalls) && (exposed(d, x, y) || inPorch(d, x, y)) || d === 'boat' && !r, porch: inPorch(d, x, y)};
    });
    const o = w.opening && l > .2 ? {type: w.opening.type, lo: w.opening.sill ?? (w.opening.type === 'door' ? 0 : .98), status: w.opening.status, arched: w.opening.arched, housed: w.opening.housed || d === 'boat' && w.opening.glass === 'void' && m[0] < 116, leaf: w.opening.leaf, grille: w.opening.grille, hand: w.opening.hand, deck: w.opening.deck} : null;
    if (o) { o.hi = o.lo + (w.opening.height ?? (o.type === 'door' ? 2.02 : 1.19)); holes.push({p, q, l, o, sides, front}); }
    // Rooms of the boat deck have their own height.
    const low = d === 'boat' ? w.rise ?? sides.map(t => t.r?.height).find(Boolean) ?? 2.6 : null;
    for (const t of sides) {
      if (t.own || t.hull || t.air && front) continue;
      // The wall of a room reaches its own ceiling and no higher. The plan gives one
      // height to both sides: those of the wheelhouse had that of the lower house
      // behind it, and a slit stood open; those of the lift gear and of the hall before
      // the gymnasium had that of the higher house next door, and stood .15 and .3 out
      // through their own roof into the daylight (#2065).
      const own = low === null || t.air ? null : t.r?.rise ? t.r : roofOver(m[0] + right[0] * t.k * .15, m[1] + right[1] * t.k * .15), rise = own?.rise && !own.floorRise ? own.rise : low;
      // The photographs show the walls of the deck houses smooth, without rivets: on the
      // boat deck all of them, on A st0374 and st0339. On B inferred from those.
      // In the porches under the poop they are painted dark from foot to head: st0402.
      const mat = t.air ? t.porch ? 'store/dull-red-paint' : 'white' : insulated(t.r) ? 'storeBoards' : wallOf(t.r, d, m[0]), off = p[0] * right[0] + p[1] * right[1], id = [t.k, Math.round(Math.atan2(e[1], e[0]) * 500), Math.round(off * 40), mat, t.r?.id ?? stretch('', m[0]), rise?.toFixed(2) ?? ''].join('/');
      if (!faces.has(id)) faces.set(id, {k: t.k, e, right, mat, air: t.air, front, rise, room: t.r, base: p, runs: []});
      const f = faces.get(id), a = (p[0] - f.base[0]) * f.e[0] + (p[1] - f.base[1]) * f.e[1]; f.front ||= front;
      f.runs.push({a, b: a + l, o});
    }
  }
  // Two rooms may each record the wall between them, one of them without its
  // door. A doorway goes through every face that stands on the same line.
  for (const f of faces.values()) for (const h of holes) if (h.o.type === 'door') {
    const to = v => [(v[0] - f.base[0]) * f.e[0] + (v[1] - f.base[1]) * f.e[1], Math.abs((v[0] - f.base[0]) * f.e[1] - (v[1] - f.base[1]) * f.e[0])], [a, x] = to(h.p), [b, y] = to(h.q), lo = Math.min(a, b), hi = Math.max(a, b);
    if (x > .06 || y > .06 || f.runs.some(r => r.o && r.a < hi - .02 && r.b > lo + .02) || !f.runs.some(r => r.a < lo + .02 && r.b > hi - .02)) continue;
    f.runs.push({a: lo, b: hi, o: h.o});
  }
  return {faces: slim([...faces.values()], d), holes};
}
// Two walls less than .62 apart on the plan, with a way between them: at .05 on either side of its line
// less than .52 is left, and nobody gets through. Our .10 of a partition is a convention (crew/RULES.md),
// no drawing gives a thickness; the plates do give the lines, so the lines stay and the faces to such
// a way stand nearer to them, just enough for WAY (#3402: Plate IV has .56 before the musicians' room on E)
// between what stands out by PROUD: the skirting, the frame of a door, the knob on its leaf. Counted from
// wall to wall alone, ways of .63 on the plan had .48 (crew/tools/clear-ways.mjs measures them all).
// Not in the cabins of passengers nor in baths: what hangs on their walls is placed at .05.
const WAY = .525, PROUD = .01, THIN = .01;
function slim(faces, d) {
  const ends = (f, r) => [r.a, r.b].map(u => [f.base[0] + f.e[0] * u, f.base[1] + f.e[1] * u]), all = faces.filter(f => !f.air && !f.front && !(f.room && (firstCabin(f.room, d) || thirdCabin(f.room) || SANITARY.test(f.room.purpose)))), out = [];
  const near = (f, r) => {
    // Doorways count with the wall they are in: the short piece between two doors, or that across from
    // one, stood out from the rest of its wall, and .50 was left there.
    const long = (f, r) => f.runs.reduce(([a, b], s) => s.a < b + 1.6 && s.b > a - 1.6 ? [Math.min(a, s.a), Math.max(b, s.b)] : [a, b], [r.a, r.b]), [a, b] = long(f, r);
    const [p] = ends(f, r), n = f.right.map(v => v * f.k); let least = 9;
    for (const q of all) if (q.room === f.room && q.right[0] * q.k * n[0] + q.right[1] * q.k * n[1] < -.999) for (const s of q.runs) {
      const [u, v] = long(q, s), E = ends(q, {a: u, b: v}), D = (E[0][0] - p[0]) * n[0] + (E[0][1] - p[1]) * n[1], t = E.map(v => (v[0] - p[0]) * f.e[0] + (v[1] - p[1]) * f.e[1]);
      if (D > WAY + 2 * THIN && D < least && Math.min(b - r.a, Math.max(...t)) - Math.max(a - r.a, Math.min(...t)) > -.02) least = D; // also where a passage steps aside and the one wall ends as the other begins
    }
    const face = Math.max(THIN, (least - WAY) / 2 - PROUD); return face < FACE - .003 ? face : null;
  };
  for (const f of faces) {
    const by = new Map(); for (const r of f.runs) { const v = all.includes(f) ? near(f, r) : null, k = v?.toFixed(3); if (!by.has(k)) by.set(k, {...f, runs: [], ...(v !== null && {face: v})}); by.get(k).runs.push(r); }
    out.push(...by.values());
  }
  // The slanting wall round a bend goes on from there: at .05 its end stood out into the narrow way.
  const may = new Set(all.map(f => f.runs[0])), thin = out.filter(f => f.face !== undefined), way = f => f.right.map(v => v * f.k);
  for (const f of out) if (f.face === undefined && may.has(f.runs[0])) {
    const q = thin.find(q => { const c = way(q)[0] * way(f)[0] + way(q)[1] * way(f)[1]; return q.room === f.room && c > .8 && c < .999 && f.runs.some(r => ends(f, r).some(p => q.runs.some(s => ends(q, s).some(o => Math.hypot(o[0] - p[0], o[1] - p[1]) < .02)))); });
    if (q) f.face = q.face;
  }
  return out;
}
// A door in such a wall is as much thinner: the frame stood .04 out of it, and .49 was left between the
// frames of two. The frame lies .004 before the thin face and .012 before the other, as everywhere.
// -> how far the middle of the door stands off the line, along the normal of `h` to its left, and its thickness.
const FRAME = .062;
const thinDoor = (faces, h) => {
  const m = [(h.p[0] + h.q[0]) / 2, (h.p[1] + h.q[1]) / 2], e = [(h.q[0] - h.p[0]) / h.l, (h.q[1] - h.p[1]) / h.l], N = [-e[1], e[0]], half = [FRAME, FRAME];
  for (const f of faces) {
    if (f.face === undefined) continue; const w = (m[0] - f.base[0]) * f.e[0] + (m[1] - f.base[1]) * f.e[1], off = Math.hypot(m[0] - f.base[0] - f.e[0] * w, m[1] - f.base[1] - f.e[1] * w), side = (f.right[0] * N[0] + f.right[1] * N[1]) * f.k;
    if (off < .03 && Math.abs(side) > .99 && f.runs.some(r => w > r.a - h.l / 2 - .05 && w < r.b + h.l / 2 + .05)) half[side > 0 ? 0 : 1] = f.face + .004;
  }
  return {off: (half[0] - half[1]) / 2, N, thick: (half[0] + half[1]) / 2 / FRAME};
};
// How far the wall round the corner at `v` stands out, where it is one of those.
// `way`: 1 or -1 along f, out over its end. Walls that nearly stand in one line are drawn on one: up to .012 from where
// the plan ends this one. So it is measured to the face that is drawn (walk-2, 170: thirteen corners stood open or over).
const roundCorner = (faces, f, v, else_, way) => {
  const p = [f.base[0] + f.e[0] * v, f.base[1] + f.e[1] * v];
  for (const q of faces) if (q.room === f.room && !q.air && !q.front && (q.right[0] * f.e[0] + q.right[1] * f.e[1]) * q.k * way > .9999) for (const r of q.runs) for (const u of [r.a, r.b]) if (Math.hypot(q.base[0] + q.e[0] * u - p[0], q.base[1] + q.e[1] * u - p[1]) < .02) return ((q.base[0] - p[0]) * f.e[0] + (q.base[1] - p[1]) * f.e[1]) * way + (q.face ?? FACE - .001);
  for (const q of faces) if (q.face !== undefined && Math.abs(q.e[0] * f.e[0] + q.e[1] * f.e[1]) < .1) for (const r of q.runs) for (const u of [r.a, r.b]) if (Math.hypot(q.base[0] + q.e[0] * u - p[0], q.base[1] + q.e[1] * u - p[1]) < .02) return q.face;
  return else_;
};

// Skirting and cornice of the first- and second-class rooms, along a wall seen
// from the right of a -> b. Their sizes are a guess after the suites.
const TRIM = {firstPanel: 'white', secondPanel: 'white', oakPanel: 'oak'};
export const corniced = (R, d, x) => Boolean(TRIM[wallOf(R, d, x)]) && !(R && (SANITARY.test(R.purpose) || isStore(R) || thirdCabin(R)));
// `spec`: the panels of an ordinary first-class cabin, whose skirting is lower and whose cornice is reeded:
// Figs 107 and 111 show five or six fine lines. It reaches as far out as the other, where the casings of the beams end.
// `board`: how high the plain board over it is.
//
// In an ordinary first-class cabin the cornice is at the foot of the cased beams, and a plain board
// goes on from it to the panels between them: Fig. 110, and Fig. 111, where the foot of the cornice is
// 2.33 over the floor and the beams of C leave 2.37. It lies half over their foot, so that their ends die into it.
const cabinTop = (d, R, x, y) => { const v = dropAt(d, R, x, y), s = v > 0 && asPictured(R, d) && said(R.id); return s?.type === 'cased' ? Math.max(v, s.below - UNDER - .065) : v; };
// A strip along a wall. Its ends lie inside the strips of the walls that meet there, where no light
// comes. A long one has points between; a short one had none but those and was black from end to end
// (the cornice of third class likewise: panels.mjs), so it gets points clear of its ends: .05 to the
// face of the next wall, .085 for the cornice on that, and a little.
// `crossed`: where another wall crosses it, in metres from its start: crossings() below.
export function strip(g, p, du, dv, step = .85, crossed = []) {
  const l = Math.hypot(...du), own = crossed.filter(v => v > .01 && v < l - .01); if (l > step && !own.length) return g.quad(p, du, dv, {step});
  const e = Math.min(.15 / l, 1 / 3), marks = [0, ...own.map(v => v / l), e, 1 - e /* also in a long one that others cross: with the crossings at both ends alone it was black */, ...own.length ? [.5] : [] /* and where the next wall stands askew, as at the shell of B, .15 is still inside its cornice */, 1].sort((a, b) => a - b), cut = marks.flatMap((v, i) => { const m = i ? Math.ceil((v - marks[i - 1]) * l / step) : 1; return i ? Array.from({length: m}, (_, j) => marks[i - 1] + (v - marks[i - 1]) * (j + 1) / m) : [v]; }), n =[du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2], du[0] * dv[1] - du[1] * dv[0]], h = Math.hypot(...n), high = Math.hypot(...dv); if (h < 1e-9) return;
  const row = v => cut.map(u => g.vertex(p.map((c, k) => c + du[k] * u + dv[k] * v), n.map(c => c / h), [l * u, high * v])), a = row(0), b = row(1); for (let i = 1; i < cut.length; i++) { g.tri(a[i - 1], a[i], b[i]); g.tri(a[i - 1], b[i], b[i - 1]); }
}
// `foot`: how far the skirting stands out.
// `way`: the wall faces a passage. In a finished one the cornice is the coved frieze that hides the cables (frieze.mjs).
function trim(g, d, mat, a, b, z, h, holes = [], spec = null, board = 0, foot = .018, way = false, crossed = [], ended = [false, false] /* it ends at the back of a head over the mouth of this way: passage-walls.mjs */) {
  if (!TRIM[mat] || h < 1.9 || h > 3.2) return;
  for (const k of [0, 1]) if (ended[k]) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .3) return; const t = .02 / L, v = [a, b].map(p => [...p]); if (k) b = v[1].map((q, i) => q + (v[0][i] - q) * t); else { a = v[0].map((q, i) => q + (v[1][i] - q) * t); holes = holes.map(o => ({...o, a: o.a - .02, b: o.b - .02})); } }
  // On the wall between stair hall and lift lobby it ends at the oak of the lift
  // block's side: carried on, it came through that lining.
  const hall = LIFT_LOBBY[d];
  if (hall?.lined && Math.abs(a[0] - b[0]) < .01 && Math.abs(a[0] - hall.from) < .1) for (const end of [0, 1]) {
    const p = end ? b : a, q = end ? a : b, by = hall.lined - Math.abs(p[1]); if (by <= 0 || by > .2 || Math.abs(q[1]) < hall.lined) continue;
    const to = [p[0], Math.sign(p[1]) * hall.lined]; if (end) b = to; else { a = to; holes = holes.map(o => ({...o, a: o.a - by, b: o.b - by})); }
  }
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .12) return;
  const e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], r = [e[1], -e[0]], m = (a[0] + b[0]) / 2, fall = (deckOn(d, b[0], m) - deckOn(d, a[0], m)) / l;
  const P = (u, out, up) => [a[0] + e[0] * u + r[0] * out, a[1] + e[1] * u + r[1] * out, z + up + fall * u], along = u => [e[0] * u, e[1] * u, fall * u];
  const plain = strip_, strip = (g, p, du, dv) => plain(g, p, du, dv, .85, crossed.map(v => v - (p[0] - a[0]) * e[0] - (p[1] - a[1]) * e[1]));
  // The back of a passage's wall that looks into an uptake, a casing or a lift belongs to no room either and was taken for a passage:
  // 155 m of coving stood in the shafts (#3857). Such stretches are left out like a door. Over a stair the passage does go on.
  // Nor where the lobbies before the lifts on A and B have their oak: rooms/stairs-lifts.mjs lines them up to the ceiling, and the coving came through it.
  if (way) { const C = cutsOn(d).filter(c => c.kind !== 'stairs'), into = u => { const [x, y] = P(u, .2, 0); return oakLobby(d, x, y) || behind(d, x, y) || C.some(c => x > c.a - 1 && x < c.b + 1 && inside(c.outline, x, y)); }, n = Math.max(1, Math.ceil(l / .05)), S = Array.from({length: n}, (_, i) => into(l * (i + .5) / n)); if (S.every(Boolean)) return;
    for (let i = 0; i < n; i++) if (S[i]) { let j = i; while (j < n && S[j]) j++; holes = [...holes, {a: l * i / n + .07, b: l * j / n - .07, lo: 0, hi: 99}]; i = j; } }
  g.mat(spec ? 'store/enamel-white' : TRIM[mat]);
  let at = 0; const S = spec?.skirt ?? .15;
  for (const [u, v] of [...holes.filter(o => o.lo < .2).map(o => [o.a - .07, o.b + .07]).sort((p, q) => p[0] - q[0]), [l, l]]) {
    if (foot && u - at > .05) { strip(g, P(at, foot, 0), along(u - at), [0, 0, S]); strip(g, P(at, foot, S), along(u - at), [-r[0] * foot, -r[1] * foot, .012]); }
    at = Math.max(at, v);
  }
  if (spec) {
    const n = 5, up = spec.crown / (n + .5), out = .073 / n;
    for (let i = 0; i <= n; i++) {
      const o = .012 + out * i, w = h - spec.crown + up * i;
      strip(g, P(0, o, w), along(l), [0, 0, i < n ? up * .72 : up * .5]);
      if (i < n) strip(g, P(0, o, w + up * .72), along(l), [r[0] * out, r[1] * out, up * .28]);
    }
    if (board > .01) strip(g, P(0, .085, h), along(l), [0, 0, board]);
    return;
  }
  if (way) {
    const [mx, my] = P(l / 2, .3, 0), /* h is the panel's height between the beams; the coving hangs from their feet */ rise = finishedAt(d, mx, my) && panelAt(d, mx, my) !== null ? panelAt(d, mx, my) - footOver(d, mx) : 0, outer = u => { const [x, y] = P(u, -.15, 0), R = placeOver(d, x, y); if (behind(d, x, y)) return false; if (Math.abs(y) > deckHalf(d, x) - .05) return false; /* past the ship's side there is no corner to go round: the coving came out of the plating by .137 */ if (d === 'C' && claimed.has('c-enquiry-office') && x > X0 - .2 && x < X1 + .2 && Math.abs(y - Y) < .3) return false; /* nor round to the oak front of the purser's office, which has a cornice of its own: a cut end stuck out there (note 180) */ if (R && claimed.has(R.id)) return false; /* nor into a hall another maker lines: on A it came through the oak at x 85.3 (#3927) */ return finishedAt(d, x, y) && (!R || /passage|corridor|companion|lobby|landing|entrance|hall\b/i.test(R.purpose + R.name)); };
    // Where a hall opens into a lined passage two covings meet at the corner, that of the hall broad and at 2.39, that of the passage smaller and
    // at 2.25. Each was mitred for a neighbour of its own kind, and both stood with a cut end in the air: 40 corners on B and C (note 180).
    // Now the one whose own ceiling goes on past the opening runs straight on over it, on a head of white board, and the other dies against that
    // head. Inferred: no photograph shows such a mouth.
    // And a wall that goes on from a hall into such a passage changes its coving where the lining begins: its middle alone was asked, and the small
    // coving ran on out into the hall at C 164.31.
    const lined = (u, o) => { const [x, y] = P(u, o, 0); return isLined(d, x, y); }, /* the narrow branches of B are rooms on the plan, "cabin access" */ branch = (u, o) => /-cross-/.test(placeOver(d, ...P(u, o, 0).slice(0, 2))?.id ?? ''), open = (u, o) => { const [x, y] = P(u, o, 0); return (placeOver(d, x, y) === null || branch(u, o)) && passable(d, x, y); };
    if (rise > .02 || lined(l / 2, .3)) {
      const marks = [0], n = Math.max(1, Math.ceil(l / .1)), kind = i => lined(l * (i + .5) / n, .3);
      for (let i = 1; i < n; i++) if (kind(i) !== kind(i - 1)) { let a = l * (i - .5) / n, b = l * (i + .5) / n; const was = kind(i - 1); for (let j = 0; j < 9; j++) { const m = (a + b) / 2; if (lined(m, .3) === was) a = m; else b = m; } if (a - marks.at(-1) > .15 && l - a > .15) marks.push(a); }
      const at = u => { const [x, y] = P(u, .3, 0); return finishedAt(d, x, y) ? panelAt(d, x, y) : null; }, middle = at(l / 2);
      marks.push(l); for (let i = 1; i < marks.length; i++) {
        const u0 = marks[i - 1], L = marks[i] - u0, own = at(u0 + L / 2), top = own === null || middle === null ? h : h + own - middle, up = own === null ? 0 : own - footOver(d, P(u0 + L / 2, .3, 0)[0]), low = up <= .02; if (low && !lined(u0 + L / 2, .3)) continue;
        // What counts at a corner is the coving of the next wall: that of the place it looks into.
        const ends = [0, 1].map(k => { const s = k ? 1 : -1, from = k ? l : 0; if (i !== (k ? marks.length - 1 : 1) || ended[k] || !outer(from + s * .15) && !branch(from + s * .15, -.15)) return {}; if (lined(from + s * .3, -.3) === low) return {mitre: true}; if (lined(from + s * .15, .3) !== low) return {};
          let w = .02; /* the oak return of the purser's office, set back .2 behind the wall: the head ends at it, for the office has a cornice of its own */ const oak = u => { const [x, y] = P(u, -.2, 0); return d === 'C' && claimed.has('c-enquiry-office') && Math.abs(x - X0) < .15 && y > Y - .3 && y < -8.365; };
          while (w < 2.65 && open(from + s * w, -.15) && !oak(from + s * w)) w += .01; w -= .049; if (w < .1 || w > 2.6) return {}; const both = !oak(from + s * (w + .1)) && open(from + s * (w + .35), .2); return !both || k ? {over: [k ? l : -w, w]} : {}; });
        const cove = (from, L, turn, holes) => { const Q = (s, o, v) => P(from + s, o, v); return low ? drawFrieze(g, Q, L, top, .002, turn, holes, UNDER_LINING) : drawFrieze(g, Q, L, top - up, up, turn, holes, 1, newOn(d)); };
        for (const {over} of ends) if (over) { const [u, w] = over, foot = (low ? top : top - up) - LOW * (low ? UNDER_LINING : 1) - .002, head = (low ? top : Math.max(2.25, foot + .05)) + .02; cove(u, w, [false, false], []);
          strip(g, P(u, -.09, foot), along(w), [r[0] * .102, r[1] * .102, 0]); strip(g, P(u + w, -.09, foot), along(-w), [0, 0, head - foot]); }
        cove(u0, L, ends.map(q => Boolean(q.mitre)), holes.map(o => ({...o, a: o.a - u0, b: o.b - u0})));
      }
      return;
    }
  }
  // The rise of the cornice is small in the first class cabins of the plates.
  strip(g, P(0, .012, h - .125), along(l), [0, 0, .03]);
  strip(g, P(0, .02, h - .095), along(l), [r[0] * .065, r[1] * .065, .07]);
  strip(g, P(0, .085, h - .025), along(l), [0, 0, .025]);
}

// How far a short piece of a round wall reaches on at its end `v`. Its face stands `face` out
// from the line of the plan, so on the outside of the round two such faces draw apart, by half
// this at each end: the corner of the gymnasium had ten slits right through (gym-titanic#8).
export function reach(faces, f, v, face) {
  const p = [f.base[0] + f.e[0] * v, f.base[1] + f.e[1] * v]; let most = 0;
  for (const q of faces) {
    const c = Math.abs(q.e[0] * f.e[0] + q.e[1] * f.e[1]); if (q === f || c < .8 || c > .99999) continue;
    for (const r of q.runs) for (const u of [r.a, r.b]) {
      const o = [q.base[0] + q.e[0] * u - p[0], q.base[1] + q.e[1] * u - p[1]]; if (Math.hypot(...o) > .01) continue;
      const w = r.a + r.b - 2 * u; if ((q.e[0] * f.right[0] + q.e[1] * f.right[1]) * w * f.k < 0) most = Math.max(most, face * Math.tan(Math.acos(c) / 2) + .0005);
    }
  }
  return most;
}
// Does another face go on in the same plane beyond this end, `way` 1 or -1 along f? Where a white
// wall of the weather runs on as the panel of a passage, or boards as a panel, there is no
// corner to meet: each reached .046 into the other, and the two lay in one plane there.
export function goesOn(faces, f, v, way) {
  const p = [f.base[0] + f.e[0] * v, f.base[1] + f.e[1] * v];
  return faces.some(q => {
    if (q === f || (q.right[0] * f.right[0] + q.right[1] * f.right[1]) * q.k * f.k < .99998 || !!(q.front && !q.air) !== !!(f.front && !f.air)) return false;
    const o = [p[0] - q.base[0], p[1] - q.base[1]], u = o[0] * q.e[0] + o[1] * q.e[1], s = q.e[0] * f.e[0] + q.e[1] * f.e[1] > 0 ? way : -way; if (Math.abs(o[0] * q.e[1] - o[1] * q.e[0]) > .003) return false;
    return q.runs.some(r => s > 0 ? r.a < u + .03 && r.b > u + .06 : r.b > u - .03 && r.a < u - .06);
  });
}
const strip_ = strip;
// Where the face of another wall crosses this one near an end of it, from `a` to `b` along f: two places each,
// both still in sight. A wall ran on .245 behind the end wall of a passage, into the
// hollow of the ship's house where the sun came in; its last point in sight stood .67 before the crossing, and between
// the two the sun lay over the wall (walk-2, 83). The second stands 6 mm before the face: behind it, the strip
// between the two still took half of what is behind. A plain corner, .05 deep, has its point already.
export function crossings(faces, f, a, b) {
  const own = f.front && !f.air ? .085 : f.face ?? FACE - .001, o = [0, 1].map(i => f.base[i] + f.right[i] * f.k * own), out = [];
  for (const q of faces) {
    const turn = q.e[0] * f.e[1] - q.e[1] * f.e[0]; if (q === f || Math.abs(turn) < .5) continue;
    const at = q.front && !q.air ? .085 : q.face ?? FACE - .001, w = [0, 1].map(i => q.base[i] + q.right[i] * q.k * at - o[i]), v = (q.e[0] * w[1] - q.e[1] * w[0]) / turn, u = (f.e[0] * w[1] - f.e[1] * w[0]) / turn, looks = (q.right[0] * f.e[0] + q.right[1] * f.e[1]) * q.k;
    const first = looks > .5 && v > a + .06 && v < a + .6, last = looks < -.5 && v < b - .06 && v > b - .6; if (!first && !last || !q.runs.some(r => u > r.a - .1 && u < r.b + .1)) continue;
    out.push(v + (first ? .03 : -.03), v + (first ? .006 : -.006));
  }
  return out.sort((p, q) => p - q).filter((v, i, l) => v > a + .02 && v < b - .02 && (!i || v - l[i - 1] > .008));
}
function walls(s, d, faces, tally) {
  // The mouths of side ways, over which a finished passage's wall goes on: passage-walls.mjs.
  const mouths = new Map(), spot = (f, v, out) => [f.base[0] + f.e[0] * v + f.right[0] * f.k * out, f.base[1] + f.e[1] * v + f.right[1] * f.k * out];
  if (newOn(d)) for (const f of faces) { if (f.air || f.room || f.face !== undefined || f.front || !TRIM[f.mat]) continue; const L = []; for (const r of [...f.runs].sort((a, b) => a.a - b.a)) { const last = L.at(-1); if (last && r.a < last.b + .03) last.b = Math.max(last.b, r.b); else L.push({a: r.a, b: r.b}); } const H = heads(L, (v, out) => { const [x, y] = spot(f, v, out); return !at(d, x, y) && panelledAt(d, x, y) && !cutsOn(d).some(c => c.kind !== 'stairs' && inside(c.outline, x, y)) /* a shaft behind the wall is no way */; }, FACE, (v, way) => {
    let near = null; for (const q of faces) { const t = q.e[0] * f.e[1] - q.e[1] * f.e[0]; if (q === f || q.air || Math.abs(t) < .98) continue; const w = [q.base[0] - f.base[0], q.base[1] - f.base[1]], u = (w[1] * q.e[0] - w[0] * q.e[1]) / t, s = (w[1] * f.e[0] - w[0] * f.e[1]) / t, g = (u - v) * way; if (g > .1 && (near === null || g < near) && q.runs.some(r => r.a < s + .02 && r.b > s - .02)) near = g; } return near; });
    if (H.length) mouths.set(f, H.map(h => ({...h, ends: h.fill ? [] : h.end ? [spot(f, h.end < 0 ? h.b + FACE : h.a - FACE, 0), spot(f, h.end < 0 ? h.a : h.b, 0)] : [spot(f, h.a - FACE, 0), spot(f, h.b + FACE, 0)]}))); }
  const inMouth = (f, v) => { const [x, y] = spot(f, v, 0); return [...mouths].some(([q, H]) => q !== f && Math.abs(q.e[0] * f.e[0] + q.e[1] * f.e[1]) < .2 && H.some(h => h.ends.some(p => Math.hypot(p[0] - x, p[1] - y) < .12))); };
  const draw = (g, f) => {
    const list = f.runs.sort((a, b) => a.a - b.a), runs = [];
    for (const r of list) { const last = runs.at(-1); if (last && r.a < last.b + .03) { last.b = Math.max(last.b, r.b); if (r.o) last.holes.push({...r.o, a: r.a, b: r.b}); } else runs.push({a: r.a, b: r.b, holes: r.o ? [{...r.o, a: r.a, b: r.b}] : []}); }
    for (const h of mouths.get(f) ?? []) if (h.end) { const r = runs[h.i], hole = {a: h.a, b: h.b, lo: 0, hi: WAY_HEAD.hi, head: true}; if (h.end < 0) { r.a = h.a; if (!h.fill) r.holes.unshift(hole); } else { r.b = h.b; if (!h.fill) r.holes.push(hole); } }
    for (const h of [...mouths.get(f) ?? []].filter(h => !h.end).reverse()) runs.splice(h.i - 1, 2, {a: runs[h.i - 1].a, b: runs[h.i].b, holes: [...runs[h.i - 1].holes, {a: h.a, b: h.b, lo: 0, hi: WAY_HEAD.hi, head: true}, ...runs[h.i].holes]});
    const face = f.front && !f.air ? .085 : f.face ?? FACE - .001, round = (v, way) => roundCorner(faces, f, v, f.face === undefined ? face : FACE - .001, way) + .0004 /* .002 short, every outer corner had a slit from floor to ceiling with the lit back of the next wall in it (walk-2, 170) */, P = v => [f.base[0] + f.e[0] * v + f.right[0] * f.k * face, f.base[1] + f.e[1] * v + f.right[1] * f.k * face];
    for (const r of runs) {
      // Round an outer corner a wall reaches on by its own thickness, to meet its
      // neighbour. In the corner of a room it ends on the line of the plan, which
      // lies behind the face of the next wall: carried on, it came out through the
      // lining of the room beyond. The room itself tells which corner it is.
      // Nor does a passage wall reach into a room that draws its own: four white strips stood out of the block of the smoking room.
      const on = (v, end) => { const r = at(d, f.base[0] + f.e[0] * v + f.right[0] * f.k * .15, f.base[1] + f.e[1] * v + f.right[1] * f.k * .15); const way = Math.sign(v - end);
        // Nor out of its house: both walls of the passage to a deck door stood .155 out on the open deck beside it, and brought the sun in (walk-2, 83).
        if (!f.air && !f.room && !r && ['boat', 'A', 'B', 'C'].includes(d) && (d === 'boat' || exposed(d, f.base[0] + f.e[0] * v + f.right[0] * f.k * .15, f.base[1] + f.e[1] * v + f.right[1] * f.k * .15))) { tally.inside = (tally.inside ?? 0) + 1; return 0; }
        return f.room ? r?.id !== f.room.id ? 0 : round(end, way) : r && claimed.has(r.id) /* the oak of the hall by the clock likewise: walk-2, 183 */ ? 0 : round(end, way); }, long = r.b - r.a > .1;
      // At a bend into a thinned wall it ends at the knee: carried on as round a square corner, it stood .026 out into the way.
      const knee = v => f.face !== undefined && faces.some(q => q !== f && q.face !== undefined && (c => c > .8 && c < .9999)(Math.abs(q.e[0] * f.e[0] + q.e[1] * f.e[1])) && q.runs.some(s => [s.a, s.b].some(u => Math.hypot(q.base[0] + q.e[0] * u - f.base[0] - f.e[0] * v, q.base[1] + q.e[1] * u - f.base[1] - f.e[1] * v) < .02)));
      const kneed = [knee(r.a), knee(r.b)];
      // Where a wall of full thickness bends (the end of a partition, turned aside from a side light), both faces end where they cross.
      // Taken for a square corner, the straight one ran .05 on and the slanting one .075 back: two strips stood out of the wall there, one
      // pale and one dark (note 156; 167 partitions).
      const bend = v => { if (f.face !== undefined || f.front || f.air) return null; const n = [0, 1].map(i => f.right[i] * f.k), c = [0, 1].map(i => f.base[i] + f.e[i] * v);
        for (const q of faces) { if (q === f || q.face !== undefined || q.front || q.air || q.room?.id !== f.room?.id) continue; const m = [0, 1].map(i => q.right[i] * q.k), t = n[0] * m[0] + n[1] * m[1]; if (t < .8 || t > .9999) continue;
          if (q.runs.some(s => [s.a, s.b].some(u => Math.hypot(q.base[0] + q.e[0] * u - c[0], q.base[1] + q.e[1] * u - c[1]) < .02))) return face * (1 - t) / (f.e[0] * m[0] + f.e[1] * m[1]); } return null; };
      const bent = [bend(r.a), bend(r.b)];
      let a = bent[0] !== null ? r.a + bent[0] - .0004 : r.a - (goesOn(faces, f, r.a, -1) ? 0 : long && !kneed[0] ? on(r.a - .15, r.a) : reach(faces, f, r.a, face)), b = bent[1] !== null ? r.b + bent[1] + .0004 : r.b + (goesOn(faces, f, r.b, 1) ? 0 : long && !kneed[1] ? on(r.b + .15, r.b) : reach(faces, f, r.b, face));
      // On E two neighbours may each give the wall between them, a hand apart and
      // of different length. No room has a wall longer than itself.
      if (f.room) { const u = f.room.ring.map(p => (p[0] - f.base[0]) * f.e[0] + (p[1] - f.base[1]) * f.e[1]); a = Math.max(a, Math.min(...u)); b = Math.min(b, Math.max(...u)); if (b - a < .02) continue; }
      // A partition that meets the ship's side stops short of the plating.
      const stops = [];
      if (Math.abs(f.e[1]) > .5 && !['A', 'B', 'boat'].includes(d)) {
        const x = f.base[0] + f.e[0] * (a + b) / 2, z0 = deckZ(d, x), L = Math.min(half(x, z0 + .02), half(x, z0 + 1.2), half(x, headAt(d, x))) - .07 - (f.room ? 0 : .03 * Math.abs(f.e[0])) /* on a slant the coving reaches further out than the wall under it */, v = y => (y - f.base[1]) / f.e[1], [lo, hi] = [v(-L), v(L)].sort((p, q) => p - q);
        // Before a room its plating or lining closes the rest (lights-inside.mjs, bare). Before a
        // spur of a passage out to a side light nobody did, and past the end one saw the back of the shell.
        if (!f.room && !f.air) { if (a < lo) stops.push(lo); if (b > hi) stops.push(hi); }
        a = Math.max(a, lo); b = Math.min(b, hi); if (b - a < .02) continue;
      }
      // The slanting end of a partition reaches on past its knee, or the two faces on the
      // outer side of the bend leave a slit.
      if (['B', 'C', 'D', 'E', 'F'].includes(d) && Math.abs(f.e[0]) > .02 && Math.abs(f.e[1]) > .5 && b - a < (d === 'B' ? .7 : .95)) { if (Math.abs(P(a)[1]) < Math.abs(P(b)[1])) a -= kneed[0] || bent[0] !== null ? 0 : .025; else b += kneed[1] || bent[1] !== null ? 0 : .025; }
      // On B it ends at the face of the lining there, which runs on across it: carried
      // to the plate outside, its end stood in the daylight (#2065).
      if (Math.abs(f.e[1]) > .5 && d === 'B') for (const k of [-1, 1]) { const y = f.base[1] + f.e[1] * (k < 0 ? a : b); if (Math.abs(y) > 13.5) { if (k < 0) a += FACE; else b -= FACE; } }
      const l = b - a, ends = f.k > 0 ? [P(a), P(b)] : [P(b), P(a)], x0 = ends[0][0], mid = (ends[0][0] + ends[1][0]) / 2;
      // Houses on the raised roofs start there, not on the deck beneath.
      // A face that looks out over the edge of the raised roof goes down to the deck: before
      // the fan house, where the galley's trunk stands, .93 m under the wall was open.
      const seen = [mid + f.right[0] * f.k * .2, (ends[0][1] + ends[1][1]) / 2 + f.right[1] * f.k * .2], aloft = d === 'boat' && plan.houses.boat.platforms.some(p => /raised-roof/.test(p.id) && seen[0] > p.a && seen[0] < p.b && seen[1] > p.lo && seen[1] < p.hi);
      const up = !aloft ? 0 : Math.max(...[.02, .15, .3, .5, .7, .85, .98].map(t => raisedAt(d, ends[0][0] + (ends[1][0] - ends[0][0]) * t, ends[0][1] + (ends[1][1] - ends[0][1]) * t))), h = (f.rise ?? headAt(d, mid) - deckZ(d, mid)) - up, z = deckOn(d, x0, mid) + up, low = f.air ? .1 : 0, tall = h + low + (f.air ? .02 : 0);
      // `deck`: its sill counts from the deck itself, also in a face that starts at the raised roof.
      if (up) r.holes = r.holes.map(o => o.deck ? {...o, lo: Math.max(0, o.lo - up), hi: o.hi - up} : o);
      g.mat(f.mat); tally.faces++;
      // White: the glazed lobbies on B, outside the arched windows of the hall.
      if ((f.air || f.mat === 'white') && r.holes.some(o => o.arched)) { arches(g, ends, z - low, tall, t => deckOn(d, ends[0][0] + (ends[1][0] - ends[0][0]) * t / l, mid) + up - z, r.holes.map(o => ({a: f.k > 0 ? o.a - a : b - o.b, b: f.k > 0 ? o.b - a : b - o.a, lo: o.lo + low, hi: Math.min(o.hi + low, tall - .03), arched: o.arched}))); continue; }
      const relief = newOn(d) && !f.air && !f.room && f.face === undefined && !!TRIM[f.mat] && panelledAt(d, ...seen) && !cutsOn(d).some(c => c.kind !== 'stairs' && inside(c.outline, ...seen));
      const ended = relief ? (f.k > 0 ? [r.a, r.b] : [r.b, r.a]).map(v => inMouth(f, v)) : [false, false];
      const first = g.pos.length, crossed = f.air ? [] : crossings(faces, f, a, b).map(v => f.k > 0 ? v - a : b - v);
      // Third class: tall panels let in behind a frame, whole between corners and doors (panels.mjs).
      if (!f.air && thirdCabin(f.room)) { g.mat('store/gloss-white'); panelled(g, ...ends, z, tall, THIRD_PANELS, {crossed, top:tall - thirdDrop(d, f.room, ...seen), ground: t => deckOn(d, ends[0][0] + (ends[1][0] - ends[0][0]) * t / l, mid) + up - z, openings: r.holes.map(o => ({a: f.k > 0 ? o.a - a : b - o.b, b: f.k > 0 ? o.b - a : b - o.a, lo: o.lo, hi: Math.min(o.hi, tall - .03)}))}); }
      else if (!f.air && asPictured(f.room, d)) { g.mat('store/enamel-white'); panelled(g, ...ends, z, tall, firstPanels(d), {crossed, top:tall - cabinTop(d, f.room, ...seen), ground: t => deckOn(d, ends[0][0] + (ends[1][0] - ends[0][0]) * t / l, mid) + up - z, openings: r.holes.map(o => ({a: f.k > 0 ? o.a - a : b - o.b, b: f.k > 0 ? o.b - a : b - o.a, lo: o.lo, hi: Math.min(o.hi, tall - .03)}))}); }
      // First-class passages: panelled as Olympic's were (passage-walls.mjs); its skirting is its own.
      else if (relief) {
        const ground = t => deckOn(d, ends[0][0] + (ends[1][0] - ends[0][0]) * t / l, mid) + up - z, O = r.holes.map(o => ({head: o.head, a: f.k > 0 ? o.a - a : b - o.b, b: f.k > 0 ? o.b - a : b - o.a, lo: o.lo, hi: Math.min(o.hi, tall - .03)}));
        for (const o of O) if (o.head) { const at = t => [0, 1].map(i => ends[0][i] + (ends[1][i] - ends[0][i]) * t / l); backOfHead(g, at(o.a), at(o.b), z, tall, t => ground(o.a + t)); }
        passageWall(g, ...ends, z, tall, {crossed, plain: boardsOn(d, ...ends), top: topOf(d, mid), turn: (f.k > 0 ? [a < r.a - .01, b > r.b + .01] : [b > r.b + .01, a < r.a - .01]).map((v, i) => v && !ended[i]), ground, openings: [...O, ...ended[0] ? [{a: -.5, b: .012, lo: 0, hi: 9, stop: true}] : [], ...ended[1] ? [{a: l - .012, b: l + .5, lo: 0, hi: 9, stop: true}] : []]});
      }
      // A passage takes closer points: where day comes in from a side, its light ended on the wall in the long slanting edges of triangles 1 m broad (note 167).
      else g.panel(...ends, z - low, z - low + tall, {step: f.air ? .8 : f.room ? .85 : .5, map: lining(f.mat, l, tall),
        // Its ends lie in the next wall, and took the daylight or the dark there up to .8 m out along it (walk-2, 83). As panels.mjs does: points clear of each corner and door.
        cols: f.air || l < .3 ? [] : [.07, l - .07, ...crossed, ...r.holes.flatMap(o => [f.k > 0 ? o.a - a : b - o.b, f.k > 0 ? o.b - a : b - o.a]).flatMap(v => [v - .1, v + .1]).filter(v => v > .1 && v < l - .1)], rows: tall > 1.8 ? [.12, .5, 1.25, tall - .4, tall - .08] : [], ground: t => deckOn(d, ends[0][0] + (ends[1][0] - ends[0][0]) * t / l, mid) + up - z,
        openings: r.holes.map(o => ({a: f.k > 0 ? o.a - a : b - o.b, b: f.k > 0 ? o.b - a : b - o.a, lo: o.lo + low, hi: Math.min(o.hi + low, tall - .03)}))});
      if (!f.air && !(f.room && (SANITARY.test(f.room.purpose) || isStore(f.room) || thirdCabin(f.room)))) trim(g, d, f.mat, ...ends, z, tall - cabinTop(d, f.room ?? null, ...seen), r.holes.map(o => ({a: f.k > 0 ? o.a - a : b - o.b, b: f.k > 0 ? o.b - a : b - o.a, lo: o.lo, hi: o.hi})), asPictured(f.room, d) ? firstPanels(d) : null, f.room ? cabinTop(d, f.room, ...seen) - dropAt(d, f.room, ...seen) : 0, relief ? 0 : f.face === undefined ? undefined : .008, !f.room, crossed, relief ? ended : undefined);
      for (const v of stops) {
        const [x, y] = P(v), side = Math.sign(y), zs = Array.from({length: 9}, (_, i) => z + h * i / 8), out = zs.map(q => [x, side * Math.max(Math.abs(y), within(x, q) - lights.BARE), q]); if (Math.max(...out.map(p => Math.abs(p[1] - y))) < .02) continue;
        // It lay under the boarding by metres, where that counts from 0 to 1 over the height of the wall, and was black from its
        // first metre up (walk-2, 156). Points between its two edges, which both lie in a corner, take the light.
        const B = [0, .15, .5, .85, 1].map(t => zs.map((q, j) => [x, y + (out[j][1] - y) * t, q])), as = lining(f.mat, l, h) ?? (p => p); g.mat(f.mat); twoFaces(g, B, Math.sign(f.right[0] * f.k), (i, j) => as([v + Math.abs(B[i][j][1] - y), zs[j] - z]));
      }
      // One that runs along the side stands upright where the plating falls in under the deck
      // (stall 5 aft on D): the corner at its foot follows the plate.
      if (Math.abs(f.e[1]) <= .5) for (let i = first; i < g.pos.length; i += 3) g.pos[i + 1] = inShell(d, [g.pos[i], g.pos[i + 1], g.pos[i + 2]])[1];
    }
  };
  for (const f of faces) to(f.air ? stretch('out', f.base[0]) : f.room ? f.room.id : stretch('way', f.base[0]), d === 'boat' && !f.air && !f.room && f.base[0] > 197 ? 'wall-bridge' /* the open bridge is no passage: trades/bridge-gear.mjs takes these */ : 'wall', g => draw(g, f));
}

// A thwartship sheet seen from both sides, each with a face of its own. Backs are drawn too, and of two faces in one
// plane the later wins from either side: the passage saw the dark side of its own wall (walk-2, 156). `to`: the way, fore
// (1) or aft (-1), that the face flush with `rows` looks; the other lies 3 mm behind it. Rows go out from y to y, points up.
export function twoFaces(g, rows, to, uv) {
  const own = -Math.sign(rows.at(-1)[1][1] - rows[0][1][1]) || 1;
  g.loft(rows, {uv, flip: own !== to}); g.loft(rows.map(r => r.map(([x, y, z]) => [x - to * .003, y, z])), {uv, flip: own === to});
}

// Outside of a wall with round-headed windows, the plate cut to their form and
// turned in as far as the frames, which the room draws. p to q with the
// weather on the right.
function arches(g, [p, q], z, tall, ground, holes) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], out = [e[1], -e[0]], at = off => ([u, v]) => [p[0] + e[0] * u + out[0] * off, p[1] + e[1] * u + out[1] * off, z + v + ground(u)];
  const rings = holes.map(o => { const c = (o.a + o.b) / 2, r = (o.b - o.a) / 2; return o.arched ? [[o.a, o.lo], [o.b, o.lo], ...Array.from({length: 17}, (_, i) => [c + r * Math.cos(i / 16 * Math.PI), o.hi - r + r * Math.sin(i / 16 * Math.PI)])] : [[o.a, o.lo], [o.b, o.lo], [o.b, o.hi], [o.a, o.hi]]; });
  sheet(g, [[0, 0], [l, 0], [l, tall], [0, tall]], {holes: rings, lift: at(0), normal: () => [...out, 0], uv: p => p, step: .8});
  rings.forEach((ring, k) => { for (let i = holes[k].arched ? 0 : 1; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 1e-4) g.loft([[at(0)(a), at(0)(b)], [at(-.06)(a), at(-.06)(b)]], {both: true}); } });
}

// What sort of door stands between these rooms. A number without a letter: third class, also where
// the plan data say second. door-back.mjs asks the same for the far side of a room with a maker of its own.
export function doorClass(rs, d, x) {
  return {oak: rs.some(r => ['oak', 'walnut'].includes(r.skin)), steel: rs.some(isStore) && !rs.some(numberOf), c: rs.some(r => /^\d/.test(numberOf(r)?.text)) ? 'third' : rs.some(r => /convertible|class uncertain/.test(r.purpose)) ? 'second' : rs.length ? classOf(rs[0]) : classAt(d, x)};
}
// From the open deck into a casing. Its maker draws plating and ladders within, no joinery: four of
// these openings, at the heads of the ladders from boiler rooms 1 to 4, had no leaf (note 65).
const casingDoor = h => h.o.type === 'door' && h.sides.some(t => t.air) && h.sides.some(t => t.own && /^(uptake-\d|turbine-top)$/.test(t.id));
// The windows of the restaurant in the ship's side: its maker hangs his sash in the lining, .11 behind the
// plate, and in the plate itself there was nothing: ten black holes in st0395, where hers are as pale as
// their neighbours (owner's note 34). The café, the suites and the promenades glaze the plate themselves.
export const plateWindow = (d, h) => d === 'B' && h.o.type === 'window' && Math.abs(h.p[1]) > 13.5 && Math.abs(h.p[1] - h.q[1]) < .02 && h.sides.some(t => t.id === 'b-restaurant');
// A bathroom, closet or lavatory has obscured glass.
export const windowOf = h => 'cabins/window' + (h.l > 1.15 ? '-wide' : h.sides.some(t => t.r && SANITARY.test(t.r.purpose ?? '')) ? '-obscured' : '');
// In the ship's side on B. The plan writes "etched" at the two of the restaurant scullery.
export const sideWindowOf = h => 'cabins/window-side' + (/-obscured$/.test(windowOf(h)) ? '-obscured' : '');
// Doors and windows, each once. Those of a room with a maker of its own are his, both faces of the leaf.
function joinery(s, d, faces, holes, tally) {
  // `housed`: the window is drawn from outside by houses.mjs.
  // The front draws its weather faces; a door between two rooms on the line of one is hung here (B-16, B-17: NARA, White Star plan).
  const list = holes.filter(h => (!h.front || d === 'B' && h.o.type === 'door' && h.sides.every(t => t.r)) && !h.o.housed && (!h.sides.some(t => t.own) || casingDoor(h) || plateWindow(d, h)) && h.o.type !== 'loading'); if (!list.length) return;
  const draw = (g, h) => {
    const m = [(h.p[0] + h.q[0]) / 2, (h.p[1] + h.q[1]) / 2], turn = Math.atan2(h.q[1] - h.p[1], h.q[0] - h.p[0]), z = deckZ(d, m[0]) + raisedAt(d, ...m) + h.o.lo, H = h.o.hi - h.o.lo, air = h.sides.some(t => t.air);
    if (h.o.type === 'door') {
      const rs = h.sides.map(t => t.r).filter(Boolean), {oak, steel, c} = doorClass(rs, d, m[0]);
      // `hand`: the edge the hand plate stands at, aft or to port. It is drawn towards q, or with `-left` towards p.
      const left = h.o.hand === 'aft' && h.q[0] > h.p[0] || h.o.hand === 'port' && h.q[1] < h.p[1] ? '-left' : '';
      const kind = (air && h.o.leaf === 'steel' ? (h.o.grille === 'small' ? 'flush-vent' : h.o.grille ? 'flush-grille' : 'flush') + left : air ? 'weather' : oak ? 'oak' : steel ? 'steel' : c === 'first' ? 'panel' : c === 'second' ? 'second' : 'board') + (h.l > 1.15 ? '-pair' : ''), W = h.l > 1.15 ? 1.4 : .76;
      // A single leaf hangs at its -x end and has the knob at the other: turned round where the
      // plans hang it from q (first-doors.mjs).
      const back = /^(panel|second|board|oak|steel)$/.test(kind) && hingeAt(h.p, h.q, z) ? Math.PI : 0;
      // The specie room is locked from outside; `-in` where the room lies on the +y side of the leaf.
      const thin = thinDoor(faces, h), strong = kind === 'steel' && rs.find(r => /secure valuables/i.test(r.purpose ?? '')), n = [-Math.sin(turn + back) * .3, Math.cos(turn + back) * .3];
      g.put('cabins/door-' + (strong ? inside(strong.ring, m[0] + n[0], m[1] + n[1]) ? 'strong-in' : 'strong' : kind), m[0] + thin.N[0] * thin.off, m[1] + thin.N[1] * thin.off, z, turn + back, {scale: [h.l / W, thin.thick, H / 2.02]}); tally.doors++;
    } else if (d === 'B' && Math.abs(m[1]) > 13.5 && Math.abs(h.p[1] - h.q[1]) < .02) {
      // In the ship's side the photographs show the brown frame and no border round it.
      g.put(sideWindowOf(h), m[0], m[1], z, m[1] > 0 ? Math.PI : 0, {scale: [h.l / .8, 1, H / 1.19]}); tally.windows++;
    } else { g.put(windowOf(h), m[0], m[1], z, turn, {scale: [h.l / (h.l > 1.15 ? 1.5 : .8), 1, H / 1.19]}); tally.windows++; }
  };
  for (const h of list) to(h.sides.some(t => t.air) ? stretch('out', h.p[0]) : h.sides.find(t => t.r)?.r.id ?? stretch('way', h.p[0]), h.o.type === 'door' ? 'door' : 'window', g => draw(g, h));
}

// Which rooms have a lining at the ship's side and which show the bare plate and its
// frames: third class, crew and stores, by the photographs named in lights-inside.mjs.
// That engineers, musicians, clerks and the hospital had boards is inferred.
const LINED = /engineer|hospital|isolation|surge|postal|clerk|musician|purser/i;
export const linedOf = R => { const m = wallOf(R, R.d, R.mid[0]); return !(m === 'steelWhite' || thirdCabin(R) || m === 'thirdBoards' && !LINED.test(R.purpose + ' ' + R.name)); };
const BOX = {oakPanel: 'oak', pineBoards: 'pine'}, INSET = .15, CASED = .31; // boards before a frame of 10 in: .025 of plate, .254, and .03
// The stretches of ship's side of a deck, once: {R, mat, lined, p, q in the lining, P, Q on
// the plan, more: whether the next stretch goes on beyond p and q, lights}.
const sides = new Map();
// The shell as it is drawn: under the counter flat faces between stations, up to .25 inside the
// fitted lines (#2657).
const within = (x, z) => { const net = netHalf(x, z); return Number.isFinite(net) ? net : half(x, z); };
function sidesOf(d) {
  if (sides.has(d)) return sides.get(d);
  const out = [], ports = plan.ports.filter(p => p.d === d), used = new Set();
  if (['C', 'D', 'E', 'F', 'G'].includes(d)) for (const r of rooms) {
    if (r.d !== d || claimed.has(r.id) || r.noWalls) continue;
    const R = roomOf(r.id), ring = inset(R.ring, INSET), mat = wallOf(R, d, R.mid[0]);
    if (mat === 'steelWhite' && d === 'G') continue; // stores show the frames of the hull
    R.walls.forEach((w, i) => {
      const m = [(w.p[0] + w.q[0]) / 2, (w.p[1] + w.q[1]) / 2]; if (!w.open.length || deckHalf(d, m[0]) - Math.abs(m[1]) > .3 || w.length < .1) return;
      const n = ring.length, p = ring[i], q = ring[(i + 1) % n], side = j => { const v = R.walls[(j + n) % n]; return v.open.length && Math.abs(v.q[0] - v.p[0]) > Math.abs(v.q[1] - v.p[1]); }, l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      // Under the counter and in the bow the side hangs out over the deck, by 1.2 to 3 m at the
      // height of the lights. No lining stood upright before that: there the plate shows, and
      // the lights in it belong to the room although they are far outside its wall on the plan.
      const lit = ports.filter(o => o.y * m[1] > 0 && o.x > Math.min(w.p[0], w.q[0]) && o.x < Math.max(w.p[0], w.q[0])).map(o => o.z), flare = half(m[0], Math.max(deckZ(d, m[0]) + 1.7, ...lit)) - Math.abs(m[1]), lined = linedOf(R) && flare < 1.2, reach = lined ? 1.2 : Math.max(1.2, flare + .6);
      const f = {R, mat, lined, p, q, P: w.p, Q: w.q, more: [side(i - 1), side(i + 1)], side: Math.sign(m[1]), lights: []}; out.push(f); if (l < .06) return;
      const e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
      for (const o of ports) {
        if (used.has(o.id + o.side)) continue;
        // Before bare plate the station alone tells: far out, a square line from the light misses a slanting wall.
        const u = lined ? (o.x - p[0]) * e[0] + (o.y - p[1]) * e[1] : (o.x - p[0]) / (q[0] - p[0] || 1e-9) * l, off = Math.abs((o.x - p[0]) * -e[1] + (o.y - p[1]) * e[0]);
        if (u < .02 || u > l - .02 || off > reach || o.z < deckZ(d, o.x) + .5 || o.z > headAt(d, o.x) - .1) continue;
        used.add(o.id + o.side); f.lights.push(o);
      }
    });
  }
  sides.set(d, out); return out;
}
// Every partition runs on behind the linings to the plate, and the box of a light ends at its
// face: the plan has some .27 from the middle of a light whose flange is .43. Side.mjs moves
// lights off such partitions by the older, narrower flange (.266), so how close they stand
// is the survey and not the ship.

// Where people of third class and the crew sleep, the plate is in flat white: BL24990/053. For the crew by likeness.
const flat = R => thirdCabin(R) || classOf(R) === 'crew' && /quarters|sleeping|accommodation/i.test(R.purpose + ' ' + R.name);
// Rooms against the shell, with their side lights: lights-inside.mjs draws both ways.
function shell(s, d, tally) {
  const all = sidesOf(d);
  for (const f of all.filter(f => !f.lined)) to(f.R.id, 'shell', g => {
    const [a, b] = [f.P, f.Q], on = x => Math.abs(b[0] - a[0]) < 1e-3 ? Math.abs(a[1]) : Math.abs(a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])), m = f.R.mid[0]; tally.lights += f.lights.length;
    lights.bare(g, {d, side: f.side, a: a[0], b: b[0], foot: x => deckOn(d, x, m), head: x => headAt(d, x) + .02, lights: f.lights, ends: [!f.more[0], !f.more[1]], ring: on, frames: d !== 'G', knees: true, id: f.R.id, shell: within, ...flat(f.R) && {mat: 'store/matt-white', endMat: 'store/gloss-white'}, ...thirdCabin(f.R) && {crown: {...THIRD_PANELS.cornice, top: x => headAt(d, x) - thirdDrop(d, f.R, x, f.R.mid[1])}}});
  });
  // An insulated room that reaches her side: the boards stand on the frames and lean out with them.
  // On G all those rooms have a wall of the plan before the plating; it is the wines on the orlop.
  if (d === 'orlop') for (const r of rooms) if (r.d === d && !claimed.has(r.id) && insulated(roomOf(r.id))) for (const w of roomOf(r.id).walls) {
    const [a, b] = w.p[0] < w.q[0] ? [w.p, w.q] : [w.q, w.p], l = b[0] - a[0], y = (a[1] + b[1]) / 2; if (!w.open.length || l < .1 || deckHalf(d, (a[0] + b[0]) / 2) - Math.abs(y) > .3) continue;
    to(r.id, 'shell', g => { const us = [0, .25, .5, .75, 1], vs = [0, .06, .25, .5, .75, .94, 1], at = (u, v) => { const x = a[0] + l * u, z = deckZ(d, x) + (headAt(d, x) + .02 - deckZ(d, x)) * v; return [x, Math.sign(y) * (half(x, z) - CASED), z]; }, map = lining('storeBoards', l, 1); g.mat('storeBoards'); g.loft(vs.map(v => us.map(u => at(u, v))), {both: true, uv: (i, j) => map([us[j] * l, vs[i]])}); });
  }
  // Cased in as The Shipbuilder describes. The depth of the casing is a guess.
  for (const f of all.filter(f => f.lined)) to(f.R.id, 'shell', g => {
    const L = Math.hypot(f.q[0] - f.p[0], f.q[1] - f.p[1]); if (L < .06) return;
    const e = [(f.q[0] - f.p[0]) / L, (f.q[1] - f.p[1]) / L], n = [-e[1], e[0]], cornice = TRIM[f.mat] && !SANITARY.test(f.R.purpose) && !isStore(f.R);
    // Where the lining meets a partition it runs on into it, or the plating behind shows as a
    // black slit in the corner.
    const grow = i => f.more[i] || L < .1 ? 0 : .12, [g0, g1] = [grow(0), grow(1)], p = f.p.map((v, k) => v - e[k] * g0), q = f.q.map((v, k) => v + e[k] * g1), l = L + g0 + g1;
    const mid = (p[0] + q[0]) / 2, h = headAt(d, mid) - deckZ(d, mid), z = deckOn(d, q[0], mid), W = lights.wallFrame(p, q, n), up = u => deckOn(d, p[0] + e[0] * u, mid) - z;
    const holeOf = o => { const stop = i => { const v = INSET - FACE - .012; return f.more[i] ? {} : {[i ? 'to' : 'from']: i ? l - g1 + v : g0 - v, [i ? 'hardTo' : 'hardFrom']: true}; };
      return lights.hole(o, W, {...stop(0), ...stop(1), hi: headAt(d, o.x) - (cornice ? .14 : .03), lo: deckZ(d, o.x) + .2}); };
    const mine = f.lights.map(holeOf), others = all.filter(k => k !== f && k.R === f.R && k.lights.length).flatMap(k => k.lights.filter(o => Math.min(Math.abs(o.x - f.P[0]), Math.abs(o.x - f.Q[0])) < .6).map(holeOf)).filter(o => o.b > .01 && o.a < l - .01);
    const spec = asPictured(f.R, d) ? firstPanels(d) : null, openings = [...mine, ...others].map(o => ({a: l - o.b, b: l - o.a, lo: o.lo - z - up(o.s), hi: o.hi - z - up(o.s)})), top = h - cabinTop(d, f.R, mid, f.R.mid[1]);
    if (spec) { g.mat('store/enamel-white'); panelled(g, q, p, z, h, spec, {step: .8, top, ground: t => up(l - t), openings}); }
    else { g.mat(f.mat); g.panel(q, p, z, z + h, {step: .8, map: lining(f.mat, l, h), rows: [.12, .5, 1.25, h - .4, h - .08], ground: t => up(l - t), openings}); }
    if (cornice) trim(g, d, f.mat, q, p, z, top, [], spec, h - dropAt(d, f.R, mid, f.R.mid[1]) - top);
    for (const o of mine) { tally.lights++; lights.boxed(g, o.light, W, o, {mat: BOX[f.mat] ?? 'white', trim: BOX[f.mat] ?? 'white'}); }
  });
}

// The outline of a deck on the plan is laid in chords, and lies outside the plating where her
// side is hollow or falls in under the deck: by .16 at x 7. A floor ends inside the drawn shell.
const inShell = (d, [x, y, z]) => ['A', 'B', 'boat'].includes(d) ? [x, y, z] : [x, Math.sign(y) * Math.min(Math.abs(y), Math.max(0, within(x, z) - .02)), z];
function floors(s, d) {
  const cuts = cutsOn(d).map(c => c.outline), mine = rooms.filter(r => r.d === d && !claimed.has(r.id)).map(r => roomOf(r.id));
  const nested = R => rooms.filter(r => r.d === d && r.id !== R.id).map(r => roomOf(r.id)).filter(q => q.area < R.area && q.box[0] < R.box[2] && q.box[2] > R.box[0] && q.box[1] < R.box[3] && q.box[3] > R.box[1] && inside(R.ring, q.mid[0], q.mid[1])).map(q => q.ring);
  const open = R => ['A', 'B', 'C', 'boat'].includes(d) && (exposed(d, R.mid[0], R.mid[1]) || R.noWalls && d === 'boat' && R.id !== 'officers');
  // A floor ends on the line of the plan, in the middle of the wall. Its corners there took the light of
  // the next room, and the last triangle, up to .9 m wide, carried it out over the floor as a bright
  // patch (walk-2, 74). A row .01 before the face of each wall keeps it under the wall.
  const before = (...rings) => {
    const breaks = [], breaksY = []; for (const r of rings) r.forEach((p, i) => { const q = r[(i + 1) % r.length], x = Math.abs(p[0] - q[0]) < .02, y = Math.abs(p[1] - q[1]) < .02; if (x === y) return; for (const k of [-1, 1]) (x ? breaks : breaksY).push((x ? p[0] : p[1]) + k * ((byFront(d, p, q) ? .095 /* and .014 more where a casing stands before it */ : FACE) + .01)); }) /* walls drawn by front.mjs are faced .085 from their line: with .06 the row lay behind the lining, and the sun of the deck before the officers' door ran in on the floor (83) */;
    const apart = l => l.sort((a, b) => a - b).filter((v, i) => !i || v - l[i - 1] > .003); return {breaks: apart(breaks), breaksY: apart(breaksY)};
  };
  for (const R of mine) {
    const key = open(R) ? 'open-' + R.id : R.id;
    const low = s.planked && open(R) ? .05 : 0; // trades/deck-wood.mjs lays the planks of open rooms on this
    to(key, 'floor', g => { g.mat(low ? 'deckUnder' : open(R) ? 'teakDeck' : floorFor(R));
      // The passages of the officers' house reach its doors: there the edge of the floor lay out on the sunny deck, and points
      // under the wall took their light from it (walk-2, 83). It ends under the sill.
      const inSill = r => R.id === 'officers' ? r.map(([x, y]) => [x, Math.max(-6.74, Math.min(6.74, y))]) : r;
      sheet(g, inSill(R.ring), {holes: [...cuts, ...nested(R).map(inSill)], lift: ([x, y]) => inShell(d, [x, y, R.floor(x) + raisedAt(d, ...R.mid) + .004 - low]), step: .9, stepY: .8, ...open(R) ? {} : before(R.ring, ...nested(R))}); });
    if (d === 'boat' && !R.noWalls) to(key, 'ceiling', g => { g.mat('deckhead'); sheet(g, R.ring, {holes: nested(R), lift: ([x, y]) => [x, y, R.floor(x) + R.height - .01], normal: () => [0, 0, -1], flip: true, step: 1.4, stepY: 1.2, ...before(R.ring, ...nested(R))}); });
  }
}

// Casings and trunks that pass through a deck: hatches, uptakes, shafts. Where they
// stand, and where a wall of the plan is there already, says casings.mjs.
function casings(s, d) {
  const by = {}; for (const w of casingWalls(d)) (by[stretch('way', w.x)] ??= []).push(w);
  for (const [key, list] of Object.entries(by)) to(key, 'casing', g => { for (const w of list) drawCasing(g, d, w); });
  if (newOn(d)) for (const w of boardsOf(d)) to(stretch('way', w.p[0]), 'casing', g => boarded(g, d, w));
}
// Where a finished first-class passage goes along such a casing its plating stood bare: no room lies there whose wall would be
// panelled (B along Uptakes 2 and 3, A and B along Uptake 1). A joiner boards it in, in one line with the partitions fore
// and aft of it, and the panels and the cove go on. INFERRED: no picture shows such a stretch by itself.
function boardsOf(d) {
  const all = casingWalls(d).filter(w => !w.turn && !openingsIn(d, w).length).map(w => { const l = Math.hypot(w.q[0] - w.p[0], w.q[1] - w.p[1]), e = [(w.q[0] - w.p[0]) / l, (w.q[1] - w.p[1]) / l]; return {...w, l, e, r: [e[1], -e[0]]}; }).filter(w => w.l > .5 && [.1, .5, .9].every(t => panelledAt(d, ...[0, 1].map(i => w.p[i] + w.e[i] * w.l * t + w.r[i] * .2))));
  for (const w of all) { const off = v => (v[0] - w.p[0]) * w.r[0] + (v[1] - w.p[1]) * w.r[1], along = v => (v[0] - w.p[0]) * w.e[0] + (v[1] - w.p[1]) * w.e[1];
    const line = plan.houses[d].walls.filter(q => Math.abs(off(q.p) - off(q.q)) < .01 && off(q.p) > -.005 && off(q.p) < .12 && [q.p, q.q].some(p => along(p) > -1 && along(p) < w.l + 1)); w.out = FACE - .001 + (line.length ? Math.max(...line.map(q => off(q.p))) : 0);
    // Where a partition goes straight on from its end there is a joint: a pilaster on the wall and a strap on the cove cover it.
    const goes = (at, s) => line.some(q => { const [a, b] = [along(q.p), along(q.q)].map(v => (v - at) * s).sort((x, y) => x - y); return a < .12 && b > .3; }); w.seam = [goes(0, -1), goes(w.l, 1)]; }
  const meets = (w, c) => all.find(q => q !== w && Math.abs(q.e[0] * w.e[0] + q.e[1] * w.e[1]) < .1 && [q.p, q.q].some(v => Math.hypot(v[0] - c[0], v[1] - c[1]) < .05));
  return all.map(w => { const a = meets(w, w.p), b = meets(w, w.q), end = (c, k, by) => [0, 1].map(i => c[i] + w.r[i] * w.out + w.e[i] * k * by); return {...w, ends: [end(w.p, -1, a ? a.out : FACE), end(w.q, 1, b ? b.out : FACE)], turn: [!!a, !!b]}; });
}
// Behind such boards no corner is to be turned: at x 120.2 on B the coving of the next wall went round into the shaft, and its mitre cut a
// dark hair through the coving of the boards.
const boards = new Map(), behind = (d, x, y) => { if (!newOn(d)) return false; if (!boards.has(d)) boards.set(d, boardsOf(d)); return boards.get(d).some(w => { const X = x - w.p[0], Y = y - w.p[1], o = X * w.r[0] + Y * w.r[1], u = X * w.e[0] + Y * w.e[1]; return o > -.35 && o < w.out - .002 && u > -.01 && u < w.l + .01; }); };
function boarded(g, d, {ends, turn, r, e, seam}) {
  const l = Math.hypot(ends[1][0] - ends[0][0], ends[1][1] - ends[0][1]), mid = (ends[0][0] + ends[1][0]) / 2, y = (ends[0][1] + ends[1][1]) / 2, seen = [mid + r[0] * .2, y + r[1] * .2], z = deckOn(d, ends[0][0], mid), tall = headAt(d, mid) - deckZ(d, mid);
  const joint = seam.map((v, i) => v && !turn[i]), rise = t => deckOn(d, ends[0][0] + (ends[1][0] - ends[0][0]) * t / l, mid) - z;
  g.mat('firstPanel'); passageWall(g, ...ends, z, tall, {top: topOf(d, mid), turn, seam: joint, plain: boardsOn(d, ...ends), ground: rise});
  trim(g, d, 'firstPanel', ...ends, z, tall - cabinTop(d, null, ...seen), [], null, 0, 0, true);
  for (const [i, u] of [0, l].entries()) if (joint[i]) strap(g, (s, o, h) => [ends[0][0] + e[0] * s + r[0] * o, ends[0][1] + e[1] * s + r[1] * o, z + rise(u) + h], u, footOver(d, mid));
}

// One lamp to a small room, a row of them in a large one, and one every few
// paces along the passages.
function lamps(s, d, tally) {
  // The swimming bath's tank hangs down into the deck below: no lamp there.
  const over = DECKS[DECKS.indexOf(d) + 1] ?? '', warm = [1, .72, .42], spots = [], cuts = [...cutsOn(d), ...cutsOn(over), ...plan.cuts.filter(c => c.deck === over && c.kind === 'pool')];
  // The deck above rises and falls along a room; only the boat deck's rooms have a ceiling of their own.
  const top = (R, x) => d === 'boat' || R.rise ? R.floor(x) + R.height : headAt(d, x);
  const free = (x, y) => !cuts.some(c => x > c.a - .1 && x < c.b + .1 && y > c.lo - .1 && y < c.hi + .1);
  for (const r of rooms) {
    if (r.d !== d || claimed.has(r.id) || r.noWalls && r.id !== 'officers' && !['orlop', 'tankTop'].includes(d) || r.id === 'officers') continue;
    if (/^(ventilation trunk|food lift enclosure)$/.test(r.purpose ?? '')) continue; // a shaft: no lamp hangs in the duct or in the way of the cage
    const R = roomOf(r.id), [x0, y0, x1, y1] = R.box, nx = Math.max(1, Math.round((x1 - x0) / 4.4)), ny = Math.max(1, Math.round((y1 - y0) / 4.4));
    if (R.area < .8 || exposed(d, ...R.mid)) continue;
    const power = R.area < 3 ? .7 : R.area < 8 ? 1.3 : 2.1, first = spots.length;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const x = x0 + (x1 - x0) * (i + .5) / nx, y = y0 + (y1 - y0) * (j + .5) / ny, clear = [[.2, 0], [-.2, 0], [0, .2], [0, -.2]].every(([a, b]) => inside(R.ring, x + a, y + b));
      if (clear && at(d, x, y) === R && free(x, y)) spots.push([x, y, top(R, x), power]);
    }
    // A small or crooked room: anywhere it fits, but in a stair's opening, where
    // it would hang in the way of heads, only if there is nowhere else.
    for (const open of [true, false]) if (spots.length === first) for (let k = 0; k < 160; k++) { const x = x0 + (x1 - x0) * ((k * .618) % 1), y = y0 + (y1 - y0) * ((k * .414) % 1); if ([[.18, 0], [-.18, 0], [0, .18], [0, -.18]].every(([a, b]) => inside(R.ring, x + a, y + b)) && at(d, x, y) === R && (!open || free(x, y))) { spots.push([x, y, top(R, x), power]); break; } }
  }
  // The bowls before the lifts (Fig. 74) are hung by rooms/stairs-lifts.mjs.
  // Those before the enquiry office are read from its photograph: trades/purser.mjs.
  // A lamp near by counts only if no room stands between: one in the next passage, 4 m off through
  // two walls, kept some two dozen stretches dark (walk-2, found with note 184).
  const near = (x, y) => way.some(p => {
    if (Math.hypot(p[0] - x, p[1] - y) >= 4.6) return false; const ends = [at(d, x, y), at(d, p[0], p[1])];
    const clear = (...way) => way.every((b, k) => { if (!k) return true; const a = way[k - 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .2); for (let i = 0; i <= n; i++) { const r = at(d, a[0] + (b[0] - a[0]) * i / (n || 1), a[1] + (b[1] - a[1]) * i / (n || 1)); if (r && !ends.includes(r)) return false; } return true; });
    return clear([x, y], p) || clear([x, y], [p[0], y], p) || clear([x, y], [x, p[1]], p); // straight, or round one corner
  });
  const way = [...LIFT_LOBBY[d]?.lamps ?? [], ...d === 'C' && claimed.has('c-enquiry-office') ? HALL_LAMPS : []];
  // The finished first-class passages have theirs on the centre line, evenly spaced: passage-lamps.mjs. Runs give way to them.
  const rows = newOn(d) ? lampsOf(d).filter(q => !at(d, q.x, q.y) && !way.some(p => Math.hypot(p[0] - q.x, p[1] - q.y) < 1.4)) : [];
  for (const q of rows) { way.push([q.x, q.y]); const z = q.under ? deckZ(d, q.x) + footOver(d, q.x) - CASE : headAt(d, q.x) - dropAt(d, null, q.x, q.y); to(homeOf(d, q.x, q.y), 'lamp', g => g.put('prop/passage-bowl', q.x, q.y, z - .001)); }
  tally.lamps += rows.length;
  if (d !== 'boat' && d !== 'tankTop' && d !== 'lowerOrlop') for (const t of plan.strips[d] ?? []) for (let x = t.a + .4; x < t.b - .3; x += .5) for (let y = -deckHalf(d, x) + .5; y < deckHalf(d, x) - .4; y += .25) {
    // Where no deck lies over it there is nothing to hang from: two hung in the air beside the after house of B.
    if (at(d, x, y) || !free(x, y) || exposed(d, x, y) || Math.abs(y) > deckHalf(over, x) - .1 || [[.36, 0], [-.36, 0], [0, .36], [0, -.36]].some(([a, b]) => at(d, x + a, y + b)) || near(x, y) || newOn(d) && litAt(d, x, y)) continue;
    way.push([x, y]); spots.push([x, y, headAt(d, x), 1.3]);
  }
  // The passages of the officers' quarters are no passages of the plan but what is left of the room
  // `officers` between its cabins. Left out above, they had no lamp at all: the eye opened as far as
  // it can, and the light under a door was glare (walk-2, note 184). Bowl and spacing as in all other
  // passages, in the middle between the walls. Inferred: no photograph or list shows them.
  if (d === 'boat' && !claimed.has('officers')) {
    const O = roomOf('officers'), mine = (x, y) => at(d, x, y) === O && free(x, y), [x0, y0, x1, y1] = O.box;
    const reach = (x, y, a, b) => { let k = 0; while (k < 1.6 && mine(x + a * (k + .05), y + b * (k + .05))) k += .05; return k; };
    for (const clear of [true, false]) for (let x = x0 + .4; x < x1 - .3; x += .5) for (let y = y0 + .4; y < y1 - .3; y += .25) {
      if (!mine(x, y)) continue; const w = reach(x, y, 0, 1), e = reach(x, y, 0, -1), f = reach(x, y, 1, 0), b = reach(x, y, -1, 0), across = w + e <= f + b, p = across ? [x, y + (w - e) / 2] : [x + (f - b) / 2, y];
      if (Math.min(w + e, f + b) < .6 || [[.28, 0], [-.28, 0], [0, .28], [0, -.28]].some(([u, v]) => !mine(p[0] + u, p[1] + v)) || clear && !airy(p[0], p[1], top(O, p[0]) - .002) || near(...p)) continue;
      way.push(p); spots.push([p[0], p[1], top(O, p[0]), 1.3]);
    }
  }
  if (!spots.length) return;
  tally.lamps += spots.length;
  // Each hangs in the bay between two beams, or on the panel there: bare-steel.mjs.
  for (const p of spots) { const [x, y, z] = p, R = at(d, x, y) ?? null; if (R?.id === 'officers' || R?.rise) continue; // Clear of what is laid there (lamp-air.mjs); where no place in reach is, between the beams at least.
    const down = (u, v) => { const c = R ? null : ceilingAt(d, u, v); return c === null ? dropAt(d, R, u, v) : headAt(d, u) - deckZ(d, u) - c; }, room = (u, v) => free(u, v) && !boxedAt(d, u, v) && airy(u, v, z + headAt(d, u) - headAt(d, x) - down(u, v)), over = (u, v) => room(u, v) && sees(u, v, z + headAt(d, u) - headAt(d, x) - down(u, v)); /* else the next bay fore or aft, or farther across; first where nothing passes right under the bowl */ let h = null;
    // And clear of the coving of a finished hall, .22 broad: one hung in it, .2 from the wall, and threw scallops of light down the panels (note 178).
    const off = (u, v) => over(u, v) && (R || showsAt(d, null, u, v) === 'bare' || [[.36, 0], [-.36, 0], [0, .36], [0, -.36]].every(([a, b]) => !at(d, u + a, v + b)));
    for (const good of [off, over, room]) for (const [u, v] of h ? [] :[[0, 0], [.9, 0], [-.9, 0], [0, .9], [0, -.9], [1.8, 0], [-1.8, 0], [.9, .9], [.9, -.9], [-.9, .9], [-.9, -.9], /* a gap between two ducts may be narrower than that step (walk-2, 164) */ ...[.3, .45, .6, 1.2].flatMap(v => [0, .9, -.9, 1.8, -1.8].flatMap(u => [[u, v], [u, -v]]))]) { if ((u || v) && (at(d, x + u, y + v) ?? null) !== R) continue; const q = hang(d, R, x + u, y + v, good); if (!q.stuck && good(q.x, q.y)) { h = q; break; } }
    h ??= hang(d, R, x, y, free); p.splice(0, 3, h.x, h.y, z + headAt(d, h.x) - headAt(d, x) - down(h.x, h.y)); }
  for (const [x, y, z, p] of spots) to(homeOf(d, x, y), 'lamp', g => { g.put('cabins/lamp', x, y, z - .002); g.lamp([x, y, z - .16], warm, p, .06); });
}

function things(s, d, tally) {
  const list = plan.houses[d].items.filter(i => { const r = at(d, i.x, i.y); return !claimed.has(i.parent) && !(r && claimed.has(r.id)); }); if (!list.length) return;
  tally.things += list.length;
  for (const i of list) to(homeOf(d, i.x, i.y), 'things', g => furnish(g, built(d, i) /* a bed gives way to the door */, deckZ(d, i.x) + raisedAt(d, i.x, i.y) + .004));
}

// One string of a flight, from .24 under the line of the nosings to .07 over it, cut level where it stands on the
// lower deck and where it meets the upper one, and upright at both ends. Until now it was a box laid along the slope:
// its square foot stood through the deck behind and hung in the air before (walk-2, 153). `foot`: the side on which
// a string of steel has its angle on the deck.
export function stringLine({L, H, up}) {
  const s = (H - up) / L, c = Math.hypot(1, s), lo = x => up + s * x - .24 * c, hi = x => up + s * x + .07 * c, at = (z, k) => (z - up - k * c) / s, A = -.05, top = H + .03;
  return [[A, 0], [Math.max(A, at(0, -.24)), 0], [L, lo(L)], [L, Math.min(top, hi(L))], ...(hi(L) > top ? [[at(top, .07), top]] : []), [A, hi(A)]];
}
function stringer(g, y0, y1, run, foot) {
  const P = stringLine(run); g.fill(P, ([x, z]) => [x, y0, z], {step: .6}); g.fill(P, ([x, z]) => [x, y1, z], {step: .6, flip: true});
  P.forEach((p, i) => { const q = P[(i + 1) % P.length]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 1e-4) g.quad([p[0], y0, p[1]], [q[0] - p[0], 0, q[1] - p[1]], [0, y1 - y0, 0], {step: .6, back: true}); });
  if (foot) { const y = foot > 0 ? y1 : y0; g.box([-.04, y, -.01], [.12, y + foot * .05, .008], {bevel: .002}); g.box([-.04, y, .004], [.12, y + foot * .008, .055], {bevel: .002}); }
}
// Stairs between decks that belong to no room.
function stairs(s) {
  for (const U of UNDER_STAIRS) s.part({id: `cabins/under-stairs/${U.run}`, name: `Wall and boarding under the stair, ${plan.houses[U.deck].rooms.find(r => r.id === U.room).name}`, parent: 'cabins', region: 'cabins-stairs', material: 'thirdBoards', evidence: U.evidence, status: U.status, ship: U.ship, note: 'The place of the wall is read off the plate, +-.1 m. That the under side of the flight was boarded, with cheeks beside it, is inferred.'}, g => underStairs(g, U));
  railPosts(s); // before trades/ways.mjs, which needs them too: the head of a rail may stand on a post
  s.part({id: 'cabins/stairs', name: 'Stairs between decks', parent: 'cabins', material: 'teakTrim', evidence: 'NARA 5722336 and The Shipbuilder 1911, Plates IV and V, for place, rise and number of treads', status: 'sister', ship: 'Olympic', region: 'cabins-stairs'});
  for (const r of plan.runs) {
    if (['Well decks', 'Forward bridge', 'No. 3 funnel'].includes(r.group) || !r.c || r.drawn) continue; // `drawn`: another file makes it
    const top = LEVELS.indexOf(r.to), room = at(r.from, r.x, r.y); void top; if (room && claimed.has(room.id) && !r.alone) continue; // `alone`: the module that draws the room leaves the stair to us
    s.part({id: 'cabins/stairs/' + r.id.replace('/', '-'), name: r.title, parent: 'cabins/stairs', material: 'teakTrim', ...sheetOf(r.from), region: /Promenade|Wings/.test(r.group) ? 'out-cabins' : 'cabins-stairs'}, g => {
      for (const f of r.c.flights) {
        const run = [f.finish[0] - f.start[0], f.finish[1] - f.start[1]], L = Math.hypot(...run), w = r.width / 2 - .03, H = f.hi - f.lo; if (L < .1) continue;
        const turn = Math.atan2(run[1], run[0]), n = Math.max(2, Math.round(H / .2));
        g.at(place(f.start[0], f.start[1], f.lo, turn), () => {
          g.mat('teakTrim');
          // n risers and n - 1 treads: the deck above is the last step, so the
          // treads fill the whole run and none is wanting at the top.
          const go = L / (n - 1), up = H / n, riser = i => { g.mat('white'); g.quad([go * i + (i ? -.01 : .001), w, up * i], [0, -2 * w, 0], [0, 0, up - .032], {step: 1}); };
          riser(0);
          for (let i = 1; i < n; i++) { const x = go * i, z = up * i; g.mat('teakTrim'); g.box([x - go - .02, -w, z - .032], [x, w, z], {bevel: .006}); riser(i); g.mat('brass'); g.box([x - go - .021, -w + .05, z - .004], [x - go + .03, w - .05, z + .003], {}); }
          // Strings and rails follow the line of the nosings. Stairs of the crew: white steel, as H1528 shows (ways-rails.mjs).
          const slope = Math.atan2(H - up, L), D = Math.hypot(H - up, L), white = steel(r); g.mat(white ? 'steelWhite' : 'teakTrim');
          void slope; void D; for (const y of [-w - .03, w]) stringer(g, y, y + .03, {L, H, up}, white && (y < 0 ? -1 : 1));
          if (white) return steelRails(g, r, {L, H, up, w, f});
          for (const y of [-w + .01, w - .01]) { g.mat('teakTrim'); g.tube([[0, y, up + .9], [L, y, H + .9]], .028, 8, {caps: true}); g.mat('iron'); for (let i = 0; i <= Math.ceil(L / .9); i++) { const t = i / Math.ceil(L / .9), foot = t === 1 ? H : up * (Math.min(n - 2, Math.floor(t * (n - 1))) + 1); g.tube([[t * L, y, foot], [t * L, y, up + t * (H - up) + .9]], .013, 6); } }
        });
      }
    });
  }
}

// Doors, windows and lamps, each drawn once about the middle of the wall.
export function kinds(s) {
  const box = (g, x0, y0, z0, x1, y1, z1, bevel = .006) => g.box([x0, y0, z0], [x1, y1, z1], {bevel}), both = f => { for (const k of [-1, 1]) f(k); };
  const door = (id, label, W, frame, leaf, style) => s.kind('cabins/door-' + id, {label, material: leaf, evidence: 'Doors in photographs of Olympic; breadth first class and boat deck 2 ft 2 (door-breadths.mjs), elsewhere as drawn by hand on the plan, no measure', status: 'inferred', note: 'Pattern inferred for this place.'}, g => {
    g.step = 9; const H = 2.02, h = W / 2, F = .062, leaves = W > 1 ? 2 : 1; g.mat(frame);
    // First class: .075 to .08 in the salvaged wall (hw_60). In Fig. 111 no frame stands out: the post
    // of the wall (panels.mjs) goes right to the opening, so it lies .004 over this (with .001 the
    // two flickered through each other), and the head between the posts is narrow and all but flush.
    const own = style === 'first', J = own ? .075 : .055, up = own ? HEAD : J - .005, f = own ? .057 : F, bevel = own ? .002 : .006;
    // In that wall (hw_60) the post runs up to the top and the head stops square against it: a post of
    // the wall, not a frame, and so it stays. Every other frame is mitred (walk-2, 93).
    if (own) { both(k => { box(g, k > 0 ? h - .02 : -h - J, -f, 0, k > 0 ? h + J : -h + .02, f, H + up, bevel); }); box(g, -h + .02, -f, H - .02, h - .02, f, H + up, bevel); }
    else mitred(g, -h + .02, 0, h - .02, H - .02, J + .02, -f, f, {b: bevel, foot: true});
    // A steel door shuts over a sill. The leaf starts .02 up, and the deck falls away under a broad one, .016 to its
    // end in the fore hold: without a sill the light of the next room stood under it. It goes down into the deck.
    if (style === 'steel' || style.startsWith('strong')) box(g, -h + .02, -.03, -.04, h - .02, .03, .018, .003);
    // Double locks: two hasps over the keyholes, each with a padlock in a staple on the frame, as in
    // the strong rooms of a British liner (The Railway Conductor, September 1912, p. 650).
    const lock = style === 'strong' ? 1 : style === 'strong-in' ? -1 : 0, HASP = [.66, 1.3], Y = (u, v) => lock > 0 ? [u, v] : [-v, -u];
    if (lock) for (const z of HASP) { const [y0, y1] = Y(.022, .046), [u0, u1] = Y(.032, .058), y = lock * .045; g.mat('store/iron-japanned'); box(g, h - .034, y0, z - .012, h - .018, y1, z + .012, .002); g.tube([[h - .070, y, z - .032], [h - .070, y, z - .004], [h - .055, y, z + .012], [h - .040, y, z - .004], [h - .040, y, z - .032]], .0055, 7); g.mat('store/brass-dull'); box(g, h - .086, u0, z - .092, h - .024, u1, z - .030, .006); g.mat(frame); }
    for (let i = 0; i < leaves; i++) {
      const a = -h + .02 + (W - .04) * i / leaves + .003, b = -h + .02 + (W - .04) * (i + 1) / leaves - .003, m = (a + b) / 2, t = .02; g.leaf([a, 0], [b, 0], leaves > 1 ? 'ab'[i] : style.endsWith('-left') ? 'b' /* its plate and knob are at a */ : style === 'glazed' || style.startsWith('flush') ? '' : 'a', () => { g.mat(leaf);
      if (lock) for (const z of HASP) { const [y0, y1] = Y(t, t + .006), [k0, k1] = Y(t, t + .012); g.mat('store/iron-japanned'); box(g, b - .15, y0, z - .018, b - .001, y1, z + .018, .002); box(g, b - .20, y0, z - .035, b - .152, y1, z + .035, .002); box(g, b - .154, k0, z - .02, b - .144, k1, z + .02, .003); g.mat(leaf); }
      // The edges of a leaf lie in the shade of the frame. With its only points there the whole leaf came
      // out grey, and the rails on it, whose points stand free, white: two paints on one door (#3421).
      const face = z0 => both(k => g.fill([[a + .012, z0 + .012], [b - .012, z0 + .012], [b - .012, H - .034], [a + .012, H - .034]], ([s, v]) => [s, k * (t + .0006), v], {step: 1, flip: k > 0, cols: [a + .04, a + .12, b - .12, b - .04], rows: [.10, .76, 1.38, 1.92] /* clear of the rails and hasps too */}));
      if (style === 'steel' || lock) { box(g, a, -t, .02, b, t, H - .02, .01); face(.02); both(k => { for (const z of [.35, 1.0, 1.65]) box(g, a + .03, k > 0 ? t : -t - .012, z, b - .03, k > 0 ? t + .012 : -t, z + .05, .004); }); }
      else if (style.startsWith('flush')) {
        // White iron leaf of one plate. A dark plate for the hand, .58 by .13 with round
        // ends, and a brass knob on it: st0374, close by; st0393 and st0394 show the same
        // plate on the doors by funnel 4, one of them with a grille at the head. The after
        // one has a small opening with four upright bars instead, .25 by .18 (st0394).
        box(g, a, -t, .02, b, t, H - .02, .008);
        if (style.startsWith('flush-vent')) both(k => { const y = k > 0 ? [t, t + .006] : [-t - .006, -t]; g.mat('store/void'); box(g, m - .125, y[0], 1.542, m + .125, y[1], 1.740, .001); g.mat(leaf); for (let i = 1; i < 5; i++) box(g, m - .137 + i * .05, k > 0 ? t : -t - .014, 1.540, m - .113 + i * .05, k > 0 ? t + .014 : -t, 1.742, .002); });
        if (style.startsWith('flush-grille')) both(k => { const y = k > 0 ? [t, t + .006] : [-t - .006, -t]; g.mat('store/void'); box(g, a + .1, y[0], H - .52, b - .1, y[1], H - .14, .001); g.mat(leaf); for (let i = 0; i < 6; i++) box(g, a + .1, k > 0 ? t : -t - .016, H - .51 + i * .065, b - .1, k > 0 ? t + .016 : -t, H - .48 + i * .065, .002); });
        both(k => { const c = style.endsWith('-left') ? a + .09 : b - .09, r = .065, ring = [1, -1].flatMap(q => Array.from({length: 9}, (_, i) => { const n = Math.PI * i / 8; return [c + q * r * Math.cos(n), q > 0 ? 1.25 - r + r * Math.sin(n) : .67 + r - r * Math.sin(n)]; }));
          g.mat('iron'); g.fill(ring, ([u, v]) => [u, k * (t + .004), v], {step: 1, flip: k > 0}); g.mat('brass'); g.tube([[c, k * t, .96], [c, k * (t + .035), .96]], .009, 8); g.tube([[c, k * (t + .033), .96], [c, k * (t + .042), .96], [c, k * (t + .062), .96]], .024, 10, {caps: true}); });
      }
      else if (style === 'board') { box(g, a, -t, .01, b, t, H - .022); face(.01); both(k => { for (const z of [.18, 1.0, 1.75]) box(g, a + .02, k > 0 ? t : -t - .014, z, b - .02, k > 0 ? t + .014 : -t, z + .1, .004); }); }
      else if (style === 'first') {
        // Fig. 111, C-15: a smooth leaf, two fields in the thin raised moulding of the walls, the lock rail between them.
        box(g, a, -t, .01, b, t, H - .022);
        // The edges of the leaf lie in the shade of the frame: a face with points clear of them, or the whole leaf is grey.
        both(k => g.fill([[a + .004, .014], [b - .004, .014], [b - .004, H - .026], [a + .004, H - .026]], ([s, v]) => [s, k * (t + .0006), v], {step: 1, flip: k > 0, cols: [a + .03, a + .12, b - .12, b - .03], rows: [.15, 1, H - .15, H - .06]}));
        both(k => { const L = off => ([s, v]) => [-k * s, k * (t + off), v], [u, v] = [-k * (a + .11), -k * (b - .11)].sort((p, q) => p - q); for (const [lo, hi] of [[.16, .81], [1.04, 1.86]]) moulding(g, L, [-k, 0], [0, k], u, v, lo, hi, .014, {wide: .014, out: .005}); });
      }
      else {
        const st = .1, zs = [[.01, .2], [.86, .98], [H - .13, H - .022]]; box(g, a, -t, .01, a + st, t, H - .022); box(g, b - st, -t, .01, b, t, H - .022); for (const [u, v] of zs) box(g, a + st, -t, u, b - st, t, v);
        box(g, a + st, -.007, .2, b - st, .007, .86, .002); both(k => box(g, a + st + .05, k > 0 ? .005 : -.016, .25, b - st - .05, k > 0 ? .016 : -.005, .81, .009));
        if (style === 'glazed') { g.mat('glass'); g.quad([a + st, 0, .98], [b - a - 2 * st, 0, 0], [0, 0, H - 1.11], {step: 9}); g.mat(leaf); }
        else { box(g, a + st, -.007, .98, b - st, .007, H - .13, .002); both(k => box(g, a + st + .05, k > 0 ? .005 : -.016, 1.03, b - st - .05, k > 0 ? .016 : -.005, H - .18, .009)); }
      }
      g.mat('brass'); const x = leaves > 1 ? i ? a + .05 : b - .05 : b - .05; const gear = leaves < 2 && {panel: 'first', second: 'second', board: 'third'}[id]; if (gear) both(k => doorGear(g, gear, b, t, k)); else if (!style.startsWith('flush')) both(k => { g.tube([[x, k * t, .98], [x, k * (t + .03), .98], [x, k * (t + .055), .98]], u => u < .4 ? .008 : .022, 8, {caps: true}); box(g, x - .02, k > 0 ? t : -t - .004, .9, x + .02, k > 0 ? t + .004 : -t, 1.06, .001); }); }); void m;
    }
  });
  for (const [k, W] of [['', .76], ['-pair', 1.4]]) {
    door('panel' + k, 'White panelled door', W, ...PHOTO_WALLS ? ['store/enamel-white', 'store/enamel-white', 'first'] : ['steelWhite', 'steelWhite', 'panel']); door('second' + k, 'White panelled door, second class', W, 'steelWhite', 'steelWhite', 'panel'); door('board' + k, 'Boarded door', W, 'steelWhite', 'steelWhite', 'board'); door('oak' + k, 'Oak door', W, 'oak', 'oak', k ? 'glazed' : 'panel');
    door('steel' + k, 'Steel door', W, 'steelWhite', 'steelWhite', 'steel'); if (!k) for (const i of ['', '-in']) door('strong' + i, 'Steel door of the specie room, with two locks', W, 'steelWhite', 'steelWhite', 'strong' + i); if (!k) for (const l of ['', '-left']) { door('flush' + l, 'Iron door to the deck', W, 'white', 'white', 'flush' + l); door('flush-grille' + l, 'Iron door with a grille', W, 'white', 'white', 'flush-grille' + l); door('flush-vent' + l, 'Iron door with a small barred opening', W, 'white', 'white', 'flush-vent' + l); } door('weather' + k, 'Teak door to the deck', W, 'teakTrim', 'teakTrim', 'glazed');
  }
  // `-obscured`: out of a bathroom, closet or lavatory.
  for (const [k, W, bars] of [['', .8, 0], ['-obscured', .8, 0], ['-side', .8, 0], ['-side-obscured', .8, 0], ['-wide', 1.5, 1]]) s.kind('cabins/window' + k, {label: 'Window', material: 'teakTrim', evidence: 'Photographs of the promenade decks; size from plan and profile', status: 'photograph'}, g => {
    g.step = 9; const H = 1.19, h = W / 2, y = .03; g.mat('teakTrim');
    const D = .062; // past the rounded edges into the border on the wall, .05 to .066: at .045 daylight came through all round
    both(f => box(g, f > 0 ? h - .055 : -h, -D, 0, f > 0 ? h : -h + .055, D, H)); box(g, -h + .055, -D, 0, h - .055, D, .06); box(g, -h + .055, -D, H - .055, h - .055, D, H); box(g, -h + .05, -.02, H * .7, h - .05, .02, H * .7 + .035);
    for (let i = 1; i <= bars; i++) { const x = -h + W * i / (bars + 1); box(g, x - .025, -.03, .05, x + .025, .03, H - .05); }
    both(f => { if (f < 0 && k.startsWith('-side')) return; const q = f > 0 ? [.05, .066] : [-.066, -.05]; box(g, -h - .06, q[0], -.06, -h, q[1], H + .06); box(g, h, q[0], -.06, h + .06, q[1], H + .06); box(g, -h, q[0], H, h, q[1], H + .06); box(g, -h - .02, q[0], -.06, h + .02, q[1], 0); });
    pane(g, -h + .045, h - .045, .045, H - .045, 0, k.endsWith('-obscured') ? 'store/glass-obscured' : 'glass'); void y;
  });
  s.kind('cabins/lamp', {label: 'Ceiling lamp', material: 'brass', evidence: 'Small bowl fittings in photographs of Olympic passages', status: 'inferred'}, g => {
    g.mat('brass'); g.turn([[.05, -.055], [.11, -.045], [.125, -.012], [.13, 0]], 16); g.mat('bulkhead'); g.turn([[0, -.135], [.05, -.127], [.09, -.098], [.105, -.05]], 16);
  });
}

