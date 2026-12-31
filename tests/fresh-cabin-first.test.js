// The ordinary first-class cabins: each has what White Star's plan of December 1911 draws in it, a
// person can live in it, and nothing stands in anything else. The plan as read is
// fresh/crew/runs/cabins-first-plan.json, the rule fresh/ship/trades/cabin-first-rule.mjs. This
// asks the rule and needs no build; with a build (PACK=<pack>, else fresh-draft) it also counts
// what was drawn.
import test from 'node:test';
import assert from 'node:assert/strict';
import {inside, rooms} from '../fresh/ship/plan.mjs';
import {CABINS, OTHERS, answers, pieces, plan, question, read, reading, seated, sleeps, wanted} from '../fresh/ship/trades/cabin-first-rule.mjs';
import {furnish} from '../fresh/ship/trades/cabin-first.mjs';
import {WAY, meet, outline, room, served, walk} from '../fresh/ship/trades/cabin-fit.mjs';
import {fieldsOf, firstPanels} from '../fresh/ship/panels.mjs';
import {OWED, PACK, classOf, packed, standing} from '../fresh/crew/owed.mjs';

const has = (P, n) => P.set.filter(c => c.name === n), names = id => furnish(id).put.map(p => p.name), all = CABINS.map(plan);

test('every first-class cabin is furnished, but those of the photographs and the parlour suites', () => {
  const first = rooms.filter(r => classOf(r.purpose) === 'first').map(r => r.id);
  assert.equal(CABINS.length, 352); assert.equal(first.length, 368);
  assert.deepEqual(first.filter(id => !CABINS.includes(id)).sort(), OTHERS.filter(id => first.includes(id)).sort());
});
test('what was read, read with doubt and not read is kept apart', () => {
  const n = {read: 0, doubt: 0}; for (const id of CABINS) { assert.ok(read(id), `${id} is not read`); n[reading(id)]++; }
  assert.equal(n.read + n.doubt, CABINS.length); assert.ok(n.read > n.doubt, JSON.stringify(n));
  for (const id of CABINS) assert.equal(answers()[id].read, reading(id), id);
});
test('the answers kept belong to the rule and the plan of today', () => {
  const old = CABINS.filter(id => answers()[id]?.of !== question(id));
  assert.equal(old.length, 0, `node fresh/crew/tools/cabins-first.mjs: ${old.slice(0, 8).join(' ')}`);
});
test('each piece of the plan stands in the room or is named as left out, with its true place', () => {
  for (const P of all) {
    const want = wanted(P.id), got = P.set.map(c => c.for);
    assert.deepEqual([...got, ...P.left].sort(), want.map(w => w.berth).sort(), P.id);
    for (const c of P.set) { assert.ok(pieces(P.id).some(p => p.at === c.at), `${P.id}: ${c.name} has lost its place on the plan`); assert.ok(Number.isFinite(c.off), P.id); }
    assert.ok(has(P, 'bed').length, `${P.id} has no bed`);
  }
});
// Not a goal but what was reached on 25 December 2026, so that it does not get worse: 55 of 2,205 left out,
// 1,844 of 2,150 within .60 m. Before the doors were hung as the plans have them (first-doors.mjs)
// it was 72 left out and 482 farther off. Most of the 306 now give way to another piece or a wall.
test('no more pieces are left out or stand far from their place on the plan than today', () => {
  const set = all.flatMap(P => P.set), left = all.flatMap(P => P.left), near = set.filter(c => c.off <= .6).length;
  assert.ok(left.length <= 55, `${left.length} of ${set.length + left.length} left out`);
  assert.ok(near > .855 * set.length, `${near} of ${set.length} within .60 m`);
});
test('a seat where the plan has one; the fifteen without are named in owed.mjs', () => {
  const none = CABINS.filter(id => !seated(id)), row = OWED.find(o => o.what === 'seat');
  assert.equal(none.length, 14); // the fifteenth is in a parlour suite, which is not ours
  for (const r of rooms) if (classOf(r.purpose) === 'first' && CABINS.includes(r.id)) assert.equal(row.to.first(r), +!none.includes(r.id), r.id);
});
test('nothing stands in anything else, in a wall, or in the swing of the door', () => {
  for (const {id, R, set} of all) {
    // Only a chair pushed under its own table or desk shares ground with it.
    for (const [i, a] of set.entries()) for (const b of set.slice(i + 1)) if (a.under !== b.name && b.under !== a.name) assert.ok(!(a.foot < b.top && b.foot < a.top && meet(a.poly, b.poly)), `${id}: ${a.name} in ${b.name}`);
    for (const c of set) for (const [x, y] of c.poly.map((p, i, l) => p.map((v, k) => v + (l[(i + 2) % 4][k] - v) * .01))) assert.ok(inside(R.ring, x, y), `${id}: ${c.name} in a wall`);
    // A leaf that opens into the next room takes no floor here; the rule takes its swing out of `zones`.
    for (const D of room(R).doors.filter(D => room(R).zones.some(z => z.poly === D.sector))) for (const c of set) assert.ok(!meet(c.poly, D.sector), `${id}: the door strikes the ${c.name}`);
  }
});
test('a person walks in on a way of .60 m and gets before every piece', () => {
  assert.equal(WAY, .60); const narrow = [];
  for (const {id, R, set, walk: w} of all) {
    // Rooms of ours that have no such way even when they stand empty cannot be asked for one.
    if (!walk(R, []).through) { narrow.push(id); continue; }
    if (!w.through) { narrow.push(id); continue; }
    for (const c of set) if (!c.piece.aside && c.name !== 'bed') assert.ok(served(w, c, c.piece.reach), `${id}: nobody gets to the ${c.name}`);
  }
  assert.ok(narrow.length <= 8, `${narrow.length} without a way: ${narrow.join(' ')}`);
});
test('things on the walls hang clear of furniture, doors, ports and one another', () => {
  const size = {'prop/hook-double-dark': [.09, 1.60, 1.84], 'prop/hook-triple-dark': [.09, 1.62, 1.84], 'lower/notice': [.22, 1.45, 1.79, .025], 'prop/rack-first': [1.20, 1.47, 1.91, .185], 'prop/pocket-wicker': [.26, 1.08, 1.24, .12], 'prop/berth-pullman': [1.88, 1.61, 2.27, .20]};
  for (const id of CABINS) {
    const {R, set, hung, put} = furnish(id), seen = [];
    for (const h of [...put, ...hung]) { const z = size[h.name]; if (!z) continue;
      const [x, y, , t] = h.at, n = [Math.cos(t), Math.sin(t)], e = [-n[1], n[0]], w = z[0] / 2, out = z[3] ?? .08, poly = [[-w, 0], [w, 0], [w, out], [-w, out]].map(([s, d]) => [x + e[0] * s + n[0] * d, y + e[1] * s + n[1] * d]);
      // The pocket hangs over the bed between its posts, where that is only .75 high.
      for (const c of set) if (!(c.name === 'bed' && /pocket/.test(h.name))) assert.ok(!(c.top > z[1] && c.foot < z[2] && meet(c.poly, poly)), `${id}: ${h.name} in the ${c.name}`);
      for (const o of seen) assert.ok(!(o.z[1] < z[2] && o.z[2] > z[1] && meet(o.poly, poly)), `${id}: ${h.name} on ${o.name}`);
      for (const b of R.edges) for (const q of b.holes) assert.ok(!(q.lo < z[2] && q.hi > z[1] && meet(outline(b, q.a, q.b, 0, .05), poly)), `${id}: ${h.name} before an opening`);
      seen.push({name: h.name, z, poly}); }
  }
});
test('one kind of hook in a room, and it hangs in the middle of a field of the panelling (Fig. 111)', () => {
  let all = 0, mid = 0;
  for (const id of CABINS) {
    const {R, hung} = furnish(id), hooks = hung.filter(h => /hook/.test(h.name)); assert.equal(new Set(hooks.map(h => h.name)).size, 1, id);
    const M = R.edges.flatMap(b => fieldsOf(b, firstPanels(R.r.d)).map(([a, e]) => b.at((a + e) / 2, 0)));
    for (const h of hooks) { all++; if (M.some(m => Math.hypot(m[0] - h.at[0], m[1] - h.at[1]) < .01)) mid++; }
  }
  assert.ok(mid > .85 * all, `${mid} of ${all}`);
});
test('an upper berth over each bed the plan gives two, or it is named as lacking', () => {
  for (const id of CABINS) { const F = furnish(id), n = F.put.filter(p => p.name === 'prop/berth-pullman').length; assert.equal(n + F.lacks.length, F.set.filter(c => c.upper).length, id); }
});
test('the places kept for others are given in every room', () => {
  const cold = [];
  for (const id of CABINS) { const {free, n} = furnish(id); assert.ok(free.push && free.number, `${id}: no place for the plate at the door`); assert.ok(free.bell.length >= n && n === sleeps(id), `${id}: ${free.bell.length} pushes for ${n}`); if (!free.heater) cold.push(id); }
  assert.ok(cold.length <= 12, `${cold.length} without a place for a heater: ${cold.join(' ')}`);
});
test('the grades differ as the plan has them', () => {
  assert.ok(CABINS.filter(id => names(id).includes('prop/washstand-first-double')).length > 60);
  for (const id of CABINS) assert.ok(!names(id).includes('prop/desk-first') || pieces(id).some(p => p.code === 'R'), id);
});
test('drawn as planned', {skip: packed ? false : `${PACK} is not built`}, t => {
  const {count, byId} = standing(); if (!count.get('prop/dressing-table-first')) return t.skip(`${PACK} has no such cabins yet`);
  for (const id of CABINS) { const m = byId.get(id).things, want = {}; for (const {name} of furnish(id).put) want[name] = (want[name] ?? 0) + 1; for (const [k, v] of Object.entries(want)) assert.ok((m.get(k) ?? 0) >= v, `${id}: ${k} ${m.get(k) ?? 0} of ${v}`); assert.ok(byId.get(id).lamps, `${id} is dark`); }
});
