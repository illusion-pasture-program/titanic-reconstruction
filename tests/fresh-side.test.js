// The openings of the ship's side as drawn, against the table measured in Stuart and st0386.
// A hole is felt for with short rays that end just inside the plate, so frame, glass and
// room do not count. Sizes hold to .08 m, places to .15 m; what does not is named with its reason.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {plan, deckZ, JOINTS, frameX} from '../fresh/ship/plan.mjs';
import {readings, hullHalf} from '../fresh/ship/readings.mjs';
import {french, FRENCH_FOOT} from '../fresh/ship/props/_deck-window.mjs';
import {A_POSTS, A_SCREEN, A_WINDOWS, B_WINDOWS, B_HALF, C_LIGHTS, FORE_PORT, FRAME, FRONT, HANG, SWEEPS, aWindows} from '../fresh/ship/side.mjs';
import {MIDDLES, middlesFor} from '../fresh/ship/port-frames.mjs';
import {aHalf, edgeHalf} from '../fresh/ship/sheets.mjs';
import {check} from '../fresh/ship/rules.mjs';
import {A_SIDE_POSTS} from '../fresh/ship/front.mjs';
import {SITES} from '../fresh/ship/rooms/machinery-doors.mjs';

const ship = (async () => { const s = new Ship(); await assemble(s, {only: ['hull', 'front', 'upper', 'cabins']}); return s; })();
const EDGE = readings.wing.edge;

// Triangles that stand in the ship's side, by metre of length.
const near = (async () => {
  const s = await ship, by = new Map(), P = s.pos, I = s.idx;
  for (const r of s.parts) if (/^(front|upper|cabins)\//.test(r.id)) for (let t = r.from; t < r.to; t += 3) {
    const v = [0, 1, 2].map(k => { const i = I[t + k] * 3; return [P[i], P[i + 1], P[i + 2]]; }); if (!v.some(p => Math.abs(p[1]) > 13.4)) continue;
    const xs = v.map(p => p[0]); for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) (by.get(x) ?? by.set(x, []).get(x)).push(v);
  }
  return by;
})();
// Is there plate at [x, z] between the open air and half breadth y, on side k?
const solid = (by, x, z, y, k) => (by.get(Math.floor(x)) ?? []).some(([a, b, c]) => {
  const d = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]); if (Math.abs(d) < 1e-12) return false;
  const u = ((x - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (z - a[2])) / d, v = ((b[0] - a[0]) * (z - a[2]) - (x - a[0]) * (b[2] - a[2])) / d; if (u < 0 || v < 0 || u + v > 1) return false;
  const Y = k * (a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1])); return Y > y && Y < 14.7;
});
// The hole about a point: left, right, sill and head, to a centimetre.
function hole(by, x, z, y, k) {
  if (solid(by, x, z, y, k)) return null;
  const go = (dx, dz) => { let n = 0; while (n < 200 && !solid(by, x + dx * n, z + dz * n, y, k)) n++; return n * .01; };
  const l = go(-.01, 0), r = go(.01, 0), f = go(0, -.01), h = go(0, .01); return {x: x + (r - l) / 2, w: l + r, lo: z - f, h: f + h};
}
const face = x => (x > 155.6 ? Math.min(B_HALF, hullHalf(x, deckZ('B', x))) : 13.83) - .015;

test('the windows of A have the measured size and place', async () => {
  const by = await near; assert.equal(aWindows().length, 42);
  for (const w of aWindows()) for (const k of [-1, 1]) {
    const o = hole(by, w.x, deckZ('A', w.x) + w.sill + w.h / 2, EDGE - .015, k), n = `A ${w.x} side ${k}`; assert.ok(o, n + ' is blind');
    // The frame lies flush in the plate, so what is open here is the dark of the window itself, as it was read.
    assert.ok(Math.abs(o.x - w.x) < .15 && Math.abs(o.w - A_WINDOWS.w) < .04 && Math.abs(o.h - A_WINDOWS.h) < .04 && Math.abs(o.lo - deckZ('A', w.x) - w.sill) < .08, `${n}: ${JSON.stringify(o)}`);
  }
});

