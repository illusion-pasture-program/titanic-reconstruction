// The galleries of the reciprocating engine room (fresh/ship/engine/galleries.mjs): a man of 1.8 m
// can walk them all, from the floor to the cylinder tops, past the engines at work; nothing he
// could fall through; no rail that runs into other metal.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {SETTINGS, loadProps} from '../fresh/ship/props.mjs';
import {lampKinds} from '../fresh/ship/rooms/machinery-kit.mjs';
import {engines, PILLARS} from '../fresh/ship/rooms/machinery-engines.mjs';
import {pumpKinds} from '../fresh/ship/rooms/machinery-turbine.mjs';
import {FLIGHTS, FLOOR, LOW, RAILS, STAGE, STEPS, TOPS, UPPER, decks, edges, railed} from '../fresh/ship/engine/galleries.mjs';

const was = SETTINGS.mesh; SETTINGS.mesh = true; test.after(() => { SETTINGS.mesh = was; });
const props = await loadProps(), s = new Ship(); s.kinds = new Ship(); s.props = props;
s.part({id: 'machinery', name: 'Machinery', parent: 'ship', region: 'machinery', material: 'machPlate', evidence: 'x', status: 'inferred'}); lampKinds(s); pumpKinds(s); engines(s);
const mine = s.parts.findIndex(p => p.id === 'machinery-er-galleries'), D = decks(PILLARS);

