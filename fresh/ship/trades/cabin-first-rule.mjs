// The ordinary first-class cabins: what stands in each, and where. Unlike second class nothing
// is chosen by a rule: White Star's plan of first-class accommodation, December 1911, draws every
// piece in every cabin, and crew/runs/cabins-first-plan.json keeps what was read there.
//
// This file only sets each piece down in our room as near to its place on the plan as our doors
// and side lights allow. `true` keeps the place of the plan and `off` how far ours is from it, in
// metres: when a door is moved (crew/runs/cabins-first-doors.json) the piece goes home by itself.
//
// Trying all ways takes seconds a room, so the answers are kept in crew/runs/cabins-first.json.
// After a change here, in the plan's file or in the walls:
//   node fresh/crew/tools/cabins-first.mjs
import {createHash} from 'node:crypto';
import {existsSync, readFileSync} from 'node:fs';
import {RUNS_AT} from '../networks.mjs';
import {inside, plan as ship, roomOf, rooms} from '../plan.mjs';
import {SUITE_ROOMS} from '../rooms/restaurant-suites.mjs';
import {CONNECTING, FIRST_DOORS, hingeAt} from '../first-doors.mjs';
import {A37} from './cabin-a37.mjs';
import {B58} from './first-b58.mjs';
import {PLAIN} from './first-plain.mjs';
import {ROOMS as PICTURED} from './suite-rooms.mjs';
import {shape as bare} from './lower-kit.mjs';
import {OWN, setAfter} from './cabin-first-own.mjs';
import {SKIRT_OUT, hanger, lives, meet, near, outline, places, room, served, walk} from './cabin-fit.mjs';

// Which rooms are ours follows from it, so it is read at once. A folder of lists without it (FRESH_RUNS) has no first-class cabins, and says so.
const PLAN = (at => { if (existsSync(at)) return JSON.parse(readFileSync(at, 'utf8')); console.error(`No first-class cabins: ${at.href} is missing.`); return {rooms: {}, soft: [], wide: [], doubt: {}}; })(new URL('cabins-first-plan.json', RUNS_AT));

// --- which rooms -----------------------------------------------------------------
// Rooms with a photograph or a trade of their own stay as they are: the parlour suites, the
// photographed rooms of B, A 36 and 37, C 76 and 98. Each list is that of its own maker.
export const OTHERS = [...new Set([...SUITE_ROOMS.filter(id => id.startsWith('cabin-')), ...PICTURED, B58, 'cabin-a-36', A37, ...Object.keys(PLAIN)])];
const keyOf = id => { const m = /^boat-unnumbered-stateroom-(.+)-as-drawn$/.exec(id); return m ? 'boat-' + m[1] : id.startsWith('cabin-') ? id.slice(6).toUpperCase() : null; };
export const read = id => { let v = PLAN.rooms[keyOf(id)]; while (v?.startsWith('=')) v = PLAN.rooms[v.slice(1)]; return v ?? null; };
export const CABINS = rooms.filter(r => read(r.id) && !OTHERS.includes(r.id)).map(r => r.id);
const list = l => new Set(l.flatMap(t => { const m = /^([A-E])-(\d+) to [A-E]-(\d+)( even)?$/.exec(t); return m ? Array.from({length: m[3] - m[2] + 1}, (_, i) => +m[2] + i).filter(n => !m[4] || n % 2 === 0).map(n => `${m[1]}-${n}`) : [t]; }));
const SOFT = list(PLAN.soft), WIDE = list(PLAN.wide);
// How well the plan could be read there: `read`, `doubt` (soft page, or a piece not made out), never guessed.
export const reading = id => { const k = keyOf(id), d = k.split('-')[0]; return PLAN.doubt[k] || SOFT.has(k) || SOFT.has(d) ? 'doubt' : 'read'; };
export const pieces = id => read(id).split(' ').map(t => { const [code, at] = t.split(':'); return {code, at}; });
export const sleeps = id => pieces(id).reduce((n, {code}) => n + ({12: 2, 1: 1, 3: 1}[code] ?? 0), 0);
export const seated = id => pieces(id).some(({code}) => code === 'S' || code === 'c');

