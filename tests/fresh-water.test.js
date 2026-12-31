// Water may only pour over something that is there. In the mail room it used to pour
// off stacks of cargo that nobody had drawn, in the middle of an empty floor.
//   PACK=fresh-water node --test tests/fresh-water.test.js
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {night, NONE, SHUT, STEP, STEEP, WET} from '../fresh/flood/baked.mjs';
import {check, edge, FAULT, REAL} from '../fresh/flood/falls.mjs';
import {FREE, share} from '../fresh/flood/cargo.mjs';
import {roomOf} from '../fresh/ship/plan.mjs';

const app = f => readFileSync(new URL('../fresh/app/' + f, import.meta.url), 'utf8');

test('the edge of a fall is told by what is there', () => {
  const at = q => edge({lo: 0, made: 0, over: 0, sill: 0, door: 0, why: 0, ...q});
  assert.equal(at({over: null}), 'side'); assert.equal(at({door: 3}), 'door'); assert.equal(at({over: -2.4}), 'floor');
  assert.equal(at({sill: .3, why: 1}), 'sill'); assert.equal(at({why: 4}), 'opening');
  assert.equal(at({made: 4, over: -1.2}), 'cargo'); assert.equal(at({sill: 2, why: 2}), 'hidden'); assert.equal(at({}), 'open');
  for (const k of ['cargo', 'hidden', 'open']) assert.ok(k in FAULT); for (const k of ['side', 'floor', 'sill', 'door', 'opening']) assert.ok(k in REAL);
});

test('cargo takes up room in the holds, and in no room that is seen empty', () => {
  for (const id of ['orlop-mail']) { const [x0, y0, x1, y1] = roomOf(id).box; for (let x = x0 + .1; x < x1; x += .5) for (let y = y0 + .1; y < y1; y += .5) assert.equal(share(x, y, 8.7, 11), 1, `${id} at ${x}, ${y}`); }
  assert.equal(share(190, 0, 2, 8), 1); assert.equal(share(224, 7, 11, 13), 1); assert.equal(share(208, 6, 2.5, 6), FREE); assert.ok(FREE > .5 && FREE < .8);
});

// A little ship of two cells side by side, with water in both.
function pair({hi = 3, sill = 0, a, b}) {
  const n = 2, buf = new ArrayBuffer(4096), at = {}; let end = 0; const put = (k, l) => { at[k] = [end, l * 4]; const o = end; end += l * 4; return [new Uint32Array(buf, o, l), new Float32Array(buf, o, l)]; };
  const [cu, cf] = put('cells', (n + 1) * 8), [su] = put('sides', n * 4), [ku] = put('knots', n * 4), [, pf] = put('pose', 8);
  [[0, 5, a], [0, hi, b]].forEach(([lo, top], c) => { cf[c * 8] = lo; cf[c * 8 + 1] = top; cu[c * 8 + 2] = c; cu[c * 8 + 3] = c * 2; for (let z = 0; z < 4; z++) cu[c * 8 + 4 + z] = Math.round(sill / .02) << 16; }); cu[n * 8 + 3] = n * 2;
  su.fill(SHUT); su[1] = 1; su[4] = 0; [a, a, b, b].forEach((d, k) => { ku[k * 2] = (k & 1 ? 400 : 0) | Math.round(d * 1000) << 16; }); pf.set([0, -9, 0, 0, 100, -9, 0, 0]);
  return night({at, count: n, x0: 0, y0: 0, dx: .25, mid: 0, end: 100}, buf).at(50);
}
test('no fall inside solid water', () => {
  assert.ok(pair({a: 2, b: 0}).falls(0, 1) > 1.9, 'onto a dry floor it falls');
  assert.ok(pair({a: 2.5, b: .5}).falls(0, 1) > 1.9, 'and into shallow water');
  assert.equal(pair({hi: 1, a: 2.5, b: 1}).falls(0, 1), 0, 'under a pipe or a beam the water stands against it');
  assert.equal(pair({hi: 1, a: 2.5, b: .99}).falls(0, 1), 0, 'also when the baked night has it a centimetre short');
  assert.equal(pair({a: 1.05, b: 1}).falls(0, 1), 0, 'a slope is no fall');
});
test('the check reads the water as the page draws it', () => {
  const step = app('flood-step.wgsl'), draw = app('flood.wgsl'), num = (t, k) => +t.match(new RegExp(`const ${k}(?:: f32)? = ([\\d.]+)`))[1];
  assert.equal(num(step, 'WET'), WET); assert.equal(num(step, 'STEP'), STEP); assert.ok(step.includes(String(STEEP)));
  assert.match(step, /other > roof - 0\.015 && roof > sill \+ 0\.03/); assert.match(draw, /o\.x > roof - select\(0\.004, 0\.015, state\[c\]\.x > roof \+ STEP\)\) \{ return NONE; \}/); assert.equal(NONE, 0xfffffffe);
});

const pack = process.env.PACK ?? 'fresh-draft', skip = existsSync(new URL(`../public/${pack}/flood/why.bin`, import.meta.url)) ? false : 'this night was made before the edges were written down';
test('no water stands dammed in the open, anywhere, all night', {skip}, async () => {
  const {tally: {kinds, places}} = await check(pack); assert.ok(kinds.floor.edges > 5000, 'falls were found');
  assert.equal(kinds.cargo.edges, 0);
  for (const p of places) {
    const what = `${p.kind}: ${p.room}, x ${p.x} y ${p.y} z ${p.z.toFixed(1)}, ${p.drop.toFixed(2)} m at ${p.at} s`;
    // Behind the plates of the coal bunkers, over the passages through them; and in boiler room 6 behind
    // the bunker's plate beside the firemen's passage (drawn at y 2.47 to 2.54 on both sides, x 197.2 to 198.7).
    if (p.kind === 'hidden') assert.ok((p.x[0] > 144 && p.x[1] < 188 && p.y[0] > -4 && p.y[1] < -1.8) || (p.x[0] > 197.2 && p.x[1] < 198.7 && p.y.every(y => Math.abs(Math.abs(y) - 2.5) < .2)), what);
    else assert.ok(p.t < 300, what); // a wave in the last rush, not a sheet that stands
  }
});
