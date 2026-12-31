// Which lamps a surface may shine from (#2117).
//
// The baked light knows what stands before a lamp; the highlight in a polish is
// reckoned by the page and did not: oak in the lift lobby shone from lamps of the
// stair hall behind a bulkhead. So the build gives every lamp a map of how far it
// sees in each direction (bake-gpu/src/bin/lamps.rs), and the page compares.
//
// `lamps.bin` holds that map and, for each box of the ship, the lamps that can
// reach it. No box holds more than MOST: where more would, the weakest reach
// less far, and since a lamp fades to nothing at its reach, no edge shows where
// one box ends and the next begins. app/lamps.ts reads the file; the numbers
// NEAR, SLANT and SOFT stand in scene.wgsl, `sees`, too.
import {existsSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';

// The page pays for the length of the lists, not for the maps: 16 lamps cost what
// 12 did without them, 48 half as much again (5 ms in the saloon).
export const SIDE = 32, MOST = 16, CELL = [2, 2, 1.5], REACH = 7, FAR = 10; // FAR: metres of 255 in the map
// How much farther than the wall it saw a lamp still counts. Little close by: with
// .47 m at any distance a lamp under a deck shone on the foot of the wall above it.
export const NEAR = .03, SLANT = .06, SOFT = .35, LIFT = .08;
const HEAD = 16, MAGIC = 0x504d414c;

export function unfold(u, v) {
  const x = u * 2 - 1, y = v * 2 - 1, z = 1 - Math.abs(x) - Math.abs(y), q = z < 0 ? [(1 - Math.abs(y)) * (x >= 0 ? 1 : -1), (1 - Math.abs(x)) * (y >= 0 ? 1 : -1), z] : [x, y, z], l = Math.hypot(...q);
  return q.map(c => c / l);
}
// Direction of every texel, and the widest angle at which the page still reads it.
function looks(side) {
  const out = new Float64Array(side * side * 4), wrap = (u, v) => { if (u < 0) { u = -u; v = 1 - v; } if (u > 1) { u = 2 - u; v = 1 - v; } if (v < 0) { v = -v; u = 1 - u; } if (v > 1) { v = 2 - v; u = 1 - u; } return unfold(u, v); };
  for (let t = 0; t < side * side; t++) {
    const x = t % side + .5, y = Math.floor(t / side) + .5, d = unfold(x / side, y / side); let wide = 0;
    for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const e = wrap((x + a) / side, (y + b) / side); wide = Math.max(wide, Math.hypot(e[0] - d[0], e[1] - d[1], e[2] - d[2])); }
    out.set([...d, wide], t * 4);
  }
  return out;
}
/** How far from its lamp a place can lie and still be seen in this texel. */
export const farthest = byte => byte >= 255 ? Infinity : (byte / 255 * FAR + FAR / 510 + NEAR + SOFT) / (1 - SLANT);

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** How much of lamp `i` a place at x, y, z from it sees, 0 to 1: `sees` of scene.wgsl. */
export function seen(sight, i, x, y, z, side = SIDE) {
  const len = Math.sqrt(x * x + y * y + z * z), s = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; x /= s; y /= s;
  if (z < 0) { const u = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1); y = (1 - Math.abs(x)) * (y >= 0 ? 1 : -1); x = u; }
  const u = (x * .5 + .5) * side - .5, v = (y * .5 + .5) * side - .5, a = Math.floor(u), b = Math.floor(v), e = side - 1, at = i * side * side; let sum = 0;
  for (let q = 0; q < 4; q++) { // the four texels round it, each compared by itself
    const w =(q & 1 ? u - a : 1 - u + a) * (q & 2 ? v - b : 1 - v + b); if (w <= 0) continue;
    let p = a + (q & 1), r = b + (q >> 1); if (p < 0 || p > e) { p = p < 0 ? 0 : e; r = e - r; } if (r < 0 || r > e) { r = r < 0 ? 0 : e; p = e - p; }
    const d = sight[at + r * side + p]; sum += w * (d === 255 ? 1 : 1 - smooth(0, Math.min(SOFT, .05 + .1 * len), len * (1 - SLANT) - NEAR - d / 255 * FAR));
  }
  return sum;
}
// How a box sees the lamp, asked at 5 x 5 x 5 of its places: 0 from none, 1 from
// some, 2 from all. Its faces count, so that two boxes side by side agree about
// what lies between them.
function meets(sight, i, p, lo, side) {
  const x = lo[0] - p[0], y = lo[1] - p[1], z = lo[2] - p[2], X = CELL[0] / 4, Y = CELL[1] / 4, Z = CELL[2] / 4, far = REACH * REACH; let some = false, not = false;
  // From the middle in strides of 48, which comes by all 125: most boxes are settled after a few.
  for (let j = 0, n = 62; j < 125; j++, n = (n + 48) % 125) {
    const a = x + n % 5 * X, b = y + (n / 5 | 0) % 5 * Y, c = z + (n / 25 | 0) * Z; if (a * a + b * b + c * c >= far) continue; // there it has faded
    const s = seen(sight, i, a, b, c, side); if (s > .02) some = true; if (s < .98) not = true; if (some && not) return 1;
  }
  return some ? 2 : 0;
}

