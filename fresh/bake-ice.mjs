// The ice that fell on her decks: works out, once, how every piece leaves the berg, flies,
// strikes, breaks, slides and comes to rest, and writes it all down for app/deck-ice.ts.
//
//   node fresh/bake-ice.mjs            -> fresh/app/deck-ice.bin (about a minute; the decks are kept in fresh/out)
//   node fresh/bake-ice.mjs --field    looks at the decks anew
//
// Where it lay and how much: crew/props/iceberg.md. In short: along the starboard side of the
// forward well deck, thickest a metre or so inside the bulwark (Boxhall, Peuchen, Scarrott,
// Jewell, Collins), a little on the forecastle head (Fleet); splinters up to the size of a head
// (Archer) or a small basin (Boxhall); a strip 4 to 4 1/2 feet wide by the rail, 1 1/2 to 2 inches
// thick, "shell ice, soft ice", which crunched underfoot (Peuchen): with its hollows half a ton to a ton; "about a couple of tons" (Lucas), "a little" (Haines, Pitman).
//
// Each piece is a stiff body with a true shape. The decks are a net of heights, 5 cm apart, taken
// from the ship as she is drawn, so nothing comes to rest where something stands.
// Inferred: the speed the pieces leave the berg with, friction, how they break.
import {readFileSync, writeFileSync, existsSync, mkdirSync} from 'node:fs';
import {gunzipSync, gzipSync} from 'node:zlib';
import {bergAt, placed} from './ship/berg-way.mjs';

const here = f => new URL(f, import.meta.url), PACK = '../public/fresh-draft/', raw = f => { const b = readFileSync(here(f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
let seed = 1912; const R = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const between = (a, b) => a + (b - a) * R(), bell = () => (R() + R() + R() + R() - 2) / 1.155 * .577 * 2; // about 0, spread about 1
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, less = (a, b) => a.map((v, i) => v - b[i]);

// --- the decks ----------------------------------------------------------------------
const CELL = .05, X0 = 204, X1 = 238, Y0 = -13.4, Y1 = 13.4, NX = Math.round((X1 - X0) / CELL), NY = Math.round((Y1 - Y0) / CELL), GONE = -99, STEM = 220.95;
const kept = here('out/deck-ice-field.bin'); let field;
if (existsSync(kept) && !process.argv.includes('--field')) field = new Float32Array(raw('out/deck-ice-field.bin'));
else {
  const {Solid} = await import('./app/solid.ts'), solid = new Solid(JSON.parse(readFileSync(here(PACK + 'ship.json'), 'utf8')), raw(PACK + 'geometry.bin'), raw(PACK + 'kinds.bin'), raw(PACK + 'spots.bin')); field = new Float32Array(NX * NY).fill(GONE);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const x = X0 + (i + .5) * CELL, y = Y0 + (j + .5) * CELL, fore = x > STEM; if (fore && y > -2) continue; // over there nothing falls
    const top = fore ? 25.6 : 22.9, h = solid.cast([x, y, top], [0, 0, -1], 9); if (h && top - h.t > (fore ? 23 : 20)) field[j * NX + i] = top - h.t;
  }
  mkdirSync(here('out/'), {recursive: true}); writeFileSync(kept, Buffer.from(field.buffer));
}
// The light that is baked on the planks, of the open sky and of the lamps, a quarter of a metre apart: the ice takes its own from it.
const GRID = .25, LX = Math.round((X1 - X0) / GRID), LY = Math.round((Y1 - Y0) / GRID), lightAt = here('out/deck-ice-light.bin'); let shone;
if (existsSync(lightAt) && !process.argv.includes('--field')) shone = new Float32Array(raw('out/deck-ice-light.bin'));
else {
  const {Solid} = await import('./app/solid.ts'), solid = new Solid(JSON.parse(readFileSync(here(PACK + 'ship.json'), 'utf8')), raw(PACK + 'geometry.bin'), raw(PACK + 'kinds.bin'), raw(PACK + 'spots.bin')), baked = new Uint8Array(raw(PACK + 'light.bin')), m = solid.ship; shone = new Float32Array(LX * LY * 6); const has = new Uint8Array(LX * LY);
  for (let j = 0; j < LY; j++) for (let i = 0; i < LX; i++) {
    const x = X0 + (i + .5) * GRID, y = Y0 + (j + .5) * GRID, h = solid.cast([x, y, x > STEM ? 25.6 : 22.9], [0, 0, -1], 9, false); if (!h) continue;
    const v = [0, 1, 2].map(k => m.i[solid.corner + k]), P = v.map(k => [m.f[k * 8], m.f[k * 8 + 1]]), area = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), all = area(...P); if (Math.abs(all) < 1e-9) continue;
    const w = [area([x, y], P[1], P[2]) / all, area(P[0], [x, y], P[2]) / all, area(P[0], P[1], [x, y]) / all]; for (let k = 0; k < 3; k++) for (let s = 0; s < 2; s++) { const o = v[k] * 8 + s * 4, e = 2 ** (baked[o + 3] - 136); for (let c = 0; c < 3; c++) shone[(j * LX + i) * 6 + s * 3 + c] += w[k] * baked[o + c] * e; } has[j * LX + i] = 1;
  }
  for (let round = 0; round < 8; round++) for (let j = 0; j < LY; j++) for (let i = 0; i < LX; i++) if (!has[j * LX + i]) { const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [i + a, j + b]).find(([a, b]) => a >= 0 && b >= 0 && a < LX && b < LY && has[b * LX + a]); if (n) { shone.copyWithin((j * LX + i) * 6, (n[1] * LX + n[0]) * 6, (n[1] * LX + n[0]) * 6 + 6); has[j * LX + i] = 1; } }
  writeFileSync(lightAt, Buffer.from(shone.buffer));
}
{ const say = (x, y) => Array.from(shone.subarray((Math.floor((y - Y0) / GRID) * LX + Math.floor((x - X0) / GRID)) * 6).subarray(0, 6)).map(v => v.toFixed(3)).join(' '); console.log('light on the planks, sky then lamps:', say(210, -8), '|', say(219, -6), '|', say(215, -11)); }
const heightAt = (x, y) => { const i = Math.floor((x - X0) / CELL), j = Math.floor((y - Y0) / CELL); return i < 0 || i >= NX || j < 0 || j >= NY ? (x < X0 && Math.abs(y) < 13 ? 40 : GONE) : field[j * NX + i]; };

