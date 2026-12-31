// Pipes, cables, ducts and rods as records: crew/RULES.md, section 5.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Ship, STATUS} from '../fresh/ship/core.mjs';
import {resolve, work, passes, nameOf} from '../fresh/ship/systems.mjs';
import {deckZ} from '../fresh/ship/plan.mjs';

const near = (a, b, e = 1e-6) => a.every((v, i) => Math.abs(v - b[i]) < e), say = {evidence: 'Plan', status: 'inferred'};
const hold = {by: 'hanger', every: 2, dir: [0, 0, 1], reach: .5};
// A boiler, a main with one bend, and a pump at its end, in boiler room 6.
const boiler = {id: 'steam/boiler', sys: 'steam', what: 'boiler', at: [185, 3, 5], joints: {steam: [185, 3, 6]}, fails: ['wet'], ...say};
const main = {id: 'steam/main', sys: 'steam', what: 'main', from: ['steam/boiler'], path: [[185, 3, 6], [190, 3, 6], [190, 3, 4]], bend: .5, size: .3, hold, seen: [[0, 2]], fails: ['cut'], ...say};
const pump = {id: 'steam/pump', sys: 'steam', what: 'pump', at: [190, 3, 3.5], joints: {steam: [190, 3, 4]}, from: ['steam/main'], fails: ['wet'], ...say};
const faults = (...list) => { const s = new Ship(); for (const e of list) s.tie(e); return resolve(s.ties, {parts: new Set(s.byId.keys())}).faults; };
const one = (list, re) => { const f = faults(...list); assert.equal(f.length, 1, f.join('\n')); assert.match(f[0], re); };

test('a sound circuit has nothing wrong with it', () => assert.deepEqual(faults(boiler, main, pump), []));

test('a run is worked out along its bend, with supports, flanges and stretches in sight', () => {
  const w = work({...main, flange: {d: .4, every: 3, thick: .05}});
  assert.ok(near(w.line[0], [185, 3, 6]) && near(w.line.at(-1), [190, 3, 4]));
  assert.equal(w.line.length, 2 + 7); // a right angle in steps of 15 degrees
  const centre = [189.5, 3, 5.5]; for (const p of w.line.slice(1, -1)) assert.ok(Math.abs(Math.hypot(...p.map((v, i) => v - centre[i])) - .5) < 1e-9);
  assert.ok(Math.abs(w.length - (4.5 + 1.5 + .5 * Math.PI / 2)) < .01);
  assert.deepEqual(w.flanges.map(f => f.at), [3, 6]); 
  // Every two metres, and one at the middle of the upright, 1.5 long, that none of them meets.
  assert.deepEqual(w.holds.slice(0, 3).map(h => h.at), [1, 3, 5]); assert.equal(w.holds.length, 4); assert.ok(Math.abs(w.holds[3].at - (w.length - .75)) < .01); assert.deepEqual(w.seen, [[0, 2]]);
  assert.deepEqual(work({...main, seen: 'all'}).seen, [[0, w.length]]);
});

test('the wide side of a duct turns with it', () => {
  const w = work({path: [[0, 0, 0], [5, 0, 0], [5, 5, 0], [5, 5, 5]], bend: 1, size: [1, .5], side: [0, 1, 0]});
  assert.ok(near(w.sides[0], [0, 1, 0])); assert.ok(near(w.sides.at(-1), [-1, 0, 0]));
  assert.deepEqual(w.bad, []);
  assert.match(work({path: [[0, 0, 0], [5, 0, 0]], size: [1, .5]}).bad.join(), /side/);
});

test('each fault that needs no geometry is refused', () => {
  one([boiler, {...main, bend: .2}, pump], /least for 0.3 across/);
  one([boiler, {...main, bend: 3}, pump], /its bends need/);
  one([boiler, {...main, bend: undefined}, pump], /without a bend/);
  one([boiler, {...main, hold: undefined}, pump], /no `hold`/);
  one([boiler, main, {...pump, from: ['steam/main', 'steam/gone']}], /does not exist/);
  one([boiler, main, {...pump, joints: {steam: [190, 3, 3.9]}}].concat({id: 'steam/cap', sys: 'steam', what: 'cap', at: [190, 3, 4], from: ['steam/main'], ...say}), /no joint: they are 0.100 m apart/);
  one([boiler, main], /its end at .* meets nothing/);
  one([boiler, main, pump, {id: 'el/lost', sys: 'el', what: 'box', at: [180, 0, 14], ...say}], /reached by no source/);
  one([boiler, {...main, part: 'nothing'}, pump], /not drawn/);
  const c = {id: 'el/cable', sys: 'el', what: 'cable', from: ['battery'], to: ['hand'], path: [[180, 0, 15], [182, 0, 15], [182, 2, 15]], bend: .1, size: .03, hold, ...say};
  one([c], /0.180 is the least/);
  one([{...c, what: 'rod', sys: 'door', bend: .2}], /is a rod and turns/);
});

