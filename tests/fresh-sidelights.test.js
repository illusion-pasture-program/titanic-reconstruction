// The side lights: holes in the plate, what hangs behind them, and the gear of the objects.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {plan} from '../fresh/ship/plan.mjs';
import {PLATE, lightOf, ringOf} from '../fresh/ship/structure/lights.mjs';
import {plateAt, edges} from '../fresh/ship/structure/plates.mjs';
import {AFT} from '../fresh/ship/structure/sizes.mjs';
import {Ship} from '../fresh/ship/core.mjs';
import {loadProps, SETTINGS} from '../fresh/ship/props.mjs';
import {check} from '../fresh/ship/works-check.mjs';
import {sizes, LEAD, TURNS} from '../fresh/ship/props/_side-light.mjs';
import {seaForms, uncut, paneOf, SMOOTH} from '../fresh/ship/props/_side-light-sea.mjs';

const TABLE = JSON.parse(readFileSync(new URL('../fresh/crew/runs/side-lights.json', import.meta.url), 'utf8'));
const NAMES = ['side-light', 'side-light-three', 'side-light-fixed', 'side-light-iron', 'side-light-storm', 'side-light-pivot', 'side-light-vent', 'side-window'];
const was = {...SETTINGS}; Object.assign(SETTINGS, {mesh: true, sheets: 'own'}); test.after(() => Object.assign(SETTINGS, was));
const props = await loadProps({only: NAMES}), span = r => [0, 1].map(k => Math.max(...r.map(q => q[k])) - Math.min(...r.map(q => q[k])));

test('every light of the plan has a pattern, a size and a status, and the table counts the same', () => {
  const n = {}; for (const p of plan.ports) { const L = lightOf(p); assert.ok(TABLE.patterns[L.pattern], L.pattern); assert.ok(TABLE.status.includes(L.status), L.status); const k = `${L.pattern} ${L.d ?? `${L.w} x ${L.h}`}`; n[k] = (n[k] ?? 0) + 1; }
  assert.equal(Object.values(n).reduce((a, b) => a + b), plan.ports.length); assert.deepEqual(TABLE.counts, n);
});

test('holes are as large as Titanic\'s own plate has them, and stay within one strake', () => {
  const by = id => plan.ports.filter(p => lightOf(p).pattern === id);
  for (const p of by('pivot')) assert.ok(Math.abs(span(ringOf(p))[0] - .711) < .004); // the Big Piece: .73, photographs .66 to .69
  for (const p of plan.ports) { const L = lightOf(p), [w, h] = span(ringOf(p)); assert.ok(Math.abs(w - (L.d ?? L.w)) < .01 && Math.abs(h - (L.d ?? L.h)) < .01, p.id); }
  for (const p of plan.ports.filter(p => p.x > AFT + .3)) { const s = plateAt(p.x, p.z, Math.sign(p.y)), [a, b] = edges(s.strake, p.x).seen, Z = ringOf(p).map(q => q[1]); assert.ok(Math.min(...Z) > a && Math.max(...Z) < b, `${p.id} runs across a seam`); }
});

test('nothing of a light stands out of the plate, and the glass lies as deep as it was read', () => {
  const draw = f => { const s = new Ship(); s.part({id: 'a', parent: 'ship', material: 'black', evidence: 'test', status: 'inferred'}, g => f(g)); return s.pos; };
  for (const p of new Map(plan.ports.map(p => [JSON.stringify(lightOf(p)), p])).values()) {
    const L = lightOf(p), forms = seaForms(L, 'black'); for (const w of ['near', 'plain', 'far']) { const x = draw(forms[w]).filter((_, i) => i % 3 === 0); assert.ok(x.length && Math.min(...x) > -PLATE - (L.pattern === 'flush' ? .011 : 1e-6), `${L.pattern} ${w}: ${Math.min(...x)}`); }
    if (L.pattern === 'pivot' || L.pattern === 'three') { const s = draw(forms.near), deep = Math.max(...s.filter((_, i) => i % 3 === 0)) + PLATE; assert.ok(deep > .06 && deep < .17, `${L.pattern} ${deep}`); }
  }
  for (const w of ['near', 'plain', 'far']) assert.ok(draw(uncut({d: .381})[w]).every(Number.isFinite));
});

// Eight corners stood for the pane of the large light from 15 m on, and it looked it beside H1502.
test('no pane looks cut with a straight edge: the middle of each chord lies on its circle', () => {
  for (const L of [{pattern: 'pivot', d: .711}, {pattern: 'three', d: .444}, {pattern: 'iron', d: .305}]) {
    const ring = paneOf(L), R = Math.max(...ring.map(p => Math.hypot(...p))), W = Math.max(...ring.map(p => p[0]));
    ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; if (a[0] === b[0] || L.pattern === 'pivot' && Math.abs(Math.abs(a[0] + b[0]) / 2 - W) < 1e-6) return; /* the holder has two straight sides: 00/0348 */ assert.ok(R - Math.hypot((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) < SMOOTH + 1e-4, L.pattern); });
  }
});

test('the gear works: no part passes through another, and each thread keeps its pitch', () => {
  for (const id of NAMES.filter(n => !['side-light-fixed', 'side-window'].includes(n))) {
    const e = props.found.get(id); assert.ok(!e.error, e.error?.stack); const got = props.make(new Ship(), id, {}); assert.ok(!got.error, got.error?.stack);
    const facts = check(e.def.works, {mesh: got.mesh}); for (const part of Object.keys(e.def.works.parts)) assert.ok(facts.some(r => r.what.startsWith(part)), `${id}: ${part} is not checked`);
    assert.ok(facts.some(r => /passes through/.test(r.what + r.says)), id + ': no check of parts against each other'); assert.deepEqual(facts.filter(r => !r.ok).map(b => `${id} ${b.what} ${b.says}`), []);
  }
  assert.ok(Math.abs(LEAD - .0254 / 11) < 1e-9 && TURNS * LEAD < .010);
  const c = sizes('two', .318); assert.ok(Math.abs(2 * c.glass / .318 - .836) < .01, 'glass over hole on the small light of the Big Piece');
  const i = sizes('iron', .343); assert.ok(Math.abs(.343 / 2 / i.flange - .744) < .01, 'hole over flange at Holywood');
});
