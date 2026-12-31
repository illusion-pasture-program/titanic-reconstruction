// What the eye takes for the way of the water. Froth used to be painted only where it is made: it ended at a border
// that stood still, a metre and a half from its fall, and the current seemed to stand or run back. And
// the surface had slits where two cells stand beside one, over and under a tread (the mail room stair, the grand staircase).
//   node --test tests/fresh-water-seen.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {night, SHUT} from '../fresh/flood/baked.mjs';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', step = readFileSync(new URL((process.env.FLOOD_STEP ?? '../fresh/app/flood-step.wgsl'), import.meta.url), 'utf8');
const N = 64, FALL = 24; // cells in a row along x; where water falls in

// Runs the shader's own `froth` over a gutter of 64 cells and gives the froth of each.
async function gutter(way, RUN, deep = 1) {
  const cells = new Uint32Array(N * 8), f = new Float32Array(cells.buffer), sides = new Uint32Array(N * 8).fill(SHUT), state = new Float32Array(N * 4), P = new ArrayBuffer(64);
  for (let i = 0; i < N; i++) {
    f[i * 8 + 1] = 5; cells[i * 8 + 2] = i; cells.fill(255 << 8, i * 8 + 4, i * 8 + 8); if (i) sides[i * 4] = i - 1; if (i < N - 1) sides[i * 4 + 1] = i + 1;
    const above = way > 0 ? i < FALL : i > FALL; state.set([deep + (above ? .5 : 0), deep, way * RUN, 0], i * 4); // as deep above, over a higher floor
  }
  new Float32Array(P).set([0, .25, 0, 0, -9, 0, 0, 0]); new Uint32Array(P).set([N, 1], 8);
  const dir = mkdtempSync(join(tmpdir(), 'fresh-froth-')), html = join(dir, 'froth.html'); writeFileSync(html, '<!doctype html><title>froth</title>');
  const child = spawn(EDGE, ['--headless=new', '--remote-debugging-pipe', `--user-data-dir=${join(dir, 'p')}`, '--no-first-run', '--disable-extensions', '--disable-sync', '--enable-unsafe-webgpu', 'about:blank'], {stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'], windowsHide: true});
  const asked = new Map(); let n = 0, rest = ''; const ask = (method, params = {}, sessionId) => new Promise((yes, no) => { asked.set(++n, {yes, no}); child.stdio[3].write(JSON.stringify({id: n, method, params, ...(sessionId && {sessionId})}) + '\0'); });
  child.stdio[4].setEncoding('utf8').on('data', d => { const l = (rest + d).split('\0'); rest = l.pop(); for (const t of l) { const m = JSON.parse(t), r = asked.get(m.id); if (r) { asked.delete(m.id); m.error ? r.no(Error(m.error.message)) : r.yes(m.result); } } });
  child.once('exit', () => { for (const r of asked.values()) r.no(Error('the browser ended')); });
  try {
    const {targetId} = await ask('Target.createTarget', {url: 'about:blank'}), {sessionId} = await ask('Target.attachToTarget', {targetId, flatten: true}); await ask('Page.navigate', {url: pathToFileURL(html).href}, sessionId); await new Promise(r => setTimeout(r, 600));
    const words = a => JSON.stringify([...new Uint32Array(a.buffer ?? a)]);
    const {result, exceptionDetails: bad} = await ask('Runtime.evaluate', {awaitPromise: true, returnByValue: true, expression: `(async () => {
      const g = await navigator.gpu?.requestAdapter(), d = await g?.requestDevice(); if (!d) return null;
      const module = d.createShaderModule({code: ${JSON.stringify(step)}}), wrong = (await module.getCompilationInfo()).messages.filter(m => m.type === 'error'); if (wrong.length) throw Error(wrong.map(m => m.lineNum + ': ' + m.message).join('\\n'));
      const put = (l, usage) => { const a = new Uint32Array(l), b = d.createBuffer({size: a.byteLength, usage: usage | 8}); d.queue.writeBuffer(b, 0, a); return b; }, foam = put(Array(${N}).fill(0), 132), back = d.createBuffer({size: ${N * 4}, usage: 9});
      const pipe = d.createComputePipeline({layout: 'auto', compute: {module, entryPoint: 'froth'}}), group = (i, o) => d.createBindGroup({layout: pipe.getBindGroupLayout(i), entries: Object.entries(o).map(([k, buffer]) => ({binding: +k, resource: {buffer}}))});
      const e = d.createCommandEncoder(), c = e.beginComputePass(); c.setPipeline(pipe); c.setBindGroup(0, group(0, {0: put(${words(P)}, 64), 1: put(${words(cells)}, 128), 3: put(${words(state)}, 128), 4: put(${words(sides)}, 128), 5: put([0, ${N}], 128)})); c.setBindGroup(1, group(1, {1: foam})); c.dispatchWorkgroups(1); c.end();
      e.copyBufferToBuffer(foam, 0, back, 0, ${N * 4}); d.queue.submit([e.finish()]); await back.mapAsync(1); return [...new Float32Array(back.getMappedRange())]; })()`}, sessionId);
    if (bad) throw Error(bad.exception?.description ?? bad.text); return result.value;
  } finally { await Promise.race([ask('Browser.close').catch(() => {}), new Promise(r => setTimeout(r, 1500))]); if (child.exitCode === null) child.kill(); await new Promise(r => setTimeout(r, 400)); try { rmSync(dir, {recursive: true, force: true}); } catch { /* the system clears it */ } }
}
test('froth rides away with the current and fades, and never goes up the stream', {skip: !existsSync(EDGE) && 'no Edge here', timeout: 120000}, async t => {
  // Slow enough that speed alone whips up nothing; then as over a stair, shallow and fast, where it dies sooner.
  for (const [way, RUN, deep, life] of [[1, .8, 1, 'FROTH'], [-1, .8, 1, 'FROTH'], [1, 2.4, .3, 'TORN']]) {
    const foam = await gutter(way, RUN, deep), own = life === 'TORN' ? RUN * .2 - .18 : 0; if (!foam) return t.skip('no graphics card here');
    const at = m => foam[FALL + way * Math.round(m / .25)], from = at(0); t.diagnostic([0, .5, 1, 1.5, 2, 3].map(m => `${m} m ${at(m).toFixed(2)}`).join(', '));
    assert.ok(from > .5, 'it is made where the water falls in'); for (const m of [-.5, -2]) assert.ok(Math.abs(at(m) - own) < 1e-3, 'above the fall only what speed alone whips up');
    for (let m = .5; m <= 3; m += .25) assert.ok(at(m) <= at(m - .25) + 1e-6, `it only fades on its way, ${m} m`);
    // Its age where it has come to is the way over the speed of the water; a third is left after FROTH seconds.
    const last = +step.match(new RegExp(`^const ${life} = ([\\d.]+);`, 'm'))[1]; for (const m of [.5, 1, 1.5, 2]) { if (at(m) < own + .02) continue; const age = -Math.log(at(m) / from) * last; assert.ok(Math.abs(age - m / RUN) < .25, `${m} m from the fall it is ${age.toFixed(2)} s old, and the water takes ${(m / RUN).toFixed(2)} s`); }
  }
});

// Beside cell 0 stand two: 1 on the tread, dry, and 2 under it, with water as high as in 0. The table names 1.
test('the surface goes on under a tread', () => {
  const n = 3, buf = new ArrayBuffer(4096), at = {}; let end = 0; const put = (k, l) => { at[k] = [end, l * 4]; const o = end; end += l * 4; return [new Uint32Array(buf, o, l), new Float32Array(buf, o, l)]; };
  const [cu, cf] = put('cells', (n + 1) * 8), [su] = put('sides', n * 4), [ku] = put('knots', n * 4), [, pf] = put('pose', 8);
  [[0, 3, 0, .6], [1.1, 3, 1, 0], [0, 1, 1, .6]].forEach(([lo, hi, i, deep], c) => { cf[c * 8] = lo; cf[c * 8 + 1] = hi; cu[c * 8 + 2] = i; cu[c * 8 + 3] = c * 2; for (let k = 0; k < 2; k++) ku[(c * 2 + k) * 2] = (k ? 400 : 0) | Math.round(deep * 1000) << 16; }); cu[n * 8 + 3] = n * 2;
  cu[0 * 8 + 4 + 1] = Math.round(1.1 / .02) << 16; su.fill(SHUT); su[1] = 1; su[1 * 4] = 0; su[2 * 4] = 0; pf.set([0, -9, 0, 0, 100, -9, 0, 0]);
  const s = night({at, count: n, x0: 0, y0: 0, dx: .25, mid: 0, end: 100}, buf).at(50);
  assert.equal(s.joined(0, 1), 2, 'the water under the tread is found'); assert.equal(s.joined(2, 0), 0, 'and finds it back');
  const height = c => { const l = s.round(c, c ? 0 : 1, 2); return l.reduce((t, o) => t + s.X[o], 0) / l.length; }; assert.equal(height(0), height(2), 'both sides agree on the height between them');
});
test('the check and the page choose the neighbour alike', () => {
  const draw = readFileSync(new URL('../fresh/app/flood.wgsl', import.meta.url), 'utf8'), body = t => t.match(/fn by\(c: u32, z: u32\) -> By \{[\s\S]*?\n\}/)[0].replaceAll('0xfffffffeu', 'NONE').replace(/\s+/g, ' ');
  assert.equal(body(draw), body(step));
});
