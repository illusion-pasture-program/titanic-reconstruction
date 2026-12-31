// Which lamps hang on which box, where boxes may stand, the ways of each box,
// the emergency lamps, and when the baked water reaches a place. The cables
// themselves are laid by electrical-runs.mjs.
import fs from 'fs';
import {createHash} from 'node:crypto';
import {plan, rooms, deckZ, deckHalf, headAt, stripsAt, roomAt, DECKS} from '../../ship/plan.mjs';
import {exposed} from '../../ship/air.mjs';
import {lamps} from './electrical-lamps.mjs';
const R3 = v => +v.toFixed(3), P = (...a) => a.map(R3), T0 = 23 * 3600 + 40 * 60, FLOOD = new URL('../../../public/fresh/flood/', import.meta.url);
export const clock = t => t === Infinity ? '-' : (s => String(Math.floor(s / 3600) % 24).padStart(2, '0') + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0'))(T0 + t);

// ---- water
const H = JSON.parse(fs.readFileSync(new URL('flood.json', FLOOD), 'utf8'));
const raw = fs.readFileSync(new URL('flood.bin', FLOOD)), ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
const part = k => new Uint32Array(ab, H.at[k][0], H.at[k][1] / 4), cells = part('cells'), knots = part('knots'), cf = new Float32Array(ab, H.at.cells[0], H.at.cells[1] / 4);
const cols = new Map();
for (let c = 0; c < H.count; c++) { const k = cells[c * 8 + 2]; (cols.get(k) ?? cols.set(k, []).get(k)).push(c); }
export function wetAt(x, y, z, reach = 6) {
  const I = Math.floor((x - H.x0) / H.dx), J = Math.floor((y - H.y0) / H.dx);
  for (let r = 0; r <= reach; r++) {
    let best = Infinity, any = false;
    for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
      if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
      for (const c of cols.get((I + i) | (J + j) << 16) ?? []) {
        const lo = cf[c * 8], hi = cf[c * 8 + 1]; if (z < lo - .1 || z > hi + .1) continue; any = true;
        const a = cells[c * 8 + 3], b = c + 1 < H.count ? cells[c * 8 + 11] : knots.length / 2, need = Math.min(z, hi - .05) - lo;
        for (let k = a; k < b; k++) if ((knots[k * 2] >>> 16) / 1000 >= need) { best = Math.min(best, (knots[k * 2] & 65535) / 4); break; }
      }
    }
    if (any) return best;
  }
  return Infinity;
}

// ---- lamps
lamps.forEach((l, i) => { l.i = i; });
const isFire = l => /-fronts$|(^|\/)fire$/.test(l.part) || l.fire;
// Lamps the filler hung in the coal bunkers on G beside and between the boiler casings.
const isBunker = l => l.d === 'G' && !l.room && l.p[0] > 102.4 && l.p[0] < 200.3 && /^cabins/.test(l.part);
const bunker = lamps.filter(isBunker), elec = lamps.filter(l => !isFire(l) && !isBunker(l)), fires = lamps.filter(isFire).length;
const EDGE = [-20, 10.973, 28.346, 44.806, 64.6, 81.382, 102.413, 113.386, 131.674, 148.7, 166.7, 183.794, 200.254, 215.798, 230.2, 246, 300];
const NAME = ['aft of P', 'P-O', 'O-N', 'N-M', 'M-L', 'L-K', 'K-J', 'J-H', 'H-G', 'G-F', 'F-E', 'E-D', 'D-C', 'C-B', 'B-A', 'fore peak'];
const sec = x => EDGE.findIndex((e, i) => x >= e && x < EDGE[i + 1]);
const deckOf = l => ['tankTop', 'lowerOrlop', 'orlop'].includes(l.d) || /^machinery-(br|er|tr|el|tunn|boiler)/.test(l.part) ? 'low' : l.d ?? 'boat';

