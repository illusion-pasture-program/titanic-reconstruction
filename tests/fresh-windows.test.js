// Nothing solid stands before a window of a deckhouse.
//
// The side of the A deck house once ran on aft of the cabins it belongs to and
// stood, without a window, 1.09 m outside those of the forward entrance hall.
// The hall was black at noon, and no picture of either side told why.
import test from 'node:test';
import assert from 'node:assert/strict';
import {plan, deckZ} from '../fresh/ship/plan.mjs';
import {Ship, MATERIALS} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';

const CLEAR = 1.6, WALL = .3, clear = Object.values(MATERIALS).map(m => Boolean(m.pass));
const SIDES = /^(front|upper|test)\/.*(house|screen|side|quarters)/;

// Two looks out of every window of the plan that lies along the ship, clear of
// the bar down its middle.
function looks() {
  const seen = new Set(), out = [];
  for (const d of ['A', 'B', 'boat']) for (const w of plan.houses[d].walls) {
    const o = w.opening; if (o?.type !== 'window' || Math.abs(w.p[1] - w.q[1]) > .02 || Math.abs(w.p[1]) < 6) continue;
    const x = (w.p[0] + w.q[0]) / 2, y = w.p[1], key = [d, x.toFixed(2), y.toFixed(2)].join(); if (seen.has(key)) continue; seen.add(key);
    for (const u of [-.2, .2]) out.push({d, x: x + u * (w.q[0] - w.p[0]), y, k: Math.sign(y), z: deckZ(d, x) + (o.sill ?? .98) + (o.height ?? 1.19) * .4});
  }
  return out;
}

function before(s, rays) {
  const bins = new Map(), found = new Set(); for (const r of rays) { const b = Math.floor(r.x); if (!bins.has(b)) bins.set(b, []); bins.get(b).push(r); }
  for (const part of s.parts) if (SIDES.test(part.id)) for (let t = part.from; t < part.to; t += 3) {
    if (clear[s.vmat[s.idx[t]]]) continue;
    const [a, b, c] = [0, 1, 2].map(k => s.idx[t + k] * 3).map(v => [s.pos[v], s.pos[v + 1], s.pos[v + 2]]);
    const e = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]); if (Math.abs(e) < 1e-9) continue;
    for (let q = Math.floor(Math.min(a[0], b[0], c[0])); q <= Math.max(a[0], b[0], c[0]); q++) for (const r of bins.get(q) ?? []) {
      // Where the line across the ship at (x, z) meets the triangle.
      const u = ((r.x - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (r.z - a[2])) / e, v = ((b[0] - a[0]) * (r.z - a[2]) - (r.x - a[0]) * (b[2] - a[2])) / e; if (u < 0 || v < 0 || u + v > 1) continue;
      const off = (a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1]) - r.y) * r.k; if (off > WALL && off < CLEAR) found.add(`${part.id} stands ${off.toFixed(2)} m before the window of ${r.d} at x ${r.x.toFixed(1)}, y ${r.y}`);
    }
  }
  return [...found];
}

test('no wall of front or upper stands before a window of a deckhouse', async () => {
  const s = new Ship(), rays = looks(); assert.ok(rays.length > 100, `${rays.length} looks`);
  await assemble(s, {only: ['front', 'hull', 'upper']}); assert.deepEqual(before(s, rays), []);
  // The wall as it once stood is found, before all four windows of the hall on each side.
  s.part({id: 'test/a-house', parent: 'ship', material: 'white', evidence: 'test', status: 'inferred'}, g => { for (const k of [1, -1]) g.panel([150, k * 9.362], [165.6, k * 9.362], deckZ('A', 160), deckZ('A', 160) + 2.6, {}); });
  assert.equal(before(s, rays).length, 16);
});
