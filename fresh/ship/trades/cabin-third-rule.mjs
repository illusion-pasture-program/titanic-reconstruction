// What stands in the cabins of third class and in the rooms of the crew, and where. No list
// of rooms: all of it follows from the plan by the rule below.
//
// Berths and basins of third class are drawn on Plates IV and V, but for 22 cabins, and stay
// where they are drawn: a piece moves from there only as far as walls, the door and a way of
// .60 m ask. For most rooms of the crew the plates give the number of men and no berths: their
// places are inferred. What the plates do not draw is added after the sale list of Olympic,
// 1935, by the number and the rating of those who slept there. cabin-third.mjs draws it.
//
// The answers are kept in crew/runs/cabins-third.json; after a change here or in the plan
//   node fresh/crew/tools/cabins-third.mjs
import {createHash} from 'node:crypto';
import {existsSync, readFileSync} from 'node:fs';
import {CHAIN, deckZ, inside, itemsIn, roomOf, rooms} from '../plan.mjs';
import {openings} from '../lights-inside.mjs';
import {shape} from './lower-kit.mjs';
import {CREW_ROOMS} from './lower-crew.mjs';
import {THIRD_ROOMS} from './lower-third.mjs';
import {permanentThird} from './cabin-second-rule.mjs';
import {SKIRT_OUT, gap, lives, meet, outline, places, room, served, walk} from './cabin-fit.mjs';

// --- which rooms -------------------------------------------------------------------
const text = r => `${r.purpose ?? ''} ${r.name}`, BED = /^(cot|steerage|bunk|berth|bed)$/;
const made = id => THIRD_ROOMS[id] || CREW_ROOMS[id];
const SLEEPS = /sleeping|quarters|accommodation|cabin/i, THEIRS = /crew|seam|firem|trimm|greas|steward|cook|waiter|staff|engineer|officer|captain|pilot|boatswain|carpenter|chef|master-at-arms|purser|surgeon|storemen|wireless|deck hands|restaurant manager/i;
export function sortOf(r) {
  if (made(r.id)) return null;
  if (permanentThird(r) || /third.class.*(stateroom|cabin|berth)/i.test(r.purpose ?? '')) return itemsIn(r.id).some(i => BED.test(i.kind)) ? 'third' : null;
  if (/(first|second|third).class (stateroom|cabin)|hospital|isolation/i.test(r.purpose ?? '') || !SLEEPS.test(r.purpose ?? '') || !THEIRS.test(text(r))) return null;
  const kinds = itemsIn(r.id).map(i => i.kind); if (!kinds.some(k => BED.test(k))) return null;
  // Iron berths make a room of the men; the others are cabins of officers, engineers and the like.
  return kinds.includes('steerage') ? 'men' : 'single';
}
const by = k => rooms.filter(r => sortOf(r) === k).map(r => r.id);
export const THIRD = by('third'), MEN = by('men'), SINGLE = by('single'), CABINS = [...THIRD, ...MEN, ...SINGLE];
export const men = id => itemsIn(id).reduce((s, i) => s + (/^(steerage|cot|bunk)$/.test(i.kind) ? 2 : /^(berth|bed|singleRack)$/.test(i.kind) ? 1 : 0), 0);
export function ratingOf(id) {
  const t = text(roomOf(id)) + ' ' + id;
  return /boatswain|carpenter/i.test(t) ? 'petty' : /seam|quartermaster|look/i.test(t) ? 'deck' : /firem|trimm|greas|watch/i.test(t) ? 'engine' : 'steward';
}
// A number that belongs to a room and never changes: what only some rooms have, some get by it.
export const lot = (id, n, salt = '') => parseInt(createHash('sha1').update(id + salt).digest('hex').slice(0, 7), 16) % n;

// --- pieces ------------------------------------------------------------------------
const PAIR = {name: 'berths', l: 1.836, d: .630, top: 1.56, hands: [1, -1], step: .05, over: ['port']}, BASIN = {name: 'basin', l: .58, d: .385, top: 1.62, step: .05};
const FLAP = {name: 'flap', l: .56, d: .31, top: .75, step: .1, reach: .3}, LADDER = {name: 'ladder', l: .36, d: .26, top: 1.16, step: .1, aside: true};
const FORM = {name: 'form', l: 1.24, d: .26, top: .45, step: .1, aside: true}, SHORT = {...FORM, l: .92};
const LOCK = [{name: 'lockers', cols: 1, l: .572, d: .425, top: 1.84, step: .1}, {name: 'lockers', cols: 2, l: 1.116, d: .425, top: 1.84, step: .1}];
const CHEST = {name: 'chest', l: 1.10, d: .485, top: .85, step: .1}, CHAIR = {name: 'chair', l: .48, d: .53, top: .92, step: .1, aside: true};
const middle = P => [0, 1].map(k => P.reduce((s, p) => s + p[k], 0) / P.length);
const boxAt = (x, y, a, l, b) => { const c = Math.cos(a), s = Math.sin(a); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [x + c * u * l / 2 - s * v * b / 2, y + s * u * l / 2 + c * v * b / 2]); };
// Something that stands free: not along a wall, but at x, y and turned by a.
const stand = (piece, x, y, a) => ({name: piece.name, piece: {...piece, aside: true}, x, y, a, poly: boxAt(x, y, a, piece.l, piece.d), foot: 0, top: piece.top});
const clash = (a, b, eps = .003) => a.foot < b.top && b.foot < a.top && meet(a.poly, b.poly, eps);

