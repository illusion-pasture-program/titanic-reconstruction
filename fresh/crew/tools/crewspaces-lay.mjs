// Walls, doors, rooms and berths to correct in crew and third-class spaces.
//   node fresh/crew/tools/crewspaces-lay.mjs   writes fresh/crew/runs/crewspaces.json
// Places are model metres, read on the class plans (Shipbuilder 1911, Plates IV
// and V) laid over data/ship.json, and on Paul Lee's Titanic plans. Heights come
// from the plan data, so run this again when a deck moves.
import {writeFileSync} from './runs-lock.mjs';
import {plan, deckZ, headAt} from '../../ship/plan.mjs';

const r3 = v => +v.toFixed(3);
const inside = (ring, x, y) => { let q = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a[1] > y) !== (b[1] > y) && x < a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])) q = !q; } return q; };
const area = ring => Math.abs(ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
const roomAt = (d, x, y) => plan.houses[d].rooms.filter(r => inside(r.ring, x, y)).sort((a, b) => area(a.ring) - area(b.ring))[0];
const SLEEPS = {steerage: 2, cot: 2, bunk: 2, berth: 1, bed: 1, singleRack: 1, sofaBerth: 1};
const berths = (d, r) => plan.houses[d].items.filter(i => i.parent === r.id).reduce((s, i) => s + (SLEEPS[i.kind] ?? 0), 0);

// d, x0, y0, x1, y1, what, status
const walls = [
  ['E', 35.459, 2.94, 42.418, 2.94, 'Working passage: after second-class stair and lobby', 'sister'],
  ['E', 48.371, 2.94, 49.228, 2.94, 'Working passage: locker front', 'sister'],
  ['E', 53.016, 2.94, 53.742, 2.94, 'Working passage: locker front', 'sister'],
  ['E', 55.783, 3.05, 66.751, 3.05, 'Working passage: forward second-class entrance and stair', 'sister'],
  ['E', 71.684, 3.1, 73.326, 3.1, 'Working passage: store by the turbine casing', 'sister'],
  ['E', 80.537, 3.057, 81.382, 3.057, 'Working passage: turbine casing to bulkhead L', 'sister'],
  ['E', 123.66, 3.118, 125.59, 3.118, 'Working passage: drying room and locker', 'sister'],
  ['E', 158.61, 3.06, 169.065, 3.06, 'Working passage: grand staircase and lifts', 'sister'],
  ['E', 204.8, -6.6, 204.8, -3.05, 'Forward end of the first-class alleyway, steel', 'sister'],
].map(([d, x0, y0, x1, y1, what, status]) => ({d, a: [x0, y0], b: [x1, y1], z: [r3(deckZ(d, x0)), r3(headAt(d, x0))], length: r3(Math.hypot(x1 - x0, y1 - y0)), what, status}));

// d, x, y, width, along, kind, opens to, what
const doors = [
  ['E', 40.7, 2.94, .9, 'x', 'steel', 'passage', 'Emergency door, after second-class stair'],
  ['E', 57.6, 3.05, 1.5, 'x', 'steel pair', 'passage', 'Emergency door, forward second-class stair'],
  ['E', 64.1, 3.05, .76, 'x', 'steel', 'passage', 'By bulkhead M'],
  ['E', 72.6, 3.1, .76, 'x', 'steel', 'passage', 'Store by the turbine casing'],
  ['E', 108.695, 3.118, .76, 'x', 'steel', 'passage', 'Boiler casing 3, after'],
  ['E', 118.628, 3.118, .76, 'x', 'steel', 'passage', 'Boiler casing 3, forward'],
  ['E', 123.9, 3.118, .76, 'x', 'steel', 'passage', 'Drying room'],
  ['E', 137.6, 3.088, .76, 'x', 'steel', 'passage', 'Lavatory by casing 2'],
  ['E', 143.125, 3.088, .76, 'x', 'steel', 'passage', 'Boiler casing 2, after'],
  ['E', 153.64, 3.088, .76, 'x', 'steel', 'passage', 'Boiler casing 2, forward'],
  ['E', 159.1, 3.06, .9, 'x', 'steel', 'passage', 'Emergency door, grand staircase'],
  ['E', 178.61, 3.033, .76, 'x', 'steel', 'passage', 'Boiler casing 1, after'],
  ['E', 188.567, 3.033, .76, 'x', 'steel', 'passage', 'Boiler casing 1, forward'],
  ['E', 192.8, 3.033, .76, 'x', 'steel', 'passage', 'Drying room'],
  ['E', 197.6, 3.05, .76, 'x', 'steel', 'passage', 'Linen locker'],
  ['E', 204.8, -4.1, .76, 'y', 'steel', 'unresolved', 'Beside the pantry'],
  ['E', 204.8, -5.8, .9, 'y', 'steel', 'unresolved', 'Iron door of the first-class alleyway (Boxhall)'],
].map(([d, x, y, width, along, kind, opens, what]) => ({d, at: [x, y, r3(deckZ(d, x))], width, along, kind, opens, what, status: 'sister', widthStatus: 'inferred'}));

// Landings of the two firemen's spirals: clear floor .9 m behind each.
const landings = ['G', 'F', 'E', 'D'].flatMap(d => [1, -1].map(s => ({d, box: [229.08, r3(s * 1.88 - .66), r3(deckZ(d, 230.6)), 232.9, r3(s * 1.88 + .66), r3(deckZ(d, 230.6) + 2)], status: 'sister'})));

// Berths on the plan against berths in the model: d, x, y, on the plan
const counts = [
  ['D', 2.6, 3, 6], ['D', 2.6, -3, 6], ['D', 6.1, 4.7, 6], ['D', 6.1, -4.7, 6],
  ['E', 201, 6.8, 6], ['E', 110.4, 11, 8],
  ['F', 17.1, 5, 4], ['F', 19, 5.3, 4], ['F', 27, 8, 4], ['F', 14.5, -4.3, 3], ['F', 19, -5, 5], ['F', 27, -7.5, 4],
  ['F', 184.8, 4.3, 6], ['F', 195, 11, 10], ['F', 195, -11.5, 10], ['F', 199, -11, 4], ['F', 211, -5, 6], ['F', 218.8, -5.5, 6],
].map(([d, x, y, want]) => { const r = roomAt(d, x, y); return {d, room: r?.id ?? null, at: [x, y], plan: want, model: r ? berths(d, r) : null, status: 'sister'}; });

// d, x0, x1, y0, y1, what, status, source
const rooms = [
  ['G', 6.858, 10.973, -2.8, 2.8, 'Blanket store (two six-berth rooms on Olympic)', 'inferred', 'Lee G; Plate V'],
  ['F', 102.413, 106.75, -11.1, -7.2, 'Dog kennels', 'inferred', 'Lee F'],
  ['G', 200.3, 208, 3, 12.1, 'Third class 251 to 260: ten rooms on Lee, seven in the report and the model', 'inferred', 'Lee G; BR'],
].map(([d, x0, x1, y0, y1, what, status, source]) => ({d, box: [x0, y0, x1, y1], what, status, source}));

// Who slept where. n = places; by the plan named in src.
const sleep = [
  ['D', 'fwd of B', 'Firemen, two watches', 108, 'BR; Plate IV; Lee'],
  ['E', 'fwd of B', 'Trimmers, three watches', 72, 'BR; Lee'],
  ['F', 'fwd of B', 'Firemen, third watch', 53, 'BR; Plate V; Lee'],
  ['F', 'fwd of B', 'Greasers, starboard room', 4, 'Plate V; Lee (lead greasers)'],
  ['G', 'fwd of B', 'Leading firemen', 15, 'BR; Plate V; Lee'],
  ['G', 'fwd of B', 'Greasers', 30, 'BR; Plate V; Lee'],
  ['E', 'B to C port', 'Seamen', 44, 'BR; Plate IV; Lee'],
  ['E', 'x 187 to 194 port', 'Quartermasters 6, carpenter and joiner 2, boatswain and mate 2', 10, 'Plate IV; Lee'],
  ['E', 'x 175 to 179 port', 'Plate washers 10, scullions 10', 20, 'Lee; Plate IV has 20 plate washers'],
  ['E', 'x 168 to 175 port', 'Second-class stewards', 42, 'Plate IV; Lee'],
  ['E', 'x 164 to 168 port', 'Second-class stewards', 20, 'Lee; 16 on Plate IV'],
  ['E', 'x 160 to 164 port', 'Second-class bedroom and other stewards', 22, 'Lee; 20 on Plate IV'],
  ['E', 'x 148 to 155 port', 'Saloon waiters', 38, 'Plate IV; Lee'],
  ['E', 'x 140 to 148 port', 'Saloon waiters', 40, 'Lee; 38 on Plate IV'],
  ['E', 'x 135 to 140 port', 'Saloon waiters', 22, 'Lee; 28 on Plate IV'],
  ['E', 'x 128 to 132 port', 'Bath, pantry, boots, bugler, gymnasium', 20, 'Lee; Plate IV'],
  ['E', 'x 123 to 128 port', 'First-class bedroom stewards', 26, 'Lee; 24 on Plate IV'],
  ['E', 'x 120 to 123 port', 'First-class cooks', 12, 'Plate IV; Lee'],
  ['E', 'x 106 to 112 port', 'Superior stewards 12, bar keeper and storekeepers 7, smoke room 1', 20, 'Lee'],
  ['E', 'x 59 to 81 port', 'Restaurant staff, all rooms', 68, 'Lee; count of the names on the plan, about'],
  ['F', 'L to K', 'Engineers, electricians, boiler makers', 32, 'berths in the model; Lee names the ranks'],
  ['F', 'K to J port', 'Third-class stewards', 38, 'Lee; 34 on Plate V'],
  ['F', 'K to J port', 'Bakers', 14, 'Lee; Plate V'],
  ['F', 'G to F port', 'Third-class stewards', 42, 'Plate V; Lee'],
  ['F', 'G to F port', 'Cooks, interpreter and others', 14, 'Lee'],
  ['F', 'D to C', 'Mail clerks', 2, 'Plate V; Lee'],
  ['G', 'C to B', 'Third class, 26 rooms', 106, 'BR'],
  ['G', 'D to C', 'Third class, 7 rooms', 34, 'BR'],
  ['G', 'P to N', 'Third class, 60 rooms', 186, 'BR'],
  ['D', 'aft', 'Third class', 50, 'Table VI; Plate IV'],
].map(([d, place, who, n, src]) => ({d, place, who, places: n, src}));

const out = {role: 'crewspaces', about: 'Not pipes: walls, doors, rooms and berths to correct. Read by architect, openings and cabins.', walls, doors, landings, rooms, counts, sleep,
  sums: {wallMetres: r3(walls.reduce((s, w) => s + w.length, 0)), doors: doors.length, berthsShort: counts.reduce((s, c) => s + (c.plan - c.model), 0)}};
writeFileSync(new URL('../runs/crewspaces.json', import.meta.url), JSON.stringify(out, null, 1));
console.log(out.sums); console.log(counts.map(c => `${c.d} ${c.room} plan ${c.plan} model ${c.model}`).join('\n'));
