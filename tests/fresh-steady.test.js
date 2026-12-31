// Engines turn wherever they are seen from, and nothing jumps when the camera moves: the owner's
// notes 7, 14, 15 and 16 on cut 3. fresh/app/works.ts, air-lamps.ts, forms.ts, glass.wgsl, post.wgsl.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {Works} from '../fresh/app/works.ts';
import {Airs, LAMPS, shares, worthOf} from '../fresh/app/air-lamps.ts';
import {MOST} from '../fresh/app/forms.ts';

const text = f => readFileSync(new URL('../fresh/' + f, import.meta.url), 'utf8');

// --- engines -------------------------------------------------------------------
const pack = new URL('../public/fresh-v6/ship.json', import.meta.url), skip = existsSync(pack) ? false : 'no built ship here';
function ship() {
  const j = JSON.parse(readFileSync(pack, 'utf8')), b = readFileSync(new URL('spots.bin', pack)), spots = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), table = new Float32Array((1 + j.placed) * 4); table.set([1, 1]);
  return {j, page: new Works(j, spots, {table, changed: new Set()})};
}
test('in the cut ship every engine that is drawn turns, from 30 m and from 190 m', {skip}, () => {
  const {j, page} = ship(), eye = [130, -190, 20], focal = 540 / Math.tan(21 * Math.PI / 180), runs = page.list.filter(m => !m.sent && m.W.drives.main.runs > 0), at = () => runs.map(m => JSON.stringify(m.v));
  assert.ok(runs.length > 30, `${runs.length} machines run`); page.clock = 10; page.show(j.stands, eye, focal); const one = at(); page.clock = 10.1; page.show(j.stands, eye, focal); const two = at();
  const large = runs.map((m, i) => [m, i]).filter(([m]) => 2 * m.size * focal > 4 * Math.hypot(...m.at.map((v, k) => v - eye[k]))); assert.ok(large.length > 25); for (const [m, i] of large) assert.notEqual(one[i], two[i], `${m.name} stands still`);
  // What has the same shaft stands at the same turn, near or far: 75 turns a minute are 45 degrees in a tenth of a second.
  page.clock = 10.1; page.show(j.stands, [90, 0, 6], focal); assert.deepEqual(at(), two);
  // Not drawn: not worked out. In the night as the log has it, and still when the log says so.
  page.clock = 20; page.show([], eye, focal); assert.deepEqual(at(), two);
  page.night(5000, () => Infinity); const still = page.list.filter(m => /main engine|screw/i.test(m.name)).map(m => JSON.stringify(m.v)); page.night(5001, () => Infinity); page.show(j.stands, eye, focal); assert.deepEqual(page.list.filter(m => /main engine|screw/i.test(m.name)).map(m => JSON.stringify(m.v)), still);
});
test('in the night the shafts go by the engine log, seen from 72 m as well', {skip}, () => {
  const {j, page} = ship(), eye = [98, -72, 17], focal = 540 / Math.tan(20 * Math.PI / 180), name = n => page.list.find(m => m.name === n && m.W.drives.main.runs), port = name('Port screw'), centre = name('Centre screw'), dynamo = page.list.find(m => /^Main generating set/.test(m.name));
  // How far round it goes in a fiftieth of a second, in turns a minute, from what the card is given.
  const turns = (m, t) => { const look = s => { page.night(s, () => Infinity); page.show(j.stands, eye, focal); return Array.from(page.doors.table.slice(m.row * 4, m.row * 4 + 12)); }, a = look(t), b = look(t + .02), dot = [0, 4, 8].reduce((n, r) => n + a[r] * b[r] + a[r + 1] * b[r + 1] + a[r + 2] * b[r + 2], 0), sense = [0, 4, 8].map(r => [0, 4, 8].map(c => b[r] * a[c] + b[r + 1] * a[c + 1] + b[r + 2] * a[c + 2])), s = [sense[2][1] - sense[1][2], sense[0][2] - sense[2][0], sense[1][0] - sense[0][1]].reduce((p, v) => Math.abs(v) > Math.abs(p) ? v : p, 0) / 2; return Math.atan2(s, (dot - 1) / 2) / 2 / Math.PI / .02 * 60; };
  const near = (m, t, want) => assert.ok(Math.abs(turns(m, t) - want) < .6, `${m.name} at ${t} s: ${turns(m, t).toFixed(1)}, not ${want}`), ahead = Math.sign(turns(port, 10));
  near(port, 10, 75 * ahead); near(port, 110, 0); near(port, 180, -30 * ahead); near(port, 245, 0); near(port, 300, 30 * ahead); near(port, 400, 0); assert.ok(Math.abs(turns(port, 90)) > 5 && Math.abs(turns(port, 90)) < 60, 'it slows');
  assert.ok(Math.abs(turns(centre, 10)) > 160); near(centre, 180, 0); assert.ok(Math.abs(turns(dynamo, 1200)) > 320, 'the dynamos stay');
});
test('the page tells the engines what it draws before every picture', () => {
  const r = text('app/renderer.ts'); assert.match(r, /const what = this\.choose\(cam\); this\.works\.show\(what\.stands, cam\.eye, cam\.focal\);/);
  assert.ok(r.indexOf('this.works.show(') < r.indexOf('of this.doors.changed) d.queue.writeBuffer(this.swing'), 'before the table goes to the card');
});

