// Where a pipe leaves another there stands one casting, with one branch, and every arm of it is
// flanged, or screwed where the pipes are small. The owner, 25 December, of the steam pipe to the
// windlass engines: "a four-way intersection for a pipe like this isn't a real thing is it?" On the
// main steam pipe it was (ship/pipe-nodes.mjs); on small steam pipes tees set apart are our rule.
import test from 'node:test';
import assert from 'node:assert/strict';
process.env.FRESH_DRAWN = '0'; // drawn anew: the store of drawings has no record of joints
const {Ship} = await import('../fresh/ship/core.mjs');
const {LOG, barrel, elbow, neck} = await import('../fresh/ship/rooms/machinery-joints.mjs');
const {APART, SCREWED, crowded, halfOf, nodes} = await import('../fresh/ship/pipe-nodes.mjs');
const {entries} = await import('../fresh/ship/networks.mjs');
const {assemble} = await import('../fresh/ship/modules.mjs');
const {faults} = await import('../fresh/crew/tools/joined.mjs');

const off = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const pipe = (id, path, size, more = {}) => ({id, sys: 'steam', path, size, ...more});
const main = pipe('steam/m', [[0, 0, 0], [10, 0, 0]], .15);

test('two branches at one point, and two too close for their flanges, are found', () => {
  const to = (id, x, y) => pipe('steam/' + id, [[x, 0, 0], [x, y, 0]], .12, {from: ['steam/m']}), want = APART(.075, .06, .06);
  assert.equal(crowded([main, to('a', 5, 2), to('b', 5, -2)]).cross.length, 1);
  assert.equal(crowded([main, to('a', 5, 2), to('b', 5 + want - .05, -2)]).close.length, 1);
  assert.deepEqual(crowded([main, to('a', 5, 2), to('b', 5 + want + .01, -2)]), {cross: [], close: []});
});
test('no steam or exhaust pipe of the ship has two branches at one point', () => {
  assert.deepEqual(crowded(entries()).cross.filter(c => ['steam', 'exhaust'].includes(c.a.kind)).map(c => `${c.a.run} and ${c.b.run} on ${c.a.main}`), []);
});
test('nor two so close that their flanges meet, and the centre boiler of room 2 steams to starboard (Plate VI)', () => {
  assert.deepEqual(crowded(entries()).close.filter(c => ['steam', 'exhaust'].includes(c.a.kind)).map(c => `${c.a.run} and ${c.b.run} on ${c.a.main}: ${Math.round(c.d * 1e3)} mm`), []);
  const e = entries().find(e => e.id === 'steam/header-2-centre'); assert.ok(e.path.at(-1)[1] < -4); assert.deepEqual(e.to, ['steam/main-stbd-2']);
});
test('every engine of the windlass gear can be shut off alone', () => {
  const all = entries(), engines = all.filter(e => /^steam\/(windlass-engine|capstan-engine|hawser-winch$)/.test(e.id)), had = new Set(all.filter(e => e.id.startsWith('steam/stop/')).flatMap(e => e.from));
  assert.equal(engines.length, 9); assert.deepEqual(engines.filter(e => ![e.from].flat().some(id => had.has(id))).map(e => e.id), []);
});