// The partitions of the plan stand where these windows would lie: the wall won, by this much.
const B_KEPT = {168.99: .21, 172.70: .17, 174.52: .22, 186.54: .20};
test('the windows of B to starboard have the measured size and place', async () => {
  const by = await near, odd = [];
  for (const w of B_WINDOWS) {
    const z = deckZ('B', w.x) + w.sill + w.h / 2, o = hole(by, w.x, z, face(w.x), -1); if (!o) { odd.push(`${w.x} is blind`); continue; }
    const off = Math.abs(o.x - w.x), may = B_KEPT[w.x] ?? .15;
    if (off > may + .01 || Math.abs(o.w - w.w) > .08 || Math.abs(o.h - w.h) > .08 || Math.abs(o.lo - deckZ('B', w.x) - w.sill) > .08) odd.push(`${w.x}: ${JSON.stringify(o)}`);
  }
  assert.deepEqual(odd, []);
});

test('no window of B is larger than those measured, on either side', () => {
  for (const w of plan.houses.B.walls) if (w.opening?.type === 'window' && w.p[1] === w.q[1] && Math.abs(w.p[1]) > 13.5) {
    const {start, end, height, sill} = w.opening; assert.ok(end - start < .8 && height < .95 && sill > 1.15, `${start.toFixed(2)} at ${w.p[1]}: ${(end - start).toFixed(2)} x ${height}, sill ${sill}`);
  }
});

test('the side lights of C to starboard stand where the photographs show them', () => {
  const P = plan.ports.filter(p => p.d === 'C' && p.side < 0 && p.x > 40 && p.x < 204);
  assert.equal(P.length, C_LIGHTS.large.length + C_LIGHTS.small.length + C_LIGHTS.tall.length);
  for (const k of ['large', 'small', 'tall']) for (const x of C_LIGHTS[k]) { // in the middle of the frame space where it was read; the tall ones, which are framed, as read
    const p = P.find(p => p.id === `C-${k}-${x.toFixed(2)}`); assert.ok(p, `${k} ${x}`); assert.ok(k === 'tall' ? Math.abs(p.x - x) < .16 : MIDDLES.some(m => Math.abs(m - p.x) < 1e-3) && Math.abs(p.x - x) < .4575 + .01, `${k} ${x}: ${p.x}`); }
  for (const p of P.filter(p => p.kind === 'box')) assert.ok(Math.abs(p.b - .76) < .08 && Math.abs(p.z - deckZ('C', p.x) - C_LIGHTS.tallMid) < .08, `tall light at ${p.x}`);
  for (const p of P.filter(p => p.kind !== 'box')) assert.ok(Math.abs(p.z - deckZ('C', p.x) - C_LIGHTS.mid(p.x)) < .05, `light at ${p.x}`);
  // Read in Stuart, middle over the deck.
  for (const [x, up] of [[70, 1.92], [90, 1.91], [110, 1.91], [130, 1.90], [150, 1.87], [170, 1.81], [192, 1.79]]) assert.ok(Math.abs(C_LIGHTS.mid(x) - up) < .05, `x ${x}`);
});

test('the edge of A and of the boat deck draws in aft with the shell, and the posts with it', async () => {
  // Half breadths read on clear posts, x in st0386 and breadth in Stuart (board #1854).
  for (const [x, y] of [[131, 14.35], [111.7, 14.33], [86.1, 14.31], [75.2, 14.16], [69.7, 14.15], [64.2, 14.07]]) assert.ok(Math.abs(edgeHalf(x) - y) < .15, `x ${x}: ${edgeHalf(x)}`);
  const s = await ship;
  for (const id of ['upper/a-posts', 'upper/a-bulwark']) {
    const r = s.parts.find(p => p.id === id); let n = 0;
    for (let t = r.from; t < r.to; t++) { const i = s.idx[t] * 3, x = s.pos[i], y = Math.abs(s.pos[i + 1]); if (y > 12) { n++; assert.ok(y < edgeHalf(x) + .12, `${id} stands out at x ${x.toFixed(1)}: ${y.toFixed(2)}`); } }
    assert.ok(n > 100, id);
  }
  assert.ok(A_POSTS.filter(x => x < 80).length >= 8);
});