// All metal near the walks goes into cells of .03, each with the name of what is in it. What moves
// stands there in every place of its turn: ahead, in mid gear and astern.
const C = .03, LO = [81.3, -8.7, 3.4], N = [680, 580, 380], grid = new Uint16Array(N[0] * N[1] * N[2]), names = [''], ids = new Map();
const id = n => ids.get(n) ?? (ids.set(n, names.length), names.push(n) - 1);
// The rails, sorted by cells of .5 along the ship, and what comes too near to one.
const rails = RAILS(PILLARS), dots = rails.flatMap(({a, b, r}) => { const n = Math.ceil(Math.hypot(...a.map((v, k) => b[k] - v)) / .02); return Array.from({length: n + 1}, (_, i) => [...a.map((v, k) => v + (b[k] - v) * i / n), r + .008]); }), bins = Array.from({length: 45}, () => []), hit = new Map();
for (const d of dots) bins[Math.floor((d[0] - 81) * 2)].push(d);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], less = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], along = (a, u, s, v, t) => [a[0] + u[0] * s + v[0] * t, a[1] + u[1] * s + v[1] * t, a[2] + u[2] * s + v[2] * t];
function away(p, a, b, c) { // from a point to a triangle
  const u = less(b, a), v = less(c, a), w = less(p, a), d1 = dot(u, w), d2 = dot(v, w), far = q => Math.hypot(...less(p, q)); if (d1 <= 0 && d2 <= 0) return far(a);
  const x = less(p, b), d3 = dot(u, x), d4 = dot(v, x); if (d3 >= 0 && d4 <= d3) return far(b);
  const y = less(p, c), d5 = dot(u, y), d6 = dot(v, y); if (d6 >= 0 && d5 <= d6) return far(c);
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return far(along(a, u, d1 / (d1 - d3), v, 0));
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return far(along(a, u, 0, v, d2 / (d2 - d6)));
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 >= d3 && d5 >= d6) { const t = (d4 - d3) / (d4 - d3 + d5 - d6); return far(along(a, u, 1 - t, v, t)); }
  const k = va + vb + vc; return k ? far(along(a, u, vb / k, v, vc / k)) : far(a);
}
function take(name, own, a, b, c) {
  const lo = [0, 1, 2].map(k => Math.min(a[k], b[k], c[k])), hi = [0, 1, 2].map(k => Math.max(a[k], b[k], c[k])); for (let k = 0; k < 3; k++) if (hi[k] < LO[k] || lo[k] > LO[k] + N[k] * C) return;
  const what = id(name), n = Math.max(1, Math.ceil(Math.max(Math.hypot(...less(a, b)), Math.hypot(...less(b, c)), Math.hypot(...less(c, a))) / C));
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n, x = Math.floor((a[0] + (b[0] - a[0]) * u + (c[0] - a[0]) * v - LO[0]) / C), y = Math.floor((a[1] + (b[1] - a[1]) * u + (c[1] - a[1]) * v - LO[1]) / C), z = Math.floor((a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * v - LO[2]) / C); if (x >= 0 && y >= 0 && z >= 0 && x < N[0] && y < N[1] && z < N[2]) grid[(x * N[1] + y) * N[2] + z] = what; }
  if (own) return;
  for (let k = Math.max(0, Math.floor((lo[0] - .03 - 81) * 2)); k <= Math.min(44, Math.floor((hi[0] + .03 - 81) * 2)); k++) for (const d of bins[k]) if (d[1] > lo[1] - d[3] && d[1] < hi[1] + d[3] && d[2] > lo[2] - d[3] && d[2] < hi[2] + d[3] && d[0] > lo[0] - d[3] && d[0] < hi[0] + d[3] && !hit.has(name) && away(d, a, b, c) < d[3]) hit.set(name, d.slice(0, 3).map(v => v.toFixed(2)).join(' '));
}
for (let i = 0; i < s.idx.length; i += 3) { const p = s.vpart[s.idx[i]], at = k => { const v = s.idx[i + k] * 3; return [s.pos[v], s.pos[v + 1], s.pos[v + 2]]; }; take(s.parts[p].id, p === mine, at(0), at(1), at(2)); }
for (const q of s.placed) {
  if (/footing/.test(q.kind)) continue;
  const c = Math.cos(q.turn ?? 0), n = Math.sin(q.turn ?? 0), S = q.scale ?? [1, 1, 1], put = p => { const x = p[0] * S[0], y = p[1] * S[1]; return [q.p[0] + c * x - n * y, q.p[1] + n * x + c * y, q.p[2] + p[2] * S[2]]; }, got = props.made.get(q.kind), w = got?.rec?.works;
  if (w && /main-engine-(crank|valve|shaft|reverser)/.test(q.kind)) {
    const {pos, idx, leaf} = got.mesh, G = w.drives.reverse, runs = w.drives.main?.runs, states = (G ? [0, .5, 1] : [0]).flatMap(k => Array.from({length: 12}, (_, i) => runs ? w.at(i / 12, {start: G ? w.at(G.to * k, {drive: 'reverse'}) : w.rest, time: 0}) : w.at(w.drives.main.to * i / 11)));
    for (const [l, name] of [[0, 'stand'], ...w.names.map((v, i) => [i + 1, v])]) for (const v of l ? states : [null]) { const m = v ? w.place(v, name) : null, at = j => { const o = idx[j] * 3, x = pos[o], y = pos[o + 1], z = pos[o + 2]; return put(m ? [m.o[0] + m.X[0] * x + m.Y[0] * y + m.Z[0] * z, m.o[1] + m.X[1] * x + m.Y[1] * y + m.Z[1] * z, m.o[2] + m.X[2] * x + m.Y[2] * y + m.Z[2] * z] : [x, y, z]); }; for (let i = 0; i < idx.length; i += 3) if (leaf[idx[i]] === l) take(`${q.kind} ${name}`, false, at(i), at(i + 1), at(i + 2)); }
    continue;
  }
  const k = s.kinds.byId.get('kind/' + q.kind); if (!k) continue; const P = s.kinds.pos, I = s.kinds.idx;
  for (let i = k.from; i < k.to; i += 3) { const at = j => { const v = I[i + j] * 3; return put([P[v], P[v + 1], P[v + 2]]); }; take(q.kind, q.part === mine, at(0), at(1), at(2)); }
}
// What stands in the way of a body of radius r whose feet are at x, y, z: the lowest of it over the knee.
// A cell is measured from its middle, and metal may lie half a cell nearer or farther: so much less r.
function over(x, y, z, tall = 1.8, r = .22) {
  const z0 = Math.ceil((z + .45 - LO[2]) / C), z1 = Math.min(N[2] - 1, Math.floor((z + tall - LO[2]) / C) - 1); let low = 1e9, by = '';
  for (let i = Math.floor((x - r - LO[0]) / C); i <= (x + r - LO[0]) / C; i++) for (let j = Math.floor((y - r - LO[1]) / C); j <= (y + r - LO[1]) / C; j++) { if (i < 0 || j < 0 || i >= N[0] || j >= N[1] || Math.hypot(LO[0] + (i + .5) * C - x, LO[1] + (j + .5) * C - y) > r - C / 2) continue; for (let k = z0; k <= z1 && k < low; k++) { const v = grid[(i * N[1] + j) * N[2] + k]; if (v) { low = k; by = names[v]; } } }
  return {low: LO[2] + low * C - z, by};
}
const inside = (d, x, y) => d.rects.some(r => x > r[0] - 1e-6 && x < r[2] + 1e-6 && y > r[1] - 1e-6 && y < r[3] + 1e-6) && !d.holes.some(r => x > r[0] && x < r[2] && y > r[1] && y < r[3]);