// The room as shape() of lower-kit.mjs has it. Where the ship's side is drawn in several nearly
// straight lengths, their inner lines meet nowhere near the corner between them: there the
// corner of the plan is taken, moved inwards as far as the two lengths are.
const sound = new Map();
export function roomShape(id) {
  if (sound.has(id)) return sound.get(id);
  const S = shape(id), n = S.edges.length, off = !S.ring.every((p, i) => Math.hypot(p[0] - S.r.ring[i][0], p[1] - S.r.ring[i][1]) < 1.2); let out = S;
  if (off) {
    const foot = (b, p) => { const t = (p[0] - b.o[0]) * b.e[0] + (p[1] - b.o[1]) * b.e[1]; return [b.o[0] + b.e[0] * t, b.o[1] + b.e[1] * t]; };
    const corner = (a, b, p) => { const d = a.e[0] * b.e[1] - a.e[1] * b.e[0]; if (Math.abs(d) < .3) { const u = foot(a, p), v = foot(b, p); return [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2]; } const w = [b.o[0] - a.o[0], b.o[1] - a.o[1]], t = (w[0] * b.e[1] - w[1] * b.e[0]) / d; return [a.o[0] + a.e[0] * t, a.o[1] + a.e[1] * t]; };
    // A room across the whole bow has both sides, and its foremost wall counts as side too.
    const edges = S.edges.map(b => { const {p, q, length: l} = b.w, e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], m = [-e[1], e[0]], v = b.side ? .30 : .05; return {...b, e, n: m, o: [p[0] + m[0] * v, p[1] + m[1] * v]}; }), ring = edges.map((b, i) => corner(edges[(i + n - 1) % n], b, b.w.p));
    edges.forEach((b, i) => {
      b.p = ring[i]; b.q = ring[(i + 1) % n]; b.l = Math.hypot(b.q[0] - b.p[0], b.q[1] - b.p[1]); b.e = [(b.q[0] - b.p[0]) / b.l, (b.q[1] - b.p[1]) / b.l]; b.n = [-b.e[1], b.e[0]];
      const lead = (b.p[0] - b.w.p[0]) * b.e[0] + (b.p[1] - b.w.p[1]) * b.e[1];
      b.at = (s, z, o = 0) => { const x = b.q[0] - b.e[0] * s + b.n[0] * o, y = b.q[1] - b.e[1] * s + b.n[1] * o; return [x, y, S.floor(x) + z]; };
      b.holes = b.side ? openings(S.r.d, b.q, b.p, b.n, S.floor, {hi: S.steel - .17}).map(o => ({...o, port: o.light})) : b.w.openings.map(o => ({a: b.l - (o.b - lead), b: b.l - (o.a - lead), lo: o.lo, hi: o.hi}));
    });
    out = {...S, id: id + '~', ring, edges};
  }
  sound.set(id, out); return out;
}

