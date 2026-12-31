// The clear width of every passage, between whatever stands out furthest: walls, skirtings, dados, the
// casings of doors and the handles on their shut leaves. The sum of wall and wall alone had .53 where the
// casings left .46, and the walker, .52 broad, stuck there (25 December 2026).
//   node fresh/crew/tools/clear-ways.mjs [least]       lists the places under `least`, .60 if not given
import {pathToFileURL} from 'node:url';
import {Ship} from '../../ship/core.mjs';
import {assemble} from '../../ship/modules.mjs';
import {survey} from '../../ship/cabins.mjs';
import {deckZ} from '../../ship/plan.mjs';

export const DECKS = ['boat', 'A', 'B', 'C', 'D', 'E', 'F', 'G'], NEEDS = .52;
const STEP = .04, LOW = .12, HIGH = 1.75, BROAD = 1.3, CELL = .5, WAY = /passage|corridor|alley|lobby|companion/i;
const at = (f, u) => [f.base[0] + f.e[0] * u, f.base[1] + f.e[1] * u], dot = (a, b) => a[0] * b[0] + a[1] * b[1];
// The stretch of a wall with the doorways in it.
const long = (f, r) => f.runs.reduce(([a, b], s) => s.a < b + 1.6 && s.b > a - 1.6 ? [Math.min(a, s.a), Math.max(b, s.b)] : [a, b], [r.a, r.b]);

// Every STEP along every wall that looks into a passage: how far off, on the plan, is the line of the one across?
export function stations(d) {
  const all = survey(d).faces.filter(f => !f.air && !f.front && (!f.room || WAY.test(f.room.purpose ?? ''))).map(f => ({f, n: f.right.map(v => v * f.k), spans: [...new Map(f.runs.map(r => { const s = long(f, r); return [s.join(), s]; })).values()]})), out = [];
  for (const {f, n, spans} of all) {
    if (n[0] + n[1] < 0) continue; const over = all.filter(q => dot(q.n, n) < -.999 && q.f.room === f.room);
    for (const [a, b] of spans) for (let k = 0, N = Math.floor((b - a) / STEP); k <= N; k++) {
      const p = at(f, a + (b - a - N * STEP) / 2 + k * STEP); let D = BROAD;
      for (const q of over) { const w = [p[0] - q.f.base[0], p[1] - q.f.base[1]], far = -dot(w, n), u = dot(w, q.f.e); if (far > .2 && far < D && q.spans.some(([a, b]) => u > a && u < b)) D = far; }
      if (D < BROAD) out.push({d, p, n, e: f.e, D, z: deckZ(d, p[0]), room: f.room?.id ?? 'way'});
    }
  }
  return out;
}
const cut = (P, k, v, up) => { const out = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], A = up ? a[k] >= v : a[k] <= v, B = up ? b[k] >= v : b[k] <= v; if (A) out.push(a); if (A !== B) { const t = (v - a[k]) / (b[k] - a[k]); out.push(a.map((c, i) => c + (b[i] - c) * t)); } } return out; };

