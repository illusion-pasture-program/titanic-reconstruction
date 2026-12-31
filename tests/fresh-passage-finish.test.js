// The finished first-class passage: its lamps on the centre line at equal steps, each in the middle of a bay between two
// beams, and no run in sight where the runs have been laid anew (crew/tools/runs-passages.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
process.env.FRESH_PASSAGE = 'new'; // before the ship is read: the new passage is still behind its switch

const {baysOf, lampsOf, lanesOf} = await import('../fresh/ship/passage-lamps.mjs');
const {listOf} = await import('../fresh/ship/networks.mjs');
const {inSight} = await import('../fresh/crew/passage-sight.mjs');
const {linedAt} = await import('../fresh/ship/passage-lining.mjs');
const {FACE, strap} = await import('../fresh/ship/frieze.mjs');
const {heads, passageWall} = await import('../fresh/ship/passage-walls.mjs');
const DECKS = ['A', 'B', 'C', 'D'];

test('fore and aft every lamp hangs on the centre line, in the middle of a bay', () => {
  let n = 0;
  for (const d of DECKS) { const B = baysOf(d), L = lanesOf(d); for (const l of lampsOf(d).filter(q => q.along === 'x')) {
    const [, a, b] = L[l.lane].at.reduce((p, q) => Math.abs(q[0] - l.x) < Math.abs(p[0] - l.x) ? q : p);
    assert.ok(Math.abs(l.y - (a + b) / 2) < .03, `${d} ${l.x.toFixed(2)},${l.y.toFixed(2)}: walls at ${a.toFixed(2)} and ${b.toFixed(2)}`);
    assert.ok(B.some(x => Math.abs(x - l.x) < .01), `${d} ${l.x.toFixed(2)},${l.y.toFixed(2)} is not in the middle of a bay`); n++;
  } }
  assert.ok(n > 100, `only ${n} lamps`);
});

test('in the long port passage of B they are evenly spaced and in one line', () => {
  const row = lampsOf('B').filter(l => l.along === 'x' && l.y > 3 && l.y < 4.6 && l.x > 97 && l.x < 155).sort((a, b) => a.x - b.x), steps = row.slice(1).map((l, i) => l.x - row[i].x);
  assert.ok(row.length >= 18, `${row.length} lamps`);
  assert.ok(Math.max(...steps) - Math.min(...steps) < .1, steps.map(s => s.toFixed(2)).join(' '));
  assert.ok(Math.max(...row.map(l => l.y)) - Math.min(...row.map(l => l.y)) < .05, row.map(l => l.y.toFixed(3)).join(' '));
});

test('nothing is hung under the beams to hide the runs', () => assert.equal(linedAt('B', 132, 3.8), null));

// A drawing board that keeps triangles with their material; the wall runs along x and the passage lies at -y.
const board = () => { const V = [], T = [], g = {material: '', mat(m) { g.material = m; }, vertex(p, n) { V.push({p, n}); return V.length - 1; }, tri(...t) { T.push({m: g.material, v: t.map(i => V[i])}); }, panel() {}}; return {g, T}; };
const facing = T => T.filter(({v: [a, b, c]}) => { const u = b.p.map((v, i) => v - a.p[i]), w = c.p.map((v, i) => v - a.p[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; return Math.hypot(...n) > 1e-9 && n.reduce((s, v, i) => s + v * (a.n[i] + b.n[i] + c.n[i]), 0) <= 0; }).length;

test('the strap on the cove is of one breadth from bead to foot, and looks outward', () => {
  const {g, T} = board(); strap(g, (u, o, z) => [u, -o, z], 0, 2.4); const x = new Set(T.flatMap(t => t.v.map(v => Math.abs(v.p[0]).toFixed(5))));
  assert.equal(x.size, 1); assert.equal(facing(T), 0); assert.ok(T.every(t => t.m === 'store/brass-satin'));
  const z = T.flatMap(t => t.v.map(v => v.p[2])); assert.ok(Math.min(...z) < 2.4 - .22 && Math.max(...z) > 2.4 - .08, 'from the round moulding up to the bead');
});

test('no slot between the cornice and the cove, and nothing but plain board behind a bell board', () => {
  const {g, T} = board(), top = 2.23, plain = [[1.5, 2.6]]; passageWall(g, [0, 0], [4, 0], 0, 2.6, {top, plain}); assert.equal(facing(T), 0);
  const P = T.flatMap(t => t.v.map(v => v.p)), round = FACE.filter(([, w]) => w > .21).map(([o]) => o), high = P.filter(p => p[2] > top - .001);
  assert.ok(high.length && high.every(p => p[1] === 0 /* the closed end of a block, on the wall */ || -p[1] > Math.min(...round) && -p[1] < Math.max(...round) + .001), 'its top lies under the round moulding of the cove');
  assert.deepEqual(P.filter(p => p[0] > 1.56 && p[0] < 2.54 && p[2] > .95 && p[2] < top - .07), []);
  assert.ok([1.5, 2.6].every(x => P.some(p => Math.abs(p[0] - x) < .05 && p[2] > 1.5)), 'a pilaster on either side');
});

test('the wall goes on over a mouth beside the end wall, and closes a slot too narrow for a way', () => {
  const runs = [{a: 1, b: 5}], over = heads(runs, (v, out) => out > 0 ? v > .34 : v < 1, .049, (v, way) => way < 0 ? .66 : null);
  assert.equal(over.length, 1); assert.ok(over[0].end === -1 && !over[0].fill && Math.abs(over[0].a - .36) < 1e-9 && Math.abs(over[0].b - .951) < 1e-9);
  const slot = heads(runs, (v, out) => out > 0 ? v > .84 : v < 1, .049, (v, way) => way < 0 ? .16 : null); assert.equal(slot.length, 1); assert.ok(slot[0].fill && slot[0].b === 1);
  assert.deepEqual(heads(runs, (v, out) => out > 0 || v < 1, .049, () => null), [], 'none where no wall stands across: it would end in the air');
});

const laid = listOf('electrical').has('el/tray/cable/B-p-fore-2');
test('no run is in sight in either long passage of B, nor in the ways that open on them', {skip: !laid && 'the runs of this list are not laid anew yet'}, () => {
  assert.deepEqual(inSight(['B']).filter(f => f.x > 95.3 && f.x < 155.6 && Math.abs(f.y) < 7.4 && f.m > .1).map(f => `${f.id} ${f.m.toFixed(1)} m at ${f.x.toFixed(1)},${f.y.toFixed(1)}`), []);
});
