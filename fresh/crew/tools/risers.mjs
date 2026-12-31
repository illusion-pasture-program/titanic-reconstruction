// How do pipes go up and down at the ship's side? RMG 20506 (Olympic, F) shows them within
// the bays between the frames, no farther in than the frames are deep. Counts every
// upright stretch of every run, deck by deck, that stands near the plating:
//
//   node fresh/crew/tools/risers.mjs                 the count, by service
//   node fresh/crew/tools/risers.mjs --list [re]     each one, with its place
//   node fresh/crew/tools/risers.mjs --near x0,x1,s  those of one side (s or p) between x0 and x1
//
//   bay     wholly within the depth of the frames and clear of them
//   steel   in a frame
//   frame   in front of a frame, inboard of it
//   light   before a side light, whatever else
//   free    inboard of the frames, between two of them: free in the room
//   none    there are no frames here (over B, or at the ends of the ship)
import {pathToFileURL} from 'node:url';
import {entries} from '../../ship/networks.mjs';
import {work, plating} from '../../ship/systems.mjs';
import {plan, deckZ, stripsAt} from '../../ship/plan.mjs';
import {items} from '../../ship/structure/list.mjs';

// Near: its middle no farther from the plating than this. The frames are .15 to .25 deep.
export const NEAR = .75, DECKS = ['tankTop', 'lowerOrlop', 'orlop', 'G', 'F', 'E', 'D', 'C', 'B', 'A', 'boat'];
const lineY = (m, z) => { const P = m.path; let i = P.findIndex(p => p[2] >= z); i = Math.max(1, i < 0 ? P.length - 1 : i); const a = P[i - 1], b = P[i], t = (z - a[2]) / (b[2] - a[2] || 1); return Math.abs(a[1] + (b[1] - a[1]) * t); };

export function risers(all = entries(), {near = NEAR} = {}) {
  const frames = items().filter(m => m.what === 'frame').map(m => ({m, port: m.port, u0: m.x + Math.min(...m.section.map(s => s[0])), u1: m.x + Math.max(...m.section.map(s => s[2])), deep: Math.max(...m.section.map(s => s[3])), z0: Math.min(...m.path.map(p => p[2])), z1: Math.max(...m.path.map(p => p[2]))})), out = [];
  for (const e of all) if (e.path && !['steel', 'rig', 'coal'].includes(e.sys)) {
    const w = work(e), r = w.sec.d ? w.sec.d / 2 : Math.max(w.sec.w, w.sec.h) / 2, L = w.line;
    for (let i = 1; i < L.length; i++) {
      const [a, b] = L[i - 1][2] < L[i][2] ? [L[i - 1], L[i]] : [L[i], L[i - 1]], h = b[2] - a[2]; if (h < .5 || Math.hypot(b[0] - a[0], b[1] - a[1]) > h * .35) continue;
      const at = z => { const t = (z - a[2]) / h; return a.map((v, k) => v + (b[k] - v) * t); }, D = DECKS.filter(d => stripsAt(d, a[0]).length).map(d => [d, deckZ(d, a[0])]).sort((p, q) => p[1] - q[1]);
      for (let k = 0; k < D.length; k++) {
        const z0 = Math.max(a[2], D[k][1]), z1 = Math.min(b[2], D[k + 1]?.[1] ?? 99); if (z1 - z0 < .5) continue; const m = at((z0 + z1) / 2), in_ = plating(m[0], m[2]) - Math.abs(m[1]); if (in_ > near || in_ < -.3) continue;
        const side = Math.sign(m[1]), light = plan.ports.find(p => (p.y > 0 ? 1 : -1) === side && Math.abs(p.x - m[0]) < p.w / 2 + r && p.z > z0 && p.z - p.h / 2 < z1 - .05 && Math.abs(p.z - m[2]) < 1.6);
        let what = 'bay', hit = null; for (const z of [z0 + .3, m[2], z1 - .3]) { const p = at(z), F = frames.filter(f => f.port === side && f.z0 < z && f.z1 > z && p[0] + r > f.u0 && p[0] - r < f.u1); const deep = f => lineY(f.m, z) - f.deep; const any = frames.find(f => f.port === side && f.z0 < z && f.z1 > z && Math.abs(f.m.x - p[0]) < .95);
          if (F.length) { hit = F[0].m.id; if (Math.abs(p[1]) + r > deep(F[0]) + .005) { what = 'steel'; break; } if (what !== 'steel') what = 'frame'; } else if (what === 'bay' && any && Math.abs(p[1]) - r < deep(any) - .02) what = 'free'; else if (!any && what === 'bay') { what = 'none'; break; } }
        out.push({run: e.id, sys: e.sys, deck: D[k][0], what: light ? 'light' : what, at: m, r, in: in_ - r, hit: light?.id ?? hit});
      }
    }
  }
  return out;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const arg = k => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1] ?? '.'; }, R = risers(), T = {}, near = arg('--near')?.split(','), re = arg('--list') && new RegExp(arg('--list'));
  for (const f of R) { for (const k of [f.sys, 'all']) { const t = T[k] ??= {bay: 0, steel: 0, frame: 0, light: 0, free: 0, none: 0, all: 0}; t[f.what]++; t.all++; } if (re && re.test(f.run + ' ' + f.what) || near && f.at[0] > near[0] && f.at[0] < near[1] && (f.at[1] < 0) === (near[2] === 's')) console.log(`${f.what.padEnd(6)} ${f.run}  ${f.deck}  ${f.at.map(v => v.toFixed(2)).join(' ')}  d ${(2 * f.r).toFixed(3)}  ${f.in.toFixed(2)} from the plating  ${f.hit ?? ''}`); }
  console.table(T); console.log(`${R.length} upright stretches of ${new Set(R.map(f => f.run)).size} runs within ${NEAR} m of the plating`);
}
