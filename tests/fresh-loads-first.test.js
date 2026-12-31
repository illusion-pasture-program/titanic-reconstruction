// Every file of fresh/ship loads when it is the first one asked for. Files that import
// one another in a circle load or fail by the order in which they are asked; this finds
// it, each file in a node of its own.
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {readdirSync} from 'node:fs';

const dir = new URL('../fresh/ship/', import.meta.url), files = readdirSync(dir).filter(f => f.endsWith('.mjs'));
const alone = (file, env) => new Promise(done => {
  const p = spawn(process.execPath, ['--input-type=module', '-e', `await import(${JSON.stringify(new URL(file, dir).href)})`], {stdio: ['ignore', 'ignore', 'pipe'], env: {...process.env, ...env}});
  let err = ''; p.stderr.on('data', d => { err += d; }); p.on('close', code => done(code ? `${file}: ${err.match(/^\w*Error.*$/m)?.[0] ?? 'code ' + code}` : null));
});
async function all(env) {
  const left = [...files], bad = [];
  await Promise.all([0, 1, 2, 3].map(async () => { while (left.length) { const r = await alone(left.shift(), env); if (r) bad.push(r); } }));
  return bad;
}
test('every file of fresh/ship loads when it comes first', async () => { assert.ok(files.length > 50); assert.deepEqual(await all({}), []); });