// --- the shapes ---------------------------------------------------------------------
// Ice breaks in shells and edges: each a lump cut by some dozen planes, longest half 1.
function cut(faces, n, d) { // keeps what lies under the plane
  const rim = [], out = [];
  for (const f of faces) {
    const p = []; for (let i = 0; i < f.p.length; i++) { const a = f.p[i], b = f.p[(i + 1) % f.p.length], u = dot(a, n) - d, v = dot(b, n) - d; if (u <= 0) p.push(a); if (u * v < 0) { const k = u / (u - v), q = a.map((c, j) => c + (b[j] - c) * k); p.push(q); rim.push(q); } }
    if (p.length > 2) out.push({n: f.n, p});
  }
  if (rim.length > 2) { const m = [0, 1, 2].map(k => rim.reduce((s, q) => s + q[k], 0) / rim.length), e = unit(Math.abs(n[0]) < .8 ? cross(n, [1, 0, 0]) : cross(n, [0, 1, 0])), g = cross(n, e), turn = q => { const w = less(q, m); return Math.atan2(dot(w, g), dot(w, e)); }; const p = rim.sort((a, b) => turn(a) - turn(b)).filter((q, i, l) => Math.hypot(...less(q, l[(i + 1) % l.length])) > 1e-5); if (p.length > 2) out.push({n, p}); }
  return out;
}
function shape(many, flat) {
  let F = []; for (let k = 0; k < 3; k++) for (const s of [1, -1]) { const n = [0, 0, 0]; n[k] = s; const a = [0, 0, 0], b = [0, 0, 0]; a[(k + 1) % 3] = 1; b[(k + 2) % 3] = s; const at = (u, v) => n.map((c, i) => 1.2 * (c + a[i] * u + b[i] * v)); F.push({n, p: [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)]}); }
  const size = [1, between(.62, .95), flat ? between(.28, .45) : between(.5, .85)];
  for (let i = 0; i < many; i++) { let z = between(-1, 1), a = between(0, 2 * Math.PI), r = Math.sqrt(1 - z * z); const n = unit([r * Math.cos(a) / size[0], r * Math.sin(a) / size[1], z / size[2]]), reach = Math.hypot(n[0] * size[0], n[1] * size[1], n[2] * size[2]); F = cut(F, n, reach * between(.62, .92)); }
  // The middle of its weight to the origin, the longest half to 1.
  let V = 0; const m = [0, 0, 0]; for (const f of F) for (let i = 1; i + 1 < f.p.length; i++) { const v = dot(f.p[0], cross(f.p[i], f.p[i + 1])) / 6; V += v; for (let k = 0; k < 3; k++) m[k] += v * (f.p[0][k] + f.p[i][k] + f.p[i + 1][k]) / 4; }
  const far = Math.max(...F.flatMap(f => f.p.map(q => Math.hypot(...less(q, m.map(v => v / V)))))); for (const f of F) f.p = f.p.map(q => less(q, m.map(v => v / V)).map(v => v / far));
  const corners = []; for (const f of F) f.at = f.p.map(q => { let i = corners.findIndex(c => Math.hypot(...less(c, q)) < 1e-3); if (i < 0) i = corners.push(q) - 1; return i; }).filter((v, i, l) => v !== l[(i + 1) % l.length]);
  return {faces: F.filter(f => f.at.length > 2), corners, volume: V / far ** 3};
}
const LUMPS = 14, CRUMBS = 6, shapes = Array.from({length: LUMPS + CRUMBS}, (_, i) => i < LUMPS ? shape(i % 3 ? 13 : 10, i % 2 === 0) : shape(5, i % 2 === 0));
// For the eye each is a worn body inside those planes, as broken berg ice is on a beach (crew/props/iceberg.md): edges
// run round, some sharp still and some nearly a pebble, and shells are broken out of its sides. It stays within the
// planes, so what was worked out for them holds. No R() in here: the way of every piece must not change with its looks.
const ball = turns => { // an even net over a ball
  const g = (1 + Math.sqrt(5)) / 2, P = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map(unit);
  let T = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let n = 0; n < turns; n++) { const at = new Map(), half = (a, b) => { const k = a < b ? a + ',' + b : b + ',' + a; if (!at.has(k)) at.set(k, P.push(unit(P[a].map((v, i) => v + P[b][i]))) - 1); return at.get(k); }; T = T.flatMap(([a, b, c]) => { const d = half(a, b), e = half(b, c), f = half(c, a); return [[a, d, f], [d, b, e], [f, e, c], [d, e, f]]; }); }
  return {P, T};
};
// Three nets for every lump, as fine as its size asks for: from 20 cm long, from 10 cm, and under that. A piece keeps its own.
const meshes = [...[3, 2, 1].flatMap(turns => shapes.slice(0, LUMPS).map((_, k) => [k, turns])), ...shapes.slice(LUMPS).map((_, i) => [LUMPS + i, 1])], meshOf = b => b.k < LUMPS ? b.k + LUMPS * (b.size >= .1 ? 0 : b.size >= .05 ? 1 : 2) : b.k + LUMPS * 2;
const verts = [], tris = [], runs = meshes.map(([k, turns]) => {
  const s = shapes[k], from = tris.length, start = verts.length, lump = k < LUMPS, net = ball(turns), sharp = lump ? [60, 26, 12, 40, 18][k % 5] : 40, chance = i => { const v = Math.sin((k + 1) * 127.1 + i * 311.7) * 43758.5453; return v - Math.floor(v); };
  const planes = s.faces.map(f => ({n: f.n, d: Math.max(1e-3, f.p.reduce((t, q) => t + dot(q, f.n), 0) / f.p.length)}));
  // Shells: round hollows, wide or narrow; and a slow waviness from melting under water.
  const hollows = Array.from({length: lump ? 9 : 0}, (_, i) => { const z = chance(i * 5) * 2 - 1, a = chance(i * 5 + 1) * 6.283, r = Math.sqrt(1 - z * z); return {n: [r * Math.cos(a), r * Math.sin(a), z], wide: i < 4 ? .20 + .35 * chance(i * 5 + 2) : .04 + .10 * chance(i * 5 + 2), deep: i < 4 ? .14 + .20 * chance(i * 5 + 3) : .06 + .10 * chance(i * 5 + 3)}; });
  const P = net.P.map(n => {
    let r = planes.reduce((t, p) => t + Math.max(0, dot(n, p.n) / p.d) ** sharp, 0) ** (-1 / sharp);
    for (const h of hollows) r *= 1 - h.deep * Math.max(0, 1 - (1 - dot(n, h.n)) / h.wide); // a scoop with a crisp rim
    if (lump) r *= .975 + .025 * Math.sin(n[0] * 7 + k) * Math.sin(n[1] * 8 + k * 2) * Math.sin(n[2] * 6 + k * 3); return n.map(v => v * r);
  }), N = P.map(() => [0, 0, 0]);
  for (const t of net.T) { const n = cross(less(P[t[1]], P[t[0]]), less(P[t[2]], P[t[0]])); for (const i of t) for (let j = 0; j < 3; j++) N[i][j] += n[j]; tris.push(...t.map(i => i + start)); }
  P.forEach((p, i) => verts.push([...p, ...unit(N[i])]));
  return [from, tris.length - from];
});
// All triangles look outward: the strips and caps are turned by their own faces.
for (let i = 0; i < tris.length; i += 3) { const [a, b, c] = [0, 1, 2].map(k => verts[tris[i + k]]), n = cross(less(b.slice(0, 3), a.slice(0, 3)), less(c.slice(0, 3), a.slice(0, 3))), o = [0, 1, 2].map(k => a[k + 3] + b[k + 3] + c[k + 3]); if (dot(n, o) < 0) [tris[i + 1], tris[i + 2]] = [tris[i + 2], tris[i + 1]]; }

