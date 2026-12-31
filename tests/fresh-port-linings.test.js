// The side lights as the rooms show them: an opening in the lining, a box to the plate, the
// light in it. fresh/ship/lights-inside.mjs.
//
// It draws the whole ship and needs about 9 GB of heap. With the 4 GB node gives by itself it
// dies with "heap out of memory", which is no fault of the ship. Run it with
//   node fresh/crew/tests.mjs fresh-port-linings
// or NODE_OPTIONS=--max-old-space-size=14000.
import test from 'node:test';
import assert from 'node:assert/strict';
import {deckZ, plan} from '../fresh/ship/plan.mjs';
import {STRAIGHT, UNMET, YIELDED} from '../fresh/ship/port-partitions.mjs';
import {Ship} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {half} from '../fresh/ship/sheets.mjs';
import {faceAt} from '../fresh/ship/structure/plates.mjs';
import {seams} from '../fresh/ship/structure/side.mjs';
import {PLATE, lightOf} from '../fresh/ship/structure/lights.mjs';
import {bare, boxed, gapOf, hole, plates, seat, shown, wallFrame} from '../fresh/ship/lights-inside.mjs';

const s = new Ship(); await assemble(s);
const key = p => p.id + (p.y > 0 ? '+' : '-'), byKey = new Map(plan.ports.map(p => [key(p), p])), S = [...shown(s)].map(([k, o]) => ({k, p: byKey.get(k), ...o}));
const at = i => [s.pos[3 * i], s.pos[3 * i + 1], s.pos[3 * i + 2]], sub = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a.reduce((t, v, i) => t + v * b[i], 0);
// What lies more than 1.5 inside the shell is left out, for speed. At 1.0 the lining of f-aft-room-063,
// which stands 1.1 in, was left out as well, and the test looked straight through it (F-s37.95-).
const cells = new Map(); for (let i = 0; i < s.idx.length; i += 3) { const P = [0, 1, 2].map(k => at(s.idx[i + k])), y = P.map(p => p[1]); if (Math.max(...y.map(Math.abs)) < half(P[0][0], P[0][2]) - 1.5) continue; const a = Math.floor(Math.min(...P.map(p => p[0]))), b = Math.floor(Math.max(...P.map(p => p[0]))); if (b - a < 60) for (let x = a; x <= b; x++) { const k = x + (y[0] + y[1] + y[2] > 0 ? '+' : '-'); (cells.get(k) ?? cells.set(k, []).get(k)).push(i); } }
const partOf = i => s.parts[s.vpart[s.idx[i]]].id;
// Everything a line from o meets within `far`, nearest first.
const hits = (o, d, far) => { const out = []; for (const k of new Set([Math.floor(o[0]), Math.floor(o[0] + d[0] * far)])) for (const i of cells.get(k + (o[1] > 0 ? '+' : '-')) ?? []) {
  const a = at(s.idx[i]), e1 = sub(at(s.idx[i + 1]), a), e2 = sub(at(s.idx[i + 2]), a), h = cross(d, e2), q = dot(e1, h); if (Math.abs(q) < 1e-12) continue;
  const c = sub(o, a), u = dot(c, h) / q, r = cross(c, e1), v = dot(d, r) / q, t = dot(e2, r) / q; if (u >= 0 && u <= 1 && v >= 0 && u + v <= 1 && t > 1e-4 && t < far) out.push({t, id: partOf(i)});
} return out.sort((a, b) => a.t - b.t); };

test('every side light forward of the counter is shown once, on its own side, and no old kind is left', () => {
  const lack = plan.ports.filter(p => p.x > 5.5 && !shown(s).has(key(p))).map(key); assert.deepEqual(lack, []);
  const kinds = s.placed.map(q => q.kind); assert.deepEqual(kinds.filter(k => /^(cabins\/light(-square)?|lower\/light)$/.test(k)), []);
  const set = s.placed.filter(q => /side-(light|window)/.test(q.kind)); assert.equal(set.length, S.length);
  // None brings a piece of wall with it: an object takes one light for all of it, and that piece shone like the pane (walk-2, 157).
  assert.deepEqual([...new Set(set.map(q => q.kind).filter(k => !/room=bare/.test(k)))], []);
  for (const side of [-1, 1]) assert.ok(S.filter(o => Math.sign(o.p.y) === side && Math.sign(o.at[1]) === side).length > 500);
});

test('the light hangs in the middle of its hole, on the inner face of the plate', () => {
  for (const o of S) { const {x, z} = o.p, side = Math.sign(o.p.y), q = seat(o.p, o.bare), d = o.at.map((v, i) => v - [x, side * half(x, z), z][i]), off = dot(d, q.out), slip = Math.hypot(...d.map((v, i) => v - off * q.out[i]));
    assert.ok(slip < .01, `${o.k} is ${slip.toFixed(3)} beside its hole`); if (!o.bare) assert.ok(Math.abs(off - faceAt(x, z, side) + PLATE) < .002, o.k); }
});

