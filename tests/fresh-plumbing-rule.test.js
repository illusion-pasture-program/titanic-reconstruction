// The tool that lays the fresh and salt water pipes keeps out of the doors by itself, so that a
// new run of it does not bring back what was mended in crew/runs/plumbing-fresh.json. Until
// 25 December 2026 it saw no wall and no door, and 166 of its pipes went through doorways.
// The tool is really run here, into a file of its own; the list of the ship stays as it is.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {doors, through} from '../fresh/crew/tools/doorways.mjs';

const at = f => fileURLToPath(new URL('../fresh/crew/' + f, import.meta.url)), LIST = at('runs/plumbing-fresh.json');

test('a new run of the tool leads no water pipe through a doorway', () => {
  const dir = mkdtempSync(join(tmpdir(), 'plumbing-')), file = join(dir, 'list.json'), before = readFileSync(LIST, 'utf8');
  try {
    const said = JSON.parse(execFileSync(process.execPath, [at('tools/plumbing-fresh-runs.mjs'), '--to', file], {encoding: 'utf8', maxBuffer: 1e8})), {entries} = JSON.parse(readFileSync(file, 'utf8'));
    assert.deepEqual(through(entries.filter(e => e.path), doors()).map(h => `${h.door}: ${h.run}`), []);
    assert.ok(entries.length > 4000); assert.equal(said.badLinks, 0); assert.equal(said.unreached, 0);
    assert.ok(said.taps.notLaid <= 10, `${said.taps.notLaid} fixtures without water`); assert.ok(said.outsideShell <= 11, `${said.outsideShell} pipes at the plating`);
    assert.equal(readFileSync(LIST, 'utf8'), before, 'the list of the ship was not to be touched');
  } finally { rmSync(dir, {recursive: true, force: true}); }
});
