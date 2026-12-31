// The store of drawn ships: fresh/drawn. A wrong key would let a test pass on old
// geometry, so here every kind of change is made, in a copy of the tree with a
// store of its own: one small module, a file it imports, a file it reads, two objects.
import test, {after} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdirSync, readFileSync, readdirSync, rmSync, truncateSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';

// Not in the folder for temporary files: what lies there is never noted.
const root = join(import.meta.dirname, '..'), at = join(root, `fresh/out/drawn-test-${process.pid}`), f = p => join(at, p), text = p => readFileSync(f(p), 'utf8');
after(() => rmSync(at, {recursive: true, force: true, maxRetries: 5}));
const put = (p, t) => { mkdirSync(dirname(f(p)), {recursive: true}); writeFileSync(f(p), t); };
// Its programs see only the copy. Copied by reading, so that crew/tests.mjs knows every file.
const copy = (d, ok = () => true) => { for (const e of readdirSync(join(root, d), {withFileTypes: true})) { const p = `${d}/${e.name}`; if (e.isDirectory()) copy(p, ok); else if (ok(p)) put(p, readFileSync(join(root, p))); } };
copy('fresh/drawn'); for (const p of ['fresh/shots.mjs', 'fresh/textures/store.json', 'fresh/textures/store-ground.json', 'fresh/crew/runs/shell-ports.json', 'fresh/crew/runs/first-doors.json']) put(p, readFileSync(join(root, p)));
copy('fresh/data', p => !/\.(png|jpg|gz|bin)$/.test(p));
copy('fresh/ship', p => /\.(mjs|json)$/.test(p) && !/\/props\/|\/(trades|rooms)\/(?!relief)/.test(p));
put('fresh/crew/matched/list.json', '{}'); put('public/fresh/tex/means.json', '{"plain": [1, 1, 1], "steel": [1, 1, 1]}'); put('fresh/crew/props/list.json', '{"objects": []}');

const thing = (name, size, more = '') => `export default {name: '${name}', label: 'A ${name}', evidence: 'test', status: 'inferred', mount: 'floor', budget: 500, material: 'iron', ${more} draw(g) { g.box([-${size}, -${size}, 0], [${size}, ${size}, .2]); g.lamp([0, 0, .3], [1, .7, .4], 2); }};`;
put('fresh/ship/props/cube.mjs', thing('cube', .1)); put('fresh/ship/props/other.mjs', thing('other', .1));
put('fresh/ship/rooms/kit.mjs', `import {deep} from './deep.mjs'; export const wide = () => deep;`); put('fresh/ship/rooms/deep.mjs', 'export const deep = 1.5;'); put('fresh/ship/rooms/kit.json', '[0.5]');
put('fresh/ship/rooms/second.mjs', `import {readFileSync} from 'node:fs';
import {wide} from './kit.mjs'; import {take} from '../claims.mjs'; import {plan} from '../plan.mjs';
const high = JSON.parse(readFileSync(new URL('./kit.json', import.meta.url), 'utf8'))[0], base = {parent: 'ship', material: 'white', evidence: 'test', status: 'inferred'};
export const WIRES = []; export const views = {here: {eye: [0, 0, 1], target: [1, 0, 1]}};
export const ONE = {name: 'one'}, TWO = {name: 'two'}; plan.cuts.push(ONE);
export const before = () => { take('second', ['room/a', 'nowhere']); if (!plan.cuts.includes(TWO)) plan.cuts.push(TWO); };
export default s => { WIRES.length = 0; WIRES.push({id: 'w', p: [1, 2, 3]}); s.part({id: 'room/b', name: 'Room', ...base}, g => { g.box([0, 0, 0], [wide(), 1, high]); g.put('prop/cube', 2, 0, 0, .5); g.put('old/seat', 3, 0, 0, 0); }); s.kind('old/seat', {material: 'iron', evidence: 'test', label: 'seat'}, g => g.box([0, 0, 0], [.4, .4, .4])); };`);
// Kinds are to be there before they are set down.
put('fresh/ship/rooms/second.mjs', text('fresh/ship/rooms/second.mjs').replace(/(s\.part\(.*?\}\); )(s\.kind\(.*?\)\); )/, '$2$1'));
put('ask.mjs', `import {createHash} from 'node:crypto';
const {Ship} = await import('./fresh/ship/core.mjs'), {assemble} = await import('./fresh/ship/modules.mjs'), {take, untaken} = await import('./fresh/ship/claims.mjs'), {plan} = await import('./fresh/ship/plan.mjs');
const s = new Ship(), heard = []; if (process.env.ASK === 'listen') take('test', n => { heard.push(n); return false; }); if (process.env.ASK === 'plan') plan.cuts.pop(); if (process.env.ASK === 'own') { const f = s.part; s.part = function (...a) { heard.push(a[0].id); return f.apply(this, a); }; }
const r = await assemble(s, {only: ['second']}), {WIRES, ONE, TWO} = await import('./fresh/ship/rooms/second.mjs'), sum = v => createHash('sha1').update(JSON.stringify(v)).digest('hex'), all = k => [k.pos, k.nrm, k.uv, k.idx, k.vmat, k.vpart, k.placed, k.lamps, k.parts];
console.log(JSON.stringify({drawn: !!globalThis.freshClock?.draw, read: !!globalThis.freshClock?.read, sum: sum([all(s), all(s.kinds), [...s.props.made], r, untaken(), WIRES, plan]), heard: heard.length, same: plan.cuts.includes(ONE) && plan.cuts.includes(TWO), plain: [s, s.kinds].every(k => Array.isArray(k.pos) && k.parts.every(p => k.byId.get(p.id) === p)), wires: WIRES.length, lost: untaken().length, first: s.pos.slice(0, 60).join()}));`);
const ask = (env = {}) => new Promise((yes, no) => { let out = '', bad = ''; const c = spawn(process.execPath, [f('ask.mjs')], {env: {...process.env, FRESH_DRAWN: '1', FRESH_TRACE: '1', NODE_TEST_CONTEXT: undefined, FRESH_NOTES: undefined, ...env}}); c.stdout.on('data', d => { out += d; }); c.stderr.on('data', d => { bad += d; }); c.on('close', code => code || !out ? no(Error(bad)) : yes({...JSON.parse(out), bad})); });
const change = (p, from, to) => { const t = text(p); assert.ok(t.includes(from), `${p} holds ${from}`); writeFileSync(f(p), t.replace(from, to)); return () => writeFileSync(f(p), t); };

