// The pattern on the flood water has to run the way the water runs. It used to seem
// to run backwards on the grand staircase: froth went at half the speed of the
// water, and fine detail that ran farther than half its own size from one picture of
// film to the next seemed to go the other way. This runs the shader's own functions on the
// graphics card over water with a known flow and looks which way each size of detail goes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', app = f => readFileSync(new URL('../fresh/app/' + f, import.meta.url), 'utf8');
const fn = (text, name) => { const a = text.indexOf(`fn ${name}(`); assert.ok(a >= 0, name + ' is in the shader'); let d = 0; for (let i = text.indexOf('{', a); ; i++) { if (text[i] === '{') d++; if (text[i] === '}' && !--d) return text.slice(a, i + 1); } };
const line = (text, name) => text.match(new RegExp(`^const ${name} = .*?;`, 'm'))[0];
const NX = 512, NY = 24, STEP = 0.02, N = 256;

// Water on a grid of 25 cm cells. `flow` gives its velocity at p; rows lie along x.
function shader(flow) {
  const scene = app('scene.wgsl'), water = app('flood.wgsl');
  return `
    struct Ask { clock: f32, a: f32, b: f32, c: f32 }; @group(0) @binding(0) var<uniform> A: Ask; @group(0) @binding(1) var<storage, read_write> into: array<vec4f>;
    struct Grid { dx: f32 }; const P = Grid(0.25); const NONE = 0xfffffffeu;
    ${['hash2', 'vnoise', 'fbm'].map(n => fn(scene, n)).join('\n')}
    fn flowAt(p: vec2f) -> vec2f { ${flow} }
    fn middle(c: u32) -> vec2f { return (vec2f(f32(c % ${N}u), f32(c / ${N}u)) + 0.5) * P.dx - 32.0; }
    fn joined(c: u32, z: u32) -> u32 { return array<u32, 4>(c - 1u, c + 1u, c - ${N}u, c + ${N}u)[z]; }
    fn driftOf(c: u32) -> vec4f { return flowAt(middle(c)).xyxy; }
    ${line(water, 'LIFE')} ${line(water, 'SHUTTER')}
    ${['phase', 'weight', 'carried', 'slopes', 'taps', 'spread', 'piece', 'ripple'].map(n => fn(water, n)).join('\n').replaceAll('F.eye.w', 'A.clock').replaceAll('drift[c]', 'driftOf(c)')}
    @compute @workgroup_size(8, 8) fn go(@builtin(global_invocation_id) g: vec3u) {
      let p = vec2f(f32(g.x), f32(g.y) * 8.0) * ${STEP} - vec2f(5.0, 2.0); let q = floor((p + 32.0) / P.dx); let c = u32(q.x) + u32(q.y) * ${N}u;
      // As between the corners of a cell: carried from the middle of the cell with what is over.
      let from0 = carried(c, p - middle(c), flowAt(p), 0u); let from1 = carried(c, p - middle(c), flowAt(p), 1u); let r = ripple(p, from0, from1, A.clock, 1.0, 3.0);
      into[g.x + g.y * ${NX}u] = vec4f(r, 0.0, flowAt(p).x);
    }`;
}
async function page(jobs) {
  const dir = mkdtempSync(join(tmpdir(), 'fresh-flow-')), html = join(dir, 'flow.html'); writeFileSync(html, '<!doctype html><title>flow</title>');
  const child = spawn(EDGE, ['--headless=new', '--remote-debugging-pipe', `--user-data-dir=${join(dir, 'p')}`, '--no-first-run', '--disable-extensions', '--disable-sync', '--enable-unsafe-webgpu', 'about:blank'], {stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'], windowsHide: true});
  const asked = new Map(); let n = 0, rest = ''; const ask = (method, params = {}, sessionId) => new Promise((yes, no) => { asked.set(++n, {yes, no}); child.stdio[3].write(JSON.stringify({id: n, method, params, ...(sessionId && {sessionId})}) + '\0'); });
  child.stdio[4].setEncoding('utf8').on('data', d => { const l = (rest + d).split('\0'); rest = l.pop(); for (const t of l) { const m = JSON.parse(t), r = asked.get(m.id); if (r) { asked.delete(m.id); m.error ? r.no(Error(m.error.message)) : r.yes(m.result); } } }); child.once('exit', () => { for (const r of asked.values()) r.no(Error('the browser ended')); });
  try {
    const {targetId} = await ask('Target.createTarget', {url: 'about:blank'}), {sessionId} = await ask('Target.attachToTarget', {targetId, flatten: true}); await ask('Page.navigate', {url: pathToFileURL(html).href}, sessionId); await new Promise(r => setTimeout(r, 600));
    const {result, exceptionDetails: bad} = await ask('Runtime.evaluate', {awaitPromise: true, returnByValue: true, expression: `(async () => {
      const g = await navigator.gpu?.requestAdapter(), d = await g?.requestDevice(); if (!d) return null; const out = [];
      for (const {code, clocks} of ${JSON.stringify(jobs)}) { const module = d.createShaderModule({code}), info = (await module.getCompilationInfo()).messages.filter(m => m.type === 'error'); if (info.length) throw Error(info.map(m => m.lineNum + ': ' + m.message).join('\\n'));
        const pipe = d.createComputePipeline({layout: 'auto', compute: {module, entryPoint: 'go'}}), size = ${NX * NY * 16}, into = d.createBuffer({size, usage: 132}), back = d.createBuffer({size, usage: 9}), ask = d.createBuffer({size: 16, usage: 72}), bind = d.createBindGroup({layout: pipe.getBindGroupLayout(0), entries: [ask, into].map((buffer, binding) => ({binding, resource: {buffer}}))});
        out.push([]); for (const t of clocks) { d.queue.writeBuffer(ask, 0, new Float32Array([t, 0, 0, 0])); const e = d.createCommandEncoder(), c = e.beginComputePass(); c.setPipeline(pipe); c.setBindGroup(0, bind); c.dispatchWorkgroups(${NX / 8}, ${NY / 8}); c.end(); e.copyBufferToBuffer(into, 0, back, 0, size); d.queue.submit([e.finish()]); await back.mapAsync(1); out.at(-1).push([...new Float32Array(back.getMappedRange())].map(v => +v.toPrecision(6))); back.unmap(); } }
      return out; })()`}, sessionId); if (bad) throw Error(bad.exception?.description ?? bad.text); return result.value;
  } finally { await Promise.race([ask('Browser.close').catch(() => {}), new Promise(r => setTimeout(r, 1500))]); if (child.exitCode === null) child.kill(); await new Promise(r => setTimeout(r, 400)); try { rmSync(dir, {recursive: true, force: true}); } catch { /* the system clears it */ } }
}
// Of all waves between 12 cm and 1.2 m along the stream: how strongly they run ahead and back from one picture
// to the next, taken the shorter way as the eye takes it, and how fast the long ones go.
function runs(pictures, ch) {
  let ahead = 0, back = 0, far = 0, all = 0; const L = NX * STEP;
  for (let i = 0; i < pictures.length; i += 2) for (let y = 0; y < NY; y++) for (let k = Math.ceil(L / 1.2); k <= L / .12; k++) {
    const F = [0, 1].map(j => { let a = 0, b = 0; for (let x = 0; x < NX; x++) { const w = .5 - .5 * Math.cos(2 * Math.PI * x / NX), v = pictures[i + j][(x + y * NX) * 4 + ch] * w, h = 2 * Math.PI * k * x / NX; a += v * Math.cos(h); b -= v * Math.sin(h); } return [a, b]; });
    const re = F[0][0] * F[1][0] + F[0][1] * F[1][1], im = F[0][1] * F[1][0] - F[0][0] * F[1][1], e = Math.hypot(re, im), turn = Math.atan2(im, re) / 2 / Math.PI; if (turn > 0) ahead += e; else back += e; if (k <= L / .6) { far += e * turn * L / k; all += e; }
  }
  return {ahead, back, speed: far / all * 24};
}
test('the pattern on the water runs with the water', {skip: !existsSync(EDGE) && 'no Edge here', timeout: 120000}, async t => {
  const clocks = [100.1, 100.45, 100.9, 101.3, 102.2].flatMap(c => [c, c + 1 / 24]), speeds = [.3, 1, 2.5, 6];
  const jobs = [...speeds.map(v => ({code: shader(`return vec2f(${v.toFixed(1)}, 0.0);`), clocks})),
    // As down a stair: slow, fast and slow again within a metre and a half.
    {code: shader('return vec2f(0.8 + 2.2 * (0.5 + 0.5 * sin(p.x * 4.2)), 0.0);'), clocks}];
  const got = await page(jobs); if (!got) return t.skip('no graphics card here');
  got.forEach((pictures, i) => { const v = speeds[i] ?? 'a stair';
    for (const [ch, what] of [[0, 'ripples']]) { /* the froth: fresh-foam.test.js */ const r = runs(pictures, ch), share = r.back / r.ahead; t.diagnostic(`${what} at ${v}: ${share.toFixed(2)} runs back, speed ${r.speed.toFixed(2)}`);
      assert.ok(share < (i < 4 ? .2 : .3), `${what} at ${v} m/s: ${share.toFixed(2)} of what runs ahead runs back`);
      if (i < 3) assert.ok(Math.abs(r.speed / v - 1) < .3, `${what} at ${v} m/s go ${r.speed.toFixed(2)}`); } });
  // What is drawn on a fall is fixed to the water by the time since the lip, so it can only go down.
  assert.match(app('flood.wgsl'), /since = f\.q\.y - t/);
});
