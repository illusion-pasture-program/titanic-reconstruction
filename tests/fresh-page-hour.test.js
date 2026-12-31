// Second walk of the owner, notes 64, 96 and 112: one hour in the whole page, a ship that is under
// way, and hot air before the open fire doors, there and nowhere else.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {Clocks} from '../fresh/app/clocks.ts';
import {asked, underWay} from '../fresh/app/under-way.ts';
import {FAR, MOST, OPEN, ROW, hots, near} from '../fresh/app/heat.ts';
import {before} from '../fresh/app/in-view.ts';
import {way} from '../fresh/app/way.ts';
import {fires} from '../fresh/app/smoke.ts';
import {BLOW, EVENING, MORNING, SUNSET, shipsTime} from '../fresh/ship/ships-time.mjs';

const text = f => readFileSync(new URL('../fresh/app/' + f, import.meta.url), 'utf8'), ask = q => asked(new URLSearchParams(q));

test('what the page says is the hour of the clocks: by day, at sunset, in the evening and through the night', () => {
  const C = new Clocks({list: [], put() {}}, new Float32Array(0)); let day = 1; C.day = () => day; C.step(360, [0, 0, 0]);
  assert.equal(C.now(), MORNING + 360, 'six minutes after ten fifty-three, as in note 64'); day = .12; assert.equal(C.now(), SUNSET + 360); day = .004; assert.equal(C.now(), EVENING + 360); assert.equal(C.now(1), MORNING + 360);
  for (const t of [0, 1234, 9400]) { C.night(t, () => Infinity, 500); assert.equal(C.now(), BLOW + t); assert.equal(C.now(), shipsTime(t)); }
  C.night(null, () => Infinity, 500); assert.equal(C.now(), EVENING + 500); C.hour = 14; assert.equal(C.now(), 14 * 3600 + 500);
});
test('no file of the page has an hour of its own written into it', () => {
  // A second of the night made into words is the only sum of hours outside ships-time.mjs.
  for (const f of readdirSync(new URL('../fresh/app/', import.meta.url)).filter(f => /\.ts$/.test(f))) {
    const s = text(f).replace(/\/\/.*$/gm, '').replace(/\/\*.*?\*\//g, ''); assert.doesNotMatch(s, /['"`]\d\d?:\d\d['"`]|42000|85200/, `${f} writes an hour`);
    if (f !== 'main.ts') assert.doesNotMatch(s, /\b\d\d? \* 3600/, `${f} reckons an hour`);
  }
  assert.match(text('voyage.ts'), /g\.hour\(\)/); assert.match(text('main.ts'), /hour: day => r\.works\.clocks\.now\(day\)/);
});
test('she is under way before the blow and lies still for a photographer; the address may say otherwise', () => {
  assert.deepEqual(underWay(ask(''), null), {knots: 22.25, smoke: true}); assert.deepEqual(underWay(ask(''), {target: [0, 0, 0], fov: 60}), {knots: 22.25, smoke: true});
  assert.deepEqual(underWay(ask(''), {focal: 3000, size: [4, 3]}), {knots: 0, smoke: false}); assert.deepEqual(underWay(ask('knots=0&smoke=0'), null), {knots: 0, smoke: false}); assert.deepEqual(underWay(ask('knots=99'), null), {knots: 24, smoke: true});
});
test('every file of the page can be read by the server', async () => {
  // A comment once swallowed the end of a line in main.ts, and the page stood still while the tests, which only look for words, passed.
  const {transform} = await import('esbuild'); for (const f of readdirSync(new URL('../fresh/app/', import.meta.url)).filter(f => /\.ts$/.test(f))) await assert.doesNotReject(transform(text(f), {loader: 'ts'}), f);
});
test('while a picture is taken the page changes neither her way nor the clock of her sea', () => {
  const s = text('main.ts'); assert.match(s, /if \(!r\['taking'\]\) \{ const w = underWay\(/); assert.match(s, /else if \(!r\['taking'\] && \(r\.stirring \|\| passes\(\)\)\)/);
});
test('after the blow the night has her speed, whatever was ordered: she slows at once and lies still a quarter of an hour later', () => {
  let last = Infinity; for (const t of [0, 60, 120, 180, 300, 540, 899]) { const k = way(0, t, 22.25).knots; assert.ok(k < last, `${k} knots at ${t} s`); last = k; }
  assert.equal(way(0, 0, 22.25).knots, 22.25); for (const t of [900, 3600, 9000]) assert.equal(way(0, t, 22.25).knots, 0);
  for (const n of [1, 2, 3]) { assert.equal(fires(n, null), 1); assert.equal(fires(n, 9400), 0); }
});

const O = 'prop/furnace-front@damper=false,fire=bright!door=1', V = [0, 0, -1, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1]; // looks along +x, z up
test('hot air rises at open doors over a burning fire only', () => {
  for (const k of [O, 'prop/furnace-front@fire=banked,damper=false!door=1']) assert.match(k, OPEN);
  for (const k of ['prop/furnace-front@damper=false,fire=bright', 'prop/furnace-front@damper=true,fire=drawn', 'prop/furnace-front@damper=true,fire=drawn!door=1', 'prop/galley-range@fire=bright!door=1']) assert.doesNotMatch(k, OPEN);
  const all = [{at: [100, 0, 4], funnel: 3}, {at: [120, 0, 4], funnel: 1}], dry = () => true, eye = [97, 0, 4.5], on = (e, night, drowned = 0, is = dry) => near(all, e, V, night, drowned, is);
  assert.deepEqual(on(eye, null).map(r => r.map(v => +v.toFixed(3) + 0)), [[0, -.5, 3, 1]]); assert.equal(on([103, 0, 4.5], null).length, 0, 'behind the eye');
  assert.equal(on([100 - FAR - .1, 0, 4], null).length, 0); assert.equal(on(eye, 9400).length, 0, 'the fires are out'); assert.equal(on(eye, 600).length, 1); assert.equal(on([117, 0, 4.5], 2700).length, 0, 'the fires of rooms 6 and 5 are drawn');
  assert.equal(on(eye, 600, 90).length, 0, 'forward of the drowned line'); assert.equal(on(eye, 600, 0, () => false).length, 0, 'under water');
});
test('the numbers for the last pass lie where the shader reads them, and a film asks before the air swims', () => {
  const P = /struct P \{([\s\S]*?)\n\};/.exec(text('post.wgsl'))[1].replace(/\/\/.*$/gm, ''), size = {vec4f: 4, mat4x4f: 16, 'array<array<vec4f, 2>, 16>': 128, [`array<vec4f, ${MOST}>`]: 4 * MOST}; let at = 0, hot = -1;
  for (const [, name, type] of P.matchAll(/(\w+):\s*(array<array<vec4f, 2>, 16>|array<vec4f, \d+>|mat4x4f|vec4f)/g)) { if (name === 'hot') hot = at; assert.ok(size[type], type); at += size[type]; }
  assert.equal(hot, ROW); assert.ok(at <= 256, 'more than the buffer holds'); assert.match(text('renderer.ts'), /shimmer = false;/);
  assert.match(readFileSync(new URL('../fresh/film/stage.js', import.meta.url), 'utf8'), /r\.shimmer = q\.heat \?\? false/);
});
test('smoke is left out only where none of it can be in the picture', () => {
  // Looks along +x from the origin, a quarter of the round wide and high. M: columns of lens times view.
  const M = [0, 0, 0, 1, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, .05, 0], eye = [0, 0, 0], k = (x, y, z, R = 1) => ({at: [x, y, z], R});
  assert.ok(before(M, eye, k(20, 0, 0), k(30, 0, 0))); assert.ok(!before(M, eye, k(-20, 0, 0), k(-30, 0, 0))); assert.ok(!before(M, eye, k(10, 40, 0), k(12, 40, 0)));
  assert.ok(before(M, eye, k(-30, 0, 5), k(40, 0, 5)), 'it begins behind and goes over the eye'); assert.ok(before(M, eye, k(10, 40, 0, 20), k(12, 40, 0, 20)), 'wide enough to reach in'); assert.ok(before(M, eye, k(20, 21.5, 0), k(20, 24, 0)), 'only its edge');
  const up = [0, 0, 1], sea = [0, 0, -10]; assert.ok(!before(M, eye, k(20, 0, 60), k(22, 0, 60))); assert.ok(!before(M, eye, k(20, 0, 60), k(22, 0, 60), up, sea)); assert.ok(!before(M, eye, k(30, 0, 40), k(32, 0, 40))); assert.ok(before(M, eye, k(75, 0, 40), k(80, 0, 40), up, sea), 'in the mirror of the sea');
  // Many lines at random: wherever a point of the pipe is in the picture, the answer is yes.
  let n = 7; const r = () => (n = n * 16807 % 2147483647) / 2147483647; let inside = 0;
  for (let i = 0; i < 4000; i++) {
    const p = [0, 1, 2].map(() => r() * 200 - 100), q = p.map(v => v + r() * 40 - 20), R = r() * 6 + .05, t = r(), at = p.map((v, j) => v + (q[j] - v) * t), a = r() * 6.283, z = r() * 2 - 1, c = [Math.cos(a) * Math.sqrt(1 - z * z), Math.sin(a) * Math.sqrt(1 - z * z), z].map((v, j) => at[j] + v * R * 1.42);
    if (c[0] > .05 && Math.abs(c[1]) < c[0] && Math.abs(c[2]) < c[0]) { inside++; assert.ok(before(M, eye, {at: p, R}, {at: q, R})); }
  }
  assert.ok(inside > 300); assert.match(text('plume.ts'), /if \(!met\) this\.count = 0;/);
});
test('every lit boiler room of the newest whole ship has such a door', {skip: !existsSync(new URL('../public/fresh-v7/spots.bin', import.meta.url)) && 'no whole build here'}, () => {
  const at = f => new URL('../public/fresh-v7/' + f, import.meta.url), pack = JSON.parse(readFileSync(at('ship.json'), 'utf8')), b = readFileSync(at('spots.bin')), all = hots(pack, new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4 | 0));
  const by = pack.rooms.filter(m => /^boiler-room-\d$/.test(m.id)).map(m => [+m.id.slice(-1), all.filter(h => h.at[0] > m.lo[0] - 1.5 && h.at[0] < m.hi[0] + 1.5).length]), said = pack.stands.filter(s => OPEN.test(s.kind)).reduce((n, s) => n + s.count, 0);
  assert.equal(all.length, said); for (const [n, count] of by) assert.ok(n === 1 ? count === 0 : count > 0, `boiler room ${n}: ${count} open doors`);
  console.log(`${said} open fire doors: ` + by.map(([n, c]) => `room ${n} ${c}`).join(', '));
  assert.ok(all.some(h => Math.hypot(h.at[0] - 119.027, h.at[1] - 9.456, h.at[2] - 3.894) < .6), 'the one of note 112');
});
