// The goods as they stand in the ship: one object for each stack of the account and no
// other, each in its room, none in another, in a door, a pillar or a pipe.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inside, roomOf} from '../fresh/ship/plan.mjs';
import {Ship} from '../fresh/ship/core.mjs';
import {loadProps} from '../fresh/ship/props.mjs';
import {untaken} from '../fresh/ship/claims.mjs';
import {columns} from '../fresh/ship/props/stow.mjs';
import {shut} from '../fresh/app/forms.ts';
import {DUNNAGE, floorPlan, tiers} from '../fresh/crew/tools/stowage-place.mjs';
import {free, shares} from '../fresh/crew/tools/stowage-flood.mjs';
delete process.env.FRESH_STOWAGE; // as every build draws it: three were published with empty holds while it had to be asked for
const {markOf, closed, clearViews} = await import('../fresh/ship/trades/stowage.mjs'), {assemble} = await import('../fresh/ship/modules.mjs');

const read = n => JSON.parse(readFileSync(new URL('../fresh/crew/runs/' + n, import.meta.url), 'utf8')), account = read('stowage.json'), places = read('stowage-places.json');
const kinds = Object.fromEntries(account.kinds.map(k => [k.id, k])), drawn = account.stacks.filter(s => s.verdict === 'drawn');
const boxes = drawn.filter(s => places[s.id]).map(s => { const [x, y, z, turn, level, on] = places[s.id], k = kinds[s.pack], l = s.grid[0] * k.size[0] / 2, b = s.grid[1] * k.size[1] / 2; return {s, x, y, z, hx: Math.abs(Math.sin(turn)) > .5 ? b : l, hy: Math.abs(Math.sin(turn)) > .5 ? l : b, high: tiers(s) * k.size[2], level, on}; });

