// Every pipe goes somewhere: crew/tools/joined.mjs, tried first on faults made for it,
// then on the boiler rooms, which the owner found full of them (notes 38 to 54).
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {pipe, flange} from '../fresh/ship/rooms/machinery-kit.mjs';
import {LOG, blank, gland, joint, saddle, tee} from '../fresh/ship/rooms/machinery-joints.mjs';
import {common, faults, look, planes, services, toFace} from '../fresh/crew/tools/joined.mjs';

// The owner found a pipe that ended in the air among the brine pumps and yet passed: it
// touched a pipe of another service. A made-up list of runs, and what is drawn of them.
const served = (runs, pieces) => {
  const E = new Map(runs.map(e => [e.id, e])), net = {entry: id => E.get(id), line: id => ({line: E.get(id).path}), kin: id => runs.filter(o => o.id !== id && ([].concat(o.from ?? [], o.to ?? []).includes(id) || [].concat(E.get(id).from ?? [], E.get(id).to ?? []).includes(o.id)))};
  return services(pieces.map(([run, at]) => ({what: 'pipe', part: 'try', run, at, r: .05})), {pos: [], idx: []}, () => 'try', net).map(f => `${f.what} ${f.run}`).sort();
};
test('an end on a pipe of another service is not joined', () => {
  const steam = {id: 'steam/a', path: [[0, 0, 0], [4, 0, 0]], from: ['steam/tee'], to: ['steam/tee']}, tees = [{id: 'steam/tee', joints: {a: [0, 0, 0], b: [4, 0, 0]}}], brine = {id: 'salt/b', path: [[2, 0, 2], [2, 0, .1]], from: ['salt/top']}, top = {id: 'salt/top', at: [2, 0, 2]};
  const draw = [steam, brine].map(e => [e.id, e.path]);
  assert.deepEqual(served([steam, brine, top, ...tees], draw), ['stranger salt/b']);
  // The same place, and the run says that it belongs there.
  assert.deepEqual(served([steam, {...brine, to: ['steam/a']}, top, ...tees], draw), []);
  // Or a cap of its own closes it.
  assert.deepEqual(served([steam, brine, top, ...tees, {id: 'salt/end', at: [2, 0, .1], from: ['salt/b']}], draw), []);
});
test('a pipe that is drawn only part of its way is found', () => {
  const run = {id: 'salt/c', path: [[0, 0, 0], [6, 0, 0]], from: ['salt/x'], to: ['salt/y']}, ends = [{id: 'salt/x', at: [0, 0, 0]}, {id: 'salt/y', at: [6, 0, 0]}];
  assert.deepEqual(served([run, ...ends], [['salt/c', [[0, 0, 0], [4, 0, 0]]]]), ['stops salt/c']);
  assert.deepEqual(served([run, ...ends], [['salt/c', [[0, 0, 0], [4, 0, 0]]], ['salt/c', [[4, 0, 0], [6, 0, 0]]]]), []);
});

// Draws in an empty ship and returns the names of the faults, in order.
function drawn(draw) {
  const s = new Ship(); LOG.on = true; LOG.list.length = 0;
  try { s.part({id: 'try', parent: null, material: 'machPlate', evidence: 'A test', status: 'inferred'}, draw); } finally { LOG.on = false; }
  return faults(LOG.list.splice(0), s).map(f => f.what).sort();
}
const wall = (g, x) => g.box([x, -1, -1], [x + .02, 1, 1]);

