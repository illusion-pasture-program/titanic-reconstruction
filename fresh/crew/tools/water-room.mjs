// How much of each compartment can fill in the sliced ship, how much is shut in
// rooms that nothing leads into, and where she would come to rest with the
// forward ones open to the sea. Wilding (British inquiry q20422) put about
// 16,000 tons in the forepeak, three holds and No. 6; the report says those
// five alone sink her. No solver is run.
//
//   node fresh/crew/tools/water-room.mjs [pack]
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {load, BAYS} from '../../flood/tight.mjs';

const pack = process.argv[2] ?? 'fresh', s = load(pack), NZ = 340, MID = 129.54, DX = s.dx;
const b = readFileSync(fileURLToPath(new URL(`../../../public/${pack}/flood/cells.bin`, import.meta.url))), u = new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), f = new Float32Array(u.buffer), q = u[7], at = 8 + 4 * s.n + 6 * s.m + 6 * q, shell = f.subarray(at, at + s.nx * NZ), SEA = 0xffffffff;
const root = Int32Array.from({length: s.n}, (_, i) => i), find = a => { while (root[a] !== a) a = root[a] = root[root[a]]; return a; }, join = (a, c) => { a = find(a); c = find(c); if (a !== c) root[a] = c; };
for (let l = 0; l < s.m; l++) if (!s.sea[s.a[l]] && !s.sea[s.b[l]]) join(s.a[l], s.b[l]);
const N = 8 + 4 * s.n + 6 * s.m; for (let i = 0; i < q; i++) if (u[N + i] !== SEA) join(u[N + i], u[N + q + i]); // hatch boards too
const size = new Map(); for (let c = 0; c < s.n; c++) if (!s.sea[c]) { const r = find(c); size.set(r, (size.get(r) ?? 0) + (s.hi[c] - s.lo[c]) * DX * DX); }
const main = [...size].sort((x, y) => y[1] - x[1])[0][0], TOP = 17.4;
const bay = x => BAYS.findIndex(v => x > v[1] && x < v[2]);
const rows = BAYS.map(([name]) => ({name, gross: 0, open: 0, shut: 0, thick: Array(NZ).fill(0)})), prof = BAYS.map(() => new Float64Array(NZ)), shutIn = BAYS.map(() => new Float64Array(NZ));
for (let i = 0; i < s.nx; i++) { const x = s.x0 + (i + .5) * DX, k = bay(x); if (k < 0) continue; for (let z = 0; z < NZ; z++) rows[k].thick[z] += 2 * shell[z * s.nx + i] * DX * .1; }
for (let c = 0; c < s.n; c++) { if (s.sea[c]) continue; const k = bay(s.x(c)); if (k < 0) continue; const to = find(c) === main ? prof : shutIn; for (let z = Math.max(0, Math.floor(s.lo[c] * 10)); z < Math.min(NZ, Math.ceil(s.hi[c] * 10)); z++) { const h = Math.min(s.hi[c], (z + 1) * .1) - Math.max(s.lo[c], z * .1); if (h > 0) to[k][z] += h * DX * DX; } }
const sum = (a, lo, hi) => { let v = 0; for (let z = Math.round(lo * 10); z < Math.round(hi * 10); z++) v += a[z]; return v; };
console.log('m3 within the shell, from 1.6 m up to E deck and from there to 17.4 m: gross, can fill, shut in, share that can fill');
rows.forEach((r, k) => { if (k > 9) return; const out = [[1.6, 14.4], [14.4, TOP]].map(([lo, hi]) => { const g = sum(r.thick, lo, hi), o = sum(prof[k], lo, hi), t = sum(shutIn[k], lo, hi); return `${g.toFixed(0).padStart(6)} ${o.toFixed(0).padStart(6)} ${t.toFixed(0).padStart(5)} ${(100 * o / g).toFixed(0).padStart(3)}%`; }); console.log(r.name.padEnd(15), out.join('   |  ')); });
console.log('largest shut-in rooms forward of x 149:'); const first = new Map(); for (let c = 0; c < s.n; c++) if (!s.sea[c]) { const r = find(c), v = first.get(r); if (!v) first.set(r, [s.x(c), s.x(c), s.y(c), s.y(c), s.lo[c], s.hi[c]]); else { v[0] = Math.min(v[0], s.x(c)); v[1] = Math.max(v[1], s.x(c)); v[2] = Math.min(v[2], s.y(c)); v[3] = Math.max(v[3], s.y(c)); v[4] = Math.min(v[4], s.lo[c]); v[5] = Math.max(v[5], s.hi[c]); } }
for (const [r, v] of [...size].filter(([r]) => r !== main && first.get(r)[1] > 149 && first.get(r)[4] < 19).sort((x, y) => y[1] - x[1]).slice(0, 26)) { const e = first.get(r); console.log(`  ${v.toFixed(0)} m3  x ${e[0].toFixed(1)} to ${e[1].toFixed(1)}, y ${e[2].toFixed(1)} to ${e[3].toFixed(1)}, z ${e[4].toFixed(1)} to ${e[5].toFixed(1)}`); }