// --- off the berg -------------------------------------------------------------------
const near = []; { const b = gunzipSync(readFileSync(here('app/berg.bin'))), n = b.readUInt32LE(0), head = JSON.parse(b.subarray(4, 4 + n)); for (let i = 0; i < head.corners; i += 3) { const o = 4 + n + i * 24, p = [0, 2, 4].map(d => b.readInt16LE(o + d) * head.unit); if (p[2] > 10 && b.readInt8(o + 9) > 25) near.push(p); } }
const G = 9.81, DENSE = 880, bodies = [];
const birth = (t, p, v, size, k, q) => { const s = shapes[k], b = {t, p: [...p], v: [...v], q: q ?? unit([bell(), bell(), bell(), bell()]), w: [bell(), bell(), bell()].map(c => c * Math.min(7, .9 / size)), size, k, m: DENSE * s.volume * size ** 3, still: 0, keys: [], live: true, white: Math.max(0, Math.min(1, R() < .3 ? between(0, .35) : between(.55, 1))), whole: size > .09, tone: R()}; b.I = .4 * b.m * (.72 * size) ** 2; bodies.push(b); return b; };
let shed = 0;
for (let tries = 0; shed < 460 && tries < 900000; tries++) {
  const fore = shed % 16 === 0, t = fore ? between(.9, 2.6) : between(1.9, 5), from = placed(bergAt(t), near[Math.floor(R() * near.length)]); if (from[2] < (fore ? 25.5 : 23.6) || from[2] > 31.5 || from[1] > -12.4 || from[1] < -21) continue;
  // Where it will come down: a metre or two inside her bulwark most of all, now and then farther, and as many again fall short and go down her side.
  const x = fore ? between(223, 236) : between(204.8, 220.4), side = fore ? 11.4 - (x - 221) * .28 : 12.9 - (x - 206) * .105, y = -side + (R() < .15 ? between(-1.6, .5) : .55 + .5 * Math.abs(bell()) + (R() < .10 ? between(0, 3) : 0));
  const up = between(-1.2, 1.6), drop = from[2] - (fore ? 24.2 : 21.1), T = (up + Math.sqrt(up * up + 2 * G * drop)) / G, v = [(x - from[0]) / T, (y - from[1]) / T, up];
  if (v[1] > 7.2 || v[0] > 1.5 || v[0] < -6) continue; // the berg goes aft past her at 11 m a second; what her side tears loose has part of that
  birth(t, from, v, Math.min(fore ? .16 : .32, .092 * (1 - R() * .985) ** (-1 / 2.1)), Math.floor(R() * LUMPS)); shed++;
}