export const ALL = 0x8000; // on a lamp in a list: the whole box sees it, so nobody need look at its map
/** Lamps [{p, power}] and their maps -> {lo, dim, reach, starts, list}: starts = place in the list * 256 + how many.
 * `near`: boxes of a draft; only lamps that reach into them are asked, the others shine on nothing. */
export function table(lamps, sight, {side = SIDE, most: MOST_ = MOST, near} = {}) {
  const n = lamps.length, asked = lamps.map(l => !near || near.some(b => l.p.every((v, k) => v > b[k] - REACH && v < b[k + 3] + REACH))), some = lamps.filter((_, i) => asked[i]); if (!some.length) some.push(lamps[0]);
  const lo = [0, 1, 2].map(k => Math.min(...some.map(l => l.p[k])) - REACH), dim = lo.map((v, k) => Math.floor((Math.max(...some.map(l => l.p[k])) + REACH - v) / CELL[k]) + 1);
  const cells = dim[0] * dim[1] * dim[2], from = Array.from({length: cells}, () => []), dirs = looks(side), mark = new Int32Array(cells).fill(-1), STEP = .5;
  lamps.forEach((l, i) => {
    if (asked[i]) for (let t = 0; t < side * side; t++) {
      const most = Math.min(REACH, farthest(sight[i * side * side + t])), wide = dirs[t * 4 + 3];
      for (let s = Math.min(STEP / 2, most / 2); s < most + STEP / 2; s += STEP) {
        const at = Math.min(s, most), r = at * wide + STEP / 2 + LIFT, a = [0, 0, 0], b = [0, 0, 0];
        for (let k = 0; k < 3; k++) { const c = l.p[k] + dirs[t * 4 + k] * at - lo[k]; a[k] = Math.max(0, Math.floor((c - r) / CELL[k])); b[k] = Math.min(dim[k] - 1, Math.floor((c + r) / CELL[k])); }
        for (let z = a[2]; z <= b[2]; z++) for (let y = a[1]; y <= b[1]; y++) for (let x = a[0]; x <= b[0]; x++) {
          const c = (z * dim[1] + y) * dim[0] + x; if (mark[c] === i) continue;
          let d2 = 0; for (let k = 0; k < 3; k++) { const p = l.p[k] + dirs[t * 4 + k] * at - lo[k] - (k ? k > 1 ? z : y : x) * CELL[k], d = p < 0 ? p : p > CELL[k] ? p - CELL[k] : 0; d2 += d * d; }
          if (d2 <= r * r) { mark[c] = i; from[c].push(i); }
        }
      }
    }
  });
  // The cones above are drawn wide; now each box is asked at real places.
  const whole = from.map(() => null);
  from.forEach((f, c) => { if (f.length) { const at = [c % dim[0], Math.floor(c / dim[0]) % dim[1], Math.floor(c / dim[0] / dim[1])].map((v, k) => lo[k] + v * CELL[k]); whole[c] = new Set(); from[c] = f.filter(i => { const m = meets(sight, i, lamps[i].p, at, side); if (m > 1) whole[c].add(i); return m; }); } });
  // Nearest way from a lamp to a box, a little less for what the page adds.
  const away = (i, c) => { const at = [c % dim[0], Math.floor(c / dim[0]) % dim[1], Math.floor(c / dim[0] / dim[1])]; return Math.max(0, Math.hypot(...at.map((v, k) => { const a = lo[k] + v * CELL[k], p = lamps[i].p[k]; return Math.max(a - p, p - a - CELL[k], 0); })) - LIFT); };
  // The fullest boxes first: what they take from a lamp often helps the others.
  const reach = new Float32Array(n).fill(REACH), full = [...from.keys()].filter(c => from[c].length > MOST_).sort((a, b) => from[b].length - from[a].length || a - b), before = from.reduce((m, f) => Math.max(m, f.length), 0); // a whole ship has more boxes than a call takes arguments
  for (const c of full) {
    const here = from[c].map(i => ({i, d: away(i, c)})).filter(v => v.d < reach[v.i]); if (here.length <= MOST_) continue;
    here.sort((a, b) => a.d ** 2 / Math.max(.05, lamps[a.i].power) - b.d ** 2 / Math.max(.05, lamps[b.i].power) || a.i - b.i);
    for (const v of here.slice(MOST_)) reach[v.i] = Math.min(reach[v.i], Math.max(0, v.d - 1e-3)); // less a hair, for the number is kept in 32 bits
  }
  const starts = new Uint32Array(cells), list = [];
  from.forEach((f, c) => { const here = f.filter(i => away(i, c) < reach[i]); if (here.length > MOST_) throw Error(`${here.length} lamps in one box`); if (here.length) { starts[c] = list.length * 256 + here.length; for (const i of here) list.push(whole[c].has(i) ? i | ALL : i); } });
  return {lo, dim, reach, starts, list: Uint16Array.from(list), before};
}

