// How a trade takes over a surface: crew/RULES.md, section 2. The six cases
// listed there, on a small room and on a few modules of the ship.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync} from 'node:fs';
import {Ship} from '../fresh/ship/core.mjs';
import {take, untaken, forgetTakes} from '../fresh/ship/claims.mjs';
import {finer} from '../fresh/ship/finer.mjs';
import {loadProps} from '../fresh/ship/props.mjs';
import {MODULES, TRADES, assemble} from '../fresh/ship/modules.mjs';

const base = {material: 'white', evidence: 'Plan', status: 'measured'};
// A small ship: one room with a floor, a wall and a lamp, as modules.
const room = {default: s => {
  s.part({id: 'room', parent: 'ship', ...base}, g => {
    g.piece('floor', () => g.quad([0, 0, 0], [4, 0, 0], [0, 3, 0]));
    g.piece('wall', () => { g.quad([0, 0, 0], [0, 0, 2.6], [4, 0, 0]); g.piece('lamp', () => g.lamp([2, 1, 2.4], [1, .7, .4], 5)); });
  });
  s.part({id: 'room/carpet', parent: 'room', ...base}, g => { g.box([1, 1, 0], [3, 2, .01]); g.lamp([1, 1, 1], [1, 1, 1], 1); });
}};
const trade = (role, what, draw = () => {}) => ({before: () => take(role, what), default: draw});
const build = async (mods, options = {}) => { forgetTakes(); const s = new Ship(), modules = Object.fromEntries(Object.entries({room, ...mods}).map(([k, m]) => [k, async () => m])); const r = await assemble(s, {modules, ...options}); return {s, ...r}; };
const shape = s => createHash('sha1').update(JSON.stringify([s.pos, s.nrm, s.uv, s.vmat, s.idx, s.lamps])).digest('hex');

test('1: with no takes the ship is the one it was', async () => {
  // The same modules drawn as they were before there were any trades: straight
  // through, with nothing between a part and its drawing.
  const names = ['front', 'hull', 'cabins', 'lounge'];
  forgetTakes();
  const s = new Ship(); await assemble(s, {only: names});
  const t = new Ship(); t.piece = function (_, draw) { draw(this); return this; };
  t.props = await loadProps();
  for (const n of names) (await MODULES[n]()).default(t);
  t.props.finish(t);
  // assemble() ends by cutting surfaces beside lamps small. Every vertex drawn
  // before that is untouched, and the same cut must give the same ship.
  const drawn = t.pos.length; assert.ok(t.pos.every((v, i) => v === s.pos[i]), 'drawn alike');
  const {more} = finer(t); assert.ok(s.pos.length > drawn && more > 0);
  assert.equal(s.pos.length, t.pos.length); assert.equal(s.idx.length, t.idx.length); assert.equal(s.lamps.length, t.lamps.length);
  for (const k of ['pos', 'nrm', 'uv', 'vmat', 'vpart', 'vleaf', 'idx']) assert.ok(s[k].every((v, i) => v === t[k][i]), k);
  assert.deepEqual(s.lamps, t.lamps); assert.deepEqual(s.placed, t.placed);
  assert.equal(s.taken.length, 0);
});

test('2: a taken part keeps its record and has no triangles, and the rest does not change', async () => {
  const a = (await build({})).s, b = (await build({flooring: trade('flooring', 'room/carpet')})).s, p = b.byId.get('room/carpet');
  assert.equal(p.by, 'flooring'); assert.equal(p.from, p.to); assert.equal(p.parent, 'room');
  const q = a.byId.get('room'); assert.equal(b.byId.get('room').to, q.to); assert.deepEqual(b.byId.get('room').hi, q.hi);
  assert.deepEqual(b.idx, a.idx.slice(0, q.to)); assert.deepEqual(b.pos, a.pos.slice(0, b.pos.length));
  assert.deepEqual(b.taken.map(t => [t.id, t.lamps.length]), [['room/carpet', 1]]);
  assert.equal(a.lamps.length - b.lamps.length, 1);
});