// --- flight, blows and rest -----------------------------------------------------------
const STEP = 1 / 600, END = 16; let clock = Math.min(...bodies.map(b => b.t)); clock = Math.floor(clock * 30) / 30; const START = clock;
const rot = (q, v) => { const [x, y, z, w] = q, u = [x, y, z], a = cross(u, v), b = cross(u, a); return [0, 1, 2].map(i => v[i] + 2 * (w * a[i] + b[i])); };
const note = (b, t) => b.keys.push([t, ...b.p, ...b.q]);
function breaks(b, t, hard) {
  b.live = false; b.end = t; note(b, t); let left = b.m; const share = Math.min(.8, .30 + hard * .06);
  const give = (size, k, far) => { const o = rot(b.q, unit([bell(), bell(), bell()]).map(c => c * b.size * far)); o[2] = Math.max(o[2], size - b.size * .4); const c = birth(t, b.p.map((v, i) => v + o[i]), [b.v[0] * .45 + o[0] / b.size * between(.4, 2.2), b.v[1] * .16 + o[1] / b.size * between(.4, 2.2), Math.max(b.v[2], 0) + between(.2, 1.9)], size, k); c.white = Math.max(0, Math.min(1, b.white + bell() * .12)); c.whole = size > .15; left -= c.m; return c; };
  give(Math.min(b.size * (1 - share * .6), between(.17, .23)), Math.floor(R() * LUMPS), .12);
  for (let i = 0; i < 9 && left > b.m * .12; i++) give(Math.max(.014, b.size * between(.16, .52)), Math.floor(R() * LUMPS), .6);
  const many = Math.min(24, Math.round(4 + b.size * 85)); for (let i = 0; i < many; i++) give(between(.005, .012) * (1 + 1.6 * R() ** 4), LUMPS + Math.floor(R() * CRUMBS), .7);
}
const onRail = p => p[0] < STEM && p[1] < -(12.9 - (p[0] - 206) * .105) + .75 && heightAt(p[0], p[1]) > 20.9 + (p[0] - 205) * .0286 + .14;
let beat = 0; const lost = {side: 0};
for (; clock < END; clock += STEP, beat++) {
  let any = false; const cells = new Map(), awake = [];
  for (const b of bodies) { if (!b.live || b.t > clock) continue; if (b.size > .03 && b.p[2] < 25) { const key = Math.floor(b.p[0] / .5) + ',' + Math.floor(b.p[1] / .5); const l = cells.get(key); if (l) l.push(b); else cells.set(key, [b]); } if (!b.asleep) { awake.push(b); any = true; } }
  if (!any && bodies.every(b => b.t <= clock)) break;
  for (const b of awake) {
    if (!b.keys.length) note(b, b.t);
    b.v[2] -= G * STEP; for (let i = 0; i < 3; i++) b.p[i] += b.v[i] * STEP;
    const [x, y, z, w] = b.q, [a, c, d] = b.w, h = STEP / 2; b.q = unit([x + h * (a * w + c * z - d * y), y + h * (c * w + d * x - a * z), z + h * (d * w + a * y - c * x), w - h * (a * x + c * y + d * z)]);
    if (b.p[2] < 10.2) { b.live = false; b.end = clock; b.fell = true; lost.side++; note(b, clock); continue; }
    if (b.p[2] < 26.5) {
      // Lumps push one another aside.
      if (b.size > .03) { const i0 = Math.floor(b.p[0] / .5), j0 = Math.floor(b.p[1] / .5); for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) for (const o of cells.get(i + ',' + j) ?? []) { if (o === b) continue; const e = less(b.p, o.p), l = Math.hypot(...e) || 1e-6, deep = .74 * (b.size + o.size) - l; if (deep <= 0) continue; b.leans = clock; const k = o.m / (o.m + b.m), n = e.map(v => v / l), vn = dot(less(b.v, o.v), n); for (let g = 0; g < 3; g++) { b.p[g] += n[g] * Math.min(deep, .02) * k * .3; if (vn < 0) b.v[g] -= n[g] * vn * k * 1.1; } if (o.asleep && b.m > o.m * .4 && -vn > .5) { o.asleep = false; o.still = 0; } } }
      const hits = []; for (const c of shapes[b.k].corners) { const r = rot(b.q, c).map(v => v * b.size), px = b.p[0] + r[0], py = b.p[1] + r[1], deep = heightAt(px, py) - b.p[2] - r[2]; if (deep > 0) hits.push([deep, r, px, py]); }
      hits.sort((a, b) => b[0] - a[0]); let hard = 0, push = [0, 0, 0];
      for (const [deep, r, px, py] of hits.slice(0, 4)) {
        let n = [0, 0, 1], away = Math.min(deep, .05);
        if (deep > .07) { // a wall, or the side of something: out by the way that is free
          const top = b.p[2] + r[2] + .02; let best = 1; for (let g = 1; g < 9 && best === 1; g++) for (const [ex, ey] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (heightAt(px + ex * g * CELL, py + ey * g * CELL) < top) { n = [ex, ey, 0]; best = 0; away = Math.min(g * CELL, .06); if (dot(n, b.v) <= 0) break; }
        }
        const at = b.v.map((v, i) => v + cross(b.w, r)[i]), vn = dot(at, n); push = push.map((v, i) => Math.abs(n[i] * away) > Math.abs(v) ? n[i] * away : v); if (vn >= 0) continue; hard = Math.max(hard, -vn);
        const rn = cross(r, n), j = -(1 + (vn < -.7 ? .22 : 0)) * vn / (1 / b.m + dot(rn, rn) / b.I), slip = at.map((v, i) => v - vn * n[i]), sl = Math.hypot(...slip); let J = n.map(v => v * j);
        if (sl > 1e-4) { const e = slip.map(v => v / sl), re = cross(r, e), f = Math.min(.42 * j, sl / (1 / b.m + dot(re, re) / b.I)); J = J.map((v, i) => v - e[i] * f); }
        const L = cross(r, J); for (let i = 0; i < 3; i++) { b.v[i] += J[i] / b.m; b.w[i] += L[i] / b.I; }
      }
      for (let i = 0; i < 3; i++) b.p[i] += push[i] * .35;
      if (hits.length) { const g = Math.exp(-STEP * 2.2); b.w = b.w.map(v => v * g); }
      if (b.whole && hard > (b.size > .22 ? 1.2 : 3) && (b.size > .12 || bodies.length < 9000)) { breaks(b, clock, hard); continue; } if (hard > 3) b.whole = false;
      const age = clock - b.t, calm = age > 7 ? 9 : .07 + .06 * Math.max(0, age - 2), rail = hits.length > 0 && onRail(b.p); // heaps that go on settling by hairs are let be
      if (rail) b.v[1] += (b.tone < .5 && heightAt(b.p[0], b.p[1]) > 21.9 ? -1 : 1) * 8 * STEP; // nothing stays on the rail, or hangs on the bulwark and its stays
      if (!rail && (hits.length || b.leans === clock) && Math.hypot(...b.v) < calm && Math.hypot(...b.w) * b.size < calm) { if ((b.still += STEP) > .12) { b.asleep = true; note(b, clock); continue; } } else b.still = 0;
    }
    if (beat % (b.k < LUMPS ? 20 : 40) === 0) note(b, clock);
  }
}
// At rest nothing is in anything: each stands on its lowest corner. What still moves or hangs is settled now.
const lowest = b => { let m = 1e9; for (const c of shapes[b.k].corners) { const r = rot(b.q, c), h = heightAt(b.p[0] + r[0] * b.size, b.p[1] + r[1] * b.size); m = Math.min(m, b.p[2] + r[2] * b.size - h); } return m; };
let left = bodies.filter(b => b.live); const odd = [];
for (const b of left) { if (!b.asleep) note(b, clock); const under = heightAt(b.p[0], b.p[1]), low = lowest(b); if (under < 20 || low < -.10 || low > .25 || onRail(b.p)) { odd.push(b); b.live = false; b.keys = []; continue; } b.p[2] -= low - .001; b.keys.at(-1)[3] = b.p[2]; b.ground = under; }
left = bodies.filter(b => b.live);

