// The account of the stores: every line can be followed to its packages and back,
// and nothing is lost between the sources and the rooms.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {account, cost, kinds} from '../fresh/crew/tools/stowage-account.mjs';
import {manifest, sources, STATUS} from '../fresh/crew/tools/stowage-lines.mjs';

const {out, all, stacks} = account(), sum = (a, f) => a.reduce((s, v) => s + f(v), 0), byId = new Map(all.map(l => [l.id, l]));

test('the sum of the lines is the sum in the rooms, and what is drawn and what is only counted', () => {
  const lines = sum(all, l => l.packages);
  assert.equal(sum(out.rooms, q => q.packages), lines);
  assert.equal(sum(stacks, s => s.n), lines);
  assert.equal(out.totals.drawn + out.totals.countedNotDrawn, lines);
  assert.equal(sum(out.kinds, k => k.count), lines);
  assert.ok(Math.abs(sum(out.rooms, q => q.tons) - out.totals.tons) < 5, 'tons');
});
test('a line runs through its stacks without a gap, and every stack names its lines', () => {
  const seen = new Map();
  for (const s of stacks) { assert.ok(s.of.length, s.id); assert.equal(sum(s.of, ([, a, b]) => b - a + 1), s.n, s.id); assert.ok(s.n <= s.grid[0] * s.grid[1] * s.grid[2] || kinds[s.pack].form === 'none', s.id); for (const [id, a, b] of s.of) { assert.ok(byId.has(id), `${s.id} holds goods of no line: ${id}`); assert.equal(byId.get(id).pack, s.pack); if (!seen.has(id)) seen.set(id, []); seen.get(id).push([a, b]); } }
  for (const l of all) { let at = 0; for (const [a, b] of (seen.get(l.id) ?? []).sort((p, q) => p[0] - q[0])) { assert.equal(a, at + 1, l.id); at = b; } assert.equal(at, l.packages, l.id); }
  assert.equal(new Set(stacks.map(s => s.id)).size, stacks.length);
});
test('no line without a verdict, a source, and a reason where it is estimated', () => {
  for (const l of out.lines) {
    assert.ok(l.verdict, l.id); assert.ok(STATUS.includes(l.status), `${l.id}: ${l.status}`); assert.ok(l.id === 'coal' || ['derived', 'estimated'].includes(l.weightStatus), `${l.id}: weight ${l.weightStatus}`);
    if (['food', 'drink', 'ware', 'linen'].includes(l.group)) assert.ok(!/recorded/.test(l.status), `${l.id}: the food list is no record of this voyage`);
    assert.ok(l.source.split(' ')[0] in sources, `${l.id}: ${l.source}`); if (l.status === 'estimated') assert.ok(l.why, `${l.id} is estimated without a reason`);
  }
  for (const s of stacks) if (s.verdict !== 'drawn') assert.ok(s.why, s.id);
  for (const k of out.kinds) assert.ok(k.why, k.id);
  for (const r of out.refused) assert.ok(r.verdict && r.source, r.id);
});
test('packed goods add up: the packages hold the count of the line and not one more than needed', () => {
  for (const l of all) for (const n of l.nest) { assert.ok(n.packages * n.to >= n.items - 1e-6, l.id); assert.ok((n.packages - 1) * n.to < n.items || !n.items, l.id); }
  for (const l of all) if (l.parts) assert.equal(sum(l.parts, q => q.packages), l.packages, l.id);
  assert.equal(byId.get('eggs').packages, 28); // 40,000 eggs, 1,440 to the long case
});
test('every line of the manifest is in the account', () => {
  assert.equal(all.filter(l => l.group === 'cargo').length, manifest.trim().split('\n').reduce((s, r) => s + r.split('|')[2].split(/; (?=\d+ [A-Z])/).length, 0));
  const potatoes = all.filter(l => l.pack === 'Q'); assert.equal(sum(potatoes, l => l.count), 1196 + 318 + 1961);
});
test('goods fit their rooms, and packages weigh what such things weigh', () => {
  for (const q of out.rooms) assert.ok(q.fits, `${q.id} is over full: ${q.goodsM3} of ${q.m3} m3`);
  for (const k of out.kinds) if (k.goods) { assert.ok(k.solid > 0 && k.solid <= 1, k.id); const own = k.kg / (k.m3 * k.solid); assert.ok(own > 200 && own < 14000, `${k.id}: its stuff would weigh ${own.toFixed(0)} kg/m3`); }
  assert.ok(out.totals.tons < out.weights.load.tons, 'more aboard than her draught allows');
});
test('far away a stack is a handful of triangles', () => { for (const s of stacks) assert.ok(cost(kinds[s.pack], s.grid).far < 60); });
test('the written account is the one the lines give', () => { assert.deepEqual(JSON.parse(readFileSync(new URL('../fresh/crew/runs/stowage.json', import.meta.url), 'utf8')), JSON.parse(JSON.stringify(out))); });
