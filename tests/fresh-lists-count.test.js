// `put` of runs-lock.mjs lets no write leave the ship worse than it found her: more runs through
// steel, faults, runs through doorways or over stairs, or pairs of runs in one place. All on a
// copy with a turn and a board of its own; the shared lists are only read.
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {pieces} from '../fresh/ship/steel.mjs';
import {open} from '../fresh/crew/board.mjs';

const root = resolve(import.meta.dirname, '..'), dir = join(root, 'fresh/out/runs-guard', `test-${process.pid}`), runs = join(dir, 'runs'), mine = join(dir, 'mine'), board = join(dir, 'board.db'), LIVE = join(root, 'fresh/crew/runs');
const put = (...a) => spawnSync(process.execPath, [join(root, 'fresh/crew/tools/runs-lock.mjs'), 'put', ...a], {cwd: root, encoding: 'utf8', env: {...process.env, FRESH_LOCK_TRIAL: dir, CREW_BOARD: board}});
const text = f => readFileSync(f, 'utf8'), posted = () => { const db = open(board); try { return JSON.stringify(db.prepare('SELECT * FROM entry').all()); } finally { db.close(); } };

test('one bad cable is refused by name, and goes in only with a reason that is on the board', t => {
  t.after(() => rmSync(dir, {recursive: true, force: true})); for (const d of [runs, mine]) mkdirSync(d, {recursive: true});
  for (const f of readdirSync(LIVE)) if (f.endsWith('.json')) copyFileSync(join(LIVE, f), join(runs, f)); writeFileSync(join(dir, 'runs-turn.json'), JSON.stringify({who: 'tester', why: 'a test', at: 'now'}));
  const list = join(runs, 'electrical.json'), next = join(mine, 'electrical.json'), before = text(list), write = add => { const j = JSON.parse(before); (j.entries ?? j.runs ?? j).push(add); writeFileSync(next, JSON.stringify(j)); };
  // A cable fore and aft through the web of one beam, in the middle of its height, joined to nothing.
  const beam = pieces('beam', 150, 151).find(b => b.id.includes('/D/')), [x, , z] = beam.path[0], y = (beam.path[0][1] + beam.path[1][1]) / 2;
  write({id: 'el/test/bad', sys: 'el', what: 'cable', path: [[x - .3, y, z], [x + .3, y, z]], size: .02, bend: 0, hold: {by: 'cleat', every: 1, dir: [0, 0, 1], reach: 1}, from: ['el/board'], fails: ['cut'], status: 'inferred', evidence: 'test', note: 'test'});

  let r = put(next, '--as', 'tester'); assert.equal(r.status, 4, r.stderr); assert.match(r.stderr, /REFUSED/); assert.match(r.stdout, /WORSE +runs through steel[^\n]*: (\d+) before/); assert.ok(r.stdout.includes(`el/test/bad through ${beam.id.replace('steel/', '')}`), r.stdout); assert.equal(text(list), before);
  r = put(next, '--as', 'tester', '--although', 'because'); assert.notEqual(r.status, 0); assert.match(r.stderr, /five at least/); assert.equal(text(list), before);
  r = put(next, '--as', 'another'); assert.equal(r.status, 3); assert.equal(text(list), before);
  r = put(next, '--as', 'tester', '--although', 'the beam gets its hole within the hour'); assert.equal(r.status, 0, r.stderr); assert.equal(text(list), text(next));
  const on = posted(); assert.ok(on.includes('the beam gets its hole within the hour') && on.includes('el/test/bad'), 'the reason and the run are on the board');

  // Now she has the bad one already. The same again is no worse, and goes in without a word.
  const j = JSON.parse(text(next)), row = (j.entries ?? j.runs ?? j).find(e => e.id === 'el/test/bad'); row.note = 'no worse'; writeFileSync(next, JSON.stringify(j));
  r = put(next, '--as', 'tester'); assert.equal(r.status, 0, r.stderr + r.stdout); assert.equal(text(list), text(next)); assert.equal(posted(), on, 'nothing more on the board');
});
