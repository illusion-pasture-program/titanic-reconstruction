// The shared lists fresh/crew/runs/*.json are written only by `runs-lock.mjs put`, which counts first
// (fresh-lists-count.test.js). Every tool that names the lists takes its writer from runs-lock.mjs, and
// that writer refuses the live ones. Nothing here writes a live list or the real turn: the refusal is
// tried in a folder of its own (FRESH_LOCK_TRIAL).
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const root = resolve(import.meta.dirname, '..'), tools = join(root, 'fresh/crew/tools');
const code = f => readFileSync(join(tools, f), 'utf8').replace(/^\s*\/\/.*$/gm, '');
// How a tool comes to the lists: by their folder, by RUNS_AT, or by the FILE or listAt of a rule.
const NAMES = /crew\/runs\b|\.\.\/runs\/|RUNS_AT|FRESH_RUNS|crew['"], ?['"]runs|\blistAt\b|-rule\.mjs/;
const WRITES = /\b(writeFileSync|writeFile|copyFileSync|copyFile|cpSync|renameSync|rename|appendFileSync|appendFile|createWriteStream|openSync|truncateSync)\b/g;
const OURS = /\{[^}]*\bwriteFileSync\b[^}]*\} (?:from '|= await import\(')\.\/runs-lock\.mjs'/;
// Written to a path given by hand, into the lists by custom: nothing in its text says so.
const BY_HAND = ['bossing-root.mjs'];
// Other means of writing, looked at one by one: none of them reaches a list.
const ELSE = {'electrical-runs.mjs': ['renameSync'] /* its ways, in out/ */};
// Python cannot take the writer. These make the readings of the shell, which hold no runs.
const PYTHON = ['laps-make.py', 'shell-levels.py', 'shell-make.py'];

test('every tool that names the lists writes through runs-lock.mjs, and by nothing else', () => {
  const writers = readdirSync(tools).filter(f => f.endsWith('.mjs') && f !== 'runs-lock.mjs').filter(f => { const s = code(f); return BY_HAND.includes(f) || NAMES.test(s) && s.match(WRITES); });
  for (const f of ['cabins-third.mjs', 'ventilation-runs.mjs', 'stowage-flood.mjs', 'electrical-runs.mjs', 'fixtures.mjs', 'runs-lamps.mjs', 'hull-runs.mjs', 'runs-finish.mjs', 'fire-gear-runs.mjs', 'runs-bridge-gear.mjs', 'runs-ground-tackle.mjs']) assert.ok(writers.includes(f), `${f} is not seen to write`);
  const bad = writers.flatMap(f => { const s = code(f), past = [...new Set(s.match(WRITES))].filter(w => w !== 'writeFileSync' && !ELSE[f]?.includes(w)); return [...OURS.test(s) ? [] : [`${f}: writeFileSync is not that of runs-lock.mjs`], .../\bfs\.writeFileSync/.test(s) ? [`${f}: fs.writeFileSync`] : [], ...past.map(w => `${f}: ${w}`)]; });
  assert.deepEqual(bad, [], 'import {writeFileSync} from \'./runs-lock.mjs\', and nothing else that writes');
  const others = readdirSync(tools).filter(f => /\.(py|ps1|sh|js|cjs)$/.test(f)).filter(f => { const s = readFileSync(join(tools, f), 'utf8'); return NAMES.test(s) && /open\([^)]*['"]w|write_text|Set-Content|Out-File|writeFile/.test(s); });
  assert.deepEqual(others.filter(f => !PYTHON.includes(f)), [], 'a new one that writes past the lock');
});

test('a tool writes no live list, whoever has the turn; with FRESH_RUNS its work goes to the copy', t => {
  const dir = mkdtempSync(join(tmpdir(), 'lists-guard-')), runs = join(dir, 'runs'), copy = join(dir, 'copy'), name = 'cabins-third.json', list = join(runs, name), aside = join(dir, name), script = join(dir, 'write.mjs');
  t.after(() => rmSync(dir, {recursive: true, force: true})); mkdirSync(runs); mkdirSync(copy); const env = {...process.env, FRESH_LOCK_TRIAL: dir}; delete env.FRESH_RUNS;
  writeFileSync(script, `import {writeFileSync} from ${JSON.stringify(pathToFileURL(join(tools, 'runs-lock.mjs')).href)}; writeFileSync(process.argv[2], 'new'); if (process.argv[3] === 'twice') writeFileSync(process.argv[2], 'newer');`);
  const run = (more, ...a) => spawnSync(process.execPath, [script, ...a], {encoding: 'utf8', env: {...env, ...more}}), read = f => readFileSync(f, 'utf8');
  writeFileSync(list, 'old'); writeFileSync(join(dir, 'runs-turn.json'), JSON.stringify({who: 'somebody', why: 'a test', at: 'now'}));
  for (const as of [[], ['--as', 'another'], ['--as', 'somebody']]) { const r = run({}, list, ...as); assert.equal(r.status, 3, r.stderr); assert.match(r.stderr, /^Not written: .*FRESH_RUNS=<copy>.* put /); assert.equal(r.stderr.trim().split('\n').length, 1, 'one line'); assert.equal(read(list), 'old'); }
  assert.equal(run({FRESH_RUNS: runs}, list).status, 3, 'the live folder is no copy'); assert.equal(read(list), 'old');
  assert.equal(run({}, aside).status, 0); assert.equal(read(aside), 'new');
  assert.equal(run({}, join(runs, 'stowage.json')).status, 0); assert.ok(existsSync(join(runs, 'stowage.json'))); // one maker only, and no runs in it
  assert.equal(run({}, join(runs, 'signs-wires.json')).status, 3, 'cables, so they are counted');
  // A tool with the live path in its text.
  writeFileSync(join(copy, name), 'old'); assert.equal(run({FRESH_RUNS: copy}, list, 'twice').status, 0); assert.equal(read(join(copy, name)), 'newer'); assert.equal(read(list), 'old');
  const r = run({FRESH_RUNS: copy}, list); assert.equal(r.status, 3); assert.match(r.stderr, /differs from it already/); assert.equal(read(join(copy, name)), 'newer', 'what was changed on the copy is not undone');
});

test('the lists of the cabins follow FRESH_RUNS', () => {
  const dir = join(tmpdir(), 'no-such-lists');
  for (const k of ['first', 'second', 'third']) {
    const at = pathToFileURL(join(root, `fresh/ship/trades/cabin-${k}-rule.mjs`)).href, r = spawnSync(process.execPath, ['--input-type=module', '-e', `import {FILE} from ${JSON.stringify(at)}; console.log(FILE.href)`], {encoding: 'utf8', cwd: root, env: {...process.env, FRESH_RUNS: dir}});
    assert.equal(r.status, 0, r.stderr); assert.ok(r.stdout.trim().startsWith(pathToFileURL(dir).href + '/cabins-' + k), r.stdout);
  }
});
