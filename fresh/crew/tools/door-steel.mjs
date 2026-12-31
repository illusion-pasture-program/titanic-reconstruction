// Does the ship's steel stand in a hinged door? The owner, 25 December: a beam ran through the
// top of the double door of the first-class baggage and cut its lintel off.
//
//   node --max-old-space-size=12000 fresh/crew/tools/door-steel.mjs            how many, by deck and by what is met
//   node --max-old-space-size=12000 fresh/crew/tools/door-steel.mjs --list [re]   every one, or those with `re`
//   ... --work fresh/crew/doors-and-steel.json                                the worklist: rooms, what the plan says, what would clear it
//   ... --only cabins,ways                                                   the doors of these modules
//
// The doors are those that are drawn, whoever draws them: every leaf that moves, in its place and
// at its height, with the frame that is drawn with it. The steel is the list of the ship
// (ship/structure/list.mjs), as rolled: beams, girders, brackets, frames, webs, pillars. Asked are
//   leaf    shut, its whole thickness
//   frame   posts and lintel (only of doors that are set down; a door drawn by its room has its own wall round it)
//   swing   the leaf on its way to 93 degrees, to the side it is hung (ship/door-ways.mjs); to both
//           where nobody knows the side, for there the page opens it away from the walker
// Pipes and ducts: doorways.mjs. The watertight doors slide or drop; their steel is tests/fresh-side.test.js.
import {pathToFileURL} from 'node:url';
import {bodies, boxOf, looked, overlap, DEEP} from './steel-cross.mjs';
import {items} from '../../ship/structure/list.mjs';
import {writeFileSync} from 'node:fs';
import {plan, rooms, roomOf, deckZ, DECKS} from '../../ship/plan.mjs';
import {doorAt} from '../../ship/first-doors.mjs';
import {doorWays} from '../../ship/door-ways.mjs';
import {Doors} from '../../app/doors.ts';

const WIDEST = 1.62, STEPS = 12; // as app/doors.ts opens them, and how often the leaf is looked at on its way
const BRACKET = /bracket|knee/;
export const steel = () => [...looked(), ...items().filter(m => BRACKET.test(m.what) && m.path && m.section)];

// Every leaf that is drawn: {by, a, b (on the floor), z0, z1, t: half its thickness, hung, frame: box or null}
export async function drawnDoors(only) {
  process.env.FRESH_DRAWN = '0';
  const {Ship} = await import('../../ship/core.mjs'), {assemble} = await import('../../ship/modules.mjs'), ship = new Ship(), found = [], kinds = new Map();
  const seen = new Map(), low = new Map(), high = new Map(), wide = new Map(), part = new Map(); let K = 0;
  const each = () => {
    for (let i = 0; i < ship.vleaf.length; i++) { const n = ship.vleaf[i]; if (!n) continue; const l = ship.leaves[n - 1]; if (!l) continue; const [x, y, z] = [ship.pos[i * 3], ship.pos[i * 3 + 1], ship.pos[i * 3 + 2]], L = Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1]) || 1, off = Math.abs((x - l.a[0]) * (l.b[1] - l.a[1]) - (y - l.a[1]) * (l.b[0] - l.a[0])) / L; seen.set(l, 1); low.set(l, Math.min(low.get(l) ?? 99, z)); high.set(l, Math.max(high.get(l) ?? -99, z)); if (off < .04) wide.set(l, Math.max(wide.get(l) ?? 0, off)); part.set(l, ship.parts[l.part]?.id); }
    const k = ship.kinds; if (!k) return;
    // Kinds keep their triangles or lose them after each module, as the build pleases: whatever is there is read once.
    for (let i = 0; i < k.vpart.length; i++) {
      const name = k.parts[k.vpart[i]]?.kind; if (!name) continue; let q = kinds.get(name); if (!q) kinds.set(name, q = {leaves: new Map(), lo: [9, 9, 9], hi: [-9, -9, -9]}); if (q.done) continue;
      const p = [k.pos[i * 3], k.pos[i * 3 + 1], k.pos[i * 3 + 2]], n = k.vleaf[i], l = n && k.leaves[n - 1];
      if (l) { const e = q.leaves.get(l) ?? {lo: 99, hi: -99, t: 0}; q.leaves.set(l, e); e.lo = Math.min(e.lo, p[2]); e.hi = Math.max(e.hi, p[2]); const L = Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1]) || 1, off = Math.abs((p[0] - l.a[0]) * (l.b[1] - l.a[1]) - (p[1] - l.a[1]) * (l.b[0] - l.a[0])) / L; if (off < .04) e.t = Math.max(e.t, off); } else for (let j = 0; j < 3; j++) { q.lo[j] = Math.min(q.lo[j], p[j]); q.hi[j] = Math.max(q.hi[j], p[j]); }
    }
    for (const q of kinds.values()) if (q.leaves.size || q.hi[0] > -9) q.done = true; K++;
  };
  await assemble(ship, {...(only && {only}), each, mesh: false}); each();
  for (const l of seen.keys()) found.push({by: part.get(l), a: l.a, b: l.b, z0: low.get(l), z1: high.get(l), t: wide.get(l) ?? .02, hung: l.hung, frame: null});
  for (const s of ship.placed) {
    const q = kinds.get(s.kind); if (!q?.leaves.size) continue;
    const [x, y, z] = s.p, [sx, sy, sz] = s.scale, c = Math.cos(s.turn), n = Math.sin(s.turn), out = p => [x + p[0] * sx * c - p[1] * sy * n, y + p[0] * sx * n + p[1] * sy * c, z + (p[2] ?? 0) * sz];
    const door = /door/.test(s.kind) && q.hi[2] > 1.5, X = [c, n, 0], Y = [-n, c, 0], F = door ? {top: z + q.hi[2] * sz, foot: z + q.lo[2] * sz, box: boxOf([...out([(q.lo[0] + q.hi[0]) / 2, (q.lo[1] + q.hi[1]) / 2]).slice(0, 2), z + (q.lo[2] + q.hi[2]) / 2 * sz], [X, Y, [0, 0, 1]], [(q.hi[0] - q.lo[0]) / 2 * sx, (q.hi[1] - q.lo[1]) / 2 * sy, (q.hi[2] - q.lo[2]) / 2 * sz])} : null;
    for (const [l, e] of q.leaves) found.push({by: s.kind, a: out(l.a), b: out(l.b), z0: z + e.lo * sz, z1: z + e.hi * sz, t: Math.max(.005, e.t * sy), hung: l.hung, frame: F});
  }
  return found.filter(d => d.z1 - d.z0 > 1.2 && Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]) > .25); // no doors of lockers and cupboards
}