// The added doors (first-doors-connecting.json) in the room as cabin-fit.mjs sees it. One comes in
// from the passage, so that door stays the first: the way through the room is counted from there. And
// the leaf of an added door takes floor only in the room it opens into, the first of its `rooms`; where that was not read, in both.
const settled = new Set();
// A shaft that comes up inside the room (C 142 has the restaurant lift): nothing stands in it, nor
// between it and a wall where nobody could get in. NARA and Plate IV draw it against the passage wall.
const shafted = new Map();
function shafts(id, R) {
  if (shafted.has(id)) return shafted.get(id); const {d, box: [x0, y0, x1, y1]} = roomOf(id), q = room(R), [NEAR, BODY] = [.60, .30], out = [];
  for (const c of ship.cuts) if (c.deck === d && c.a > x0 && c.b < x1 && c.lo > y0 && c.hi < y1) {
    const a = c.a - x0 < NEAR ? x0 : c.a, b = x1 - c.b < NEAR ? x1 : c.b, lo = c.lo - y0 < NEAR ? y0 : c.lo, hi = y1 - c.hi < NEAR ? y1 : c.hi; out.push([a, lo, b, hi]);
    q.zones.push({why: 'shaft', poly: [[a, lo], [b, lo], [b, hi], [a, hi]], lo: 0, hi: 9});
    for (let k = 0; k < q.open.length; k++) { const x = q.x0 + (k % q.nx + .5) * .05, y = q.y0 + (Math.floor(k / q.nx) + .5) * .05; if (Math.hypot(Math.max(a - x, 0, x - b), Math.max(lo - y, 0, y - hi)) < BODY - .005) q.open[k] = 0; }
  }
  // C 142: the plan draws the bed from wall to wall. Ours is 1.981 over the posts, the wall between the faces 1.980,
  // and `places` asks for 1.984: the few millimetres are within the paint and within the reading of the plan.
  if (out.length) for (const b of R.edges) if (b.l > 1.975 && b.l < 1.985) b.l = 1.985;
  shafted.set(id, out); return out;
}
function shape(id) {
  const R = bare(id); shafts(id, R); if (!CONNECTING || settled.has(id)) return R; settled.add(id);
  const mine = FIRST_DOORS.filter(f => f.added && f.rooms.includes(id)); if (!mine.length) return R;
  const q = room(R), which = D => { const m = D.b.at((D.h.a + D.h.b) / 2, 0); return mine.find(f => Math.abs(m[f.k] - (f.new[0] + f.new[1]) / 2) < .06 && Math.abs(m[1 - f.k] - f.at) < .25); };
  const own = q.doors.filter(D => !which(D)), added = q.doors.filter(which); if (added.length !== mine.length) throw Error(`${id}: ${mine.length} added doors, ${added.length} found in the room`);
  q.doors.splice(0, q.doors.length, ...own, ...added);
  for (const D of added) if (which(D).way && which(D).rooms[0] !== id) q.zones.splice(q.zones.findIndex(z => z.poly === D.sector), 1);
  return R;
}

