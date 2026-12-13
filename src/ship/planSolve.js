// Solves how a deck plan is distorted from the control features marked on it
// (src/ship/controls.js). Pure: no drawing, so the browser tool and the
// plan-cutting tool can share it.
//
// Two stages, because the causes are of two kinds.
//
// 1. The sheet as a whole. A photographed or scanned sheet that is shifted,
//    scaled, turned, sheared or seen at a slant is one projective map: eight
//    numbers for the whole plan. They are fitted to every mark at once, so a
//    bulkhead at the stern helps place a hatch at the bow. Each number is held
//    lightly towards "no distortion", more firmly the less the marks can say
//    about it (perspective needs many well-spread marks; a shift needs one),
//    so the fit grows from a plain shift to full perspective as marks arrive.
//
// 2. The paper. Stretch that varies along the sheet cannot be a single
//    projective map. What stage 1 leaves over is smoothed along the ship and
//    removed, but only its slowly varying part, and only once there are enough
//    marks to tell stretch from one feature drawn out of place. Three things
//    are taken out this way: stretch along the ship, twist (skew that changes
//    along the ship, read from how the bulkheads lean), and, exactly, how far
//    the drawn centre line strays from the ship's. On a profile or section a
//    fourth follows: each marked deck is brought to its documented height.
//    On a deck plan whose dashed hull line has been marked, the plan's
//    breadth is held to the hull's (which comes from the builders' body plan,
//    not from these plans), along the ship as the paper's stretch varies.
//
// Throughout, a mark that disagrees with what the rest agree on is given less
// say (its weight falls with the size of its miss). That is how a draughting
// error stays visible as a leftover instead of bending the plan round itself.
//
// On a whole deck's plan (`targets.tie`) the second stage stops at the slow
// stretch, the twist, the centre line and the breadth; everything local is
// then done in one solve that takes every mark at its word at once:
// planSpline.js. The step-by-step corrections further down (lines made
// straight, lines across made square, heights) are for the other drawings:
// profiles, sections and details.
//
// solvePlan(targets, marks) -> null with nothing marked, else
//   { map(x, y) -> [X, Y], sheet: {...}, local: {...}, used }
// where map takes picture metres (the plan's present placement) to ship metres.

import { splineFit } from './planSpline.js';

// The stretch a drawing covers: its middle and half its length along the page,
// in metres. Picture metres are centred and scaled by these to about -1..1,
// and every length in the solver that is "a good part of the drawing" is
// taken in proportion. The default is the whole ship. A detail drawing (two
// boiler rooms, the midship section) gives its own as `targets.frame`.
const WHOLE = { xc: 126, l: 130 };
const SOFT = 0.5; // metres: a miss this big halves a mark's say
// A hull handle counts only where the hull is at least this far out (metres):
// along the middle of the ship, where the side stands within 2 m of the full
// beam. Towards the ends the side closes in and flares, so a small error in
// where the plan is along the ship, or in the height its line is drawn at, is
// a large error in breadth: on the real B, C and D plans the handles there ask
// for 4 to 8 per cent, where those along the middle agree on 1 to 2.5. What the
// middle says about the paper is carried on to the ends unchanged.
const HULL_MIN = 12;

// A marked box's four corners as drawn, in the order [after port, forward
// port, after starboard, forward starboard]: the ones put there by hand
// (`corners`), else the corners of the rectangle that was dragged (`img`).
export const quadOf = (m) => (Array.isArray(m?.corners) && m.corners.length === 4 ? m.corners : null);
export function cornersOf(m) {
  const q = quadOf(m);
  if (q) return q;
  const [[x0, y0], [x1, y1]] = m.img, a = Math.min(x0, x1), f = Math.max(x0, x1), p = Math.max(y0, y1), s = Math.min(y0, y1);
  return [[a, p], [f, p], [a, s], [f, s]];
}
// Extra points put along a marked box's edges by hand (`edges`), by edge:
// { port, starboard, after, forward }, each a list of [x, y] as drawn. A point
// says only that the drawn edge passes through it: where along the edge it
// is, is not asked. They are for an edge that is bowed or torn on the paper.
const EDGES = ['port', 'starboard', 'after', 'forward'];
export const edgesOf = (m) => Object.fromEntries(EDGES.map((e) => [e, Array.isArray(m?.edges?.[e]) ? m.edges[e] : []]));
export const hasEdges = (m) => EDGES.some((e) => m?.edges?.[e]?.length);
// The rectangle nearest four corners: each side at the mean of its two corners.
export const boxOf = ([aP, fP, aS, fS]) => [[(aP[0] + aS[0]) / 2, (aP[1] + fP[1]) / 2], [(fP[0] + fS[0]) / 2, (aS[1] + fS[1]) / 2]];
// A marked box in ship metres under a correction `fit`: its four corners put
// through it, and each side at the mean of its two. { x0, x1, y0, y1 }: after
// wall, forward wall, starboard side, port side. Whatever measures a box
// measures it this way, so a box with its corners placed by hand is read from
// those corners.
export function boxIn(fit, m) {
  const [aP, fP, aS, fS] = cornersOf(m).map(([x, y]) => (fit ? fit.map(x, y) : [x, y]));
  return { x0: (aP[0] + aS[0]) / 2, x1: (fP[0] + fS[0]) / 2, y0: (aS[1] + fS[1]) / 2, y1: (aP[1] + fP[1]) / 2 };
}