test('the windows of the front have the measured place and size', () => {
  for (const [d, m] of [['A', FRONT.A], ['B', FRONT.B], ['boat', FRONT.bridge]]) for (const walls of [plan.houses[d].walls, readings[d].walls]) {
    const w = walls.filter(q => q.opening?.sill > 0 && Math.abs(q.p[0] - m.x) < .02 && Math.abs(q.q[0] - m.x) < .02); assert.equal(w.length, m.y.reduce((n, y) => n + (y ? 2 : 1), 0), d);
    for (const y of m.y) for (const k of [-1, 1]) assert.ok(w.some(({opening: o}) => Math.abs((o.start + o.end) / 2 - k * y) < .005 && Math.abs(o.end - o.start - m.w) < .005 && Math.abs(o.sill + o.height - m.head) < .005), `${d} at y ${k * y}`);
    // On A the photographs show the flange, which covers the hole: both are held here.
    if (m.frame) { const c = french(1), f = m.frame; for (const [a, b] of [[c.w, f.w], [FRENCH_FOOT, f.foot], [FRENCH_FOOT + c.h, f.head]]) assert.ok(Math.abs(a - b) < .005, `${d}: frame ${a} for ${b}`); assert.ok(f.w - m.w > .03 && m.sill > f.foot + .01 && m.head < f.head - .01, `${d}: the flange does not cover the hole`); }
    for (const q of walls.filter(q => Math.abs(q.p[0] - m.x) < .02 && Math.abs(q.q[0] - m.x) < .02)) assert.ok(Math.abs(q.p[1] - q.q[1]) > .01, `${d}: a wall of no length at ${q.p[1]}`);
  }
});

// The cabs by six cameras at once (Stuart, st0386, st0333, st0249, st0391): NARA's place along
// the ship. One line of sight in Stuart had put them .8 m forward of it.
test('bridge, cabs and the forward corner of A and B stand as the photographs show them', () => {
  for (const {rooms, walls} of [plan.houses.boat, readings.boat]) {
    const nav = rooms.find(r => r.id === 'navigation-bridge'); assert.ok(Math.abs(nav.b - 202.0) < .1 && nav.hi - nav.lo > 7.9);
    for (const id of ['starboard-cab', 'port-cab']) { const c = rooms.find(r => r.id === id); assert.ok(Math.abs(c.a - 197.6) < .1 && Math.abs(c.b - 199.61) < .1, id); assert.ok(Math.abs(Math.max(-c.lo, c.hi) - 14.44) < .1, `${id}: outer side`); assert.ok(walls.filter(w => w.room === id).every(w => Math.hypot(w.p[0] - w.q[0], w.p[1] - w.q[1]) > .1), `${id}: a wall of no length`); for (const w of walls.filter(w => w.room === id)) for (const p of [w.p, w.q]) assert.ok(p[0] > c.a - .001 && p[0] < c.b + .001, `${id}: a wall at ${p[0]}`); }
  }
  // Openings read in the side walls: none on A, where 194.0 was the doorway of the stair casing; 200.4 and 198.5 on B, and 196.5 behind a post.
  for (const [d, y, want] of [['A', 9.36, []], ['B', 9.70, [196.5, 198.3, 200.42]]]) for (const from of [plan.houses[d], readings[d]]) for (const k of [-1, 1]) {
    const m = from.walls.filter(w => w.opening?.sill > 0 && w.p[1] === w.q[1] && Math.abs(w.p[1] - k * y) < .02 && w.opening.start > 193).map(w => (w.opening.start + w.opening.end) / 2).sort();
    assert.equal(m.length, want.length, `${d}: ${m}`); m.forEach((x, i) => assert.ok(Math.abs(x - want[i]) < .15, `${d}: ${x}`));
  }
});

