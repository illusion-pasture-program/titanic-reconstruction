// The last hand on the lists of runs (crew/tools/runs-finish.mjs) may be laid on by any keeper at
// any time. So it must leave alone what it has done: drains and fan cables it once laid keep
// their place, for pipes of other lists end on them.
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {cpSync, mkdtempSync, readFileSync, readdirSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {SITES} from '../fresh/ship/trades/hand-doors-sites.mjs';
import {linesOf} from '../fresh/crew/tools/hand-doors.mjs';

const root = fileURLToPath(new URL('../', import.meta.url)), entries = dir => new Map(readdirSync(dir).filter(f => f.endsWith('.json')).flatMap(f => readFileSync(join(dir, f), 'utf8').split('\n').flatMap(l => { const m = /^\s*(?:\{"id":|\{.*?"id":)"([^"]+)"/.exec(l); return m ? [[`${f} ${m[1]}`, l.trim().replace(/,$/, '')]] : []; })));
const finish = dir => { const r = spawnSync(process.execPath, [join(root, 'fresh/crew/tools/runs-finish.mjs')], {cwd: root, env: {...process.env, FRESH_RUNS: dir}, encoding: 'utf8'}); assert.equal(r.status, 0, r.stderr.slice(-800)); };

// The lists as they stand, after one run and after two.
let three; const lists = () => {
  if (three) return three; const dir = mkdtempSync(join(tmpdir(), 'fresh-runs-'));
  try { cpSync(join(root, 'fresh/crew/runs'), dir, {recursive: true}); const live = entries(dir); finish(dir); const once = entries(dir); finish(dir); return three = [live, once, entries(dir)]; } finally { rmSync(dir, {recursive: true, force: true}); }
};

test('a drain that was laid for a tap keeps its place', () => {
  const [live, once] = lists(), at = l => JSON.stringify(JSON.parse(l).at), traps = [...live.keys()].filter(k => /^plumbing-waste\.json waste\/tap\/.*\/trap$/.test(k)); assert.ok(traps.length > 20, `only ${traps.length} traps`);
  assert.deepEqual(traps.filter(k => !once.has(k) || at(once.get(k)) !== at(live.get(k))), []);
});

// They are laid to the height the decks have now. Taken for old ones, 168 of them went .07 m down.
test('the pipes of the fire gear are not hung lower', () => {
  const [live, once] = lists(), low = [], of = [...live].filter(([k, l]) => k.startsWith('plumbing-fresh.json') && JSON.parse(l).laid === 'fire' && JSON.parse(l).path); assert.ok(of.length > 100, `only ${of.length} pipes`);
  for (const [k, l] of of) { const a = JSON.parse(l).path, b = once.has(k) && JSON.parse(once.get(k)).path; if (!b || a.length === b.length && a.some((p, i) => Math.abs(p[2] - b[i][2]) > .04)) low.push(k); }
  assert.deepEqual(low, []);
});

// A rod is a machine part and runs true from its deck plate to the door. It is said by the door
// alone (crew/tools/hand-doors.mjs); an old rule of the last hand set all 20 of them 2 mm higher.
test('rods and deck plates of the hand doors stay on the line of their door', () => {
  const [, once] = lists(), of = SITES.flatMap(s => linesOf(s)); assert.ok(of.length >= 60, `only ${of.length} entries`);
  assert.deepEqual(of.filter(e => { const l = once.get('openings.json ' + e.id), n = l && JSON.parse(l); return !n || ['at', 'path', 'joints'].some(k => JSON.stringify(n[k]) !== JSON.stringify(e[k])); }).map(e => e.id), []);
});

test('a second run of runs-finish changes nothing', () => {
  const [, once, twice] = lists(); assert.ok(once.size > 10000, `only ${once.size} entries read`);
  assert.deepEqual([...new Set([...once.keys(), ...twice.keys()])].filter(k => once.get(k) !== twice.get(k)), []);
});