// --- pieces -----------------------------------------------------------------------
// l along the wall, d out of it, top: metres. `scale`: across, where the plan has less room for it.
// Several kinds to a letter: the first is meant, the others only where it does not go in.
const bed = (name, wide) => ({name, l: 1.985, d: wide + .006, top: 1.20, hands: [1, -1], wide, over: ['port'], step: .1});
const across = (name, prop, base, d, top, wides, more = {}) => wides.map(w => ({name, prop, l: +(base * w + .012).toFixed(3), d, top, scale: w, step: .1, ...more}));
const KINDS = {
  bed: id => [...WIDE.has(keyOf(id)) ? [1.22] : [], .864, .762].map(w => bed('bed', w)),
  B: () => [{name: 'wash', prop: 'washstand-second', l: 1.05, d: .60, top: 1.90, step: .05}, {name: 'wash', prop: 'washstand-second', l: 1.05, d: .32, top: 1.90, step: .05, shut: true}],
  B1: () => across('wash', 'washstand-first', .76, .55, 1.91, [1, .9]),
  B2: () => [...across('wash', 'washstand-first-double', 1.50, .55, 1.91, [1, .9]), ...across('wash', 'washstand-first', .76, .55, 1.91, [1], {less: true})],
  T: () => across('dressing', 'dressing-table-first', .838, .475, 1.96, [1, .9], {reach: .55}),
  W: () => across('wardrobe', 'wardrobe-first', .74, .51, 2.14, [1, .86, .74, .66]),
  WW: () => across('wardrobe', 'wardrobe-first-double', .84, .51, 2.14, [1, .88]),
  D: () => across('chest', 'chest-first', .92, .505, .96, [1, .85, .76]),
  R: () => across('desk', 'desk-first', 1.02, .565, 1.0, [1, .9], {reach: .55}),
  S: () => [1.75, 1.60, 1.45, 1.30].map(l => ({name: 'sofa', prop: 'sofa-first', l: l + .01, d: .685, top: .91, long: l, step: .1})),
};
const LEFT = {bed: 40, B: 9, B1: 9, B2: 9, S: 9, T: 7, R: 5, W: 6, WW: 6, D: 4, O: 3, c: 2.5};   // what it costs to leave one out
const ORDER = ['bed', 'B', 'B1', 'B2', 'S', 'T', 'R', 'W', 'WW', 'D', 'O', 'c'];
const CHAIR = {name: 'chair', prop: 'chair-first', w: .46, f: .215, b: .285, top: .91, aside: true}, TUCK = .12;
const TABLES = [{name: 'table', prop: 'table-cabin', x: .54, y: .89, top: .73, aside: true}, {name: 'table', prop: 'table-oval', x: .45, y: .51, top: .75, aside: true}];

// --- where the plan has it ----------------------------------------------------------
// The point on the wall and the way out of it, or a point of the floor.
export function target(R, at) {
  const [x0, y0, x1, y1] = R.r.box; let m = /^@([\d.]+),([\d.]+)$/.exec(at); if (m) return {p: [x0 + +m[1], y0 + +m[2]]};
  m = /^([pslr])([\d.]+)(%?)$/.exec(at); if (!m) throw Error(`${R.id}: no place ${at}`);
  const [, w, v, pct] = m, k = w === 'p' || w === 's' ? 0 : 1, line = k ? pct ? y0 + (y1 - y0) * v / 100 : y0 + +v : x0 + (x1 - x0) * v / 100, hit = [];
  R.ring.forEach((a, i) => { const b = R.ring[(i + 1) % R.ring.length]; if ((a[k] > line) !== (b[k] > line)) hit.push(a[1 - k] + (b[1 - k] - a[1 - k]) * (line - a[k]) / (b[k] - a[k])); });
  if (!hit.length) hit.push(...k ? [x0, x1] : [y0, y1]);
  const far = w === 'p' || w === 'r' ? Math.max(...hit) : Math.min(...hit), n = w === 'p' ? [0, -1] : w === 's' ? [0, 1] : w === 'l' ? [1, 0] : [-1, 0];
  return {p: k ? [far, line] : [line, far], n};
}
// The pieces of a room with their aims. Two narrow wardrobes side by side are one with two doors.
export function wanted(id) {
  const R = shape(id), out = [];
  for (const {code, at} of pieces(id)) {
    if (code === '?') continue;
    const t = target(R, at), last = out.at(-1);
    if (code === 'W' && last?.code === 'W' && last.t.n && t.n && last.t.n.join() === t.n.join() && Math.hypot(last.t.p[0] - t.p[0], last.t.p[1] - t.p[1]) < .56) { last.code = 'WW'; last.t = {p: last.t.p.map((v, i) => (v + t.p[i]) / 2), n: t.n}; continue; }
    out.push({code: /^(12|1|3)$/.test(code) ? 'bed' : code, upper: code === '12', berth: code, at, t});
  }
  return out.map((w, i) => ({...w, i})).sort((a, b) => ORDER.indexOf(a.code) - ORDER.indexOf(b.code) || a.i - b.i);
}

