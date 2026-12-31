// Where people can stand on the open decks, for fresh/app/crowd.ts:
//   node fresh/people-map.mjs [pack] [threads]      -> public/fresh-people/<pack>.map.json, .map.bin
//
// The boat deck and the promenade of A deck are cut into squares of .25 m. A square counts if the
// walker of the page (walker.ts), upright, .48 broad, stands on it and touches nothing. Then how far
// it is to the nearest square where he cannot, where the rails are that one can lean on, and what
// of the sky is seen from there: people carry no baked light, so they are told it (people.wgsl).
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {Worker, isMainThread, parentPort, workerData} from 'node:worker_threads';
import {fileURLToPath} from 'node:url';
import {Solid} from './app/solid.ts';
import {Walker} from './app/walker.ts';

const CELL = .25, LIGHT = 1, X0 = 20, Y0 = -15, NX = 860, NY = 120;
// Looks for the light: 14 to each of six sides, by the cosine.
const golden = Math.PI * (3 - Math.sqrt(5)), LOOKS = Array.from({length: 48}, (_, i) => { const z = 1 - (i + .5) / 24, r = Math.sqrt(1 - z * z), a = i * golden; return [r * Math.cos(a), r * Math.sin(a), z]; });
const SIDES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

if (!isMainThread) {
  const {pack, geometry, kinds, spots} = workerData, s = new Solid(pack, geometry, kinds, spots), w = new Walker(s, []);
  const stands = (x, y, z) => {
    w.at = [x, y, z]; w.look(true); w.hold(null); const f = w.floor(); if (f < z - .45) return null; w.at[2] = f; w.ground = true; if (w.touches()) return null;
    // Not on a bench, a coaming or a skylight: his foot's breadth about him the floor is as high.
    for (const [a, b] of [[.1, 0], [-.1, 0], [0, .1], [0, -.1]]) { w.at = [x + a, y + b, f]; const g = w.floor(); if (Math.abs(g - f) > .06) return null; }
    return f;
  };
  // A rail outward of here: the highest thing met between knee and breast, free above it.
  const rail = (x, y, z, dx, dy) => {
    if (s.cast([x, y, z + 1.35], [dx, dy, 0], 2.5)) return null; let top = 0, near = 0;
    for (let h = 1.28; h > .8; h -= .015) { const t = s.cast([x, y, z + h], [dx, dy, 0], .85); if (t) { top = h; near = t.t; break; } }
    if (!top) return null; const d = s.cast([x + dx * (near + .05), y + dy * (near + .05), z + 1.35], [0, 0, -1], .7); if (!d) return null; top = 1.35 - d.t; if (top < .85 || top > 1.2) return null;
    let far = near; for (let q = near + .02; q < near + .3; q += .02) { const k = s.cast([x + dx * q, y + dy * q, z + 1.35], [0, 0, -1], .7); if (!k || Math.abs(1.35 - k.t - top) > .03) break; far = q; }
    return [(near + far) / 2, top, far - near];
  };
  parentPort.on('message', ({kind, list}) => parentPort.postMessage({kind, out: list.map(q => {
    if (kind === 'stand') return stands(...q);
    if (kind === 'rail') return rail(...q);
    const [x, y, z] = q, see = new Float64Array(6), all = new Float64Array(6);
    for (const d of LOOKS) { const hit = s.cast([x, y, z + 1.25], d, 60); SIDES.forEach((n, i) => { const c = n[0] * d[0] + n[1] * d[1] + n[2] * d[2]; if (c > 0) { all[i] += c; if (!hit) see[i] += c; } }); }
    return [...see].map((v, i) => Math.round(v / all[i] * 255));
  })}));
} else {
  const name = process.argv[2] ?? 'fresh-v7', many = +(process.argv[3] ?? 10), dir = new URL(`../public/${name}/`, import.meta.url), began = Date.now();
  const read = n => { const b = readFileSync(new URL(n, dir)), s = new SharedArrayBuffer(b.byteLength); new Uint8Array(s).set(b); return s; };
  const pack = JSON.parse(readFileSync(new URL('ship.json', dir), 'utf8')), files = {geometry: read('geometry.bin'), kinds: read('kinds.bin'), spots: read('spots.bin')};
  const workers = Array.from({length: many}, () => new Worker(fileURLToPath(import.meta.url), {workerData: {pack, ...files}}));
  const ask = (kind, list, each = 100) => new Promise((done, no) => {
    const out = new Array(list.length); let at = 0, back = 0; if (!list.length) return done(out);
    for (const k of workers) { k.removeAllListeners(); k.on('error', no); let from = 0; const give = () => { if (at >= list.length) return; from = at; at += each; k.postMessage({kind, list: list.slice(from, from + each)}); }; k.on('message', m => { m.out.forEach((v, i) => { out[from + i] = v; }); back += m.out.length; if (back >= list.length) done(out); else give(); }); give(); }
  });
  const solid = new Solid(pack, files.geometry, files.kinds, files.spots), w = new Walker(solid, []), layers = [];
  for (const [deck, view] of [['boat', 'boatdeck'], ['A', 'promenade']]) {
    if (!w.place(pack.views[view].eye, 6)) throw Error('Nothing to stand on at ' + view);
    // Outward from there in rings, so that each square is asked from the height of its neighbour: decks have sheer and camber.
    const z = new Float32Array(NX * NY).fill(NaN), tried = new Uint8Array(NX * NY), i0 = Math.round((w.at[0] - X0) / CELL), j0 = Math.round((w.at[1] - Y0) / CELL); let ring = [[i0, j0, w.at[2]]], n = 0; tried[j0 * NX + i0] = 1;
    while (ring.length) {
      const got = await ask('stand', ring.map(([i, j, h]) => [X0 + i * CELL, Y0 + j * CELL, h]), Math.max(8, Math.ceil(ring.length / many / 2))), next = [];
      ring.forEach(([i, j, h], k) => { const f = got[k]; if (f === null || Math.abs(f - h) > .16) return; z[j * NX + i] = f; n++; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b, c = v * NX + u; if (u < 0 || v < 0 || u >= NX || v >= NY || tried[c]) continue; tried[c] = 1; next.push([u, v, f]); } });
      ring = next;
    }
    // Metres to the nearest square where nobody can stand: two sweeps.
    const far = Float32Array.from(z, v => v === v ? 1e3 : 0), D = Math.SQRT2; const pull = (c, o, d) => { if (far[o] + d < far[c]) far[c] = far[o] + d; };
    for (let j = 1; j < NY - 1; j++) for (let i = 1; i < NX - 1; i++) { const c = j * NX + i; pull(c, c - 1, 1); pull(c, c - NX, 1); pull(c, c - NX - 1, D); pull(c, c - NX + 1, D); }
    for (let j = NY - 2; j > 0; j--) for (let i = NX - 2; i > 0; i--) { const c = j * NX + i; pull(c, c + 1, 1); pull(c, c + NX, 1); pull(c, c + NX + 1, D); pull(c, c + NX - 1, D); }
    // Rails: outward from the last square before one.
    const edge = []; for (let j = 1; j < NY - 1; j++) for (let i = 1; i < NX - 1; i += 2) { const c = j * NX + i; if (z[c] !== z[c]) continue; for (const b of [1, -1]) if (z[c + b * NX] !== z[c + b * NX]) edge.push([X0 + i * CELL, Y0 + j * CELL, z[c], 0, b]); }
    const got = await ask('rail', edge, 20), rails = edge.map((e, k) => got[k] && [+e[0].toFixed(2), +(e[1] + e[4] * got[k][0]).toFixed(3), +e[2].toFixed(3), e[4], +got[k][1].toFixed(3), +got[k][2].toFixed(3)]).filter(Boolean);
    // The light, metre by metre.
    const k = LIGHT / CELL, LX = Math.ceil(NX / k), LY = Math.ceil(NY / k), places = [], where = [];
    for (let j = 0; j < LY; j++) for (let i = 0; i < LX; i++) { let best = -1; for (let b = 0; b < k; b++) for (let a = 0; a < k; a++) { const c = (j * k + b) * NX + i * k + a; if (z[c] === z[c] && (best < 0 || far[c] > far[best])) best = c; } if (best >= 0) { places.push([X0 + best % NX * CELL, Y0 + Math.floor(best / NX) * CELL, z[best]]); where.push(j * LX + i); } }
    const light = new Uint8Array(LX * LY * 6), seen = await ask('light', places, 10); seen.forEach((v, q) => light.set(v, where[q] * 6));
    layers.push({deck, z, far: Uint8Array.from(far, v => Math.min(255, v * CELL * 50)), light, LX, LY, rails, n}); console.log(`${deck}: ${n} squares, ${(n * CELL * CELL).toFixed(0)} m2, ${rails.length} places at a rail, ${places.length} places for light; ${((Date.now() - began) / 1000).toFixed(0)} s`);
  }
  for (const k of workers) k.terminate();
  const out = new URL('../public/fresh-people/', import.meta.url); mkdirSync(out, {recursive: true}); const parts = [], decks = []; let at = 0;
  const put = a => { const from = at, b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = Buffer.alloc((4 - b.length % 4) % 4); parts.push(b, pad); at += b.length + pad.length; return from; };
  for (const l of layers) decks.push({deck: l.deck, z: put(l.z), far: put(l.far), light: put(l.light), rails: l.rails});
  writeFileSync(new URL(name + '.map.bin', out), Buffer.concat(parts)); writeFileSync(new URL(name + '.map.json', out), JSON.stringify({cell: CELL, x0: X0, y0: Y0, nx: NX, ny: NY, lx: layers[0].LX, ly: layers[0].LY, light: LIGHT, decks}));
}
