// The light on furniture is asked for on its own faces (#2174): fresh/stood.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {FAR, read, write} from '../fresh/ends.mjs';
import {AT, askedOn, onItsMetal, openTo, overOpen, putSides, shell, shutDoor, sidesOf, stopsLight} from '../fresh/stood.mjs';

// A sofa of two boxes, seen from its front: seat to .9 out and .4 high, back .15 thick and 1.2 high.
const row = (n, m, a, own = .8) => Array.from({length: 10}, (_, i) => ({m: m(i / 9), n, a, own}));
const SOFA = [...row([1, 0, 0], t => [.15, 0, .42 + .7 * t], .08), ...row([1, 0, 0], t => [.9, 0, .02 + .36 * t], .04), ...row([0, 0, 1], t => [.2 + .6 * t, 0, .4], .08, .7), ...row([0, 0, 1], t => [.1, t - .5, 1.2], .01, 1),
  ...row([-1, 0, 0], t => [0, 0, t], .1, .1), ...row([0, 1, 0], t => [.5, .9, .3 * t], .03), ...row([0, -1, 0], t => [.5, -.9, .3 * t], .03)];
const LO = [0, -.9, 0], HI = [.9, .9, 1.2];

test('a thing is asked where its faces are, not at the front of its box', () => {
  const asked = askedOn(SOFA); assert.deepEqual(asked.map(l => l.length), [AT, 0, AT, AT, AT, 0], 'nothing is asked where nothing can be seen');
  assert.ok(asked[0].filter(q => q.p[0] < .2).length >= 3, 'most of what looks forward is the back'); assert.ok(asked[4].filter(q => q.p[2] < .5).length >= 4, 'most of what looks up is the seat, not the cap');
});
test('a back in the light over a front in the dark comes out so', () => {
  const asked = askedOn(SOFA), light = q => q.p[2] > .4 ? .5 : .1, found = asked.map(l => l.map(q => [[0, 0, 0], [1, .8, .5].map(c => c * q.own * light(q))])), s = sidesOf(asked, found, LO, HI);
  assert.equal(s.axis, 2, 'it changes with height');
  const at = (z, j) => { const t = (z - s.from) / (s.to - s.from); return s.near[j][1][0] * (1 - t) + s.far[j][1][0] * t; };
  assert.ok(at(.8, 0) > .35 && at(.8, 0) < .56, `the back: ${at(.8, 0)}`); // .5 in truth; a slope cannot hold the step at the seat assert.ok(at(.2, 0) < .25, `the front: ${at(.2, 0)}`);
  assert.ok(Math.abs(at(.4, 4) - .1) < .15); assert.ok(s.near[0][1][2] < s.near[0][1][0] || s.near[0][1][0] < 1e-9, 'each colour for itself');
  assert.ok(s.near.concat(s.far).flat(2).every(v => v >= 0 && Number.isFinite(v))); assert.deepEqual(s.near[0][0], [0, 0, 0], 'no day where there is none');
});
test('even light stays what it is, whatever the thing shades by itself', () => {
  const asked = askedOn(SOFA), found = asked.map(l => l.map(q => [[.2, .2, .2].map(c => c * q.own), [.4, .3, .2].map(c => c * q.own)])), s = sidesOf(asked, found, LO, HI, [2, 1, 1]);
  for (const j of [0, 2, 3, 4]) for (const end of [s.near, s.far]) { assert.ok(Math.abs(end[j][0][0] - .2) < 1e-9); assert.ok(Math.abs(end[j][1][1] - .3) < 1e-9); }
  assert.equal(s.to, HI[s.axis] * [2, 1, 1][s.axis], 'the box as large as it stands');
});
test('an open face has all the light of the place, whichever way it looks', () => {
  // The even sky of the baker is 1 above and `sea` below: the two must not drift apart.
  const sea = +readFileSync(new URL('../fresh/bake-gpu/src/read.rs', import.meta.url), 'utf8').match(/if even \{[^}]*sea = \[([\d.]+); 3\]/)[1];
  for (const up of [-1, -.5, 0, .5, 1]) assert.ok(Math.abs(openTo(up) - ((1 + up) / 2 + sea * (1 - up) / 2)) < 1e-9, `the even sky seen by a face that looks up by ${up}`);
  const ups = [1, 0, -1, 0], folds = [1, 1, 1, .5], light = Buffer.alloc(32); ups.forEach((u, i) => { write(light, i * 8, [1, 1, 1].map(v => v * openTo(u) * folds[i])); if (i !== 2) write(light, i * 8 + 4, [.2, .1, .05]); });
  overOpen(light, 4, i => ups[i]);
  folds.forEach((f, i) => assert.ok(Math.abs(read(light, i * 8)[1] - f) < .012, `point ${i}: ${read(light, i * 8)[1]}, its folds leave it ${f}`));
  assert.equal(light.readUInt32LE(2 * 8 + 4), 0, 'dark stays dark'); const [r, , b] = read(light, 8 + 4); assert.ok(Math.abs(r / b - 4) < .1, 'the hue is left alone');
});
test('they are written as the page reads them', () => {
  const v = j => [[j + 1, 0, 0], [0, j + 1, 0]], s = {near: [0, 1, 2, 3, 4, 5].map(v), far: [10, 11, 12, 13, 14, 15].map(v), axis: 1, from: -.5, to: 1.5}, light = Buffer.alloc(100), ends = Buffer.alloc(FAR * 2);
  putSides(s, light, 8, ends, FAR);
  for (let j = 0; j < 6; j++) { assert.equal(read(light, 8 + j * 8)[0], j + 1); assert.equal(read(light, 12 + j * 8)[1], j + 1); }
  assert.deepEqual([0, 1, 2, 3].map(k => read(ends, FAR + k * 8)[0]), [11, 12, 15, 16], 'the sides that are not ends, in order');
  const d = new DataView(ends.buffer, ends.byteOffset), way = [0, 2, 4, 6].map(o => d.getFloat16(FAR + 32 + o, true)); assert.deepEqual(way, [0, .5, 0, .25]); // t = .5 y + .25: 0 at -.5, 1 at 1.5
  assert.ok(ends.subarray(0, FAR).every(b => b === 0), 'its neighbour is left alone');
});
test('chairs and tables stop light; lamps, doors, windows and what hangs do not', () => {
  const mats = [{}, {kind: 'lamp'}], thing = (id, lo, hi, m = 0, more = {}) => stopsLight({id, lo, hi, from: 0, to: 3, ...more}, [m, m, m], [0, 1, 2], mats);
  assert.ok(thing('kind/second/spindle', [-.3, -.3, 0], [.3, .3, .9])); assert.ok(thing('kind/x', [-.3, -.3, 1], [.3, .3, 1.2], 0, {solid: true}), 'what is drawn as solid, wherever it is');
  assert.ok(!thing('kind/standard', [-.3, -.3, 0], [.3, .3, 1.6], 1), 'its own light would not come out'); assert.ok(!thing('kind/cabins/door-panel', [-.5, 0, 0], [.5, .05, 1.9])); assert.ok(!thing('kind/prop/deck-window', [-.5, 0, 0], [.5, .05, 1.9]));
  assert.ok(!thing('kind/shelf', [-.3, -.3, .5], [.3, .3, .9]), 'it hangs'); assert.ok(!thing('kind/plate', [-.2, -.2, 0], [.2, .2, .05]), 'it is flat');
});
test('a shut door stops light in its own shape, one that stands open does not', () => {
  // The page shows a door shut nearly always; the stripe of day of note 167 came through one.
  const mats = [{}, {kind: 'lamp'}, {kind: 'glass'}], door = {id: 'kind/cabins/door-second', kind: 'cabins/door-second', lo: [-.43, -.07, 0], hi: [.43, .07, 2.08], from: 0, to: 3}, ask = (p, looks, m = 0) => stopsLight(p, [m, m, m], [0, 1, 2], mats, shutDoor(p, looks));
  assert.ok(ask(door, 1)); assert.ok(ask(door, 1, 2), 'also a glazed one: the baker lets light through its pane'); assert.ok(ask({...door, id: 'kind/prop/passage-door-louvred', lo: [-.07, -.36, -1.01], hi: [.08, .37, 1.01]}, 0), 'wherever its own zero lies');
  assert.ok(!ask(door, -1), 'what only has door in its name'); assert.ok(!ask(door, 1, 1), 'it holds a lamp'); assert.ok(!ask({...door, kind: 'prop/deck-door@hand=1,kind=gymnasium!leaf=0.75'}, 0), 'it stands open'); assert.ok(ask({...door, kind: 'x@hand=1!main=0'}, 0)); assert.ok(!ask({...door, lo: [0, 0, 1.4], hi: [.02, .07, 1.44]}, 0), 'a number plate hangs on a leaf and is none');
});
test('a machine whose spindle ends in the deck over it does not take the light of that deck', () => {
  // The capstan engine on C: a wheel at .5, a spindle to the plate of B at 2.96. Above it, open day.
  const mats = [{}, {kind: 'lamp'}], thing = (id, lo, hi, m = 0, more = {}) => onItsMetal({id, lo, hi, from: 0, to: 3, ...more}, [m, m, m], [0, 1, 2], mats);
  assert.ok(thing('kind/prop/capstan-gear', [-.53, -2, -.07], [1.17, .53, 2.96], 0, {works: {}})); assert.ok(thing('kind/prop/steering-engine-cylinders', [0, 0, 0], [2, 1.4, 1.2])); assert.ok(thing('kind/lever', [0, 0, 0], [.1, .1, .9], 0, {works: {}}), 'a small machine too');
  assert.ok(!thing('kind/rail', [0, 0, 0], [4, .05, .05]), 'a rail is read at its ends'); assert.ok(!thing('kind/electrolier', [-1, -1, -1], [1, 1, 0], 1)); assert.ok(!thing('kind/prop/door-saloon', [0, 0, 0], [1.2, .1, 2.1], 0, {works: {}}));
  for (const id of ['kind/prop/watertight-door-d', 'kind/prop/watertight-door-hand@h=2.012,hand=1']) assert.ok(thing(id, [-.1, -1, -.7], [.5, 1, 5.2], 0, {works: {}}), 'a watertight door is a machine: by its box it stood black on a white wall (138)');
  const tris = [...row([0, 0, 1], t => [t - .5, 0, .5], .1), {m: [0, 0, 2.96], n: [0, 0, 1], a: .03, own: 1}, ...row([1, 0, 0], t => [.1, 0, 2.9 * t], .03), ...row([-1, 0, 0], t => [-.1, 0, 2.9 * t], .03)], asked = askedOn(tris, 16).map(l => l.map(q => ({...q, own: 1})));
  const day = q => q.p[2] > 2.95 ? .3 : .001, s = sidesOf(asked, asked.map(l => l.map(q => [[1, 1, 1].map(() => day(q)), [.1, .1, .1]])), [-.5, -.5, 0], [.5, .5, 2.96]);
  const mean = (s.near[4][0][0] + s.far[4][0][0]) / 2; assert.ok(mean < .03, `its top side has ${mean.toFixed(3)} of day; by its box it was .26`); assert.ok(s.near[0][0][0] < .01 && s.near[2][0][0] < .03, 'nor does it hand any to the other sides');
});
test('the shape that stops light has each point once', () => {
  const pos = [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0], s = shell(pos, [3, 3, 3, 3, 3, 3], [0, 1, 2, 3, 4, 5, 0, 0, 2]);
  assert.equal(s.points.length, 4); assert.equal(s.idx.length, 6, 'and no triangle without a face'); assert.equal(shell(pos, [3, 3, 3, 4, 4, 4], [0, 1, 2, 3, 4, 5]).points.length, 6, 'two stuffs do not share a point');
});