function drawn(draw) {
  const s = new Ship(); LOG.on = true; LOG.list.length = 0;
  try { s.part({id: 'try', parent: null, material: 'machPlate', evidence: 'A test', status: 'inferred'}, draw); } finally { LOG.on = false; }
  return {s, log: LOG.list.splice(0)};
}
test('the neck of a casting starts on its body and ends at its mouth, straight or leaning', () => {
  for (const way of [[0, 1, 0], [0, 0, -1], [Math.SQRT1_2, Math.SQRT1_2, 0]]) for (const w of [.03, .06, .09]) {
    const {s} = drawn(g => neck(g, [0, 0, 0], [1, 0, 0], .09, way, w, .32)); let low = Infinity, high = -Infinity;
    for (let i = 0; i < s.pos.length; i += 3) { const p = [s.pos[i], s.pos[i + 1], s.pos[i + 2]]; assert.ok(p.every(Number.isFinite)); low = Math.min(low, Math.hypot(p[1], p[2])); high = Math.max(high, p.reduce((v, c, k) => v + c * way[k], 0)); }
    assert.ok(low > .08 && low < .092, `${way} ${w}: nearest to the middle line ${low}`); assert.ok(Math.abs(high - .32) < 1e-6);
  }
});
test('a body has a flange on each open arm, and a bend one on either end', () => {
  assert.equal(drawn(g => barrel(g, [0, 0, 0], [1, 0, 0], .08, .1, [.2, .2])).log.filter(e => e.what === 'joint').length, 2);
  assert.equal(drawn(g => barrel(g, [0, 0, 0], [1, 0, 0], .02, .03, [.06, .06], {screwed: true})).log.filter(e => e.what === 'joint').length, 0);
  assert.equal(drawn(g => elbow(g, [0, 0, 0], [1, 0, 0], [0, 1, 0], .08, .08, [.13, .13])).log.filter(e => e.what === 'joint').length, 2);
});
test('windlass gear as drawn: one body to a place, a joint on every arm, no end in the air', {timeout: 900000}, async () => {
  const ship = new Ship(); ship.kinds = new Ship(); LOG.on = true; LOG.list.length = 0;
  try { await assemble(ship, {only: ['hull', 'ground-tackle']}); } finally { LOG.on = false; }
  const log = LOG.list.splice(0).filter(e => /^ground-tackle\/(winch-)?pipes/.test(e.part)), all0 = log.filter(e => e.part !== 'ground-tackle/winch-pipes'), bodies = log.filter(e => e.what === 'tee' && e.body), joints = log.filter(e => e.what === 'joint'), pipes = log.filter(e => e.what === 'pipe'), branch = log.filter(e => e.what === 'branch');
  assert.ok(bodies.length >= 9 && pipes.length > 20);
  bodies.forEach((a, i) => bodies.slice(i + 1).forEach(b => assert.ok(off(a.at[0], b.at[0]) > a.L + b.L - .06, `two bodies in one place at ${a.at[0]}`)));
  // Two joints in one place are two castings in one place, too.
  joints.forEach((a, i) => joints.slice(i + 1).forEach(b => assert.ok(off(a.at[0], b.at[0]) > .02, `two joints in one place at ${a.at[0]}`)));
  const flanged = p => joints.some(j => off(j.at[0], p) < .012);
  for (const b of branch) if (b.main > SCREWED) assert.ok(flanged(b.at[1]), `no joint on the branch at ${b.at[1]}`);
  const {mine} = nodes(); let pieces = 0;
  for (const p of pipes) for (const [end, at] of [['start', p.at[0]], ['end', p.at.at(-1)]]) { const n = mine.get(`${p.run} ${end}`); if (n?.form !== 'piece' || off(n.at, at) > .05) continue; pieces++; const b = bodies.find(o => off(o.at[0], n.at) < .01); assert.ok(b, `${p.run} has no casting on ${n.main}`); assert.ok(joints.filter(j => { const d = off(j.at[0], n.at); return d > halfOf(n.R, n.r) - .02 && d < b.L + .02; }).length >= 2, `no flanges in ${n.main} at ${n.at}`); }
  assert.ok(pieces > 6);
  // At every stop valve the lagging stops short of the flanges, by the length of a bolt.
  const valves = all0.filter(e => e.what === 'valve'), bared = all0.filter(e => e.what === 'bared'); assert.equal(valves.length, 10); assert.equal(bared.length, 10);
  for (const v of valves) { const b = bared.find(q => off(q.at[0].map((c, i) => (c + q.at[1][i]) / 2), v.at[0]) < .01); assert.ok(b, `no bare pipe at the valve ${v.at[0]}`); assert.ok(off(b.at[0], b.at[1]) / 2 > v.L + .06 && Math.abs(b.r - v.r) < .001, `the lagging comes to the flange of the valve ${v.at[0]}`); }
  // Two pipes aft hang on those of the steering gear, which are not drawn here; the exhaust goes to the open air.
  const all = new Map(entries().map(e => [e.id, e])), here = new Set(pipes.map(p => p.run)), out = (e, p) => { const r = all.get(e.run); return [r.to].flat().includes('open air') && off(p, r.path.at(-1)) < .05 || [r.from, r.to].flat().some(id => { const o = all.get(id); return o?.path && !here.has(id) && [o.path[0], o.path.at(-1)].some(q => off(q, p) < .05); }); };
  const air = faults(log, ship, (e, p) => out(e, e.at[0] === p || off(e.at[0], p) < off(e.at.at(-1), p) ? e.at[0] : e.at.at(-1)) || ship.placed.some(q => off(q.p, p) < 2.5)).filter(f => f.what === 'branch' || f.what === 'end').map(f => `${f.what} ${f.run} ${f.at.map(v => v.toFixed(2))}`);
  assert.deepEqual(air, []);
});
