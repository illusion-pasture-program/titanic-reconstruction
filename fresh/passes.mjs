// How the page draws each triangle. Most surfaces share one way; what is in
// PASS after the first has pipes of its own in app/renderer.ts, so that the
// rest of the ship does not pay for it. build.mjs sorts the triangles by this.
//
//   glass, blown   laid over what is behind them, last
//   cut, bead      glass one looks into; drawn like something solid
//   silk           shines by the way its threads run (#1313)
//   coal           burns, and its glow stirs (#1552)
//   flame          a sheet of fire: adds its light to what is behind it
//   wire           a round tube too thin to see from afar (#1546)
export const PASS = [{glass: false}, {glass: true}, {glass: false, as: 'cut'}, {glass: false, as: 'bead'}, {glass: true, as: 'blown'}, {glass: false, as: 'silk'},
  {glass: false, as: 'coal'}, {glass: true, as: 'flame'}, {glass: false, as: 'wire'}];
export const WIRE = PASS.length - 1;
const BY = {glass: 1, cut: 2, bead: 3, blown: 4, coal: 6, flame: 7};
// The way of a material, whatever wears it.
export const wayOf = m => m.silk ? 5 : BY[m.kind] ?? 0;

// Round tubes of a radius up to THICK, in runs of LONG and more: stays, wires,
// ropes, rails. They are found by their shape, so no maker need name them. A
// point p of a tube with the outside direction n lies r from the axis, so for
// two points of one ring p - q = r (n - m). A ring counts only if it goes all
// the way round: the rounded edge of a board passes the first test, and drawn
// wider it would tear away from its board.
//
// Returns the radius at every point, 0 where there is no wire. `ok` leaves
// points out: what is under a roof, and what moves.
export const THICK = .03, LONG = .3;
export function wires(s, ok = () => true) {
  const n = s.pos.length / 3, P = s.pos, N = s.nrm, I = s.idx, up = new Int32Array(n).map((_, i) => i), sum = new Float32Array(n), hits = new Uint16Array(n), far = new Float32Array(n), out = new Float32Array(n);
  const root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  const edge = (i, j) => {
    const a = i * 3, b = j * 3, x = P[a] - P[b], y = P[a + 1] - P[b + 1], z = P[a + 2] - P[b + 2], u = N[a] - N[b], v = N[a + 1] - N[b + 1], w = N[a + 2] - N[b + 2], bend = u * u + v * v + w * w;
    if (bend < .06) { // along the tube, or flat
      const l = Math.hypot(x, y, z); if (Math.abs(x * N[a] + y * N[a + 1] + z * N[a + 2]) < l * .06) { far[i] = Math.max(far[i], l); far[j] = Math.max(far[j], l); } return;
    }
    const r = (x * u + y * v + z * w) / bend; if (r < 5e-4 || r > THICK || Math.hypot(x - r * u, y - r * v, z - r * w) > r * .25) return;
    sum[i] += r; sum[j] += r; hits[i]++; hits[j]++; up[root(i)] = root(j);
  };
  for (let t = 0; t < I.length; t += 3) if (ok(I[t])) { edge(I[t], I[t + 1]); edge(I[t + 1], I[t + 2]); edge(I[t + 2], I[t]); }
  // Does a ring close? Then its directions cancel, but for the one at the seam.
  const turn = new Map();
  for (let i = 0; i < n; i++) if (hits[i]) { const k = root(i), q = turn.get(k) ?? turn.set(k, [0, 0, 0, 0]).get(k); q[0] += N[i * 3]; q[1] += N[i * 3 + 1]; q[2] += N[i * 3 + 2]; q[3]++; }
  for (let i = 0; i < n; i++) if (hits[i]) { const q = turn.get(root(i)), r = sum[i] / hits[i]; if (q[3] > 3 && Math.hypot(q[0], q[1], q[2]) < q[3] * .27 && far[i] >= Math.max(LONG, r * 12)) out[i] = r; }
  return out;
}
// What the fourth byte of a direction says of a wire: below 0, and finer steps
// for thin ones. app/glass.wgsl, wire(), reads it.
export const wireByte = r => -Math.max(1, Math.min(127, Math.round(Math.sqrt(r / THICK) * 127)));
