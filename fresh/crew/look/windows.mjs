// Which rooms with windows lack their daylight in the bake? By day the true
// ratio (#1304) shows what the lamps had covered. For each room that gets any:
// what share of its surfaces got none at all, and how much two corners of one
// triangle differ. A ray sent at random seldom finds a window; where a room
// maker gave the window openings with g.port, light arrives everywhere.
//
//   node fresh/crew/look/windows.mjs [--pack fresh] [--all]
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const i = process.argv.indexOf('--pack'), dir = fileURLToPath(new URL(`../../../public/${i < 0 ? 'fresh' : process.argv[i + 1]}/`, import.meta.url));
const pack = JSON.parse(readFileSync(dir + 'ship.json', 'utf8')), geo = readFileSync(dir + 'geometry.bin'), light = readFileSync(dir + 'light.bin');
const N = pack.vertices, S = pack.stride, at = new Float32Array(geo.buffer, geo.byteOffset, N * S / 4), idx = new Uint32Array(geo.buffer.slice(geo.byteOffset + N * S, geo.byteOffset + N * S + pack.indices * 4)), W = S / 4;
const day = new Float32Array(N); for (let v = 0, o = 0; v < N; v++, o += 8) { const e = light[o + 3]; if (e) day[v] = (light[o] * .2126 + light[o + 1] * .7152 + light[o + 2] * .0722) * 2 ** (e - 136); }
// Rooms by boxes of two metres, so that not every point asks every room.
const grid = new Map(), key = (x, y, z) => x * 4096 + y * 64 + z, rooms = pack.rooms.map(r => ({name: r.name, d: r.d, ring: r.ring, lo: r.lo, hi: r.hi, n: 0, none: 0, sum: 0, rough: 0, pairs: 0}));
for (const r of rooms) for (let x = Math.floor((r.lo[0] + 12) / 2); x <= (r.hi[0] + 12) / 2; x++) for (let y = Math.floor((r.lo[1] + 16) / 2); y <= (r.hi[1] + 16) / 2; y++) for (let z = Math.floor(r.lo[2] / 2); z <= r.hi[2] / 2; z++) { const k = key(x, y, z); grid.has(k) ? grid.get(k).push(r) : grid.set(k, [r]); }
const inside = (ring, x, y) => { let on = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [c, d] = ring[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) on = !on; } return on; };
const roomOf = (x, y, z) => grid.get(key(Math.floor((x + 12) / 2), Math.floor((y + 16) / 2), Math.floor(z / 2)))?.find(r => z > r.lo[2] + .05 && z < r.hi[2] - .05 && inside(r.ring, x, y));
// One triangle in seven is enough, each weighed by its size.
for (let t = 0; t < idx.length; t += 21) {
  const [a, b, c] = [idx[t] * W, idx[t + 1] * W, idx[t + 2] * W], x = (at[a] + at[b] + at[c]) / 3, y = (at[a + 1] + at[b + 1] + at[c + 1]) / 3, z = (at[a + 2] + at[b + 2] + at[c + 2]) / 3, r = roomOf(x, y, z); if (!r) continue;
  const u = [0, 1, 2].map(k => at[b + k] - at[a + k]), v = [0, 1, 2].map(k => at[c + k] - at[a + k]), size = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2, d = [day[idx[t]], day[idx[t + 1]], day[idx[t + 2]]], m = (d[0] + d[1] + d[2]) / 3;
  r.n += size; r.sum += m * size; if (m < 2e-5) r.none += size; if (m > 0) { r.rough += (Math.max(...d) - Math.min(...d)) / m * size; r.pairs += size; }
}
const lit = rooms.filter(r => r.n > 8 && r.sum / r.n > 3e-4 && !/uptake|casing|shaft/i.test(r.name)).map(r => ({...r, none: r.none / r.n * 100, mean: r.sum / r.n, rough: r.rough / r.pairs})).sort((a, b) => b.none * b.n - a.none * a.n);
const poor = lit.filter(r => r.none > 10);
console.log(`${lit.length} rooms get daylight; ${poor.length} of them have none on more than a tenth of their surfaces. A lamp gives about ${(3e-5).toExponential(0)} of a unit at noon.\n`);
console.log('room'.padEnd(38), 'deck'.padEnd(6), 'surface m2', '  no daylight', ' mean', '     unevenness'); for (const r of (process.argv.includes('--all') ? lit : poor).slice(0, 60)) console.log(r.name.slice(0, 37).padEnd(38), r.d.padEnd(6), r.n.toFixed(0).padStart(8), (r.none.toFixed(0) + ' %').padStart(12), r.mean.toExponential(1).padStart(10), r.rough.toFixed(2).padStart(8));