test('every drawn stack has a place, and no place is without a stack', () => {
  assert.deepEqual(Object.keys(places).sort(), drawn.map(s => s.id).sort());
});
test('a view that lay in a stack looks out from open floor, and one that did not stays', () => {
  const b = boxes.find(b => b.s.room === 'orlop-mail'), free = {eye: [206, -13, 60], target: [200, 0, 60]}, views = {in: {eye: [b.x, b.y, b.z + .9], target: [b.x + 3, b.y, b.z + .9]}, free: structuredClone(free)};
  assert.deepEqual(clearViews(views), ['in']); assert.deepEqual(views.free, free); const [x, y] = views.in.eye;
  assert.ok(inside(roomOf('orlop-mail').ring, x, y)); assert.ok(!boxes.some(o => o.s.room === 'orlop-mail' && Math.abs(x - o.x) < o.hx && Math.abs(y - o.y) < o.hy)); assert.deepEqual(clearViews(views), []);
});
test('no stack stands in another, outside its room, or on air', () => {
  const by = Map.groupBy(boxes, b => b.s.room);
  for (const [room, list] of by) for (const [i, a] of list.entries()) {
    assert.ok(inside(roomOf(room).ring, a.x, a.y), a.s.id + ' is outside its room');
    if (a.on) { const u = list.find(b => b.s.id === a.on); assert.ok(u && Math.abs(u.z + u.high + DUNNAGE - a.z) < .004, a.s.id + ' does not rest on ' + a.on); }
    for (const b of list.slice(i + 1)) if (Math.min(a.z + a.high, b.z + b.high) - Math.max(a.z, b.z) > .002) assert.ok(Math.abs(a.x - b.x) > a.hx + b.hx - .045 || Math.abs(a.y - b.y) > a.hy + b.hy - .045 || a.level || b.level, `${a.s.id} stands in ${b.s.id}`);
  }
});
test('ways, doors, hatches, pillars and pipes stay clear', () => {
  for (const [room, list] of Map.groupBy(boxes, b => b.s.room)) {
    const F = floorPlan(room);
    for (const b of list) {
      if (!b.level) for (let x = b.x - b.hx + .06; x < b.x + b.hx - .05; x += .1) for (let y = b.y - b.hy + .06; y < b.y + b.hy - .05; y += .1) { const c = Math.floor((y - F.y0) / .05) * F.W + Math.floor((x - F.x0) / .05); assert.ok(F.free[c] && !F.way[c], b.s.id + ' stands in the way'); }
      for (const o of F.over) assert.ok(o.b[0] >= b.x + b.hx || o.b[2] <= b.x - b.hx || o.b[1] >= b.y + b.hy || o.b[3] <= b.y - b.hy || o.z[0] >= b.z + b.high || o.z[1] <= b.z, `${b.s.id} meets ${o.what}`);
    }
  }
});
test('a stack that was started has lost none of its packages', () => {
  const started = drawn.filter(s => s.started); assert.ok(started.length > 10);
  for (const s of started) for (const seed of [0, 1, 2]) { const c = columns(s, seed); assert.equal(c.reduce((a, b) => a + b, 0), s.n, s.id); assert.ok(Math.max(...c) <= s.grid[2] && Math.min(...c) >= 0, s.id); }
});
test('goods are drawn for one who is in the room or at a way into it, and for nobody else', () => {
  const thing = b => ({kind: 'prop/stow@pack=' + b.s.pack, lo: [b.x - b.hx, b.y - b.hy, b.z], hi: [b.x + b.hx, b.y + b.hy, b.z + b.high]});
  const rooms = [...new Set(boxes.map(b => b.s.room))], list = rooms.map(closed), far = [[150, 0, 30], [100, 15, 40], [300, 0, 25]];
  for (const [i, room] of rooms.entries()) for (const b of boxes.filter(b => b.s.room === room)) {
    const r = list[i], t = thing(b); assert.ok(r.ways.length, room);
    assert.equal(shut(t, [b.x, b.y, b.z + 1], list), false, b.s.id + ' is hidden from one who stands by it'); for (const w of r.ways) assert.equal(shut(t, [w[0], w[1], w[2] + .5], list), false, b.s.id + ' is hidden from the door');
    for (const e of far) assert.equal(shut(t, e, list), true, b.s.id + ' is drawn for one who is not there');
  }
  assert.equal(shut({kind: 'baths/chair', lo: [205, -5, 7], hi: [206, -4, 8]}, far[0], list), false, 'other things are left alone');
});
test('every shape is right side out', async () => {
  // Rolls once lay inside out: seen, but without any light (25 December).
  const s = new Ship(); s.props = await loadProps(); s.part({id: 'p', name: 'p', parent: null, material: 'store/pine', evidence: 'test', status: 'inferred'}, g => { for (const pack of Object.keys(kinds).filter(k => drawn.some(d => d.pack === k))) g.put('prop/stow', 0, 0, 0, 0, {with: {pack, grid: '1x1x1', n: 1}}); });
  const K = s.kinds, at = (v, o) => [0, 1, 2].map(a => K.pos[v * 3 + a] - (o?.[a] ?? 0));
  const shapes = K.parts.filter(p => /pack=/.test(p.id)); assert.ok(shapes.length > 10, 'no shapes were looked at');
  for (const part of shapes) {
    const mid = part.lo.map((v, a) => (v + part.hi[a]) / 2); let vol = 0;
    for (const [i, own] of K.idx.entries()) { if (i % 3 || K.vpart[own] !== part.index) continue; const [a, b, c] = [0, 1, 2].map(j => at(K.idx[i + j], mid)); vol += a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]); }
    assert.ok(vol > 0, part.id + ' is inside out');
  }
});
test('a mark names somebody who is on the manifest, or the line', () => {
  for (const l of account.lines.filter(l => l.group === 'cargo')) { const m = markOf(l); assert.ok(m === null || /^[A-Z&]{1,4}$/.test(m), `${l.id}: ${m}`); }
});
test('water finds more room as the goods soak, never less', () => {
  for (const [id, r] of Object.entries(shares(account))) { let was = r.tight; assert.ok(r.tight > 0 && r.soaked <= 1, id); for (const h of [.1, .5, 1, 2, 5, 1000]) { const v = free(r, h); assert.ok(v >= was - 1e-9, id); was = v; } assert.ok(Math.abs(was - r.soaked) < .002, id); assert.equal(free(r, 1, false), 1); }
});
test('each stack is drawn once, by its name, with the packages the account gives it, far away under 60 triangles', async () => {
  const ship = new Ship(); await assemble(ship, {only: ['hull', 'cabins', 'machinery', 'baths', 'stowage']});
  const goods = ship.placed.filter(p => /^prop\/stow(@|$)/.test(p.kind)), name = p => ship.parts[p.part].id;
  assert.deepEqual(goods.map(name).sort(), drawn.map(s => 'stowage/' + s.id).sort());
  assert.equal(goods.reduce((n, p) => n + Number(/(?:@|,)n=(\d+)/.exec(p.kind)?.[1] ?? 12), 0), account.totals.drawn);
  for (const p of goods) { const far = ship.kinds.byId.get('kind/' + p.kind).forms?.far?.kind; assert.ok(far, p.kind + ' has no far form'); const k = ship.kinds.byId.get('kind/' + far); assert.ok((k.to - k.from) / 3 <= 60, far); }
  assert.deepEqual(untaken().filter(t => t.by === 'stowage'), []);
});