// --- setting down ---------------------------------------------------------------------
const mid = c => [0, 1].map(k => c.poly.reduce((s, p) => s + p[k], 0) / 4), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const fits = (R, poly, top) => poly.every(([x, y]) => inside(R.ring, x, y)) && !R.ring.some(([x, y]) => meet(poly, [[x - .002, y - .002], [x + .002, y - .002], [x + .002, y + .002], [x - .002, y + .002]], .001)) && !room(R).zones.some(z => z.lo < top && z.hi > 0 && meet(poly, z.poly));
const pose = ([x, y], turn, f, b, w) => { const c = Math.cos(turn), s = Math.sin(turn); return [[-b, -w / 2], [f, -w / 2], [f, w / 2], [-b, w / 2]].map(([u, v]) => [x + c * u - s * v, y + s * u + c * v]); };
// A piece that stands by itself, in the form of the places of cabin-fit.mjs.
const loose = (R, piece, xy, turn, poly, more = {}) => ({name: piece.name, piece, b: R.edges[0], s: 0, s0: 0, s1: 0, n: [Math.cos(turn), Math.sin(turn)], e: [0, 0], poly, foot: 0, top: piece.top, hand: 0, over: [], d: 0, xy, turn, ...more});
const chairAt = (R, xy, turn, more) => loose(R, CHAIR, xy, turn, pose(xy, turn, CHAIR.f, CHAIR.b, CHAIR.w), more);
const tableAt = (R, piece, xy, turn) => loose(R, piece, xy, turn, pose(xy, turn, piece.x / 2, piece.x / 2, piece.y));

// Is there a side light or a window in the wall over it, where an upper berth folds up?
export const lit = c => c.b.holes.some(h => h.lo > .5 && h.a < c.s1 - .03 && h.b > c.s0 + .03);