test('waste falls, and only a pump lifts it', () => {
  const drain = {id: 'waste/drain', sys: 'waste', what: 'branch', from: ['tank'], to: ['tank'], path: [[180, 0, 15], [184, 0, 14.9]], size: .1, hold, fall: .02, ...say};
  assert.deepEqual(faults(drain), []);
  one([{...drain, fall: .03}], /falls only 0.025/);
  one([{...drain, path: [[180, 0, 14.9], [184, 0, 15]]}], /rises/);
  one([{...drain, fall: undefined}], /gives no `fall`/);
  one([{...drain, fall: 'pumped'}], /no pump before it/);
});

test('a ring is allowed, and so is a joint on a centreline', () => {
  const box = (n, y, from) => ({id: 'el/' + n, sys: 'el', what: 'box', at: [180, y, 15], from, ...say});
  const wire = (n, a, b, from, to) => ({id: 'el/' + n, sys: 'el', what: 'cable', path: [[180, a, 15], [180, b, 15]], size: .02, from: [from], to: [to], hold, ...say});
  const dynamo = {id: 'el/battery', sys: 'el', what: 'battery', at: [180, 0, 15], ...say};
  assert.deepEqual(faults(dynamo, wire('w1', 0, 2, 'el/battery', 'el/a'), box('a', 2, ['el/w1', 'el/w2']), wire('w2', 4, 2, 'el/b', 'el/a'), box('b', 4, ['el/w2', 'el/w3']), wire('w3', 2, 4, 'el/a', 'el/b')), []);
  const branch = {id: 'steam/branch', sys: 'steam', what: 'branch', from: ['steam/main'], to: ['open air'], path: [[187, 3, 6], [187, 5, 6]], size: .1, hold, ...say};
  const s = new Ship(); for (const e of [boiler, main, pump, branch]) s.tie(e); const r = resolve(s.ties);
  assert.deepEqual(r.faults, []);
  const j = r.entries.find(e => e.id === 'steam/main').joins; assert.deepEqual(j.map(k => [k.end, k.to]), [['start', 'steam/boiler'], ['end', 'steam/pump'], ['mid', 'steam/branch']]);
  assert.ok(Math.abs(j[2].at - 2) < 1e-6);
});

test('every deck, bulkhead and plate passed must be named, and no other', () => {
  const E = x => deckZ('E', x), up = {id: 'fresh/riser', sys: 'fresh', what: 'riser', from: ['tank'], to: ['tank'], path: [[140, 8, 13], [140, 8, 15]], size: .05, hold, ...say};
  one([up], /goes through deck E/);
  assert.deepEqual(faults({...up, through: [{what: 'deck E', at: [140, 8, E(140)], by: 'collar'}]}), []);
  one([{...up, path: [[140, 8, 15], [140, 8, 16]], through: [{what: 'E deck', at: [140, 8, E(140)]}]}], /and does not/);
  const along = {...up, path: [[110, 6, 6], [116, 6, 6]]}; one([along], /goes through bulkhead J/);
  const out = {...up, path: [[140, 10, 12], [140, 16, 12]], to: ['sea']}; assert.match(faults(out).join('\n'), /goes through shell/);
  // The after casing is an opening: nothing to name there.
  assert.ok(passes(work({path: [[110, 0, 12.5], [110, 0, 15]], size: .1})).every(c => c.open));
  assert.equal(nameOf('F deck'), 'deck F'); assert.equal(nameOf('deck orlop'), 'deck orlop'); assert.equal(nameOf('Bulkhead M'), 'bulkhead M'); assert.equal(nameOf('boat deck'), 'deck boat'); assert.equal(nameOf('boiler casing'), 'boiler casing');
});

