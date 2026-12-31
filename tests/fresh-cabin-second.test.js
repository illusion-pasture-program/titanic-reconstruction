// The second-class cabins and those of E sold as first or second: what each has, that a
// person can live in it, and that nothing stands in anything else. The rule is
// fresh/ship/trades/cabin-second-rule.mjs. This asks the rule and needs no build; with a
// build (PACK=<pack>, else fresh-draft) it also counts what was drawn.
import test from 'node:test';
import assert from 'node:assert/strict';
import {inside, rooms, roomOf} from '../fresh/ship/plan.mjs';
import {CABINS, answers, kindOf, plan, question, sleeps} from '../fresh/ship/trades/cabin-second-rule.mjs';
import {SECOND_ROOMS} from '../fresh/ship/trades/lower-second.mjs';
import {furnish} from '../fresh/ship/trades/cabin-second.mjs';
import {WAY, meet, outline, room, served} from '../fresh/ship/trades/cabin-fit.mjs';
import {PACK, packed, standing} from '../fresh/crew/owed.mjs';
import {Ship} from '../fresh/ship/core.mjs';
import {loadProps} from '../fresh/ship/props.mjs';

const has = (P, n) => P.set.filter(c => c.name === n), names = id => furnish(id).put.map(p => p.name), all = CABINS.map(plan);