// ---- where a box may stand: by a wall, clear of doors; 2 in a passage, 1 in a room
const S = .25, X0 = -8, NX = 1080, NY = 124, Y0 = -15.5;
const xy = c => [X0 + (c % NX) * S, Y0 + Math.floor(c / NX) * S];
const grids = new Map();
// The table takes minutes, so it is kept in fresh/out, deck by deck, by what the plan says of that deck and not by the date of a file.
const SPOTS = new URL('../../out/electrical-spots.json', import.meta.url), spots = fs.existsSync(SPOTS) ? JSON.parse(fs.readFileSync(SPOTS, 'utf8')).decks ?? {} : {}, AIR = fs.readFileSync(new URL('../../ship/air.mjs', import.meta.url), 'utf8');
function shapeOf(d) {
  const up = DECKS[DECKS.indexOf(d) + 1], seen = []; for (let x = -7; x < 262; x += 2) for (let y = -15; y <= 15; y += 2) seen.push(roomAt(d, x, y)?.id ?? 0, stripsAt(d, x).length ? R3(deckHalf(d, x)) : 0);
  return createHash('sha1').update(JSON.stringify([plan.strips[d], plan.houses[d], plan.cuts.filter(c => c.deck === d || c.deck === up), rooms.filter(r => r.d === d).map(r => [r.id, r.ring]), plan.hull.profile, seen, AIR, find.toString()])).digest('hex');
}
function places(d) {
  if (grids.has(d)) return grids.get(d); const shape = shapeOf(d); if (spots[d]?.shape === shape) { grids.set(d, spots[d].list); return spots[d].list; }
  find(d); spots[d] = {shape, list: grids.get(d)}; const part = new URL(SPOTS.href + '.part'); fs.writeFileSync(part, JSON.stringify({decks: spots})); fs.renameSync(part, SPOTS); return grids.get(d);
}
function find(d) {
  const out = [], cuts = plan.cuts.filter(c => c.deck === d || c.deck === DECKS[DECKS.indexOf(d) + 1]);
  const doors = plan.houses[d].walls.filter(w => w.opening?.type === 'door').map(w => [(w.p[0] + w.q[0]) / 2, (w.p[1] + w.q[1]) / 2]);
  for (let c = 0; c < NX * NY; c++) {
    const [x, y] = xy(c); if (!stripsAt(d, x).length || Math.abs(y) > deckHalf(d, x) - .45) continue;
    if (cuts.some(k => x > k.a - .2 && x < k.b + .2 && y > k.lo - .2 && y < k.hi + .2)) continue;
    const id = roomAt(d, x, y)?.id ?? null, at = (a, b) => roomAt(d, x + a, y + b)?.id ?? null;
    if (![[.13, 0], [-.13, 0], [0, .13], [0, -.13]].every(([a, b]) => at(a, b) === id) || ![[.4, 0], [-.4, 0], [0, .4], [0, -.4]].some(([a, b]) => at(a, b) !== id)) continue;
    if (!id && exposed(d, x, y) || doors.some(q => Math.hypot(q[0] - x, q[1] - y) < .8)) continue;
    out.push({x, y, kind: id ? 1 : 2, room: id ?? 'passage'});
  }
  grids.set(d, out);
}