// Two places are lower than a man, and the engines make them so, at heights that are measured like
// the galleries' own. On the way to the stages the weigh shaft lies over his head (z 8.81, with
// collars to 8.45): there he bows. Over the stages (z 7.76) hang the guide girders between the
// columns, from z 9.0 up: 1.24 m. There he kneels to reach the crosshead; nobody stands upright.
const STOOP = {guide: 1.50, stage: 1.20}, low = (d, y) => /stage/.test(d.id) ? STOOP.stage : d.id === 'guide' && Math.abs(y) > 2.5 ? STOOP.guide : 0;

test('the heights and flights are those of the elevation', () => {
  assert.equal(LOW, 6.89); assert.equal(TOPS, 12.53); assert.ok(Math.abs(STAGE - LOW - .87) < 1e-9); assert.equal(UPPER, 10.18); assert.equal(STEPS.length, 7);
  for (const f of FLIGHTS) { const run = Math.hypot(f.head[0] - f.foot[0], f.head[1] - f.foot[1]), a = Math.atan2(f.head[2] - f.foot[2], run) * 180 / Math.PI; assert.ok(a > 45 && a < 62, `${f.id}: ${a.toFixed(0)} degrees`); assert.ok(f.wide >= .37 && (f.small || f.wide >= .5), `${f.id} is ${f.wide} wide`); }
});

test('a man of 1.8 m walks from the floor over every gallery and stage to the cylinder tops', () => {
  const S = .03, seen = D.map(() => new Set()), bad = [];
  const free = D.map(d => { const l = new Set(), xs = d.rects.flatMap(r => [r[0], r[2]]), ys = d.rects.flatMap(r => [r[1], r[3]]); for (let i = Math.ceil(Math.min(...xs) / S); i * S < Math.max(...xs); i++) for (let j = Math.ceil(Math.min(...ys) / S); j * S < Math.max(...ys); j++) { const x = i * S, y = j * S; if (inside(d, x, y) && !over(x, y, d.z, low(d, y) || 1.8, low(d, y) ? .15 : .22).by) l.add(`${i} ${j}`); } return l; });
  const fill = (k, x, y) => { let best = null, near = .45; for (const q of free[k]) { const [i, j] = q.split(' ').map(Number), l = Math.hypot(i * S - x, j * S - y); if (l < near) { near = l; best = q; } } if (!best) return false; const list = [best]; while (list.length) { const q = list.pop(); if (seen[k].has(q) || !free[k].has(q)) continue; seen[k].add(q); const [i, j] = q.split(' ').map(Number); list.push(`${i + 1} ${j}`, `${i - 1} ${j}`, `${i} ${j + 1}`, `${i} ${j - 1}`); } return true; };
  const mixed = t => STOOP.guide + (STOOP.stage - STOOP.guide) * t; // up a step ladder he bends as he climbs
  // From the floor up. Each flight is climbed only if somebody got to its foot.
  for (const f of FLIGHTS) {
    const n = Math.round((f.head[2] - f.foot[2]) / .215), l = Math.hypot(f.head[0] - f.foot[0], f.head[1] - f.foot[1]), e = [(f.head[0] - f.foot[0]) / l, (f.head[1] - f.foot[1]) / l];
    for (let i = 1; i < n; i++) { const p = f.foot.map((v, k) => v + (f.head[k] - v) * i / n), o = over(p[0], p[1], p[2], f.small ? mixed(i / n) : 1.8, .16); if (o.by && o.low > .62) bad.push(`${f.id} at ${p.map(v => v.toFixed(2)).join(' ')}: ${o.by} at ${o.low.toFixed(2)}`); }
    const foot = [f.foot[0] - e[0] * .3, f.foot[1] - e[1] * .3], head = [f.head[0] + e[0] * .3, f.head[1] + e[1] * .3], deck = (p, z) => D.findIndex(d => Math.abs(d.z - z) < .01 && inside(d, ...p));
    if (f.foot[2] > FLOOR + .01) { const k = deck(foot, f.foot[2]); if (k < 0 || ![...seen[k]].some(q => { const [i, j] = q.split(' ').map(v => v * S); return Math.hypot(i - foot[0], j - foot[1]) < .45; })) bad.push(`nobody comes to the foot of ${f.id} at ${foot.map(v => v.toFixed(2))}`); } else if (over(...foot, FLOOR).by) bad.push(`${over(...foot, FLOOR).by} at the foot on the floor`);
    const k = deck(head, f.head[2]); if (k < 0) bad.push(`${f.id} leads to nothing`); else if (!fill(k, ...head)) bad.push(`no room to stand at the head of ${f.id} at ${head.map(v => v.toFixed(2))}: ${over(...head, f.head[2]).by}`);
  }
  D.forEach((d, k) => { for (const r of d.rects) if (![...seen[k]].some(q => { const [i, j] = q.split(' ').map(v => v * S); return i > r[0] - .06 && i < r[2] + .06 && j > r[1] - .06 && j < r[3] + .06; })) bad.push(`${d.id}: nobody comes to ${r.map(v => v.toFixed(2))}. In the way along its middle: ${[-.3, -.2, -.1, 0, .2, .4, .6, .8, 1].map(t => { const x = (r[0] + r[2]) / 2, y = r[1] < 0 ? r[3] - (r[3] - r[1]) * t : r[1] + (r[3] - r[1]) * t, o = over(x, y, d.z, low(d, y) || 1.8, low(d, y) ? .15 : .22); return `${y.toFixed(2)} ${o.by ? `${o.by} at ${o.low.toFixed(2)}` : 'free'}`; }).join('; ')}`); });
  // To the ends of the long gallery, not only onto it.
  for (const q of [1, -1]) for (const x of [82.6, 90.9, 94.3, 97, 100, 101.1]) { const y = q * (x > 93.6 && x < 95 ? 1.08 : x > 101 ? 1.5 : 1.75); if (![...seen[0]].some(p => { const [i, j] = p.split(' ').map(v => v * S); return Math.hypot(i - x, j - y) < .2; })) bad.push(`guide gallery: nobody comes to ${x}, ${y}`); }
  assert.deepEqual(bad, []);
});

