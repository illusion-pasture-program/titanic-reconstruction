import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {open, post, all, inbox} from '../fresh/crew/board.mjs';

const dir = mkdtempSync(join(tmpdir(), 'board-')), path = join(dir, 'board.db'), tool = resolve('fresh/crew/board.mjs');
const run = (...a) => new Promise(done => { const p = spawn(process.execPath, [tool, ...a], {env: {...process.env, CREW_BOARD: path}}); let out = ''; p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d); p.on('close', code => done({code, out})); });
test.after(() => rmSync(dir, {recursive: true, force: true}));

test('thirty agents writing at once lose nothing, and a reader is not held up', async () => {
  const jobs = Array.from({length: 30}, (_, i) => { const f = join(dir, i + '.json'); writeFileSync(f, JSON.stringify(Array.from({length: 40}, (_, k) => ({who: 'a' + i, kind: 'finding', text: `${i}/${k} "quoted" it's`})))); return run('post', f); });
  const reads = Array.from({length: 6}, () => run('read', '--limit', '5'));
  for (const r of await Promise.all([...jobs, ...reads])) assert.equal(r.code, 0, r.out);
  const db = open(path), l = all(db); assert.equal(l.length, 1200); assert.equal(new Set(l.map(r => r.text)).size, 1200); db.close();
});
test('entries stand; states, claims and routes work', () => {
  const db = open(path), one = e => post(db, [{who: 'a', text: 't', ...e}]);
  const {ids: [q]} = one({kind: 'question', to: 'b'}); assert.equal(all(db, 'id = ?', q)[0].state, 'open');
  one({kind: 'state', re: q, state: 'done'}); assert.equal(all(db, 'id = ?', q)[0].state, 'done');
  assert.throws(() => db.exec(`UPDATE entry SET text = 'x' WHERE id = ${q}`), /never changed/); assert.throws(() => db.exec(`DELETE FROM entry WHERE id = ${q}`), /never removed/);
  one({kind: 'claim', files: ['f.mjs']}); assert.equal(one({who: 'b', kind: 'claim', files: ['f.mjs']}).warn.length, 1);
  one({kind: 'reserve', box: [0, 0, 0, 1, 1, 1]}); assert.equal(one({who: 'b', kind: 'reserve', box: [.5, .5, .5, 2, 2, 2]}).warn.length, 1); assert.equal(one({who: 'b', kind: 'reserve', box: [5, 5, 5, 6, 6, 6]}).warn.length, 0);
  const n = all(db).length; assert.throws(() => post(db, [{who: 'a', kind: 'finding', text: 'good'}, {who: 'a', kind: 'nonsense', text: 'bad'}])); assert.equal(all(db).length, n);
  db.close();
});
test('a post to several reaches each of them, and nobody else', () => {
  const db = open(path);
  post(db, [{who: 'a', kind: 'finding', to: ['stern', 'lead'], text: 'list'}, {who: 'a', kind: 'question', to: 'stern, side', text: 'words'}, {who: 'a', kind: 'finding', to: 'lead', text: 'one'}, {who: 'a', kind: 'answer', to: 'stern', text: 'no answer needed'}]);
  const got = n => inbox(db, n).map(r => r.text).join();
  assert.equal(got('stern'), 'list,words'); assert.equal(got('lead'), 'list,one'); assert.equal(got('side'), 'words'); assert.equal(got('ster'), '');
  db.close();
});
test('all mistakes are named at once, with the right word', () => {
  const db = open(path);
  assert.throws(() => post(db, [{who: 'a', kind: 'note', text: 'x'}, {who: 'a', kind: 'finding', for: 'b', text: 'y'}]), e => /kind must be/.test(e.message) && /use "to", in post 2/.test(e.message));
  db.close();
});
