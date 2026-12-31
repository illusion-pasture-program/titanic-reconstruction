// The teeth of a worm wheel, hollowed round the worm. works.mjs draws those of a spur or slanting
// wheel; a worm wheel is cut by a hob of the worm's own shape, so in every plane beside the middle
// one the tooth follows the thread round the axis of the worm: it lies further out by the curve of
// the worm, and turns with the thread by the angle there, not by the straight slope. In the middle
// plane it is the outline of works.mjs, which the checks measure.
import {DEDENDUM} from '../works.mjs';

const TAU = 2 * Math.PI;

export function hollowTeeth(g, W, part, {link, rim, far, near, corner = .55}) {
  const [l, i] = W.meshes(part, link)[0], w = l.wheel[i], b = l.width, M = l.form.module, rw = l.radius, inner = w.r - DEDENDUM * M - rim;
  if (far) return W.teeth(g, part, {link, rim, far});
  (W.drawn ??= {})[`${l.name}/${i}`] = [-180, 180];
  const {ring, sharp} = W.outline(l, i, {points: 3}), n = near ? 6 : 4, lead = l.lead * Math.sign(w.helix), most = w.r + M + corner * M; // the corners are turned off at this radius
  const cuts = Array.from({length: n + 1}, (_, j) => (j / n - .5) * b), N = ring.length;
  const at = (r, a, z) => { const out = rw - Math.sqrt(rw * rw - z * z), turn = a - lead * Math.asin(z / rw) / TAU / w.r, q = Math.min(most, r + out); return [q * Math.cos(turn), q * Math.sin(turn), z]; };
  g.at(W.frameOf(l, i), () => {
    g.loft(cuts.map(z => ring.map(([r, a]) => at(r, a, z))), {closeU: true, creaseCol: sharp});
    const m = near ? 96 : 48, plain = z => Array.from({length: m}, (_, k) => { const a = k / m * TAU; return [inner * Math.cos(a), inner * Math.sin(a), z]; });
    g.loft([cuts[0], cuts[n]].map(plain), {closeU: true, flip: true});
    // Faces: a ring of plate under the teeth, and each tooth closed on its own foot.
    for (const s of [-1, 1]) {
      const z = s * b / 2, V = (x, y) => g.vertex([x, y, z], [0, 0, s], [x, y]), tri = (a, c, d) => s > 0 ? g.tri(a, c, d) : g.tri(a, d, c), edge = ring.map(([r, a]) => at(r, a, z));
      const top = edge.map(([x, y]) => V(x, y)), low = edge.map(([x, y]) => { const q = inner / Math.hypot(x, y); return V(x * q, y * q); });
      for (let k = 0; k < N; k++) { const e = (k + 1) % N; tri(low[k], top[k], top[e]); tri(low[k], top[e], low[e]); }
    }
  });
  return {inner, tip: most, root: w.r - DEDENDUM * M, r: w.r, width: b};
}