test('a ship from the store is the one that would be drawn, and is not drawn twice', async () => {
  const anew = await ask({FRESH_DRAWN: '0'}), one = await ask(), two = await ask();
  assert.deepEqual([anew.drawn, anew.read, one.drawn, one.read, two.drawn, two.read], [false, false, true, true, false, true], one.bad);
  assert.equal(one.sum, anew.sum); assert.equal(two.sum, anew.sum); assert.ok(two.plain, 'plain arrays, and parts found by name are the parts');
  assert.deepEqual([two.wires, two.lost], [1, 2], 'what a module keeps for others, and takes that met nothing, are there too');
});

test('a change anywhere below draws it anew, and taking it back finds the old one', async () => {
  const was = await ask(); assert.ok(!was.drawn);
  for (const [what, p, from, to] of [['a constant two imports deep', 'fresh/ship/rooms/deep.mjs', '1.5', '1.6'], ['a file that is read', 'fresh/ship/rooms/kit.json', '0.5', '0.6'], ['an object', 'fresh/ship/props/cube.mjs', '-0.1, -0.1', '-0.12, -0.1'], ['the core', 'fresh/ship/core.mjs', 'export const smooth', 'export const unused = 1;\nexport const smooth']]) {
    const back = change(p, from, to), now = await ask(), anew = await ask({FRESH_DRAWN: '0'}); back();
    assert.ok(now.drawn, `${what} has changed, so it is drawn`); assert.equal(now.sum, anew.sum, what); if (what !== 'the core') assert.notEqual(now.sum, was.sum, what);
    const again = await ask(); assert.ok(!again.drawn, `${what} is as before`); assert.equal(again.sum, was.sum);
  }
});

test('an object nobody asked for changes nothing, until it stands for an older kind', async () => {
  const was = await ask(); let back = change('fresh/ship/props/other.mjs', '-0.1', '-0.3'); assert.ok(!(await ask()).drawn); back();
  back = change('fresh/ship/props/other.mjs', "material: 'iron',", "material: 'iron', as: ['old/seat'],"); const now = await ask(), anew = await ask({FRESH_DRAWN: '0'}); back();
  assert.ok(now.drawn); assert.equal(now.sum, anew.sum); assert.notEqual(now.sum, was.sum);
});

test('what a module changes in the plan is changed here too; one who listens or changes it himself gets his own drawing', async () => {
  const was = await ask(); assert.ok(was.read && was.same, 'the very same cuts, not copies');
  for (const ASK of ['listen', 'own']) { const own = await ask({ASK}); assert.ok(!own.read && own.heard > 0, `${ASK}: heard ${own.heard}`); }
  const other = await ask({ASK: 'plan'}), anew = await ask({ASK: 'plan', FRESH_DRAWN: '0'}); assert.ok(!other.read); assert.equal(other.sum, anew.sum); assert.notEqual(other.sum, was.sum);
});

test('a damaged entry is drawn again, and several at once draw it once', async () => {
  const was = await ask(), store = f('fresh/out/drawn'); for (const n of readdirSync(store)) if (n.endsWith('.bin')) truncateSync(join(store, n), 100);
  const all = await Promise.all([ask(), ask(), ask()]); assert.deepEqual(all.map(a => a.sum), [was.sum, was.sum, was.sum]); assert.equal(all.filter(a => a.drawn).length, 1); assert.deepEqual(readdirSync(store).filter(n => n.endsWith('.busy')), []);
});