test('the opening in a lining is where the light is, within a centimetre, and as large as it needs', () => {
  const lined = S.filter(o => o.box); assert.ok(lined.length > 400, String(lined.length));
  for (const o of lined) { const q = seat(o.p), {hole: h, W} = o, along = (o.at[0] - W.o[0]) * W.e[0] + (o.at[1] - W.o[1]) * W.e[1]; assert.ok(Math.abs(h.s - along) < .01, o.k);
    const [w, lo, hi] = q.clear, want = [h.s - w, h.s + w, h.z + lo, h.z + hi], got = [h.a, h.b, h.lo, h.hi]; want.forEach((v, i) => assert.ok(h.cut[i] || Math.abs(v - got[i]) < .01, `${o.k} side ${i}`));
    // Held back by a partition or a cornice, it still shows the light: more than half of it.
    const r = (lightOf(o.p).d ?? lightOf(o.p).w) / 2; assert.ok(h.b > h.s && h.a < h.s && h.hi > h.z && h.lo < h.z && h.b - h.a > r, `${o.k} is all but covered: ${got.map((v, i) => (v - [h.s, h.s, h.z, h.z][i]).toFixed(2))}`); }
});

test('nothing of the room stands before the middle of a light but the leaded and frosted windows', () => {
  const bad = []; for (const o of S) { const q = seat(o.p, o.bare), from = o.at.map((v, i) => v - q.out[i] * .30), h = hits(from, q.out, .285).filter(h => !/^(dining|second-dining)/.test(h.id))[0]; if (h) bad.push(`${o.k} ${o.by} behind ${h.id}`); }
  // Lights that the plan or the photographs put on a partition: they are on the bare plate.
  const known = /^(C-photo-3530-|E-s101\.96-|C-counter-[sp]18\.52)/; assert.deepEqual(bad.filter(b => !known.test(b)), []);
});

test('a partition gives way to a side light and not the light to the partition', () => {
  assert.ok(YIELDED.length > 90, String(YIELDED.length)); for (const y of YIELDED) assert.ok(Math.abs(y.to - y.x) <= .42 && Math.abs(y.y - y.knee) < .9, `${y.d} ${y.x}`);
  for (const u of UNMET) assert.match(u.why, /bulkhead|door/, `${u.d} ${u.x}`);
  // The hole of every pivot light of C is clear of partitions, and it was not moved for one:
  // Stuart has it in the space of frames where it stands.
  for (const p of plan.ports.filter(p => p.d === 'C' && p.kind === 'oval')) { const side = Math.sign(p.y); if (side < 0) assert.ok(Math.abs(p.x - +p.id.split('-').at(-1)) < .47, key(p));
    for (const w of plan.houses.C.walls) for (const v of [w.p, w.q]) if (v[1] * side > Math.abs(p.y) - .3 && Math.abs(w.p[1] - w.q[1]) > .1) assert.ok(Math.abs(v[0] - p.x) > .40, `a partition ends ${Math.abs(v[0] - p.x).toFixed(2)} from ${key(p)}`); }
  // No foot comes out through the plating, and one that went over straight left nothing behind.
  for (const y of YIELDED) for (const w of plan.houses[y.d].walls) if (w.cranked) for (const v of [w.p, w.q]) if (Math.abs(v[0] - y.to) < .002 && v[1] * y.y > 0) {
    // The plan itself has some corners up to .1 outside the plate at the counter: no further than that.
    const past = (x, y_) => Math.abs(y_) - half(x, deckZ(y.d, x) + .02); assert.ok(past(...v) < Math.max(.02, past(y.x, y.y)) + .03, `${y.d} ${v} is outside the ship`); }
  for (const t of STRAIGHT) for (const w of plan.houses[t.d].walls) for (const v of [w.p, w.q]) assert.ok(!(v[1] * t.side > 0 && Math.abs(v[0] - t.x) < .005), `${t.d} ${w.room} still stands at ${v}`);
  // Nor at the ends of the ship, where the side falls out over the deck.
  for (const d of ['D', 'E', 'F']) for (const w of plan.houses[d].walls) { if (w.opening || Math.abs(w.p[1] - w.q[1]) < .1) continue; const v = Math.abs(w.p[1]) > Math.abs(w.q[1]) ? w.p : w.q; if (half(v[0], deckZ(d, v[0]) + .02) - Math.abs(v[1]) > .3) continue;
    for (const p of plan.ports) if (p.d === d && p.y * v[1] > 0 && !UNMET.some(u => u.d === d && Math.abs(u.x - v[0]) < .02)) { const L = lightOf(p); assert.ok(Math.abs(p.x - v[0]) > (L.d ?? L.w) / 2 + .05, `${d} ${w.room} ${v} stands in ${key(p)}`); } }
  for (const y of YIELDED) for (const r of plan.houses[y.d].rooms) assert.ok(!r.ring.some(p => Math.abs(p[0] - y.x) < .003 && Math.abs(p[1] - y.y) < .003), `${r.id} did not follow at ${y.x}`);
});

