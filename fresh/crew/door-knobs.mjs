// Where the knobs of each leaf stand, measured from the triangles: on either side of a leaf the knob is
// what stands out furthest at the height of a hand. The page hangs a single leaf by its place in the ship
// (first-doors.mjs), whichever way round it was drawn, or by the edge its maker names.
import {hingeAt} from '../ship/first-doors.mjs';
// -> [{id, at, hinge, sides: [{side, out, u}]}]: u runs from 0 at the hinge to 1 at the free edge.
export function knobs(s) {
  const L = s.leaves.map(l => { const e = [l.b[0] - l.a[0], l.b[1] - l.a[1]], long = Math.hypot(...e); return {l, long, e: e.map(v => v / long), P: []}; }), turning = q => q.l.hung === 'mid';
  for (let i = 0; i < s.vleaf.length; i++) {
    const q = L[s.vleaf[i] - 1]; if (!q || turning(q)) continue;
    const x = s.pos[3 * i] - q.l.a[0], y = s.pos[3 * i + 1] - q.l.a[1], z = s.pos[3 * i + 2] - q.l.a[2]; if (z < .7 || z > 1.35) continue;
    q.P.push([x * -q.e[1] + y * q.e[0], (x * q.e[0] + y * q.e[1]) / q.long]);
  }
  const ajar = q => { const o = q.P.map(p => p[0]); return Math.max(...o) - Math.min(...o) > .35; }; // drawn standing open: its knob is not over the opening
  return L.filter(q => q.P.length && !ajar(q)).map(q => {
    const P = q.P, turn = q.l.hung ? q.l.hung === 'b' : hingeAt(q.l.a, q.l.b, q.l.a[2]), o = P.map(p => p[0]).sort((a, b) => a - b), sides = [];
    for (const k of [1, -1]) {
      const top = k > 0 ? o.at(-1) : o[0], near = P.filter(p => k * (top - p[0]) < .012), u = near.reduce((t, p) => t + p[1], 0) / near.length, wide = Math.max(...near.map(p => p[1])) - Math.min(...near.map(p => p[1]));
      if (wide * q.long < .16) sides.push({side: k, out: top, u: turn ? 1 - u : u}); // a knob or a lever, no rail and no panel
    }
    return {id: s.parts[q.l.part].id, at: [0, 1, 2].map(k => (q.l.a[k] + q.l.b[k]) / 2), hung: q.l.hung, hinge: turn ? 'b' : 'a', sides};
  });
}
