// The pictures that hang in the ship: each is on its sheet, listed with its evidence, and kept in shape.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {AT, hang, matOf, onSheet} from '../fresh/ship/pictures.mjs';
import {MATERIALS} from '../fresh/ship/palette/art.mjs';

const root = new URL('../fresh/', import.meta.url), list = JSON.parse(readFileSync(new URL('crew/art.json', root), 'utf8')).pictures;

test('every picture on a sheet is listed with evidence, guess and original, and has a material of that sheet', () => {
  for (const [name, a] of Object.entries(AT)) {
    const p = list.find(p => p.id === name); assert.ok(p, `${name} is not in crew/art.json`);
    for (const k of ['place', 'known', 'inferred', 'source', 'conversation']) assert.ok(p[k], `${name}: ${k}`);
    assert.ok(['none', 'some', 'all'].includes(p.guess), name);
    assert.ok(existsSync(new URL(`textures/art/${p.file}.png`, root)), `${name}: no original`);
    assert.equal(MATERIALS[matOf(name)]?.tex, a.sheet, name);
  }
});

test('no picture is stretched, and none lies over another on its sheet', () => {
  const all = Object.entries(AT);
  for (const [name, {u, v, w, h}] of all) assert.ok(Math.abs((u[1] - u[0]) / (v[1] - v[0]) / (w / h) - 1) < .02, name);
  for (const [i, [n, a]] of all.entries()) for (const [m, b] of all.slice(i + 1)) if (a.sheet === b.sheet) assert.ok(a.u[1] <= b.u[0] || b.u[1] <= a.u[0] || a.v[1] <= b.v[0] || b.v[1] <= a.v[0], `${n} and ${m}`);
  const g = {mat() {}, quad() {}}; assert.throws(() => hang(g, 'plymouth', [0, 0, 0], [1, 0, 0], [0, 0, 1]), /out of shape/);
});

test('a picture hangs upright, its left at the left of who looks at it', () => {
  let uv; hang({mat() {}, quad: (o, a, b, q) => { uv = q.uv; }}, 'tapestry', [0, 0, 0], [-2.24, 0, 0], [0, 0, 1.36]);
  assert.deepEqual(uv(0, 0), onSheet('tapestry', 0, 0)); assert.ok(uv(2.24, 0)[0] > uv(0, 0)[0] && uv(0, 1.36)[1] > uv(0, 0)[1]);
});