// What each marked feature says, as functions of a map M(x, y) -> [X, Y]:
// a list of { r(M) -> miss in metres, w, about } rows. Those are what the
// whole-sheet fit is made from. On a whole deck's plan the rows also carry
// what the one solve that follows needs (planSpline.js), which takes every
// mark at its word:
//   wall, pt, self   a place marked on a wall (a box's wall, or a bulkhead):
//                    which wall, the point as drawn, and whether the wall has
//                    no known place along the ship (`self`: it is only made
//                    square, where it lies). A wall has a known place only if
//                    it was marked by hand on the profile (`tied`), or is a
//                    documented bulkhead: where the place is still the model's
//                    own, there is nothing confirmed to line the decks up on.
//   quad, box, size  a box: its four corners; the same again if it is taken
//                    as symmetrical about the centre line (`symmetric: false`
//                    on its mark says it is not); and its half-breadth if that
//                    is known (`sized`).
//   sides, hand      the points added along its edges; and whether its
//                    corners or edges were put on the drawn ones by hand, in
//                    which case it is believed however far out it is.
function rows(targets, marks) {
  const out = [];
  for (const t of targets) {
    const m = marks[t.id];
    if (!m || m.absent) continue;
    if (t.measure) {
      // A feature only being measured says nothing about the sheet. But a box
      // on a deck plan still says how it lies: one whose breadth is known
      // (`sized`), one known to be symmetrical (`centred`: the wide openings
      // over the engine and boiler rooms), or one whose corners or edges were
      // put on by hand, which is a rectangle in the ship whatever its place
      // and size. No weight at all in the whole-sheet fit.
      const hand = Boolean(quadOf(m)) || hasEdges(m);
      if (t.type === 'rect' && (t.sized || t.centred || hand) && m.img?.length === 2) {
        const [aP, fP, aS, fS] = cornersOf(m), quad = [aP, aS, fP, fS];
        out.push({ r: () => 0, w: 0, at: (aP[0] + fP[0]) / 2, kind: 'measured', id: t.id, quad, box: m.symmetric !== false ? quad : null, size: t.sized ? t.y : null, sides: edgesOf(m), hand });
        if (hand) for (const [pt, name] of [[aP, 'after'], [aS, 'after'], [fP, 'forward'], [fS, 'forward']]) out.push({ r: () => 0, w: 0, at: pt[0], kind: 'measured', wall: `${t.id}, ${name} wall`, self: true, hand, pt });
      }
      continue;
    }
    // A straight line has no known place: it is dealt with below, from the
    // marks. Taken here it would be read as a box whose walls stand at x = 0.
    if (t.type === 'parallel' || m.type === 'parallel') continue;
    if (t.hull) {
      // The ship's side where it meets this deck's floor, as a row of handles
      // put on the plan's dashed line (kept for the port side; the hull is the
      // same both sides). The hull's breadth there is known from the builders'
      // body plan, so each handle says how far out the plan should have the
      // side at that place: evidence about the plan's breadth, and about
      // nothing else. Handles still on the model's line say nothing, nor do
      // those near the ends, where the side closes in so fast that a little
      // error along the ship is a lot of breadth.
      m.img.forEach(([x, y], i) => {
        if (m.placed?.[i]) out.push({ r: (M) => { const [X, Y] = M(x, y), want = t.level(X); return want < HULL_MIN ? 0 : Y - want; }, w: 0.4, at: x, kind: 'side', side: [x, y], sideOf: t.level });
      });
      continue;
    }
    if (t.type === 'cline') {
      // Points on the drawn centre line: each lies on the ship's centre line,
      // and says nothing at all about where along the ship it is.
      for (const [x, y] of m.img) out.push({ r: (M) => M(x, y)[1], w: 1.5, at: x, kind: 'across', centre: [x, y], feature: t.id, heightOf: () => 0 });
      continue;
    }
    if (t.type === 'level') {
      // Points at a known height (a deck line amidships, on the profile):
      // ordinary evidence about height, nothing about where along the ship.
      for (const [x, y] of m.img) out.push({ r: (M) => { const [X, Y] = M(x, y); return Y - t.level(X); }, w: 1, at: x, kind: 'across', centre0: [x, y], feature: t.id, heightOf: t.level, isLevel: true });
      continue;
    }
    if (t.type === 'xpoint') {
      const [x, y] = m.img[0];
      out.push({ r: (M) => M(x, y)[0] - t.x, w: 1, at: x, kind: 'along' });
      continue;
    }
    const [[x0, y0], [x1, y1]] = m.img;
    if (t.type === 'xline') {
      // A bulkhead on the profile: both ends at its documented place along
      // the ship. How it leans says how the paper is sheared there.
      out.push({ r: (M) => M(x0, y0)[0] - t.x, w: 1, at: x0, kind: 'along', lean: [[x0, y0], [x1, y1]] });
      out.push({ r: (M) => M(x1, y1)[0] - t.x, w: 1, at: x1, kind: 'along' });
      continue;
    }
    if (t.type === 'point') {
      out.push({ r: (M) => M(x0, y0)[0] - t.x, w: 1, at: x0, kind: 'along' });
      out.push({ r: (M) => M(x0, y0)[1] - t.y, w: 1, at: x0, kind: 'across' });
    } else if (t.type === 'line') {
      // Both ends of a bulkhead lie at its documented place; its middle is on
      // the centreline; its half-length is the hull's half-breadth there
      // (from the hull model, so given less say).
      out.push({ r: (M) => M(x0, y0)[0] - t.x, w: 1, at: x0, kind: 'along', lean: [[x0, y0], [x1, y1]], wall: t.id, pt: [x0, y0] });
      out.push({ r: (M) => M(x1, y1)[0] - t.x, w: 1, at: x1, kind: 'along', wall: t.id, pt: [x1, y1] });
      out.push({ r: (M) => (M(x0, y0)[1] + M(x1, y1)[1]) / 2, w: 1, at: (x0 + x1) / 2, kind: 'across' });
      // Only where the breadth is the ship's documented beam, not the hull
      // model's guess at the ends (which is fitted to these very plans).
      if (t.yKnown !== false) out.push({ r: (M) => Math.abs(M(x0, y0)[1] - M(x1, y1)[1]) / 2 - t.y, w: 0.3, at: (x0 + x1) / 2, kind: 'breadth' });
    } else {
      // A box: its after wall and forward wall at their measured places, at
      // both the port and the starboard corner; its middle on the centreline.
      // A feature marked `soft` (sloping walls) is believed less.
      // (From its four corners where they were put on the drawn ones by hand,
      // else from those of the rectangle that was dragged.)
      const w = t.soft ? 0.25 : 0.7, hand = Boolean(quadOf(m)) || hasEdges(m), [aP, fP, aS, fS] = cornersOf(m), placed = !t.soft && Boolean(t.tied);
      for (const [pt, k, name] of [[aP, 0, 'after'], [aS, 0, 'after'], [fP, 1, 'forward'], [fS, 1, 'forward']]) {
        out.push({ r: (M) => M(...pt)[0] - t.x[k], w, at: pt[0], kind: 'along', wall: placed || hand ? `${t.id}, ${name} wall` : null, self: !placed, hand, pt });
      }
      const quad = [aP, aS, fP, fS];
      out.push({ r: (M) => quad.reduce((s, p) => s + M(...p)[1], 0) / 4, w: 1, at: (aP[0] + fP[0]) / 2, kind: 'across', id: t.id, quad, box: t.symmetric !== false && m.symmetric !== false ? quad : null, size: t.sized ? t.y : null, sides: edgesOf(m), hand });
    }
  }
  // Straight lines: lines the user says run parallel to the centre line (a
  // long fore-and-aft wall, the side of a deck house). They are not in the
  // list of known features; they are whatever marks of type 'parallel' the
  // drawing has. How far out such a line is, nobody knows, and it is not
  // asked: only that every point marked along it is the same distance out,
  // which is taken as the mean of where the points land.
  //
  // A straight line can also be drawn across the ship, from side to side: the
  // end of a deck house, a transverse wall. Then it should stand square to the
  // centre line (both ends the same distance along the ship) and its two ends
  // should be the same distance either side of the centre line (its middle on
  // the centre line). Which kind a line is, is read from how it was drawn.
  for (const [id, m] of Object.entries(marks)) {
    if (!m || m.type !== 'parallel' || !m.img || m.img.length < 2) continue;
    const pts = m.img;
    if (isAcross(pts)) {
      const [p, s] = pts[0][1] >= pts[1][1] ? pts : [pts[1], pts[0]]; // port end, starboard end
      out.push({ r: (M) => M(...p)[0] - M(...s)[0], w: 1, at: p[0], kind: 'square', lean: [p, s], line: id });
      out.push({ r: (M) => (M(...p)[1] + M(...s)[1]) / 2, w: 1.5, at: (p[0] + s[0]) / 2, kind: 'across', centrePair: [p, s], line: id });
      continue;
    }
    pts.forEach(([x], i) => out.push({
      r: (M) => { const ys = pts.map((p) => M(p[0], p[1])[1]); return ys[i] - ys.reduce((a, b) => a + b, 0) / ys.length; },
      w: 1, at: x, kind: 'straight', line: id,
    }));
  }
  return out;
}
// The marks of type 'parallel', as { id, pts }.
const straightLines = (marks) => Object.entries(marks).filter(([, m]) => m && m.type === 'parallel' && m.img && m.img.length >= 2 && !isAcross(m.img)).map(([id, m]) => ({ id, pts: m.img }));
// A straight line drawn across the ship: two points, further apart across
// than along. Anything else is a line along the ship.
export const isAcross = (pts) => pts.length === 2 && Math.abs(pts[0][1] - pts[1][1]) > Math.abs(pts[0][0] - pts[1][0]);

