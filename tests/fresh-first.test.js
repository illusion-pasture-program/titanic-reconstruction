// First-class cabins of stage 3: B-58, B-60 and the plain rooms on C.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {Ship, MATERIALS} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {forgetTakes, untaken} from '../fresh/ship/claims.mjs';
import {roomOf, plan} from '../fresh/ship/plan.mjs';
import {facesOf} from '../fresh/ship/rooms/restaurant-lib.mjs';
import {before, views, probes} from '../fresh/ship/trades/first.mjs';
import {B58, TAKES} from '../fresh/ship/trades/first-b58.mjs';
import {PLAIN, takesOf} from '../fresh/ship/trades/first-plain.mjs';
import {ROOMS as SUITES} from '../fresh/ship/trades/suite-rooms.mjs';
import {carpet} from '../fresh/ship/trades/first-kit.mjs';

const ready = existsSync(new URL('../fresh/textures/first.json', import.meta.url));
let ship; const built = async () => { if (!ship) { forgetTakes(); ship = new Ship(); await assemble(ship, {only: ['hull', 'cabins', 'restaurant', 'first']}); } return ship; };
const mine = s => s.parts.map((p, i) => ({p, i})).filter(({p}) => p.id === 'first' || p.id.startsWith('first/'));

test('every take meets a surface, and nothing is taken twice', async () => {
  const s = await built(), taken = new Set(s.taken.filter(t => t.by === 'first').map(t => t.id));      // one entry for each time a surface was drawn
  assert.ok(taken.size >= 20);
  const all = [...TAKES, ...Object.keys(PLAIN).flatMap(takesOf)]; assert.equal(new Set(all).size, all.length);
  assert.equal(typeof before, 'function'); assert.deepEqual(untaken().filter(t => t.by === 'first'), []);
});

test('every point is a number, and every part says what it stands on', {skip: !ready}, async () => {
  const s = await built(), set = new Set(mine(s).map(m => m.i));
  for (let v = 0; v < s.vpart.length; v++) if (set.has(s.vpart[v])) for (let k = 0; k < 3; k++) assert.ok(Number.isFinite(s.pos[v * 3 + k]) && Number.isFinite(s.nrm[v * 3 + k]), s.parts[s.vpart[v]].id);
  for (const {p} of mine(s)) { assert.ok(p.evidence, p.id); assert.ok(p.status, p.id); if (p.status === 'sister') assert.equal(p.ship, 'Olympic', p.id); }
  for (const [n, m] of Object.entries(MATERIALS)) if (n.startsWith('first')) assert.ok(m.known, n);
});

// Counted by room since board #2755: a visitor sees one photographed room, two through a door.
// Its own shell and stand-ins 60,000 at most, props not counted; the plain cabins together
// 150,000 and 80 parts, as when they shared the module with B-58 alone.
const SEEN = ['b58', 'b57', 'b59', 'b60', 'b63', 'b64', 'a37'], roomSeen = id => SEEN.find(n => new RegExp(`^first/${n}(-|$)`).test(id));
test('each photographed room keeps within 60,000 triangles, the plain cabins together within 150,000 and 80 parts', async () => {
  const s = await built(), key = new Map(mine(s).map(({p, i}) => [i, roomSeen(p.id) ?? 'plain'])), n = {};
  for (let t = 0; t < s.idx.length; t += 3) { const k = key.get(s.vpart[s.idx[t]]); if (k) n[k] = (n[k] ?? 0) + 1; }
  console.log('triangles by room', JSON.stringify(n));
  for (const r of SEEN) assert.ok(n[r] > 500 && n[r] <= 60000, `${r}: ${n[r]} triangles`);
  const plain = [...key.values()].filter(k => k === 'plain').length; assert.ok(plain <= 80, `${plain} parts`); assert.ok(n.plain <= 150000, `${n.plain} triangles`);
});

test('the photographer stands in B-58, at the height of the eye of a camera', () => {
  const v = views['first-b58-photo'], [x0, y0, x1, y1] = roomOf(B58).box; assert.ok(v.eye[0] > x0 && v.eye[0] < x1 && v.eye[1] > y0 && v.eye[1] < y1);
  const up = v.eye[2] - roomOf(B58).floor(v.eye[0]); assert.ok(up > 1.4 && up < 1.75, `${up}`);
  // One probe to each room that this module draws: B-58, the five of suite-rooms.mjs, the plain ones, A-37 and A-36.
  assert.deepEqual(Object.keys(probes).sort(), [B58, ...SUITES, ...Object.keys(PLAIN), 'cabin-a-37', 'cabin-a-36'].map(id => 'first-' + id).sort());
});

test('the outer wall of a plain room leaves its side lights clear of the plating', () => {
  for (const id of Object.keys(PLAIN)) {
    const Q = facesOf(id, w => Math.abs(w.p[1]) > 13.8 && Math.abs(w.q[1]) > 13.8 ? .23 : .05), r = roomOf(id), y = Math.max(...Q.ring.map(p => p[1]));
    const ports = plan.ports.filter(p => p.d === 'C' && p.y > 0 && p.x > r.box[0] + .1 && p.x < r.box[2] - .1); assert.ok(ports.length > 0, id);
    for (const p of ports) assert.ok(p.y - y > .10, `${id}: ${(p.y - y).toFixed(3)}`);
  }
});

test('the carpet covers its floor once, faces up, and its rows share their points', {skip: !ready}, () => {
  const s = new Ship(), ring = [[0, 0], [2, 0], [2, -1], [3, -1], [3, 2], [0, 2]]; let from = 0, to = 0;
  s.part({id: 't', parent: 'ship', material: 'white', evidence: 'test', status: 'measured'}, g => { carpet(g, ring, (x, y) => [x, y, 0], {seam: 0}); from = 0; to = g.idx.length; });
  const k = Object.keys(MATERIALS).indexOf('firstCarpet'), used = new Map(); let area = 0;
  for (let t = from; t < to; t += 3) { const [a, b, c] = [0, 1, 2].map(i => s.idx[t + i]); if (s.vmat[a] !== k) continue; const P = v => [s.pos[v * 3], s.pos[v * 3 + 1]], [p, q, r] = [P(a), P(b), P(c)], f = ((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])) / 2; assert.ok(f > 0, 'a triangle faces down'); area += f; for (const v of [a, b, c]) used.set(v, P(v).map(n => n.toFixed(4)).join()); }
  assert.ok(Math.abs(area - 7) < 1e-4, `${area}`); assert.equal(new Set(used.values()).size, used.size);
});