const deckOf = (x, z) => DECKS.reduce((m, d) => { const f = deckZ(d, x); return Number.isFinite(f) && f < z + .5 && f > (m?.f ?? -99) ? {d, f} : m; }, null)?.d ?? '?';
const leafAt = (d, h, angle) => { // the leaf turned by `angle` about its hinge
  const o = h ? d.b : d.a, e = h ? d.a : d.b, u = Math.atan2(e[1] - o[1], e[0] - o[0]) + angle, L = Math.hypot(e[0] - o[0], e[1] - o[1]), X = [Math.cos(u), Math.sin(u), 0];
  return boxOf([o[0] + X[0] * L / 2, o[1] + X[1] * L / 2, (d.z0 + d.z1) / 2], [X, [-X[1], X[0], 0], [0, 0, 1]], [L / 2, d.t, (d.z1 - d.z0) / 2]);
};
const sharp = s => s.X ? s : s.tri ? null : (() => { const d = s.b.map((v, k) => v - s.a[k]), l = Math.hypot(...d), W = d.map(v => v / l), U = Math.abs(W[2]) > .7 ? [1, 0, 0] : [0, 0, 1], u = U.map((v, k) => v - W[k] * (U[0] * W[0] + U[1] * W[1] + U[2] * W[2])), n = Math.hypot(...u), A = u.map(v => v / n), B = [W[1] * A[2] - W[2] * A[1], W[2] * A[0] - W[0] * A[2], W[0] * A[1] - W[1] * A[0]]; return boxOf(s.a.map((v, k) => (v + s.b[k]) / 2), [A, B, W], [s.r, s.r, l / 2]); })();
const deep = (A, s) => { if ([0, 1, 2].some(k => A.lo[k] > s.hi[k] || A.hi[k] < s.lo[k])) return 0; const b = sharp(s); if (b) return Math.max(0, overlap(A, b)); return s.tri.some(p => A.X.every((x, i) => Math.abs(x.reduce((m, v, k) => m + v * (p[k] - A.o[k]), 0)) < A.half[i])) ? .1 : 0; };

