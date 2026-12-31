// Cases whose answer is known, run through the same solver as the ship.
//
//   node fresh/flood/cases.mjs
import {mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const exe = fileURLToPath(new URL('./target/water.exe', import.meta.url));
// `column(x, y)` gives the stretches of air over a point, `wall(x0, y0, x1, y1)`
// the opening of a step between two points: null, or [sill, head, clear].
export function run(name, {nx, ny, dx, column, wall, options, ways = []}) {
  const dir = join(tmpdir(), 'flood-case-' + name + '-' + process.pid); mkdirSync(dir, {recursive: true});
  const cells = [], at = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { at.push(cells.length); for (const [lo, hi] of column((i + .5) * dx, (j + .5) * dx)) cells.push([j * nx + i, lo, hi]); } at.push(cells.length);
  const links = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) for (const d of [0, 1]) { const I = i + 1 - d, J = j + d; if (I >= nx || J >= ny) continue; const p = j * nx + i, q = J * nx + I, w = wall ? wall((i + .5) * dx, (j + .5) * dx, (I + .5) * dx, (J + .5) * dx) : undefined; if (w === null) continue;
    for (let a = at[p]; a < at[p + 1]; a++) for (let b = at[q]; b < at[q + 1]; b++) { const lo = Math.max(cells[a][1], cells[b][1], w?.[0] ?? -99), hi = Math.min(cells[a][2], cells[b][2], w?.[1] ?? 99); if (hi - lo > .05) links.push([a, b, lo, hi, w?.[2] ?? 1, d]); } }
  const n = cells.length, m = links.length, q = ways.length, B = new ArrayBuffer(4 * (8 + 4 * n + 6 * m + 6 * q + nx * 340 + nx * ny)), u = new Uint32Array(B), f = new Float32Array(B);
  u.set([n, m, nx, ny]); f[4] = dx; u[7] = q; let o = 8; const put = (list, k, A) => { list.forEach((v, i) => { A[o + i] = typeof k === 'function' ? k(v) : v[k]; }); o += list.length; };
  put(cells, 0, u); put(cells, 1, f); put(cells, 2, f); put(cells, () => 0, u); put(links, 0, u); put(links, 1, u); put(links, 2, f); put(links, 3, f); put(links, 4, f); put(links, 5, u);
  writeFileSync(join(dir, 'cells.bin'), new Uint8Array(B)); writeFileSync(join(dir, 'run.txt'), Object.entries({mid: 0, level: -50, ...options}).map(([k, v]) => `${k} ${[v].flat().join(' ')}`).join('\n') + '\n');
  execFileSync(exe, [dir], {encoding: 'utf8'}); const b = readFileSync(join(dir, 'last.bin')), log = readFileSync(join(dir, 'log.txt'), 'utf8').split('\n').filter(l => l.startsWith('at')).map(l => l.split(' ').slice(1).map(Number)); rmSync(dir, {recursive: true});
  return {depth: cells.map((c, i) => b.readUInt16LE(16 + i * 4) / 2000), vx: cells.map((c, i) => b.readInt8(18 + i * 4) * .06), cells, log};
}
const g = 9.81, near = (a, b, e) => Math.abs(a - b) <= e;

