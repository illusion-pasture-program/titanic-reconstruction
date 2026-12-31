// What light reaches everybody where fresh/folk/places.json has them, by day and by night:
//   node fresh/folk/light.mjs [pack] [threads]      -> public/fresh-people/folk/places.bin, places.json
//
// The way of people-light.mjs, which does the open decks metre by metre; here each has a measurement
// of his own, at his breast. For each person and hour 14 words: six sides by day, six by lamps
// (`rgbe` of scene.wgsl), then how much of the sky each side sees, a byte each.
import {readFileSync, writeFileSync} from 'node:fs';
import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads';
import {fileURLToPath} from 'node:url';
import {Rays, grow} from './rays.mjs';

// 512 looks: with 64 one that met a sunlit spot of the carpet outweighed all the others, and one waiter in ten stood in a glare of his own.
const MANY = 512, REACH = 40, PAINT = .66, WORDS = 14, OVER = {sit: .95, write: .95, lie: .45}, golden = Math.PI * (3 - Math.sqrt(5)), LOOKS = Array.from({length: MANY}, (_, i) => { const z = 1 - (i + .5) * 2 / MANY, r = Math.sqrt(1 - z * z), a = i * golden; return [r * Math.cos(a), r * Math.sin(a), z]; });
const SIDES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const packed = c => { const m = Math.max(...c); if (!(m > 1e-12)) return 0; const e = Math.max(1, Math.min(255, Math.ceil(Math.log2(m / 255)) + 136)), k = 2 ** (136 - e), b = c.map(v => Math.min(255, Math.round(v * k))); return (b[0] | b[1] << 8 | b[2] << 16 | e << 24) >>> 0; };

