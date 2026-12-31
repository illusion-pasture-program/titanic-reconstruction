// Objects made one by one: fresh/ship/props.mjs, props.py, photocam.mjs.
import test, {after} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {closeSync, existsSync, mkdtempSync, openSync, readFileSync, readSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {Ship, place} from '../fresh/ship/core.mjs';
import {SETTINGS, lacking, loadProps, proper} from '../fresh/ship/props.mjs';
import {fit} from '../fresh/photocam.mjs';

const dir = mkdtempSync(join(tmpdir(), 'fresh-props-test-')); after(() => rmSync(dir, {recursive: true, force: true}));
const file = (name, body, more = '') => writeFileSync(join(dir, name + '.mjs'), `export default {name: '${name}', label: 'A ${name}', evidence: 'test', status: 'inferred', mount: 'floor', budget: 500, material: 'iron', ${more} draw(g, p) { ${body} }};`);
file('cube', 'g.box([-.1, -.1, 0], [.1, .1, .2]); g.lamp([0, 0, .3], [1, .7, .4], 2);', "joints: {wire: [0, 0, .2]},");
file('chest', "g.box([-.2, -.2, 0], [.2, .2, .2]); p.move('lid', () => g.box([-.2, -.2, .2], [.2, .2, .22]));", "moving: {lid: {how: 'turn', at: [-.2, 0, .2], axis: [0, -1, 0], from: 0, to: 90, rest: 0}}, options: {big: false}, holds: [{prop: 'cube', at: [0, 0, .22]}],");
file('newlamp', 'g.box([-.05, -.05, 0], [.05, .05, .1]); g.lamp([0, 0, .1], [1, 1, 1], 5);', "as: ['old/lamp'],");
file('throws', "g.box([0, 0, 0], [1, 1, 1]); throw Error('a fault of the maker');", "as: ['old/chair'],");
file('hollow', '');
file('greedy', 'g.box([0, 0, 0], [1, 1, 1]);', 'budget: 4,');
writeFileSync(join(dir, 'syntax.mjs'), 'export default {name: ');
writeFileSync(join(dir, '_kit.mjs'), 'throw Error("shared helpers are not objects");');

const start = async (list = []) => { const s = new Ship(); s.props = await loadProps({dir, list}); return s; };
const base = {parent: 'ship', material: 'white', evidence: 'test', status: 'inferred'};
const room = (s, draw, id = 'room/a') => s.part({id, name: 'Room', ...base}, draw);
const near = (a, b, e = 1e-6) => assert.ok(a.every((v, i) => Math.abs(v - b[i]) < e), `${a} is not ${b}`);

test('an object is found by its file and set down by its name, and its lamp lights the room', async () => {
  const s = await start(); room(s, g => g.at(place(10, 20, 30, Math.PI / 2), () => g.put('prop/cube', 1, 0, 0, 0)));
  assert.equal(s.placed.length, 1); assert.equal(s.placed[0].kind, 'prop/cube'); near(s.placed[0].p, [10, 21, 30]);
  assert.equal(s.lamps.length, 1); near(s.lamps[0].p, [10, 21, 30.3]); near(s.lamps[0].joint, [10, 21, 30.2]);
  assert.equal(s.lamps[0].part, 'room/a');
  s.props.finish(s); const r = s.props.report(); assert.deepEqual(r.made.map(m => [m.name, m.places, m.triangles]), [['cube', 1, 12]]); assert.equal(r.stands.length, 0);
});

test('moving parts are drawn at rest, or at either end, and what an object holds comes with it', async () => {
  const s = await start(); room(s, g => { g.put('prop/chest', 0, 0, 0, 0); g.put('prop/chest', 3, 0, 0, 0, {pose: 'to'}); });
  assert.deepEqual(s.placed.map(p => p.kind), ['prop/chest', 'prop/cube', 'prop/chest!lid=1', 'prop/cube']);
  near(s.placed[1].p, [0, 0, .22]); near(s.placed[3].p, [3, 0, .22]);
  const kind = k => s.kinds.parts.find(p => p.kind === k); near(kind('prop/chest').hi, [.2, .2, .22]); near(kind('prop/chest!lid=1').hi, [.2, .2, .6]);
  const [m] = kind('prop/chest').moving, z = []; for (let v = m.points[0]; v < m.points[1]; v++) z.push(s.kinds.pos[v * 3 + 2]);
  assert.ok(z.every(v => v > .19), 'the numbers of the lid are those of the lid'); assert.equal(m.now, 0);
});

test('one that nobody has made is a block of the stated size, and is named', async () => {
  const s = await start([{name: 'sofa', label: 'Sofa', size: [.8, 2, .9], mount: 'floor'}, {name: 'globe', size: [.2, .2, .3], mount: 'ceiling', lamp: {at: [0, 0, -.2], power: 4}}]);
  room(s, g => { g.put('prop/sofa', 0, 0, 0, 0); g.put('prop/globe', 0, 0, 3, 0); g.put('prop/sofa', 5, 0, 0, 0); });
  const k = s.kinds.parts.find(p => p.kind?.startsWith('prop/sofa')); near(k.lo, [-.4, -1, 0]); near(k.hi, [.4, 1, .9]); assert.equal(k.status, 'unresolved');
  near(s.lamps[0].p, [0, 0, 2.8]); assert.equal(s.lamps[0].power, 4);
  s.props.finish(s); assert.deepEqual(s.props.report().stands.map(o => [o.name, o.places, o.why, o.listed]), [['sofa', 2, 'waiting', true], ['globe', 1, 'waiting', true]]);
});

test('a stand-in may be an older kind that the room names', async () => {
  const s = await start(); s.kind('first/bed', {...base}, g => g.box([0, 0, 0], [1, 2, .5])); room(s, g => g.put('prop/bedstead', 0, 0, 0, 0, {stand: 'first/bed'}));
  assert.equal(s.placed[0].kind, 'first/bed'); s.props.finish(s); assert.equal(s.props.report().stands[0].listed, false);
});

test('broken objects stop nobody, are named, and leave nothing behind', async () => {
  const s = await start(); room(s, g => { for (const n of ['throws', 'hollow', 'syntax', 'cube']) g.put('prop/' + n, 0, 0, 0, 0); });
  assert.equal(s.placed.length, 4); assert.equal(s.placed[3].kind, 'prop/cube'); assert.ok(s.placed.slice(0, 3).every(p => p.kind.includes('#')));
  assert.equal(s.kinds.parts.filter(p => p.kind === 'prop/throws').length, 0);
  s.props.finish(s); const r = s.props.report(); assert.deepEqual(r.broken.map(b => b.name).sort(), ['hollow', 'syntax', 'throws']); assert.match(r.broken.find(b => b.name === 'throws').error, /a fault of the maker/);
  assert.ok(r.stands.filter(o => o.why === 'broken').length === 3);
});

test('an object takes the place of an older kind everywhere, and its lamp that of the room', async () => {
  const s = await start(); let drawn = 0;
  s.kind('old/lamp', {...base}, g => { drawn++; g.box([0, 0, 0], [.1, .1, .1]); });
  room(s, g => { g.put('old/lamp', 2, 0, 0, 0); g.lamp([2, 0, .12], [1, .5, .2], 9, .05); g.lamp([8, 0, 0], [1, 1, 1], 1, .05); });
  s.props.finish(s); assert.equal(drawn, 0); assert.equal(s.placed[0].kind, 'prop/newlamp');
  assert.deepEqual(s.lamps.map(l => l.power).sort(), [1, 5]);
});

test('an older kind stays where the object meant for it is broken', async () => {
  const s = await start(); s.kind('old/chair', {...base}, g => g.box([0, 0, 0], [.5, .5, 1])); room(s, g => g.put('old/chair', 0, 0, 0, 0)); assert.equal(s.placed[0].kind, 'old/chair');
});

test('two objects do not touch each other', async () => {
  const one = await start(), both = await start(); room(one, g => g.put('prop/cube', 0, 0, 0, 0)); room(both, g => { g.put('prop/chest', 5, 0, 0, 0); g.put('prop/throws', 5, 0, 0, 0); g.put('prop/cube', 0, 0, 0, 0); });
  const shape = s => { const p = s.kinds.parts.find(p => p.kind === 'prop/cube'), v = s.kinds.idx.slice(p.from, p.to); return v.flatMap(i => s.kinds.pos.slice(i * 3, i * 3 + 3)); };
  assert.deepEqual(shape(one), shape(both));
});

test('over budget is said', async () => { const s = await start(); room(s, g => g.put('prop/greedy', 0, 0, 0, 0)); assert.match(s.props.warnings.join(), /greedy has \d+ triangles and a budget of 4/); });

test('a file that leaves something out is told what', () => {
  const whole = {name: 'a', label: 'A', evidence: 'e', status: 'inferred', mount: 'wall', budget: 5, draw() {}};
  assert.equal(proper(whole, 'a'), undefined); assert.match(proper({...whole, name: 'b'}, 'a'), /calls itself/); assert.match(proper({...whole, evidence: ''}, 'a'), /evidence/); assert.match(proper({...whole, mount: 'roof'}, 'a'), /mount/);
  assert.match(proper({...whole, moving: {lid: {how: 'turn', axis: [0, 0, 1], from: 0, to: 90, rest: 0}}}, 'a'), /point on its axis/); assert.match(proper({...whole, moving: {lid: {how: 'slide', axis: [0, 0, 1], from: 0, to: 1, rest: 2}}}, 'a'), /outside its travel/);
});

test('without any object a ship is drawn as if there were no slot', async () => {
  const draw = s => { s.kind('old/lamp', {...base}, g => g.turn([[.1, 0], [.05, .2]], 9)); room(s, g => { g.box([0, 0, 0], [3, 3, 3]); g.at(place(1, 2, 0, .3), () => g.put('old/lamp', .5, 0, 1, .2, {scale: 1.5})); g.lamp([1, 1, 1], [1, 1, 1], 2, .05); }); s.props?.finish(s); return {pos: s.pos, idx: s.idx, uv: s.uv, mat: s.vmat, kinds: s.kinds.pos, placed: s.placed, lamps: s.lamps}; };
  const plain = new Ship(), slot = new Ship(); slot.props = await loadProps({dir: join(dir, 'nothing'), list: []}); assert.deepEqual(draw(slot), draw(plain));
});

test('the photographer is found again from points of the object', () => {
  const eye = [2.1, -1.3, 1.6], t = [.1, .05, .5], sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => a.map(v => v / Math.hypot(...a)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const f = unit(sub(t, eye)), x = unit(cross(f, [0, 0, 1])), y = cross(x, f), W = 1500, H = 1100, k = 1900, points = [[0, 0, 0], [.5, .5, 0], [.5, -.5, 0], [0, .5, 1], [0, -.5, 1], [.5, .1, .5], [.3, -.4, .8]].map(p => { const d = sub(p, eye), z = dot(d, f); return [...p, W / 2 + k * dot(d, x) / z, H / 2 - k * dot(d, y) / z]; });
  const c = fit(points, W, H); near(c.eye, eye, .02); assert.ok(Math.abs(c.focal - k) < 20); assert.ok(c.off < .5);
});

// means.json and the sheets, written while others read them (#1393).
const lib = join(import.meta.dirname, '../fresh'), py = (at, code) => new Promise(done => {
  const c = spawn('python', ['-c', `import sys, os, json, time; sys.path.insert(0, sys.argv[1]); import texlib; texlib.OUT = sys.argv[2]; P = os.path.join(texlib.OUT, 'means.json')\n${code}`, lib, at], {stdio: ['ignore', 'pipe', 'pipe']});
  let said = ''; for (const s of [c.stdout, c.stderr]) s.on('data', d => { said += d; }); c.on('close', status => done({status, said}));
});
const table = () => { const at = mkdtempSync(join(dir, 'tex-')), path = join(at, 'means.json'); writeFileSync(path, '{"old": [0.1, 0.1, 0.1]}'); return {at, path, now: () => JSON.parse(readFileSync(path, 'utf8'))}; };

test('a table that the page server holds open is replaced all the same, by several writers at once', async () => {
  const t = table(), held = openSync(t.path, 'r');
  try {
    const all = await Promise.all([1, 2, 3, 4, 5, 6].map(i => py(t.at, `for k in range(5): texlib.remember({f'sheet-${i}-{k}': [.5, .5, .5]})`)));
    for (const r of all) assert.equal(r.status, 0, r.said);
    assert.equal(Object.keys(t.now()).length, 31); assert.deepEqual(readdirSync(t.at), ['means.json']);
    const b = Buffer.alloc(100), n = readSync(held, b, 0, 100, 0); assert.equal(b.toString('utf8', 0, n), '{"old": [0.1, 0.1, 0.1]}', 'who has it open keeps the old one whole');
  } finally { closeSync(held); }
});

test('a write waits for a short hindrance, and one that fails says so', {skip: process.platform !== 'win32' && 'only Windows refuses'}, async () => {
  // Python opens a file so that nobody may rename over it.
  const t = table(), late = await py(t.at, `import threading\nf = open(P); threading.Timer(.4, f.close).start(); texlib.remember({'new': [.5, .5, .5]})`);
  assert.equal(late.status, 0, late.said); assert.deepEqual(t.now().new, [.5, .5, .5]);
  const never = await py(t.at, `texlib.PATIENCE = .3\nf = open(P); texlib.remember({'lost': [.5, .5, .5]})`);
  assert.notEqual(never.status, 0); assert.match(never.said, /means\.json was NOT written/); assert.equal(t.now().lost, undefined); assert.deepEqual(readdirSync(t.at), ['means.json']);
});

test('a drawn surface without its mean colour is not called missing', () => {
  const at = mkdtempSync(join(dir, 'tex-')); writeFileSync(join(at, 'plain.color.png'), '');
  assert.equal(lacking('plain', {plain: [1, 1, 1]}, at), undefined);
  assert.match(lacking('plain', {}, at), /is drawn, but its mean colour is not in .*means\.json/); assert.match(lacking('linoRed', {}, at), /does not exist/);
});

test('the list can be read, and says what each object needs', () => {
  if (!existsSync(SETTINGS.list)) return;
  const {objects} = JSON.parse(readFileSync(SETTINGS.list, 'utf8')), names = new Set();
  for (const o of objects) {
    assert.match(o.name, /^[a-z][a-z0-9-]*$/); assert.ok(!names.has(o.name), `${o.name} is twice in the list`); names.add(o.name);
    for (const k of ['label', 'where', 'evidence', 'mount', 'budget', 'state', 'walk']) assert.ok(o[k] !== undefined && o[k] !== '', `${o.name} has no ${k}`);
    assert.ok(['waiting', 'making', 'belongs', 'judged'].includes(o.state), o.name); assert.ok(['floor', 'table', 'wall', 'ceiling'].includes(o.mount), o.name); assert.ok(o.size?.length === 3 && o.size.every(v => v > 0), `${o.name} has no size`);
  }
});