function options(R, w, id) {
  const aim = w.t.p, out = [];
  if (KINDS[w.code]) {
    const door = room(R).doors[0], gate = door ? door.b.at((door.h.a + door.h.b) / 2, 0).slice(0, 2) : aim;
    KINDS[w.code](id).forEach((piece, v) => { for (const c of places(R, piece)) {
      if (piece.top > R.steel - .02) continue;
      const p = w.t.n ? [aim[0] + w.t.n[0] * c.d / 2, aim[1] + w.t.n[1] * c.d / 2] : aim, off = dist(mid(c), p), turned = w.t.n && c.n[0] * w.t.n[0] + c.n[1] * w.t.n[1] < .9;
      // The plan does not say at which end the pillow lies: away from the door, a little.
      const pillow = c.hand ? c.b.at(c.hand > 0 ? c.s1 - .3 : c.s0 + .3, 0, .4) : null, far = pillow && c.hand ? .12 * (dist(pillow, gate) < dist(c.b.at(c.hand > 0 ? c.s0 + .3 : c.s1 - .3, 0, .4), gate) ? 1 : 0) : 0;
      out.push({c: {...c, off, upper: w.upper, berth: w.berth}, cost: off + (turned ? .7 : 0) + v * .22 + (piece.less ? 1 : 0) + far + (w.upper && lit(c) ? .8 : 0)});
    } });
  } else if (w.code === 'O') TABLES.forEach((piece, v) => { for (const turn of [0, Math.PI / 2]) for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) { const xy = [aim[0] + i * .1, aim[1] + j * .1], c = tableAt(R, piece, xy, turn), off = dist(xy, aim); if (fits(R, c.poly, piece.top)) out.push({c: {...c, off}, cost: off + v * .25}); } });
  return out.sort((a, b) => a.cost - b.cost);
}
// A chair stands at the dressing table or the desk, a little under it, at the round table, or by a wall.
function chairs(R, w, set) {
  const aim = w.t.p, out = [], by = set.filter(c => ['dressing', 'desk'].includes(c.name));
  for (const T of by) if (!set.some(c => c.under === T.name)) for (const s of [0, -.08, .08, -.16, .16]) { const p = T.b.at(T.s + s, 0, T.d + CHAIR.f - TUCK), turn = Math.atan2(-T.n[1], -T.n[0]), xy = p.slice(0, 2), c = chairAt(R, xy, turn, {under: T.name}); if (fits(R, c.poly, CHAIR.top)) out.push({c: {...c, off: dist(xy, aim)}, cost: dist(xy, aim) * .8 + Math.abs(s)}); }
  const O = set.find(c => c.name === 'table'); for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const xy = [aim[0] + i * .1, aim[1] + j * .1], to = O?.xy ?? (by[0] ? mid(by[0]) : R.r.mid), turn = Math.atan2(to[1] - xy[1], to[0] - xy[0]); for (const t of [turn, Math.round(turn / (Math.PI / 2)) * Math.PI / 2]) { const c = chairAt(R, xy, t); if (fits(R, c.poly, CHAIR.top)) out.push({c: {...c, off: dist(xy, aim)}, cost: dist(xy, aim) + .1}); } }
  for (const c of places(R, {name: 'chair', l: .47, d: .51, top: .91, step: .1, over: ['port']})) { const p = c.b.at(c.s, 0, SKIRT_OUT + CHAIR.b), xy = p.slice(0, 2), q = chairAt(R, xy, Math.atan2(c.n[1], c.n[0])); if (fits(R, q.poly, CHAIR.top)) out.push({c: {...q, off: dist(xy, aim)}, cost: dist(xy, aim) + .35}); }
  return out.sort((a, b) => a.cost - b.cost);
}
const clash = (a, b) => a.foot < b.top && b.foot < a.top && !(a.under && a.under === b.name) && !(b.under && b.under === a.name) && meet(a.poly, b.poly);
const BEAM = 14, TRY = 70;
// Best first: from each half-furnished room the likeliest next places, and only the best rooms go on.
// Where a piece finds no room, the whole is tried again with the narrower beds of the sale list
// (2 ft 6) and in other orders; what the plan draws should stand, if at some cost in breadth.
const WAYS = [{}, {slim: true}, {slim: true, first: ['bed', 'S', 'T']}, {slim: true, first: ['W', 'WW', 'bed']}, {first: ['D', 'W', 'WW', 'bed']}, {slim: true, first: ['B', 'B1', 'B2', 'bed', 'W', 'WW', 'T']}];
// Where a room of ours, standing empty, has no way of .60 m to every door (B 69 and its like, with
// a neck of .59), its furniture cannot be asked for one. `tight`: a bed one gets into from its foot.
const free = new WeakMap(), livable = (R, set, tight) => {
  if (!free.has(R)) free.set(R, walk(R, []).through); if (free.get(R) && !tight) return !!lives(R, set);
  const w = walk(R, set); return (w.through || !free.get(R)) && w.area > .05 && set.every(c => c.piece.aside || tight && c.name === 'bed' || served(w, c, c.piece.reach));
};
export function solve(id) {
  let best = null; for (const way of WAYS) { const q = search(id, way); if (q && (!best || q.v < best.v - .05)) best = q; if (best && !best.left.length && !best.set.some(c => c.off > .6)) break; }   // also when a piece is far from its place: A-10 had two
  best ??= search(id, {slim: true, tight: true}); if (!best) throw Error(`${id}: no place for a bed`); return best;
}
export {WAYS};
export function search(id, {slim, tight, first = []}) {
  const R = shape(id), rank = w => { const i = first.indexOf(w.code); return i < 0 ? 99 : i; }; let beam = [{set: [], cost: 0, left: []}];
  for (const w of wanted(id).sort((a, b) => rank(a) - rank(b))) {
    const next = [], all = w.code === 'c' ? null : options(R, w, id).filter(o => !slim || w.code !== 'bed' || o.c.piece.wide < .8), need = w.code === 'c' && !pieces(id).some(p => p.code === 'S') ? 8 : LEFT[w.code];
    for (const q of beam) { next.push({set: q.set, cost: q.cost + need, left: [...q.left, w.berth]}); let n = 0; for (const o of all ?? chairs(R, w, q.set)) if (o.cost < need && !q.set.some(c => clash(c, o.c)) && ++n <= (o.c.under ? 2 * TRY : TRY)) next.push({set: [...q.set, {...o.c, for: w.berth, at: w.at}], cost: q.cost + o.cost, left: q.left, asks: true}); }
    next.sort((a, b) => a.cost - b.cost); beam = [];
    for (const n of next) { if (beam.length === BEAM) break; if (n.asks && !livable(R, n.set, tight)) continue; beam.push({set: n.set, cost: n.cost, left: n.left}); }
  }
  let best = null; for (const q of beam) { const v = q.cost - .5 * Math.min(1, walk(R, q.set).area / 1.5); if (!best || v < best.v) best = {...q, v}; }
  return best?.set.some(c => c.name === 'bed') ? best : null;
}

