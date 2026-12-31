// Joinery and openings. Panels asked for their place with one height, 1.2, stood before every
// window whose sill is higher: 19 in the private promenades of B, 17 in the Café Parisien, 10 in the
// restaurant. And the promenade's after wall ended short of the ship's side, open to black.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {roomOf} from '../fresh/ship/plan.mjs';
import {free, facesOf} from '../fresh/ship/rooms/restaurant-lib.mjs';
import {flatOf, CASE} from '../fresh/ship/overhead.mjs';
import {RAISED, INNER} from '../fresh/ship/promenade-windows.mjs';

const s = new Ship(); await assemble(s, {only: ['restaurant']});
const PROMS = {port: 'b-port-private-promenade-by-b52-b54-b56', starboard: 'b-starboard-private-promenade-by-b51-b53-b55'};

// Where the line from a to b goes through a part, as shares of its length.
function hits(p, a, b) {
  const sub = (u, v) => u.map((q, i) => q - v[i]), x = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], d = sub(b, a), out = [];
  for (let t = p.from; t < p.to; t += 3) {
    const [A, B, C] = [0, 1, 2].map(k => { const i = s.idx[t + k] * 3; return [s.pos[i], s.pos[i + 1], s.pos[i + 2]]; }), e = sub(B, A), f = sub(C, A), h = x(d, f), q = dot(e, h); if (Math.abs(q) < 1e-12) continue;
    const w = sub(a, A), u = dot(w, h) / q, k = x(w, e), v = dot(d, k) / q, r = dot(f, k) / q;
    if (u >= 0 && v >= 0 && u + v <= 1 && r > 0 && r < 1) out.push(r);
  }
  return out;
}
// The same for things set down in a part: does the line pass the box one of them fills? Trellis is
// open work, and a line may slip through it.
function passes(p, a, b) {
  for (const t of s.placed) if (t.part === p.index) {
    const k = s.kinds.byId.get('kind/' + t.kind), c = Math.cos(t.turn), n = Math.sin(t.turn), S = [t.scale ?? 1].flat(), q = [a, b].map(v => { const x = v[0] - t.p[0], y = v[1] - t.p[1]; return [(x * c + y * n) / S[0], (y * c - x * n) / (S[1] ?? S[0]), (v[2] - t.p[2]) / (S[2] ?? S[0])]; });
    let lo = 0, hi = 1; for (let i = 0; i < 3; i++) { const d = q[1][i] - q[0][i], [u, v] = Math.abs(d) < 1e-9 ? (q[0][i] < k.lo[i] || q[0][i] > k.hi[i] ? [2, 2] : [0, 1]) : [(k.lo[i] - q[0][i]) / d, (k.hi[i] - q[0][i]) / d].sort((m, n) => m - n); lo = Math.max(lo, u); hi = Math.min(hi, v); }
    if (lo <= hi) return true;
  }
  return false;
}
const part = id => { const p = s.byId.get(id); assert.ok(p, id + ' is not drawn'); return p; };

test('a panel asks with its foot and head, and gives way to every opening it would cover', () => {
  const ops = [{a: 1, b: 2, lo: 1.34, hi: 2.27}, {a: 4, b: 5, lo: 0, hi: 2.02}];
  assert.deepEqual(free(6, ops, 1.2), [[0, 4], [5, 6]], 'a rail at 1.2 runs on under a window');
  assert.deepEqual(free(6, ops, [.2, 2.1]), [[0, 1], [2, 4], [5, 6]]);
  assert.deepEqual(free(6, ops, [.1, .9]), [[0, 4], [5, 6]], 'a dado runs on under it as well');
  assert.deepEqual(free(6, ops, [2.05, 2.2]), [[0, 1], [2, 6]], 'and a frieze over a door');
});

