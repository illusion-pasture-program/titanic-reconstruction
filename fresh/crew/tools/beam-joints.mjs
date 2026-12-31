// What every end of every deck beam is joined to, over the whole ship, from the list of the structure (walk-2 note 160:
// "did you also do something to make sure this problem is globally addressed?").
//   node fresh/crew/tools/beam-joints.mjs [--loose]     counts, and with --loose each end that meets nothing
// An end is joined where the list ties the beam to a knee, a frame, a plate, a girder, a carling, a bulkhead or a coaming
// within REACH of that end. Tied in words only, without anything near, does not count.
import {pathToFileURL} from 'node:url';

export const REACH = .35;
// Nearest distance of a point from what a member is drawn as.
const boxOf = m => { const P = [...m.path ?? [], ...(m.ring && m.put ? m.ring.map(p => m.put(p[0], p[1], 0)) : [])]; return P.length ? [0, 1, 2].map(k => [Math.min(...P.map(p => p[k])), Math.max(...P.map(p => p[k]))]) : null; };
const toSegment = (p, a, b) => { const d = a.map((v, k) => b[k] - v), l = d.reduce((n, v) => n + v * v, 0), t = l ? Math.max(0, Math.min(1, d.reduce((n, v, k) => n + v * (p[k] - a[k]), 0) / l)) : 0; return Math.hypot(...a.map((v, k) => v + d[k] * t - p[k])); };
const far = (p, m) => { if (m.path?.length > 1) return Math.min(...m.path.slice(1).map((q, i) => toSegment(p, m.path[i], q))); const b = boxOf(m); return b ? Math.hypot(...b.map(([lo, hi], k) => Math.max(lo - p[k], 0, p[k] - hi))) : Infinity; };
export function ends(M) {
  const by = new Map(M.map(m => [m.id, m])), joined = new Map(M.map(m => [m.id, new Set()]));
  for (const m of M) for (const t of m.to ?? []) if (joined.has(t.id)) { joined.get(m.id).add(t.id); joined.get(t.id).add(m.id); }
  const out = []; for (const b of M) if (b.what === 'beam' && b.path?.length > 1) for (const k of [0, 1]) {
    const p = k ? b.path.at(-1) : b.path[0], near = [...joined.get(b.id)].map(id => by.get(id)).filter(m => m.what !== 'deck plate' /* over every beam from end to end: it does not hold an end */).map(m => ({m, d: far(p, m)})).filter(o => o.d < REACH).sort((x, y) => x.d - y.d);
    out.push({id: b.id, deck: b.deck, p, on: near.map(o => o.m.what), knee: near.some(o => o.m.what === 'beam knee')});
  }
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const {items} = await import('../../ship/structure/list.mjs'), L = ends(items()), n = {};
  // The carlings and end plates round openings are in the list of runs, not in that of the structure: hull-runs.mjs.
  const {readFileSync} = await import('node:fs'), {join} = await import('node:path'), round = JSON.parse(readFileSync(join(process.env.FRESH_RUNS ?? join(import.meta.dirname, '../runs'), 'hull.json'), 'utf8')).runs.filter(m => m.what !== 'beam' && m.path?.length > 1);
  for (const e of L) if (!e.on.length) { const c = round.map(m => ({m, d: far(e.p, m)})).filter(o => o.d < REACH).sort((a, b) => a.d - b.d)[0]; if (c) e.on.push(c.m.what); }
  for (const e of L) { const c = n[e.deck] ??= {ends: 0, knee: 0, other: 0, loose: 0}; c.ends++; c[e.knee ? 'knee' : e.on.length ? 'other' : 'loose']++; }
  console.table(n); const kinds = {}; for (const e of L) if (!e.knee) kinds[e.on[0] ?? 'nothing'] = (kinds[e.on[0] ?? 'nothing'] ?? 0) + 1; console.log(kinds);
  if (process.argv.includes('--loose')) for (const e of L.filter(e => !e.on.length)) console.log(e.id, e.p.map(v => v.toFixed(2)).join(', '));
}
