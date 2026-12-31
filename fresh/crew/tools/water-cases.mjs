// Small made-up cases for the faults of briefs/water.md. Each takes under a
// minute. Nothing of the ship is read and nothing but the temporary folder written.
// (cases.mjs makes room for `ways` but never writes them, so they are written here.)
//
//   node fresh/crew/tools/water-cases.mjs [name ...]
import {mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const exe = fileURLToPath(new URL('../../flood/target/water.exe', import.meta.url)), DX = .25, NZ = 340, SEA = 0xffffffff;
// `column(x, y)`: stretches of air. `wall(x, y, X, Y)`: null, or [sill, head, clear, door].
function run(name, {nx, ny, column, wall, options, ways = [], gates = []}) {
  const dir = join(tmpdir(), `water-case-${name}-${process.pid}`); mkdirSync(dir, {recursive: true});
  const cells = [], at = [], links = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { at.push(cells.length); for (const [lo, hi] of column((i + .5) * DX, (j + .5) * DX)) cells.push([j * nx + i, lo, hi]); } at.push(cells.length);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) for (const d of [0, 1]) { const I = i + 1 - d, J = j + d; if (I >= nx || J >= ny) continue; const p = j * nx + i, q = J * nx + I, w = wall?.((i + .5) * DX, (j + .5) * DX, (I + .5) * DX, (J + .5) * DX); if (w === null) continue;
    for (let a = at[p]; a < at[p + 1]; a++) for (let b = at[q]; b < at[q + 1]; b++) { const lo = Math.max(cells[a][1], cells[b][1], w?.[0] ?? -99), hi = Math.min(cells[a][2], cells[b][2], w?.[1] ?? 99); if (hi - lo > .05) links.push([a, b, lo, hi, w?.[2] ?? 1, (w?.[3] ?? 0) << 1 | d]); } }
  const n = cells.length, m = links.length, q = ways.length, B = new ArrayBuffer(4 * (8 + 4 * n + 6 * m + 6 * q + nx * NZ + nx * ny)), u = new Uint32Array(B), f = new Float32Array(B);
  u.set([n, m, nx, ny]); f[4] = DX; u[7] = q; let o = 8; const put = (list, k, A) => { list.forEach((v, i) => { A[o + i] = v[k]; }); o += list.length; };
  put(cells, 0, u); put(cells, 1, f); put(cells, 2, f); o += n; put(links, 0, u); put(links, 1, u); put(links, 2, f); put(links, 3, f); put(links, 4, f); put(links, 5, u); [u, u, f, f, f, u].forEach((A, k) => put(ways, k, A));
  writeFileSync(join(dir, 'cells.bin'), new Uint8Array(B)); writeFileSync(join(dir, 'run.txt'), [...Object.entries({mid: 0, level: -50, ...options}).map(([k, v]) => `${k} ${[v].flat().join(' ')}`), ...gates.map(g => 'gate ' + g.join(' '))].join('\n') + '\n');
  execFileSync(exe, [dir], {encoding: 'utf8'}); const b = readFileSync(join(dir, 'last.bin')), log = readFileSync(join(dir, 'log.txt'), 'utf8').split('\n').filter(l => l.startsWith('at')).map(l => l.split(' ').slice(1).map(Number)); rmSync(dir, {recursive: true});
  return {cells, log, depth: cells.map((c, i) => b.readUInt16LE(16 + i * 4) / 2000)};
}
const col = (nx, x, y) => Math.floor(y / DX) * nx + Math.floor(x / DX);
// A tank of 10 x 10 m under a sea 9 m deep, let in through `n` holes of the
// same area in all. The more holes, the smaller each sum in `nflow`.
const tank = n => { const nx = 40, r = run('count' + n, {nx, ny: 40, column: () => [[0, 12]], options: {level: 9, end: 2000, say: 200}, ways: Array.from({length: n}, (_, i) => [SEA, col(nx, .2 + (i % 38) * .25, .2 + Math.floor(i / 38) * .25), .1, .06 / n, 0, i])});
  return r.log.filter((_, i) => i % 2 === 0).map(l => `${l[0].toFixed(0)} s: ${l[5].toFixed(1)} aboard, less counted ${(l[5] - l[6]).toFixed(3)}`).join('\n    '); };
const CASES = {
  count: () => `one hole\n    ${tank(1)}\n  256 holes\n    ${tank(256)}`,
  // A hold that fills from the sea and then only makes good what leaks on into
  // the next: the wound's sum is large by then and each step's share is small.
  tail: () => { const nx = 48, r = run('tail', {nx, ny: 40, column: x => [[0, x > 8 && x < 8.25 ? .01 : 12]], options: {level: 9, end: 2400, say: 240}, ways: [[SEA, col(nx, 4, 5), .1, .5, 0, 0], [col(nx, 7, 5), col(nx, 9, 5), 1, .0014, 0, 1]]}); return r.log.map(l => `${l[0].toFixed(0)} s: ${l[5].toFixed(2)} aboard, ${l[6].toFixed(2)} counted, ${(l[5] - l[6]).toFixed(2)} missing`).join('\n  '); },
  // Several narrow ways out of one cell: each may take .3 of what is in it.
  share: () => { const one = n => { const r = run('share' + n, {nx: 8, ny: 4, column: x => x < .25 ? [[2, 4]] : [[0, 1.9]], options: {end: 20, say: 1, fill: [0, .25, 0, 1, 2.3]}, ways: Array.from({length: n}, (_, i) => [0, 4 + i % 3, 2, .2, 0, i])}), a = r.log[0][5], z = r.log.at(-1)[5]; return `${n} ways: ${a.toFixed(5)} m3 at first, ${z.toFixed(5)} at last`; }; return [1, 3, 4, 6].map(one).join('\n  '); },
  // The same head behind the same opening, .99 m wide: in the plane of a wall,
  // or drawn 1.64 m wide and shut to the same share. Then the leak of a leaf.
  door: () => { const one = (name, wide, clear, door, sill = 0) => { const r = run('door' + name, {nx: 80, ny: 16, column: () => [[0, 4]], wall: (x, y, X) => (x < 10) !== (X < 10) ? (y > 1 && y < 1 + wide ? [sill, 2, clear, door] : null) : undefined, options: {end: 60, say: 10, bays: [0, 10, 20], leaves: door ? 1 : 0, fill: [0, 10, 0, 4, 1.5]}}); return `${name.padEnd(22)} through in 10, 20, 60 s: ${[1, 2, 6].map(k => r.log[k]?.[8]?.toFixed(2)).join(', ')} m3`; };
    return [one('open 1.00 m', 1, 1, 0), one('open 1.75 m', 1.75, 1, 0), one('open, sill .76', 1, 1, 0, .76), one('leaf shut, bursts', 1, 1, 1)].join('\n  '); },
};
const names = process.argv.slice(2); for (const [k, f] of Object.entries(CASES)) if (!names.length || names.includes(k)) console.log(k + '\n  ' + f());
