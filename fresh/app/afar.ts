// Where the fine shadow map belongs for an eye far from what it looks at: on the thing that fills the
// middle of its picture. Near by, or when nothing is there, null: then it lies a little ahead of the eye.
import type {Vec3} from '../../src/engine/math';

export const AFAR = 40; // metres; nearer, the map ahead of the eye reaches it (26 m to each side)
const TRY = [[0, 0], [0, -.35], [.4, -.35], [-.4, -.35], [0, -.7]]; // sky may stand in the middle, between two funnels

export function farSeen(cam: {eye: Vec3; view: ArrayLike<number>; proj: ArrayLike<number>}, cast: (o: Vec3, d: Vec3) => number | undefined): Vec3 | null {
  const V = cam.view, P = cam.proj;
  for (const [i, j] of TRY) {
    // The middle of the picture, not of the lens: a piece of a photograph may lie far to one side.
    const x = (i + P[8]) / P[0], y = (j + P[9]) / P[5], v = [0, 1, 2].map(k => V[k * 4] * x + V[k * 4 + 1] * y - V[k * 4 + 2]), l = Math.hypot(...v), d = v.map(q => q / l) as Vec3, t = cast(cam.eye, d);
    if (t !== undefined) return t > AFAR ? cam.eye.map((q, k) => q + d[k] * t) as Vec3 : null;
  }
  return null;
}