test('an end in the air is found, a flange on it does not hide it, a wall or a blank closes it', () => {
  assert.deepEqual(drawn(g => pipe(g, [[0, 0, 0], [2, 0, 0]], .1)), ['end', 'end']);
  assert.deepEqual(drawn(g => { wall(g, 2); pipe(g, [[0, 0, 0], [2, 0, 0]], .1); joint(g, [0, 0, 0], [1, 0, 0], .1); }), ['end']);
  assert.deepEqual(drawn(g => { wall(g, 2); pipe(g, [[0, 0, 0], [2, 0, 0]], .1); blank(g, [0, 0, 0], [-1, 0, 0], .1); }), []);
  // A gland alone is no wall.
  assert.deepEqual(drawn(g => { wall(g, 2); pipe(g, [[0, 0, 0], [2, 0, 0]], .1); gland(g, [0, 0, 0], [1, 0, 0], .1); }), ['end']);
  // Nor is a wall a hand away: the gap of notes 41 and 43.
  assert.deepEqual(drawn(g => { wall(g, 2.1); wall(g, -.02); pipe(g, [[0, 0, 0], [2, 0, 0]], .1); }), ['end']);
});

test('an end inside a body is joined, one that sticks out behind a plate is not', () => {
  const held = g => wall(g, 2);
  // The end is .15 deep in a box .6 wide: nothing lies near its rim.
  assert.deepEqual(drawn(g => { held(g); g.box([-.45, -.3, -.3], [.15, .3, .3]); pipe(g, [[0, 0, 0], [2, 0, 0]], .1); }), []);
  // Through a plate, and .15 beyond it.
  assert.deepEqual(drawn(g => { held(g); wall(g, .15); pipe(g, [[0, 0, 0], [2, 0, 0]], .1); }), ['end']);
  assert.deepEqual(drawn(g => { held(g); g.quad([.15, -1, -1], [0, 2, 0], [0, 0, 2]); g.quad([.15, -1, -1], [0, 2, 0], [0, 0, 2], {back: true}); pipe(g, [[0, 0, 0], [2, 0, 0]], .1); }), ['end']);
});

test('a branch needs a tee or a saddle', () => {
  const main = g => { wall(g, 2); wall(g, -2.02); wall(g, 0); g.box([-1, 1, -1], [1, 1.02, 1]); pipe(g, [[-2, 0, 0], [2, 0, 0]], .2); };
  assert.deepEqual(drawn(g => { main(g); pipe(g, [[.5, 1, 0], [.5, .1, 0]], .06); }), ['branch']);
  assert.deepEqual(drawn(g => { main(g); pipe(g, [[.5, 1, 0], saddle(g, [.5, 0, 0], [1, 0, 0], .2, [0, 1, 0], .06)], .06); }), []);
  assert.deepEqual(drawn(g => { main(g); tee(g, [.5, 0, 0], [1, 0, 0], .2, [{to: [.5, .5, 0], r: .06, way: [0, 1, 0]}]); pipe(g, [[.5, 1, 0], [.5, .5, 0]], .06); }), []);
});

test('a flange needs its partner', () => {
  const held = g => { wall(g, 2); wall(g, -.02); pipe(g, [[0, 0, 0], [2, 0, 0]], .1); };
  assert.deepEqual(drawn(g => { held(g); flange(g, [1, 0, 0], [1, 0, 0], .2); }), ['flange']);
  assert.deepEqual(drawn(g => { held(g); for (const x of [.97, 1.03]) flange(g, [x, 0, 0], [1, 0, 0], .2); }), []);
  assert.deepEqual(drawn(g => { held(g); flange(g, [.03, 0, 0], [1, 0, 0], .2); }), []);
});

test('two surfaces in one plane are found, neighbours and backs are not', () => {
  const ship = draw => { const s = new Ship(); s.part({id: 'a', parent: null, material: 'machPlate', evidence: 'A test', status: 'inferred'}, draw); return planes(s, () => 'a').length; };
  const sheet = (g, x, y, back = false) => g.quad([x, y, 0], [0, 1, 0], [0, 0, 1], {back});
  assert.equal(ship(g => { sheet(g, 0, 0); sheet(g, .001, .5); }), 1);
  assert.equal(ship(g => { sheet(g, 0, 0); sheet(g, .006, .5); }), 0);
  assert.equal(ship(g => { sheet(g, 0, 0); sheet(g, 0, 1); }), 0);
  assert.equal(ship(g => { sheet(g, 0, 0); sheet(g, 0, 0, true); }), 0);
  assert.ok(Math.abs(common([[0, 0], [1, 0], [0, 1]], [[0, 0], [0, 1], [1, 0]]) - .5) < 1e-9);
  assert.ok(Math.abs(toFace([.2, .2, 3], [0, 0, 0], [1, 0, 0], [0, 1, 0]) - 3) < 1e-9);
});

