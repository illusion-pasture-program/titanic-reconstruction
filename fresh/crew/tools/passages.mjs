// Where the runs go through bulkheads, and what holds the upright ones.
//
//   node fresh/crew/tools/passages.mjs            both counts, from the lists alone
//   node fresh/crew/tools/passages.mjs --drawn    also whether a fitting is drawn at each
//                                                 bulkhead (draws the machinery and the passages)
//   node fresh/crew/tools/passages.mjs --list [re]
//
//   listed    the run says in `through` how it goes through (`by`)
//   vague     it says only "sleeve, to be checked" or the like
//   none      it says nothing
//   drawn     a gland, flange or joint lies within .25 m of the place
//
// A riser is an upright stretch of 1 m or more. RMG 20506 shows them held by clips to the
// ship; `hold` is the entry for that.
import {pathToFileURL} from 'node:url';
import {entries} from '../../ship/networks.mjs';
import {work, passes, nameOf} from '../../ship/systems.mjs';

const list = v => v === undefined || v === null || v === '' ? [] : Array.isArray(v) ? v : [v], sub = (a, b) => a.map((v, i) => v - b[i]), len = a => Math.hypot(...a);
export function passages(all = entries()) {
  const out = [];
  for (const e of all) if (e.path && !['steel', 'rig'].includes(e.sys)) for (const c of passes(work(e))) if (c.name.startsWith('bulkhead') && !c.open) {
    const t = list(e.through).find(t => nameOf(t.what) === c.name && (!t.at || len(sub(t.at, c.p)) < .35)), by = t?.by ?? null;
    out.push({run: e.id, sys: e.sys, list: e.by, wall: c.name.slice(-1), at: c.p, by, flange: t?.flange ?? null, r: typeof e.size === 'number' ? e.size / 2 : null, state: !by ? 'none' : /checked|\?/.test(by) ? 'vague' : 'listed'});
  }
  return out;
}
export function upright(all = entries(), least = 1) {
  const out = []; for (const e of all) if (e.path && !['steel', 'rig'].includes(e.sys)) {
    const w = work(e); for (let i = 1; i < w.line.length; i++) { const a = w.line[i - 1], b = w.line[i], h = Math.abs(b[2] - a[2]); if (h < least || Math.hypot(b[0] - a[0], b[1] - a[1]) > h * .2) continue; const m = [w.along[i - 1], w.along[i]].sort((p, q) => p - q), held = w.holds.filter(q => q.at >= m[0] && q.at <= m[1]); out.push({run: e.id, sys: e.sys, list: e.by, at: a, h, held: held.length, by: held[0]?.by ?? e.hold?.by ?? null}); }
  }
  return out;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const P = passages(), U = upright(), i = process.argv.indexOf('--list'), re = i < 0 ? null : new RegExp(process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : '.'); let marks = null;
  if (process.argv.includes('--drawn')) { const {look} = await import('./joined.mjs'); marks = (await look({only: ['hull', 'machinery', 'passage', 'openings']})).log.filter(e => ['gland', 'flange', 'joint'].includes(e.what)).map(e => e.at[0]); for (const p of P) p.drawn = marks.some(m => len(sub(m, p.at)) < .25); }
  const T = {}; for (const p of P) for (const k of [p.wall, 'all']) { const t = T[k] ??= {all: 0, listed: 0, vague: 0, none: 0, ...(marks ? {drawn: 0} : {})}; t.all++; t[p.state]++; if (p.drawn) t.drawn++; } console.table(T);
  const B = {}; for (const p of P) B[p.by ?? '(nothing)'] = (B[p.by ?? '(nothing)'] ?? 0) + 1; console.table(B);
  const R = {}; for (const u of U) for (const k of [u.sys, 'all']) { const t = R[k] ??= {stretches: 0, 'has a hold here': 0, 'hold, none falls here': 0, 'no hold': 0}; t.stretches++; t[u.held ? 'has a hold here' : u.by ? 'hold, none falls here' : 'no hold']++; } console.table(R);
  if (re) for (const p of P) if (re.test(`${p.run} ${p.state} ${p.wall}`)) console.log(p.wall, p.state, p.drawn ? 'drawn' : '', p.run, p.at.map(v => v.toFixed(2)).join(' '), p.by ?? '');
}