// What of the steel is met: [{door, deck, what: leaf | frame | swing, steel, kind, deep, foot: how high over the sill the lowest of it is}]
export function met(doors, members = steel(), ways = doorWays()) {
  const cells = new Map(), sq = v => Math.floor(v / 2);
  for (const m of members) for (const s of bodies(m)) for (let x = sq(s.lo[0]); x <= sq(s.hi[0]); x++) for (let y = sq(s.lo[1]); y <= sq(s.hi[1]); y++) { const k = `${x},${y}`; if (!cells.has(k)) cells.set(k, []); cells.get(k).push({m, s}); }
  const D = new Doors({leaves: [doors.map(d => ({a: d.a, b: d.b, hung: d.hung, part: 0})), []], ways: ways.map(w => [...w.at, ...w.to]), stands: [], placed: 0, kinds: {list: {}}}, new ArrayBuffer(0)), out = [];
  doors.forEach((d, i) => {
    const {way, hinge, turning} = D.list[i], h = hinge[0] === d.b[0] && hinge[1] === d.b[1], L = Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]) + .3, mid = D.list[i].mid, near = new Set();
    for (let x = sq(mid[0] - L * 1.5); x <= sq(mid[0] + L * 1.5); x++) for (let y = sq(mid[1] - L * 1.5); y <= sq(mid[1] + L * 1.5); y++) for (const c of cells.get(`${x},${y}`) ?? []) if (c.s.lo[2] < (d.frame?.top ?? d.z1) && c.s.hi[2] > d.z0 + .05) near.add(c);
    if (!near.size) return; const tell = (what, boxes) => { const by = new Map(); for (const c of near) for (const b of boxes) { const v = deep(b, c.s); if (v > DEEP) { const e = by.get(c.m) ?? {deep: 0, foot: 9}; e.deep = Math.max(e.deep, v); e.foot = Math.min(e.foot, c.s.lo[2] - d.z0); by.set(c.m, e); } } for (const [m, e] of by) out.push({door: i, by: d.by, at: [...mid, d.z0], deck: deckOf(mid[0], d.z0), what, steel: m.id, kind: m.what, ...e, head: d.z1 - d.z0, way}); };
    tell('leaf', [leafAt(d, h, 0)]); if (d.frame) tell('frame', [d.frame.box]);
    if (!turning) tell('swing', (way ? [way] : [1, -1]).flatMap(k => Array.from({length: STEPS}, (_, n) => leafAt(d, h, k * WIDEST * (n + 1) / STEPS))));
  });
  return out;
}

