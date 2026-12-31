// Finds every fitting that goes through another fitting or through a lamp, and every one that is
// screwed across the edge of a panel. The owner's notes 56, 78, 79, 80 and 100 were four of them.
//
//   node fresh/crew/clash-fittings.mjs [pack] [--kind hook,lamp] [--list] [--json file]
//
// `cross`: two things set down with `put` (ship/core.mjs), triangles against triangles. A thing counts as
// going through when a point of it lies deeper than TOL.deep in the other, or an edge of it
// comes in on one side of a face and goes out on the other by more than that. What is made to stand in one another
// is named in MEANT, with the reason; nothing else is let off.
// `edge`: what is screwed to a panelled wall and has the edge of a moulding or a step under its plate.
// `run`: a cable, casing or pipe drawn as a part, not as a thing, that goes through a lamp.
//
// The same functions take a ship in memory: sceneOf(ship) for a test, scene(pack) for a finished pack.
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {partOf} from '../app/bits.ts';

export const TOL = {deep: .008, relief: .003, near: .02};
const S = 8, SPOT = 20, hyp = Math.hypot;
export const bare = k => k.replace(/[@!^].*$/, '');
// (`second/shade` and `restaurant/shade` are unseen blocks that only stop light: neither lamps nor fittings.)
export const LAMP = /^(?!\w+\/shade$)(?:.*\/)?[a-z-]*(lamp|bulb|globe|lantern|electrolier|sconce|bead-bowl|shade)[a-z0-9-]*$|(dining|restaurant|second)\/bowl/;
// Small things of the rooms and passages: what stands, hangs or lies there. Not the parts of machines, the outside or the steel.
export const FITTING = /^(prop\/(?!engine|main-|deck-|davit|lifeboat|boat-|winch|crane|capstan|anchor|stokehold|furnace|steering|funnel|rudder|screw|watertight|side-light|side-window|windlass|cable-holder|galley|stow|generating|dynamo|coal|cargo|newel|dome|beam-leaf|rail-leaf|hall-frieze|column|smoking-carving|balustrade|stair-console|hoist|thermotank|sirocco|hydrant|hose|hand-rail|water-gauge|telegraph|boiler|crane)|cabins?\/|lower\/(?!rivet|bulb|vent)|lifebelts\/|furnish\/|second\/(?!rivets|lapRivets|iron|baluster|square|colon|console|cart|newel|finial|elbow|shade$)|first\/|ways\/(?!post)|purser\/|marconi\/|bridge\/)/;
// Pairs that are made to go into one another: [one, other, why].
export const MEANT = [
  [/^lifebelts\/(strap|bearer|rack)$/, /^lifebelts\/(strap|bearer|rack)$/, 'one rack, bolted together'],
  [/^prop\/lifebelt$/, /^prop\/lifebelt$/, 'soft; they lie in a heap'],
  [/^prop\/lifebelt$/, /^lifebelts\/|wardrobe|rack/, 'soft; it lies on it'],
  [/^cabins\/door/, /^cabins\/door|door-number|passage-door|corridor/, 'plates and boards of one door'],
  [/^cabin\/(stem|stem-foot|rod|rings)/, /^cabin\/|curtain-second|berths|sofa/, 'rod, its rings and what holds it'],
  [/curtain/, /curtain|cabin\/(rod|rings)|berths|sofa-berth|berth-pullman/, 'cloth that hangs round its bed'],
  [/^second\/(cover|cruet|posy)|^prop\/vase-flowers/, /^second\/table|parlour-table/, 'stands or lies on the cloth, which gives'],
  [/crewhook/, /^lower\/(jacket|oilskin)/, 'hangs on it'],
  [/bedding-cabin/, /bed-(scroll|lattice)/,'the mattress lies in the frame; the pillows are measured apart, see pillows()'],
];
const meant = (a, b) => MEANT.find(([p, q]) => p.test(a) && q.test(b) || p.test(b) && q.test(a));

