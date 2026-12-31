// No leaf of a plant goes through a wall, a door or a ceiling. The palms of the parlour suites B-51 and B-52 stood .3 m from
// the wall with fronds .7 m long: their tips hung in the passage outside, before a finished panel (31 December).
// Measured on the triangles as drawn: fresh/crew/plants-through.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {plantsThrough} from '../fresh/crew/plants-through.mjs';

const EVEN = .004; // a leaf may lie on a surface

test('the measure sees a leaf behind a wall, a door and a ceiling, and lets one that is free of them be', () => {
  const s = new Ship(), what = {evidence: 'a trial', status: 'inferred'};
  s.kind('trial/palm', {material: 'leaf', ...what}, g => { g.mat('leaf'); g.box([-.4, -.4, .5], [.4, .4, 1.5]); });
  s.kind('trial/door', {material: 'white', ...what}, g => g.box([-.4, -.02, 0], [.4, .02, 2]));
  s.part({id: 'trial/wall', parent: 'ship', material: 'white', ...what}, g => g.box([-9, 1, 0], [9, 1.1, 2.4]));
  s.part({id: 'trial/ceiling', parent: 'ship', material: 'white', ...what}, g => g.box([-9, -9, 2.4], [9, 9, 2.5]));
  s.part({id: 'trial/things', parent: 'ship', material: 'white', ...what}, g => {
    g.put('trial/palm', -6, 0, 0); g.put('trial/palm', -2, .8, 0); g.put('trial/palm', 2, 0, 1.2); g.put('trial/palm', 6, -3, 0); g.put('trial/door', 6, -2.8, 0);
  });
  const got = plantsThrough(s); assert.equal(got.length, 4);
  assert.deepEqual(got.map(p => p.out > EVEN), [false, true, true, true]);
  assert.deepEqual(got.slice(1).map(p => p.by), ['trial/wall', 'trial/ceiling', 'trial/door']);
});

test('every plant keeps its leaves in its own room', async () => {
  const s = new Ship(); await assemble(s, {only: ['hull', 'cabins', 'stairs', 'ceilings', 'lounge', 'dining', 'restaurant', 'second', 'furniture']});
  const all = plantsThrough(s), kinds = new Set(all.map(p => p.kind.split('@')[0]));
  for (const k of ['dining/palm', 'lounge/palm', 'lounge/bay', 'lounge/stand', 'restaurant/planter']) assert.ok(kinds.has(k), `${k} is looked at`);
  assert.deepEqual(all.filter(p => p.out > EVEN).map(p => `${p.kind} of ${p.part} at ${p.p.map(v => v.toFixed(2))}: ${p.out.toFixed(3)} through ${p.by}`), []);
});