// --- third class ---------------------------------------------------------------------
// Every berth and basin at the place nearest to its own on the plan with which one can live.
function nearest(R, items, pieces, levels) {
  const lists = items.map((i, k) => {
    const p = pieces[k], bed = p.name === 'berths';
    return places(R, p).map(c => { const [x, y] = middle(c.poly), far = Math.hypot(x - i.x, y - i.y), along = Math.abs(Math.cos(i.angle) * c.b.e[0] + Math.sin(i.angle) * c.b.e[1]);
      // Berths lie as drawn; a basin is drawn with its back to a wall.
      return {c, far, cost: far + (bed && along < .7 ? .8 : 0) + (c.over.length ? .05 : 0)}; }).filter(o => o.far < 2 && !(bed && o.c.hand < 0)).sort((a, b) => a.cost - b.cost).slice(0, 90);
  });
  if (lists.some(l => !l.length)) return null;
  const pair = new Map(), good = (a, b) => { const m = pair.get(a) ?? pair.set(a, new Map()).get(a); if (!m.has(b)) m.set(b, !clash(a, b)); return m.get(b); };
  for (const most of levels) {
    const found = []; let nodes = 0;
    const go = (k, set, sum) => { if (nodes > 60000) return; if (k === lists.length) { found.push({set, sum}); return; } for (const {c, cost} of lists[k]) { if (sum + cost > most) break; nodes++; if (set.every(o => good(o, c))) go(k + 1, [...set, c], sum + cost); } };
    go(0, [], 0); found.sort((a, b) => a.sum - b.sum);
    // Very many differ by an inch only: look at some of them, spread over all.
    const n = found.length, step = Math.max(1, n / 400); for (let i = 0; i < n; i += step) { const f = found[Math.floor(i)]; if (lives(R, f.set)) return f.set; }
  }
  return null;
}
function third(id) {
  const R = roomShape(id), beds = itemsIn(id).filter(i => BED.test(i.kind)), basins = itemsIn(id).filter(i => i.kind === 'wash'), items = [...beds, ...basins];
  const easy = p => ({...p, reach: .35}), thin = v => ({...PAIR, d: v}); let set = null;
  // Many doors stand between two berths where a leaf of .68 has .64 to swing in. The berths give
  // way there: by one inch, two, three.
  // An inch off the berth comes before a berth on another wall than the plate has.
  const close = [.15, .3, .5, .8], away = [1.2, 1.7, 2.4, 3.4];
  for (const levels of [close, away]) for (const [a, b] of set ? [] : [[PAIR, BASIN], [easy(PAIR), easy(BASIN)], ...[.605, .58, .545].map(v => [easy(thin(v)), easy(BASIN)]), [{...PAIR, aside: true}, {...BASIN, aside: true}], [{...thin(.545), aside: true}, {...BASIN, aside: true}], [{...thin(.545), l: 1.76, aside: true}, {...BASIN, aside: true}]]) { set = nearest(R, items, [...beds.map(() => a), ...basins.map(() => b)], levels); if (set) break; }
  // In a room that tapers, berths lie clear of the slanting wall, on uprights of their own.
  if (!set) {
    set = settle(R, beds, () => ({...PAIR, l: 1.836, d: .614}));
    for (const i of basins) { let best = null; for (const c of places(R, {...BASIN, aside: true})) { if (set.some(o => clash(o, c))) continue; const w = walk(R, [...set, c]), v = -Math.hypot(...middle(c.poly).map((v, k) => v - [i.x, i.y][k])) + (w.through ? 3 : 0) + (served(w, c, .35) ? 1 : 0); if (!best || v > best.v) best = {c, v}; } if (best) set.push(best.c); else lost.push(`${id}: basin`); }
    const w = walk(R, set); for (const c of set) if (c.x !== undefined) { const s = [-Math.sin(c.a), Math.cos(c.a)]; let sum = 0; w.cells((x, y) => { sum += Math.sign((x - c.x) * s[0] + (y - c.y) * s[1]); }); if (sum < 0) c.a += Math.PI; }
  }
  // Pillows lie towards the basin, as Byron found them; without one, away from the door.
  const wash = set.find(c => c.name === 'basin'), D = room(R).doors[0], from = wash ? middle(wash.poly) : D.b.at((D.h.a + D.h.b) / 2, 0).slice(0, 2);
  for (const c of set) if (c.name === 'berths' && !c.b) { const at = k => Math.hypot(c.x - k * Math.cos(c.a) * .8 - from[0], c.y - k * Math.sin(c.a) * .8 - from[1]); c.piece = {...c.piece, hand: (at(1) < at(-1)) === !!wash ? 1 : -1}; }
  for (const c of set) if (c.name === 'berths' && c.b) { const at = s => { const p = c.b.at(s, 0, .3); return Math.hypot(p[0] - from[0], p[1] - from[1]); }; c.hand = (at(c.s1) < at(c.s0)) === !!wash ? 1 : -1; }
  const more = (piece, score) => { let best = null; for (const c of places(R, piece)) { if (set.some(o => clash(o, c))) continue; const w = lives(R, [...set, c]); if (!w || w.area < .35) continue; const v = score(c) + w.area; if (!best || v > best.v) best = {c, v}; } if (best) set = [...set, best.c]; return !!best; };
  const first = set[0], by = c => -Math.hypot(...middle(c.poly).map((v, k) => v - middle(first.poly)[k]));
  // A form on the floor between the berths in the rooms for six and more (White Star, 1907); a
  // flap seat in one cabin of three (seven seats, and the flap of the booklet).
  if (beds.length > 2) { form(R, c => set.some(o => clash(o, c)) || !lives(R, [...set, c]) ? null : 1, f => { set = [...set, f]; }); more(LADDER, by); } else if (!lot(id, 3, 'flap')) more(FLAP, () => 0);
  return set;
}
// The first form that `allow` lets stand: free in the room, along either way of it.
function form(R, allow, add, lengths = [1.24, .92]) {
  const xs = R.ring.map(p => p[0]), ys = R.ring.map(p => p[1]), m = middle(R.ring);
  for (const l of lengths) { let best = null; for (const a of [0, Math.PI / 2]) for (let x = Math.min(...xs) + .2; x < Math.max(...xs); x += .1) for (let y = Math.min(...ys) + .2; y < Math.max(...ys); y += .1) { const c = stand({...FORM, l}, x, y, a); if (!c.poly.every(p => inside(R.ring, ...p)) || room(R).zones.some(z => z.why !== 'port' && meet(c.poly, z.poly))) continue; const near = -Math.hypot(x - m[0], y - m[1]); if (best && near <= best.v) continue; if (allow(c) !== null) best = {c, v: near}; } if (best) { add(best.c); return true; } }
  return false;
}