test('there is no hole in a gallery that a foot goes through, and no open edge without a rail, a stair or a chain', () => {
  const foot = s.placed.filter(p => p.kind === 'machinery/footing' && p.part === mine), bears = (x, y, z) => foot.some(({p, turn = 0, scale: [a, b]}) => { const c = Math.cos(turn), n = Math.sin(turn), u = (x - p[0]) * c + (y - p[1]) * n, v = (y - p[1]) * c - (x - p[0]) * n; return u >= -.03 && v >= -.03 && u <= a + .03 && v <= b + .03 && Math.abs(z - p[2]) < .02; }), bad = [];
  for (const d of D) {
    for (const r of d.rects) for (let x = r[0] + .02; x < r[2]; x += .08) for (let y = r[1] + .02; y < r[3]; y += .08) if (inside(d, x, y) && !bears(x, y, d.z)) bad.push(`${d.id}: no footing at ${x.toFixed(2)}, ${y.toFixed(2)}`);
    for (const q of edges(d)) {
      if (d.holes.some(r => PILLARS.some(p => Math.abs((r[0] + r[2]) / 2 - p.x) < .01) && (q.way === 'x' ? q.a >= r[0] - .01 && q.b <= r[2] + .01 && [r[1], r[3]].includes(q.c) : q.a >= r[1] - .01 && q.b <= r[3] + .01 && [r[0], r[2]].includes(q.c)))) continue; // the pillar fills it
      let at = q.a; for (const [a, b] of [...railed(q, d.open), [q.b, q.b]]) { if (a - at > .14) { const m = (at + a) / 2, p = q.way === 'x' ? [m, q.c] : [q.c, m]; if (!d.open.some(r => p[0] > r[0] - .1 && p[0] < r[2] + .1 && p[1] > r[1] - .1 && p[1] < r[3] + .1)) bad.push(`${d.id}: open at ${p.map(v => v.toFixed(2))}`); } at = Math.max(at, b); }
    }
  }
  assert.deepEqual(bad.slice(0, 20), []);
});

test('no rail runs through other metal or touches what moves', () => { assert.ok(rails.length > 100); assert.deepEqual([...hit].map(([n, at]) => `${n} at ${at}`), []); });

test('triangles stay within the budget', () => {
  let near = 0, plain = 0, far = 0; const own = (() => { let n = 0; for (let i = 0; i < s.idx.length; i += 3) if (s.vpart[s.idx[i]] === mine) n++; return n; })(), by = {};
  for (const q of s.placed.filter(q => q.part === mine)) { const k = s.kinds.byId.get('kind/' + q.kind); if (!k) continue; const f = k.forms ?? {}, n = o => { const r = o && s.kinds.byId.get('kind/' + (o.kind ?? o)); return r ? (r.to - r.from) / 3 : (k.to - k.from) / 3; }, p = n(null), a = n(f.near), b = n(f.far); plain += p; near += a; far += b; const w = by[q.kind.split('@')[0]] ??= [0, 0, 0, 0]; w[0]++; w[1] += a; w[2] += p; w[3] += b; }
  console.log(`galleries: ${own} drawn in the part; with all that is set down ${own + near} near, ${own + plain} middle, ${own + far} far`, JSON.stringify(by));
  assert.ok(own < 60000, `${own}`);
});