// --- the later hours ------------------------------------------------------------------
// As she goes down by the head and leans, what lies loose slides when the slope beats its friction:
// wet ice on wet planks, .07 to .16 (inferred). It goes to the low side until something stops it.
const flood = JSON.parse(readFileSync(here(PACK + 'flood/flood.json'))), pose = (() => { const [o, n] = flood.at.pose; return new Float32Array(raw(PACK + 'flood/flood.bin').slice(o, o + n)); })();
const poseAt = t => { let a = 0, b = pose.length / 4 - 1; while (b - a > 1) { const m = a + b >> 1; if (pose[m * 4] <= t) a = m; else b = m; } const k = Math.max(0, Math.min(1, (t - pose[a * 4]) / (pose[b * 4] - pose[a * 4]))); return [2, 3].map(i => pose[a * 4 + i] * (1 - k) + pose[b * 4 + i] * k); };
let slid = 0;
for (const b of left) {
  const hold = between(.07, .16), reach = b.size * .7; b.home = [...b.p];
  for (let t = 900; t < 8400; t += 60) {
    const [trim, list] = poseAt(t), slope = Math.hypot(trim, list); if (slope < hold) continue;
    // Down the slope is where the sea stands higher in her: +trim forward, +list to port.
    const e = [trim / slope, list / slope], [x0, y0] = b.p; let x = x0, y = y0, g = heightAt(x, y), s = 0; const free = (u, v) => [[0, 0], [reach, 0], [-reach, 0], [0, reach], [0, -reach]].every(([p, q]) => { const h = heightAt(u + p, v + q); return h > 20 && Math.abs(h - g) < .025 + Math.hypot(p, q) * .06; });
    while (s < 24) { const n = s < 1e-6 && !free(x, y); if (n) break; const go = [[x + e[0] * .04, y + e[1] * .04], [x + e[0] * .04, y], [x, y + e[1] * .04]].find(([u, v]) => (Math.abs(u - x) + Math.abs(v - y)) > .012 && free(u, v)); if (!go) break; s += Math.hypot(go[0] - x, go[1] - y); [x, y] = go; g = heightAt(x, y); if (s % .5 < .04) b.path = (b.path ?? []).concat([[x, y, g, s]]); }
    const path = b.path; b.path = null; if (s < .08) continue; const t0 = t + R() * 50, speed = between(.25, .8), rise = b.p[2] - b.ground; b.keys.push([t0, ...b.p, ...b.q]); for (const [u, v, h, l] of path ?? []) b.keys.push([t0 + l / speed, u, v, h + rise, ...b.q]); b.p = [x, y, g + rise]; b.ground = g; b.keys.push([t0 + s / speed + .2, ...b.p, ...b.q]); slid++;
  }
}