test('a lamp without a wire is a fault once the ship is wired', () => {
  const s = new Ship(), lamps = [{part: 'ship'}, {part: 'ship', feed: 'flame'}];
  assert.deepEqual(resolve(s.ties, {lamps}).faults, []); assert.match(resolve(s.ties, {lamps, wired: true}).faults[0], /^1 lamps have no wire/);
});

test('an entry that says nothing for itself is refused at once', () => {
  const s = new Ship();
  assert.throws(() => s.tie({...boiler, evidence: ''}), /no evidence/); assert.throws(() => s.tie({...boiler, sys: 'gas'}), /no system/);
  assert.throws(() => s.tie({...boiler, path: main.path}), /either/); assert.throws(() => s.tie({...boiler, at: [1, NaN, 2]}), /not a place/);
  s.tie(boiler); assert.throws(() => s.tie(boiler), /twice/);
});

test('only the stretch in sight is drawn, on the same centreline', () => {
  const s = new Ship(); s.tie(main); s.tie({...main, id: 'air/duct', sys: 'air', size: [.6, .3], side: [0, 1, 0], bend: .6, seen: [[0, 5]]});
  const p = s.part({id: 'pipe', parent: 'ship', material: 'white', ...say}, g => g.show('steam/main'));
  assert.ok(p.to > p.from); assert.ok(Math.abs(p.lo[0] - 185) < 1e-6 && Math.abs(p.hi[0] - 187) < 1e-6); assert.ok(Math.abs(p.hi[1] - 3.15) < .01 && Math.abs(p.lo[1] - 2.85) < .01);
  const q = s.part({id: 'duct', parent: 'ship', material: 'white', ...say}, g => g.show('air/duct'));
  assert.ok(Math.abs(q.lo[1] - 2.7) < 1e-6 && Math.abs(q.hi[1] - 3.3) < 1e-6 && Math.abs(q.hi[2] - 6.15) < 1e-6);
  // Faces of the duct look outwards.
  for (let i = q.from; i < q.to; i += 3) { const v = s.idx[i], n = s.nrm.slice(v * 3, v * 3 + 3), c = s.pos.slice(v * 3, v * 3 + 3); if (Math.abs(n[2]) > .9 && c[0] < 188) assert.ok(n[2] * (c[2] - 6) > 0); }
  assert.throws(() => s.show('steam/none'), /No run/);
});

test('joints of a thing set down come out in the ship', () => {
  const s = new Ship(); s.kind('tub', {evidence: 'Plan', joints: {tap: [.5, 0, 1]}}, g => g.box([0, 0, 0], [1, 1, 1])); let set;
  s.part({id: 'room', parent: 'ship', material: 'white', ...say}, g => { set = g.put('tub', 10, 20, 5, Math.PI / 2, {scale: 2}); });
  assert.ok(near(s.joints(set).tap, [10, 21, 7]));
});

test('the words of the evidence ladder stand in its order, in the code and on the page', () => {
  assert.deepEqual(STATUS, ['measured', 'photograph', 'sister', 'maker', 'similar', 'film', 'inferred', 'unresolved']);
  const page = readFileSync(new URL('../fresh/app/main.ts', import.meta.url), 'utf8'), says = /const says[^=]*= \{(.*)\};/.exec(page)[1];
  const at = STATUS.map(w => says.indexOf(w + ':')); assert.ok(at.every((v, i) => v >= 0 && (!i || v > at[i - 1])), at.join());
  const css = readFileSync(new URL('../fresh.html', import.meta.url), 'utf8'); for (const w of STATUS) assert.match(css, new RegExp(`\\.${w}\\b`));
  const s = new Ship(), p = {id: 'a', parent: 'ship', material: 'white'};
  assert.throws(() => s.part({...p, evidence: 'The film', status: 'film'}), /h:mm:ss/); assert.throws(() => s.part({...p, evidence: 'Plate', status: 'similar'}), /say which/);
  s.part({...p, evidence: 'Titanic (1997) 1:02:33', status: 'film'}); s.part({...p, id: 'b', evidence: 'Plate', status: 'similar', ship: 'Mauretania'}); s.part({...p, id: 'c', evidence: 'Advertisement', status: 'maker'});
});
