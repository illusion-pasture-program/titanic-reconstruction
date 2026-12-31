// Drains athwart, led over or under the girders. A beam stands on the girder, so between two
// beams the girder leaves the depth of a beam free under the plate: .23 to .25, .15 under the
// boat deck. A drain that was laid by its fall alone comes to the outer girder just in its web.
// Here it is raised upstream of it as far as it must, with its fall, and comes down again
// behind it; or it goes under it, and from there on lower. The smaller change is taken.
//
//   over(net)      called by runs-finish.mjs --over; tells what found no room
//
// What enters such a drain goes with it: slope() and join() in runs-finish.mjs.
import {items} from '../../ship/structure/list.mjs';
import {bodies, field, looked} from './steel-cross.mjs';

const r4 = p => p.map(v => Math.round(v * 1e4) / 1e4), TOUCH = .006, list = v => v == null ? [] : Array.isArray(v) ? v : [v], flat = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
export function over(net, {only = /^waste\//, least = .0125 /* 1 in 80 */} = {}) {
  const hits = field(looked()), all = items(), carry = all.filter(m => ['girder', 'trunk carling'].includes(m.what)).flatMap(m => bodies(m).filter(b => b.X).map(b => ({...b, id: m.id}))), beams = all.filter(m => m.what === 'beam').flatMap(m => bodies(m).filter(b => b.X)), done = [], none = [];
  // Where the line crosses each member in plan: [metres along, foot, top], as one piece per member.
  const crossed = (P, r) => { const M = new Map(); let s = 0; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = flat(a, b); if (l > .02) for (const g of carry) {
      let t0 = 0, t1 = 1; for (const k of [0, 1]) { const d = b[k] - a[k], lo = g.lo[k] - r, hi = g.hi[k] + r; if (Math.abs(d) < 1e-9) { if (a[k] < lo || a[k] > hi) t0 = 2; } else { const u = (lo - a[k]) / d, v = (hi - a[k]) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } }
      if (t0 >= t1) continue; const z = a[2] + (b[2] - a[2]) * (t0 + t1) / 2; if (z < g.lo[2] - .35 || z > g.hi[2] + .35) continue; const o = M.get(g.id) ?? {id: g.id, s0: 1e9, s1: -1e9, lo: 1e9, hi: -1e9}; o.s0 = Math.min(o.s0, s + t0 * l); o.s1 = Math.max(o.s1, s + t1 * l); o.lo = Math.min(o.lo, g.lo[2]); o.hi = Math.max(o.hi, g.hi[2]); M.set(g.id, o); }
    s += l; } return [...M.values()].sort((a, b) => a.s0 - b.s0); };
  // The underside of the deck at a place: the top of the nearest beam, web and flanges together.
  const roof = p => { let d = 9, z = Infinity; for (const m of beams) if (m.lo[1] < p[1] + .3 && m.hi[1] > p[1] - .3 && m.hi[2] > p[2] - .2 && m.lo[2] < p[2] + .5) { const q = Math.min(Math.abs(m.lo[0] - p[0]), Math.abs(m.hi[0] - p[0])); if (q > 1.5 || q > d + .1) continue; z = q < d - .1 || z === Infinity ? m.hi[2] : Math.max(z, m.hi[2]); d = Math.min(d, q); } return z; };

  // One level part of a run, P[a] to P[b]. Returns the new path, or null where nothing is to do.
  const part = (e, d, a, b) => {
    const r = d / 2, P = e.path, L = P.slice(a, b + 1), along = L.map(() => 0); for (let i = 1; i < L.length; i++) along[i] = along[i - 1] + flat(L[i - 1], L[i]); const end = along.at(-1);
    const at = s => { for (let i = 1; i < L.length; i++) if (s <= along[i] + 1e-9) { const l = along[i] - along[i - 1], t = l ? (s - along[i - 1]) / l : 0; return L[i - 1].map((v, k) => v + (L[i][k] - v) * t); } return [...L.at(-1)]; };
    const C = crossed(L, r), hit = C.filter(c => [c.s0, (c.s0 + c.s1) / 2, c.s1].some(s => { const z = at(Math.max(0, Math.min(end, s)))[2]; return z - r < c.hi - .005 && z + r > c.lo + .005; })); if (!hit.length) return null;
    const f0 = e.fall ?? .02, first = hit[0], last = hit.at(-1), rows = s => [...new Set(s.map(v => Math.round(v * 1e4) / 1e4))].sort((x, y) => x - y), most = (S, Q) => Math.max(...Q.map((p, i) => Math.abs(p[2] - at(S[i])[2])));
    // Over it, with the fall of the run where there is room for it, else less, to 1 in 80.
    let up = null; { const need = C.filter(c => c.s0 <= last.s0 + .01).map(c => ({s: Math.min(c.s1, end), z: c.hi + r + TOUCH}));
      for (const f of [f0, .0165, .0145, least].filter(f => f <= f0)) { const z = s => Math.max(at(s)[2], ...need.filter(n => n.s >= s - 1e-9).map(n => n.z + (n.s - s) * (f + .0004))), S = rows([...along.filter(s => s < last.s1), ...need.map(n => n.s)]), Q = S.map(s => [...at(s).slice(0, 2), z(s)]);
        if (Q.some(p => p[2] + r > roof(p) + .001)) continue; const back = last.s1 + .25, rest = [...end > back + .1 ? [at(back)] : [], ...L.filter((p, i) => along[i] > Math.max(last.s1 + .12, end > back + .1 ? back : 0))]; up = {f, by: most(S, Q), path: [...P.slice(0, a), ...Q, ...rest, ...P.slice(b + 1)], says: `+${most(S, Q).toFixed(3)} fall ${f} over`}; break; } }
    // Under it, and from there on lower with all that comes in: the rest has to end in a drop,
    // or at the side, where the opening goes down with it.
    let down = null; { const tail = P.length - 1 === b, out = tail ? net.row(list(e.to)[0]) : null, caps = C.filter(c => c.s0 >= first.s0 - .01).map(c => ({s: Math.max(0, c.s0), z: c.lo - r - TOUCH})), z = s => Math.min(at(s)[2], ...caps.filter(c => c.s <= s + 1e-9).map(c => c.z - (s - c.s) * (f0 + .0004))), S = rows([...along, ...caps.map(c => c.s)]), Q = S.map(s => [...at(s).slice(0, 2), z(s)]);
      if (!(tail && out?.what !== 'outlet') && !(P[b + 1] && Q.at(-1)[2] < P[b + 1][2] + .05)) down = {by: most(S, Q), path: [...P.slice(0, a), ...Q, ...P.slice(b + 1)], out: tail ? out : null, z, says: `-${most(S, Q).toFixed(3)} under`}; }
    const way = up && (!down || up.by <= down.by) ? up : down; if (!way) return {none: true};
    if (way === up && up.f < f0) e.fall = up.f;
    if (way === down) {
      for (const o of net.rows('plumbing-waste')) if (o.path && list(o.to).includes(e.id)) { const q = o.path.at(-1); for (let i = 1; i < L.length; i++) { const l = along[i] - along[i - 1], u = [0, 1].map(k => (L[i][k] - L[i - 1][k]) / (l || 1)), t = (q[0] - L[i - 1][0]) * u[0] + (q[1] - L[i - 1][1]) * u[1], w = Math.abs((q[0] - L[i - 1][0]) * u[1] - (q[1] - L[i - 1][1]) * u[0]), s = along[i - 1] + Math.max(0, Math.min(l, t)); if (l && t > -.02 && t < l + .02 && w < .03 && Math.abs(at(s)[2] - q[2]) < .06) { q[2] = r4([down.z(s)])[0]; delete o.through; break; } } }
      if (down.out) { const p = r4(down.path.at(-1)); down.out.at = p; for (const k in down.out.joints) down.out.joints[k] = [...p]; }
    }
    return {path: way.path.map(r4), says: `${way.says} ${hit.map(h => h.id).join(' ')}`};
  };
  for (const e of net.rows('plumbing-waste')) {
    const d = e.size?.d ?? e.size; if (!e.path || !only.test(e.id) || typeof d !== 'number' || !hits({id: e.id, sys: 'waste', what: e.what, size: d, path: e.path, bend: e.bend}).some(h => /^(steel\/)?(girder|carling)\//.test(h.steel))) continue;
    // The level parts, from the last to the first, so that the places before keep their number.
    const parts = []; for (let i = 0; i < e.path.length - 1; i++) { if (flat(e.path[i], e.path[i + 1]) < .3 || e.path[i][2] - e.path[i + 1][2] > .35) continue; let b = i; while (b < e.path.length - 1 && e.path[b][2] - e.path[b + 1][2] < .35) b++; parts.push([i, b]); i = b; }
    for (const [a, b] of parts.reverse()) { const w = part(e, d, a, b); if (!w) continue; if (w.none) { none.push(e.id); continue; } e.path = w.path; delete e.through; done.push(`${e.id} ${w.says}`); }
  }
  return {done, none};
}