// --- the crew ------------------------------------------------------------------------
const KEEP = {steerage: 'iron', cot: 'iron', bunk: 'iron', singleRack: 'iron'};
// How many of each a room of n men has, from the lots of the sale list, by rating:
//   deck      2621, 2622, 2628: chests, lockers, many forms, a table (six quartermasters, eight look-outs)
//   engine    2212, 2809 to 2829: a cupboard for six, a form or more, deal tables
//   steward   2635 to 2667: lockers with half a door to a door for each man, few forms, a table 5 ft
//   petty     2623 to 2627: a chest 3 ft 6, a wall seat, a cane chair; a table for two of five only
export function wants(id) {
  const n = men(id), k = ratingOf(id), up = v => Math.max(1, Math.round(v)), few = +tabled(roomOf(id));
  if (k === 'petty') return {n, k, chest: 1, lockers: 1, chair: 1, forms: 0, tables: few, mirrors: 1, hooks: 4};
  if (k === 'deck') return {n, k, chest: up(n / 11), lockers: up(n / 9), forms: Math.min(6, up(n / 6)), tables: up(n / 16), mirrors: up(n / 8), hooks: Math.min(24, n)};
  if (k === 'engine') return {n, k, chest: 0, lockers: up(n / 12), forms: up(n / 8), tables: up(n / 18), mirrors: up(n / 9), hooks: Math.min(24, n)};
  return {n, k, chest: 0, lockers: up(n / 7), forms: up(n / 12), tables: n >= TABLE_FROM ? up(n / 24) : few, mirrors: up(n / 9), hooks: Math.min(20, up(n * .6))};
}
export const TABLE_FROM = 6;            // men: below that the list names a table only for some
// Those: lots 92 to 105 and 169 to 180 (first, second, chief officer), 2398 to 2402 (musicians), 2539 to 2542
// (purser's clerks), 2623 (carpenter), 2626 (boatswain's mates), 3012 (bakers), 3323 to 3325 (three junior
// engineers), 3396 to 3399 (senior second engineer). Twenty-two other engineers' cabins, the boatswain, the joiner,
// the lamp trimmer, chief bakers and chefs, mail clerks, stewardesses have none in it.
export const TABLED = /(^|\b)(first|second|chief)[ -]officer|musician|2s-music|2s-purser|carpenter|boatswain.*mate|baker.*confectioner|three[ -]junior[ -]engineer|senior[ -]second[ -]engineer/i;
export const tabled = r => TABLED.test(`${r.id} ${r.name}`);
// Moves what the plan draws out of walls and the swing of doors, by as little as does it.
function settle(R, items, as) {
  const {zones} = room(R), ring = P => P.every(([x, y]) => inside(R.ring, x, y)) && !R.ring.some(p => gap(P, ...p) === 0);
  const wrong = (c, eps) => !ring(c.poly.map((p, i, l) => p.map((v, k) => v + (l[(i + 2) % 4][k] - v) * .004))) || zones.some(z => z.why !== 'port' && z.lo < c.top && meet(c.poly, z.poly)) || set.some(o => clash(o, c, eps));
  let set = [], todo = items.map(i => { if (as) return {i, piece: as(i)}; const iron = KEEP[i.kind],l = iron ? 1.905 : i.length, d = iron ? .628 : i.breadth; return {i, piece: {name: iron ? 'iron' : 'plan', l, d, single: i.kind === 'singleRack' || undefined, top: iron ? 1.63 :Math.min(2, i.height ?? 1), item: iron ? undefined : i.id}}; });
  // Those that stand well already first: the others make way.
  const at = t => stand(t.piece, t.i.x, t.i.y, t.i.angle ?? 0); todo.sort((a, b) => wrong(at(a), .012) - wrong(at(b), .012));
  const R0 = 30, steps = []; for (let u = -R0; u <= R0; u++) for (let v = -R0; v <= R0; v++) steps.push([u * .04, v * .04, Math.hypot(u, v) * .04]); steps.sort((a, b) => a[2] - b[2]);
  let most = null;
  for (let turn = 0; turn < 14; turn++) {
    set = []; const out = [];
    for (const t of todo) { const s = steps.find(([u, v]) => !wrong(stand(t.piece, t.i.x + u, t.i.y + v, t.i.angle ?? 0), .012)); if (s) set.push(stand(t.piece, t.i.x + s[0], t.i.y + s[1], t.i.angle ?? 0)); else out.push(t); }
    if (!most || out.length < most.out.length) most = {set, out}; if (!out.length) break;
    // What found no place chooses first the next time.
    todo = [...out, ...todo.filter(t => !out.includes(t))];
  }
  for (const t of most.out) lost.push(`${R.id}: ${t.i.kind}`);
  return most.set;
}
export const lost = [];
// As walk() of cabin-fit.mjs, for a person of any breadth: between the blocks of berths in the
// large rooms our plan leaves .39 to .56 m, less than the way of .60 kept elsewhere. Those berths
// are not on Plate IV, which gives the number of men only: laid() sets them anew where it can.
const FINE = .06, floors = new Map(), dark = new WeakMap();
function floorOf(R, half) {
  const key = R.id + half; if (floors.has(key)) return floors.get(key);
  const xs = R.ring.map(p => p[0]), ys = R.ring.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), nx = Math.ceil((Math.max(...xs) - x0) / FINE), ny = Math.ceil((Math.max(...ys) - y0) / FINE), open = new Uint8Array(nx * ny), n = R.ring.length;
  const edge = (x, y) => Math.min(...R.ring.map((a, i) => { const b = R.ring[(i + 1) % n], u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v))); return Math.hypot(x - a[0] - u * t, y - a[1] - v * t); }));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = x0 + (i + .5) * FINE, y = y0 + (j + .5) * FINE; if (inside(R.ring, x, y) && edge(x, y) >= half - .005) open[i + j * nx] = 1; }
  const out = {x0, y0, nx, ny, open}; floors.set(key, out); return out;
}
export function pass(R, set, half) {
  const {x0, y0, nx, ny, open} = floorOf(R, half), free = new Uint8Array(open), at = k => [x0 + (k % nx + .5) * FINE, y0 + (Math.floor(k / nx) + .5) * FINE];
  for (const c of set) { const m = dark.get(c) ?? dark.set(c, new Map()).get(c); if (!m.has(half)) { const l = [], xs = c.poly.map(p => p[0]), ys = c.poly.map(p => p[1]), i0 = Math.max(0, Math.floor((Math.min(...xs) - half - x0) / FINE)), i1 = Math.min(nx - 1, Math.ceil((Math.max(...xs) + half - x0) / FINE)), j0 = Math.max(0, Math.floor((Math.min(...ys) - half - y0) / FINE)), j1 = Math.min(ny - 1, Math.ceil((Math.max(...ys) + half - y0) / FINE)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = i + j * nx; if (open[k] && gap(c.poly, ...at(k)) < half - .005) l.push(k); } m.set(half, l); } for (const k of m.get(half)) free[k] = 0; }
  const seen = new Uint8Array(nx * ny), todo = []; let through = true;
  for (const [i, D] of room(R).doors.entries()) {
    const starts = []; for (let k = 0; k < free.length; k++) if (free[k]) { const [x, y] = at(k), o = D.b.at((D.h.a + D.h.b) / 2, 0); if (Math.hypot(x - o[0], y - o[1]) < .48) starts.push(k); }
    if (!starts.length) { through = false; continue; }
    if (!i) { for (const k of starts) { seen[k] = 1; todo.push(k); } while (todo.length) { const k = todo.pop(), x = k % nx, y = Math.floor(k / nx); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = x + a, v = y + b, w = u + v * nx; if (u >= 0 && v >= 0 && u < nx && v < ny && free[w] && !seen[w]) { seen[w] = 1; todo.push(w); } } } }
    else if (!starts.some(k => seen[k])) through = false;
  }
  let area = 0; for (const v of seen) area += v;
  return {through, half, area: area * FINE * FINE, cells: f => { for (let k = 0; k < seen.length; k++) if (seen[k]) { const r = f(...at(k)); if (r) return r; } return null; }};
}
// The broadest way on which every berth is reached: .60 where the plan leaves it.
export const HALVES = [.30, .25, .20, .18];
export const reached = (w, c) => !!w.cells((x, y) => gap(c.poly, x, y) < w.half + .16);
export const breadth = (R, set) => HALVES.find(h => { const w = pass(R, set, h); return w.through && set.every(c => reached(w, c)); }) ?? HALVES.at(-1);
// The casings of the chain pipes in a room of D or E (plan.mjs, CHAIN), as what they take of it
// from the floor to the height of a man: they lean aft going up. With the flat bar round the foot.
export function pipesIn(R) {
  const d = R.r.d, up = {D: 'C', E: 'D'}[d]; if (!up) return [];
  return [1, -1].flatMap(side => {
    const low = CHAIN[d][side], high = low.map((p, i) => { const q = CHAIN[up][side][i], t = 2 / (deckZ(up, q[0]) - deckZ(d, p[0])); return p.map((v, k) => v + (q[k] - v) * t); }), all = [...low, ...high], a = Math.atan2(low[1][1] - low[0][1], low[1][0] - low[0][0]), c = Math.cos(a), s = Math.sin(a);
    if (!inside(R.ring, ...middle(all))) return [];
    const [[u0, u1], [v0, v1]] = [all.map(([x, y]) => x * c + y * s), all.map(([x, y]) => y * c - x * s)].map(l => [Math.min(...l), Math.max(...l)]), u = (u0 + u1) / 2, v = (v0 + v1) / 2, r = 2 * (CHAIN.r + .08);
    return [stand({name: 'pipe', l: u1 - u0 + r, d: v1 - v0 + r, top: 2.2}, u * c - v * s, u * s + v * c, a)]; });
}
// Somebody can stand on either side of the casing.
const around = (w, c) => [-1, 1].every(k => w.cells((x, y) => { const s = (x - c.x) * Math.cos(c.a) + (y - c.y) * Math.sin(c.a), d = k * ((y - c.y) * Math.cos(c.a) - (x - c.x) * Math.sin(c.a)); return Math.abs(s) < .4 && d > 0 && d < c.piece.d / 2 + w.half + .15; }));
// Iron berths set anew in lanes, one or two broad, with a way of .60 between them, where the plan
// data call every place in the room inferred and the places given there leave less, or stand in a
// chain pipe. The number of berths stays.
const data = new Map(rooms.map(r => [r.id, r])), range = n => Array.from({length: n}, (_, i) => i);
function laid(id, R, items, pipes) {
  const read = (data.get(id).arrangement ?? []).filter(q => BED.test(q.kind)); if (!read.length || !read.every(q => q.inferred) || !items.every(i => KEEP[i.kind] && i.kind !== 'singleRack')) return null;
  const known = lost.length, was = settle(R, items), hit = pipes.some(p => was.some(c => clash(c, p))), h0 = breadth(R, was), w0 = pass(R, was, h0); lost.length = known;
  if (!hit && w0.through && h0 >= HALVES[0] && was.length === items.length && was.every(c => reached(w0, c))) return null;
  const N = items.length, L = 1.905, D = .628, {zones, doors} = room(R), [x0, x1, y0, y1] = [0, 1].flatMap(k => [Math.min, Math.max].map(f => f(...R.ring.map(p => p[k])))), piece = {name: 'iron', l: L, d: D, top: 1.63}, door = doors[0].b.at((doors[0].h.a + doors[0].h.b) / 2, 0);
  const fits = c => c.poly.every(([x, y]) => inside(R.ring, x + (c.x - x) * .004, y + (c.y - y) * .004)) && !R.ring.some(p => gap(c.poly, ...p) === 0) && !zones.some(z => z.why !== 'port' && z.lo < c.top && meet(c.poly, z.poly)) && !pipes.some(p => clash(p, c));
  for (const half of HALVES) {
    if (!hit && half <= h0) return null;
    let best = null; const way = 2 * half + .02;
    for (const a of [0, Math.PI / 2]) {
      const [u0, u1, v0, v1] = a ? [y0, y1, x0, x1] : [x0, x1, y0, y1], seen = new Map(), at = (u, v) => { const k = Math.round(u * 50) + '/' + Math.round(v * 50); if (!seen.has(k)) { const c = stand(piece, ...a ? [v, u] : [u, v], a); seen.set(k, fits(c) ? c : null); } return seen.get(k); };
      const cross = [null]; for (let u = u0 + .3; u < u1 - .3; u += .3) cross.push(u);
      const lanes = (first, s, from, to) => { const set = []; for (let v = v0 + s + .02, k = first; v < v1; v += k * (D + .012) + way, k = 2) for (let j = 0; j < k; j++) { const mid = v + D / 2 + j * (D + .012); for (let u = from + L / 2; u < to - L / 2;) { const b = at(u, mid); if (b) { set.push(b); u += L + .05; } else u += .1; } } return set; };
      const offsets = [1, 2].flatMap(first => range(14).map(i => [first, i * .05]));
      // A way across the room may part it in two, each with lanes of its own.
      const tries = cross.flatMap(c => { if (c === null) return offsets.map(o => lanes(...o, u0 + .02, u1)); const A = offsets.map(o => lanes(...o, u0 + .02, c - way / 2)), B = offsets.map(o => lanes(...o, c + way / 2, u1)); return A.flatMap(p => B.filter(q => p.length + q.length >= N).map(q => [...p, ...q])); }).filter(l => l.length >= N), step = Math.max(1, tries.length / 500);
      for (let i = 0; i < tries.length; i += step) {
        // Too many: those nearest to the door go.
        const set = tries[Math.floor(i)].sort((p, q) => Math.hypot(q.x - door[0], q.y - door[1]) - Math.hypot(p.x - door[0], p.y - door[1])).slice(0, N);
        const all = [...set, ...pipes], w = pass(R, all, half); if (!w.through || best && w.area <= best.v || !set.every(q => reached(w, q)) || !pipes.every(p => around(w, p))) continue; best = {set: all, v: w.area};
      }
    }
    if (best) return best.set;
    // Where a pipe leaves no lanes: berth by berth, pushed together from one end or corner after another.
    if (!hit || N > 14) continue;
    const spots = []; for (const a of [0, Math.PI / 2]) for (let x = x0 + .02; x < x1; x += .08) for (let y = y0 + .02; y < y1; y += .08) { const c = stand(piece, x, y, a); if (fits(c)) spots.push(c); }
    let seed = 1; const next = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let turn = 0; turn < 16; turn++) {
      const k = [next() * 2 - 1, next() * 2 - 1, next() * .8 - .4, next() * 1.2], set = [];
      for (const {c} of spots.map(c => ({c, v: k[0] * c.x + k[1] * Math.abs(c.y) + k[2] * c.y + k[3] * (c.a ? 1 : 0)})).sort((p, q) => p.v - q.v)) { if (set.length === N) break; if (set.some(o => clash(o, c))) continue; const w = pass(R, [...set, c, ...pipes], half); if (w.through && [...set, c].every(o => reached(w, o)) && pipes.every(p => around(w, p))) set.push(c); }
      if (set.length < N) continue; const all = [...set, ...pipes], w = pass(R, all, half); if (!best || w.area > best.v) best = {set: all, v: w.area};
    }
    if (best) return best.set;
  }
  return null;
}
function crewRoom(id) {
  const R = roomShape(id), W = wants(id), items = itemsIn(id).filter(i => i.kind !== 'cabinet'), pipes = pipesIn(R); let set = laid(id, R, items, pipes) ?? [...settle(R, items), ...pipes];
  const half = breadth(R, set), base = pass(R, set, half), beds = set.filter(c => reached(base, c)); let left = base.area;
  // Whoever could get to his berth before must still get there, and to the locker.
  const ok = c => { if (set.some(o => clash(o, c))) return null; const w = pass(R, [...set, c], half); if (base.through && !w.through || w.area < left * .7 || !reached(w, c) || !beds.every(b => reached(w, b))) return null; if (c.b && !c.piece.aside && !before(w, c)) return null; return w; };
  // Somebody has to stand before a locker, not beside it.
  const before = (w, c) => !!w.cells((x, y) => { const o = c.b.at(0, 0), s = (x - o[0]) * c.e[0] + (y - o[1]) * c.e[1], d = (x - o[0]) * c.n[0] + (y - o[1]) * c.n[1]; return s > c.s0 + .1 && s < c.s1 - .1 && d > c.d && d < c.d + w.half + .2; });
  const join = (c, w) => { set = [...set, c]; left = w.area; };
  const along = (piece, score = () => 0) => { let best = null; for (const c of places(R, piece)) { const q = score(c); if (best && q + base.area < best.v) continue; const w = ok(c); if (w && (!best || q + w.area > best.v)) best = {c, w, v: q + w.area}; } if (best) join(best.c, best.w); return !!best; };
  const inner = c => (c.b.side ? -1 : 0) + (c.s0 < .05 || c.b.l - c.s1 < .05 ? .3 : 0);
  for (let i = 0; i < W.lockers; i++) W.n > 5 && along(LOCK[1], inner) || along(LOCK[0], inner);
  for (let i = 0; i < W.chest; i++) along(CHEST, inner);
  const free = (piece, allow = () => true) => { const xs = R.ring.map(p => p[0]), ys = R.ring.map(p => p[1]), m = middle(R.ring), all = []; for (const a of [0, Math.PI / 2]) for (let x = Math.min(...xs) + .3; x < Math.max(...xs) - .3; x += .15) for (let y = Math.min(...ys) + .3; y < Math.max(...ys) - .3; y += .15) { const c = stand(piece, x, y, a); if (!c.poly.every(p => inside(R.ring, ...p)) || room(R).zones.some(z => z.why !== 'port' && meet(c.poly, z.poly)) || set.some(o => clash(o, c)) || !allow(c)) continue; all.push({c, v: -Math.hypot(x - m[0], y - m[1])}); }
    all.sort((a, b) => b.v - a.v); const step = Math.max(1, all.length / 160); let best = null; for (let i = 0; i < all.length; i += step) { const {c, v} = all[Math.floor(i)], w = ok(c); if (w && (!best || w.area + v * .05 > best.v)) best = {c, w, v: w.area + v * .05}; } if (best) join(best.c, best.w); return best?.c; };
  let forms = W.forms;
  for (let i = 0; i < W.tables; i++) {
    const T = [1.52, 1.37, 1.07].map(l => ({name: 'table', l, d: .60, top: .78})), small = {...T[2], l: .76, d: .50}; let t = null; if (W.n >= TABLE_FROM) for (const p of W.n > 9 ? T : T.slice(1)) if (t = free(p)) break;
    // A table for two or three stands at a wall.
    if (!t) { for (const p of W.n < TABLE_FROM ? [T[2], small] : [...T.slice(1), small]) if (along({...p, step: .1, aside: true})) { t = set.at(-1); break; } }
    // Its forms stand along it, a little drawn out.
    if (t && forms > 0) { const a = t.a ?? Math.atan2(t.b.e[1], t.b.e[0]), [x, y] = middle(t.poly); for (const k of [1, -1]) { if (forms < 1) break; for (const l of [1.24, .92]) { const c = stand({...FORM, l}, x - Math.sin(a) * k * .47, y + Math.cos(a) * k * .47, a); if (!c.poly.every(p => inside(R.ring, ...p)) || room(R).zones.some(z => z.why !== 'port' && meet(c.poly, z.poly))) continue; const w = ok(c); if (w) { join(c, w); forms--; break; } } } }
  }
  for (; forms > 0; forms--) if (!along(FORM, inner) && !along(SHORT, inner) && !free(SHORT)) break;
  if (W.chair) along(CHAIR, inner) || along(SHORT, inner);
  // Somebody has to sit down to his boots.
  if (!set.some(c => /form|chair/.test(c.name))) along(SHORT) || along({...FLAP, aside: true});
  return set;
}
// A cabin of one or two keeps what the plan draws; a chair joins it where there is room.
function single(id) {
  const R = roomShape(id), held = itemsIn(id).map(i => ({name: 'held', piece: {aside: true}, poly: boxAt(i.x, i.y, i.angle ?? 0, i.length, i.breadth), foot: 0, top: Math.min(2, i.height ?? 1)}));
  const half = breadth(R, held), base = pass(R, held, half), out = []; let best = null;
  const put = p => { best = null; for (const c of places(R, p)) { if (held.some(o => clash(o, c))) continue; const w = pass(R, [...held, c], half); if (base.through && !w.through || !reached(w, c) || held.some(o => reached(base, o) && !reached(w, o))) continue; if (!best || w.area > best.v) best = {c, v: w.area}; } if (best) { out.push(best.c); held.push(best.c); } return !!best; };
  // The plan may draw a table already.
  if (tabled(roomOf(id)) && !itemsIn(id).some(i => /table|desk/i.test(i.kind))) for (const [l, d] of [[1.07, .60], [.76, .50], [.61, .46]]) if (put({name: 'table', l, d, top: .78, step: .1, aside: true})) break;
  if (!put(CHAIR)) put({...FLAP, aside: true});
  return out;
}
export const heldIn = id => itemsIn(id).map(i => ({name: 'held', piece: {aside: true}, poly: boxAt(i.x, i.y, i.angle ?? 0, i.length, i.breadth), foot: 0, top: Math.min(2, i.height ?? 1)}));
export function solve(id) { const k = sortOf(roomOf(id)); return k === 'third' ? third(id) : k === 'men' ? crewRoom(id) : single(id); }