test('no box comes out in the next room, and no two boxes cross', () => {
  const lined = S.filter(o => o.box), out = [], span = o => { const P = [...o.box.front, ...o.box.mid, ...o.box.back]; return [0, 1, 2].map(k => [Math.min(...P.map(p => p[k])), Math.max(...P.map(p => p[k]))]); };
  let past = 0;
  for (const o of lined) { const q = seat(o.p), side = Math.sign(o.p.y), rows = [o.box.front, o.box.mid, o.box.back], x0 = Math.min(...o.box.front.map(p => p[0])), x1 = Math.max(...o.box.front.map(p => p[0]));
    // The part of the box wider than its opening, looked at from the room side.
    for (const [ai, bi] of [[0, 3], [1, 2]]) for (const r of [1, 2]) for (const t of [.1, .5, .9]) { const [a, b] = [rows[r][ai], rows[r][bi]], P = a.map((v, i) => v + (b[i] - v) * t); if (P[0] > x0 - .02 && P[0] < x1 + .02) continue; past++;
      const X = P[0] + (P[0] < x0 ? .012 : -.012), start = [X, P[1] - side * .45, P[2]], h = hits(start, [0, side, 0], .45 - .004)[0]; if (!h) out.push(`${o.k} ${o.by}: its box is open to the room at ${(P[0] - o.p.x).toFixed(2)}`); }
    void q; }
  assert.ok(past > 500, String(past)); assert.deepEqual([...new Set(out)], []);
  const B = lined.map(o => ({o, b: span(o)})).sort((a, b) => a.b[0][0] - b.b[0][0]), crossed = [];
  for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length && B[j].b[0][0] < B[i].b[0][1] - .001; j++) if ([1, 2].every(k => B[j].b[k][0] < B[i].b[k][1] - .001 && B[i].b[k][0] < B[j].b[k][1] - .001)) crossed.push(`${B[i].o.k} ${B[j].o.k}`);
  assert.deepEqual(crossed, []);
});

test('what reaches past a partition behind the lining cannot be seen from the next room', () => {
  const seen = new Set(); let asked = 0;
  for (const o of S.filter(o => o.box)) { const q = seat(o.p), {hole: h, W} = o; for (const i of [0, 1]) { const u = h.hard[i], k = i ? 1 : -1; if (Math.abs(u - h.s) > q.plate[0] + .05) continue;
    // From beyond the partition (.12 thick at most) to the flange, the box and the corner.
    const at = (s, n, z) => [W.o[0] + W.e[0] * s + W.n[0] * n, W.o[1] + W.e[1] * s + W.n[1] * n, z];
    for (const [s0, n0] of [[.3, .5], [.6, .35], [1.0, .25]]) for (const s1 of [.125, .15, .18, .24]) for (const n1 of [-h.deep + .004]) for (const z of [-.45, -.2, 0, .2, .42]) { if (Math.abs(u + k * s1 - h.s) > q.plate[0]) continue; asked++;
      const A = at(u + k * (.12 + s0), n0, h.z + z * .5), B = at(u + k * s1, n1, h.z + z), d = sub(B, A), l = Math.hypot(...d);
      // C-large-163.33 and 164.28 stand in neighbouring frame spaces, .91 apart, and their
      // flanges are .94 broad: they meet behind the partition, and all between them is flange.
      if (plan.ports.some(p => p !== o.p && p.d === o.p.d && p.side === o.p.side && (Math.abs(p.x - B[0]) < seat(p).plate[0] || Math.abs(p.x - o.p.x) < seat(p).plate[0] + q.plate[0] && (B[0] - p.x) * (B[0] - o.p.x) < 0))) continue;
      if (!hits(A, d.map(v => v / l), l - .003).length) seen.add(`${o.k} ${o.by} at ${(u + k * s1 - h.s).toFixed(2)}, partition ${(u - h.s).toFixed(2)}`); } } }
  // The plan ends the partition of e-2s2 .54 short of the ship's side, so that its end is open.
  // So does that of e-2s6 at x 40.10: it stops at 12.36, where the side is at its foot, and at
  // the light the side is 12.79 out. To be mended in cabins.mjs, not here.
  assert.ok(asked > 100, String(asked)); assert.deepEqual([...seen].filter(t => !t.startsWith('E-s39.78- ')), []);
});