// --- a scene: {kinds: name => {pos, idx, lo, hi}, set: [{kind, p, turn, scale, part}], tri(box)} ----------------
const shape = (F, I, from, stride = S) => { const pos = [], idx = [], at = new Map(); for (const [a, n] of from) for (let i = a; i < a + n; i++) { const v = I[i]; let k = at.get(v); if (k === undefined) { k = pos.length / 3; at.set(v, k); pos.push(F[v * stride], F[v * stride + 1], F[v * stride + 2]); } idx.push(k); } const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < pos.length; i++) { lo[i % 3] = Math.min(lo[i % 3], pos[i]); hi[i % 3] = Math.max(hi[i % 3], pos[i]); } return {pos, idx, lo, hi}; };
export function scene(name) {
  const dir = new URL(`../../public/${name}/`, import.meta.url); if (!existsSync(new URL('ship.json', dir))) throw Error(`There is no built ship in public/${name}`);
  const raw = f => { const b = readFileSync(new URL(f, dir)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }, pack = JSON.parse(readFileSync(new URL('ship.json', dir), 'utf8'));
  const kb = raw('kinds.bin'), KF = new Float32Array(kb, 0, pack.kinds.vertices * S), KI = new Uint32Array(kb, pack.kinds.vertices * 32, pack.kinds.indices), sp = new Float32Array(raw('spots.bin')), su = new Uint32Array(sp.buffer), made = new Map(), set = [];
  for (const g of pack.stands) for (let n = g.first; n < g.first + g.count; n++) { const w = n * SPOT; set.push({kind: g.kind, p: [sp[w], sp[w + 1], sp[w + 2]], turn: sp[w + 3], scale: [sp[w + 4], sp[w + 5], sp[w + 6]], part: pack.parts[partOf(su[w + 7])]?.id ?? '', out: g.out}); }
  const gb = raw('geometry.bin'), U = new Uint32Array(gb, 0, pack.vertices * S), GI = new Uint32Array(gb, pack.vertices * 32, pack.indices);
  return {name, set, partAt: () => i => partOf(U[GI[i] * S + 7]), kinds: k => made.get(k) ?? made.set(k, shape(KF, KI, pack.kinds.list[k].ranges.map(r => [r.from, r.count]))).get(k), world: () => ({F: new Float32Array(gb, 0, pack.vertices * S), stride: S, I: new Uint32Array(gb, pack.vertices * 32, pack.indices), parts: pack.parts})};
}
export function sceneOf(ship) {
  const K = ship.kinds, F = Float64Array.from(K.pos), made = new Map();
  return {name: 'in memory', set: ship.placed.map(q => ({kind: q.kind, p: q.p, turn: q.turn, scale: q.scale, part: ship.parts[q.part].id})), kinds: k => made.get(k) ?? made.set(k, (p => shape(F, K.idx, [[p.from, p.to - p.from]], 3))(K.byId.get('kind/' + k))).get(k), world: () => ({F: ship.pos, stride: 3, I: ship.idx, parts: ship.parts})};
}

// --- one against the other ----------------------------------------------------------------------------------------
const into = (q, o) => { const c = Math.cos(q.turn), s = Math.sin(q.turn), [a, b, h] = q.scale; return p => { const x = p[0] * a, y = p[1] * b; const X = x * c - y * s + q.p[0], Y = x * s + y * c + q.p[1], Z = p[2] * h + q.p[2]; return [X - o[0], Y - o[1], Z - o[2]]; }; };
function body(sc, q, o) { const k = sc.kinds(q.kind), f = into(q, o), P = new Float64Array(k.pos.length); for (let i = 0; i < k.pos.length; i += 3) { const v = f([k.pos[i], k.pos[i + 1], k.pos[i + 2]]); P[i] = v[0]; P[i + 1] = v[1]; P[i + 2] = v[2]; } return {P, I: k.idx}; }
const boxOf = (sc, q) => { const k = sc.kinds(q.kind); if (q.box) return q.box; const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], f = into(q, [0, 0, 0]); for (let i = 0; i < 8; i++) { const v = f([i & 1 ? k.hi[0] : k.lo[0], i & 2 ? k.hi[1] : k.lo[1], i & 4 ? k.hi[2] : k.lo[2]]); for (let j = 0; j < 3; j++) { lo[j] = Math.min(lo[j], v[j]); hi[j] = Math.max(hi[j], v[j]); } } return q.box = {lo, hi}; };
// Triangles of a body that reach into a box.
const within = (B, lo, hi) => { const out = []; for (let i = 0; i < B.I.length; i += 3) { let ok = true; for (let k = 0; ok && k < 3; k++) { const a = B.P[B.I[i] * 3 + k], b = B.P[B.I[i + 1] * 3 + k], c = B.P[B.I[i + 2] * 3 + k]; ok = Math.min(a, b, c) <= hi[k] && Math.max(a, b, c) >= lo[k]; } if (ok) out.push(i); } return out; };
const at = (B, v) => [B.P[v * 3], B.P[v * 3 + 1], B.P[v * 3 + 2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// How far along p to q it meets the triangle, 0 to 1, or null; `side` +1 from the front.
function hit(p, d, a, b, c) { const u = sub(b, a), v = sub(c, a), h = cross(d, v), det = dot(u, h); if (Math.abs(det) < 1e-14) return null; const t = sub(p, a), s = dot(t, h) / det; if (s < 0 || s > 1) return null; const q = cross(t, u), r = dot(d, q) / det; if (r < 0 || s + r > 1) return null; const l = dot(v, q) / det; return {l, side: det > 0 ? 1 : -1}; }
function off(p, a, b, c) { // distance of a point from a triangle
  const ab = sub(b, a), ac = sub(c, a), n = cross(ab, ac), L = hyp(...n); if (L > 1e-12) { const w = sub(p, a), g = dot(cross(ab, w), n) / L / L, e = dot(cross(w, ac), n) / L / L; if (g >= 0 && e >= 0 && g + e <= 1) return Math.abs(dot(w, n)) / L; }
  let m = 1e9; for (const [u, v] of [[a, b], [b, c], [c, a]]) { const d = sub(v, u), l = dot(d, d) || 1, t = Math.max(0, Math.min(1, dot(sub(p, u), d) / l)); m = Math.min(m, hyp(p[0] - u[0] - d[0] * t, p[1] - u[1] - d[1] * t, p[2] - u[2] - d[2] * t)); } return m;
}
// The triangles of a body in upright columns over a breadth of floor: what a line up from a point can meet.
const COLS = 24, OFF = [1.7e-5, 2.3e-5], UP = [0, 0, 1], ENOUGH = .04; // the point is moved by a hair, so that no line runs along an edge; deeper than ENOUGH nobody asks how deep
function columns(B, lo, hi) {
  const cell = Array.from({length: COLS * COLS}, () => []), w = [0, 1].map(k => Math.max(1e-4, hi[k] - lo[k]) / COLS), no = (v, k) => Math.floor((v - lo[k]) / w[k]);
  for (let i = 0; i < B.I.length; i += 3) { const [a, b, c] = [B.I[i] * 3, B.I[i + 1] * 3, B.I[i + 2] * 3], r = [0, 1].map(k => [Math.max(0, no(Math.min(B.P[a + k], B.P[b + k], B.P[c + k]) - 1e-4, k)), Math.min(COLS - 1, no(Math.max(B.P[a + k], B.P[b + k], B.P[c + k]) + 1e-4, k))]); for (let x = r[0][0]; x <= r[0][1]; x++) for (let y = r[1][0]; y <= r[1][1]; y++) cell[x * COLS + y].push(i); }
  return p => { const x = no(p[0], 0), y = no(p[1], 1); return x < 0 || y < 0 || x >= COLS || y >= COLS ? [] : cell[x * COLS + y]; };
}
// How deep A goes into B: the points of A inside B, by the faces a line up from them passes, and the edges of A that go right through.
function depth(A, ta, B, tb) {
  let deep = 0, where = null; if (!ta.length || !tb.length) return {deep, where};
  // The breadth in which the two can meet: the triangles of B that were picked, all of them whole.
  const T = tb.map(i => { const t = [at(B, B.I[i]), at(B, B.I[i + 1]), at(B, B.I[i + 2])]; t.lo = [0, 1, 2].map(k => Math.min(t[0][k], t[1][k], t[2][k])); t.hi = [0, 1, 2].map(k => Math.max(t[0][k], t[1][k], t[2][k])); return t; }), seen = new Set(), edges = new Set(), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const t of T) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], t.lo[k]); hi[k] = Math.max(hi[k], t.hi[k]); }
  const above = columns(B, lo, hi);
  for (const i of ta) for (let k = 0; k < 3 && deep < ENOUGH; k++) { const v = A.I[i + k], w = A.I[i + (k + 1) % 3], p = at(A, v);
    if (!seen.has(v)) { seen.add(v); const o = [p[0] + OFF[0], p[1] + OFF[1], p[2]]; let n = 0; for (const j of above(o)) { const h = hit(o, UP, at(B, B.I[j]), at(B, B.I[j + 1]), at(B, B.I[j + 2])); if (h && h.l > 0) n -= h.side; } if (n > 0) { let m = 1e9; for (const t of T) { if (m > deep) m = Math.min(m, off(p, ...t)); } if (m > deep && m < 1) { deep = m; where = p; } } }
    const e = v < w ? v * 1e7 + w : w * 1e7 + v; if (edges.has(e)) continue; edges.add(e); const q = at(A, w), d = sub(q, p), L = hyp(...d); if (L < 2 * TOL.deep) continue;
    for (const t of T) { if (Math.max(p[0], q[0]) < t.lo[0] || Math.min(p[0], q[0]) > t.hi[0] || Math.max(p[1], q[1]) < t.lo[1] || Math.min(p[1], q[1]) > t.hi[1] || Math.max(p[2], q[2]) < t.lo[2] || Math.min(p[2], q[2]) > t.hi[2]) continue; const h = hit(p, d, ...t); if (!h || h.l < 0 || h.l > 1) continue; const n = cross(sub(t[1], t[0]), sub(t[2], t[0])), l = hyp(...n) || 1, s = Math.min(Math.abs(dot(sub(p, t[0]), n)), Math.abs(dot(sub(q, t[0]), n))) / l; if (s > deep) { deep = Math.min(s, .5); where = p.map((c, j) => c + d[j] * h.l); } } }
  return {deep, where};
}
export function between(sc, a, b) {
  const A = boxOf(sc, a), B = boxOf(sc, b), lo = [0, 1, 2].map(k => Math.max(A.lo[k], B.lo[k])), hi = [0, 1, 2].map(k => Math.min(A.hi[k], B.hi[k])); if (lo.some((v, k) => hi[k] - v < THIN)) return null;
  const o = lo, l = [-1e-6, -1e-6, -1e-6], h = hi.map((v, k) => v - o[k] + 1e-6), P = body(sc, a, o), Q = body(sc, b, o), p = within(P, l, h), q = within(Q, l, h); if (!p.length || !q.length) return null;
  const u = depth(P, p, Q, q), v = u.deep >= ENOUGH ? {deep: 0} : depth(Q, q, P, p), w = u.deep >= v.deep ? u : v; return w.deep > TOL.deep ? {deep: w.deep, at: w.where.map((c, k) => c + o[k])} : null;
}
const CELL = 1.5, THIN = .002; // a strap of 5 mm can go right through a lamp
export function crossing(sc, {only = null} = {}) {
  const set = sc.set.filter(q => !q.out && (LAMP.test(bare(q.kind)) || FITTING.test(q.kind))), grid = new Map(), found = [], kept = new Map();
  set.forEach((q, i) => { const b = boxOf(sc, q); for (let x = Math.floor(b.lo[0] / CELL); x <= Math.floor(b.hi[0] / CELL); x++) for (let y = Math.floor(b.lo[1] / CELL); y <= Math.floor(b.hi[1] / CELL); y++) for (let z = Math.floor(b.lo[2] / CELL); z <= Math.floor(b.hi[2] / CELL); z++) { const k = x + ',' + y + ',' + z; (grid.get(k) ?? grid.set(k, []).get(k)).push(i); } });
  const did = new Set(); for (const list of grid.values()) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = set[list[i]], b = set[list[j]], key = list[i] * 2e5 + list[j]; if (did.has(key)) continue; did.add(key); if (only && !only.test(a.kind) && !only.test(b.kind)) continue;
    const A = boxOf(sc, a), B = boxOf(sc, b); if ([0, 1, 2].some(k => Math.min(A.hi[k], B.hi[k]) - Math.max(A.lo[k], B.lo[k]) < THIN)) continue; const [p, q] = [bare(a.kind), bare(b.kind)]; if (meant(p, q)) continue;
    // The same two, standing to each other in the same way, are worked out once.
    const c = Math.cos(a.turn), s = Math.sin(a.turn), d = sub(b.p, a.p), rel = [a.kind, b.kind, ...a.scale, ...b.scale, d[0] * c + d[1] * s, d[1] * c - d[0] * s, d[2], Math.cos(b.turn - a.turn), Math.sin(b.turn - a.turn)].map(v => typeof v === 'number' ? v.toFixed(3) : v).join('|');
    let r = kept.get(rel); if (r === undefined) { const g = between(sc, a, b); r = g && {deep: g.deep}; kept.set(rel, r); if (r) r.first = g.at; } if (r) found.push({check: 'cross', a, b, deep: r.deep, lamp: LAMP.test(p) || LAMP.test(q)});
  }
  return found;
}
// Pillows against the head and the posts of their bed: the points of the bedding over the mattress that lie in the wood.
export function pillows(sc) {
  const beds = sc.set.filter(q => /^prop\/bed-(scroll|lattice)/.test(q.kind)), found = [], kept = new Map();
  for (const q of sc.set) if (/^prop\/bedding-cabin/.test(q.kind)) { const b = beds.find(b => hyp(...sub(b.p, q.p)) < .05); if (!b) continue; const key = b.kind + q.kind; if (!kept.has(key)) { const o = q.p, A = body(sc, q, o), B = body(sc, b, o), up = i => A.P[A.I[i] * 3 + 2] > .62, t = within(A, [-9, -9, .62], [9, 9, 9]).filter(up); kept.set(key, depth(A, t, B, within(B, [-9, -9, .55], [9, 9, 9]))); } const r = kept.get(key); if (r.deep > TOL.deep) found.push({check: 'pillow', a: q, b, deep: r.deep}); }
  return found;
}
// Triangles of the ship itself, by cell, and only near places asked for.
function near(sc, boxes, want = () => true) {
  const {F, stride, I, parts} = sc.world(), grid = new Map(), res = boxes.map(() => []), G = 1; boxes.forEach((b, i) => { for (let x = Math.floor(b.lo[0] / G); x <= Math.floor(b.hi[0] / G); x++) for (let y = Math.floor(b.lo[1] / G); y <= Math.floor(b.hi[1] / G); y++) { const k = (x + 50) * 4096 + y + 100; (grid.get(k) ?? grid.set(k, []).get(k)).push(i); } });
  const ids = parts.map(p => want(p) ? p.id : null), seen = new Int32Array(boxes.length).fill(-1);
  // The part of a triangle: by the vertex where a pack is read (its order is not that of the parts), by the run of the part in memory.
  const partAt = sc.partAt?.() ?? (() => { const of = new Int32Array(I.length / 3).fill(-1); parts.forEach((p, n) => { for (let i = p.from; i < p.to; i += 3) if (of[i / 3] < 0 || parts[of[i / 3]].from < p.from) of[i / 3] = n; }); return i => of[i / 3]; })();
  for (let i = 0; i < I.length; i += 3) { const a = I[i] * stride, b = I[i + 1] * stride, c = I[i + 2] * stride, x0 = Math.min(F[a], F[b], F[c]), x1 = Math.max(F[a], F[b], F[c]), y0 = Math.min(F[a + 1], F[b + 1], F[c + 1]), y1 = Math.max(F[a + 1], F[b + 1], F[c + 1]);
    for (let x = Math.floor(x0 / G); x <= Math.floor(x1 / G); x++) for (let y = Math.floor(y0 / G); y <= Math.floor(y1 / G); y++) { const list = grid.get((x + 50) * 4096 + y + 100); if (list) for (const n of list) { if (seen[n] === i) continue; const q = boxes[n]; if (x1 < q.lo[0] || x0 > q.hi[0] || y1 < q.lo[1] || y0 > q.hi[1] || Math.max(F[a + 2], F[b + 2], F[c + 2]) < q.lo[2] || Math.min(F[a + 2], F[b + 2], F[c + 2]) > q.hi[2]) continue; seen[n] = i; const id = ids[partAt(i)]; if (id != null) res[n].push({v: [a, b, c].map(v => [F[v], F[v + 1], F[v + 2]]), part: id}); } } }
  return res;
}
// Screwed to a wall: x out of the wall, plate at x = 0. [kind, half breadth, foot, head] of what touches the wall.
export const PLATES = [[/^prop\/hook-/, .0, 0, 0], [/^prop\/push-bell/, 0, 0, 0], [/^prop\/switch-door/, 0, 0, 0], [/^prop\/switch-plate/, 0, 0, 0], [/^lower\/(crewhook|hook|notice)$/, 0, 0, 0]];
// The step in the wall under the plate of a thing: how far the surface behind it goes in or out. The plate is what of the thing lies within .004 of the wall.
export function edges(sc) {
  const set = sc.set.filter(q => !q.out && PLATES.some(([k]) => k.test(q.kind))), foot = new Map(), feet = q => foot.get(q.kind) ?? foot.set(q.kind, (() => { const {pos} = sc.kinds(q.kind), P = []; for (let i = 0; i < pos.length; i += 3) if (pos[i] < .004) P.push([pos[i + 1], pos[i + 2]]); return P.length ? {y0: Math.min(...P.map(p => p[0])), y1: Math.max(...P.map(p => p[0])), z0: Math.min(...P.map(p => p[1])), z1: Math.max(...P.map(p => p[1]))} : null; })()).get(q.kind), use = set.filter(feet), found = [];
  const got = near(sc, use.map(q => { const b = boxOf(sc, q); return {lo: b.lo.map(v => v - .03), hi: b.hi.map(v => v + .03)}; }));
  use.forEach((q, i) => { const c = Math.cos(q.turn), s = Math.sin(q.turn), f = feet(q), T = got[i].map(t => t.v.map(v => { const d = sub(v, q.p); return [d[0] * c + d[1] * s, d[1] * c - d[0] * s, d[2]]; })), X = [];
    for (let y = 0; y <= 6; y++) for (let z = 0; z <= 6; z++) { const p = [.03, (f.y0 + (f.y1 - f.y0) * y / 6) * q.scale[1], (f.z0 + (f.z1 - f.z0) * z / 6) * q.scale[2]]; let l = Infinity; for (const t of T) { const h = hit(p, [-1, 0, 0], ...t); if (h && h.l > 0 && h.l < .06) l = Math.min(l, h.l); } X.push(.03 - l); }
    const fine = X.filter(Number.isFinite); if (fine.length < X.length / 2) return; const step = Math.max(...fine) - Math.min(...fine); if (step > TOL.relief) found.push({check: 'edge', a: q, b: {kind: 'panel'}, deep: step}); });
  return found;
}
// Cables, casings and pipes drawn as parts, through a lamp set down as a thing.
export const LINES = /casing|cable|wires?\b|\/pipe|\/duct|main|branch|trunk|supply|waste/i;
export function lines(sc, only = LINES) {
  const set = sc.set.filter(q => !q.out && LAMP.test(bare(q.kind))), got = near(sc, set.map(q => boxOf(sc, q)), p => only.test(p.id) && !/^(machinery|boilers)/.test(p.id)), found = [];
  set.forEach((q, i) => { if (!got[i].length) return; const o = boxOf(sc, q).lo, B = body(sc, q, o), hi = boxOf(sc, q).hi.map((v, k) => v - o[k]), by = new Map(); for (const t of got[i]) (by.get(t.part) ?? by.set(t.part, []).get(t.part)).push(t.v); for (const [part, list] of by) { const A = {P: Float64Array.from(list.flat(1).flatMap(v => sub(v, o))), I: Uint32Array.from({length: list.length * 3}, (_, k) => k)}, ta = within(A, [0, 0, 0], hi); if (!ta.length) continue; const u = depth(A, ta, B, within(B, [0, 0, 0], hi)), w = depth(B, within(B, [0, 0, 0], hi), A, ta), d = Math.max(u.deep, w.deep); if (d > TOL.deep) found.push({check: 'run', a: q, b: {kind: part, part}, deep: d, lamp: true}); } });
  return found;
}
export const sweep = (sc, how = {}) => [crossing, pillows, edges, lines].flatMap(f => { const t = Date.now(), r = f(sc, f === crossing ? how : undefined); if (process.env.TIMES) console.error(f.name, r.length, ((Date.now() - t) / 1000).toFixed(1) + ' s'); return r; });
export function tally(found) { const by = new Map(); for (const f of found) { const k = f.check + '  ' + (f.check === 'run' ? [bare(f.a.kind), f.b.kind.replace(/\/[^/]*$/, '')] : [bare(f.a.kind), bare(f.b.kind)].sort()).join('  <>  '), m = by.get(k) ?? by.set(k, {k, n: 0, deep: 0, one: f}).get(k); m.n++; if (f.deep > m.deep) { m.deep = f.deep; m.one = f; } } return [...by.values()].sort((a, b) => b.n - a.n); }

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), opt = k => { const i = a.indexOf('--' + k); return i < 0 ? null : a.splice(i, 2)[1]; }, flag = k => { const i = a.indexOf('--' + k); return i >= 0 && !!a.splice(i, 1); }, kind = opt('kind'), file = opt('json'), list = flag('list'), sc = scene(a[0] ?? 'fresh-v7'), t = Date.now();
  const found = sweep(sc, {only: kind && new RegExp(kind.split(',').join('|'))}), T = tally(found);
  for (const m of T) console.log(String(m.n).padStart(5), (m.deep * 1000).toFixed(0).padStart(4) + ' mm', m.k, ' e.g.', m.one.a.p.map(v => v.toFixed(2)).join(' '), m.one.a.part);
  console.log(`${found.length} in all, ${found.filter(f => f.lamp).length} of them through a lamp; ${sc.set.length} things in ${sc.name}, ${((Date.now() - t) / 1000).toFixed(0)} s`);
  if (list) for (const f of found) console.log(f.check, f.a.kind, f.b.kind, (f.deep * 1000).toFixed(0), f.a.p.map(v => v.toFixed(2)).join(' '), f.a.part);
  if (file) writeFileSync(file, JSON.stringify(found.map(f => ({check: f.check, a: f.a.kind, b: f.b.kind, deep: +f.deep.toFixed(4), at: f.a.p, part: f.a.part, other: f.b.part})), null, 1));
}
