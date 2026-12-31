// Makes the froth of a piece of water with the page's own shader (app/flood-foam.wgsl), without the page:
// for tests/fresh-foam.test.js, and by itself for a place in the baked night.
//   node fresh/flood/froth.mjs <pack> <second> x0 x1 y0 y1 z0 z1      says how many flecks there are, where and how strong
import {spawn} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {baked, NONE} from './baked.mjs';

export const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', MOST = 16384;
const app = f => readFileSync(new URL('../app/' + f, import.meta.url), 'utf8');

// Each of `list`: {cells, sides, state, P} as the page holds them, and the eye. Gives for every picture its flecks, twelve numbers each.
export async function films(list, {pictures = 96, from = 100} = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'fresh-foam-')), html = join(dir, 'foam.html'), jobs = join(dir, 'jobs.js'), words = a => [...new Uint32Array(a.buffer ?? a)];
  writeFileSync(jobs, 'window.jobs = ' + JSON.stringify(list.map(({eye = [8, 2, 4], ...q}) => ({eye, ...Object.fromEntries(Object.entries(q).map(([k, v]) => [k, words(v)]))})))); writeFileSync(html, '<!doctype html><title>foam</title><script src="jobs.js"></script>');
  const child = spawn(EDGE, ['--headless=new', '--remote-debugging-pipe', `--user-data-dir=${join(dir, 'p')}`, '--no-first-run', '--disable-extensions', '--disable-sync', '--enable-unsafe-webgpu', 'about:blank'], {stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'], windowsHide: true});
  const asked = new Map(); let n = 0, rest = ''; const ask = (method, params = {}, sessionId) => new Promise((yes, no) => { asked.set(++n, {yes, no}); child.stdio[3].write(JSON.stringify({id: n, method, params, ...(sessionId && {sessionId})}) + '\0'); });
  child.stdio[4].setEncoding('utf8').on('data', d => { const l = (rest + d).split('\0'); rest = l.pop(); for (const t of l) { const m = JSON.parse(t), r = asked.get(m.id); if (r) { asked.delete(m.id); m.error ? r.no(Error(m.error.message)) : r.yes(m.result); } } }); child.once('exit', () => { for (const r of asked.values()) r.no(Error('the browser ended')); });
  try {
    const {targetId} = await ask('Target.createTarget', {url: 'about:blank'}), {sessionId} = await ask('Target.attachToTarget', {targetId, flatten: true}); await ask('Page.navigate', {url: pathToFileURL(html).href}, sessionId);
    for (let i = 0; i < 100; i++) { await new Promise(r => setTimeout(r, 200)); if ((await ask('Runtime.evaluate', {expression: '!!window.jobs'}, sessionId)).result.value) break; }
    const {result, exceptionDetails: bad} = await ask('Runtime.evaluate', {awaitPromise: true, returnByValue: true, expression: `(async () => {
      const g = await navigator.gpu?.requestAdapter(), d = await g?.requestDevice(); if (!d) return null; let wrong = null; d.onuncapturederror = e => { wrong ??= e.error.message; };
      const module = d.createShaderModule({code: ${JSON.stringify(app('flood-step.wgsl') + app('flood-foam.wgsl'))}}), says = (await module.getCompilationInfo()).messages.filter(m => m.type === 'error'); if (says.length) throw Error(says.map(m => m.lineNum + ': ' + m.message).join('\\n'));
      const put = (l, usage) => { const a = new Uint32Array(l), b = d.createBuffer({size: a.byteLength, usage: usage | 8}); d.queue.writeBuffer(b, 0, a); return b; }, pipe = d.createComputePipeline({layout: 'auto', compute: {module, entryPoint: 'fleck'}}), films = [];
      for (const {cells, sides, state, P, eye} of window.jobs) { const pieces = Math.ceil(P[8] / 64);
        const uni = put(P, 64), args = put(Array(16).fill(0), 128 | 4), flecks = put(new Uint32Array(${MOST * 12}), 128 | 4), b1 = d.createBuffer({size: 64, usage: 9}), b2 = d.createBuffer({size: ${MOST * 48}, usage: 9}), group = (i, o) => d.createBindGroup({layout: pipe.getBindGroupLayout(i), entries: Object.entries(o).map(([k, buffer]) => ({binding: +k, resource: {buffer}}))});
        const g0 = group(0, {0: uni, 1: put(cells, 128), 3: put(state, 128), 4: put(sides, 128), 5: put(Array.from({length: pieces}, (_, i) => [i * 64, Math.min(64, P[8] - i * 64)]).flat(), 128), 7: args}), g1 = group(1, {2: flecks}), film = []; films.push(film);
        for (let i = 0; i < ${pictures}; i++) { d.queue.writeBuffer(uni, 48, new Float32Array([...eye, ${from} + i / 24])); d.queue.writeBuffer(args, 0, new Uint32Array(16)); const e = d.createCommandEncoder(), c = e.beginComputePass(); c.setPipeline(pipe); c.setBindGroup(0, g0); c.setBindGroup(1, g1); c.dispatchWorkgroups(pieces); c.end();
          e.copyBufferToBuffer(args, 0, b1, 0, 64); e.copyBufferToBuffer(flecks, 0, b2, 0, ${MOST * 48}); d.queue.submit([e.finish()]); await b1.mapAsync(1); await b2.mapAsync(1); const n = new Uint32Array(b1.getMappedRange())[13], v = new Float32Array(b2.getMappedRange()); film.push(Array.from({length: Math.min(n, ${MOST})}, (_, k) => [...v.subarray(k * 12, k * 12 + 12)].map(q => +q.toFixed(5)))); b1.unmap(); b2.unmap(); } }
      if (wrong) throw Error(wrong); return films; })()`}, sessionId); if (bad) throw Error(bad.exception?.description ?? bad.text); return result.value;
  } finally { await Promise.race([ask('Browser.close').catch(() => {}), new Promise(r => setTimeout(r, 1500))]); if (child.exitCode === null) child.kill(); await new Promise(r => setTimeout(r, 400)); try { rmSync(dir, {recursive: true, force: true}); } catch { /* the system clears it */ } }
}

// A box cut out of the baked night at one second, as the page would hold it.
export function piece(w, T, [x0, x1, y0, y1, z0, z1]) {
  const s = w.at(T), own = [], to = new Map(); for (let c = 0; c < w.n; c++) if (w.x(c) > x0 && w.x(c) < x1 && w.y(c) > y0 && w.y(c) < y1 && w.lo(c) > z0 && w.lo(c) < z1) { to.set(c, own.length); own.push(c); }
  const n = own.length, cells = new Uint32Array(n * 8), sides = new Uint32Array(n * 8).fill(0xffffffff), state = new Float32Array(n * 4), P = new ArrayBuffer(64), p = w.lean(T), move = o => o >= NONE ? o : to.get(o) ?? 0xffffffff;
  own.forEach((c, k) => { cells.set(w.cells.subarray(c * 8, c * 8 + 8), k * 8); state.set([s.X[c], s.D[c], s.VX[c], s.VY[c]], k * 4); for (let z = 0; z < 4; z++) { sides[k * 4 + z] = move(w.sides[c * 4 + z]); sides[(n + k) * 4 + z] = move(w.other[c * 4 + z]); } });
  new Float32Array(P).set([T, w.H.dx, w.H.x0, w.H.y0, p.level, p.trim, p.list, w.H.mid]); new Uint32Array(P).set([n, 1], 8); return {cells, sides, state, P};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [pack, T, ...box] = process.argv.slice(2), b = box.map(Number), w = baked(pack), got = await films([{...piece(w, +T, b), eye: [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2, b[5]]}], {pictures: 1}), l = got[0][0], share = (a, k) => a.length ? a.sort((p, q) => p - q)[Math.floor((a.length - 1) * k)].toFixed(2) : '-';
  console.log(`${l.length} flecks; strength ${share(l.map(f => f[7]), .1)} ${share(l.map(f => f[7]), .5)} ${share(l.map(f => f[7]), .9)}; age ${share(l.map(f => f[8]), .5)}; half breadth ${share(l.map(f => f[3]), .5)}; length ${share(l.map(f => Math.hypot(f[4] - f[0], f[5] - f[1])), .5)}`);
  for (let y = Math.floor(b[3]) - 1; y >= b[2]; y--) console.log(String(y).padStart(4) + Array.from({length: Math.floor(b[1] - b[0])}, (_, i) => String(l.filter(f => Math.floor(f[4] - b[0]) === i && Math.floor(f[5]) === y).length).padStart(4)).join('')); console.log('columns: x from ' + b[0] + ', flecks a square metre');
}