// -> the stations with `clear`, and `left`, `right`: what stands there. Those with something right across
// their middle, a wall with no door in it at the end of a passage, come with `shut`.
export function measure(ship, decks = DECKS) {
  const S = decks.flatMap(stations), cells = new Map(), key = (x, y) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)}`;
  for (const s of S) { s.lo = 0; s.hi = s.D; for (const t of [0, .5, 1]) { const k = key(s.p[0] + s.n[0] * s.D * t, s.p[1] + s.n[1] * s.D * t); if (!cells.has(k)) cells.set(k, new Set()); cells.get(k).add(s); } }
  const meet = (T, name, leaf) => {
    const x = T.map(p => p[0]), y = T.map(p => p[1]), z = T.map(p => p[2]), z0 = Math.min(...z), z1 = Math.max(...z), done = new Set();
    const x0 = Math.floor((Math.min(...x) - .05) / CELL), x1 = Math.floor((Math.max(...x) + .05) / CELL), y0 = Math.floor((Math.min(...y) - .05) / CELL), y1 = Math.floor((Math.max(...y) + .05) / CELL); if ((x1 - x0) * (y1 - y0) > 4000) return;
    for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) for (const s of cells.get(`${i},${j}`) ?? []) {
      if (done.has(s) || z0 > s.z + HIGH || z1 < s.z + LOW) continue; done.add(s);
      if (leaf && Math.abs(dot(leaf, s.e)) < .9) continue; // a door across the passage stands open for whoever goes through
      let P = T.map(p => { const w = [p[0] - s.p[0], p[1] - s.p[1]]; return [dot(w, s.e), dot(w, s.n), p[2] - s.z]; });
      for (const [k, v, up] of [[0, -STEP / 2, true], [0, STEP / 2, false], [2, LOW, true], [2, HIGH, false]]) { P = cut(P, k, v, up); if (P.length < 2) break; } if (P.length < 2) continue;
      const lo = Math.min(...P.map(p => p[1])), hi = Math.max(...P.map(p => p[1])), m = s.D / 2;
      if (hi <= m) { if (hi > s.lo) { s.lo = hi; s.left = name; } } else if (lo >= m) { if (lo < s.hi) { s.hi = lo; s.right = name; } } else if (hi > .02 && lo < s.D - .02) s.shut = name;
    }
  };
  const read = (from, to, g, put, name, turn) => { for (let i = from; i < to; i += 3) { const v = [g.idx[i], g.idx[i + 1], g.idx[i + 2]], l = g.leaves[g.vleaf[v[0]] - 1]; let leaf = null; if (l) { const w = [l.b[0] - l.a[0], l.b[1] - l.a[1]], h = Math.hypot(...w) || 1; leaf = turn(w.map(c => c / h)); } meet(v.map(k => put([g.pos[k * 3], g.pos[k * 3 + 1], g.pos[k * 3 + 2]])), name(v[0]), leaf); } };
  read(0, ship.idx.length, ship, p => p, v => ship.parts[ship.vpart[v]].id, w => w);
  for (const i of ship.placed) {
    const k = ship.kinds.byId.get('kind/' + i.kind); if (/\.far$|moulding-/.test(i.kind)) continue;
    const c = Math.cos(i.turn), s = Math.sin(i.turn), r = Math.hypot(Math.max(-k.lo[0], k.hi[0]) * i.scale[0], Math.max(-k.lo[1], k.hi[1]) * i.scale[1]); let hit = false;
    for (let x = i.p[0] - r; !hit && x < i.p[0] + r + CELL; x += CELL) for (let y = i.p[1] - r; !hit && y < i.p[1] + r + CELL; y += CELL) hit = cells.has(key(x, y)); if (!hit) continue;
    read(k.from, k.to, ship.kinds, ([x, y, z]) => { x *= i.scale[0]; y *= i.scale[1]; return [i.p[0] + x * c - y * s, i.p[1] + x * s + y * c, i.p[2] + z * i.scale[2]]; }, () => i.kind, ([x, y]) => [x * c - y * s, x * s + y * c]);
  }
  // Two walls that meet at the end of a passage leave nothing. Nor is a bay before a side light, or the
  // strip along the plating, a way for anybody: there the ship's side is what narrows it (`side`).
  for (const s of S) { s.clear = s.hi - s.lo; if (s.clear < .02) s.shut ??= 'corner'; s.side = [s.left, s.right].some(v => /^(hull\/|port-|deck\/)/.test(v ?? '')); }
  return S;
}
// Neighbouring stations with the same two things beside them, as one line.
export function told(S, least) {
  const by = new Map();
  for (const s of S) if (!s.shut && !s.side && s.clear < least) { const k = [s.d, s.room, (dot(s.p, s.n) + s.D / 2).toFixed(1), s.left, s.right].join(); const o = by.get(k); if (!o || s.clear < o.clear) by.set(k, {...s, n0: (o?.n0 ?? 0) + 1}); else o.n0++; }
  return [...by.values()].sort((a, b) => a.clear - b.clear).map(s => `${s.clear.toFixed(3)} of ${s.D.toFixed(2)}  ${s.d} ${s.p.map((v, i) => (v + s.n[i] * s.D / 2).toFixed(2)).join(', ')}  ${s.room}: ${s.left ?? 'line'} | ${s.right ?? 'line'} (${s.n0} places)`);
}
export async function drawn(only = ['hull', 'cabins', 'openings']) { const ship = new Ship(); await assemble(ship, {only}); return ship; }

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const S = measure(await drawn()), least = +(process.argv[2] ?? .6), open = S.filter(s => !s.shut), shut = new Map(); for (const s of S) if (s.shut) shut.set(s.shut, (shut.get(s.shut) ?? 0) + 1);
  console.log(`${S.length} places in the passages, ${(S.length * STEP).toFixed(0)} m; ${S.length - open.length} shut; under ${NEEDS}: ${open.filter(s => s.clear < NEEDS).length}`);
  for (const l of told(S, least)) console.log(l);
  console.log('shut by', [...shut].sort((a, b) => b[1] - a[1]).slice(0, 12).map(v => v.join(' ')).join('; '));
}
