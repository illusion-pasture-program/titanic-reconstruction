// The one solve that lines a deck plan up on what was marked on it.
//
// Before it, the plan has been put right as a whole (planSolve.js: the
// sheet's shift, scale, turn, skew and perspective, the slow stretch of the
// paper along the ship, its centre line and its breadth). What is left is
// local: this hatch drawn a little long, that wall leaning, a tear. Every mark
// says something about it, and they are all taken together.
//
// Each thing a mark says is one line of arithmetic about how far drawn points
// must move, along the ship or across it:
//
//   this point moves by so much      a wall of a hatch or casing marked on the
//                                    profile, or a bulkhead, goes to its known
//                                    place; a side of a hatch or casing of
//                                    known breadth goes that far out; a point
//                                    on the drawn centre line goes onto the
//                                    centre line
//   these two points end up level    the two corners of a wall of no known
//                                    place end up the same distance along the
//                                    ship (the wall is square to the centre
//                                    line); the two ends of a side end up the
//                                    same distance out (it is parallel to it);
//                                    a point added on an edge ends up on that
//                                    edge; the points of a line drawn along
//                                    the ship end up the same distance out;
//                                    the ends of a line drawn across it, the
//                                    same distance along
//   these two end up opposite        the two sides of a box of no known
//                                    breadth, and the two ends of a line drawn
//                                    across the ship, end up as far to port of
//                                    the centre line as to starboard
//
// Nothing here says where a shape of no known place should be, only what
// shape it is: where it ends up is whatever bends the plan least.
//
// The plan is then bent by the smoothest movement for which every one of
// those lines holds (a thin-plate spline, one for movement along the ship and
// one for movement across it; "smoothest" is least bending in all, summed over
// the plan). It is exact at every mark, and between marks no more bent than
// the marks require. There is no order among the marks and no rule for how
// far each one reaches.
//
// One thing besides the marks. Where nothing is marked, nothing is known, and
// the plan should stay as the whole-sheet fit left it. A spline left alone
// carries on in a straight line for ever from its last marks, so a hatch drawn
// narrow amidships would drag the ship's side in. So the ship's side is held,
// lightly, where it is: a row of points along each side that ask for no
// movement, each held ANCHOR loosely where a mark is held exactly.

//
// And one thing about what a mark means. A bulkhead is marked by its two ends,
// a box by its corners, a line by a few points: but each is a straight line
// all the way along, in the ship and (unless more points say otherwise) on the
// paper. A spline held only at the ends of a line may bow it in the middle to
// suit something else nearby. So what is asked of a marked point is asked all
// along the drawn line between it and the next: of a point every few metres
// (`between`). Where the drawn line is not straight, that is what points
// added along an edge are for: the line is then taken through them.

const ANCHOR = 0.02; // how loosely the ship's side is held (the spline's own measure: 0 would be a mark)
const EVERY = 4, MOST = 8; // a point every so many metres along a marked line, and no more than so many between two marks
const EXACT = 1e-9; // a mark: as good as exact, and no trouble to the arithmetic
const SCALE = 100; // metres to the spline's unit, to keep its numbers near 1

const kernel = (r2) => (r2 < 1e-20 ? 0 : 0.5 * r2 * Math.log(r2)); // r^2 log r

// Solves A x = b in place (A: n by n, row by row), by elimination with pivoting.
function solveDense(A, b, n) {
  for (let i = 0; i < n; i++) {
    let piv = i, big = Math.abs(A[i * n + i]);
    for (let r = i + 1; r < n; r++) { const v = Math.abs(A[r * n + i]); if (v > big) { big = v; piv = r; } }
    if (big < 1e-13) continue; // nothing to say about this one: left at nought
    if (piv !== i) {
      for (let c = i; c < n; c++) { const t = A[i * n + c]; A[i * n + c] = A[piv * n + c]; A[piv * n + c] = t; }
      const t = b[i]; b[i] = b[piv]; b[piv] = t;
    }
    const d = A[i * n + i];
    for (let r = i + 1; r < n; r++) {
      const f = A[r * n + i] / d;
      if (f === 0) continue;
      for (let c = i; c < n; c++) A[r * n + c] -= f * A[i * n + c];
      b[r] -= f * b[i];
    }
  }
  for (let i = n - 1; i >= 0; i--) {
    let s = b[i];
    for (let c = i + 1; c < n; c++) s -= A[i * n + c] * b[c];
    b[i] = Math.abs(A[i * n + i]) < 1e-13 ? 0 : s / A[i * n + i];
  }
  return b;
}

