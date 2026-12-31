// Which surfaces of outside parts count as indoors (fresh/within.mjs).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {atSea, facing, marks, stoodIn} from '../fresh/within.mjs';
import {plan, rooms, roomOf, inside} from '../fresh/ship/plan.mjs';
import {half, outward} from '../fresh/ship/sheets.mjs';

// One small triangle of the shell at (x, z), looking along n.
const plate = (id, x, z, side, n) => { const y = side * half(x, z); return marks({pos: [x, y, z, x + .02, y, z, x, y, z + .02], nrm: [...n, ...n, ...n], idx: [0, 1, 2], vpart: [0, 0, 0], parts: [{id}]}, [true]).marks[0]; };
test('the outer plating low in the ship is outdoors, though the outlines of rooms are wider than the hull', () => {
  let wide = 0;
  for (let x = 40; x < 250; x += 2) for (const z of [1.6, 2.1, 2.6, 4, 6]) for (const side of [-1, 1]) {
    const o = outward(x, z), n = [o[0], -side * o[1], o[2]], p = [x + .007, side * half(x, z), z + .007]; if (facing(p, n)) wide++;
    assert.equal(plate('hull/bottom', x, z, side, n), 0, `${x} ${z} ${side}`);
  }
  assert.ok(wide > 20, `only ${wide} of these places would have been taken for rooms: the test looks where nothing is wrong`);
});
test('the lips of side lights are still asked by the rooms behind them', () => {
  let n = 0; for (const p of plan.ports) for (const way of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]) {
    const side = Math.sign(p.y), at = [p.x, side * (half(p.x, p.z) - .02), p.z]; if (atSea(at, way) || !facing(at, way)) continue; n++;
  }
  assert.ok(n > 500, `${n} lips indoors`);
});
test('no coaling door in the side is indoors, though some stand on the outline of the room behind', () => {
  let wide = 0, all = 0; for (const p of plan.ports.filter(p => p.d === 'F' && p.kind === 'box')) { all++; const at = [p.x, Math.sign(p.y) * half(p.x, p.z), p.z]; if (facing(at, [0, 0, 0])) wide++; assert.equal(stoodIn('port-flush-0.560-black', at), false); }
  assert.ok(all >= 20 && wide >= 7, `${all} doors, ${wide} on the outline of a room`);
  assert.equal(stoodIn('chair', [181.04, -5.42, 27]), true); // anything else is asked as before
});

test('the under side of the boat deck is the ceiling of the cabin below it', () => {
  assert.equal(facing([181.04, -5.42, 28.61], [0, 0, -1]), 'cabin-a-23');
});
test('open decks, the promenade under one and the outside of the hull stay outdoors', () => {
  assert.equal(facing([120, -12, 28.6], [0, 0, 1]), null);
  assert.equal(facing([120, -12.5, 28.55], [0, 0, -1]), null);
  assert.equal(facing([130, -14.1, 18], [0, -1, 0]), null);
});
test('a sheet that runs out of a cabin is marked triangle by triangle, by the point the page reads', () => {
  // The under side of the boat deck from A-23 out over the promenade, in a net.
  const pos = [], nrm = [], idx = [], N = 24, y = j => -4 - 10 * j / N;
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { pos.push(180 + 2 * i / N, y(j), 28.61); nrm.push(0, 0, -1); }
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, b = a + N + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const ship = {pos, nrm, idx, vpart: new Array(pos.length / 3).fill(0)}, {marks: m, torn} = marks(ship, [true]); assert.equal(torn, 0);
  let inn = 0; for (let t = 0; t < idx.length; t += 3) { const mid = [0, 1, 2].map(k => (pos[idx[t] * 3 + k] + pos[idx[t + 1] * 3 + k] + pos[idx[t + 2] * 3 + k]) / 3), want = facing(mid, [0, 0, -1]) ? 1 : 0; assert.equal(m[idx[t]], want); inn += want; }
  assert.ok(inn > 100 && inn < idx.length / 3 - 100, `${inn} of ${idx.length / 3} indoors`);
});
test('in every cabin of A and B the deck overhead faces into that cabin', () => {
  let n = 0;
  for (const r of rooms.filter(r => /^[AB]$/.test(r.d) && r.purpose === 'first-class stateroom')) {
    const m = roomOf(r.id), c = m.mid; if (!inside(m.ring, c[0], c[1])) continue;
    assert.ok(facing([c[0], c[1], m.z + m.height + .05], [0, 0, -1]), r.id); n++; // the house above may answer first: either is indoors
  }
  assert.ok(n > 80, `${n} cabins`);
});