// The projective map for parameters p = [a, b, c, d, e, f, g, h].
const sheetMap = (p, { xc: XC, l: L }) => (x, y) => {
  const u = (x - XC) / L, v = y / L, k = 1 + p[6] * u + p[7] * v;
  return [XC + (L * ((1 + p[0]) * u + p[1] * v + p[2])) / k, (L * (p[3] * u + (1 + p[4]) * v + p[5])) / k];
};
// How firmly each parameter is held at zero, as the weight of an imagined mark
// that misses by the distortion that parameter would cause at the drawing's end.
//            x-scale  x-by-y   shift   y-by-x   y-scale  shift   persp-x  persp-y
const hold = ({ l: L }) => [2e-3, 2e-2, 1e-6, 2e-3, 5e-2, 1e-6, 5e-2, 5e-1].map((k) => k * L * L);

function linsolve(A, b) {
  const n = b.length, M = A.map((row, i) => [...row, b[i]]);
  for (let i = 0; i < n; i++) {
    let piv = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[piv][i])) piv = r;
    [M[i], M[piv]] = [M[piv], M[i]];
    if (Math.abs(M[i][i]) < 1e-14) continue;
    for (let r = 0; r < n; r++) {
      if (r === i) continue;
      const f = M[r][i] / M[i][i];
      for (let c = i; c <= n; c++) M[r][c] -= f * M[i][c];
    }
  }
  return M.map((row, i) => (Math.abs(row[i]) < 1e-14 ? 0 : row[n] / row[i]));
}