test('no deck stands out before the front of the bridge', async () => {
  const s = await ship, z = deckZ('boat', 202), out = new Set();
  for (const r of s.parts) if (/^(deck|front|cabins)\//.test(r.id) && r.id !== 'front/bridge-roof') for (let t = r.from; t < r.to; t++) { const i = s.idx[t] * 3; if (s.pos[i] > 202.1 && s.pos[i] < 203 && Math.abs(s.pos[i + 1]) < 9 && s.pos[i + 2] > z - .4 && s.pos[i + 2] < z + 2.4) out.add(r.id); }
  assert.deepEqual([...out], []);
  const posts = s.parts.find(r => r.id === 'front/a-posts'); let far = 0; for (let t = posts.from; t < posts.to; t++) far = Math.max(far, s.pos[s.idx[t] * 3]);
  assert.ok(far > 201.8 && far < 202, `heads of the posts stay under the deck: ${far}`);
});

test('the large openings end in a swept corner, and a plate hangs over them', async () => {
  const by = await near;
  for (const [n, {deck, whole, open, square}] of Object.entries(SWEEPS)) for (const k of [-1, 1]) {
    // One of the eight is square: to port of the second-class promenade on B (st0395, st0333).
    if (square === k) { const z = deckZ(deck, open); for (const h of [1.25, 1.9, 2.5]) { assert.ok(solid(by, open + .1, z + h, 13.5, k), `${n}: whole to its edge, ${h} up`); assert.ok(!solid(by, open - .15, z + h, 13.5, k), `${n}: open abaft it`); } continue; }
    const y = deck === 'A' ? EDGE - .015 : n === 'bAft' ? 13.5 : 13.45, z = x => deckZ(deck, x), top = x => deckZ(deck === 'A' ? 'boat' : 'A', x), at = t => whole + (open - whole) * t;
    // The bulwark of A draws in forward of 191.96 (#2586); the edge of the boat deck over it does not.
    const own = t => deck === 'A' ? aHalf(at(t)) - .015 : y;
    assert.ok(solid(by, at(.15), z(at(.15)) + 1.25, own(.15), k), `${n}: plate low in the corner`); assert.ok(!solid(by, at(.75), z(at(.75)) + 1.9, own(.75), k), `${n}: open high beside it`);
    assert.ok(solid(by, at(1.1), top(at(1.1)) - (deck === 'A' ? HANG.boat : HANG.A) + .05, y, k), `${n}: plate under the deck above`);
  }
});

test('the porch before the third-class entrance lies open under the front of the poop', async () => {
  const s = await ship, r = s.parts.find(p => p.id === 'hull/ends'), P = s.pos, I = s.idx, x = 23.06, z = deckZ('C', 23.3);
  const shut = (y, h) => { for (let t = r.from; t < r.to; t += 3) { const [a, b, c] = [0, 1, 2].map(k => { const i = I[t + k] * 3; return [P[i], P[i + 1], P[i + 2]]; }); if (Math.abs(a[0] - x) > .2 || Math.abs(b[0] - x) > .2 || Math.abs(c[0] - x) > .2) continue; const d = (b[1] - a[1]) * (c[2] - a[2]) - (c[1] - a[1]) * (b[2] - a[2]), u = ((y - a[1]) * (c[2] - a[2]) - (c[1] - a[1]) * (h - a[2])) / d, v = ((b[1] - a[1]) * (h - a[2]) - (y - a[1]) * (b[2] - a[2])) / d; if (u >= 0 && v >= 0 && u + v <= 1) return true; } return false; };
  for (const k of [-1, 1]) { assert.ok(!shut(k * 7.3, z + 1.4), 'open'); assert.ok(!shut(k * 10.55, z + 2.2), 'open as far out as Stuart shows, and up to the head of st0402 and st0257'); assert.ok(shut(k * 7.3, z + 2.36) && shut(k * 7.3, z + 2.65), 'white band over it'); assert.ok(shut(k * 10.8, z + 1.4), 'closed at the side'); }
});

test('the lights of the forecastle stand where Stuart shows them', () => {
  // x and z where each sight line meets the shell.
  const seen = [[222.30, 23.32], [224.81, 23.41], [227.19, 23.50], [228.77, 23.56], [231.00, 23.66], [233.34, 23.77], [235.57, 23.86], [236.96, 23.94], [239.07, 24.05], [241.13, 24.14], [243.20, 24.24], [245.84, 24.37], [248.19, 24.49], [250.02, 24.59], [252.42, 24.70]];
  const row = k => plan.ports.filter(p => p.row === 'forecastle' && p.side === k).sort((a, b) => a.x - b.x), P = row(-1);
  assert.equal(P.length, 15); seen.forEach(([x, z], i) => assert.ok(MIDDLES.some(m => Math.abs(m - P[i].x) < 1e-3) && Math.abs(P[i].x - x) < .35 && Math.abs(P[i].z - z) < .06, `${x}: ${P[i].x.toFixed(2)}, ${P[i].z.toFixed(2)}`));
  // To port st0333 shows sixteen, at places of their own.
  assert.deepEqual(row(1).map(p => p.x), middlesFor(FORE_PORT));
  for (const p of row(1)) assert.ok(p.y > 0 && p.z > 23.2 && p.z < 24.8, `${p.x}: y ${p.y}, z ${p.z}`);
});

test('plan and drawing have the same lights on the forecastle', () => {
  for (const [k, n] of [[-1, 15], [1, 16]]) { const row = P => P.filter(p => p.d === 'C' && p.x > 221 && p.side === k).map(p => [p.x.toFixed(2), p.z.toFixed(2)]).sort(); assert.equal(row(plan.ports).length, n); assert.deepEqual(row(readings.ports), row(plan.ports)); }
});

// Does any part of a triangle lie in the box [[x0, x1], [y0, y1], [z0, z1]]? Cut to it plane by
// plane, for a long bar has its corners above and below the door, not in it.
function reaches(tri, box) {
  let Q = tri; for (let k = 0; k < 3; k++) for (const [at, s] of [[box[k][0], 1], [box[k][1], -1]]) {
    const next = []; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], u = (a[k] - at) * s, v = (b[k] - at) * s; if (u > 0) next.push(a); if (u > 0 !== v > 0) next.push(a.map((c, q) => c + (b[q] - c) * u / (u - v))); }
    if (!(Q = next).length) return false;
  }
  return true;
}
// Plate, guides and gear are all on the one face of the bulkhead (SITES): there it is kept clear
// beside the opening and to the top of the travel. On the other face only the opening is: there
// the corner of bulkhead M turns away .03 beside the door, clear of all of it.
function inDoors(tris) {
  const bad = new Set(), boxes = plan.machinery.doors.flatMap((w, k) => [1, -1].map(on => { const f = SITES[k].face * on, xs = [w.x + .05 * f, w.x + .25 * f].sort((a, b) => a - b), /* the door that hangs there: at D the plan leaves a gap of 2.7 for a door of 1.2 */ half = SITES[k].wide / 2 + (on > 0 ? .1 : 0); return {name: `${SITES[k].id}, ${on > 0 ? 'door side' : 'other side'}`, box: [xs, [w.y - half, w.y + half], [w.base, w.base + (on > 0 ? 6.85 : SITES[k].high)]]}; }));
  for (const t of tris) for (const b of boxes) if (Math.min(...t.map(p => p[0])) < b.box[0][1] && Math.max(...t.map(p => p[0])) > b.box[0][0] && reaches(t, b.box)) bad.add(b.name);
  return [...bad];
}

