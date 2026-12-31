// A batten: one fair curve through heights read at stations along the ship.
//
// Shipwrights drew every long line of a hull with a thin strip of wood held near the
// offsets by weights. It cannot turn sharply, so no line of hers bends at one frame
// and runs straight to the next (owner, 23 December: "smooth perfect arc"). Readings
// from photographs are good to some centimetres; joined by straight pieces, those
// centimetres show as kinks. The readings stay as they are in their table. This makes
// the drawn line from them.
//
// points: [x, z, error] with the error in metres. The curve changes its bend as little
// as it can (third differences) while it stays, on the whole, within the errors.
const STEP = 2;

function solve(P, x0, n, k) {
  // Normal equations, banded: a reading touches 2 unknowns, a third difference 4.
  const W = 4, A = Array.from({length: n}, () => new Float64Array(W)), b = new Float64Array(n);
  const add = (I, C, w, r) => { for (let i = 0; i < I.length; i++) { b[I[i]] += w * C[i] * r; for (let j = i; j < I.length; j++) A[I[i]][I[j] - I[i]] += w * C[i] * C[j]; } };
  for (const [x, z, e] of P) { const t = (x - x0) / STEP, i = Math.min(n - 2, Math.max(0, Math.floor(t))); add([i, i + 1], [1 - t + i, t - i], 1 / e ** 2, z); }
  for (let i = 0; i + 3 < n; i++) add([i, i + 1, i + 2, i + 3], [-1, 3, -3, 1], k, 0);
  for (let i = 0; i < n; i++) A[i][0] += 1e-9;
  // Cholesky within the band.
  for (let i = 0; i < n; i++) for (let j = 0; j < W && i + j < n; j++) {
    let v = A[i][j]; for (let m = Math.max(0, i + j - W + 1); m < i; m++) v -= A[m][i - m] * A[m][i + j - m];
    A[i][j] = j ? v / A[i][0] : Math.sqrt(v);
  }
  for (let i = 0; i < n; i++) { let v = b[i]; for (let m = Math.max(0, i - W + 1); m < i; m++) v -= A[m][i - m] * b[m]; b[i] = v / A[i][0]; }
  for (let i = n - 1; i >= 0; i--) { let v = b[i]; for (let m = i + 1; m < Math.min(n, i + W); m++) v -= A[i][m - i] * b[m]; b[i] = v / A[i][0]; }
  return b;
}

export function batten(points, {within = 1} = {}) {
  const P = [...points].sort((a, b) => a[0] - b[0]), x0 = P[0][0], n = Math.max(4, Math.ceil((P.at(-1)[0] - x0) / STEP) + 1);
  const read = (z, x) => { // a cubic between the grid's points, so that its slope is steady too
    const t = Math.min(n - 1, Math.max(0, (x - x0) / STEP)), i = Math.min(n - 2, Math.floor(t)), f = t - i;
    const a = z[i], b = z[i + 1], p = i ? z[i - 1] : 2 * a - b, q = i + 2 < n ? z[i + 2] : 2 * b - a, u = (b - p) / 2, v = (q - a) / 2;
    return a + f * (u + f * (3 * (b - a) - 2 * u - v + f * (2 * (a - b) + u + v)));
  };
  const off = z => Math.sqrt(P.reduce((s, [x, h, e]) => s + ((read(z, x) - h) / e) ** 2, 0) / P.length);
  // The stiffest batten that the readings allow: on the whole within their errors, and
  // none of them missed by more than twice its own.
  const far = z => Math.max(...P.map(([x, h, e]) => Math.abs(read(z, x) - h) / e));
  let lo = -2, hi = 12, z = solve(P, x0, n, 10 ** lo);
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2, t = solve(P, x0, n, 10 ** m); if (off(t) <= within && far(t) <= 2 * within) { lo = m; z = t; } else hi = m; }
  const at = x => read(z, x); at.off = off(z); at.stiff = lo;
  at.worst = Math.max(...P.map(([x, h]) => Math.abs(at(x) - h)));
  return at;
}
