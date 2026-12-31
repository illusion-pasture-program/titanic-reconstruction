// Opal glass: a pane that shows one soft light and nothing of what lies behind it.
//
// The bake keeps for every corner of a pane what falls on it just there, so the shade of a bar
// close behind it is seen on the glass (note 181: the frame of the skylight, .36 over the crown of
// the dome). A material with `even: r` takes at each corner the mean over the glass about it, near
// parts counting most, r the width of that in metres. Day and lamps alike; the light the glass
// sends into the room is not touched.
import {read, write} from './ends.mjs';

/** Changes `light` (eight bytes a corner, day and lamps) in place; gives the number of corners. `mats`: the list of materials, `vmat` points into it. */
export function evenGlass({pos, idx, vmat, vpart}, mats, light) {
  const on = mats.map(m => m?.even ?? 0), glass = mats.map(m => !!m?.spread), parts = new Map(); if (!on.some(Boolean)) return 0;
  for (let v = 0; v < vmat.length; v++) if (on[vmat[v]]) { const p = parts.get(vpart[v]) ?? parts.set(vpart[v], []).get(vpart[v]); p.push(v); }
  const from = new Map([...parts.keys()].map(p => [p, []]));
  for (let t = 0; t < idx.length; t += 3) {
    const list = from.get(vpart[idx[t]]); if (!list || !glass[vmat[idx[t]]]) continue;
    const [a, b, c] = [0, 1, 2].map(k => { const i = idx[t + k] * 3; return [pos[i], pos[i + 1], pos[i + 2]]; }), u = b.map((q, k) => q - a[k]), w = c.map((q, k) => q - a[k]), area = Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2;
    const l = [0, 4].map(o => [0, 1, 2].map(k => [0, 1, 2].reduce((n, q) => n + read(light, idx[t + q] * 8 + o)[k] / 3, 0)));
    list.push({p: a.map((q, k) => (q + b[k] + c[k]) / 3), area, l});
  }
  let n = 0; const put = [];
  for (const [part, list] of parts) for (const v of list) {
    const r = on[vmat[v]], p = [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]], sum = [[0, 0, 0], [0, 0, 0]]; let all = 0;
    for (const q of from.get(part)) { const d2 = (q.p[0] - p[0]) ** 2 + (q.p[1] - p[1]) ** 2 + (q.p[2] - p[2]) ** 2, k = q.area * Math.exp(-d2 / (2 * r * r)); all += k; for (const o of [0, 1]) for (let c = 0; c < 3; c++) sum[o][c] += k * q.l[o][c]; }
    if (all > 0) { put.push([v, sum.map(s => s.map(c => c / all))]); n++; }
  }
  for (const [v, [day, lamp]] of put) { write(light, v * 8, day); write(light, v * 8 + 4, lamp); }
  return n;
}