test('no stiffener of a bulkhead stands where a watertight door slides', async () => {
  const s = await ship, r = s.parts.find(p => p.id === 'hull/bulkheads'), at = i => [0, 1, 2].map(k => s.pos[s.idx[i] * 3 + k]), tris = [];
  for (let t = r.from; t < r.to; t += 3) tris.push([at(t), at(t + 1), at(t + 2)]);
  assert.deepEqual(inDoors(tris), []);
});

test('a stiffener set in the way of a watertight door is found, on either face', () => {
  // One bar .10 deep and .09 broad from the tank top past the travel, as the bulkheads have them.
  const bar = (x, y, f) => { const q = [[.06, -.045], [.16, -.045], [.16, .045], [.06, .045]].map(([d, b]) => [x + d * f, y + b]), out = []; for (let i = 0; i < 4; i++) { const [a, b] = [q[i], q[(i + 1) % 4]], z = [0, 14]; out.push([[...a, z[0]], [...b, z[0]], [...b, z[1]]], [[...a, z[0]], [...b, z[1]], [...a, z[1]]]); } return out; };
  for (const [k, w] of plan.machinery.doors.entries()) {
    const {face, id} = SITES[k];
    assert.deepEqual(inDoors(bar(w.x, w.y, face)), [`${id}, door side`]); // on the door's own face
    assert.deepEqual(inDoors(bar(w.x, w.y, -face)), [`${id}, other side`]); // in the opening, from behind
    assert.deepEqual(inDoors(bar(w.x, w.y + SITES[k].wide / 2 + .12, face)), [`${id}, door side`]); // in the guide
    assert.deepEqual(inDoors(bar(w.x, w.y + SITES[k].wide / 2 + .16, face)), []); // beside the gear
    assert.deepEqual(inDoors(bar(w.x, w.y + SITES[k].wide / 2 + .06, -face)), []); // beside the opening, from behind
  }
});

