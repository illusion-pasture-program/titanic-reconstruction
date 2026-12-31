// The white plating of the side over the doubled band: its laps, butts and rows of heads.
// It was one smooth white sheet up to the windows of B; st0391 and st0406 (Titanic) and H1502
// (Olympic) show plates. Every place and number: runs/shell-band.json, `white`.
//
//   whiteHeads(side, colour)    every head, {x, z, on}
//   whiteSide(g, side, {...})   one side, drawn as starboard; called by rivets.mjs
import {deckZ, plan} from '../plan.mjs';
import {hullHalf} from '../readings.mjs';
import {half, outward} from '../sheets.mjs';
import {between} from '../steel.mjs';
import {ROWS, PITCH} from '../plating.mjs';
import {faceAt, onPlate} from './plates.mjs';
import {lightOf} from './lights.mjs';
import {head} from '../hull.mjs'; // hull.mjs draws this file: only its functions may call it, never the top of the file

export const W = ROWS.white, PLATE = .010;
const zB = x => deckZ('B', x);
// Where the side of B stands: cabins.mjs draws it to 155.57, front.mjs from there.
export const faceB = x => x < 155.571 ? 13.829 : Math.min(13.84, hullHalf(x, zB(x)));
export const butts = [...new Set([...W.butts.at, ...(({inferred_from: o, every: d, inferred_x: [a, b], at}) => Array.from({length: 40}, (_, i) => +(o + (i - 20) * d).toFixed(3)).filter(x => x > a && x < b && !at.some(q => Math.abs(q - x) < 1)))(W.butts)])].sort((a, b) => a - b);
// The hole a head keeps clear of is the one cut in the plate, not the smaller pane of the plan.
const LIGHTS = plan.ports.map(p => { const L = lightOf(p); return {x: p.x, z: p.z, side: Math.sign(p.y), w: (L.d ?? L.w) / 2, h: (L.d ?? L.h) / 2, round: !!L.d}; }), FREE = W.head.across / 2 + .025;
export const inLight = (p, x, z, free = 0) => p.round ? Math.hypot(p.x - x, p.z - z) < p.w + free : Math.abs(p.x - x) < p.w + free && Math.abs(p.z - z) < p.h + free;

// `on`: 'hull', on the hull's plate, or 'B', on the bulwark plate.
export function whiteHeads(side, colour) {
  const out = [], near = LIGHTS.filter(p => p.side === side), field = x => butts.find(b => x > b - W.butts.rows * W.butts.across - .1 && x < b + .06);
  const put = (x, z, on = 'hull') => { if (on === 'B' || z < head(x) - .02 && !near.some(p => inLight(p, x, z, FREE))) out.push({x, z, on}); };
  const along = ([a, b], f) => { for (let i = Math.ceil(a / PITCH); i * PITCH <= b; i++) f(i * PITCH); };
  // Beside the well the white is a strip .05 high in ours, .1 in st0391: there the row keeps its middle.
  along(W.row.x, x => put(x, Math.min(colour(x) + W.row.over_paint, (colour(x) + head(x)) / 2)));
  // Two rows at each lap, head over head.
  const {bulwark: K, rows_at_lap: R} = W; for (const d of R.below) { along(K.x, x => put(x, zB(x) + K.top - d, 'B')); along([W.row.x[0], K.x[1]], x => put(x, zB(x) + W.lap_B.at - d)); }
  for (const d of R.fore) along([K.x[1], W.frames.x[1]], x => put(x, zB(x) + d));
  for (const {x} of between(...W.frames.x)) if (!field(x)) for (let z = zB(x) + W.frames.to_B; z > colour(x) + W.frames.from_paint; z -= W.frames.pitch) put(x, z);
  const F = between(...W.spots.x), p = W.frames.pitch; for (let i = 1; i < F.length; i++) for (const [t, k] of [[.25, 0], [.5, 1], [.75, 0]]) { const x = F[i - 1].x + (F[i].x - F[i - 1].x) * t; for (let z = zB(x) + W.frames.to_B - k * p; z > colour(x) + W.frames.from_paint; z -= 2 * p) put(x, z); }
  for (const b of butts) for (let i = 0; i < W.butts.rows; i++) { const x = b - .045 - i * W.butts.across; for (let z = zB(x) + W.butts.to_B; z > colour(x) + .13; z -= W.butts.pitch) put(x, z); }
  return out;
}