// Stage 1: damped least squares on the eight numbers, re-weighting each mark
// by how well it agrees with the rest.
function fitSheet(R, F) {
  let p = new Array(8).fill(0);
  const say = R.map(() => 1), HOLD = hold(F);
  // With nothing marked that says where the plan sits along the ship, it stays
  // where it is: lines that are only "square" must not slide or stretch it.
  if (!R.some((q) => q.kind === 'along')) { HOLD[0] = HOLD[2] = HOLD[6] = 1e3 * F.l * F.l; }
  for (let it = 0; it < 14; it++) {
    const M = sheetMap(p, F), r0 = R.map((q) => q.r(M));
    if (it > 1) r0.forEach((v, i) => { say[i] = 1 / (1 + (v / SOFT) ** 2); });
    const J = R.map(() => new Array(8));
    for (let j = 0; j < 8; j++) {
      const q = [...p], h = 1e-6;
      q[j] += h;
      const Mj = sheetMap(q, F);
      R.forEach((row, i) => { J[i][j] = (row.r(Mj) - r0[i]) / h; });
    }
    const A = HOLD.map((k, i) => HOLD.map((_, j) => (i === j ? k : 0))), b = HOLD.map((k, i) => -k * p[i]);
    R.forEach((row, i) => {
      const w = row.w * say[i];
      for (let j = 0; j < 8; j++) {
        b[j] -= w * J[i][j] * r0[i];
        for (let k = 0; k < 8; k++) A[j][k] += w * J[i][j] * J[i][k];
      }
    });
    const step = linsolve(A, b);
    p = p.map((v, i) => v + step[i]);
    if (it > 3 && Math.max(...step.map(Math.abs)) < 1e-10) break;
  }
  return p;
}

// Stage 2: a slowly varying curve through samples [x, value, weight], by a
// kernel-weighted straight-line fit at each knot.
// Knots run a little past both ends of the drawing: for the whole ship, 2 m
// apart from 12 m aft of the AP.
const NK = 139;
const knots = ({ xc, l }) => ({ X0: xc - (138 / 130) * l, STEP: l / 65 });
function curve(samples, h, F) {
  const out = new Float64Array(NK), { X0, STEP } = knots(F), spread = 100 * (F.l / 130) ** 2;
  if (!samples.length) return out;
  const lo = Math.min(...samples.map((s) => s[0])), hi = Math.max(...samples.map((s) => s[0]));
  for (let i = 0; i < NK; i++) {
    const x = Math.min(hi, Math.max(lo, X0 + i * STEP)); // never run on past the marks
    let sw = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
    for (const [px, v, wt] of samples) {
      const w = wt * Math.exp(-0.5 * ((px - x) / h) ** 2) + 1e-12;
      sw += w; sx += w * px; sy += w * v; sxx += w * px * px; sxy += w * px * v;
    }
    const mx = sx / sw, my = sy / sw, vx = sxx / sw - mx * mx;
    out[i] = my + (vx > spread ? ((sxy / sw - mx * my) / vx) * (x - mx) : 0);
  }
  return out;
}

