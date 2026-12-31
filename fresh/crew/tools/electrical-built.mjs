// What the built ship holds, as small boxes of .1 x .1 x .05 m, so that cables
// can be laid round it. Five sets of bits: solid things, sheets that face x, y
// or z, and uptakes. A cable may go square through a light sheet, not along
// inside it, and never through an uptake.
// Kept in fresh/out/electrical-built.bin until the ship is built again.
//   node --max-old-space-size=12000 fresh/crew/tools/electrical-built.mjs
import {existsSync, mkdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

export const GX = {x0: -12, y0: -16, z0: 0, nx: 2800, ny: 320, nz: 760, sx: .1, sz: .05};
const at = p => fileURLToPath(new URL(p, import.meta.url)), OUT = at('../../out/electrical-built.bin'), GEO = at('../../../public/fresh/geometry.bin');
const BYTES = Math.ceil(GX.nx * GX.ny * GX.nz / 8);

export function built() {
  if (!existsSync(OUT) || statSync(OUT).mtimeMs < statSync(GEO).mtimeMs) return null;
  const b = readFileSync(OUT); if (b.length < 5 * BYTES) return null; const sets = [0, 1, 2, 3, 4].map(k => new Uint8Array(b.buffer, b.byteOffset + k * BYTES, BYTES));
  // Is any bit of set k on within a box?
  const any = (k, lo, hi) => {
    const s = sets[k], i0 = Math.max(0, Math.floor((lo[0] - GX.x0) / GX.sx)), i1 = Math.min(GX.nx - 1, Math.floor((hi[0] - GX.x0) / GX.sx)), j0 = Math.max(0, Math.floor((lo[1] - GX.y0) / GX.sx)), j1 = Math.min(GX.ny - 1, Math.floor((hi[1] - GX.y0) / GX.sx)), k0 = Math.max(0, Math.floor((lo[2] - GX.z0) / GX.sz)), k1 = Math.min(GX.nz - 1, Math.floor((hi[2] - GX.z0) / GX.sz));
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const c = (i * GX.ny + j) * GX.nz; for (let q = c + k0; q <= c + k1; q++) if (s[q >> 3] >> (q & 7) & 1) return true; }
    return false;
  };
  return {any};
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const {load, setup, Region} = await import('../clash.mjs'), {STANDIN} = await import('../clash-fit.mjs'), m = setup([load('fresh')]), sets = [0, 1, 2, 3, 4].map(() => new Uint8Array(BYTES)), began = Date.now();
  const DOOR = /door|gate|leaf/i, CASING = /casing|uptake/i, SHELL = /^hull\/(bottom|black|white|line|stem|ends|bulwarks|keels)/, TRIM = /^cabins\/[^/]+\/[^/]+$/, ISLAMP = /lamp|bulb|bowl/i;
  let n = 0;
  for (let x = -12; x < 268; x += 14) {
    const box = [x, -16, 0, x + 14, 16, 38], R = new Region(m, box, .05), {T, N, U, units} = R;
    const cls = units.map(u => { const stand = !u.kind && STANDIN.test(u.part.id) && !u.sheet || !u.kind && /-pipes|rigging|aerial|fan-trunk|machinery-er-steam|machinery-er-cold|eduction/.test(u.part.id);
      if (u.soft || stand || ISLAMP.test(u.name ?? '') || /^deck\//.test(u.name ?? '')) return -1; const sheet = u.sheet && !u.kind && !DOOR.test(u.name); if (!sheet) return !u.kind && !DOOR.test(u.name) && TRIM.test(u.part.id) ? -1 : 0; return SHELL.test(u.name) ? -1 : /uptake/.test(u.name) ? 0 : 1; });
    // The same words by which the clash check knows an uptake.
    units.forEach((u, i) => { if (/uptake-\d/.test(u.name ?? '') || /uptake-\d/.test(u.part.id)) cls[i] = 4; });
    for (let t = 0; t < R.n; t++) {
      const c = cls[U[t]]; if (c < 0) continue; let s = c === 4 ? 4 : 0; if (c === 1) { const a = [0, 1, 2].map(k => Math.abs(N[t * 3 + k])); s = 1 + (a[0] > a[1] ? a[0] > a[2] ? 0 : 2 : a[1] > a[2] ? 1 : 2); }
      const o = t * 9, A = [T[o], T[o + 1], T[o + 2]], u = [T[o + 3] - A[0], T[o + 4] - A[1], T[o + 5] - A[2]], v = [T[o + 6] - A[0], T[o + 7] - A[1], T[o + 8] - A[2]], w = v.map((q, k) => q - u[k]), long = Math.max(Math.hypot(...u), Math.hypot(...v), Math.hypot(...w)), k = Math.max(1, Math.ceil(long / .045));
      const S = sets[s];
      for (let a = 0; a <= k; a++) for (let b = 0; b <= k - a; b++) { const i = Math.floor((A[0] + (u[0] * a + v[0] * b) / k - GX.x0) / GX.sx), j = Math.floor((A[1] + (u[1] * a + v[1] * b) / k - GX.y0) / GX.sx), h = Math.floor((A[2] + (u[2] * a + v[2] * b) / k - GX.z0) / GX.sz); if (i < 0 || j < 0 || h < 0 || i >= GX.nx || j >= GX.ny || h >= GX.nz) continue; const q = (i * GX.ny + j) * GX.nz + h; S[q >> 3] |= 1 << (q & 7); }
      n++;
    }
    console.log(x, R.n, ((Date.now() - began) / 1000).toFixed(0) + ' s');
  }
  mkdirSync(at('../../out/'), {recursive: true}); writeFileSync(OUT, Buffer.concat(sets.map(s => Buffer.from(s.buffer)))); console.log(n, 'triangles laid in', OUT);
}