export function whiteSide(g, side, {colour, xs}) {
  // Small caps of their own, not the large ones of the band: a ring at the foot, one half way up, a top.
  const {across, high} = W.head, r = across / 2, n = 6;
  g.mat('white'); for (const {x, z, on} of whiteHeads(side, colour)) {
    const low = Math.min(z, zB(x)), N = on === 'B' ? [0, -1, 0] : outward(x, low), at = on === 'B' ? [x, -faceB(x) - PLATE, z] : onPlate(x, low, side, 0).map((q, i) => i === 2 ? z : q);
    const l = Math.hypot(N[0], N[1]), A = [-N[1] / l, N[0] / l, 0], B = [N[1] * A[2] - N[2] * A[1], N[2] * A[0] - N[0] * A[2], N[0] * A[1] - N[1] * A[0]];
    const put = (q, h, t, tilt) => { const c = Math.cos(t), s = Math.sin(t), out = A.map((a, k) => a * c + B[k] * s); return g.vertex(at.map((v, k) => v + out[k] * q + N[k] * h), N.map((v, k) => v * Math.cos(tilt) + out[k] * Math.sin(tilt)), [x + q * c, z + q * s]); };
    // The foot stands clear of the plate, for light is baked by the corner. A few heads close over the paint are black all the same: cause not found.
    const rings = [[r, .002, 1.3], [r * .66, high * .68, .7]].map(([q, h, tilt], j) => Array.from({length: n}, (_, i) => put(q, h, (i + j / 2) / n * 2 * Math.PI, tilt))), top = put(0, high, 0, 0);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; g.tri(rings[0][i], rings[0][j], rings[1][i]); g.tri(rings[0][j], rings[1][j], rings[1][i]); g.tri(rings[1][i], rings[1][j], top); }
  }
  // The bulwark plate before the foot of the plate with the windows, and the head of the hull's
  // plate, which stands up over the edge of deck B. The step between the two is the ship's as
  // drawn, .17: her sheer strake and the side of B stand nearer to each other (Fig. 14: .08).
  const run = ([a, b]) => [...new Set([a, ...xs.filter(x => x > a + .01 && x < b - .01), b])], P = (x, z, y) => g.vertex([x, -y, z], [0, -1, 0], [x, z]), up = (x, z, y) => g.vertex([x, -y, z], [0, 0, 1], [x, y]);
  const quad = (a, b, c, d) => { g.tri(a, b, c); g.tri(a, c, d); }, K = W.bulwark, LINE = W.line.wide, X = run(K.x);
  for (let i = 1; i < X.length; i++) {
    const [a, b] = [X[i - 1], X[i]], A = faceB(a) + PLATE, B = faceB(b) + PLATE, lo = x => zB(x) + W.lap_B.at - .01, hi = x => zB(x) + K.top;
    g.mat('white'); quad(P(a, lo(a), A), P(b, lo(b), B), P(b, hi(b), B), P(a, hi(a), A)); quad(up(a, hi(a), A), up(b, hi(b), B), up(b, hi(b), B - PLATE - .002), up(a, hi(a), A - PLATE - .002));
    // Both prints have the lap as a grey line: soot and shade in the corner over the edge.
    g.mat('hullGap'); quad(P(a, hi(a), A - .002), P(b, hi(b), B - .002), P(b, hi(b) + LINE, B - .002), P(a, hi(a) + LINE, A - .002));
    const out = (x, z) => half(x, z) + faceAt(x, z, side), T = x => zB(x) + W.lap_B.at, Ya = out(a, zB(a) - .02), Yb = out(b, zB(b) - .02);
    g.mat('white'); quad(P(a, zB(a) - .02, Ya), P(b, zB(b) - .02, Yb), P(b, T(b), Yb), P(a, T(a), Ya)); quad(up(a, T(a), Ya), up(b, T(b), Yb), up(b, T(b), B - .002), up(a, T(a), A - .002));
  }
  // The foot of the forecastle strake: a dark line close under the white in every near print of the bow.
  const S = W.strake, F = run(S.x), off = (x, z) => { const n = outward(x, z), o = faceAt(x, z, side) + .006, q = half(x, z); return [x + n[0] * o, -q + n[1] * o, z + n[2] * o]; }; g.mat('hullGap');
  for (let i = 1; i < F.length; i++) { const [a, b] = [F[i - 1], F[i]], at = (x, d) => g.vertex(off(x, colour(x) - d), outward(x, colour(x) - d), [x, d]), V = [at(a, S.shade), at(b, S.shade), at(b, .002), at(a, .002)]; g.tri(V[0], V[1], V[2]); g.tri(V[0], V[2], V[3]); }
  // The end of a plate at a butt, a line from the paint to the lap.
  for (const b of butts) { const lo = colour(b), hi = zB(b) - .01, Z = Array.from({length: 5}, (_, i) => lo + (hi - lo) * i / 4), out = z => half(b, z) + faceAt(b, z, side) + .004; g.mat('hullGap'); for (let i = 1; i < 5; i++) quad(P(b, Z[i - 1], out(Z[i - 1])), P(b + LINE, Z[i - 1], out(Z[i - 1])), P(b + LINE, Z[i], out(Z[i])), P(b, Z[i], out(Z[i]))); }
}