test('no part of front, hull, upper works or cabins has a broken face, point or size', async () => {
  assert.deepEqual(check(await ship), []);
});

test('the windows of the forward promenade follow the frames, two to every three', () => {
  const x = A_WINDOWS.x, of = v => (v - frameX('1A')) / .9144; assert.equal(x.length, 42);
  for (let i = 1; i < x.length; i++) assert.ok(Math.abs(of(x[i]) - of(x[i - 1]) - (i === 29 ? 2.5 : 1.5)) < .01, `${i}`);
  // First, middle and last as measured in st0386, from abeam.
  for (const [i, v] of [[0, 134.20], [28, 172.65], [41, 191.35]]) assert.ok(Math.abs(x[i] - v) < .1, `${i}: ${x[i]}`);
});

test('beside the forward stairs of A stand the three posts of st0386, and the screen closes on the plate', () => {
  const x = A_SIDE_POSTS.map(p => p[0]).sort((a, b) => a - b); assert.equal(x.length, 3);
  for (const [i, v] of [194.85, 197.55, 199.25].entries()) assert.ok(Math.abs(x[i] - v) < .1, `${x[i]}`);
  assert.ok(A_SCREEN.side < SWEEPS.aFore.whole && A_SCREEN.side > A_WINDOWS.x.at(-1) + A_WINDOWS.w / 2 + FRAME, 'between the last window and the sweep');
});

test('the expansion joints stand at frames 28A and 49F, where Stuart shows them', () => {
  assert.deepEqual(JOINTS.at, [frameX('28A'), frameX('49F')]);
  for (const [i, x] of [104.24, 173.75].entries()) assert.ok(Math.abs(JOINTS.at[i] - x) < .05);
});
