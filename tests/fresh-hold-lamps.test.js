// The cluster lamps of the holds: each hold has one with a switch and a view, each hangs on the
// ship's own circuit by a cable drawn from end to end, and none of them gives light by itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Ship} from '../fresh/ship/core.mjs';
import {loadProps} from '../fresh/ship/props.mjs';
import {entries} from '../fresh/ship/networks.mjs';
import {resolve, work} from '../fresh/ship/systems.mjs';
import {roomOf} from '../fresh/ship/plan.mjs';
import {AT, HANDS} from '../fresh/app/mirror.ts';
delete process.env.FRESH_STOWAGE; // as every build draws them
const {default: draw, HOLDS, leadOf, views} = await import('../fresh/ship/trades/hold-lamps.mjs'), props = await loadProps();
const ship = new Ship(); ship.props = props; draw(ship);
const goods = JSON.parse(readFileSync(new URL('../fresh/crew/runs/stowage.json', import.meta.url), 'utf8')).stacks.filter(s => s.verdict === 'drawn');

test('every cargo hold with goods in it has a lamp and a view lit by it', () => {
  const cargo = new Set(goods.map(s => s.room).filter(r => /cargo|hold/.test(r)));
  for (const r of cargo) assert.ok(HOLDS.some(h => h.room === r), `${r} has no lamp`);
  for (const h of HOLDS) { assert.ok(ship.lamps.some(l => l.hand?.id === h.id)); assert.equal(views['lit-' + h.id].hand, h.id); }
});
test('each hangs on a lamp box of the ship, without a gap', () => {
  assert.deepEqual(resolve([...entries(), ...ship.ties]).faults.filter(f => /el\/hold/.test(typeof f === 'string' ? f : JSON.stringify(f))), []);
  for (const t of ship.ties.filter(t => t.path)) { assert.deepEqual(work(t).bad, [], t.id); const box = entries().find(e => e.id === t.from[0]), o = box.joints?.out ?? box.at; assert.ok(Math.hypot(...o.map((v, i) => v - t.path[0][i])) < .005, `${t.id} does not begin at its box`); }
});
test('the cables are drawn, from the lamp box to the plug box', () => {
  for (const h of HOLDS) { const part = ship.parts.find(p => p.id === `hold-lamps/${h.id}/cable`), n = ship.vpart.filter(k => k === part.index).length; assert.ok(n > 40, `${h.id}: its cable has ${n} points`); }
});
test('the cable ends in the gland of the plug box, the lead in the lamp', () => {
  for (const h of HOLDS) {
    const c = ship.tied.get(`el/hold/${h.id}/cable`), [nx, ny] = h.out, feed = [h.box[0] + nx * .04 - ny * .05, h.box[1] + ny * .04 + nx * .05, h.box[2] + .15]; assert.ok(Math.hypot(...feed.map((v, i) => v - c.path.at(-1)[i])) < .015, h.id);
    const l = leadOf(h); assert.ok(Math.hypot(...l.at(-1).map((v, i) => v - [h.lamp[0], h.lamp[1] + .069, h.lamp[2] + .15][i])) < .001); for (const p of l) assert.ok(p.every(Number.isFinite) && p[2] < h.top, `${h.id}: its lead goes through the steel`);
    for (let i = 1; i < l.length; i++) assert.ok(Math.hypot(...l[i].map((v, k) => v - l[i - 1][k])) > .005, `${h.id}: two points of its lead in one place, ${i}`);
  }
});
test('lamp, eye and switch are in their hold', () => {
  for (const h of HOLDS) { const [x0, y0, x1, y1] = roomOf(h.room).box; for (const p of [h.lamp, h.eye, h.box]) assert.ok(p[0] > x0 - .05 && p[0] < x1 + .05 && p[1] > y0 - .3 && p[1] < y1 + .3, h.id); }
});
test('the page has room for the lamps that burn, and the shader reads as much', () => {
  const code = readFileSync(new URL('../fresh/app/scene.wgsl', import.meta.url), 'utf8'), n = +/hands: array<Hand, (\d+)>/.exec(code)[1];
  assert.equal(n, HANDS); assert.equal(AT.end - AT.hands, HANDS * 8); assert.equal(AT.hands % 4, 0);
});
