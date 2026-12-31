// How the page draws each triangle, and which tubes are wires: fresh/passes.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PASS, WIRE, THICK, wayOf, wires, wireByte} from '../fresh/passes.mjs';

const mesh = () => ({pos: [], nrm: [], idx: []});
// A sheet of points in rows, each with its direction.
const sheet = (s, rows) => { const at = s.pos.length / 3, C = rows[0].length; for (const r of rows) for (const [p, n] of r) { s.pos.push(...p); s.nrm.push(...n); } for (let i = 1; i < rows.length; i++) for (let j = 1; j < C; j++) { const a = at + (i - 1) * C + j - 1; s.idx.push(a, a + 1, a + C, a + 1, a + C + 1, a + C); } return Array.from({length: rows.length * C}, (_, i) => at + i); };
const tube = (r, long, n = 8, turn = 1) => [0, long].map(x => Array.from({length: n + 1}, (_, j) => { const a = j / n * 2 * Math.PI * turn, c = Math.cos(a), k = Math.sin(a); return [[x, r * c, r * k], [0, c, k]]; }));

test('a thin round tube is a wire, with its true thickness', () => {
  const s = mesh(), stay = sheet(s, tube(.018, 20)), aerial = sheet(s, tube(.003, 30, 6)), r = wires(s);
  for (const i of stay) assert.ok(Math.abs(r[i] - .018) < 1e-4, `${r[i]}`);
  for (const i of aerial) assert.ok(Math.abs(r[i] - .003) < 1e-4, `${r[i]}`);
});
test('what is thick, short, flat or only rounded at the edge is none', () => {
  const s = mesh(); sheet(s, tube(THICK * 1.3, 20)); sheet(s, tube(.01, .1)); sheet(s, tube(.01, 5, 6, .25));
  sheet(s, [[[[0, 0, 0], [0, 0, 1]], [[0, .02, 0], [0, 0, 1]]], [[[9, 0, 0], [0, 0, 1]], [[9, .02, 0], [0, 0, 1]]]]);
  assert.deepEqual([...wires(s)].filter(Boolean), []);
});
test('points can be left out', () => { const s = mesh(), a = sheet(s, tube(.01, 5)), b = sheet(s, tube(.01, 5)), r = wires(s, i => i >= b[0]); assert.ok(a.every(i => !r[i])); assert.ok(b.every(i => r[i])); });
test('the byte holds the thickness as the page reads it', () => {
  for (const r of [.001, .003, .006, .012, .018, .03]) { const k = wireByte(r) / 127; assert.ok(wireByte(r) < 0 && wireByte(r) >= -127); assert.ok(Math.abs(k * k * THICK - r) < r * .06, `${r} ${k * k * THICK}`); }
  assert.match(readFileSync(new URL('../fresh/app/glass.wgsl', import.meta.url), 'utf8'), new RegExp(`o\\.thin \\* o\\.thin \\* 0${THICK.toString().slice(1)}`.replace(/\./g, '.')));
});
test('every way of drawing has its pipes in the page', () => {
  const page = readFileSync(new URL('../fresh/app/renderer.ts', import.meta.url), 'utf8');
  assert.equal(PASS[WIRE].as, 'wire'); assert.equal(PASS[wayOf({kind: 'flame'})].as, 'flame'); assert.equal(PASS[wayOf({kind: 'coal'})].as, 'coal'); assert.equal(PASS[wayOf({silk: true})].as, 'silk'); assert.equal(wayOf({}), 0);
  for (const {as} of PASS) if (as) for (const name of [as, as + 'Many', as + 'Part']) assert.ok(page.includes(`'${name}'`), name);
});
