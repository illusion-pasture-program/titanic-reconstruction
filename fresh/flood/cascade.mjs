// Is the water worked out column by column, or do whole rooms rise together?
// Reads the kept frames of a run and counts what a room-by-room model cannot
// show: levels that differ between touching columns, water running over an edge
// on to something lower, and wet floors with dry space straight below them.
//
//   node fresh/flood/cascade.mjs [pack] [seconds …]
import {closeSync, fstatSync, openSync, readSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {load} from './tight.mjs';

const pack = process.argv[2] ?? 'fresh', s = load(pack), size = 16 + 4 * s.n, fd = openSync(fileURLToPath(new URL(`../../public/${pack}/flood/frames.bin`, import.meta.url)), 'r');
const frames = Math.floor(fstatSync(fd).size / size), raw = Buffer.alloc(size), WET = .005;
const below = new Int32Array(s.n).fill(-1), seen = new Map();
for (const c of Array.from({length: s.n}, (_, c) => c).sort((a, b) => s.lo[a] - s.lo[b])) { const k = s.x(c).toFixed(3) + ' ' + s.y(c).toFixed(3); below[c] = seen.get(k) ?? -1; seen.set(k, c); }
const asked = process.argv.slice(3).map(Number), times = asked.length ? asked : [600, 1800, 3600, 6000, 8400, 9300, 9540];
for (const want of times) {
  const k = Math.round(want / 5); if (k >= frames) { console.log(`${want} s: not kept`); continue; }
  readSync(fd, raw, 0, size, k * size); const t = raw.readFloatLE(0), depth = c => Math.min((raw.readUInt32LE(16 + 4 * c) & 65535) / 2000, s.hi[c] - s.lo[c]);
  let wet = 0, falls = 0, high = 0, dry = 0, under = 0, slopes = 0, touching = 0; const steps = new Map();
  for (let c = 0; c < s.n; c++) { if (s.sea[c] || depth(c) < WET) continue; wet++; const b = below[c]; if (b >= 0 && !s.sea[b] && s.hi[b] - s.lo[b] > 1.5) { under++; if (depth(b) < WET) dry++; } }
  for (let l = 0; l < s.m; l++) {
    // Not across a door: a shut one holds water up, which is no fall.
    const p = s.a[l], q = s.b[l]; if (s.sea[p] || s.sea[q] || s.door[l] >> 1) continue; const dp = depth(p), dq = depth(q), hp = s.lo[p] + dp, hq = s.lo[q] + dq, [up, d, h, low] = hp > hq ? [p, dp, hp, hq] : [q, dq, hq, hp];
    if (dp > WET && dq > WET && dp < s.hi[p] - s.lo[p] - .01 && dq < s.hi[q] - s.lo[q] - .01) { touching++; if (h - low > .01) slopes++; }
    if (d > WET && h > s.sill[l] + .003 && h - low > .1) { falls++; if (h - low > 1) high++; const key = `${(Math.floor(s.x(up) / 4) * 4)} ${(Math.floor(s.y(up) / 4) * 4)}`, r = steps.get(key) ?? new Set(); r.add(s.lo[up].toFixed(1)); steps.set(key, r); }
  }
  const best = [...steps].sort((a, b) => b[1].size - a[1].size)[0];
  console.log(`${t.toFixed(0)} s: ${wet} wet columns | touching wet pairs whose levels differ by over 1 cm: ${slopes} of ${touching} | edges with water going over: ${falls}, of them ${high} drop over 1 m | wet with space below: ${under}, that space dry: ${dry}` + (best ? ` | most steps at x y ${best[0]}: ${best[1].size} floor heights from ${[...best[1]].map(Number).sort((a, b) => b - a).filter((v, i, a) => !i || i === a.length - 1).join(' to ')} m` : ''));
}
closeSync(fd);
