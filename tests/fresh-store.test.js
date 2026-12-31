// The propmaster's store and gate: fresh/ship/palette/store.mjs, gate.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {MATERIALS, TEXTURES} from '../fresh/ship/materials.mjs';
import {Ship} from '../fresh/ship/core.mjs';
import * as S from '../fresh/ship/palette/store.mjs';
import {gate, figure, neutral} from '../fresh/ship/palette/gate.mjs';

const colour = m => m.tint.map((v, i) => v * S.meanOf(m.tex)[i]);

test('every stuff says how it is known and stands on a layer that exists', () => {
  for (const [n, s] of Object.entries(S.SOURCE)) {
    assert.ok(['measured', 'derived', 'inferred'].includes(s.basis), n); assert.ok(s.source.length > 8, n);
    const m = MATERIALS[S.PREFIX + n]; assert.ok(TEXTURES.includes(m.tex), `${n}: ${m.tex}`); assert.ok(m.size > 0 && m.rough > 0 && m.rough <= 1, n);
  }
});

test('no colour of the store fails its own gate, at any wear', () => {
  for (const [n, m] of Object.entries(S.MATERIALS)) assert.equal(neutral(m), undefined, n);
});

test('the same stuff is one colour on every layer', () => {
  for (const [a, b] of [['oak', 'loungeOak'], ['oak', 'secondOak'], ['brass-polished', 'brass'], ['enamel-white', 'firstWhite'], ['enamel-white', 'loungeWhite']]) {
    const x = colour(MATERIALS['store/' + a]), y = colour(MATERIALS[b]); assert.ok(x.every((v, i) => Math.abs(v - y[i]) < .002), `${b} is not ${a}`);
  }
});

test('old names stay, in their old order, and drawings keep their layer', () => {
  const names = Object.keys(MATERIALS), first = names.findIndex(n => n.startsWith('store/'));
  assert.ok(names.slice(first).every(n => n.startsWith('store/')), 'the store must come last');
  for (const [n, a] of Object.entries(S.ALIAS)) { assert.ok(S.MATERIALS[a.to], `${n} asks for ${a.to}`); assert.ok(MATERIALS[n], `${n} is gone`); }
  assert.equal(MATERIALS.firstPanel.tex, 'panelFirst'); assert.equal(MATERIALS.passageLead.metal, 1);
});

test('polished wood is flat, as fault 1144 asks', () => {
  for (const t of ['storeOak', 'storeOakPlain', 'storeMahogany', 'storeWalnut', 'storeFineWood', 'storeTeak', 'storePine', 'storeBeech']) assert.ok(S.LAYERS[t].steep < 1, t);
});

test('wear dulls and never brightens what is pale; what is black pales', () => {
  for (const n of ['oak', 'brass-polished', 'enamel-white', 'linen-white']) { const a = S.paintOf(n, 0), b = S.paintOf(n, 5); assert.ok(b.colour[1] < a.colour[1] && b.rough >= a.rough, n); }
  assert.ok(S.paintOf('iron-japanned', 5).colour[1] > S.paintOf('iron-japanned', 0).colour[1]);
  assert.throws(() => S.paintOf('chrome'), /Nothing called chrome/);
});

// --- the gate
const draw = f => { const s = new Ship(); s.part({id: 'a', name: 'a', parent: 'ship', material: 'store/oak', evidence: 'test', status: 'inferred'}, f); const names = Object.keys(MATERIALS), mat = s.vmat.map(m => names[m]); return {triangles: s.idx.length / 3, materials: [...new Set(mat)], size: [1, 1, 1], pos: s.pos, uv: s.uv, idx: s.idx, mat}; };
const texts = part => gate({name: 'x', part}).map(l => `${l.weight} ${l.text}`).join('\n');

test('a post of oak with its grain upright passes', () => {
  assert.equal(texts(draw(g => { g.box([0, 0, 0], [.05, .05, 1], {bevel: .002}); g.mat('store/brass-polished'); g.box([0, 0, 1], [.05, .05, 1.02]); })), '');
});
test('grain across, and figure out of size, stay out', () => {
  assert.match(texts(draw(g => g.box([0, 0, 0], [.05, .05, 1], {grain: 0}))), /3 store\/oak: on 100 per cent of its long pieces the grain lies across/);
  assert.match(texts(draw(g => g.quad([0, 0, 0], [1, 0, 0], [0, 0, 1], {uv: (s, t) => [s * 3, t * 3]}))), /3 store\/oak: its figure is 0\.33 times/);
});
test('a cloth drawn after a photograph keeps its figure and passes', () => {
  assert.equal(MATERIALS.lowerCurtain.store, undefined);
  assert.equal(texts(draw(g => { g.mat('loungeChintz'); g.box([0, 0, 0], [.1, .1, .1]); })), '');
});
test('a stuff from elsewhere stays out; an older name is only noted', () => {
  assert.match(texts(draw(g => { g.mat('fruit'); g.box([0, 0, 0], [.1, .1, .1]); })), /3 fruit is not from the store/);
  assert.match(texts(draw(g => { g.mat('brass'); g.box([0, 0, 0], [.1, .1, .1]); })), /^1 brass is an older name\. Write store\/brass-polished$/);
});
test('a white warmed for mood, a glowing solid and a snow brighter than paint are found', () => {
  const m = c => ({tint: c, tex: 'plain'});
  assert.match(neutral(m([.85, .72, .50])), /warmth of a lamp/); assert.match(neutral({...m([.5, .5, .5]), glow: 1}), /light by itself/); assert.match(neutral(m([.97, .97, .97])), /per cent/);
  assert.equal(neutral(m(S.COLOUR['ivory-paint'].colour)), undefined);
});
test('figure measures metres', () => {
  const f = figure(draw(g => g.quad([0, 0, 0], [1, 0, 0], [0, 0, 1])))['store/oak']; assert.ok(Math.abs(f.along - 1) < 1e-6 && Math.abs(f.across - 1) < 1e-6 && f.flat === 0);
});

test('the catalogue lists what the store has', () => {
  const md = readFileSync(new URL('../fresh/crew/props/STORE.md', import.meta.url), 'utf8');
  for (const n of Object.keys(S.CLASS)) assert.ok(md.includes(`| ${n} |`), `${n} is not in STORE.md: node fresh/store.mjs --list`);
  assert.ok(existsSync(new URL('../fresh/textures/store.json', import.meta.url)));
});
