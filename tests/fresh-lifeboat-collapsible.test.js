// The Engelhardt boats: fresh/ship/props/lifeboat-collapsible.mjs. Her sides are
// raised by their own hinges; no part goes through another on the way.
import test from 'node:test';
import assert from 'node:assert/strict';
import {through} from '../fresh/ship/works.mjs';
import {check, crossings} from '../fresh/ship/works-check.mjs';
import {Ship} from '../fresh/ship/core.mjs';
import {SETTINGS, loadProps} from '../fresh/ship/props.mjs';
import {SIZE, LINES} from '../fresh/ship/props/lifeboat-collapsible.mjs';
import {DRAUGHT} from '../fresh/ship/launch.mjs';

SETTINGS.sheets = 'own'; SETTINGS.mesh = true;
const props = await loadProps({only: ['lifeboat-collapsible']}), made = o => { const m = props.make(new Ship(), 'lifeboat-collapsible', {with: o}); assert.ifError(m.error); return m; };
const open = made({cover: false}), near = made({cover: false, form: 'near'}), W = props.found.get('lifeboat-collapsible').def.works, STEPS = 41;
const ways = Array.from({length: STEPS}, (_, i) => ({d: 'main', x: i / (STEPS - 1), v: W.at(i / (STEPS - 1))}));
// Without what is not there at the time: the oars in the crutches, or those stowed.
const without = ({pos, idx, leaf}, drop) => { const out = [], no = new Set(W.names.map((n, i) => drop(n) ? i + 1 : -1)); for (let i = 0; i < idx.length; i += 3) if (!no.has(leaf[idx[i]])) out.push(idx[i], idx[i + 1], idx[i + 2]); return {pos, idx: out, leaf}; };
const range = (m, name, v) => { const P = W.pose(v), j = W.names.indexOf(name) + 1, lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < m.leaf.length; i++) if (m.leaf[i] === j) through(P[name], m.pos.slice(i * 3, i * 3 + 3)).forEach((q, k) => { lo[k] = Math.min(lo[k], q); hi[k] = Math.max(hi[k], q); }); return {lo, hi}; };
const bad = l => l.filter(c => !c.ok).map(c => c.what + ': ' + c.says).join('\n');

test('she has the size of the order book, and folds low', () => {
  const top = range(open.mesh, 'rail', W.at(1)), low = range(open.mesh, 'rail', W.at(0));
  assert.ok(Math.abs(top.hi[1] - top.lo[1] - SIZE.beam) < .012, `beam ${top.hi[1] - top.lo[1]}`);
  // Amidships: least height of the top of the rail.
  const mid = v => { const P = W.pose(v), j = W.names.indexOf('rail') + 1, {pos, leaf} = open.mesh; let z = 0; for (let i = 0; i < leaf.length; i++) if (leaf[i] === j && Math.abs(pos[i * 3]) < .3 && Math.abs(pos[i * 3 + 1]) > 1.285) z = Math.max(z, through(P.rail, pos.slice(i * 3, i * 3 + 3))[2]); return z; };
  assert.ok(Math.abs(mid(W.at(1)) - SIZE.depth) < .03, `${mid(W.at(1))}`); assert.ok(Math.abs(mid(W.at(0)) - SIZE.folded) < .03, `${mid(W.at(0))}`); assert.ok(low.hi[2] < top.hi[2] - .35);
  const h = range(open.mesh, 'hull', W.rest); assert.ok(Math.abs(h.hi[0] - h.lo[0] - SIZE.long) < .02 && h.hi[1] - h.lo[1] <= SIZE.wide + .03, `${h.hi[0] - h.lo[0]} ${h.hi[1] - h.lo[1]}`);
});

test('every part is driven, and on the way up nothing goes through anything', () => {
  for (const m of [open.mesh, near.mesh]) assert.equal(bad(crossings(W, without(m, n => /^oar/.test(n)), ways)), '');
  const rows = Array.from({length: 25}, (_, i) => ({d: 'row', x: i / 24, v: W.at(i / 24, {drive: 'row'})})); assert.equal(bad(crossings(W, without(open.mesh, n => n === 'stowed'), rows)), '');
  assert.equal(bad(check(W)), '');
});

test('no support ever lets go: knees, hinges and props keep together', () => {
  // The knee is the far end of the leg and the near end of the arm.
  const spots = W.spec.touch.filter(t => /^leg-/.test(t[0]) && /^arm-/.test(t[1])); assert.equal(spots.length, 24);
  for (const {v, x} of ways) { const P = W.pose(v); for (const [leg, arm, , {at}] of spots) { const a = through(P[leg], at), b = through(P[arm], at), d = Math.hypot(...a.map((q, i) => q - b[i])); assert.ok(d < .003, `${leg} at ${x}: ${(d * 1000).toFixed(1)} mm`); } }
});

test('canvas covers the side at every height, and is stretched at the end', () => {
  for (const {v, x} of ways) { const P = W.pose(v); let top = null; for (const n of ['hull', 'canvas-1', 'canvas-2', 'canvas-3', 'canvas-4', 'canvas-5']) { const j = W.names.indexOf(n) + 1, {pos, leaf} = open.mesh, up = P[n].o[2], z = []; if (n !== 'hull') { for (let i = 0; i < leaf.length; i++) if (leaf[i] === j && Math.abs(pos[i * 3]) < .3) z.push(pos[i * 3 + 2] + up); const lo = Math.min(...z), hi = Math.max(...z); if (top !== null) assert.ok(lo < top + .001, `${n} at ${x}: a gap of ${lo - top}`); top = hi; } } assert.ok(top > range(open.mesh, 'rail', v).lo[2] - .001 || x === 0); }
});

test('she carries what floated in her', () => {
  // Volume under water at the draught that launch.mjs uses: boat and the people of D, 44.
  let m3 = 0; const n = 80, k = 40; for (let i = 0; i < n; i++) { const x = ((i + .5) / n - .5) * SIZE.long; for (let j = 0; j < k; j++) m3 += 2 * LINES.inside(x, (j + .5) / k * DRAUGHT.collapsible) * DRAUGHT.collapsible / k * SIZE.long / n; }
  const kg = m3 * 1025; assert.ok(kg > 2700 && kg < 4300, `${kg.toFixed(0)} kg`);
});