test('every room of the class is furnished, but those of the photographs and of third class', () => {
  const by = k => rooms.filter(r => kindOf(r) === k);
  assert.equal(by('second').length + by('third').length, 137); assert.equal(by('convertible').length, 44); assert.equal(by('third').length, 23);
  assert.equal(CABINS.length, 137 - 23 - Object.keys(SECOND_ROOMS).length + 44);
  for (const r of by('third')) { assert.ok(r.d === 'E' && roomOf(r.id).mid[1] > 0, r.id); assert.ok(!CABINS.includes(r.id), r.id); }
});
test('the answers kept belong to the rule and the plan of today', () => {
  const old = CABINS.filter(id => answers()[id]?.of !== question(id));
  assert.equal(old.length, 0, `node fresh/crew/tools/cabins-second.mjs: ${old.slice(0, 8).join(' ')}`);
});
test('each has berths, a washstand, a place to sit and to hang a coat', () => {
  for (const P of all) {
    assert.ok(has(P, 'berths').length === 1 && has(P, 'wash').length === 1, P.id);
    assert.ok(names(P.id).some(n => /sofa-berth|flap-seat|chair-cane/.test(n)), `${P.id} has no seat`);
    assert.ok(names(P.id).some(n => /wardrobe/.test(n)) || furnish(P.id).hung.some(h => /hook/.test(h.name)), `${P.id} has neither wardrobe nor hook`);
    assert.ok(!names(P.id).some(n => /cot|iron/.test(n)), P.id);
  }
});
// The owner, 25 December: the front corners of the caned chair were empty squares, and its frame was lit
// from below. Looked at from straight above: wood or cane at every place, and facing up.
test('the seat of the caned chair has closed corners and faces up, in all three forms', async () => {
  const ship = new Ship(), got = (await loadProps()).make(ship, 'chair-cane', {}); assert.ok(!got.error, got.error?.stack);
  const K = ship.kinds, forms = K.parts.filter(p => p.kind?.startsWith('prop/chair-cane')); assert.equal(forms.length, 3);
  for (const part of forms) {
    const T = []; for (let t = 0; t < K.idx.length; t += 3) if (K.vpart[K.idx[t]] === part.index) T.push([0, 1, 2].map(k => K.idx[t + k]).map(i => ({p: K.pos.slice(3 * i, 3 * i + 3), n: K.nrm.slice(3 * i, 3 * i + 3)})));
    // What lies on the vertical line through x, y at or under the seat, from the top down.
    const under = (x, y) => T.flatMap(([a, b, c]) => { const d = (b.p[0] - a.p[0]) * (c.p[1] - a.p[1]) - (c.p[0] - a.p[0]) * (b.p[1] - a.p[1]); if (Math.abs(d) < 1e-12) return [];
      const u = ((x - a.p[0]) * (c.p[1] - a.p[1]) - (c.p[0] - a.p[0]) * (y - a.p[1])) / d, v = ((b.p[0] - a.p[0]) * (y - a.p[1]) - (x - a.p[0]) * (b.p[1] - a.p[1])) / d; if (u < 0 || v < 0 || u + v > 1) return [];
      const at = k => a[k][2] + u * (b[k][2] - a[k][2]) + v * (c[k][2] - a[k][2]); return [{z: at('p'), up: at('n'), wound: Math.sign(d)}]; }).filter(h => h.z < .46).sort((a, b) => b.z - a.z);
    for (const [x, y] of [[.212, .222], [.212, -.222], [.205, 0], [.02, .195], [.02, -.195], [-.18, 0]]) { const [top] = under(x, y); assert.ok(top && Math.abs(top.z - .445) < .006, `${part.kind}: nothing at ${x}, ${y}`); assert.ok(top.up > .1 /* the edge is eased, and leans */ && top.wound > 0,`${part.kind}: the frame at ${x}, ${y} faces down`); }
    if (/near/.test(part.kind)) continue;
    const [top, low] = under(.01, .02); assert.ok(top.up > .5 && low.up < -.5 && top.z - low.z > .003, `${part.kind}: the two faces of the cane lie in one place`);
  }
});
// Those where a fourth, or in a convertible room the third, finds no berth are known.
const SHORT = new Set(['e-2s6', 'f-aft-room-071', 'cabin-e-88']);
test('as many can lie down as the plate says; a sofa berth counts for what is left', () => {
  for (const P of all) { const sofa = has(P, 'sofa').length, beds = 2 * (1 + has(P, 'berths2').length) + 2 * sofa; assert.equal(beds >= sleeps(P.id), !SHORT.has(P.id), `${P.id}: ${beds} for ${sleeps(P.id)}`); }
});
test('nothing stands in anything else, in a wall, or in the swing of the door', () => {
  for (const {id, R, set} of all) {
    for (const [i, a] of set.entries()) for (const b of set.slice(i + 1)) assert.ok(!((a.foot ?? 0) < b.top && (b.foot ?? 0) < a.top && meet(a.poly, b.poly)), `${id}: ${a.name} in ${b.name}`);
    for (const c of set) for (const [x, y] of c.poly.map((p, i, l) => p.map((v, k) => v + (l[(i + 2) % 4][k] - v) * .01))) assert.ok(inside(R.ring, x, y), `${id}: ${c.name} in a wall`);
    for (const D of room(R).doors) for (const c of set) assert.ok(c.foot > 2.05 || !meet(c.poly, D.sector), `${id}: the door strikes the ${c.name}`);
  }
});
test('a person walks in on a way of .60 m and gets before the berths, washstand, sofa and wardrobe', () => {
  assert.equal(WAY, .60);
  for (const {id, set, walk} of all) { assert.ok(walk.through && walk.area > .15, `${id}: ${walk.area.toFixed(2)}`); for (const c of set) if (!c.piece.aside) assert.ok(served(walk, c, c.piece.reach), `${id}: nobody gets to the ${c.name}`); }
});
test('things on the walls hang clear of furniture, doors, ports and one another', () => {
  const size = {'prop/hook-double-dark': [.09, 1.60, 1.84], 'lower/hook': [.09, 1.60, 1.84], 'lower/notice': [.22, 1.45, 1.79, .025]};
  for (const id of CABINS) {
    const {R, set, hung} = furnish(id), seen = [];
    for (const h of hung) { const z = size[h.name]; if (!z) continue;
      const [x, y, , t] = h.at, n = [Math.cos(t), Math.sin(t)], e = [-n[1], n[0]], w = z[0] / 2, out = z[3] ?? .08, poly = [[-w, 0], [w, 0], [w, out], [-w, out]].map(([s, d]) => [x + e[0] * s + n[0] * d, y + e[1] * s + n[1] * d]);
      for (const c of set) assert.ok(!(c.top > z[1] && (c.foot ?? 0) < z[2] && meet(c.poly, poly)), `${id}: ${h.name} in the ${c.name}`);
      for (const o of seen) assert.ok(!(o.z[1] < z[2] && o.z[2] > z[1] && meet(o.poly, poly)), `${id}: ${h.name} on ${o.name}`);
      for (const b of R.edges) for (const q of b.holes) assert.ok(!(q.lo < z[2] && q.hi > z[1] && meet(outline(b, q.a, q.b, 0, .05), poly)), `${id}: ${h.name} before an opening`);
      seen.push({name: h.name, z, poly}); }
  }
});
// Too full for a heater of .34: whoever makes it decides.
const FULL = new Set(['cabin-e-72', 'cabin-e-78']);
test('the places kept for others are given in every room', () => {
  for (const id of CABINS) { const {free, kind, n} = furnish(id); assert.ok(free.push && free.number, `${id}: no place for the plate at the door`); assert.ok(free.bell.length >= 1 && free.belts.length >= Math.min(2, n), id); if (kind === 'convertible') assert.equal(!free.heater, FULL.has(id), `${id}: place for a heater`); }
});
test('drawn as planned', {skip: packed ? false : `${PACK} is not built`}, t => {
  const {count, byId} = standing(); if (!count.get('prop/berths-second')) return t.skip(`${PACK} has no such cabins yet`);
  for (const id of CABINS) { const m = byId.get(id).things, want = {}; for (const {name} of furnish(id).put) want[name] = (want[name] ?? 0) + 1; for (const [k, v] of Object.entries(want)) assert.ok((m.get(k) ?? 0) >= v, `${id}: ${k} ${m.get(k) ?? 0} of ${v}`); assert.ok(![...m.keys()].some(k => /cot\b|bunkIron/.test(k)), `${id} keeps an iron cot`); assert.ok(byId.get(id).lamps, `${id} is dark`); }
});