// Lines square to the wall, from .35 m in the room to just behind the face, at twelve places of each
// window. A panel shuts all of them. Curtains, a meeting rail or a bar may take a few, not half.
const ROOMS = [
  [PROMS.port, i => 'restaurant/promenade-port-walls', .19], [PROMS.starboard, i => 'restaurant/promenade-starboard-walls', .19],
  ['b-cafe', i => 'restaurant/cafe-trellis', .20], ['b-cafe', i => 'restaurant/cafe-walls', .20], ['b-restaurant', i => 'restaurant/room-walls', .17],
  ...['b-51', 'b-52', 'b-53', 'b-54', 'b-55', 'b-56'].map(n => ['cabin-' + n, i => `restaurant/cabin-${n}-walls`, .05])];
test('no lining covers a window, in any room of B panelled from this library', () => {
  const asked = {}, shut = [];
  for (const [id, name, side] of ROOMS) {
    const p = part(name()), F = facesOf(id, w => Math.abs(w.p[1]) > 13.7 && Math.abs(w.q[1]) > 13.7 ? side : .05);
    for (const w of F.walls) for (const o of w.ops.filter(o => o.type === 'window' && o.b - o.a > .3)) {
      let n = 0; const at = (x, y, z) => w.m.o.map((v, i) => v + x * w.m.X[i] + y * w.m.Y[i] + z * w.m.Z[i]);
      for (const u of [.3, .42, .58, .7]) for (const k of [.2, .55, .85]) { const x = o.a + (o.b - o.a) * u, z = o.lo + (o.hi - o.lo) * k; const l = [at(x, .35, z), at(x, -.012, z)]; if (hits(p, ...l).length || passes(p, ...l)) n++; }
      asked[p.id] = (asked[p.id] ?? 0) + 1; if (n >= 6) shut.push(`${p.id} at x ${at((o.a + o.b) / 2, 0, 0)[0].toFixed(2)}: ${n} of 12`);
    }
  }
  assert.deepEqual(shut, []); assert.ok(asked['restaurant/promenade-port-walls'] === 16 && asked['restaurant/promenade-starboard-walls'] === 15, JSON.stringify(asked));
  for (const [, name] of ROOMS) assert.ok(asked[name()] > 0, name() + ' has no window: this test asked nothing there');
});

test('the after and forward walls of the promenades reach the ship\'s side at every height', () => {
  for (const [side, id] of Object.entries(PROMS)) {
    const r = roomOf(id), sg = side === 'port' ? 1 : -1, p = part(`restaurant/promenade-${side}-walls`);
    for (const [from, to] of [[141.4, 140.3], [154.9, 155.8]]) for (let y = 13.0; y < 13.58; y += .04) for (const up of [.4, 1.2, 1.9, 2.4]) {
      const z = r.floor(from) + RAISED + up - .1; assert.ok(hits(p, [from, sg * y, z], [to, sg * y, z]).length, `${side}: open at x ${to}, y ${(sg * y).toFixed(2)}, ${up} up`);
    }
  }
});

test('the raised floor, the cased beams over it and the windows of the suites agree', () => {
  for (const [side, id] of Object.entries(PROMS)) {
    const r = roomOf(id), sg = side === 'port' ? 1 : -1, x = 149.0, z = r.floor(x);
    const down = hits(part(`restaurant/promenade-${side}-deck`), [x, sg * 12.4, z + 1], [x, sg * 12.4, z - .2]); assert.ok(Math.abs(z + 1 - 1.2 * Math.min(...down) - z - RAISED) < .004, side + ': the laid floor is not .2286 over the deck');
    const over = flatOf(id) - CASE - RAISED; assert.ok(Math.abs(over - 2.18) < .04, `${side}: beams ${over.toFixed(3)} over the floor; H1731 reads 2.18 +-.04`);
    const wins = r.walls.flatMap(w => w.openings.filter(o => o.type === 'window' && Math.abs(w.p[1]) < 10.2).map(o => o)); assert.equal(wins.length, 6);
    for (const o of wins) assert.ok(Math.abs(o.lo - RAISED - 1.03) < .002, `${side}: a cabin sill ${(o.lo - RAISED).toFixed(3)} over the floor`);
  }
  assert.equal(INNER.x.length, 6); // five from H1731, the one behind its camera from B-51's own print, st0283
});
