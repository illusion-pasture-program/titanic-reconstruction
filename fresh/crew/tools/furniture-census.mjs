// Every movable or fixed piece the plan data puts in the ship, room by room,
// with checks: does it stand clear of doors, of walls and of its neighbours?
// Adds the table for `damage`: weight, how it is held, whether it floats, how
// it stood at 23:40. Writes runs/furniture.json.
//   node fresh/crew/tools/furniture-census.mjs
// It reads the plan data, so run it again when decks or rooms move (#184).
import {readFileSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {rooms, roomOf, plan, inside, deckZ, raisedAt} from '../../ship/plan.mjs';
import {classAt} from '../../ship/air.mjs';

const at = u => new URL(u, import.meta.url), r3 = v => +v.toFixed(3);
const PIECES = JSON.parse(readFileSync(at('./furniture-pieces.json'), 'utf8'));
const KIND = {}; for (const [name, p] of Object.entries(PIECES.pieces)) for (const k of p.symbols) KIND[k] = name;
const FIX = new Set(PIECES.notFurniture);

// --- which class a room belongs to -------------------------------------------
const classOf = r => {
  const p = `${r.purpose} ${r.name}`;
  if (/second.class/i.test(p)) return 'second'; if (/third.class/i.test(p)) return 'third';
  if (/crew|seam|firem|trimm|greas|steward|stoker|cook|waiter|staff|engineer|leading|officer|captain|pilot|baker|butcher|postal|mail clerk|musician|band|marconi|nurse|matron|attendant|scull|plate|barber|printer|electric|petty|quarterm/i.test(p)) return 'crew';
  if (/first.class|parlour|private/i.test(p)) return 'first';
  return classAt(r.d, r.mid[0]);
};
const cabin = r => /stateroom|cabin|sleeping|quarters|berth|suite|bedroom|room for/i.test(`${r.purpose} ${r.name}`);
const BERTHS = {bed: 1, bedstead: 1, berth: 1, singleRack: 1, sofaBerth: 1, cot: 2, steerage: 2, bunk: 2};

// --- shapes -------------------------------------------------------------------
const corners = (i, grow = 0) => { const c = Math.cos(i.angle ?? 0), s = Math.sin(i.angle ?? 0), l = (i.length ?? i.w ?? .5) / 2 + grow, b = (i.breadth ?? i.h ?? .5) / 2 + grow; return [[l, b], [-l, b], [-l, -b], [l, -b]].map(([u, v]) => [i.x + u * c - v * s, i.y + u * s + v * c]); };
// Depth by which two boxes overlap, 0 if they do not (separating axes).
function overlap(A, B) {
  let least = Infinity;
  for (const R of [A, B]) for (const k of [0, 1]) {
    const e = [R[k + 1][0] - R[k][0], R[k + 1][1] - R[k][1]], l = Math.hypot(...e) || 1, n = [-e[1] / l, e[0] / l], f = P => { const v = P.map(p => p[0] * n[0] + p[1] * n[1]); return [Math.min(...v), Math.max(...v)]; };
    const [a, b] = f(A), [c, d] = f(B), o = Math.min(b, d) - Math.max(a, c); if (o <= 0) return 0; least = Math.min(least, o);
  }
  return least;
}

const SEAT = PIECES.seats, TABLE = PIECES.tables;
const out = [], total = {}, faults = {door: [], wall: [], pair: [], away: [], noSeats: []}, berths = {};
for (const {id} of rooms) {
  const r = roomOf(id), items = plan.houses[r.d].items.filter(i => i.parent === id || !rooms.some(q => q.id === i.parent) && inside(r.ring, i.x, i.y)); if (!items.length) continue;
  const c = classOf(r), n = {}; let places = 0;
  for (const i of items) {
    n[i.kind] = (n[i.kind] ?? 0) + 1; places += BERTHS[i.kind] ?? 0;
    const t = (total[i.kind] ??= {all: 0, first: 0, second: 0, third: 0, crew: 0}); t.all++; t[c]++;
    if (FIX.has(i.kind)) continue;
    const box = corners(i), where = {room: id, kind: i.kind, at: [r3(i.x), r3(i.y), r3(deckZ(r.d, i.x) + raisedAt(r.d, i.x, i.y))]};
    // How far the piece comes out past the line of the walls.
    const past = Math.max(0, ...box.filter(p => !inside(r.ring, ...p)).map(p => Math.min(...r.ring.map((a, k) => { const b = r.ring[(k + 1) % r.ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l / l)); return Math.hypot(p[0] - a[0] - u * (b[0] - a[0]), p[1] - a[1] - u * (b[1] - a[1])); }))));
    if (past > .06) faults.wall.push({...where, past: r3(past)});
    // A strip .6 m deep inside each door, as wide as the door less .1.
    for (const w of r.walls) for (const o of w.openings) if (o.type === 'door' && o.b - o.a > .45) {
      const e = [(w.q[0] - w.p[0]) / w.length, (w.q[1] - w.p[1]) / w.length], m = (o.a + o.b) / 2, N = [-e[1], e[0]], strip = {x: w.p[0] + e[0] * m + N[0] * .35, y: w.p[1] + e[1] * m + N[1] * .35, length: o.b - o.a - .1, breadth: .6, angle: Math.atan2(e[1], e[0])};
      const d = overlap(box, corners(strip)); if (d > .12) faults.door.push({...where, into: r3(d), door: [r3(strip.x), r3(strip.y)], wide: r3(o.b - o.a)});
    }
  }
  const real = items.filter(i => !FIX.has(i.kind));
  for (let a = 0; a < real.length; a++) for (let b = a + 1; b < real.length; b++) {
    const p = real[a], q = real[b]; if (SEAT.includes(p.kind) && TABLE.includes(q.kind) || SEAT.includes(q.kind) && TABLE.includes(p.kind)) continue;
    if (Math.abs(p.x - q.x) > 4 || Math.abs(p.y - q.y) > 4) continue;
    const d = overlap(corners(p), corners(q)); if (d > .08) faults.pair.push({room: id, a: p.kind, b: q.kind, at: [r3((p.x + q.x) / 2), r3((p.y + q.y) / 2)], by: r3(d)});
  }
  // Chairs face +x of their own frame. One that turns its back on the nearest table within reach is suspect.
  const tables = real.filter(i => TABLE.includes(i.kind));
  if (!PIECES.noFacing.includes(id)) for (const s of real.filter(i => PIECES.chairs.includes(i.kind))) {
    let best = null; for (const t of tables) { const C = Math.cos(t.angle ?? 0), S = Math.sin(t.angle ?? 0), dx = s.x - t.x, dy = s.y - t.y, u = dx * C + dy * S, v = dy * C - dx * S, U = Math.max(-(t.length ?? .6) / 2, Math.min((t.length ?? .6) / 2, u)), V = Math.max(-(t.breadth ?? .6) / 2, Math.min((t.breadth ?? .6) / 2, v)), d = Math.hypot(u - U, v - V), p = [t.x + U * C - V * S, t.y + U * S + V * C]; if (!best || d < best.d) best = {d, p}; }
    if (best && best.d > .02 && best.d < .6) { const l = Math.hypot(best.p[0] - s.x, best.p[1] - s.y) || 1, k = ((best.p[0] - s.x) * Math.cos(s.angle ?? 0) + (best.p[1] - s.y) * Math.sin(s.angle ?? 0)) / l; if (k < -.3) faults.away.push({room: id, kind: s.kind, at: [r3(s.x), r3(s.y)]}); }
  }
  const seats = real.filter(i => SEAT.includes(i.kind)).length;
  if (/mess|dining|saloon/i.test(r.name) && tables.length && !seats) faults.noSeats.push({room: id, name: r.name, tables: tables.length});
  if (places) { const b = (berths[c] ??= {rooms: 0, places: 0, kinds: {}}); b.rooms++; b.places += places; for (const k in n) if (BERTHS[k]) b.kinds[k] = (b.kinds[k] ?? 0) + n[k]; }
  out.push({id, d: r.d, class: c, cabin: cabin(r) && places > 0, name: r.name, berths: places || undefined, set: PIECES.sets[id] ?? (places ? {first: 'firstCabin', second: 'secondCabin', third: 'thirdCabin', crew: r.d === 'boat' ? 'officer' : 'crewRoom'}[c] : undefined), items: n});
}
const list = [...new Set(Object.values(plan.houses).flatMap(h => h.items.map(i => i.kind)))];
const pieces = Object.fromEntries(Object.entries(PIECES.pieces).map(([k, p]) => [k, {...p, places: p.symbols.reduce((s, q) => s + (total[q]?.all ?? 0), 0)}]));
const missing = list.filter(k => !KIND[k] && !FIX.has(k));
const cabins = out.filter(r => r.cabin), without = (c, kinds) => cabins.filter(r => r.class === c && !kinds.some(k => r.items[k])).length;
const checks = {
  pieces: Object.values(total).reduce((s, t) => s + t.all, 0), symbolsWithoutAnEntry: missing, berths,
  firstCabins: cabins.filter(r => r.class === 'first').length, firstWithoutChair: without('first', PIECES.chairs), firstWithoutSofa: without('first', ['settee', 'sofa', 'suiteSofa', 'suiteBench', 'silk', 'sofaBerth']), firstWithoutMirrorTable: without('first', ['toiletTable', 'salonStand']), firstWithoutTable: without('first', TABLE), firstWithoutWardrobe: without('first', ['wardrobe']), firstWithDesk: cabins.filter(r => r.class === 'first' && (r.items.desk || r.items.writing)).length,
  secondCabins: cabins.filter(r => r.class === 'second').length, secondWithoutSofa: without('second', ['settee', 'sofa', 'sofaBerth', 'silk']), secondWithoutWardrobe: without('second', ['wardrobe']), secondWithoutWash: without('second', ['wash']),
  thirdCabins: cabins.filter(r => r.class === 'third').length, thirdWithoutWash: without('third', ['wash']), thirdWithoutSeat: without('third', SEAT),
  crewRooms: cabins.filter(r => r.class === 'crew').length, crewWithoutSeat: without('crew', SEAT),
  faults: Object.fromEntries(Object.entries(faults).map(([k, v]) => [k, v.length])),
};
writeFileSync(at('../runs/furniture.json'), JSON.stringify({role: 'furniture', about: PIECES.about, checks, pieces, places: total, night: PIECES.night, faults, rooms: out}).replaceAll('},{"', '},\n{"').replaceAll('},"', '},\n"') + '\n');
console.log(JSON.stringify(checks, null, 1));