// Rest with some compartments open to the sea: she sinks and trims until what
// she carries, water with it, is what she puts aside.
const X = Float64Array.from({length: s.nx}, (_, i) => s.x0 + (i + .5) * DX), cum = new Float64Array(s.nx * (NZ + 1)); for (let i = 0; i < s.nx; i++) for (let z = 0; z < NZ; z++) cum[i * (NZ + 1) + z + 1] = cum[i * (NZ + 1) + z] + (z < 235 ? 2 * shell[z * s.nx + i] * DX * .1 : 0);
const under = (i, h) => { const z = Math.max(0, Math.min(NZ - .001, h * 10)), k = Math.floor(z), o = i * (NZ + 1); return cum[o + k] + (cum[o + k + 1] - cum[o + k]) * (z - k); };
const float = (L, t) => { let v = 0, m = 0; for (let i = 0; i < s.nx; i++) { const w = under(i, L + t * (X[i] - MID)); v += w; m += w * (X[i] - MID); } return [v, m]; };
const [V0, M0] = float(9.83, 0);
function rest(which, share) { // share(k, z): part of the gross volume there that fills
  const hold = (L, t) => { let v = 0, m = 0; for (let i = 0; i < s.nx; i++) { const k = bay(X[i]); if (k < 0 || !which.includes(BAYS[k][0])) continue; const h = L + t * (X[i] - MID), o = i * (NZ + 1); for (let z = 16; z < Math.min(NZ, h * 10); z++) { const w = (cum[o + z + 1] - cum[o + z]) * share(k, z); v += w; m += w * (X[i] - MID); } } return [v, m]; };
  let L = 9.83, t = 0; for (let n = 0; n < 400; n++) { const [v, m] = float(L, t), [w, q] = hold(L, t), e = 1e-3, [a, c] = float(L + .01, t), [d, g] = float(L, t + 1e-4); const F = V0 + w - v, Q = M0 + q - m, A = (a - v) / .01, B = (d - v) / 1e-4, C = (c - m) / .01, D = (g - m) / 1e-4, det = A * D - B * C; if (Math.abs(F) < 1 && Math.abs(Q) < 50) break; L += .3 * (F * D - B * Q) / det; t += .3 * (A * Q - C * F) / det; if (t > .25 || L > 24) return 'founders'; }
  return `${hold(L, t)[0].toFixed(0)} m3 in her, trim ${(Math.atan(t) * 57.3).toFixed(2)} deg, sea at bulkhead E (x 183.8) ${(L + t * (183.8 - MID)).toFixed(2)}, D (200.3) ${(L + t * (200.3 - MID)).toFixed(2)}, stem ${(L + t * (254 - MID)).toFixed(2)}`;
}
const five = ['Forepeak', 'Hold 1', 'Hold 2', 'Hold 3', 'Boiler room 6'], drawn = (k, z) => { const g = rows[k].thick[z]; return g > 0 ? Math.min(1, prof[k][z] / g) : 0; }, all = (k, z) => { const g = rows[k].thick[z]; return g > 0 ? Math.min(1, (prof[k][z] + shutIn[k][z]) / g) : 0; };
console.log('\nE deck at bulkhead E is about z 14.5. The five forward compartments open to the sea:');
console.log('  as sliced:                    ', rest(five, drawn)); console.log('  as sliced, shut rooms opened: ', rest(five, all));
for (const m of [.6, .65, .7, .75, .8, .85]) console.log(`  ${m} of the gross volume:      `, rest(five, () => m));
let six = 0, big = null; for (const [r, v] of size) { const e = first.get(r); if (r !== main && e && e[0] > 183 && e[1] < 201 && v > six) { six = v; big = r; } }
const room = new Float64Array(NZ); for (let c = 0; c < s.n; c++) if (!s.sea[c] && find(c) === big) for (let z = Math.floor(s.lo[c] * 10); z < Math.ceil(s.hi[c] * 10); z++) room[z] += Math.max(0, Math.min(s.hi[c], (z + 1) * .1) - Math.max(s.lo[c], z * .1)) * DX * DX;
console.log(`  as sliced, ${six.toFixed(0)} m3 over No. 6 opened:`, rest(five, (k, z) => drawn(k, z) + (BAYS[k][0] === 'Boiler room 6' && rows[k].thick[z] > 0 ? room[z] / rows[k].thick[z] : 0)));
console.log('  as sliced, forepeak left dry: ', rest(five.slice(1), drawn));
