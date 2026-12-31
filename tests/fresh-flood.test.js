// The baked night: is water kept, does history come out, does the baked file
// say what the solver said? Needs a finished run: see fresh/flood/README.md.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {closeSync, existsSync, openSync, readFileSync, readSync, statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const dir = fileURLToPath(new URL(`../public/${process.env.PACK ?? 'fresh-draft'}/flood/`, import.meta.url)), skip = existsSync(dir + 'flood.json') ? false : 'no baked night';
const lines = skip ? [] : readFileSync(dir + 'log.txt', 'utf8').split('\n').map(l => l.split(' '));
const at = lines.filter(l => l[0] === 'at').map(l => l.slice(1).map(Number)), MID = 129.54;
const sea = (l, x) => l[2] + l[3] * (x - MID), when = f => at.find(f)?.[0] / 60;
const between = (v, a, b, what) => assert.ok(v >= a && v <= b, `${what}: ${v?.toFixed?.(1)} min, wanted ${a} to ${b}`);

test('no water is made or lost', {skip}, () => {
  // Until the well deck is under, all of it came through wounds and side lights.
  // The low side goes first: the well deck reaches 13 m out from the middle.
  const early = at.filter(l => sea(l, 212) + Math.abs(l[4]) * 13 < 20.6); assert.ok(early.length > 20); for (const l of early) assert.ok(Math.abs(l[5] - l[6]) < 2 + l[5] * .002, `at ${l[0]} s aboard ${l[5]}, came in ${l[6]}`);
});
test('the night goes as it was told', {skip}, () => {
  const bay = i => 7 + i; // aft to forward: 9 No. 5, 10 No. 6, 8 No. 4
  between(+lines.find(l => l[0] === 'coal')[1] / 60, 50, 70, 'coal door of No. 5, about an hour');
  between(when(l => l[bay(8)] > 5), 80, 125, 'water in No. 4, about 100 min');
  between(when(l => sea(l, 209) > 29.2), 145, 159, 'bridge under, about 02:15');
  const lists = at.map(l => l[4]); assert.ok(Math.min(...at.filter(l => l[0] < 900).map(l => l[4])) < 0, 'first a list to starboard');
  assert.ok(lists.at(-3) > .05, 'later a list to port');
});
test('the baked file agrees with the solver', {skip}, () => {
  const h = JSON.parse(readFileSync(dir + 'flood.json', 'utf8')), b = readFileSync(dir + 'flood.bin'), a = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), u = new Uint32Array(a), f = new Float32Array(a), C = h.at.cells[0] / 4, K = h.at.knots[0] / 4;
  const c = readFileSync(dir + 'cells.bin'), cu = new Uint32Array(c.buffer, c.byteOffset, 8), n = cu[0], col = new Uint32Array(c.buffer, c.byteOffset + 32, n), lo = new Float32Array(c.buffer, c.byteOffset + 32 + 4 * n, n), hi = new Float32Array(c.buffer, c.byteOffset + 32 + 8 * n, n), nx = cu[2];
  const where = new Map(); for (let k = 0; k < n; k++) where.set(col[k] + ' ' + lo[k].toFixed(4), k);
  const size = 16 + 4 * n, frames = statSync(dir + 'frames.bin').size / size, fd = openSync(dir + 'frames.bin', 'r'), raw = Buffer.alloc(size); let worst = 0, off = 0, seen = 0;
  for (const k of [100, 700, 1300, frames - 60].map(k => Math.min(Math.floor(k), frames - 1))) {
    readSync(fd, raw, 0, size, k * size); const t = raw.readFloatLE(0) * 4;
    for (let i = 0; i < h.count; i += 97) {
      const o = C + i * 8, at = u[o + 2], q = where.get((at >>> 16) * nx + (at & 65535) + ' ' + f[o].toFixed(4)); if (q === undefined) continue;
      let p = u[o + 3], z = u[o + 11] - 1, v = 0; if (t > (u[K + p * 2] & 65535)) { while (z - p > 1) { const m = (p + z) >> 1; if ((u[K + m * 2] & 65535) <= t) p = m; else z = m; } const s = Math.min(1, (t - (u[K + p * 2] & 65535)) / Math.max(1, (u[K + z * 2] & 65535) - (u[K + p * 2] & 65535))); v = ((u[K + p * 2] >>> 16) * (1 - s) + (u[K + z * 2] >>> 16) * s) / 1000; }
      const want = Math.min((raw.readUInt32LE(16 + q * 4) & 65535) / 2000, hi[q] - lo[q] + .004), e = Math.abs(v - want); worst = Math.max(worst, e); if (e > .06) off++; seen++;
    }
  }
  closeSync(fd); assert.ok(seen > 5000); assert.ok(off / seen < .005, `${off} of ${seen} cells off by over 6 cm, worst ${worst.toFixed(3)} m`);
});