// One direction of movement: the points it is asked about, and what is asked.
// A thing asked is { terms: [[point, how much it counts], ...], c, lam }: the
// movements of those points, each times its count, add up to c. `lam` is how
// loosely that is held.
class Field {
  constructor() { this.pts = []; this.asked = []; this.fixed = new Map(); }

  // The point at (x, y), as the whole-sheet fit has it. Points within 5 cm are one point.
  point([x, y]) {
    const i = this.pts.findIndex((p) => Math.abs(p[0] - x) < 0.05 && Math.abs(p[1] - y) < 0.05);
    return i >= 0 ? i : this.pts.push([x, y]) - 1;
  }

  // This point moves by `by`. (Asked twice of one point, it moves by the mean.)
  move(p, by, lam = EXACT) {
    const i = this.point(p), was = lam === EXACT ? this.fixed.get(i) : null;
    if (was) { was.c = (was.c * was.n + by) / (was.n + 1); was.n++; return; }
    const a = { terms: [[i, 1]], c: by, lam, n: 1 };
    if (lam === EXACT) this.fixed.set(i, a);
    this.asked.push(a);
  }

  // After moving, p and q are `apart` apart (p's place less q's), given that they are `now` apart at present.
  // sign -1: their places add up to `apart` instead (they end up opposite).
  pair(p, q, now, apart = 0, sign = 1) {
    const i = this.point(p), j = this.point(q);
    if (i !== j) this.asked.push({ terms: [[i, 1], [j, -sign]], c: apart - now, lam: EXACT });
  }

  // The smoothest movement for which everything asked holds: (X, Y) -> how far.
  solve() {
    const P = this.pts.map(([x, y]) => [x / SCALE, y / SCALE]), m = this.asked.length;
    if (!m) return () => 0;
    const N = m + 3, A = new Float64Array(N * N), b = new Float64Array(N);
    const K = (i, j) => (i === j ? 0 : kernel((P[i][0] - P[j][0]) ** 2 + (P[i][1] - P[j][1]) ** 2));
    for (let k = 0; k < m; k++) {
      const a = this.asked[k];
      for (let l = 0; l <= k; l++) {
        let s = 0;
        for (const [i, ci] of a.terms) for (const [j, cj] of this.asked[l].terms) s += ci * cj * K(i, j);
        A[k * N + l] = A[l * N + k] = s;
      }
      A[k * N + k] += a.lam;
      let q0 = 0, q1 = 0, q2 = 0;
      for (const [i, ci] of a.terms) { q0 += ci; q1 += ci * P[i][0]; q2 += ci * P[i][1]; }
      A[k * N + m] = A[m * N + k] = q0;
      A[k * N + m + 1] = A[(m + 1) * N + k] = q1;
      A[k * N + m + 2] = A[(m + 2) * N + k] = q2;
      b[k] = a.c;
    }
    const w = solveDense(A, b, N), W = new Float64Array(P.length);
    this.asked.forEach((a, k) => { for (const [i, ci] of a.terms) W[i] += w[k] * ci; });
    const live = [...W.keys()].filter((i) => W[i] !== 0);
    return (X, Y) => {
      const x = X / SCALE, y = Y / SCALE;
      let s = w[m] + w[m + 1] * x + w[m + 2] * y;
      for (const i of live) s += W[i] * kernel((x - P[i][0]) ** 2 + (y - P[i][1]) ** 2);
      return s;
    };
  }
}