// --- light of lamps in the air ---------------------------------------------------
test('no lamp comes or goes while it counts', () => {
  // An eye walks 12 m past 60 lamps, a centimetre at a time: no share of the light moves by more than a hundredth of the whole.
  const L = Array.from({length: 60}, (_, i) => ({p: [i * 1.7 - 30, (i % 5) - 2, 2 + (i % 3)], power: 1 + (i * 7 % 5)})); let was = null;
  for (let x = -6; x < 6; x += .01) {
    const all = shares(L.map((l, i) => ({i, w: worthOf(l.power, Math.hypot(l.p[0] - x, l.p[1], l.p[2] - 1.6), l.p[0] - x)}))); assert.ok(all.length <= LAMPS);
    const now = new Map(all.map(l => [l.i, l.w * l.share])), sum = [...now.values()].reduce((a, b) => a + b, 0);
    if (was) for (const i of new Set([...now.keys(), ...was.keys()])) assert.ok(Math.abs((now.get(i) ?? 0) - (was.get(i) ?? 0)) < .02 * sum, `lamp ${i} at ${x.toFixed(2)}`);
    was = now;
  }
  assert.deepEqual(shares([{w: 3}, {w: 1}]).map(l => l.share), [1, 1]);
});
test('a lamp behind a pipe still lights the air beside it; one behind a wall does not count', () => {
  // A pipe of 10 cm half way between eye and lamp, or a wall across everything, at x = 2.
  const pipe = (o, d, far) => { const t = (2 - o[0]) / d[0]; return t > 0 && t < far && Math.abs(o[1] + d[1] * t) < .05 ? {t} : null; }, wall = (o, d, far) => { const t = (2 - o[0]) / d[0]; return t > 0 && t < far ? {t} : null; };
  const at = () => [4, 0, 2.5], eye = [0, 0, 1.6]; assert.equal(new Airs(at, pipe).see(0, eye), 1); assert.equal(new Airs(at, wall).see(0, eye), 0);
  // The page looks twice at a time and comes to the same answer.
  for (const [cast, want] of [[pipe, 1], [wall, 0]]) { const a = new Airs(at, cast); let got = null, n = 0; while (got === null && n++ < 9) got = a.see(0, eye, 2); assert.equal(got, want); assert.equal(a.see(0, eye, 99), want); }
});
test('the air asks the maps of the lamps, not one ray from the eye', () => {
  const p = text('app/post.wgsl'); assert.match(p, /open \+= lights\(u32\(L\[1\]\.w\)/); const air = p.slice(p.indexOf('fn fsAir('), p.indexOf('fn fsAirOn(')); assert.equal(air.match(/dist\(/g).length, 1, 'only how far this very point is may come from the depth of the picture'); assert.equal(+/array<array<vec4f, 2>, (\d+)>/.exec(p)[1], LAMPS);
});

// --- forms ---------------------------------------------------------------------------
test('what changes its form has the light, the doors and the moving parts it has before and after', () => {
  const g = text('app/glass.wgsl'), s = text('app/scene.wgsl'), one = /@vertex fn vsPart[\s\S]*?\n}/.exec(g)[0];
  assert.match(one, /standing\(v, s, swing\[arrayLength\(&swing\) - CHANGING \+ which\]\)/); assert.match(s, /@vertex fn vsMany\([^\n]*return standing\(v, s, /);
  assert.equal(+/const CHANGING = (\d+)u/.exec(g)[1], MOST); assert.match(text('app/renderer.ts'), /this\.doors\.table\.length \+ MOST \* 4/);
});
const old = fileURLToPath(new URL('../fresh/out/film-cut3/voyage/stokehold.mp4', import.meta.url));
test('the tool that looks for jumps finds the places the owner marked in cut 3', {skip: existsSync(old) ? false : 'the clips of cut 3 are not here'}, () => {
  const r = spawnSync('python', ['-B', fileURLToPath(new URL('../fresh/film/jumps-light.py', import.meta.url)), old, '--limit', '3'], {encoding: 'utf8'}); assert.equal(r.status, 1, r.stderr);
  const all = [...r.stdout.matchAll(/\((\d+), (\d+), (\d+), (-?[\d.]+)\)/g)].map(m => m.slice(1).map(Number)), near = (n, x, y, off) => all.some(q => q[0] === n && Math.hypot(q[1] - x, q[2] - y) < off);
  // The second is a whole furnace front, 250 dots high, that went dark: the tool names its darkest place, the owner another.
  assert.ok(near(24, 462, 306, 40), 'dark, then light: ' + r.stdout); assert.ok(near(54, 358, 340, 130), 'dark from one picture to the next: ' + r.stdout);
});
test('the film gives the renderer its clock, so that forms change softly', () => assert.match(text('film/stage.js'), /r\.render\(cam, w, h, s, view, true, q\.time\)/));