// They were wound inside out once, and stood black in every machinery space; and turned
// like the beams, so that the frames of hull/inside looked out beside them.
test('the frames of the ship\'s side show their face to the room, fore and aft, on both sides', async () => {
  const {skin, frameFace} = await import('../fresh/ship/rooms/machinery-kit.mjs'), {between, frameFacing: facing} = await import('../fresh/ship/steel.mjs');
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  for (const at of [95, 178]) {
    const s = new Ship(), z = 5.85, x = between(at - 1, at + 1)[0].x; s.part({id: 'try', parent: null, material: 'machPlate', evidence: 'A test', status: 'inferred'}, g => skin(g, x - .5, x + .5, () => 2, 8, {stringers: []}));
    const P = i => [0, 1, 2].map(c => s.pos[i * 3 + c]), seen = {'-1': 0, 1: 0};
    for (let i = 0; i < s.idx.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map(k => P(s.idx[i + k])), m = [0, 1, 2].map(k => (a[k] + b[k] + c[k]) / 3), q = Math.sign(m[1]);
      // The front of the flange, beside its web: its back lies .011 behind, less the bow of the side.
      const deep = Math.abs(m[1]) - frameFace(x, m[2]); if (Math.abs(m[2] - z) > .6 || deep > .002 || deep < -.012 || (m[0] - x) * facing(x) < .01) continue;
      const u = sub(b, a), v = sub(c, a), ny = u[2] * v[0] - u[0] * v[2], nx = u[1] * v[2] - u[2] * v[1]; if (Math.abs(nx) > Math.abs(ny)) continue; /* the edge of the flange */ assert.ok(ny * q < 0, `frame ${x.toFixed(2)}, side ${q}: its flange looks outboard`); seen[q]++;
    }
    assert.ok(seen[1] && seen[-1], `no flange met at ${x.toFixed(2)}`);
  }
});

test('in the six boiler rooms every pipe is joined, and no two plates of a bunker or a door lie in one plane', async () => {
  const {list, log} = await look(), mine = /^machinery-(br\d|passages|steam-pipe|air-shafts)/;
  assert.ok(log.filter(e => e.what === 'pipe' && mine.test(e.part)).length > 200, 'the pipes are not read');
  const say = f => `${f.what} ${f.part} ${f.with ?? ''} at ${f.at.map(v => v.toFixed(2)).join(', ')}`;
  assert.deepEqual(list.filter(f => f.what !== 'plane' && mine.test(f.part)).map(say), []);
  const face = /^(machinery-(br\d-bunkers|passages)|openings\/wt-)/;
  assert.deepEqual(list.filter(f => f.what === 'plane' && f.area > .03 && (face.test(f.part) || face.test(f.with)) && !(f.part === 'hull/bulkheads' && f.at[2] < 2.4)).map(say), []);
  // The engine and turbine rooms, the tunnels and every other machinery space as well: the
  // steam pipes had stopped 1.4 m short of the turbine there.
  assert.ok(log.filter(e => e.what === 'pipe' && /^machinery-(er|tr|engine|changeover|thrust)/.test(e.part)).length > 200, 'the pipes of the engine rooms are not read');
  assert.deepEqual(list.filter(f => f.what !== 'plane' && !mine.test(f.part)).map(say), []);
  // Eleven drops, port and starboard, each with its mouth.
  assert.equal(log.filter(e => e.what === 'mouth').length, 22);
});
