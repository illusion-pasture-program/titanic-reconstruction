// Where the drawn water does not hang together, counted from the baked night with
// the same rules as flood.wgsl and flood-step.wgsl, and held against the frames
// of the solver. Run it before and after a change to the baking or the drawing.
//
//   node fresh/crew/tools/water-surface.mjs [pack] [second ...]
import {closeSync, fstatSync, openSync, readFileSync, readSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {load} from '../../flood/tight.mjs';

const pack = process.argv[2] ?? 'fresh', times = process.argv.slice(3).map(Number), dir = fileURLToPath(new URL(`../../../public/${pack}/flood/`, import.meta.url)); if (!times.length) times.push(3000, 6000, 8400, 9300);
const H = JSON.parse(readFileSync(dir + 'flood.json', 'utf8')), raw = readFileSync(dir + 'flood.bin'), all = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), U = k => new Uint32Array(all, H.at[k][0], H.at[k][1] / 4), F = k => new Float32Array(all, H.at[k][0], H.at[k][1] / 4);
const cells = U('cells'), cf = F('cells'), sides = U('sides'), knots = U('knots'), n = H.count, NONE = 0xfffffffe, WET = .002, STEP = .1, s = load(pack);
// Which solver cell each drawn cell is, and the highest head between two of them.
const key = (i, j, lo) => (i + j * s.nx) * 4000 + Math.round((lo + 3) * 100), solver = new Map(); for (let c = 0; c < s.n; c++) if (!s.sea[c]) solver.set(key(s.col[c] % s.nx, Math.floor(s.col[c] / s.nx), s.lo[c]), c);
const as = new Int32Array(n).fill(-1); let lost = 0; for (let c = 0; c < n; c++) { const ij = cells[c * 8 + 2], v = solver.get(key(ij & 65535, ij >>> 16, cf[c * 8])); if (v === undefined) lost++; else as[c] = v; }
const heads = new Map(); for (let l = 0; l < s.m; l++) { const a = Math.min(s.a[l], s.b[l]), b = Math.max(s.a[l], s.b[l]), k = a * s.n + b; heads.set(k, Math.max(heads.get(k) ?? -9, s.head[l])); }
console.log(`${n} drawn cells, ${lost} not matched to the solver's`);
const fd = openSync(dir + 'frames.bin', 'r'), size = 16 + 4 * s.n, count = Math.floor(fstatSync(fd).size / size), h16 = Buffer.alloc(16), timeOf = k => { readSync(fd, h16, 0, 16, k * size); return h16.readFloatLE(0); };
const pct = (a, b) => (100 * a / Math.max(1, b)).toFixed(1) + '%';
for (const T of times) {
  let lo = 0, hi = count - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (timeOf(m) <= T) lo = m; else hi = m; } const t = timeOf(lo), body = Buffer.alloc(size); readSync(fd, body, 0, size, lo * size); const kept = c => body.readUInt16LE(16 + 4 * c) / 2000;
  const X = new Float32Array(n), D = new Float32Array(n); for (let c = 0; c < n; c++) { let a = cells[c * 8 + 3], b = (c + 1 < n ? cells[c * 8 + 11] : knots.length / 2) - 1; const q = t * 4; X[c] = cf[c * 8]; if (q <= (knots[a * 2] & 65535)) continue; while (b - a > 1) { const m = (a + b) >> 1; if ((knots[m * 2] & 65535) <= q) a = m; else b = m; } const p = knots[a * 2], r = knots[b * 2], w = Math.max(0, Math.min(1, (q - (p & 65535)) / Math.max(1, (r & 65535) - (p & 65535)))); D[c] = ((p >>> 16) + ((r >>> 16) - (p >>> 16)) * w) / 1000; X[c] += D[c]; }
  const sill = (c, z) => cf[c * 8] + ((cells[c * 8 + 4 + z] >>> 16) & 255) * .02;
  const passes = (c, z) => { const o = sides[c * 4 + z]; if (o === 0xffffffff) return false; if (o === NONE) return X[c] > sill(c, z); return Math.max(X[c], D[o] > WET ? X[o] : -99) > sill(c, z) + .002; };
  const joined = (c, z) => { const o = sides[c * 4 + z]; if (o >= NONE || !passes(c, z)) return -1; const g = Math.abs(X[o] - X[c]); return D[o] < WET || (g > STEP && (g > 1.5 || Math.min(X[o], X[c]) < sill(c, z) + .03)) ? -1 : o; };
  const corner = (c, zx, zy) => { const a = joined(c, zx), b = joined(c, zy); let d = -1; if (a >= 0) d = joined(a, zy); if (d < 0 && b >= 0) d = joined(b, zx); let v = X[c], w = 1; for (const o of [a, b, d]) if (o >= 0) { v += X[o]; w++; } return v / w; };
  let wet = 0, tops = 0, full = 0, torn = 0, lids = 0, seams = 0, small = 0, big = 0, bare = 0, dryEdge = 0, off = 0, offMax = 0, rough = 0, smooth = 0, pairs = 0, sunk = 0, seen = 0, falls = 0; const worst = [], where = new Map();
  for (let c = 0; c < n; c++) {
    if (D[c] < WET) continue; wet++; const top = cf[c * 8 + 1], shown = X[c] < top - .004, v = as[c]; const real = v < 0 ? D[c] : kept(v), brim = v >= 0 && real >= s.hi[v] - s.lo[v] - .0005;
    if (brim) { full++; if (shown) torn++; } if (!shown) continue; tops++;
    if (v >= 0 && !brim) { const e = Math.abs(real - D[c]); off += e; offMax = Math.max(offMax, e); seen++; }
    for (let z = 0; z < 4; z++) {
      const o = sides[c * 4 + z]; if (o >= NONE) continue;
      const drop = X[c] - X[o]; if (drop > STEP && X[c] > sill(c, z) + .003 && (drop > 1.5 || D[o] < WET || X[o] < sill(c, z) + .03)) { falls++; const ij = cells[c * 8 + 2], q = `x ${Math.round((H.x0 + (ij & 65535) * H.dx) / 2) * 2} y ${Math.round((H.y0 + (ij >>> 16) * H.dx) / 2) * 2} z ${cf[c * 8].toFixed(0)}`, g = where.get(q) ?? [0, 0]; g[0]++; g[1] = Math.max(g[1], drop); where.set(q, g); }
      if (passes(c, z) && v >= 0 && as[o] >= 0) { const g = heads.get(Math.min(v, as[o]) * s.n + Math.max(v, as[o])); if (g !== undefined && X[c] > g + .01) { lids++; if (worst.length < 4 && X[c] > g + .1) worst.push(c); } }
      const j = joined(c, z); if (j < 0) { if (passes(c, z)) { const step = X[c] - X[o]; if (step > .02 && step <= STEP) { if (D[o] < WET) dryEdge++; else bare++; } } continue; }
      if (X[j] >= cf[j * 8 + 1] - .004) { sunk++; continue; } if (j < c) continue;
      const zy = z < 2 ? [2, 3] : [0, 1], back = z ^ 1; for (const y of zy) { seams++; const g = z < 2 ? Math.abs(corner(c, z, y) - corner(j, back, y)) : Math.abs(corner(c, y, z) - corner(j, y, back)); if (g > .005) small++; if (g > .02) big++; }
      if (v >= 0 && as[j] >= 0) { const e = X[c] - X[j], r = s.lo[v] + real - s.lo[as[j]] - kept(as[j]); rough += e * e; smooth += r * r; pairs++; }
    }
  }
  console.log(`\nat ${t.toFixed(0)} s: ${wet} wet, ${tops} drawn on top`);
  console.log(`  full in the solver ${full}, of them drawn with a surface under the ceiling ${torn} (${pct(torn, full)})`);
  console.log(`  sides where the level stands above the lintel and the surface stops half a cell short: ${lids} (${(lids * .25).toFixed(0)} m)`);
  console.log(`  sides joined to a full cell, whose ceiling pulls the corner down: ${sunk}`);
  console.log(`  corners between two joined cells that do not meet: ${small} of ${seams} by over 5 mm, ${big} by over 20 mm`);
  console.log(`  bare upright edges of 2 to 10 cm: ${bare} beside water, ${dryEdge} beside a dry floor`);
  console.log(`  baked depth off by ${(1000 * off / seen).toFixed(1)} mm on average, ${(1000 * offMax).toFixed(0)} at most; step between neighbours ${(1000 * Math.sqrt(rough / pairs)).toFixed(1)} mm rms drawn, ${(1000 * Math.sqrt(smooth / pairs)).toFixed(1)} in the solver`);
  console.log(`  falls, one strip for each edge: ${falls}; most of them at`, [...where].sort((a, b) => b[1][0] - a[1][0]).slice(0, 6).map(([k, g]) => `${k} (${g[0]}, ${g[1].toFixed(1)} m)`).join('; '));
  if (worst.length) console.log('  lintels to look at:', worst.map(c => { const ij = cells[c * 8 + 2]; return `x ${(H.x0 + ((ij & 65535) + .5) * H.dx).toFixed(1)} y ${(H.y0 + ((ij >>> 16) + .5) * H.dx).toFixed(1)} level ${X[c].toFixed(2)}`; }).join('; '));
}
closeSync(fd);