// --- written down ---------------------------------------------------------------------
// Of the way each went only what a straight line between two moments would miss.
const thin = k => { const keep = [0], bad = (a, b, i) => { const f = (k[i][0] - k[a][0]) / (k[b][0] - k[a][0] || 1); let d = 0; for (let j = 1; j < 4; j++) d = Math.max(d, Math.abs(k[a][j] + (k[b][j] - k[a][j]) * f - k[i][j])); const s = Math.sign(dot4(k[a], k[b])) || 1, q = [4, 5, 6, 7].map(j => k[a][j] + (k[b][j] * s - k[a][j]) * f), l = Math.hypot(...q); return Math.max(d / .004, (1 - Math.abs(q.reduce((t, v, j) => t + v / l * k[i][j + 4], 0))) / .002); }, go = (a, b) => { let w = 1, m = -1; for (let i = a + 1; i < b; i++) { const e = bad(a, b, i); if (e > w) { w = e; m = i; } } if (m > 0) { go(a, m); go(m, b); } else keep.push(b); }, dot4 = (p, q) => p[4] * q[4] + p[5] * q[5] + p[6] * q[6] + p[7] * q[7]; if (k.length > 1) go(0, k.length - 1); return keep.map(i => k[i]); };
const shown = bodies.filter(b => b.keys.length > 1).sort((a, b) => meshOf(a) - meshOf(b)), rows = new Float32Array(shown.length * 8), rowsU = new Uint32Array(rows.buffer), rowsS = new Int16Array(rows.buffer), all = [];
// How the planks slope where it lies, by 1/65534, for the wet round it; -32768 where they are not even.
const lying = b => { const [x, y] = b.home, r = Math.max(.1, b.size * 1.6), h = (u, v) => heightAt(x + u * r, y + v * r), g = heightAt(x, y), a = (h(1, 0) - h(-1, 0)) / 2 / r, c = (h(0, 1) - h(0, -1)) / 2 / r; return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([u, v]) => Math.abs(h(u, v) - g - (a * u + c * v) * r) > .012) || Math.abs(a) > .2 || Math.abs(c) > .2 ? [-32768, 0] : [Math.round(a * 65534), Math.round(c * 65534)]; }; const counts = meshes.map(() => 0);
shown.forEach((b, i) => { const k = thin(b.keys); rowsU.set([all.length, k.length], i * 8); rows.set([b.size, b.white, b.tone, b.live ? 1e9 : b.end, 0, b.live ? b.p[2] - b.ground : 0], i * 8 + 2); rowsS.set(b.live ? lying(b) : [-32768, 0], i * 16 + 12); counts[meshOf(b)]++; all.push(...k); });
const keysT = new Float32Array(all.length), keysP = new Int16Array(all.length * 8); all.forEach((k, i) => { keysT[i] = k[0]; keysP.set([(k[1] - 221) / 40, k[2] / 40, (k[3] - 21) / 40, 0, ...k.slice(4)].map(v => Math.round(Math.max(-1, Math.min(1, v)) * 32767)), i * 8); });
const vb = Buffer.alloc(verts.length * 12); verts.forEach((v, i) => { for (let k = 0; k < 3; k++) { vb.writeInt16LE(Math.round(v[k] * 32767), i * 12 + k * 2); vb.writeInt8(Math.round(v[k + 3] * 127), i * 12 + 8 + k); } });
const firsts = left.map(b => b.home), big = shown.map((b, i) => [b, i]).filter(([b]) => b.live && b.size >= .035);
const settled = Math.max(...bodies.map(b => b.live ? b.keys.filter(k => k[0] < 60).at(-1)[0] : b.end ?? 0)), stirs = Math.min(...all.filter(k => k[0] > 600).map(k => k[0]), 1e9);
const head = {from: START, settled, stirs, pieces: shown.length, keys: all.length, corners: verts.length, triangles: tris.length / 3, lumps: LUMPS * 3, runs: runs.map((r, i) => [...r, counts[i]]), light: [X0, Y0, GRID, LX, LY], origin: [221, 0, 21], reach: 40,
  // Pieces of a size for a hand or a foot, as they lie at 23.41: number of the row, place of the middle, longest side in metres, kilograms.
  loose: big.map(([b, i]) => ({row: i, p: b.home.map(v => +v.toFixed(3)), long: +(b.size * 2).toFixed(3), kg: +b.m.toFixed(3)}))};