// The strakes of the shell lap behind a flange; seen from inside their backs are not drawn.
test('no partition runs on through a box', () => {
  const bad = new Set(); for (const o of S.filter(o => o.box)) { const {front, mid, back} = o.box; for (const [A, B] of [[front, mid], [mid, back]]) for (const t of [.35, .75]) for (const u of [.3, .5, .7]) { const m = k => A[k].map((v, i) => v + (B[k][i] - v) * t), P = [0, 1].map(e => { const [a, b] = e ? [m(1), m(2)] : [m(0), m(3)]; return a.map((v, i) => v + (b[i] - v) * u); }), d = sub(P[1], P[0]), l = Math.hypot(...d); for (const h of hits(P[0], d.map(v => v / l), l - .006)) if (h.t > .006 && h.id !== o.by && !/^hull\//.test(h.id)) bad.add(`${o.k} ${o.by}: ${h.id}`); } }
  assert.deepEqual([...bad], []);
});

test('the skin of the hull has a hole at every light that the object closes again', () => {
  for (const side of [-1, 1]) { const list = plates(side); assert.equal(list.length, plan.ports.filter(p => Math.sign(p.y) === side && p.x > 5.5).length);
    // No partition closes it over the light of a cabin of C.
    for (const h of list) if (h.p.kind === 'oval') assert.ok(h.a < h.p.x - .355 && h.b > h.p.x + .355, `${key(h.p)}: ${(h.p.x - h.a).toFixed(2)} and ${(h.b - h.p.x).toFixed(2)}`); }
  for (const p of plan.ports.filter(p => p.x > 5.5)) { const h = gapOf(p), r = (lightOf(p).d ?? lightOf(p).w) / 2, q = seat(p, true); assert.ok(h.b - h.a > 2 * r * Math.abs(Math.sin(q.turn)) - .01, key(p)); assert.ok(h.b - h.a < 2 * q.plate[0] + .001 && h.hi - h.lo < q.plate[2] - q.plate[1] + .001, key(p)); }
});

test('the helper turns its faces to the room on both sides of the ship', () => {
  for (const side of [-1, 1]) { const p = plan.ports.find(p => p.d === 'C' && p.kind === 'oval' && Math.sign(p.y) === side && p.x > 90), t = new Ship(); t.props = s.props; t.kinds = s.kinds;
    const y = side * (half(p.x, p.z) - .15), ends = [[p.x - 1, y], [p.x + 1, y]], [P, Q] = side < 0 ? ends : [...ends].reverse(), W = wallFrame(P, Q, [0, -side]), faces = draw => { t.part({id: 'x' + side + Math.random(), parent: 'ship', material: 'white', evidence: 'test', status: 'inferred'}, draw); };
    const tri = from => { const o = []; for (let i = from; i < t.idx.length; i += 3) { const [a, b, c] = [0, 1, 2].map(k => [0, 1, 2].map(n => t.pos[3 * t.idx[i + k] + n])); o.push({n: cross(sub(b, a), sub(c, a)), m: a.map((v, k) => (v + b[k] + c[k]) / 3)}); } return o; };
    // The plate at its back looks inboard; what else lies behind the lining is the box.
    faces(g => boxed(g, p, W, hole(p, W), {mat: 'white'})); for (const f of tri(0)) if (Math.abs(f.n[1]) > 2 * Math.hypot(f.n[0], f.n[2]) && Math.abs(f.m[1]) > Math.abs(y) + .1) assert.ok(f.n[1] * side < 0, 'the plate in the box looks inboard'); else if (Math.abs(f.m[1]) > Math.abs(y) + .004) assert.ok(f.n[0] * (p.x - f.m[0]) + f.n[2] * (p.z - f.m[2]) > 0, 'the box looks to its middle');
    const n = t.idx.length; faces(g => bare(g, {d: 'C', side, a: p.x - 1, b: p.x + 1, foot: () => p.z - 1.7, head: () => p.z + .8, lights: [p], frames: false})); assert.ok(t.idx.length > n); for (const f of tri(n)) {
      // The bare edge of an inner strake lies level on its seam and looks away from that strake
      // (structure/side.mjs); all else looks inboard.
      const edge = Math.abs(f.n[2]) > 3 * Math.abs(f.n[1]) && seams(f.m[0], f.m[2] - .1, f.m[2] + .1).find(s => Math.abs(s.z(f.m[0]) - f.m[2]) < .01);
      if (edge) assert.ok(edge.up ? f.n[2] < 0 : f.n[2] > 0, 'the edge of the strake looks away from it'); else assert.ok(f.n[1] * side < 0, 'the plate looks inboard');
    } }
});