// R: what each mark says (planSolve.js, rows). base(x, y): the plan as the
// whole-sheet fit has it. sideAt(X): how far out the ship's side is at X.
// along: the stretch of ship the drawing covers, [from, to]. near: how far out
// (metres) a plain mark may be before it is taken as drawn out of place and
// left showing it; corners put on by hand are believed however far out.
// straight: the lines drawn along the ship, [{ id, pts }].
export function splineFit({ R, base, sideAt, along, near, straight }) {
  const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;
  const U = new Field(), V = new Field(); // movement along the ship, and across it
  const at = (p) => base(...p);
  // The marked points of a line, in order along it (k: 0 along the ship, 1
  // across it), with points between each two: all as the whole-sheet fit has them.
  const run = (pts, k) => {
    const s = [...pts].sort((a, b) => a[k] - b[k]), out = [];
    s.forEach((p, i) => {
      if (i) {
        const o = s[i - 1], n = Math.min(MOST, Math.floor(Math.hypot(p[0] - o[0], p[1] - o[1]) / EVERY));
        for (let j = 1; j <= n; j++) out.push(at([o[0] + ((p[0] - o[0]) * j) / (n + 1), o[1] + ((p[1] - o[1]) * j) / (n + 1)]));
      }
      out.push(at(p));
    });
    return out;
  };

  // --- Walls: every place marked on one, by wall ---
  const walls = new Map();
  for (const q of R) {
    if (!q.wall) continue;
    const w = walls.get(q.wall) ?? { placed: !q.self, hand: !!q.hand, pts: [], misses: [] };
    w.pts.push(q.pt);
    if (!q.self) w.misses.push(q.r(base));
    walls.set(q.wall, w);
  }
  let placedWalls = 0, squaredWalls = 0;
  for (const w of walls.values()) {
    const b = w.pts.map(at);
    if (w.placed) {
      // Its known place. (One drawn more than `near` out is left showing it.)
      if (!w.hand && Math.abs(mean(w.misses)) > near) { w.skip = true; continue; }
      w.to = mean(b.map((q, i) => q[0] - w.misses[i]));
      placedWalls++;
    } else {
      // No known place: square to the centre line, wherever it ends up. (A
      // lean of more than one in five is a mark gone wrong, not a wall.)
      const ys = b.map((q) => q[1]), xs = b.map((q) => q[0]), span = Math.max(...ys) - Math.min(...ys);
      if (span > 1 && (Math.max(...xs) - Math.min(...xs)) / span > 0.2) { w.skip = true; continue; }
      squaredWalls++;
    }
  }
  // (The points added along a box's walls are places on those walls too.)
  for (const q of R) {
    if (!q.quad || !q.sides) continue;
    for (const name of ['after', 'forward']) { const w = walls.get(`${q.id}, ${name} wall`); if (w && !w.skip) w.pts.push(...q.sides[name]); }
  }
  for (const w of walls.values()) {
    if (w.skip) continue;
    const b = run(w.pts, 1);
    if (w.placed) b.forEach((q) => U.move(q, w.to - q[0]));
    else for (let i = 1; i < b.length; i++) U.pair(b[i], b[0], b[i][0] - b[0][0]);
  }
  // --- Lines drawn across the ship: square to the centre line, and as far to port as to starboard ---
  let acrossLines = 0;
  for (const q of R) {
    if (q.kind !== 'square' || !q.lean) continue;
    const [p, s] = q.lean.map(at);
    if (Math.abs(p[1] - s[1]) < 1) continue;
    const b = run(q.lean, 1);
    for (let i = 1; i < b.length; i++) U.pair(b[i], b[0], b[i][0] - b[0][0]);
    if (p[1] > 1 && s[1] < -1) V.pair(p, s, p[1] + s[1], 0, -1);
    acrossLines++;
  }
  // --- The drawn centre line is the centre line ---
  for (const q of R) if (q.centre) { const b = at(q.centre); V.move(b, -b[1]); }
  // --- Boxes: their sides, and the points added along their edges ---
  let boxes = 0;
  for (const q of R) {
    if (!q.quad) continue;
    const [aP, aS, fP, fS] = q.quad.map(at), sized = typeof q.size === 'number';
    // Each side as drawn: its two corners and whatever points were added along it, and points between.
    const sideRun = (a, f, extra) => run([a, f, ...(extra ?? [])], 0).slice(1, -1);
    let port = null, stbd = null; // how a point on each side is held: (b) => void
    if (q.box) {
      if (Math.min(aP[1], fP[1]) < 0.3 || Math.max(aS[1], fS[1]) > -0.3) continue; // not a box about the centre line
      // (A plain dragged box more than `near` out is drawn out of place, and left showing it.)
      const h = sized ? q.size : (aP[1] - aS[1] + fP[1] - fS[1]) / 4;
      if (!q.hand && [aP, fP].some((p) => Math.abs(h - p[1]) > near || [aS, fS].some((s) => Math.abs(-h - s[1]) > near))) continue;
      if (sized) {
        // Symmetrical about the centre line and of known breadth: each side its half-breadth out.
        port = (b) => V.move(b, q.size - b[1]); stbd = (b) => V.move(b, -q.size - b[1]);
        [aP, fP].forEach(port); [aS, fS].forEach(stbd);
      } else {
        // Symmetrical, of no known breadth: each end as far to port as to
        // starboard, and the sides parallel to the centre line.
        V.pair(aP, aS, aP[1] + aS[1], 0, -1); V.pair(fP, fS, fP[1] + fS[1], 0, -1); V.pair(fP, aP, fP[1] - aP[1]);
        port = (b) => V.pair(b, aP, b[1] - aP[1]); stbd = (b) => V.pair(b, aS, b[1] - aS[1]);
      }
      boxes++;
    } else if (q.hand) {
      // Said not to be symmetrical, but its corners were put on by hand: its sides run parallel to the centre line.
      V.pair(fP, aP, fP[1] - aP[1]); V.pair(fS, aS, fS[1] - aS[1]);
      port = (b) => V.pair(b, aP, b[1] - aP[1]); stbd = (b) => V.pair(b, aS, b[1] - aS[1]);
    }
    // All along each side, and at every point added on it. (A point added on a wall is with the walls, above.)
    if (port) sideRun(q.quad[0], q.quad[2], q.sides?.port).forEach(port);
    if (stbd) sideRun(q.quad[1], q.quad[3], q.sides?.starboard).forEach(stbd);
  }
  // --- Lines drawn along the ship: parallel to the centre line, wherever they are ---
  // (One on the centre line is the centre line's job; one that would need a
  // point moved by metres is not a line parallel to the centre line at all.)
  let lines = 0, worstLine = 0;
  for (const { pts } of straight) {
    const marked = pts.map(at), c = mean(marked.map((q) => q[1])), worst = Math.max(...marked.map((q) => Math.abs(q[1] - c)));
    if (Math.abs(c) <= 0.5 || worst >= 2.5) continue;
    const b = run(pts, 0);
    for (let i = 1; i < b.length; i++) V.pair(b[i], b[0], b[i][1] - b[0][1]);
    lines++; worstLine = Math.max(worstLine, worst);
  }
  // --- The ship's side, held lightly where it is ---
  for (let X = along[0]; X <= along[1] + 1e-6; X += (along[1] - along[0]) / 24) {
    for (const side of [1, -1]) { const p = [X, side * (sideAt(X) + 1.5)]; U.move(p, 0, ANCHOR); V.move(p, 0, ANCHOR); }
  }

  const du = U.solve(), dv = V.solve();
  const map = (x, y) => { const [X, Y] = base(x, y); return [X + du(X, Y), Y + dv(X, Y)]; };
  const most = (F, f) => Math.max(0, ...F.pts.map(([X, Y]) => Math.abs(f(X, Y))));
  return {
    map,
    // What took part, for the tool to say, and the most any marked point was moved.
    report: { asked: [U.asked.length, V.asked.length], placedWalls, squaredWalls, boxes, lines, acrossLines, worstLine, maxAlong: most(U, du), maxAcross: most(V, dv) },
  };
}
