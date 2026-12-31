// What light reaches somebody on the open decks from the ship round him: from every lamp that he can
// see, and from the walls and the deck, by lamps and by day. After people-map.mjs:
//   node fresh/people-light.mjs [pack] [threads]      -> public/fresh-people/<pack>.glow.bin
//
// For each square metre two times six sides (ahead, astern, port, starboard, up, down; first by day,
// then by lamps), each colour packed as the ship's own baked light is, `rgbe` in scene.wgsl. What a
// wall gives back is that baked light times its colour. The sky itself is not in it: people-map.mjs
// has how much of that he sees, and its colour changes with the hour.
import {readFileSync, writeFileSync} from 'node:fs';
import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads';
import {fileURLToPath} from 'node:url';
import {Solid} from './app/solid.ts';

const BREAST = 1.2, REACH = 40, PAINT = .66; // the pictures on her materials are this bright in the mean, by what white paint comes to: 1.21 x .66 = .8
const golden = Math.PI * (3 - Math.sqrt(5)), LOOKS = Array.from({length: 64}, (_, i) => { const z = 1 - (i + .5) / 32, r = Math.sqrt(1 - z * z), a = i * golden; return [r * Math.cos(a), r * Math.sin(a), z]; });
const SIDES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const packed = c => { const m = Math.max(...c); if (!(m > 1e-12)) return 0; const e = Math.max(1, Math.min(255, Math.ceil(Math.log2(m / 255)) + 136)), k = 2 ** (136 - e), b = c.map(v => Math.min(255, Math.round(v * k))); return (b[0] | b[1] << 8 | b[2] << 16 | e << 24) >>> 0; };