// What the whole-sheet fit found, in plain terms, for the tool to say.
function sheetOf(S, p, { xc: XC, l: L }) {
  const [ox] = S(XC, 0), [ex] = S(XC + L, 0), [, ey] = S(XC + L, 0), [, oy] = S(XC, 0), [sx] = S(XC, 10), [, sy] = S(XC, 10);
  return {
    shiftAlong: ox - XC, shiftAcross: oy,
    scaleAlong: (ex - ox) / L, scaleAcross: (sy - oy) / 10,
    turnDeg: (Math.atan2(ey - oy, ex - ox) * 180) / Math.PI,
    skewDeg: (Math.atan2(sx - ox, sy - oy) * 180) / Math.PI + (Math.atan2(ey - oy, ex - ox) * 180) / Math.PI,
    // How much bigger the plan is drawn at the bow than at the stern.
    taperAlong: -2 * p[6], taperAcross: -0.2 * p[7],
  };
}

export function solvePlan(targets, marks, frame = targets.frame ?? WHOLE) {
  const R = rows(targets, marks);
  if (!R.length) return null;
  const F = frame, { xc: XC, l: L } = F, k = L / 130, { X0, STEP } = knots(F);
  const at = (arr, x) => {
    const u = Math.min(NK - 1.001, Math.max(0, (x - X0) / STEP)), i = Math.floor(u);
    return arr[i] + (arr[i + 1] - arr[i]) * (u - i);
  };
  // (The hull handles take no part in placing the sheet as a whole: they say
  // how wide the plan is and nothing else, and among the sheet's eight numbers
  // a wrong breadth can be traded for a turn or a slant that moves things
  // along the ship. They are dealt with on their own, below.)
  const p = fitSheet(R.filter((q) => q.kind !== 'side'), F), S = sheetMap(p, F);

  // What the sheet as a whole leaves over, feature by feature.
  const left = R.map((q) => q.r(S));
  const along = R.map((q, i) => [q, left[i]]).filter(([q]) => q.kind === 'along');
  const across = R.map((q, i) => [q, left[i]]).filter(([q]) => q.kind === 'across');
  const sample = (list) => list.map(([q, v]) => [S(q.at, 0)[0], -v, q.w / (1 + (v / SOFT) ** 2)]);
  // Local stretch is only believed with marks at several places along the ship.
  const places = new Set(along.map(([q]) => Math.round(q.at / (8 * k)))).size;
  const local = places >= 5;
  const DX = local ? curve(sample(along), 18 * k, F) : new Float64Array(NK);
  const DY = local && across.length >= 5 ? curve(sample(across), 30 * k, F) : new Float64Array(NK);
  // Across the ship, points marked on the drawn centre line are taken at
  // their word: whatever the sheet as a whole leaves them off centre is
  // removed exactly at each, and in a straight line from one to the next.
  // That moves the plan across the ship only; nothing shifts fore or aft.
  // Where no centre line has been marked at all, the middle of a straight line
  // drawn across the ship stands in for it, and is taken at its word in the
  // same way. Where one has, the marked centre line is the centre line, and a
  // line across the ship evens out the two sides instead (see `even` below):
  // its middle among centre-line points a metre or two away that disagree
  // with it would put a sharp notch in the plan.
  const marked = R.filter((q) => q.centre).map((q) => { const [X, Y] = S(...q.centre); return [X, -Y]; });
  const mids = marked.length ? [] : R.filter((q) => q.centrePair).map((q) => { const [[Xp, Yp], [Xs, Ys]] = q.centrePair.map((c) => S(...c)); return [(Xp + Xs) / 2, -(Yp + Ys) / 2]; });
  const cl = [...marked, ...mids].sort((a, b) => a[0] - b[0]);
  const dyAt = !cl.length ? (X) => at(DY, X) : (X) => {
    if (X <= cl[0][0]) return cl[0][1];
    for (let i = 1; i < cl.length; i++) {
      if (X <= cl[i][0]) { const [a, b] = [cl[i - 1], cl[i]]; return b[0] - a[0] < 1e-6 ? b[1] : a[1] + ((b[1] - a[1]) * (X - a[0])) / (b[0] - a[0]); }
    }
    return cl[cl.length - 1][1];
  };
  // Twist: a bulkhead runs straight across the ship, so one that still leans
  // after the sheet is squared up shows the paper sheared there. The sheet as
  // a whole has one skew; this is how the skew changes along the ship, taken
  // from how every bulkhead leans, smoothed over a long stretch. Each sample
  // is [where, metres further forward per metre to port].
  const leans = R.filter((q) => q.lean).map((q) => {
    const [[Xp, Yp], [Xs, Ys]] = q.lean.map(([x, y]) => S(x, y)), span = Yp - Ys;
    if (Math.abs(span) < 4) return null; // too short a line to show a lean
    const tilt = (Xp - Xs) / span;
    return [(Xp + Xs) / 2, -tilt, 1 / (1 + ((tilt * span) / SOFT) ** 2)];
  }).filter(Boolean);
  const twist = new Set(leans.map((s) => Math.round(s[0] / (8 * k)))).size >= 4;
  const SK = twist ? curve(leans, 40 * k, F) : new Float64Array(NK);

  // --- A whole deck's plan ---
  // So far the plan has been put right as a whole: the sheet's own map, the
  // paper's slow stretch and twist along the ship, and its centre line. One
  // more thing of that kind, its breadth (below, as for any drawing: held to
  // the hull where the dashed hull line was marked), and then every mark on
  // it is taken at its word in one solve: planSpline.js. Its hatches, casings
  // and bulkheads are the same things on every other deck's plan, and that
  // solve is what lines the decks up on them.
  if (targets.tie) {
    const centred = (x, y) => { const [X, Y] = S(x, y); return [X + at(DX, X) + at(SK, X) * Y, Y + dyAt(X)]; };
    const wide = R.filter((q) => q.side).map((q) => {
      const [X, Y] = centred(...q.side), want = q.sideOf(X);
      return want < HULL_MIN || Y < 1 ? null : [X, want / Y - 1, (q.w * (want / 14) ** 2) / (1 + ((Y - want) / SOFT) ** 2)];
    }).filter(Boolean);
    const breadth = new Set(wide.map((s) => Math.round(s[0] / (8 * k)))).size >= 4;
    const SC = breadth ? curve(wide, 35 * k, F) : new Float64Array(NK);
    const base = (x, y) => { const [X, Y] = centred(x, y); return [X, Y * (1 + at(SC, X))]; };
    // How far out the ship's side is, for holding it where it is: the hull's
    // own line if this plan has one, else the ship's half-beam.
    const hull = R.find((q) => q.sideOf)?.sideOf;
    const sideAt = (X) => Math.max(3, hull ? hull(X) : 14 * k);
    const { map, report } = splineFit({ R, base, sideAt, along: [XC - 1.06 * L, XC + 1.06 * L], near: 2 * SOFT, straight: straightLines(marks) });
    return {
      map,
      used: R.length,
      sheet: sheetOf(S, p, F),
      straight: { n: report.lines, max: report.worstLine, across: report.acrossLines },
      side: { on: breadth, n: wide.length, max: Math.max(...SC.map(Math.abs)) },
      heights: { on: false, max: 0, levels: [] },
      // ties: this plan's marks, taken at their word. walls: how many walls and bulkheads were put at a known place along the ship.
      ties: { on: true, walls: report.placedWalls, ...report },
      local: { on: true, twist, maxTwist: 14 * Math.max(...SK.map(Math.abs)), maxAlong: Math.max(...DX.map(Math.abs)) + report.maxAlong, maxAcross: Math.max(...Array.from({ length: NK }, (_, i) => Math.abs(dyAt(X0 + i * STEP)))) + report.maxAcross },
    };
  }

  // --- Any other drawing: a profile, a section, a detail ---
  // A straight line drawn across the ship is taken at its word here too:
  // whatever lean the smoothed twist leaves it with is removed exactly at the
  // line, in a straight line from one such line to the next, dying away over
  // 20 m beyond the first and last.
  const squares = R.filter((q) => q.kind === 'square').map((q) => {
    const [[Xp, Yp], [Xs, Ys]] = q.lean.map(([x, y]) => S(x, y)), span = Yp - Ys, X = (Xp + Xs) / 2;
    return Math.abs(span) < 1 ? null : [X, -(Xp - Xs) / span - at(SK, X), Yp, Ys];
  }).filter(Boolean).sort((a, b) => a[0] - b[0]);
  // What a set of lines across the ship [X, ...] says at (X, Y): `say(line, Y)`
  // at each line, in a straight line from one line to the next along the
  // ship, dying away over 20 m beyond the first and the last.
  const reach = 20 * k;
  const between = (nodes, X, Y, say) => {
    const n = nodes.length;
    if (!n) return 0;
    if (X <= nodes[0][0]) return say(nodes[0], Y) * Math.max(0, 1 - (nodes[0][0] - X) / reach);
    if (X >= nodes[n - 1][0]) return say(nodes[n - 1], Y) * Math.max(0, 1 - (X - nodes[n - 1][0]) / reach);
    for (let i = 1; i < n; i++) {
      if (X <= nodes[i][0]) { const [a, b] = [nodes[i - 1], nodes[i]], va = say(a, Y), vb = say(b, Y); return b[0] - a[0] < 1e-6 ? vb : va + ((vb - va) * (X - a[0])) / (b[0] - a[0]); }
    }
    return 0;
  };
  // A line says how the paper leans only as far out as it reaches: beyond its
  // ends the shift fore and aft stays what it is at the end, it does not go on
  // growing. Otherwise a short line near the centre (the end of a casing)
  // would throw the ship's side about by what little its own ends are out.
  const lean = ([, sk, yp, ys], Y) => sk * Math.min(yp, Math.max(ys, Y));
  const flatC = (x, y) => { const [X, Y] = S(x, y); return [X + at(DX, X) + at(SK, X) * Y + between(squares, X, Y, lean), Y + dyAt(X)]; };
  // A line drawn across the ship ends as far to port of the centre line as to
  // starboard. With the centre line settled, whatever difference is left is
  // paper stretched more on one side than the other: each side is moved, from
  // nothing at the centre line to the full amount at the line's end, so that
  // both ends come to the same distance out (half the line's length, which
  // does not change). Further out than the line reaches, the plan moves by
  // what the line's end moves and no more: a short line near the centre says
  // nothing about the ship's side. Between two such lines along the ship the
  // movement runs in a straight line; beyond the first and last it dies away
  // over 20 m. The centre line itself does not move.
  const evens = R.filter((q) => q.centrePair).map((q) => {
    const [[Xp, Yp], [Xs, Ys]] = q.centrePair.map((c) => flatC(...c)), half = (Yp - Ys) / 2;
    return Yp > 1 && Ys < -1 ? [(Xp + Xs) / 2, half - Yp, Yp, -half - Ys, Ys] : null;
  }).filter(Boolean).sort((a, b) => a[0] - b[0]);
  const side = ([, dp, yp, ds, ys], Y) => (Y >= 0 ? dp * Math.min(1, Y / yp) : ds * Math.min(1, Y / ys));
  const flatE = (x, y) => { const [X, Y] = flatC(x, y); return [X, Y + between(evens, X, Y, side)]; };
  // The ship's side. Paper does not stretch evenly, so one breadth scale for
  // the whole sheet leaves the side a little out here and there. Where the
  // plan's dashed hull line has been marked, each handle says by what
  // fraction the plan is too wide or too narrow at that place; that is
  // smoothed along the ship (it is paper, it changes slowly) and taken out by
  // scaling the plan across, both sides alike, about the centre line. It
  // needs handles at four places or more, and never runs on past them.
  const wide = R.filter((q) => q.side).map((q) => {
    const [X, Y] = flatE(...q.side), want = q.sideOf(X);
    // (Weighed by the square of how far out the side is: a handle is good to
    // so many centimetres wherever it is, which is a smaller fraction of the
    // breadth amidships than towards the ends.)
    return want < HULL_MIN || Y < 1 ? null : [X, want / Y - 1, (q.w * (want / 14) ** 2) / (1 + ((Y - want) / SOFT) ** 2)];
  }).filter(Boolean);
  const breadth = new Set(wide.map((s) => Math.round(s[0] / (8 * k)))).size >= 4;
  const SC = breadth ? curve(wide, 35 * k, F) : new Float64Array(NK);
  const flat0 = (x, y) => { const [X, Y] = flatE(x, y); return [X, Y * (1 + at(SC, X))]; };
  // Straight lines. Each is taken at its word, as the centre line is: every
  // point marked on it is brought to the line's own distance out, and between
  // two marked points the correction runs in a straight line. Away from the
  // line the correction fades: across the ship it goes in proportion from
  // nothing at the centre line to the full amount at the line, and from one
  // straight line to the next beyond it; along the ship it dies away over
  // 20 m past each end of the line. Port and starboard are kept apart, so a
  // line on one side does not move the other. Nothing shifts fore or aft.
  const fade = 20 * k;
  const lines = straightLines(marks).map(({ id, pts }) => {
    const q = pts.map(([x, y]) => flat0(x, y)).sort((a, b) => a[0] - b[0]);
    const c = q.reduce((s, p) => s + p[1], 0) / q.length;
    const nodes = q.map(([X, Y]) => [X, c - Y]);
    const shift = (X) => {
      const n = nodes.length;
      if (X <= nodes[0][0]) return nodes[0][1] * Math.max(0, 1 - (nodes[0][0] - X) / fade);
      if (X >= nodes[n - 1][0]) return nodes[n - 1][1] * Math.max(0, 1 - (X - nodes[n - 1][0]) / fade);
      for (let i = 1; i < n; i++) {
        if (X <= nodes[i][0]) { const [a, b] = [nodes[i - 1], nodes[i]]; return b[0] - a[0] < 1e-6 ? b[1] : a[1] + ((b[1] - a[1]) * (X - a[0])) / (b[0] - a[0]); }
      }
      return 0;
    };
    return { id, c, shift, worst: Math.max(...nodes.map((p) => Math.abs(p[1]))) };
  // A line on the centre line is the centre line's job. And a line that would
  // need a point moved by metres is not a line parallel to the centre line at
  // all (it has been drawn askew, or across the ship with a point added): it
  // is left out, since "straightening" it would wreck the plan around it.
  }).filter((l) => Math.abs(l.c) > 0.5 && l.worst < 2.5);
  const sides = [lines.filter((l) => l.c > 0).sort((a, b) => a.c - b.c), lines.filter((l) => l.c < 0).sort((a, b) => b.c - a.c)];
  const straighten = (X, Y) => {
    const side = sides[Y >= 0 ? 0 : 1];
    if (!side.length) return 0;
    const out = Math.abs(Y);
    let c0 = 0, s0 = 0;
    for (const l of side) {
      const c1 = Math.abs(l.c), s1 = l.shift(X);
      if (out <= c1) return s0 + ((s1 - s0) * (out - c0)) / (c1 - c0);
      c0 = c1; s0 = s1;
    }
    return s0; // further out than the outermost line: as that line
  };
  // The proportion is reckoned from where a point ends up, not where it
  // started, so that a point on the line lands exactly on it: settle the two.
  const flat = (x, y) => {
    const [X, Y] = flat0(x, y);
    if (!lines.length) return [X, Y];
    let Yc = Y;
    for (let i = 0; i < 6; i++) Yc = Y + straighten(X, Yc);
    return [X, Yc];
  };
  // Heights, on a profile or section. Deck heights are documented, so the
  // drawing is held to them: each marked level (the keel, the tank top, each
  // deck) is brought to its documented height, and heights between two levels
  // are moved in proportion. This is the one correction that depends on how
  // high a point is, not on where along the ship it is. It is what puts right
  // a drawing whose decks are all drawn a little high above its own keel.
  // It only takes part when deck heights are marked, so never on a deck plan.
  const byLevel = new Map();
  for (const q of R.filter((r) => r.heightOf)) {
    const [X, Y] = flat(...(q.centre ?? q.centre0)), want = q.heightOf(X);
    const g = byLevel.get(q.feature) ?? { want: 0, miss: 0, n: 0 };
    g.want += want; g.miss += Y - want; g.n++;
    byLevel.set(q.feature, g);
  }
  const hs = R.some((q) => q.isLevel) ? [...byLevel.values()].map((g) => [g.want / g.n + g.miss / g.n, -g.miss / g.n]).sort((a, b) => a[0] - b[0]) : [];
  const heights = hs.length >= 2;
  const dhAt = !heights ? () => 0 : (Y) => {
    if (Y <= hs[0][0]) return hs[0][1];
    for (let i = 1; i < hs.length; i++) {
      if (Y <= hs[i][0]) { const [a, b] = [hs[i - 1], hs[i]]; return b[0] - a[0] < 1e-6 ? b[1] : a[1] + ((b[1] - a[1]) * (Y - a[0])) / (b[0] - a[0]); }
    }
    return hs[hs.length - 1][1];
  };
  const map = (x, y) => { const [X, Y] = flat(x, y); return [X, Y + dhAt(Y)]; };

  return {
    map,
    used: R.length,
    sheet: sheetOf(S, p, F),
    // maxTwist: the most any bulkhead's end is moved fore or aft by the twist, taking 14 m out as the ship's side.
    // heights: whether the drawing was held to documented heights, and the most any level had to be moved.
    // straight: how many straight lines took part, and the most any marked point on one had to be moved.
    // across: how many straight lines drawn across the ship took part.
    straight: { n: lines.length, max: lines.length ? Math.max(...lines.map((l) => l.worst)) : 0, across: squares.length },
    // side: whether the plan's breadth was held to the hull, from how many handles, and the most it was scaled by (a fraction).
    side: { on: breadth, n: wide.length, max: Math.max(...SC.map(Math.abs)) },
    heights: { on: heights, max: heights ? Math.max(...hs.map((h) => Math.abs(h[1]))) : 0, levels: hs.map(([h, d]) => [h + d, d]) },
    local: { on: local || cl.length > 0, twist, maxTwist: 14 * Math.max(...SK.map(Math.abs)), maxAlong: Math.max(...DX.map(Math.abs)), maxAcross: Math.max(...Array.from({ length: NK }, (_, i) => Math.abs(dyAt(X0 + i * STEP)))) },
  };
}