test('2: a piece of a room can be taken by itself', async () => {
  const a = (await build({})).s, b = (await build({ceilings: trade('ceilings', 'room#floor')})).s, p = b.byId.get('room');
  assert.ok(p.to > p.from); assert.equal(p.by, undefined);
  assert.equal(b.lamps.length, a.lamps.length); assert.ok(b.idx.length < a.idx.length);
  const c = (await build({lights: trade('lights', n => n.endsWith('#lamp'))})).s;
  assert.equal(c.idx.length, a.idx.length); assert.equal(c.lamps.length, a.lamps.length - 1);
});

test('3: what a trade draws may hang on the part it took', async () => {
  const {s} = await build({flooring: trade('flooring', 'room/carpet', s => s.part({id: 'flooring/room', parent: 'room/carpet', ...base}, g => g.box([1, 1, 0], [3, 2, .02])))});
  const p = s.byId.get('flooring/room'); assert.ok(p.to > p.from); assert.equal(p.parent, 'room/carpet');
});

test('4: two roles on one surface stop the build and both are named', async () => {
  const both = e => /flooring/.test(e.message) && /furniture/.test(e.message);
  await assert.rejects(build({flooring: trade('flooring', 'room/carpet'), furniture: trade('furniture', ['room/carpet'])}), both);
  await assert.rejects(build({flooring: trade('flooring', 'room/carpet'), furniture: trade('furniture', n => n === 'room/carpet')}), both);
});

test('5: a take that meets nothing fails the whole ship and only warns in a part of it', async () => {
  const wrong = {flooring: trade('flooring', 'room/carpett')};
  await assert.rejects(build(wrong), /flooring takes room\/carpett/);
  const r = await build(wrong, {only: ['room', 'flooring']});
  assert.match(r.warnings.join(), /room\/carpett/); assert.equal(untaken().length, 1);
});

test('6: without the trade the room shows its own surface again', async () => {
  const mods = {flooring: trade('flooring', 'room/carpet', s => s.part({id: 'flooring/room', parent: 'room', ...base}, g => g.box([0, 0, 0], [4, 3, .01])))};
  const plain = (await build({})).s, off = (await build(mods, {without: ['flooring']})).s, on = (await build(mods)).s;
  assert.equal(shape(off), shape(plain)); assert.notEqual(shape(on), shape(plain));
  await assert.rejects(build(mods, {without: ['florring']}), /No module called florring/);
});

test('every piece of a cabin has its name', async () => {
  forgetTakes();
  const names = new Set(), s = new Ship(), piece = s.piece; s.piece = function (n, draw) { names.add(n); return piece.call(this, n, draw); };
  const met = []; take('test', n => { if (/^cabins\/C\/cabin-c-86#floor$/.test(n)) { met.push(n); return true; } return false; });
  await assemble(s, {only: ['hull', 'cabins']}); forgetTakes();
  assert.deepEqual([...names].sort(), ['casing', 'ceiling', 'door', 'floor', 'lamp', 'shell', 'things', 'wall', 'wall-bridge', 'window']); // wall-bridge: the open bridge's own, which bridge-gear takes
  assert.deepEqual(met, ['cabins/C/cabin-c-86#floor']); assert.equal(s.taken[0].id, met[0]);
  assert.ok(s.byId.get('cabins/C/cabin-c-86').to > s.byId.get('cabins/C/cabin-c-86').from);
});

test('trades follow the rooms, and none is needed', () => {
  const order = Object.keys(MODULES), first = order.findIndex(n => TRADES.includes(n));
  if (first >= 0) assert.ok(order.slice(first).every(n => TRADES.includes(n)));
  for (const t of TRADES) assert.equal(!!MODULES[t], existsSync(new URL(`../fresh/ship/trades/${t}.mjs`, import.meta.url)), t);
});