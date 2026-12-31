// hull-runs.mjs never writes the shared steel list: runs-lock.mjs put does. A copy is free.
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {isLive, turn} from '../fresh/crew/tools/runs-lock.mjs';

const root = resolve(import.meta.dirname, '..'), LIVE = join(root, 'fresh/crew/runs/hull.json');
const env = {...process.env}; delete env.FRESH_RUNS; delete env.FRESH_LOCK_TRIAL;
const run = (...a) => spawnSync(process.execPath, [join(root, 'fresh/crew/tools/hull-runs.mjs'), ...a], {cwd: root, encoding: 'utf8', env});

test('a shared list is known however its path is written, and a copy is not one', () => {
  for (const f of [LIVE, LIVE.toUpperCase(), join(root, 'fresh/crew/tools/../runs/hull.json')]) assert.equal(isLive(f), true, f);
  for (const f of [join(root, 'fresh/out/x/runs/hull.json'), join(tmpdir(), 'hull.json'), join(root, 'fresh/crew/runs/old/hull.json')]) assert.equal(isLive(f), false, f);
});

test('the live list is refused, with the turn or without, and left as it was', () => {
  const before = statSync(LIVE).mtimeMs;
  for (const as of [[], ['--as', turn()?.who ?? 'nobody-of-that-name']]) { const r = run(LIVE, ...as); assert.equal(r.status, 3, r.stderr); assert.match(r.stderr, /^Not written: hull\.json .*FRESH_RUNS=<copy>.* put <copy>\/hull\.json/); assert.equal(r.stderr.trim().split('\n').length, 1); }
  assert.equal(statSync(LIVE).mtimeMs, before);
});

test('a copy in a folder of one\'s own is written at any time', () => {
  const f = join(mkdtempSync(join(tmpdir(), 'hull-runs-')), 'hull.json'), r = run(f); assert.equal(r.status, 0, r.stderr); assert.ok(JSON.parse(readFileSync(f, 'utf8')).runs.filter(r => r.what === 'beam').length > 3000);
});
