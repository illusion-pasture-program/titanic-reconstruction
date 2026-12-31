// The whole ship, drawn once without light. Takes about a minute.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {check} from '../fresh/ship/rules.mjs';
import {MODULES, assemble} from '../fresh/ship/modules.mjs';
import {claimed} from '../fresh/ship/claims.mjs';
import {plan, rooms, deckZ, inside, raisedAt} from '../fresh/ship/plan.mjs';
import {half, topAt, tuck} from '../fresh/ship/sheets.mjs';
import {eyeFor} from '../fresh/eyes.mjs';

const ship = new Ship(), claims = [];
for (const load of Object.values(MODULES)) for (const id of (await load()).rooms ?? []) claims.push(id);
await assemble(ship);
const far = new Map(), most = tuck(ship, far);
const points = function* (test) {
  for (const p of ship.parts) if (p.to > p.from && test(p)) for (const v of new Set(ship.idx.slice(p.from, p.to))) yield [p, ship.pos[v * 3], ship.pos[v * 3 + 1], ship.pos[v * 3 + 2]];
};

test('every part of the whole ship passes the build rules', () => {
  assert.deepEqual(check(ship), []);
  assert.deepEqual(check(ship.kinds), []);
});

test('no room is claimed twice and every claim is a room of the plan', () => {
  assert.equal(new Set(claims).size, claims.length);
  const ids = new Set(rooms.map(r => r.id));
  for (const id of claims) assert.ok(ids.has(id), id);
  assert.ok(claimed.size >= claims.length);
});

// The large sheet in the National Archives ends at C deck, and the plates of
// The Shipbuilder are drawn for the class.
test('nothing below C deck rests on the plan of Titanic alone, and class plates are no measurement of her', () => {
  const all = [...ship.parts, ...ship.kinds.parts].filter(p => p.id !== 'ship');
  const low = p => p.from < p.to && p.hi[2] < deckZ('C', Math.min(250, Math.max(0, (p.lo[0] + p.hi[0]) / 2))) - .3;
  assert.deepEqual(ship.parts.filter(p => low(p) && /NARA/.test(p.evidence) && !/below it|profile/.test(p.evidence)).map(p => p.id), []);
  assert.deepEqual(all.filter(p => p.status === 'measured' && /^(The )?Shipbuilder[^;]*Plate/.test(p.evidence) && !/NARA|White Star|st0\d|report/.test(p.evidence)).map(p => p.id), []);
  for (const p of ship.parts) { const d = /^cabins\/([A-Za-z]+)\//.exec(p.id)?.[1]; if (d && ['F', 'G', 'orlop', 'lowerOrlop', 'tankTop'].includes(d)) assert.equal(p.status, 'sister', p.id); }
});

test('one can stand and look in every room', () => {
  for (const r of rooms) { const v = eyeFor(r.id); assert.ok(v && [...v.eye, ...v.target].every(Number.isFinite), r.id); }
});

test('nothing of the boat deck hangs through the ceilings of the lounge and smoking room', () => {
  const roofs = plan.houses.boat.platforms.filter(p => /raised-roof/.test(p.id)), bad = new Set();
  for (const [p, x, y, z] of points(p => /^(upper|cabins|deck)/.test(p.id))) for (const r of roofs) {
    // Clear of the edge walls of the roof and of the casings that pass through.
    if (![[.7, .7], [.7, -.7], [-.7, .7], [-.7, -.7]].every(([a, b]) => inside(r.ring, x + a, y + b))) continue;
    if (z > deckZ('boat', x) - .04 && z < deckZ('boat', x) + r.rise - .12 && !plan.cuts.some(c => inside(c.outline.map(([a, b]) => [a + Math.sign(a - x) * .06, b]), x, y) || x > c.a - .1 && x < c.b + .1 && y > c.lo - .1 && y < c.hi + .1)) bad.add(p.id + ' ' + [x, y, z].map(v => v.toFixed(1)).join());
  }
  assert.deepEqual([...bad].slice(0, 40), []);
});

test('no wall of a boat deck house comes down into the smoking room', () => {
  const bad = [];
  for (const [p, x, y, z] of points(p => /^cabins\/boat/.test(p.id))) if (x > 65.5 && x < 75.9 && Math.abs(y) < 8 && z < deckZ('boat', x) + .8) bad.push([p.id, x, y, z].join(' '));
  assert.deepEqual(bad.slice(0, 5), []);
});

test('the bays of the smoking room stay under the boat deck', () => {
  const bad = [];
  for (const [p, x, y, z] of points(p => /^smoke/.test(p.id) && p.id !== 'smoke/lunettes-outside')) if (Math.abs(y) > 8.6 && z > deckZ('boat', x) - .005) bad.push([p.id, x, y, z].join(' '));
  assert.deepEqual(bad.slice(0, 5), []);
});

test('nothing of the well bulwarks shows through the black plating', () => {
  const bad = [];
  for (const [p, x, y, z] of points(p => /^(hull\/bulwarks|deck\/C)/.test(p.id))) if (x > 206 && x < 220 && z < deckZ('C', x) + .3 && Math.abs(y) > half(x, z) - .015) bad.push([p.id, x, y, z].join(' '));
  assert.deepEqual(bad.slice(0, 5), []);
});

test('houses on a raised roof stand on it', () => {
  const r = plan.houses.boat.roofs.find(t => t.id === 'fan-flat');
  assert.ok(raisedAt('boat', r.x, r.y) > .9);
  assert.equal(raisedAt('boat', 150, 0), 0);
});

test('nothing of the inside comes out through the plating', () => {
  // .164 at the wings of the aftmost cabins on D: the plan draws them to a fuller stern
  // than st0395 and Stuart show (board #1899), and the plating follows the photographs.
  assert.ok(most < .17,`stood too far outside, before the build drew it in: ${[...far].sort((a, b) => b[1].over - a[1].over).slice(0, 8).map(([id, f]) => `${id} ${f.over.toFixed(3)} m at ${f.at.map(v => v.toFixed(2)).join(', ')}`).join('; ')}`);
  const bad = new Map();
  for (const [p, x, y, z] of points(p => !/^(front|out)/.test(p.region) && !/^(hull|front|upper|deck)/.test(p.id))) {
    // From keel to rail and from end to end: the walls of the fore stores stood out at the stem, where nobody looked (#2065).
    if (z > topAt(x) || z < 0) continue;
    const over = Math.abs(y) - half(x, z); if (over > .001 &&over > (bad.get(p.id)?.over ?? 0)) bad.set(p.id, {over, at: [x, y, z].map(v => +v.toFixed(2)).join()});
  }
  assert.deepEqual([...bad], []);
});