const text = Buffer.from(JSON.stringify(head)), pad = Buffer.alloc((4 - (text.length + 4) % 4) % 4, 32), n = Buffer.alloc(4); n.writeUInt32LE(text.length + pad.length);
const OUT = here(process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : 'app/deck-ice.bin'); // --out: a trial, beside the one in use
writeFileSync(OUT, gzipSync(Buffer.concat([n, text, pad, Buffer.from(rows.buffer), Buffer.from(keysT.buffer), Buffer.from(keysP.buffer), vb, Buffer.from(new Uint32Array(tris).buffer), Buffer.from(shone.buffer)]), {level: 9}));
const kg = left.reduce((s, b) => s + b.m, 0), long = left.map(b => b.size * 2).sort((a, b) => b - a), inside = left.filter(b => b.home[0] < STEM), off = inside.map(b => 12.9 - (b.home[0] - 206) * .105 + b.home[1]).sort((a, b) => a - b), at = q => off[Math.floor(q * (off.length - 1))].toFixed(2);
console.log(`${shed} left the berg, ${lost.side} pieces fell down her side, ${left.length} lie on deck (${left.length - inside.length} on the forecastle head), ${Math.round(kg)} kg; odd ones taken away: ${odd.length}`);
{ const all = shown.length, under = left.filter(b => b.home && lowest({...b, p: b.home}) < -.02).length; console.log('pieces', all, '| more than 2 cm inside something where they first lay:', under); }
console.log('longest', long.slice(0, 8).map(v => v.toFixed(2)).join(' '), '| over 7 cm:', head.loose.length, '| from the bulwark, metres:', at(.1), at(.5), at(.9), at(1), '| along', [0, .1, .5, .9, 1].map(q => inside.map(b => b.home[0]).sort((a, b) => a - b)[Math.floor(q * (inside.length - 1))].toFixed(1)).join(' '));
console.log('still from', settled.toFixed(1), 's; first slides', stirs.toFixed(0), 's,', slid, 'slides;', all.length, 'keys;', (readFileSync(OUT).length / 1e6).toFixed(2), 'MB');