// --- the answers kept -----------------------------------------------------------------
import {RUNS_AT} from '../networks.mjs'; // here and not above: the text over this part belongs to the question
import {SECOND_READ, hungIn} from '../first-doors.mjs';
export const FILE = new URL(`cabins-third${SECOND_READ ? '-read' : ''}.json`, RUNS_AT); // with the doors read on Plates IV and V: first-doors.mjs
export const pack = set => set.map(c => ({piece: c.piece, ...c.b ? {wall: c.b.i, s0: +c.s0.toFixed(4), hand: c.hand, over: c.over} : {at: [c.x, c.y, c.a].map(v => +v.toFixed(4))}}));
export const unpack = (R, list) => list.map(({piece, wall, s0, hand, over, at}) => { if (at) return stand(piece, ...at); const b = R.edges[wall], s1 = s0 + piece.l; return {name: piece.name, piece, b, s0, s1, s: (s0 + s1) / 2, n: b.n, e: [-b.e[0], -b.e[1]], poly: outline(b, s0, s1, SKIRT_OUT, SKIRT_OUT + piece.d), foot: piece.foot ?? 0, top: piece.top, hand, over, d: SKIRT_OUT + piece.d}; });
const rule = () => [['./cabin-fit.mjs', '// --- things on the walls'], ['./cabin-third-rule.mjs', '// --- the answers kept']].map(([f, end]) => readFileSync(new URL(f, import.meta.url), 'utf8').replace(/\r/g, '').split(end)[0]).join();
let own = null, file = null;
export const question = id => { const R = roomShape(id), r = v => v.toFixed(3); own ??= rule(); return createHash('sha1').update(own + sortOf(roomOf(id)) + itemsIn(id).map(i => i.kind + [i.x, i.y, i.angle ?? 0, i.length, i.breadth].map(r)).join() + R.edges.map(b => [...b.p, ...b.q, ...b.holes.flatMap(h => [h.a, h.b, h.lo, h.hi])].map(r).join()).join(';') + pipesIn(R).map(c => [c.x, c.y, c.a, c.piece.l, c.piece.d].map(r).join()).join(';') + hungIn(R)).digest('hex').slice(0, 12); };
export const answers = () => file ??= existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')).rooms : {};
const kept = new Map();
// A chair whose seat looks straight at the foot of the bed, .1 off, is one that nobody can sit down on (the pilot's, note 98). It gets
// another place, with room for the knees of who sits there; where the room has none, the old one. At a table or desk it stays.
// This stands here, below the kept answers, so that those stay as they are.
const KNEES = .38;
export const jammed = (id, c, set) => { if (!c.b) return false; const inFront = outline(c.b, c.s0 + .04, c.s1 - .04, c.d + .005, c.d + KNEES), items = itemsIn(id).filter(i => !/table|desk/i.test(i.kind));
  return items.some(i => meet(inFront, boxAt(i.x, i.y, i.angle ?? 0, i.length, i.breadth))) || set.some(o => o !== c && o.name !== 'table' && meet(inFront, o.poly)) || !inFront.every(p => inside(roomShape(id).ring, ...p)); };
function seated(id, R, set) {
  const c = set.find(q => q.name === 'chair'); if (!c || !jammed(id, c, set)) return set;
  const rest = set.filter(q => q !== c), held = [...heldIn(id), ...rest], half = breadth(R, held), base = pass(R, held, half); let best = null;
  for (const p of places(R, CHAIR)) { if (held.some(o => clash(o, p)) || jammed(id, p, rest)) continue; const w = pass(R, [...held, p], half); if (base.through && !w.through || !reached(w, p) || held.some(o => reached(base, o) && !reached(w, o))) continue; if (!best || w.area > best.v) best = {p, v: w.area}; }
  return best ? set.map(q => q === c ? best.p : q) : set;
}
export function plan(id) {
  if (kept.has(id)) return kept.get(id);
  const R = roomShape(id), a = answers()[id], first = a?.of === question(id) ? unpack(R, a.set) : solve(id), kind = sortOf(roomOf(id)), set = kind === 'single' ? seated(id, R, first) : first, out = {id, R, kind, n: men(id), set, walk: null}, full = kind === 'single' ? [...heldIn(id), ...set] : set;
  out.walk = kind === 'third' ? walk(R, set) : pass(R, full, breadth(R, full));
  kept.set(id, out); return out;
}