// ---- boxes: by deck, section and side; at most 13 ways of 8 lamps
const groups = new Map();
for (const l of elec) { const d = deckOf(l), s = sec(l.p[0]), k = `${d}|${s}|${l.p[1] >= 0 || d === 'low' && s >= 6 && s <= 11 ? 'p' : 's'}`; /* stokeholds: port only, plumbing has the starboard rise */ (groups.get(k) ?? groups.set(k, []).get(k)).push(l); }
for (const [k, g] of [...groups]) { const [d, s, side] = k.split('|'), o = `${d}|${s}|${side === 'p' ? 's' : 'p'}`; if (g.length < 14 && groups.has(o)) { groups.get(o).push(...g); groups.delete(k); } }
const boxes = [];
for (const [k, g] of groups) {
  const [d, s, side] = k.split('|'); g.sort((a, b) => a.p[0] - b.p[0]); const n = Math.ceil(g.length / 100);
  for (let i = 0; i < n; i++) {
    const b = {deck: d, s: +s, side, k: i, lamps: g.slice(Math.floor(i * g.length / n), Math.floor((i + 1) * g.length / n))};
    // Boxes for the holds and machinery stand on E deck in the alleyway above.
    b.at_deck = d === 'low' ? 'E' : d; b.id = `el/box/${d}-${NAME[b.s].replaceAll(' ', '')}-${side}${i || ''}`;
    b.near = [0, 1].map(q => b.lamps.reduce((a, l) => a + l.p[q], 0) / b.lamps.length); b.span = [EDGE[b.s] + .4, EDGE[b.s + 1] - .4]; boxes.push(b);
    // The gymnasium has windows outboard and no hollow overhead: its box hangs on the casing wall, where the cables come up.
    if (d === 'boat' && b.lamps.filter(l => roomAt(d, l.p[0], l.p[1])?.id === 'gymnasium').length > g.length / 2) { b.near = [b.near[0], -3.3]; b.more = Array.from({length: 40}, (_, q) => ({x: 143 + q * .25, y: -3.24, kind: 0, room: 'gymnasium'})); /* the table of places leaves out this strip beside the casing */ }
  }
}
const mid = id => { const r = rooms.find(q => q.id === id); const xs = r.ring.map(p => p[0]), ys = r.ring.map(p => p[1]); return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]; };
// Power and special consumers: [id, deck, x, y, side, amperes, by change-over switch from the emergency side too]
const EXTRA = [
  // The six fan rooms on F fed the stokeholds (board #128): two motors each.
  ['stoke-fans-1', 'F', ...mid('f-food-service-fan-room'), 'p', 160], ['stoke-fans-2', 'F', ...mid('f-ventilation-fan-room-aft-dining-compartment'), 'p', 260], ['stoke-fans-3', 'F', ...mid('f-ventilation-fan-room-forward-dining-compartment'), 's', 260],
  ['stoke-fans-4', 'F', ...mid('f-ventilation-fan-room-aft-bath-compartment'), 's', 260], ['stoke-fans-5', 'F', ...mid('f-ventilation-fan-room-swimming-compartment'), 'p', 260], ['stoke-fans-6', 'F', ...mid('f-third-no3-fan-room'), 's', 220],
  // 64 for people share what is left of 5,250 A: 60 A each.
  ['fans-C-fore', 'C', ...mid('c-fan-fore'), 'p', 180], ['fan-C-restaurant', 'C', ...mid('c-restaurant-fan'), 's', 120], ['fans-A-aft', 'A', ...mid('a-aft-fan-room-by-second-class-staircase'), 's', 240],
  ['fans-boat-aft', 'boat', ...mid('fan-flat'), 's', 120], ['fans-boat-fore', 'boat', ...mid('fan-forward'), 'p', 240],
  ['roof-fans-1', 'boat', 183, 3, 'p', 420], ['roof-fans-2', 'A', 142, 8, 'p', 480] /* the boat deck has only public rooms and open deck there */, ['roof-fans-3', 'boat', 124, -3.5, 's', 600], ['roof-fans-4', 'boat', 104.5, -3, 's', 360], ['roof-fans-5', 'boat', 80, -3, 's', 420],
  ['wireless', 'boat', ...mid('boat-silent'), 'p', 70, 1], ['exchange', 'C', ...mid('c-telephone'), 'p', 5], ['master-clocks', 'boat', ...mid('boat-chart'), 's', 2, 1],
  ['bridge', 'boat', 193.75, 0, 's', 40, 1], // on the after wall of the wheelhouse, as bridge asks (#387)
].map(([n, d, x, y, side, amps, em]) => ({id: 'el/box/' + n, power: true, amps, emOnly: em, deck: d, at_deck: d, s: sec(x), side, lamps: [], near: [x, y], span: [x - 9, x + 9]}));
const live = [...boxes, ...EXTRA];

// ---- circuits: at most 8 lamps, one kind of use
let nway = 0;
const use = l => l.room ? /entrance|saloon|dining|lounge|smok|palm|reading|library|restaurant|cafe|gym|stair/.test(l.room) ? 'public' : 'rooms' : 'passage';
for (const b of live) {
  b.ways = [];
  for (const u of ['public', 'passage', 'rooms']) { const g = b.lamps.filter(l => use(l) === u).sort((p, q) => p.p[0] - q.p[0]); for (let i = 0; i < g.length; i += 8) b.ways.push({use: u, lamps: g.slice(i, i + 8)}); }
  nway += b.ways.length;
  for (const w of b.ways) w.wet = Math.min(...w.lamps.map(l => wetAt(l.p[0], l.p[1], Math.min(l.p[2], (l.d ? deckZ(l.d, l.p[0]) : l.p[2]) + 1.4))));
}
// Emergency lamps: passages, stairs, public rooms and machinery, about one in twenty.
const em = []; for (const l of elec) { const pass = use(l) !== 'rooms' || deckOf(l) === 'low'; if (pass && !em.some(e => e.d === l.d && Math.hypot(e.p[0] - l.p[0], e.p[1] - l.p[1]) < (l.d === 'boat' ? 8 : 13))) { l.em = true; em.push(l); } }

export {places, bunker, elec, fires, boxes, live, NAME, em, nway, sec, deckOf, P, plan, deckZ, use, roomAt, headAt, lamps};
if (process.argv[2] === 'sum') {
  console.log('electric lamps', elec.length, 'fires', fires, 'boxes', boxes.length, 'with power', live.length, 'ways', nway, 'emergency', em.length);
  for (const b of live) console.log(b.id.slice(7).padEnd(20), String(b.lamps.length).padStart(4), 'w', b.ways.length, b.near.map(v => v.toFixed(1)).join());
}
