// Is the sliced ship tight where the real one was? For each two neighbouring
// compartments: the lowest height at which water could pass, and where.
//
//   node fresh/flood/tight.mjs [pack] [doors shut: 0 or 1]
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

export function load(pack = 'fresh') {
  const b = readFileSync(fileURLToPath(new URL(`../../public/${pack}/flood/cells.bin`, import.meta.url))), a = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  const u = new Uint32Array(a), f = new Float32Array(a), [n, m, nx, ny] = u, dx = f[4], x0 = f[5], y0 = f[6]; let at = 8;
  const U = k => u.subarray(at, at += k), F = k => f.subarray(at, at += k);
  return {n, m, nx, ny, dx, x0, y0, col: U(n), lo: F(n), hi: F(n), sea: U(n), a: U(m), b: U(m), sill: F(m), head: F(m), clear: F(m), door: U(m),
    x(c) { return x0 + (this.col[c] % nx + .5) * dx; }, y(c) { return y0 + (Math.floor(this.col[c] / nx) + .5) * dx; }};
}
export const BAYS = [['Forepeak', 245.06, 254], ['Hold 1', 231.34, 245.06], ['Hold 2', 215.8, 231.34], ['Hold 3', 200.25, 215.8], ['Boiler room 6', 183.79, 200.25], ['Boiler room 5', 166.42, 183.79], ['Boiler room 4', 149.05, 166.42], ['Boiler room 3', 131.67, 149.05], ['Boiler room 2', 113.39, 131.67], ['Boiler room 1', 102.41, 113.39], ['Engines', 81.38, 102.41], ['Turbine', 65.02, 81.38], ['Dynamos', 44.81, 65.02], ['Tunnel O-N', 28.35, 44.81], ['Tunnel P-O', 10.97, 28.35]];

if (import.meta.filename === process.argv[1]) {
  const s = load(process.argv[2]), shut = process.argv[3] === '1';
  const root = Int32Array.from({length: s.n}, (_, i) => i), find = a => { while (root[a] !== a) a = root[a] = root[root[a]]; return a; };
  const level = new Float32Array(s.m); for (let l = 0; l < s.m; l++) level[l] = Math.max(s.sill[l], s.lo[s.a[l]], s.lo[s.b[l]]);
  const order = Array.from({length: s.m}, (_, i) => i).filter(l => !(shut && s.door[l] >> 1) && !s.sea[s.a[l]] && !s.sea[s.b[l]]).sort((p, q) => level[p] - level[q]);
  // First join what lies low inside each compartment: its largest pool stands for it.
  const low = Int32Array.from({length: s.n}, (_, i) => i), foot = a => { while (low[a] !== a) a = low[a] = low[low[a]]; return a; };
  const bay = c => { const x = s.x(c); return BAYS.findIndex(q => x > q[1] + .3 && x < q[2] - .3); }, size = new Map();
  for (const l of order) { if (level[l] > 5) break; const p = bay(s.a[l]); if (p >= 0 && p === bay(s.b[l])) low[foot(s.b[l])] = foot(s.a[l]); }
  for (let c = 0; c < s.n; c++) if (!s.sea[c] && s.lo[c] < 5) { const r = foot(c); size.set(r, (size.get(r) ?? 0) + s.hi[c] - s.lo[c]); }
  const seat = BAYS.map(([name]) => ({name})), mask = new Int32Array(s.n);
  seat.forEach((t, k) => { let best = 0; for (const [r, v] of size) if (v > best && bay(r) === k) { best = v; t.c = r; } mask[t.c] |= 1 << k; });
  const seen = new Set();
  for (const l of order) {
    const a = find(s.a[l]), b = find(s.b[l]); if (a === b) continue;
    const p = mask[a], q = mask[b];
    for (let i = 0; i < seat.length; i++) for (const j of [i + 1]) if (j < seat.length) if ((p >> i & 1 && q >> j & 1 || q >> i & 1 && p >> j & 1) && !((p >> i & 1) && (p >> j & 1)) && !((q >> i & 1) && (q >> j & 1))) {
      const k = i + ',' + j; if (seen.has(k)) continue;
      seen.add(k); const c = s.a[l];
      console.log(`${seat[i].name} | ${seat[j].name}: ${level[l].toFixed(2)} m at x ${s.x(c).toFixed(1)} y ${s.y(c).toFixed(1)}${s.door[l] >> 1 ? ' (a door)' : ''}`);
    }
    root[b] = a; mask[a] |= mask[b];
  }
  for (let i = 0; i + 1 < seat.length; i++) if (!seen.has(i + ',' + (i + 1))) console.log(`${seat[i].name} | ${seat[i + 1].name}: never`);
}