// The doors that meet steel, one entry each, to be worked through. What the plan says of the place:
//   read      the door was read on a drawing of first class (first-doors.mjs)
//   drawn     the plan data has a symbol there
//   inferred  nobody read it: it may move
// `clear` names what alone would clear it, tried on the same steel and with nothing else looked at (furniture,
// pipes, the corner of the wall beyond 'wall'): the other hinge, the other way, or so far along its wall. `who`: the owner for first
// class, whose doors move on his word only (NEEDS-HUMAN-REVIEW.md); else the maker of the room.
export function work(doors, hits, members = steel(), ways = doorWays()) {
  const inRing = (R, x, y) => { let o = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const [a, b] = R[i], [c, d] = R[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) o = !o; } return o; }, by = new Map(); for (const h of hits) by.set(h.door, [...by.get(h.door) ?? [], h]);
  return [...by].map(([i, l]) => {
    const d = doors[i], [x, y, z] = l[0].at, deck = l[0].deck, w = plan.houses[deck].walls.find(w => w.opening?.type === 'door' && Math.hypot((w.p[0] + w.q[0]) / 2 - x, (w.p[1] + w.q[1]) / 2 - y) < .13), L = Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]), e = [(d.b[0] - d.a[0]) / L, (d.b[1] - d.a[1]) / L], n = [-e[1], e[0]];
    const rs = [1, -1].map(k => rooms.find(r => r.d === deck && inRing(roomOf(r.id).ring, x + n[0] * .2 * k, y + n[1] * .2 * k))).filter(Boolean), read = doorAt(x, y, z)?.d, first = !!read || /^first\/|door-panel/.test(d.by) /* so also the lavatories of first class; its galley's working doors are not */ || rs.some(r => /^cabin-[a-e]-/.test(r.id)), near = members.filter(m => m.path.some(p => Math.hypot(p[0] - x, p[1] - y) < 3) || /beam|girder/.test(m.what));
    const at = ways.find(v => v.d === deck && Math.hypot(v.at[0] - x, v.at[1] - y) < .13), way = k => at ? [{...at, at: [at.at[0] + e[0] * k, at.at[1] + e[1] * k, at.at[2]]}] : [], ok = (t, v) => !met([t], near, v).length, on = s => { const q = p => [p[0] + e[0] * s, p[1] + e[1] * s, p[2]]; return {...d, a: q(d.a), b: q(d.b), frame: d.frame && {...d.frame, box: boxOf([d.frame.box.o[0] + e[0] * s, d.frame.box.o[1] + e[1] * s, d.frame.box.o[2]], d.frame.box.X, d.frame.box.half)}}; };
    const clear = [], other = {...d, hung: d.hung === 'b' ? 'a' : 'b'}; if (l.every(h => h.what === 'swing')) { if (d.hung && ok(other, way(0))) clear.push('other hinge'); if (at && ok(d, way(0).map(v => ({...v, to: v.to.map(t => -t)})))) clear.push('other way'); }
    for (let s = .02; s <= .8 && !clear.some(c => c.startsWith('move')); s += .02) for (const k of [1, -1]) if (ok(on(s * k), way(s * k))) { const m = [e[0] * s * k, e[1] * s * k]; clear.push(`move ${Math.abs(m[0]) > Math.abs(m[1]) ? `x ${m[0].toFixed(2)}` : `y ${m[1].toFixed(2)}`}`); break; }
    const says = read ? 'read' : w?.opening.status === 'inferred' ? 'inferred' : w ? 'drawn' : 'hung by its room';
    return {deck, x: +x.toFixed(2), y: +y.toFixed(2), rooms: rs.map(r => r.id), drawnBy: d.by, meets: Object.values(Object.groupBy(l, h => h.steel)).map(g => ({steel: g[0].steel, kind: g[0].kind, ...Object.fromEntries(g.map(h => [h.what, +h.deep.toFixed(3)]))})), plan: says, ...(read && {reading: `${read.verdict}; ${read.place}`}), ...(w?.opening.source && {source: w.opening.source}), clear, who: first ? 'owner: NEEDS-HUMAN-REVIEW' : says === 'inferred' ? 'free to move' : says === 'drawn' ? 'plan clear: look whether the pillar or frame is right, else other hinge or way' : `maker of ${d.by}`};
  }).sort((a, b) => DECKS.indexOf(b.deck) - DECKS.indexOf(a.deck) || a.x - b.x);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const after = k => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1] ?? '.'; }, only = after('--only')?.split(','), re = after('--list'), doors = await drawnDoors(only), hits = met(doors);
  if (re) for (const h of hits.filter(h => new RegExp(re).test(`${h.deck} ${h.by} ${h.steel} ${h.what}`)).sort((a, b) => DECKS.indexOf(a.deck) - DECKS.indexOf(b.deck) || a.at[0] - b.at[0])) console.log(`${h.deck}  ${h.at.map(v => v.toFixed(2)).join(' ')}  ${h.by}  ${h.what} ${h.deep.toFixed(3)} in ${h.steel}, whose foot is ${h.foot.toFixed(2)} over the foot of the leaf; leaf ${h.head.toFixed(2)} high${h.way ? '' : ', way not known'}`);
  if (after('--work')) { const l = work(doors, hits); writeFileSync(after('--work'), '[\n' + l.map(e => JSON.stringify(e)).join(',\n') + '\n]\n'); console.log(`${l.length} doors written to ${after('--work')}`); }
  const n = l => new Set(l.map(h => h.door)).size;
  for (const d of [...new Set(doors.map(d => deckOf((d.a[0] + d.b[0]) / 2, d.z0)))].sort((a, b) => DECKS.indexOf(a) - DECKS.indexOf(b))) { const l = hits.filter(h => h.deck === d); console.log(`${d.padEnd(10)} ${String(doors.filter(q => deckOf((q.a[0] + q.b[0]) / 2, q.z0) === d).length).padStart(5)} leaves, ${String(n(l)).padStart(4)} with steel in them: leaf ${n(l.filter(h => h.what === 'leaf'))}, frame ${n(l.filter(h => h.what === 'frame'))}, swing ${n(l.filter(h => h.what === 'swing'))}   ${[...new Set(l.map(h => h.kind))].map(k => `${k} ${n(l.filter(h => h.kind === k))}`).join(', ')}`); }
  console.log(`${n(hits)} of ${doors.length} leaves have steel in them`); process.exit(hits.length ? 1 : 0);
}
