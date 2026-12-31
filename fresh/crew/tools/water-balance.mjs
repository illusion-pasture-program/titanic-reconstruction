// Where do the 25 m3 come from? The solver adds up what each wound lets in, in
// 32-bit floats: `nflow` in water.cu, `seep`. This works out the same sums from
// the depths kept in frames.bin, once in floats and once exactly, and sets the
// difference beside "aboard less counted in" of log.txt.
//
//   node fresh/crew/tools/water-balance.mjs [pack] [last second]
import {closeSync, fstatSync, openSync, readFileSync, readSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const pack = process.argv[2] ?? 'fresh', stop = +(process.argv[3] ?? 7800), dir = fileURLToPath(new URL(`../../../public/${pack}/flood/`, import.meta.url));
const b = readFileSync(dir + 'cells.bin'), a = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), u = new Uint32Array(a), f = new Float32Array(a), [n, m, nx, ny] = u, dx = f[4], x0 = f[5], y0 = f[6], q = u[7];
const N = 8 + 4 * n + 6 * m, WAVE = 40, G = 9.81, MID = 129.54, A = dx * dx, UNIT = 2 ** -26, DT = .55 * dx / (1.4142 * WAVE);
const names = JSON.parse(readFileSync(dir + 'plan.json', 'utf8')).pipes, kinds = [], kindOf = i => { const w = names[u[N + 5 * q + i]] ?? '?'; return w.startsWith('wound') ? w : w.startsWith('side light') ? 'lights ' + (w.match(/light ([A-Z])/)?.[1] ?? (f[N + 2 * q + i] > 20 ? 'C' : f[N + 2 * q + i] > 16.5 ? 'D or E' : 'E')) : w; };
const ways = []; for (let i = 0; i < q; i++) if (u[N + i] === 0xffffffff) { const c = u[N + q + i]; ways.push({c, kind: kindOf(i),z: f[N + 2 * q + i], area: f[N + 3 * q + i], lo: f[8 + n + c], hi: f[8 + 2 * n + c], x: x0 + (u[8 + c] % nx + .5) * dx, y: y0 + (Math.floor(u[8 + c] / nx) + .5) * dx, sum: 0, exact: 0, lost: 0}); }
const log = readFileSync(dir + 'log.txt', 'utf8').split('\n').filter(l => l.startsWith('at ')).map(l => l.split(' ').slice(1).map(Number));
const fd = openSync(dir + 'frames.bin', 'r'), size = 16 + 4 * n, frames = Math.floor(fstatSync(fd).size / size), head = Buffer.alloc(16), one = Buffer.alloc(4);
const at = k => { readSync(fd, head, 0, 16, k * size); const [t, level, sx, sy] = [0, 4, 8, 12].map(o => head.readFloatLE(o)); return {t, flow: ways.map(w => {
  readSync(fd, one, 0, 4, k * size + 16 + 4 * w.c); const kept = one.readUInt16LE(0) / 2000, H = w.hi - w.lo, lean = sx * (w.x - MID) + sy * w.y;
  const flow = d => { const top = (d <= H ? w.lo + d : w.hi + (d - H) * WAVE * WAVE / (G * H)) - lean, z = w.z - lean, fall = level - Math.max(top, z); if (fall <= 1e-4) return 0;
    const soft = d > H ? G * H / (WAVE * WAVE) : 1; return Math.min(.62 * w.area * Math.sqrt(2 * G * fall) * DT, .2 * fall * A * soft); };
  // A frame is kept just after `seep` has put this step's water in, and in a
  // full cell that alone presses hard. Find the depth `seep` itself saw.
  let lo = 0, hi = flow(0); for (let j = 0; j < 30; j++) { const v = (lo + hi) / 2; if (flow(Math.max(0, kept - v / A)) > v) lo = v; else hi = v; } return lo; })}; };
let was = at(0), next = 1; console.log(`${ways.length} ways from the sea; step ${(DT * 1000).toFixed(3)} ms`);
for (let k = 1; k < frames && was.t < stop; k++) {
  const now = at(k), steps = Math.round((now.t - was.t) / DT);
  ways.forEach((w, i) => { const p = was.flow[i], g = now.flow[i]; if (!p && !g) return; let s = w.sum, e = 0; for (let j = 0; j < steps; j++) { const v = Math.round((p + (g - p) * j / steps) / A / UNIT) * UNIT * A; s = Math.fround(s + v); e += v; } w.sum = s; w.exact += e; });
  while (next < log.length && log[next][0] <= now.t) { const l = log[next++]; if (Math.round(l[0] / 60) % 5 === 0) { const r = {}; for (const w of ways) r[w.kind] = (r[w.kind] ?? 0) + w.exact; kinds.push([Math.round(l[0] / 60), r]); const S =ways.reduce((v, w) => v + w.sum, 0), E = ways.reduce((v, w) => v + w.exact, 0); console.log(`${(l[0] / 60).toFixed(0).padStart(4)} min  aboard ${l[5].toFixed(1)}  solver: aboard - counted ${(l[5] - l[6]).toFixed(2)}   here: exact ${E.toFixed(1)}, exact - float ${(E - S).toFixed(2)}`); } }
  was = now;
}
closeSync(fd);
console.log('what each kind let in, m3, by this minute:'); for (const [t, r] of kinds) console.log(`  ${t} min  ${Object.entries(r).map(([k, v]) => `${k} ${v.toFixed(0)}`).join('  ')}`);
console.log('the ways that lose most:'); for (const w of [...ways].sort((p, r) => Math.abs(r.exact - r.sum) - Math.abs(p.exact - p.sum)).slice(0, 8)) console.log(`  x ${w.x.toFixed(1)} y ${w.y.toFixed(1)} z ${w.z}: exact ${w.exact.toFixed(2)}, float ${w.sum.toFixed(2)}`);
