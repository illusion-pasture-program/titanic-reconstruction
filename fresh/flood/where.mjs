// Where the water stands in the last frame of a run: for each compartment and
// deck the volume, the usual level against the keel and the share that is full.
//
//   node fresh/flood/where.mjs [pack] [x0 x1]   with x0 x1: every metre there
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {load, BAYS} from './tight.mjs';

const pack = process.argv[2] ?? 'fresh', s = load(pack), b = readFileSync(fileURLToPath(new URL(`../../public/${pack}/flood/last.bin`, import.meta.url)));
const h = new Float32Array(b.buffer, b.byteOffset, 4), w = new Uint32Array(b.buffer, b.byteOffset + 16, s.n), depth = c => Math.min((w[c] & 65535) / 2000, s.hi[c] - s.lo[c]);
console.log(`at ${(h[0] / 60).toFixed(1)} min, sea ${h[1].toFixed(2)} amidships, trim ${h[2].toFixed(4)}, list ${h[3].toFixed(4)}`);
const [x0, x1] = process.argv.slice(3).map(Number), floors = [-2, 2.4, 5.5, 8.3, 10.6, 13.3, 15.9, 18.6, 21.4, 24.1, 40], names = ['tanks', 'tank top', 'orlop', 'G', 'F', 'E', 'D', 'C', 'B', 'A+'];
const spans = x1 ? Array.from({length: Math.round(x1 - x0)}, (_, i) => [(x0 + i).toFixed(0), x0 + i, x0 + i + 1]) : BAYS;
for (const [name, a, z] of spans) {
  const out = [];
  floors.slice(0, -1).forEach((f, k) => {
    let vol = 0, room = 0, top = []; for (let c = 0; c < s.n; c++) { const x = s.x(c); if (x < a || x >= z || s.sea[c] || s.lo[c] < f || s.lo[c] >= floors[k + 1]) continue; const d = depth(c); room += s.hi[c] - s.lo[c]; vol += d; if (d > .01) top.push(s.lo[c] + d); }
    if (vol > 4) { top.sort((p, q) => p - q); out.push(`${names[k]} ${(vol * .0625).toFixed(0)} m3 ${(100 * vol / room).toFixed(0)}% at ${top[top.length >> 1].toFixed(1)}`); }
  });
  if (out.length) console.log(name.padEnd(14), out.join(' | '));
}