// --- the answers kept --------------------------------------------------------------
const FILE = new URL(`cabins-first${CONNECTING ? '-connecting' : ''}.json`, RUNS_AT); // with the connecting doors: first-doors.mjs
const rule = () => [['./cabin-fit.mjs', '// --- things on the walls'], ['./cabin-first-rule.mjs', '// --- the answers kept', '// --- pieces']].map(([f, end, from]) => { const t = readFileSync(new URL(f, import.meta.url), 'utf8').replace(/\r/g, '').split(end)[0]; return from ? t.slice(t.indexOf(from)) : t; }).join();   // which rooms are ours changes no answer
let text = null, file = null;
export const question = id => { const R = shape(id), r = v => v.toFixed(3); text ??= rule(); return createHash('sha1').update(text + read(id) + WIDE.has(keyOf(id)) + (shafts(id, R).length ? JSON.stringify(shafts(id, R)) : '') +R.steel.toFixed(2) + R.edges.map(b => [...b.p, ...b.q, ...b.holes.flatMap(h => [h.a, h.b, h.lo, h.hi])].map(r).join() + b.holes.filter(h => h.lo < .5).map(h => 'ab'[hingeAt(b.at(h.a, 0), b.at(h.b, 0), b.at(h.a, 0)[2])]).join('')).join(';')).digest('hex').slice(0, 12); };
export const answers = () => file ??= existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')).rooms : {};
// Places are kept to the last figure: pieces often end just on the edge of a cell of the walk, and
// rounded ones had closed the way to another in seven rooms.
const r3 = v => +v.toFixed(3);
// `true`: where the plan has it, as in cabins-first-plan.json; `off`: how far ours stands from there.
export const pack = ({set, left}) => ({set: set.map(({piece, b, s0, hand, over, xy, turn, under, off, upper, for: berth, at}) => ({piece, ...(xy ? {xy, turn} : {wall: b.i, s0, hand, over}), ...(under && {under}), ...(upper && {upper}), for: berth, true: at, off: r3(off)})), ...(left.length && {left})});
const unpack = (R, a) => ({left: a.left ?? [], set: a.set.map(q => {
  const more = {off: q.off, for: q.for, at: q.true, upper: q.upper};
  if (q.xy) return {...(q.piece.name === 'chair' ? chairAt(R, q.xy, q.turn, q.under && {under: q.under}) : tableAt(R, q.piece, q.xy, q.turn)), ...more};
  const {piece, wall, s0, hand, over} = q, b = R.edges[wall], s1 = s0 + piece.l; return {name: piece.name, piece, b, s0, s1, s: (s0 + s1) / 2, n: b.n, e: [-b.e[0], -b.e[1]], poly: outline(b, s0, s1, SKIRT_OUT, SKIRT_OUT + piece.d), foot: 0, top: piece.top, hand, over, d: SKIRT_OUT + piece.d, ...more};
})});
export {FILE};
// A room whose sofa found no place is tried once more from the sofa: on each stretch of wall that takes one, the rest
// round it. (Made when the doors of C-126 and C-134 left the port wall too short for the bed of the plan; since both doors
// stand where the print has them, 26 December, neither needs it.) Where another piece was left out, one more order: C-134
// is .06 narrower than C-140, which the plan draws alike, and only so came to the same arrangement with its wardrobe.
// It stands under the marker so that the answers of the other rooms hold: they do not hang on it.
// `heated`: is there a place for the heater, .60 of wall with .45 before it (CLEAR in cabin-wires-rule.mjs), and for the
// switch, on the handle's side of the door, 1.35 up (cabin-first.mjs)? `open`: there where cabin-first.mjs will hang it, by its own words.
function heated(R) {
  const [D] = room(R).doors, by = D.handle + Math.sign(D.handle - (D.h.a + D.h.b) / 2) * .16, plate = outline(D.b, by - .07, by + .07, .003, .40), gate = D.b.at((D.h.a + D.h.b) / 2, 0).slice(0, 2);
  const warm = set => !set.some(c => c.piece.top > 1.24 && meet(c.poly, plate)) && R.edges.some(b => { if (b.side) return false; for (let s = .34; s < b.l - .34; s += .05) { if (b.holes.some(h => s > h.a - .3 && s < h.b + .3 && h.lo < .7)) continue; const front = outline(b, s - .3, s + .3, .003, .47); if (set.some(c => (c.foot ?? 0) < .7 && meet(c.poly, front))) continue; if (lives(R, [...set, {foot: 0, top: .7, poly: outline(b, s - .3, s + .3, .003, .20), piece: {aside: true}}])) return true; } return false; });
  const open = set => { const h = hanger(R, set).hang({wide: .62, lo: .06, hi: .62, out: .20}, (b, s) => (b.side ? .2 : 0) + .3 * Math.min(2, near(b, s, gate))); return !!h && warm(set) && !set.some(c => (c.foot ?? 0) < .7 && meet(c.poly, outline(h.b, h.s - .28, h.s + .28, .003, .47))); };
  return {warm, open};
}
export function settle(id) {
  const was = solve(id), R = shape(id), W = wanted(id);
  if (was.left.length && !was.left.includes('S')) { const q = search(id, {slim: true, first: ['bed', 'T', 'B2', 'W', 'S']}); return q && !q.left.length ? q : was; }
  // Of the ways that keep every piece the nearest to the plan that leaves heater and switch their places.
  const {warm, open} = heated(R);
  // All pieces stand, but the heater has no place, and wardrobe and washstand share a wall (C-126): the two close together
  // and slid along it, the wardrobe narrower if need be, as in C-128; the least that will do.
  if (!was.left.length) {
    const A = was.set.find(c => c.name === 'wardrobe'), B = was.set.find(c => c.name === 'wash'); if (open(was.set) || !A || !B || A.b !== B.b || A.s0 > B.s0) return was;
    const put = (c, piece, s0) => { const s1 = s0 + piece.l, n = {...c, piece, s0, s1, s: (s0 + s1) / 2, poly: outline(c.b, s0, s1, SKIRT_OUT, SKIRT_OUT + piece.d)}, {t} = W.find(w => w.berth === c.for && w.at === c.at); return {...n, off: dist(mid(n), t.n ? [t.p[0] + t.n[0] * n.d / 2, t.p[1] + t.n[1] * n.d / 2] : t.p)}; };
    const zones = room(R).zones, clear = c => !zones.some(z => z.lo < c.top && z.hi > (c.foot ?? 0) && meet(c.poly, z.poly)), tried = [];
    KINDS.W(id).forEach((piece, v) => { for (let i = -6; i <= 6; i++) { const a = put(A, piece, A.s0 + i * .05), b = put(B, B.piece, a.s1 + .01); if (a.s0 > 0 && b.s1 < B.b.l) tried.push({a, b, cost: v * .22 + Math.abs(a.off - A.off) + Math.abs(b.off - B.off)}); } });
    for (const {a, b} of tried.sort((p, q) => p.cost - q.cost)) { const set = was.set.map(c => c === A ? a : c === B ? b : c); if (clear(a) && clear(b) && !set.some((c, i) => set.slice(i + 1).some(o => clash(c, o))) && livable(R, set) && open(set)) return {...was, set}; }
    return was;
  }
  const S = W.find(w => w.code === 'S'), rest = W.filter(w => w !== S), whole = []; let best = null;
  // The longest sofa for each stretch, a step of .3 m from the next, nearest to the plan first.
  const seen = new Set(), sofas = options(R, S, id).filter(o => { const k = `${o.c.b.i}/${Math.round(o.c.s / .3)}`; return !seen.has(k) && seen.add(k); }), of = new Map(rest.filter(w => w.code !== 'c').map(w => [w, options(R, w, id)]));
  for (const slim of [false, true]) { if (best && !best.left.length) break; for (const o of sofas) {
    let beam = [{set: [{...o.c, for: S.berth, at: S.at}], cost: o.cost, left: []}]; if (!livable(R, beam[0].set)) continue;
    for (const w of rest) {
      const next = [], all = of.get(w)?.filter(o => !slim || w.code !== 'bed' || o.c.piece.wide < .8), need = LEFT[w.code];
      for (const q of beam) { next.push({...q, cost: q.cost + need, left: [...q.left, w.berth]}); let n = 0; for (const p of all ?? chairs(R, w, q.set)) if (p.cost < need && !q.set.some(c => clash(c, p.c)) && ++n <= TRY) next.push({set: [...q.set, {...p.c, for: w.berth, at: w.at}], cost: q.cost + p.cost, left: q.left, asks: true}); }
      next.sort((a, b) => a.cost - b.cost); beam = []; for (const n of next) { if (beam.length === BEAM) break; if (!n.asks || livable(R, n.set)) beam.push(n); }
    }
    for (const q of beam) if (q.set.some(c => c.name === 'bed') && !q.left.some(l => /^(12|1|3)$/.test(l)) && !q.left.length) { whole.push(q); if (!best || best.left.length || q.cost < best.cost) best = q; } else if (q.set.some(c => c.name === 'bed') && !q.left.some(l => /^(12|1|3)$/.test(l)) && (!best || q.cost < best.cost)) best = q;
  } }
  best = whole.sort((a, b) => a.cost - b.cost).find(q => warm(q.set)) ?? best;
  return best && best.left.length <= was.left.length ? best : was;
}
const kept = new Map();
// A chair at the angle of its picture: where it stands there, then up to .30 m off, nearest first.
const asPictured = (R, chair, w) => !chair ? [] : Array.from({length: 169}, (_, i) => [(i % 13 - 6) * .05, (Math.floor(i / 13) - 6) * .05]).filter(v => Math.hypot(...v) < .301).sort((a, b) => Math.hypot(...a) - Math.hypot(...b))
  .map(v => { const at = chair.at.map((p, k) => p + v[k]); return {c: {...chairAt(R, at, chair.turn), off: dist(at, w.t.p)}}; }).filter(o => fits(R, o.c.poly, CHAIR.top));
// The furniture of a room: {id, R, kind, n, set, left, walk}. `left`: what the plan has and our room has no place for.
export function plan(id) {
  if (kept.has(id)) return kept.get(id);
  const R = shape(id), a = answers()[id], {set, left} = OWN[id] ? setAfter(id, R, wanted(id), (w, set) => [...asPictured(R, OWN[id].chair, w), ...chairs(R, w, set)]) : a?.of === question(id) ? unpack(R, a) : settle(id), out = {id, R, kind: 'first', n: sleeps(id), reading: reading(id), set, left, walk: walk(R, set)};
  kept.set(id, out); return out;
}
