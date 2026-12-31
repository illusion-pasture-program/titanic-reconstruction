// Which runs of the lists go through the beams, girders and cases that trades/ceilings.mjs draws?
//
//   node fresh/crew/tools/overhead-runs.mjs [--out <file.json>]
//
// Looks at every length of pipe, duct and cable in crew/runs (electrical, fresh, waste, pumps,
// ventilation if it is there) against beamsOver and girdersOver of ship/bare-steel.mjs. Nothing
// is moved: the list is for the makers of the runs.
import {existsSync, readFileSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {beamsOver, girdersOver, ours} from '../../ship/bare-steel.mjs';
import {CASE} from '../../ship/overhead.mjs';
import {plain} from '../../ship/networks.mjs';

const LISTS = ['electrical', 'plumbing-fresh', 'plumbing-waste', 'plumbing-pumps', 'ventilation', 'decks-pipes'], out = [], at = process.argv.indexOf('--out');
const near = new Map(), add = (x, b) => { for (let c = Math.floor(b[0]); c <= Math.floor(b[3]); c++) { if (!near.has(c)) near.set(c, []); near.get(c).push({b, x}); } };
for (const d of ['orlop', 'G', 'F', 'E', 'D', 'C', 'B', 'A']) {
  for (const b of beamsOver(d)) { if (b.shows === 'flat' || !ours(d, b.R, b.x + b.k * .045, (b.y0 + b.y1) / 2)) continue; const c = b.shows === 'cased'; add({id: b.id, d, room: b.R?.id ?? 'passage', cased: c, foot: b.foot}, c ? [b.x + b.k * .0445 - .0645, b.y0, b.foot - CASE, b.x + b.k * .0445 + .0645, b.y1, b.top] : [b.x + Math.min(0, b.k * .089), b.y0, b.foot, b.x + Math.max(0, b.k * .089), b.y1, b.top]); }
  for (const g of girdersOver(d)) { const m = (g.x0 + g.x1) / 2; if (g.shows === 'flat' || !ours(d, g.R, m, g.y)) continue; const c = g.shows === 'cased' ? CASE : 0, z = Math.min(g.foot(g.x0), g.foot(g.x1)); add({id: g.id, d, room: g.R?.id ?? 'passage', cased: !!c, foot: z}, [g.x0, g.y - (c ? .15 : .0065), z - c, g.x1, g.y + (c ? .15 : .0065), z + .114]); }
}
for (const n of LISTS) {
  const f = new URL(`../runs/${n}.json`, import.meta.url); if (!existsSync(f)) continue; const j = JSON.parse(readFileSync(f, 'utf8')), L = (plain(n, j) ?? []).filter(e => Array.isArray(e.path) && e.path.length > 1); let hit = 0, only = 0;
  for (const e of L) { const s = e.size ?? {}, r = (s.d ?? Math.min(s.w ?? .03, s.h ?? .03)) / 2, seen = new Set();
    for (let i = 1; i < e.path.length; i++) { const p = e.path[i - 1], q = e.path[i], N = Math.max(1, Math.ceil(Math.hypot(...p.map((v, k) => q[k] - v)) / .04)); for (let k = 0; k <= N; k++) { const v = p.map((c, a) => c + (q[a] - c) * k / N);
      for (const {b, x} of near.get(Math.floor(v[0])) ?? []) if (!seen.has(x.id) && [0, 1, 2].every(a => v[a] + r > b[a] + .004 && v[a] - r < b[a + 3] - .004)) { seen.add(x.id); const bare = !x.cased || v[2] + r > x.foot + .004; out.push({list: n, run: e.id, steel: x.id, room: x.room, d: x.d, at: v.map(c => +c.toFixed(2)), onlyCase: !bare}); hit++; if (!bare) only++; } } } }
  console.log(`${n}: ${L.length} lengths, ${hit} meet steel overhead, ${only} of them the case alone`);
}
if (at > 0) writeFileSync(process.argv[at + 1], JSON.stringify(out, null, 0).replaceAll('{"list"', '\n{"list"') + '\n');
const T = {}; for (const o of out) { const k = `${o.list} ${o.d} ${o.run.split('/').slice(0, 2).join('/')}`; T[k] = (T[k] ?? 0) + 1; } console.log(Object.entries(T).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `${k}: ${v}`).join('\n'));
