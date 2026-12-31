// Which lamps can put a highlight on a surface: what fresh/lamps.mjs wrote into
// lamps.bin, made ready for the card. A package without that file, or with one
// for other lamps, gets the twelve nearest of each box, walls or none.
type Vec3 = [number, number, number];
export interface LampTable {
  lo: Vec3; dim: number[];
  /** Width of a box; it is three quarters as high. */
  cell: number;
  /** How far each lamp shines, in metres. */
  reach: Float32Array;
  /** For each box where its list begins, times 256, and how long it is; then the lists. 32768 more on a lamp: the whole box sees it. */
  grid: Uint32Array;
  /** How far each lamp sees: a sheet of tiles of `side` + 2, ACROSS in a row, 255 = 10 m. */
  sight: {width: number; height: number; data: Uint8Array} | null;
}
type Lamp = {p: number[]; power: number};
export const ACROSS = 240, HEAD = 64, MAGIC = 0x504d414c;

export function sumOf(lamps: Lamp[]) { let h = 2166136261; for (const l of lamps) for (const v of l.p) h = Math.imul(h ^ Math.round(v * 1000), 16777619) >>> 0; return h; }

/** Tiles with a rim of one texel, taken from where the folded sphere goes on. */
export function tiles(maps: Uint8Array, count: number, side: number) {
  const T = side + 2, width = ACROSS * T, height = Math.max(1, Math.ceil(count / ACROSS)) * T, data = new Uint8Array(width * height).fill(255), last = side - 1;
  for (let i = 0; i < count; i++) {
    const at = (Math.floor(i / ACROSS) * T) * width + i % ACROSS * T, from = i * side * side;
    for (let y = -1; y <= side; y++) for (let x = -1; x <= side; x++) {
      let u = x, v = y; if (u < 0 || u > last) { u = u < 0 ? 0 : last; v = last - v; } if (v < 0 || v > last) { v = v < 0 ? 0 : last; u = last - u; }
      data[at + (y + 1) * width + x + 1] = maps[from + v * side + u];
    }
  }
  return {width, height, data};
}

export function readTable(b: ArrayBuffer, lamps: Lamp[]): LampTable | null {
  if (b.byteLength < HEAD || !lamps.length) return null;
  const h = new Uint32Array(b, 0, 16), f = new Float32Array(b, 0, 16), [magic, version, n, sum, side, long] = h, dim = [...h.slice(6, 9)], cells = dim[0] * dim[1] * dim[2];
  if (magic !== MAGIC || version !== 2 || n !== lamps.length || sum !== sumOf(lamps) || b.byteLength !== HEAD + n * 4 + cells * 4 + long * 2 + n * side * side) return null;
  let at = HEAD; const reach = new Float32Array(b.slice(at, at += n * 4)), starts = new Uint32Array(b, at, cells), list = new Uint16Array(b, at += cells * 4, long), grid = new Uint32Array(cells + long);
  for (let i = 0; i < cells; i++) grid[i] = starts[i] + (starts[i] & 255 ? cells * 256 : 0);
  grid.set(list, cells);
  return {lo: [f[9], f[10], f[11]], dim, cell: f[12], reach, grid, sight: tiles(new Uint8Array(b, at + long * 2), n, side)};
}

/** The old way: the twelve nearest of a box of 4 x 4 x 3 m, whatever stands between. */
export function nearest(lamps: Lamp[]): LampTable {
  const C = [4, 4, 3], near = 7, K = 12, reach = new Float32Array(Math.max(1, lamps.length)).fill(Math.sqrt(90));
  if (!lamps.length) return {lo: [0, 0, 0], dim: [1, 1, 1], cell: 4, reach, grid: new Uint32Array(16), sight: null};
  const lo = [0, 1, 2].map(k => Math.min(...lamps.map(l => l.p[k])) - near), hi = [0, 1, 2].map(k => Math.max(...lamps.map(l => l.p[k])) + near);
  const dim = lo.map((v, k) => Math.floor((hi[k] - v) / C[k]) + 1), cells: number[][] = Array.from({length: dim[0] * dim[1] * dim[2]}, () => []);
  lamps.forEach((l, i) => {
    const r = l.p.map((v, k) => [Math.max(0, Math.floor((v - near - lo[k]) / C[k])), Math.min(dim[k] - 1, Math.floor((v + near - lo[k]) / C[k]))]);
    for (let x = r[0][0]; x <= r[0][1]; x++) for (let y = r[1][0]; y <= r[1][1]; y++) for (let z = r[2][0]; z <= r[2][1]; z++) cells[(z * dim[1] + y) * dim[0] + x].push(i);
  });
  const lists: number[] = [], grid = cells.map((c, i) => {
    if (c.length > K) {
      const at = [i % dim[0], Math.floor(i / dim[0]) % dim[1], Math.floor(i / dim[0] / dim[1])], m = at.map((v, k) => lo[k] + (v + .5) * C[k]);
      const far = (j: number) => lamps[j].p.reduce((s, v, k) => s + (v - m[k]) ** 2 * (k === 2 ? 3 : 1), 0) / Math.max(.05, lamps[j].power);
      c.sort((a, b) => far(a) - far(b)); c.length = K;
    }
    const start = cells.length + lists.length; lists.push(...c); return start * 256 + c.length;
  });
  return {lo: lo as Vec3, dim, cell: 4, reach, grid: Uint32Array.from([...grid, ...lists]), sight: null};
}
