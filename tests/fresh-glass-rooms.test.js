// A looking-glass shows its own room, and no bathroom shows the bare plate of an air trunk.
import test from 'node:test';
import assert from 'node:assert/strict';
import {glassRooms, largest} from '../fresh/ship/glass-rooms.mjs';
import {everyRoom} from '../fresh/app/mirror.ts';
import {plan, roomOf} from '../fresh/ship/plan.mjs';
import {FACE, LINED} from '../fresh/ship/trades/shaft-lining.mjs';
import {entries, listOf} from '../fresh/ship/networks.mjs';

const ends = r => [0, 1].map(k => { const v = r.ring.map(p => p[k]); return [Math.min(...v), Math.max(...v)]; });
const G = glassRooms(), all = Object.values(plan.houses).flatMap(h => h.rooms);

test('the largest rectangle of an L holds the glass, even in the smaller leg', () => {
  const L = [[0, 0], [1, 0], [1, 3], [4, 3], [4, 5], [0, 5]];
  assert.deepEqual([largest(L).lo, largest(L).hi], [[0, 3], [4, 5]]);
  assert.deepEqual([largest(L, [[.5, .5]]).lo, largest(L, [[.5, .5]]).hi], [[0, 0], [1, 5]]);
});

test('every named box lies in its own room, and takes the picture of no other', () => {
  const rooms = all.map(r => { const m = roomOf(r.id), z = m.floor(m.mid[0]), [x, y] = ends(m); return {id: r.id, purpose: r.purpose, ring: m.ring, lo: [x[0], y[0], z], hi: [x[1], y[1], z + 2.5]}; });
  const before = everyRoom({}, rooms), after = everyRoom(G, rooms);
  assert.deepEqual(Object.keys(before).filter(id => !after[id]), []);
  for (const [id, p] of Object.entries(G)) { const e = ends(roomOf(id)); assert.ok([0, 1].every(k => p.lo[k] >= e[k][0] - 1e-3 && p.hi[k] <= e[k][1] + 1e-3), id); }
});

test('the assistants and the chief on F have a picture of their own, not that of the engine room', () => {
  for (const id of ['f-two-assistant-third-engineers-quarters', 'f-chief-engineer-lavatory', 'cabin-e-5', 'e-2s12']) assert.ok(G[id], id);
});

test('the painted face stands before the trunk and behind the risers of the baths', () => {
  // Each of the three trunks at the height of these rooms, from the list; the plate is .002 thick and stands .0025 before them.
  for (const k of ['mid', 'side/p', 'side/s']) { const e = listOf('ventilation').get('air/duct/v-aft/' + k), plate = e.path.at(-1)[0] - e.size[0] / 2; assert.ok(plate - FACE > .002 && plate - FACE < .003, `${k}: ${plate - FACE}`); }
  const rooms = LINED.map(roomOf); for (const [i, R] of rooms.entries()) assert.ok(ends(R)[0][1] > FACE, LINED[i]);
  const pipes = entries().filter(e => e.path && e.sys !== 'air' && !Array.isArray(e.size) && e.size > 0), near = new Set(), bad = new Set();
  for (const e of pipes) for (const [x, y, z] of e.path) for (const R of rooms) { const [a, b] = ends(R)[1], z0 = R.floor(x); if (y < a || y > b || Math.abs(y) > 3.005 || z < z0 || z > z0 + R.height || Math.abs(x - FACE) > .1) continue; near.add(e.id); if (x + e.size / 2 > FACE - .002) bad.add(`${e.id} at ${[x, y, z]}`); }
  assert.ok(near.size > 8, `${near.size} pipes`); assert.deepEqual([...bad], []);
});