if (!isMainThread) {
  const {pack, geometry, light, tree} = workerData, s = new Rays(pack, geometry, tree), L = new Uint8Array(light), {F, U, I} = s;
  const tint = pack.materials.map(m => m.tint.map(v => Math.min(.85, v * PAINT))), D = pack.daylight, l = Math.hypot(...D.sun), sun = D.sun.map(v => v / l), all = SIDES.map(n => LOOKS.reduce((t, d) => t + Math.max(0, dot(n, d)), 0));
  const baked = (v, o) => { const k = 2 ** (L[v * 8 + o + 3] - 136); return [L[v * 8 + o] * k, L[v * 8 + o + 1] * k, L[v * 8 + o + 2] * k]; };
  parentPort.on('message', ({list, from}) => parentPort.postMessage({from, out: list.map(([x, y, z]) => {
    const at = [x, y, z], day = SIDES.map(() => [0, 0, 0]), lamp = SIDES.map(() => [0, 0, 0]), free = [0, 0, 0, 0, 0, 0];
    for (const d of LOOKS) {
      const t = s.cast(at, d, 80); if (t === Infinity) { SIDES.forEach((n, k) => { free[k] += Math.max(0, dot(n, d)) / all[k]; }); continue; }
      const [a, b, c] = [0, 1, 2].map(k => I[s.corner + k]), P = v => [F[v * 8], F[v * 8 + 1], F[v * 8 + 2]], A = P(a), u = P(b).map((v, i) => v - A[i]), w = P(c).map((v, i) => v - A[i]), p = at.map((v, i) => v + d[i] * t), q = p.map((v, i) => v - A[i]);
      const uu = dot(u, u), uw = dot(u, w), ww = dot(w, w), qu = dot(q, u), qw = dot(q, w), det = uu * ww - uw * uw || 1e-12, f = (ww * qu - uw * qw) / det, g = (uu * qw - uw * qu) / det, mix = o => { const [i, j, k] = [a, b, c].map(v => baked(v, o)); return i.map((v, n) => v * (1 - f - g) + j[n] * f + k[n] * g); };
      const paint = tint[U[a * 8 + 6]] ?? [.4, .4, .4]; let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const ln = Math.hypot(...n) || 1; n = n.map(v => v / ln); if (dot(n, d) > 0) n = n.map(v => -v);
      const by = mix(0).map(v => Math.max(0, v)), lit = mix(4), face = dot(n, sun); if (face > 0 && s.cast(p.map((v, i) => v + n[i] * .03), sun, 200, true) === Infinity) by.forEach((_, i) => { by[i] += D.sunColor[i] * face; });
      SIDES.forEach((m, k) => { const c = Math.max(0, dot(m, d)) / all[k]; if (c > 0) for (let i = 0; i < 3; i++) { day[k][i] += c * paint[i] * by[i]; lamp[k][i] += c * paint[i] * lit[i]; } });
    }
    for (const q of pack.lamps) {
      if (q.hand) continue; const v = q.p.map((c, i) => c - at[i]), d = Math.hypot(...v); if (d > REACH || q.power / (d * d) < .004) continue; const e = v.map(c => c / d); if (d > .4 && s.cast(at, e, d - .25, true) !== Infinity) continue;
      const k = q.power / Math.max(d * d, .25); SIDES.forEach((m, j) => { const c = Math.max(0, dot(m, e)) * k; if (c > 0) for (let i = 0; i < 3; i++) lamp[j][i] += c * q.color[i]; });
    }
    const b = free.map(v => Math.min(255, Math.round(v * 255))); return [...[...day, ...lamp].map(packed), (b[0] | b[1] << 8 | b[2] << 16 | b[3] << 24) >>> 0, b[4] | b[5] << 8];
  })}));
} else {
  const name = process.argv[2] ?? 'fresh-v7', many = +(process.argv[3] ?? 10), dir = new URL(`../../public/${name}/`, import.meta.url), own = new URL('../../public/fresh-people/folk/', import.meta.url), began = Date.now();
  const read = n => { const b = readFileSync(new URL(n, dir)), s = new SharedArrayBuffer(b.byteLength); new Uint8Array(s).set(b); return s; };
  const pack = JSON.parse(readFileSync(new URL('ship.json', dir), 'utf8')), file = JSON.parse(readFileSync(process.env.PLACES ?? new URL('places.json', import.meta.url), 'utf8')), some = {vertices: pack.vertices, indices: pack.indices, groups: pack.groups, materials: pack.materials, lamps: pack.lamps, daylight: pack.daylight}, geometry = read('geometry.bin'), data = {pack: some, geometry, light: read('light.bin'), tree: grow(some, geometry)};
  console.log(`the tree stands after ${((Date.now() - began) / 1000).toFixed(0)} s`);
  if (process.env.CHECK) {
    const {Solid} = await import('../app/solid.ts'), a = new Solid({...some, placed: 0, stands: [], kinds: {list: {}}}, geometry, new ArrayBuffer(0), new ArrayBuffer(0)), b = new Rays(some, geometry, data.tree); let bad = 0, ta = 0, tb = 0; const N = 600;
    for (let i = 0; i < N; i++) { const q = file.people[i * 3 % file.people.length].day.at, o = [q[0], q[1], q[2] + 1.2], d = LOOKS[i * 7 % MANY]; let t = performance.now(); const x = a.cast(o, d, 80, false)?.t ?? Infinity; ta += performance.now() - t; t = performance.now(); const y = b.cast(o, d, 80); tb += performance.now() - t; if (x !== y && !(Math.abs(x - y) < 1e-4)) bad++; }
    console.log(`${N} rays: ${bad} differ from solid.ts; ${(ta / N * 1000).toFixed(0)} us each there, ${(tb / N * 1000).toFixed(0)} us here`);
  }
  // How far the boards of a berth are from the middle of whoever lies in it, to his left and right: `room`, for the bedclothes.
  // From berths.mjs: the berths are fittings, which the rays here do not meet. In a bed for two each has his half.
  { const wide = JSON.parse(readFileSync(new URL('berths.json', import.meta.url), 'utf8')), beds = Object.values(JSON.parse(readFileSync(new URL('../out/folk/survey.json', import.meta.url), 'utf8'))).flatMap(r => r.beds ?? []); let narrow = 0, n = 0, lost = 0;
    for (const p of file.people) for (const h of file.hours) { const q = p[h]; if (q?.pose !== 'lie') continue; const a = Math.cos(q.face), b = Math.sin(q.face); let bed = null, least = .6;
      for (const e of beds) { const x = (e.head[0] + e.foot[0]) / 2 - q.at[0], y = (e.head[1] + e.foot[1]) / 2 - q.at[1], d = Math.hypot(x, y, e.z - q.at[2]); if (d < least) { least = d; bed = {...e, off: x * b - y * a}; } }
      n++; if (!bed) { lost++; q.room_ = [.3, .3]; continue; } const w = wide[`${bed.kind} ${bed.wide} ${bed.over.toFixed(1)}${bed.two ? ' ' + bed.q : ''}`], [l, r] = Math.cos(bed.face - q.face) > 0 ? w : [w[1], w[0]]; /* both are from foot to head; some lie the other way about */ q.room_ = [l - bed.off, r + bed.off].map(v => +Math.max(.2, v).toFixed(2)); if (Math.min(...q.room_) < .33) narrow++; }
    console.log(`${n} berths, ${narrow} narrower than the cover, ${lost} not in the survey`); }
  const places = [], where = []; file.people.forEach((p, i) => file.hours.forEach((h, k) => { const q = p[h]; if (!q?.at) return; places.push([q.at[0], q.at[1], q.at[2] + (OVER[q.pose.split('-')[0]] ?? 1.2)]); where.push((i * file.hours.length + k) * WORDS); }));
  const out = new Uint32Array(file.people.length * file.hours.length * WORDS), EACH = 12; let at = 0, back = 0;
  await new Promise((done, no) => { for (let i = 0; i < many; i++) { const w = new Worker(fileURLToPath(import.meta.url), {workerData: data}), give = () => { if (at >= places.length) return void w.terminate(); const from = at; at += EACH; w.postMessage({from, list: places.slice(from, from + EACH)}); }; w.on('error', no); w.on('message', m => { m.out.forEach((v, q) => out.set(v, where[m.from + q])); back += m.out.length; give(); if (back >= places.length) done(); }); give(); } });
  writeFileSync(new URL('places.bin', own), out); writeFileSync(new URL('places.json', own), JSON.stringify(file)); console.log(`${places.length} places, ${((Date.now() - began) / 1000).toFixed(0)} s`);
}
