// The main stair of the second class, as RMG 20500 shows it on Olympic's B deck.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {deckZ, above} from '../fresh/ship/plan.mjs';
import {MAIN, mainRise} from '../fresh/ship/rooms/second-stairs.mjs';

const ship = new Ship(); await assemble(ship, {only: ['second']});
const P = i => [0, 1, 2].map(k => ship.pos[ship.idx[i] * 3 + k]);
// Upward faces of one part over a point, highest first.
const over = (id, x, y) => { const p = ship.byId.get(id), out = []; for (let t = p.from; t < p.to; t += 3) { const [a, b, c] = [P(t), P(t + 1), P(t + 2)], D = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (D < 1e-9) continue; const u = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / D, v = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / D; if (u >= 0 && v >= 0 && u + v <= 1) out.push(a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2])); } return out; };

test('nine low steps lead from B to the landing, and every storey keeps one rise', () => {
  const B = mainRise('B'); assert.equal(B.low, 9); assert.equal(B.high, 8);
  assert.ok(Math.abs(B.land - B.z0 - 1.47) < .05, `landing ${(B.land - B.z0).toFixed(3)} over the floor; the photograph has 1.47`);
  for (const d of 'FEDCBA') { const r = mainRise(d); assert.ok(r.rise > .155 && r.rise < .170, `${d}: ${r.rise.toFixed(4)}`); assert.ok(Math.abs(r.land + r.high * r.rise - deckZ(above(d), 59.6)) < .001, `${d} does not end at the deck`); }
});

test('one walks up every flight step by step, onto the landing and the next deck', () => {
  for (const d of 'FEDCBA') {
    const r = mainRise(d), id = `second-stairs-main-${d}`, going = (MAIN.land - MAIN.foot) / (r.low - 1);
    for (let i = 1; i < r.low; i++) { const z = r.z0 + i * r.rise, x = MAIN.foot + (i - .4) * going; assert.ok(over(id, x, -2).some(h => Math.abs(h - z) < .012), `${d}: no step ${i} at ${z.toFixed(2)}: ${over(id, x, -2).map(h => h.toFixed(2))}`); }
    for (const y of [-2, 0, 2]) assert.ok(over(id, 62.5, y).some(h => Math.abs(h - r.land) < .012), `${d}: no landing at y ${y}`);
    const run = (MAIN.land - MAIN.head) / (r.high - 1);
    for (let i = 1; i < r.high; i++) { const z = r.land + i * r.rise, x = MAIN.land - (i - .4) * run; assert.ok(over(id, x, 2).some(h => Math.abs(h - z) < .012), `${d}: no step ${i} of the upper flight`); }
  }
});

test('the well beside the stair is open under its string, with turned balusters on the floor', () => {
  for (const d of ['B', 'C']) for (const e of [-1, 1]) {
    const z = deckZ(d, 60.4), level = ship.placed.filter(p => p.kind === 'second/balusterLevel' && Math.abs(p.p[2] - z) < .2 && Math.abs(p.p[1] - e * 3.1) < .1 && p.p[0] > 59.3 && p.p[0] < 61.5);
    assert.ok(level.length >= 9 && level.length <= 11, `${d}: ${level.length} in the level rail; the photograph has ten`);
  }
});
