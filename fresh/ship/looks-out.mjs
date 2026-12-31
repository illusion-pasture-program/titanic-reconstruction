// What an eye inside her sees of the outside: rays all round from one place, and what each meets
// first. Ends of note 173: an outer plate seen from inside is an opening, for daylight stands on it.
const OUTER = /^(front|out)/, SHELL = /^hull\/(white|black|bottom|stem|stern-frame|bulwarks|knuckle|counter)/, WITHIN = /cable-locker|windlass|ground-tackle|spare-anchor/;
const C = .5, key = (i, j, k) => (i + 200) * 4e6 + (j + 200) * 2e3 + k + 200, kept = new WeakMap();
function cells(s) {
  if (kept.has(s)) return kept.get(s); const m = new Map(), {pos, idx} = s;
  for (let t = 0; t < idx.length; t += 3) { const q = [0, 1, 2].map(k => idx[t + k] * 3), r = [0, 1, 2].map(k => { const v = q.map(o => pos[o + k]); return [Math.floor(Math.min(...v) / C), Math.floor(Math.max(...v) / C)]; });
    for (let i = r[0][0]; i <= r[0][1]; i++) for (let j = r[1][0]; j <= r[1][1]; j++) for (let k = r[2][0]; k <= r[2][1]; k++) { const h = key(i, j, k), l = m.get(h); if (l) l.push(t); else m.set(h, [t]); } }
  kept.set(s, m); return m;
}
/** First triangle a ray meets (its place in s.idx, or -1) and how far off. */
export function first(s, o, d, far = 30) {
  const m = cells(s), {pos, idx} = s, i = o.map(v => Math.floor(v / C)), step = d.map(v => v > 0 ? 1 : -1), dt = d.map(v => Math.abs(v) < 1e-12 ? 1e9 : C / Math.abs(v)), next = d.map((v, k) => Math.abs(v) < 1e-12 ? 1e9 : ((i[k] + (v > 0 ? 1 : 0)) * C - o[k]) / v); let best = far, who = -1, at = 0;
  while (at < best) {
    for (const t of m.get(key(...i)) ?? []) {
      const A = idx[t] * 3, B = idx[t + 1] * 3, D = idx[t + 2] * 3, ax = pos[A], ay = pos[A + 1], az = pos[A + 2], u0 = pos[B] - ax, u1 = pos[B + 1] - ay, u2 = pos[B + 2] - az, v0 = pos[D] - ax, v1 = pos[D + 1] - ay, v2 = pos[D + 2] - az, p0 = d[1] * v2 - d[2] * v1, p1 = d[2] * v0 - d[0] * v2, p2 = d[0] * v1 - d[1] * v0, det = u0 * p0 + u1 * p1 + u2 * p2; if (Math.abs(det) < 1e-14) continue;
      const a = o[0] - ax, b = o[1] - ay, c = o[2] - az, x = (a * p0 + b * p1 + c * p2) / det; if (x < 0 || x > 1) continue; const q0 = b * u2 - c * u1, q1 = c * u0 - a * u2, q2 = a * u1 - b * u0, y = (d[0] * q0 + d[1] * q1 + d[2] * q2) / det; if (y < 0 || x + y > 1) continue; const r = (v0 * q0 + v1 * q1 + v2 * q2) / det; if (r > 1e-4 && r < best) { best = r; who = t; }
    }
    const k = next[0] < next[1] ? next[0] < next[2] ? 0 : 2 : next[1] < next[2] ? 1 : 2; at = next[k]; i[k] += step[k]; next[k] += dt[k];
  }
  return [who, best];
}
/** `rays` looks from `eye`, evenly all round: how many go out, past what, and where. A pane is a wall here. */
export function seen(s, eye, rays = 20000) {
  const out = {n: 0, who: {}, at: []};
  for (let n = 0; n < rays; n++) { const c = 1 - 2 * (n + .5) / rays, r = Math.sqrt(1 - c * c), a = n * 2.399963, d = [Math.cos(a) * r, Math.sin(a) * r, c], [t, l] = first(s, eye, d), p = t < 0 ? null : s.parts[s.vpart[s.idx[t]]];
    if (p && (/glass/i.test(s.vmat[s.idx[t]]) || WITHIN.test(p.id) || !(OUTER.test(p.region ?? '') || SHELL.test(p.id)))) continue;
    out.n++; const k = p?.id ?? 'nothing'; out.who[k] = (out.who[k] ?? 0) + 1; out.at.push(eye.map((v, k) => +(v + d[k] * l).toFixed(2)).join(' ')); }
  return out;
}
