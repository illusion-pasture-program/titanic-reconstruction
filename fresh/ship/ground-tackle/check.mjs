// Does the ground tackle fit together under the deck? Every machine set down where it stands and
// carried through its travel, against each other machine, the pipes, the rods of the hand wheels,
// the chain pipes and the beams of B. What happens inside one machine: works-check.mjs.
//
//   node fresh/ship/ground-tackle/check.mjs
import {pathToFileURL} from 'node:url';
import {Ship} from '../core.mjs';
import {SETTINGS, loadProps, worksOf} from '../props.mjs';
import {STILL, through} from '../works.mjs';
import {listOf, lineOf} from '../networks.mjs';
import {pieces, lengths} from '../steel.mjs';
import {chainPipe} from '../cargo.mjs';
import {CHAIN} from '../plan.mjs';
import {MACHINES, PART, unit} from './places.mjs';
import {RODS} from '../trades/ground-tackle.mjs';

const sub = (a, b) => a.map((v, k) => v - b[k]), len = v => Math.hypot(...v);
// Points on every triangle of a machine, not further apart than `step`, at one place of its travel.
export async function clouds({steps = 5, step = .05} = {}) {
  SETTINGS.mesh = true; const props = await loadProps(), out = [];
  for (const m of MACHINES) {
    const def = props.found.get(m.prop).def, w = {...def.options, ...m.with, rise: m.spindle ? 2.9 : undefined}, got = props.make(new Ship(), m.prop, {with: Object.fromEntries(Object.entries(w).filter(([k]) => k in def.options))}); if (got.error) throw got.error;
    const W = worksOf(def, w), {pos, idx, leaf} = got.mesh, seen = new Set(), P = [];
    for (const [d, D] of Object.entries(W.drives)) for (let i = 0; i < steps; i++) {
      const v = d === 'main' ? W.at(D.from + (D.to - D.from) * (i + .37) / steps) : W.at(0, {with: {[d]: D.from + (D.to - D.from) * (i + .37) / steps}}), pose = W.pose(v), at = [STILL, ...W.names.map(k => pose[k])];
      for (let k = 0; k < idx.length; k += 3) {
        const l = leaf?.[idx[k]] ?? 0; if (!l && (i || d !== 'main')) continue; const [a, b, c] = [0, 1, 2].map(q => unit(m, through(at[l], pos.slice(idx[k + q] * 3, idx[k + q] * 3 + 3)))), n = Math.max(1, Math.ceil(Math.max(len(sub(b, a)), len(sub(c, a)), len(sub(c, b))) / step));
        for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) { const p = a.map((v, q) => v + (b[q] - v) * i / n + (c[q] - v) * j / n), key = p.map(v => Math.round(v * 80)).join(); if (!seen.has(key)) { seen.add(key); P.push(p); } }
      }
    }
    out.push({id: PART(m), m, P});
  }
  return out;
}
const toLine = (p, L) => { let best = 9; for (let i = 1; i < L.length; i++) { const a = L[i - 1], d = sub(L[i], a), t = Math.max(0, Math.min(1, d.reduce((s, v, k) => s + v * (p[k] - a[k]), 0) / (d.reduce((s, v) => s + v * v, 0) || 1))); best = Math.min(best, len(p.map((v, k) => v - a[k] - d[k] * t))); } return best; };
const near = (P, L, r) => { const lo = [0, 1, 2].map(k => Math.min(...L.map(p => p[k])) - r), hi = [0, 1, 2].map(k => Math.max(...L.map(p => p[k])) + r); return P.filter(p => p.every((v, k) => v > lo[k] && v < hi[k])).map(p => ({p, d: toLine(p, L)})).filter(o => o.d < r); };
export async function fits(o = {}) {
  const C = await clouds(o), bad = [], tell = (a, b, l) => { if (l.length) { const w = l.reduce((x, y) => x.d < y.d ? x : y); bad.push(`${a} meets ${b} at ${w.p.map(v => v.toFixed(2)).join(', ')}, ${l.length} points`); } };
  for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) { const S = new Set(C[i].P.map(p => p.map(v => Math.round(v / .03)).join())), hit = C[j].P.filter(p => S.has(p.map(v => Math.round(v / .03)).join())); if (hit.length) bad.push(`${C[i].id} meets ${C[j].id} at ${hit[0].map(v => v.toFixed(2)).join(', ')}, ${hit.length} points`); }
  for (const c of C) {
    for (const s of [1, -1]) tell(c.id, 'chain pipe ' + (s > 0 ? 'port' : 'starboard'), near(c.P, chainPipe(s), CHAIN.r + .02));
    for (const e of listOf('machinery').values()) if (e.path && /^ground-tackle\/pipes|^steam\/steering/.test(e.part ?? e.id) || e.id === 'steam/windlass') { const w = lineOf(e.id), ends = Object.values(entryJoints(c.id)); tell(c.id, e.id, near(c.P, w.line, w.sec.d / 2).filter(o => !ends.some(q => len(sub(q, o.p)) < .16))); }
    for (const r of RODS) tell(c.id, 'rod to ' + r.to, near(c.P, r.path, .02).filter(o => len(sub(o.p, r.path.at(-1))) > .06));
    for (const b of pieces('beam', -8, 254)) if (b.id.startsWith('steel/beam/B/')) { const x = b.path[0][0], R = lengths('B', x), z = b.path[0][2]; const hit = c.P.filter(p => Math.abs(p[0] - x) < b.size[0] / 2 && R.some(([y0, y1]) => p[1] > y0 && p[1] < y1) && p[2] > z - b.size[1] / 2 + .002 && p[2] < z + b.size[1] / 2); if (hit.length) bad.push(`${c.id} meets ${b.id} at ${hit[0].map(v => v.toFixed(2)).join(', ')}`); }
  }
  return {bad, points: C.reduce((s, c) => s + c.P.length, 0)};
}
// Rods of the hand wheels in a beam of B: a channel, web on the frame, flanges forward of it.
export const inBeams = () => { const out = []; for (const r of RODS) for (let i = 1; i < r.path.length; i++) for (let k = 0; k <= 60; k++) { const p = r.path[i].map((v, j) => r.path[i - 1][j] + (v - r.path[i - 1][j]) * k / 60); for (const b of pieces('beam', p[0] - .2, p[0] + .2)) if (b.id.includes('/B/') && p[0] > b.path[0][0] - .015 && p[0] < b.path[0][0] + .104 && Math.abs(p[2] - b.path[0][2]) < b.size[1] / 2 + .015) out.push(`rod to ${r.to} in ${b.id} at ${p.map(v => v.toFixed(2)).join(', ')}`); } return [...new Set(out)]; };
const entryJoints = part => { for (const e of listOf('machinery').values()) if (e.what === 'engine' && e.part === part) return e.joints; return {}; };
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const {bad, points} = await fits(); for (const b of bad) console.log('NO ', b); console.log(`${bad.length} meetings; ${points} points on nine machines`); }
