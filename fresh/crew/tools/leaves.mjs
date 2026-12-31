// The hinged leaves of the plan as they are hung and turn, without a built pack: edge from
// first-doors.mjs, side from door-ways.mjs, as app/doors.ts puts the two together. For the rules
// that keep the swing clear while something is laid; door-swing.mjs asks the same of a whole pack.
//
//   FRESH_RUNS=<copy> node fresh/crew/tools/leaves.mjs     pipes of water and waste that stop a leaf early
import {pathToFileURL} from 'node:url';
import {doorWays} from '../../ship/door-ways.mjs';
import {hingeAt} from '../../ship/first-doors.mjs';
import {DECKS, plan} from '../../ship/plan.mjs';

export const EARLY = 1.2;                    // 69 degrees: a leaf that gets so far is out of the way
const HEEL = .20, EDGE = .06, SILL = .1, HEAD = 1.75; // as app/leaf.ts: the frame, the last of the edge, foot and head
let list = null;
export function leaves() {
  if (list) return list; list = [];
  const walls = Object.fromEntries(DECKS.map(d => [d, (plan.houses[d]?.walls ?? []).filter(w => w.opening?.type === 'door')]));
  for (const w of doorWays()) {
    const o = walls[w.d]?.find(o => Math.hypot((o.p[0] + o.q[0]) / 2 - w.at[0], (o.p[1] + o.q[1]) / 2 - w.at[1]) < .02); if (!o) continue;
    const l = Math.hypot(o.q[0] - o.p[0], o.q[1] - o.p[1]), pair = l > 1.15, z = w.at[2];
    // A pair is hung at both ends, each leaf half as broad.
    for (const k of pair ? [0, 1] : [hingeAt(o.p, o.q, z)]) { const H = k ? o.q : o.p, F = k ? o.p : o.q, e = [0, 1].map(i => (F[i] - H[i]) / l); list.push({d: w.d, at: w.at, hinge: H, e, n: w.to, long: pair ? l / 2 : l, z}); }
  }
  return list;
}
const cells = new Map(), key = (x, y) => Math.floor(x / 2) * 1000 + Math.floor(y / 2);
function near(lo, hi) {
  if (!cells.size) for (const f of leaves()) { const k = key(...f.hinge); (cells.get(k) ?? cells.set(k, []).get(k)).push(f); }
  const out = []; for (let x = Math.floor((lo[0] - 1.6) / 2); x <= Math.floor((hi[0] + 1.6) / 2); x++) for (let y = Math.floor((lo[1] - 1.6) / 2); y <= Math.floor((hi[1] + 1.6) / 2); y++) out.push(...cells.get(x * 1000 + y) ?? []); return out;
}
// The leaves that a pipe of radius `r` along `path` stops before EARLY: [{leaf, angle, at}].
export function stops(path, r) {
  const hit = new Map();
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], l = Math.hypot(...b.map((v, k) => v - a[k])), n = Math.max(1, Math.ceil(l / .03));
    for (const f of near([0, 1].map(k => Math.min(a[k], b[k])), [0, 1].map(k => Math.max(a[k], b[k])))) {
      if (Math.max(a[2], b[2]) + r < f.z + SILL || Math.min(a[2], b[2]) - r > f.z + HEAD) continue;
      for (let k = 0; k <= n; k++) {
        const p = a.map((v, m) => v + (b[m] - v) * k / n); if (p[2] + r < f.z + SILL || p[2] - r > f.z + HEAD) continue;
        const u = [p[0] - f.hinge[0], p[1] - f.hinge[1]], x = u[0] * f.e[0] + u[1] * f.e[1], y = u[0] * f.n[0] + u[1] * f.n[1], d = Math.hypot(x, y); if (d + r < HEEL || d - r > f.long - EDGE) continue;
        const g = Math.atan2(y, x) - Math.asin(Math.min(1, r / Math.max(d, r))); if (g > .14 && g < EARLY && g < (hit.get(f)?.angle ?? 9)) hit.set(f, {leaf: f, angle: g, at: p});
      }
    }
  }
  return [...hit.values()];
}
// Of the pipes as trades/plumbing.mjs draws them in the rooms; a run that is not joined yet is not drawn.
export async function stopped() {
  const {pipesIn, turned} = await import('../../ship/trades/plumbing.mjs'), out = [], look = (id, path, r) => { for (const s of stops(path, r)) out.push({id, ...s}); };
  for (const o of pipesIn()) for (const r of o.runs) look(r.id, r.line, r.d / 2);
  for (const t of turned()) { look(t.e.id, t.line, (t.e.size.d ?? t.e.size) / 2); if (t.stack) look(t.to.id, t.stack, (t.to.size.d ?? t.to.size) / 2); }
  return out;
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const l = await stopped(); for (const s of l) console.log(`${s.leaf.d} ${s.leaf.at.join()} ${s.leaf.long.toFixed(2)} wide: ${Math.round(s.angle * 57.3)} deg at ${s.at.map(v => v.toFixed(2)).join()} by ${s.id}`);
  console.log(`${leaves().length} leaves, ${l.length} pipes stop one before ${Math.round(EARLY * 57.3)} degrees`);
}