if (!isMainThread) {
  const {pack, geometry, light} = workerData, s = new Solid({...pack, placed: 0, stands: []}, geometry, new ArrayBuffer(0), new ArrayBuffer(0)), L = new Uint8Array(light), F = new Float32Array(geometry, 0, pack.vertices * 8), U = new Uint32Array(geometry, 0, pack.vertices * 8), I = new Uint32Array(geometry, pack.vertices * 32, pack.indices);
  const tint = pack.materials.map(m => m.tint.map(v => Math.min(.85, v * PAINT))), D = pack.daylight, l = Math.hypot(...D.sun), sun = D.sun.map(v => v / l);
  const baked = (v, o) => { const k = 2 ** (L[v * 8 + o + 3] - 136); return [L[v * 8 + o] * k, L[v * 8 + o + 1] * k, L[v * 8 + o + 2] * k]; };
  parentPort.on('message', ({list, from}) => parentPort.postMessage({from, out: list.map(([x, y, z]) => {
    const at = [x, y, z + BREAST], day = SIDES.map(() => [0, 0, 0]), lamp = SIDES.map(() => [0, 0, 0]), all = SIDES.map(n => LOOKS.reduce((t, d) => t + Math.max(0, dot(n, d)), 0));
    for (const d of LOOKS) {
      const h = s.cast(at, d, 80, false); if (!h) continue; const [a, b, c] = [0, 1, 2].map(k => I[s.corner + k]), P = v => [F[v * 8], F[v * 8 + 1], F[v * 8 + 2]], A = P(a), u = P(b).map((v, i) => v - A[i]), w = P(c).map((v, i) => v - A[i]), p = at.map((v, i) => v + d[i] * h.t), q = p.map((v, i) => v - A[i]);
      const uu = dot(u, u), uw = dot(u, w), ww = dot(w, w), qu = dot(q, u), qw = dot(q, w), det = uu * ww - uw * uw || 1e-12, f = (ww * qu - uw * qw) / det, g = (uu * qw - uw * qu) / det, mix = o => { const [i, j, k] = [a, b, c].map(v => baked(v, o)); return i.map((v, n) => v * (1 - f - g) + j[n] * f + k[n] * g); };
      const paint = tint[U[a * 8 + 6]] ?? [.4, .4, .4]; let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const ln = Math.hypot(...n) || 1; n = n.map(v => v / ln); if (dot(n, d) > 0) n = n.map(v => -v);
      const by = mix(0).map(v => Math.max(0, v)), lit = mix(4), face = dot(n, sun); if (face > 0 && !s.cast(p.map((v, i) => v + n[i] * .03), sun, 200, false)) by.forEach((_, i) => { by[i] += D.sunColor[i] * face; });
      SIDES.forEach((m, k) => { const c = Math.max(0, dot(m, d)) / all[k]; if (c > 0) for (let i = 0; i < 3; i++) { day[k][i] += c * paint[i] * by[i]; lamp[k][i] += c * paint[i] * lit[i]; } });
    }
    for (const q of pack.lamps) {
      if (q.hand) continue; const v = q.p.map((c, i) => c - at[i]), d = Math.hypot(...v); if (v[2] < -BREAST || v[2] > 14 /* those of the decks below, and the mast's */ || d > REACH || q.power / (d * d) < .004) continue; const e = v.map(c => c / d); if (d > .4 && s.cast(at, e, d - .25, false)) continue;
      const k = q.power / Math.max(d * d, .25); SIDES.forEach((m, j) => { const c = Math.max(0, dot(m, e)) * k; if (c > 0) for (let i = 0; i < 3; i++) lamp[j][i] += c * q.color[i]; });
    }
    return [...day, ...lamp].map(packed);
  })}));
} else {
  const name = process.argv[2] ?? 'fresh-v7', many = +(process.argv[3] ?? 10), dir = new URL(`../public/${name}/`, import.meta.url), own = new URL('../public/fresh-people/', import.meta.url), began = Date.now();
  const read = n => { const b = readFileSync(new URL(n, dir)), s = new SharedArrayBuffer(b.byteLength); new Uint8Array(s).set(b); return s; };
  const pack = JSON.parse(readFileSync(new URL('ship.json', dir), 'utf8')), map = JSON.parse(readFileSync(new URL(name + '.map.json', own), 'utf8')), bin = readFileSync(new URL(name + '.map.bin', own)), {nx, ny, lx, ly, cell, x0, y0} = map, k = Math.round(map.light / cell);
  const some = {vertices: pack.vertices, indices: pack.indices, groups: pack.groups, materials: pack.materials, lamps: pack.lamps, daylight: pack.daylight, kinds: {list: {}}}, data = {pack: some, geometry: read('geometry.bin'), light: read('light.bin')};
  const places = [], where = []; map.decks.forEach((d, n) => {
    const z = new Float32Array(bin.buffer.slice(bin.byteOffset + d.z, bin.byteOffset + d.z + nx * ny * 4)), far = new Uint8Array(bin.buffer.slice(bin.byteOffset + d.far, bin.byteOffset + d.far + nx * ny));
    for (let j = 0; j < ly; j++) for (let i = 0; i < lx; i++) { let best = -1; for (let b = 0; b < k; b++) for (let a = 0; a < k; a++) { const c = (j * k + b) * nx + i * k + a; if (z[c] === z[c] && (best < 0 || far[c] > far[best])) best = c; } if (best >= 0) { places.push([x0 + best % nx * cell, y0 + Math.floor(best / nx) * cell, z[best]]); where.push((n * lx * ly + j * lx + i) * 12); } }
  });
  const out = new Uint32Array(map.decks.length * lx * ly * 12), EACH = 12; let at = 0, back = 0;
  await new Promise((done, no) => { for (let i = 0; i < many; i++) { const w = new Worker(fileURLToPath(import.meta.url), {workerData: data}), give = () => { if (at >= places.length) return void w.terminate(); const from = at; at += EACH; w.postMessage({from, list: places.slice(from, from + EACH)}); }; w.on('error', no); w.on('message', m => { m.out.forEach((v, q) => out.set(v, where[m.from + q])); back += m.out.length; if (Math.floor(back / 500) > Math.floor((back - m.out.length) / 500)) console.log(`${back} of ${places.length}, ${((Date.now() - began) / 1000).toFixed(0)} s`); give(); if (back >= places.length) done(); }); give(); } });
  writeFileSync(new URL(name + '.glow.bin', own), out); console.log(`${places.length} places, ${(out.byteLength / 1e3).toFixed(0)} kB, ${((Date.now() - began) / 1000).toFixed(0)} s`);
}