/** Tells a table from one that was made for other lamps. */
export const sumOf = lamps => { let h = 2166136261; for (const l of lamps) for (const v of l.p) h = Math.imul(h ^ Math.round(v * 1000), 16777619) >>> 0; return h; };

export function pack(lamps, sight, t, side = SIDE) {
  const b = Buffer.alloc(HEAD * 4 + lamps.length * 4 + t.starts.length * 4 + t.list.length * 2 + sight.length);
  [MAGIC, 2, lamps.length, sumOf(lamps), side, t.list.length, ...t.dim].forEach((v, i) => b.writeUInt32LE(v, i * 4)); [...t.lo, ...CELL].forEach((v, i) => b.writeFloatLE(v, 36 + i * 4));
  let at = HEAD * 4; for (const a of [t.reach, t.starts, t.list, sight]) { Buffer.from(a.buffer, a.byteOffset, a.byteLength).copy(b, at); at += a.byteLength; }
  return b;
}

/** The card's part, two seconds: `folder` holds what the baker read, and gets sight.bin. */
export function lookRound(folder, here = import.meta.dirname) {
  const exe = join(here, 'bake-gpu/target/release/lamps' + (process.platform === 'win32' ? '.exe' : '')); rmSync(join(folder, 'sight.bin'), {force: true}); // never one of another build
  if (!existsSync(exe)) console.warn('Highlights of lamps will shine through walls: bake-gpu/target/release/lamps is not built. npm run fresh:setup builds it.');
  // Two seconds; it holds the card's place, so after three minutes it is stopped and tried once more.
  else if (![1, 2].some(() => { const r = spawnSync(exe, [folder, String(SIDE), '16'], {stdio: 'inherit', timeout: 180000}); if (r.error?.code !== 'ETIMEDOUT') return r.status === 0; console.warn('The look round from the lamps has taken 180 s; it is stopped.'); return false; })) console.warn('Nobody looked round from the lamps, so their highlights will shine through walls.');
}
/** The rest needs no card. `out` is the package, `near` the boxes of a draft. */
export function lampTable(folder, out, lamps, near) {
  const file = join(out, 'lamps.bin'), from = join(folder, 'sight.bin'); rmSync(file, {force: true});
  if (!lamps.length || lamps.length >= ALL || !existsSync(from)) return false;
  // After a draft's own lamps come those of the ship around it (around.mjs).
  const sight = readFileSync(from).subarray(0, lamps.length * SIDE * SIDE), t = table(lamps, sight, {near}); writeFileSync(file, pack(lamps, sight, t)); rmSync(from, {force: true});
  const less = [...t.reach].filter(v => v < REACH - .01).sort((a, b) => a - b);
  console.log(`lamps: at most ${t.before} see one box, ${less.length} of ${lamps.length} reach less than ${REACH.toFixed(1)} m, half of these under ${(less[less.length >> 1] ?? REACH).toFixed(1)}`);
  return true;
}
