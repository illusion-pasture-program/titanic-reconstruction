// Every watertight door of the tank top, swept over its whole travel by each of
// its drives, against all that machinery draws: plate, rods, cylinders, wheel,
// clutch, lever, magnet, crank and float keep .03 m free.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {SETTINGS, loadProps} from '../fresh/ship/props.mjs';
import {DOORS} from '../fresh/ship/trades/openings.mjs';
import {CLEAR, ROOM, SITES, against, along, around, free, sweep, taken, toShip, upright, wallOf} from '../fresh/ship/rooms/machinery-doors.mjs';

const ship = new Ship(); ship.kinds = new Ship(); await assemble(ship, {only: ['machinery']});
const was = {...SETTINGS}; Object.assign(SETTINGS, {mesh: true, sheets: 'own'}); test.after(() => Object.assign(SETTINGS, was));
const props = await loadProps({only: [...new Set(SITES.map(s => s.prop))]}), doors = new Map();
const doorOf = s => { if (!doors.has(s.prop)) { const got = props.make(new Ship(), s.prop, {}); assert.equal(got.error, undefined, `${s.prop}: ${got.error}`); doors.set(s.prop, {mesh: got.mesh, works: props.found.get(s.prop).def.works}); } return doors.get(s.prop); };

// Not mended here, and why. Each names one door and one part; all else fails.
const OPEN = {
  O: [[/tunnels-plating/, .0005, 'side and head of the tunnel, measured: 1 mm beside the frame, 12 mm over the plate raised; they do not meet']],
  H: [[/br2-head/, .02, 'a deck beam over the head of the cylinder, .021 free (#1866)']],
};

test('130: the bolted ring round the middle shaft keeps clear of doors O and N, however they move', async () => {
  // The shaft itself passes through ROOM of these two doors, so the boxes cannot tell: this is the drawing itself.
  const hull = new Ship(); hull.kinds = new Ship(); await assemble(hull, {only: ['hull']});
  for (const s of SITES.filter(s => 'ON'.includes(s.id))) {
    const ring = around(hull, s, id => id === 'hull/bulkheads').filter(({T}) => T.every(p => Math.abs(p[0] - s.x) < .1 && (p[0] - s.x) * s.face > .001 - .0335 + .030 && Math.hypot(p[1], p[2] - (s.id === 'O' ? 4.121 : 4.23)) < .45)).filter(({T}) => T.some(p => Math.abs(p[0] - (s.x - s.face * .0335)) > .035)); assert.ok(ring.length > 100, `${s.id}: ${ring.length}`);
    assert.deepEqual(against(s, doorOf(s), ring, {free: .004, step: .08}).map(f => `${s.id}: ${f.name} ${(f.d * 1000).toFixed(1)} mm from the ring at ${f.at.map(v => v.toFixed(2))}`), []);
  }
});

test('the rule knows every door where it hangs, and the side of its gear', () => {
  assert.equal(SITES.length, 12);
  for (const s of SITES) {
    const d = DOORS.find(d => d.id === s.id); assert.ok(d, `no door ${s.id}`); assert.ok(Math.abs(d.x + d.face * .0335 /* between the ship's plate at .030 and the bunker plate at .037 */ - s.x) < 1e-6 && Math.abs(d.y - s.y) < 1e-6 && Math.abs(d.base - s.base) < 1e-6 && d.face === s.face, `${s.id} hangs elsewhere`);
    const j = props.found.get(s.prop).def.joints?.magnet; assert.equal(j ? Math.sign(j[1]) : 0, s.hand, `gear of ${s.id}`);
  }
});

for (const s of SITES) {
  test(`door ${s.id}: its room holds all of it, at every place of its travel`, () => {
    const B = ROOM(s), out = new Map(); sweep(doorOf(s), (name, T) => { for (const p of T) if (!B.some(b => [0, 1, 2].every(k => p[k] > b[k] - .006 && p[k] < b[k + 3] + .006))) out.set(name, p.map(v => v.toFixed(3)).join(' ')); }, {step: .08});
    assert.deepEqual([...out], []);
  });
  test(`door ${s.id}: nothing of machinery stands within ${CLEAR} of it, raised, falling or down`, () => {
    // openings.mjs takes the place of the old part machinery-doors.
    const bad = against(s, doorOf(s), around(ship, s, id => id !== 'machinery-doors'), {lies: wallOf, step: .08}).filter(f => !(OPEN[s.id] ?? []).some(([id, least, , where = () => true]) => id.test(f.id) && f.d >= least && where(f)));
    assert.deepEqual(bad.map(f => `${f.name} and ${f.id}: ${(f.d * 100).toFixed(1)} cm at ${f.at.map(v => v.toFixed(2))}, plate ${f.down.toFixed(2)} down`), []);
  });
}

test('the sweep sees a pipe that is laid through a raised door', () => {
  const s = SITES.find(s => s.id === 'F'), o = toShip(s, [.1, 0, 3.9]), T = [[o[0], o[1] - 2, o[2]], [o[0], o[1] + 2, o[2]], [o[0], o[1] + 2, o[2] + .05]];
  assert.ok(against(s, doorOf(s), [{id: 'pipe', T}], {step: .08}).some(f => f.name === 'plate' && f.d === 0));
});

test('pipes, brackets and stiffeners go round a door by rule', () => {
  for (const s of SITES.filter(s => s.hand)) {
    const wall = s.x - s.face * .03, z = s.base + 4.1, p = along(wall, s.face, .2, s.y - 5, s.y + 5, z, .08);
    assert.equal(p.points.length, 6); assert.deepEqual([p.points[0][1], p.points.at(-1)[1]], [s.y - 5, s.y + 5]); assert.ok(Math.abs(p.at(s.y) - wall) > .4 && Math.abs(Math.abs(p.at(s.y - 4)) - Math.abs(wall)) < .21);
    const y = free(wall, s.y, .15, s.base + 2, s.base + 2.5); assert.ok(taken(wall, s.base + 2, s.base + 2.5, .54).every(([a, b]) => y + .15 <= a || y - .15 >= b));
    for (const [a, b] of upright(wall, s.face, s.y, .06, s.base, s.base + 6.5).lengths) assert.ok(a > s.base + 4.3 && b > a, `a stiffener at ${a} to ${b} behind door ${s.id}`);
  }
  assert.equal(along(120, 1, .3, -5, 5, 6, .08).points.length, 2, 'no door, no set');
});
