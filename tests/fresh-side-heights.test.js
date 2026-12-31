// The heights of the windows of A and B in the table against five outside photographs solved
// together (crew/runs/photo-side-heights.json, board #2758), stretch by stretch, within twice their error.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {A_WINDOWS, B_WINDOWS} from '../fresh/ship/side.mjs';

const run = JSON.parse(readFileSync(new URL('../fresh/crew/runs/photo-side-heights.json', import.meta.url), 'utf8'));
const near = (what, have, [want, error]) => assert.ok(Math.abs(have - want) <= 2 * error, `${what}: ${have.toFixed(3)}, photographs ${want} +-${error}`);

test('foot and head of the windows of B stand where five photographs have them, in every stretch', () => {
  for (const [name, [a, b]] of Object.entries(run.stretches)) {
    const row = B_WINDOWS.filter(w => w.x > a && w.x < b), s = run.solved[name]; assert.ok(row.length > 3, name);
    for (const w of row) { near(`${name} ${w.x} foot`, w.sill, s['B foot']); near(`${name} ${w.x} head`, w.sill + w.h, s['B head']); }
  }
});

test('and those of A, where the stretch has them', () => {
  const S = Object.entries(run.solved).filter(([, s]) => s['A foot']); assert.equal(S.length, 2);
  for (const [name, s] of S) { near(`${name} foot`, A_WINDOWS.sill, s['A foot']); near(`${name} head`, A_WINDOWS.sill + A_WINDOWS.h, s['A head']); }
});