export const CASES = {
  // Water at rest over steps and slopes stays at rest.
  still() {
    const bed = (x, y) => .4 * Math.sin(x) + (x > 6 ? .5 : 0) + .1 * y, r = run('still', {nx: 48, ny: 24, dx: .25, column: (x, y) => [[bed(x, y), 6]], options: {end: 60, fill: [0, 99, 0, 99, 1.5]}});
    const off = Math.max(...r.cells.map((c, i) => Math.abs(Math.max(c[1], c[1] + r.depth[i]) - Math.max(1.5, c[1])))), v = Math.max(...r.vx.map(Math.abs));
    return {ok: off < .002 && v < .07, says: `level off by ${(off * 1000).toFixed(1)} mm, speed ${v.toFixed(2)}`};
  },
  // A dam goes at once, onto a wet floor: Stoker's exact solution.
  dam() {
    const h1 = 2, h0 = .3, T = 5, r = run('dam', {nx: 400, ny: 4, dx: .25, column: () => [[0, 9]], options: {end: T, rough: 0, fill: [0, 50, 0, 9, h1, 50, 100, 0, 9, h0]}});
    let a = h0, b = h1; const c1 = Math.sqrt(g * h1), um = h => 2 * (c1 - Math.sqrt(g * h)), sh = h => (h - h0) * Math.sqrt(g * (h + h0) / (2 * h * h0)); for (let k = 0; k < 60; k++) { const h = (a + b) / 2; um(h) > sh(h) ? a = h : b = h; }
    const hm = (a + b) / 2, u = um(hm), front = 50 + T * u * hm / (hm - h0), exact = x => { const s = (x - 50) / T; return s < -c1 ? h1 : s < u - Math.sqrt(g * hm) ? (2 * c1 - s) ** 2 / (9 * g) : x < front ? hm : h0; };
    const row = r.depth.slice(0, 400), err = row.reduce((s, h, i) => s + Math.abs(h - exact((i + .5) * .25)), 0) / 400, mid = row[Math.round((front - 4) / .25)], at = (row.findLastIndex(h => h > (hm + h0) / 2) + 1) * .25;
    return {ok: err < .03 && near(mid, hm, .03) && near(at, front, 1), says: `mean error ${(err * 1000).toFixed(0)} mm; behind the front ${mid.toFixed(3)} m, exact ${hm.toFixed(3)}; front at ${at.toFixed(1)} m, exact ${front.toFixed(1)}`};
  },
  // A dry floor: Ritter. The tip is held back by the film, so only the body counts.
  dry() {
    const T = 5, r = run('dry', {nx: 400, ny: 4, dx: .25, column: () => [[0, 9]], options: {end: T, rough: 0, fill: [0, 50, 0, 9, 2]}}), c = Math.sqrt(2 * g), exact = x => { const s = (x - 50) / T; return s < -c ? 2 : s < 2 * c ? (2 * c - s) ** 2 / (9 * g) : 0; };
    const err = r.depth.slice(0, 400).reduce((s, h, i) => s + Math.abs(h - exact((i + .5) * .25)), 0) / 400; return {ok: err < .03, says: `mean error ${(err * 1000).toFixed(0)} mm`};
  },
  // Over a long sill into a pit: about 1.7 h^1.5 to each metre.
  sill() {
    const r = run('sill', {nx: 160, ny: 4, dx: .25, column: x => [[x < 30 ? 0 : x < 33 ? 1 : -8, 9]], options: {end: 90, rough: .01, say: 1, bays: [0, 30, 33, 40], fill: [0, 30, 0, 9, 1.6]}});
    // Over many swings of the tank, so that its sloshing averages out.
    const some = r.log.filter(l => l[0] > 20 && l[0] < 80), p = some[0], q = some.at(-1), flow = (q[9] - p[9]) / (q[0] - p[0]), want = some.reduce((s, l) => s + 1.705 * (l[7] / 30 - 1) ** 1.5, 0) / some.length;
    return {ok: near(flow / want, 1, .15), says: `${flow.toFixed(4)} m2/s, handbook ${want.toFixed(4)}; head ${(p[7] / 30 - 1).toFixed(3)} to ${(q[7] / 30 - 1).toFixed(3)} m`};
  },
  // Two tanks joined only by a full pipe under the floor come level.
  pipe() {
    const r = run('pipe', {nx: 60, ny: 8, dx: .25, column: x => x > 5 && x < 10 ? [[0, .5]] : [[0, 9]], options: {end: 240, say: 1, bays: [0, 5, 10, 15], fill: [0, 5, 0, 9, 4, 5, 15, 0, 9, .5]}});
    const e = r.log.at(-1), a = e[7] / 10, b = e[9] / 10; return {ok: near(a, b, .05) && near(a, 2.25, .08), says: `${a.toFixed(2)} m and ${b.toFixed(2)} m, should be 2.25`};
  },
  // A flooded deck with a well in it, a dry one below: all of it comes down.
  well() {
    const hole = (x, y) => x > 4 && x < 6 && y > 1.5 && y < 3.5, r = run('well', {nx: 40, ny: 20, dx: .25, column: (x, y) => hole(x, y) ? [[0, 6]] : [[0, 2.8], [3, 6]], options: {end: 90, rough: .012, say: 5, fill: [0, 3, 0, 9, 4]}});
    // `fill` reaches both decks; take what each held at the start.
    const up = r.cells.reduce((s, c, i) => s + (c[1] > 2.5 ? r.depth[i] : 0), 0) / 16, low = r.cells.filter(c => c[1] < 1).length, first = r.log[0], last = r.log.at(-1);
    return {ok: up < .35 && first[5] === last[5], says: `${up.toFixed(2)} m3 left above of ${(3 * 5 * 1).toFixed(0)}; ${first[5]} m3 before, ${last[5]} after`, low};
  },
};
if (import.meta.filename === process.argv[1]) for (const [k, f] of Object.entries(CASES)) { const r = f(); console.log(r.ok ? 'ok  ' : 'BAD ', k.padEnd(6), r.says); }
