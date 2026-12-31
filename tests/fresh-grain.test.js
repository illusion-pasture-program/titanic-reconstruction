// Wood is cut with its grain along the piece. Measured from the triangles, so
// it does not matter who drew the piece or how.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {grain, grained} from '../fresh/crew/grain.mjs';
import {face, framed, pilaster} from '../fresh/ship/joinery.mjs';
import * as second from '../fresh/ship/rooms/second-parts.mjs';

const about = {evidence: 'A test', status: 'inferred'};
const draw = f => { const s = new Ship(); s.part({id: 'try', parent: 'ship', material: 'mahogany', ...about}, f); return grain(s).reduce((t, r) => ({long: t.long + r.long, wrong: t.wrong + r.wrong, wall: t.wall + r.wall, lying: t.lying + r.lying}), {long: 0, wrong: 0, wall: 0, lying: 0}); };

test('the measure sees grain across a board, and leaves a good one alone', () => {
  assert.ok(grained('mahogany') && !grained('brass'));
  const good = draw(g => g.quad([0, 0, 0], [.1, 0, 0], [0, 0, 2])), bad = draw(g => g.quad([0, 0, 0], [.1, 0, 0], [0, 0, 2], {uv: (s, t) => [t, s]}));
  assert.ok(Math.abs(good.long - .2) < 1e-9 && good.wrong === 0);
  assert.ok(Math.abs(bad.wrong - .2) < 1e-9);
  assert.equal(draw(g => g.box([0, 0, 0], [.05, 1.4, .05], {bevel: .005})).wrong, 0);
});

test('uprights, pilasters and the edges of panels follow their length', () => {
  for (const [name, f] of Object.entries({
    upright: g => face(g, 0, 0, .12, 2, .1), wall: g => face(g, 0, 0, 3, 3.7, .1),
    pilaster: g => pilaster(g, 0, .17, .83, 2.84), panel: g => framed(g, 0, 0, .7, 1.8, .1, {field: 'mahogany'}),
  })) { const r = draw(f); assert.ok(r.long + r.wall > .1, name); assert.ok(r.wrong < .06 * r.long + 1e-9, `${name}: ${r.wrong} of ${r.long} m2`); assert.equal(r.lying, 0, name); }
});

test('the makers of the second class lay the grain along the piece', () => {
  const W = second.wallFrame([0, 0], [4, 0], 0, 0, 2.6, {holes: [{a: 1, b: 1.9, lo: 0, hi: 2}]}), m = 'secondOak', at = f => g => second.onIt(g, W, () => { g.mat(m); f(g); });
  for (const [name, f] of Object.entries({
    wall: at(g => second.wallFace(g, W, m)), panel: at(g => second.pan(g, .2, .3, .7, 1.6, {wood: m})), low: at(g => second.pan(g, .2, .3, 1.7, .6, {wood: m})), square: at(g => second.pan(g, .2, .3, 1, 1.1, {wood: m})),
    door: at(g => second.doorway(g, W.holes[0], {wood: m, field: m})), window: at(g => second.reveal(g, {a: 1, b: 2, lo: .8, hi: 2}, .11, m)),
    pilaster: at(g => second.pilaster(g, 1, .15, 0, 2.4, {wood: m})), column: at(g => second.fluted(g, .115, .098, 0, 2.2)), hole: at(g => second.lip(g, [0, 0, 3, 2], 0, .3, m)), rail: at(g => second.run(g, W, second.RAIL, .9)),
  })) { const r = draw(f); assert.ok(r.long + r.wall > .1, `${name}: nothing to measure`); assert.ok(r.wrong < .06 * r.long + 1e-9, `${name}: across on ${r.wrong} of ${r.long} m2`); assert.ok(r.lying < 1e-9, `${name}: ${r.lying} m2 lie down`); }
});

test('the rooms of the second class have their grain along the piece', async () => {
  const s = new Ship(); await assemble(s, {only: ['second']}); let seen = 0;
  const cases = ['sideboard', 'books', 'pianoOak', 'pianoWalnut'].map(n => 'kind/second/' + n), met = new Set();
  for (const r of grain(s)) {
    if (!r.part.startsWith('second-') && !cases.includes(r.part)) continue;
    seen += r.long + r.wall; met.add(r.part);
    assert.ok(r.wrong < .5 || r.wrong < .1 * r.long, `${r.part}, ${r.material}: across on ${r.wrong.toFixed(1)} of ${r.long.toFixed(1)} m2`);
    // The field of a low panel has its grain along it, so a few lie down.
    assert.ok(r.lying < .8 || r.lying < .08 * r.wall, `${r.part}, ${r.material}: ${r.lying.toFixed(1)} of ${r.wall.toFixed(1)} m2 of wall lie on their side`);
  }
  for (const c of cases) assert.ok(met.has(c), `${c} was not measured`);
  assert.ok([...met].some(p => p.endsWith('-edge')), 'no edge of a stair opening was measured');
  assert.ok(seen > 3000, `only ${seen.toFixed(0)} m2 looked at`);
});

test('the smoking room has its grain along the piece', async () => {
  const s = new Ship(); await assemble(s, {only: ['smoking']});
  for (const r of grain(s)) {
    if (r.part === 'smoke/outer-walls') continue; // reveals of openings, drawn by core.mjs: board #1301
    assert.ok(r.wrong < 1.1 || r.wrong < .06 * r.long, `${r.part}, ${r.material}: across on ${r.wrong.toFixed(1)} of ${r.long.toFixed(1)} m2`);
    assert.ok(r.lying < 1.1, `${r.part}, ${r.material}: ${r.lying.toFixed(1)} m2 of wall lie on their side`);
  }
});
