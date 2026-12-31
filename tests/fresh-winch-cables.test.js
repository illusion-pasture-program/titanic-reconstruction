// The current for the eight winches and the eight cranes: laid by fresh/crew/tools/winch-cables.mjs.
// Until it stands in the shared list there is nothing to ask: run with FRESH_RUNS=<the copy>.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {fileURLToPath} from 'node:url';
const {WINCHES, inShip} = await import('../fresh/ship/winch-places.mjs'), {floor} = await import('../fresh/ship/winches.mjs'), {elAt} = await import('../fresh/ship/props/_winch.mjs'), {cranes} = await import('../fresh/ship/cargo.mjs');

const root = fileURLToPath(new URL('..', import.meta.url)), dir = process.env.FRESH_RUNS ? resolve(root, process.env.FRESH_RUNS) : join(root, 'fresh/crew/runs');
const entries = JSON.parse(readFileSync(join(dir, 'electrical.json'), 'utf8')).entries, byId = new Map(entries.map(e => [e.id, e])), list = v => v == null ? [] : [v].flat(), far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const winches = WINCHES.filter(w => !w.id.startsWith('steam')), motors = entries.filter(e => /^el\/(crane|winch)\//.test(e.id)), skip = motors.length ? false : 'the cables of the winches are not in the list yet';

test('every electric winch and every crane has its motor in the list, sixteen in all', {skip}, () => {
  assert.deepEqual(motors.map(m => m.id).sort(), [...winches.map(w => 'el/winch/' + w.id), ...cranes.map(c => `el/crane/${2 * (c.n - 3) + (c.s < 0 ? 2 : 1)}`)].sort());
});

test('each cable ends where the machine takes it in', {skip}, () => {
  for (const w of winches) { const m = byId.get('el/winch/' + w.id), c = byId.get(list(m.from)[0]), at = inShip(w, elAt(w.prop === 'winch-boat' ? 'boat' : 'cargo', w.with.hand), floor); assert.ok(far(c.path.at(-1), at) < .002, `${w.id}: ${far(c.path.at(-1), at).toFixed(3)} m from its joint`); }
  for (const c of cranes) { const id = `el/crane/${2 * (c.n - 3) + (c.s < 0 ? 2 : 1)}`, e = byId.get(list(byId.get(id).from)[0]).path.at(-1); assert.ok(Math.hypot(e[0] - c.x, e[1] - c.y) < .76, `${id} comes up inside the drum`); }
});

test('from each motor one comes back to the switchboard, each link joined to the next', {skip}, () => {
  for (const m of motors) {
    let e = m, n = 0; const way = [m.id];
    while (e.id !== 'el/board' && !/^el\/(main-)?board/.test(e.id)) {
      const up = byId.get(list(e.from)[0]); assert.ok(up, `${way.join(' < ')}: ${list(e.from)[0]} is not there`); assert.ok(n++ < 12, way.join(' < '));
      if (e.path && e.laid === 'winches' && up.at) { const joints = [up.at, ...Object.values(up.joints ?? {})].filter(Array.isArray); assert.ok(Math.min(...joints.map(j => far(j, e.path[0]))) < .36, `${e.id} does not start at ${up.id}`); }
      way.push(up.id); e = up;
    }
  }
});

test('the boat winches hang on the emergency side as well', {skip}, () => {
  for (const w of winches.filter(w => w.id.startsWith('boat'))) { const box = byId.get(list(byId.get(list(byId.get('el/winch/' + w.id).from)[0]).from)[0]); assert.ok(list(box.from).some(f => f.startsWith('el/em/')), `${box.id} has no emergency cable`); }
});

test('no cable of ours turns in less than six times one lead', {skip}, () => {
  const ours = entries.filter(e => e.laid === 'winches' && e.path && e.strand); assert.ok(ours.length >= 27);
  for (const e of ours) for (const b of list(e.bend)) assert.ok(b >= 6 * e.strand - 1e-3, `${e.id} bends to ${b}, a lead is ${e.strand}`);
});
