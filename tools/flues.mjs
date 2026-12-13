// Builds the flues as solids from the outlines drawn by hand in the
// control-point tool, and writes src/ship/flueSolids.js. The marks
// (data/controls) are only read.
//
//   node tools/flues.mjs
//
// No. 3 funnel's flues are drawn twice in The Shipbuilder, Plate VI: from the
// side (elevation of boiler rooms 1 and 2) and from above (plan of the same).
// On each, one outline was drawn round all of them:
//   elevation, "outline 1"   from the trunk's bottom corner down and up each of
//                            the three legs in turn to the trunk's other corner
//   plan, "outline 1"        round all six legs (three a side) and the box they
//                            join under the funnel
//
// A leg is a pipe. Each drawing shows it as a band: its two edges, from its
// foot on the boilers to where it joins the rest. The middle of the band is
// the pipe's centre line in that view, and the band's breadth its thickness.
// The two centre lines are one line in the ship: the elevation gives its
// height and the plan how far out it is, matched along the ship. The foot
// runs square across the ship in both views (upright on the elevation,
// straight out on the plan): that stretch is one pipe rising as it comes
// inboard, from the outermost boiler, and its two ends are matched end for
// end. So a leg meets the boilers only at its foot, out by the ship's side.
// Port and starboard on the plan are averaged. Where a leg has come in to
// the box under the funnel the plan loses it, and it is carried on in to the
// centre line as high as the elevation has it.
//
// The other two funnels' flues are drawn from the side only, on the NARA
// profile (marked there leg by leg: data/evidence/structure-marks.json).
// How far out each runs is borrowed from No. 3's plan: the outer legs of a
// pair of boiler rooms from No. 3's outer forward leg, the inner ones from
// its inner forward leg, each narrowed in proportion to its casing's opening
// on G deck.

import { readFileSync, writeFileSync } from 'node:fs';
import { SHIP as S } from '../src/ship/shipDef.js';
import { tiedTargets } from '../src/ship/ties.js';
import { solvePlan } from '../src/ship/planSolve.js';

const here = (p) => new URL(p, import.meta.url);
const read = (d) => JSON.parse(readFileSync(here(`../data/controls/${d}.json`), 'utf8'));
const r2 = (v) => Math.round(v * 100) / 100;
const profile = read('profile');
function outline(d, id) {
  const marks = read(d), fit = solvePlan(tiedTargets(d, profile), marks), m = marks[id];
  if (!m?.img) throw new Error(`${d}: no "${id}"`);
  return m.img.map(([x, y]) => (fit ? fit.map(x, y) : [x, y]));
}
const xRange = (poly) => [Math.min(...poly.map((p) => p[0])), Math.max(...poly.map((p) => p[0]))];
const lerp = (a, b, t) => a + (b - a) * t;

// --- The elevation: one outline, cut into the three legs and the body they join ---
const E = outline('boilerElev', 'outline 1');
const zmin = Math.min(...E.map((p) => p[1]));
const feet = [];
E.forEach((p, i) => { if (p[1] < zmin + 0.6) { if (feet.length && i - feet.at(-1).at(-1) <= 2) feet.at(-1).push(i); else feet.push([i]); } });
if (feet.length !== 3) throw new Error(`elevation: expected three feet, found ${feet.length}`);
// Between one foot and the next the outline climbs to the crotch between two legs.
const crotch = (a, b) => { let hi = -Infinity; for (let i = a; i <= b; i++) hi = Math.max(hi, E[i][1]); const at = []; for (let i = a; i <= b; i++) if (E[i][1] > hi - 0.05) at.push(i); return [at[0], at.at(-1)]; };
const c1 = crotch(feet[0].at(-1), feet[1][0]), c2 = crotch(feet[1].at(-1), feet[2][0]), n = E.length;
const elevLegs = [E.slice(1, c1[0] + 1), E.slice(c1[1], c2[0] + 1), E.slice(c2[1], n - 1)];
const elevBody = [E[0], E[1], E[c1[0]], E[c1[1]], E[c2[0]], E[n - 2], E[n - 1]];

// --- The plan: one outline, cut into the box and the legs either side ---
const P = outline('boilerPlan', 'outline 1');
const EDGE = 2.6; // a point no further out than this is on the box's edge
const onBox = P.filter((p) => Math.abs(p[1]) <= EDGE);
const box = { half: onBox.reduce((s, p) => s + Math.abs(p[1]), 0) / onBox.length, x: xRange(onBox) };
function planLegs(sign) {
  const m = P.length, legs = [], start = P.findIndex((p) => sign * p[1] <= EDGE);
  for (let k = 0; k < m; k++) {
    const i = (start + k) % m;
    if (sign * P[i][1] > EDGE && !(sign * P[(i - 1 + m) % m][1] > EDGE)) {
      const leg = [P[(i - 1 + m) % m]];
      let j = i;
      while (sign * P[j][1] > EDGE) { leg.push(P[j]); j = (j + 1) % m; }
      leg.push(P[j]);
      legs.push(leg.map(([x, y]) => [x, Math.max(box.half, sign * y)])); // (as if to port)
    }
  }
  return legs.sort((a, b) => xRange(a)[0] + xRange(a)[1] - xRange(b)[0] - xRange(b)[1]);
}
const port = planLegs(1), stbd = planLegs(-1);
if (port.length !== 3 || stbd.length !== 3) throw new Error(`plan: expected three legs a side, found ${port.length} and ${stbd.length}`);

// --- A band (a leg as one drawing shows it) as a centre line ---
// `chain` runs from one end of the leg's join, down one edge, across the foot
// and back up the other edge. `far(p)` is how near the foot a point is
// (lowest on the elevation, furthest out on the plan). Returns the centre
// line from the foot to the join, as [x, v, breadth] at N places, with how
// far along it each is (0 at the foot, 1 at the join).
const N = 60;
function resample(line, k) {
  const d = [0];
  for (let i = 1; i < line.length; i++) d.push(d[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  return Array.from({ length: k }, (_, j) => {
    const s = (d.at(-1) * j) / (k - 1);
    let i = 1;
    while (i < line.length - 1 && d[i] < s) i++;
    const u = d[i] === d[i - 1] ? 0 : (s - d[i - 1]) / (d[i] - d[i - 1]);
    return [lerp(line[i - 1][0], line[i][0], u), lerp(line[i - 1][1], line[i][1], u)];
  });
}
// The nearest point of a line to p.
function nearest(line, p) {
  let best = null, bd = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1], [bx, by] = line[i], l2 = (bx - ax) ** 2 + (by - ay) ** 2;
    const u = l2 ? Math.min(1, Math.max(0, ((p[0] - ax) * (bx - ax) + (p[1] - ay) * (by - ay)) / l2)) : 0;
    const q = [ax + (bx - ax) * u, ay + (by - ay) * u], d = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (d < bd) { bd = d; best = { q, at: i - 1 + u }; }
  }
  return best;
}
function band(chain, far) {
  const most = Math.max(...chain.map(far)), foot = chain.map((p, i) => (far(p) > most - 0.3 ? i : -1)).filter((i) => i >= 0);
  // The two edges, each from the foot to the join. One is shorter: it stops
  // where the leg runs into its neighbour. Along it, the centre is midway to
  // the nearest point of the other edge and the breadth is that distance.
  // Beyond it, the longer edge is followed on at the same breadth.
  let a = chain.slice(0, foot[0] + 1).reverse(), b = chain.slice(foot.at(-1));
  const len = (l) => l.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0);
  if (len(a) > len(b)) [a, b] = [b, a];
  const out = [];
  let reached = 0, w = 0, off = [0, 0];
  for (const p of resample(a, N)) {
    const m = nearest(b, p);
    if (m.at < reached) continue; // never back down the other edge
    reached = m.at; w = Math.hypot(p[0] - m.q[0], p[1] - m.q[1]); off = [(p[0] - m.q[0]) / 2, (p[1] - m.q[1]) / 2];
    out.push([m.q[0] + off[0], m.q[1] + off[1], w]);
  }
  const rest = [nearest(b, a.at(-1)).q, ...b.slice(Math.floor(reached) + 1)];
  if (rest.length > 1) for (const q of resample(rest, 16).slice(1)) out.push([q[0] + off[0], q[1] + off[1], w]);
  // Evenly spaced along its own length.
  const even = resample(out.map((p) => [p[0], p[1]]), N);
  return even.map((p) => { const m = out.reduce((best, q) => (Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(best[0] - p[0], best[1] - p[1]) ? q : best)); return [p[0], p[1], m[2]]; });
}
// How far along the leg each place on a centre line is: the foot (where the
// line runs square across the ship, x unchanging) is the first quarter, in
// proportion to its length; from the knee on, in proportion to how far along
// its own length it has come, of `run` metres. (Not how far along the ship:
// an inner leg stands nearly upright and hardly moves along the ship at all.)
const FOOT = 0.25;
const lengthFrom = (c, k) => { const d = c.map(() => 0); for (let i = k + 1; i < c.length; i++) d[i] = d[i - 1] + Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]); return d; };
// The knee: where a centre line stops running square across the ship and
// turns towards the funnel (the first place its next stretch heads more than
// a fifth along the ship).
function kneeOf(c) {
  for (let i = 1; i + 3 < c.length; i++) { const dx = c[i + 3][0] - c[i][0], dv = c[i + 3][1] - c[i][1]; if (Math.abs(dx) > 0.2 * Math.hypot(dx, dv)) return i; }
  return 1;
}
// `cap`: the foot is no longer than this (an upright leg has no knee to find).
function footEnd(c, cap) {
  const knee = kneeOf(c), byLength = cap ? c.findIndex((p) => Math.hypot(p[0] - c[0][0], p[1] - c[0][1]) >= cap) : -1;
  return byLength > 0 && byLength < knee ? byLength : knee;
}
function progress(c, run, cap) {
  const knee = footEnd(c, cap), d = lengthFrom(c, knee);
  return { knee, q: c.map((p, i) => (i <= knee ? (FOOT * i) / knee : FOOT + ((1 - FOOT) * d[i]) / run)) };
}
const at = (q, c, k, t) => { // column k of centre line c, at progress t
  if (t <= q[0]) return c[0][k];
  for (let i = 1; i < q.length; i++) if (t <= q[i]) return lerp(c[i - 1][k], c[i][k], q[i] === q[i - 1] ? 0 : (t - q[i - 1]) / (q[i] - q[i - 1]));
  return c.at(-1)[k];
};

// No. 3's legs on the plan: the two sides averaged, with how far along each place is.
const plan3 = port.map((leg, k) => {
  const a = band(leg, (p) => p[1]), b = band(stbd[k], (p) => p[1]);
  const c = a.map((p, i) => [(p[0] + b[i][0]) / 2, (p[1] + b[i][1]) / 2, (p[2] + b[i][2]) / 2]);
  const run = lengthFrom(c, kneeOf(c)).at(-1); // from its knee to the box's side
  return { c, run, ...progress(c, run) };
});
const HOOD = 1.9; // metres: the longest a foot is drawn upright on the elevation
// The standard duct: how thick a leg is drawn, fore and aft at its foot on
// the elevation and on the plan (the middle value over No. 3's legs, both
// drawings). One section for every leg.
const feet3 = [...elevLegs.map((leg) => band(leg, (p) => -p[1])), ...plan3.map((p) => p.c)].flatMap((c) => c.slice(0, 8).map((p) => p[2])).sort((a, b) => a - b);
const SECTION = [feet3[Math.floor(feet3.length / 2)], feet3[Math.floor(feet3.length / 2)]];

// --- A leg as a tube: rings of four corners [x, y, z] from the foot to the centre line ---
// `elev`: its chain on a side view. `plan`: one of plan3. `run`: how far along
// its own length, from its knee, it has come when it reaches the box.
// `narrow`: what its reach beyond the box is multiplied by.
function tube(elev, plan, run, narrow = 1) {
  const ce = band(elev, (p) => -p[1]), pe = progress(ce, run, HOOD), top = pe.q.at(-1), rings = [], path = [];
  const M = 80;
  for (let j = 0; j <= M; j++) {
    const t = (top * j) / M, tp = Math.min(1, t);
    // Out as far as the plan has it; past the box's side, in to the centre line by the time the elevation's line ends.
    const out = box.half + Math.max(0, at(plan.q, plan.c, 1, tp) - box.half) * narrow; // (never inside the box before it gets there)
    const y = t <= 1 ? out : box.half * (1 - (t - 1) / Math.max(1e-6, top - 1));
    path.push([at(pe.q, ce, 0, t), y, at(pe.q, ce, 1, t), at(pe.q, ce, 2, t), at(plan.q, plan.c, 2, tp)]);
  }
  // A leg is one unbroken duct from the boiler to the box's side, airtight
  // the whole way: straight where it is drawn straight, and round the bends
  // on the radius the outline was drawn with (the clicks crowd together
  // there). So the line is kept wherever it is more than 1.5 cm off straight:
  // a straight run comes down to its two ends, a bend keeps a run of short
  // steps. It ends flush with the box's side: what the elevation shows of it
  // beyond that is inside the box, and is returned as `inner`, a piece of the
  // elevation's outline, to be made as wide as the box.
  const q = path.map((_, j) => (top * j) / M), last = top > 1 ? q.findIndex((t) => t >= 1) : M;
  const keep = new Set([0, last]);
  const cut = (i0, i1) => { // keep the place furthest off the straight line from i0 to i1, if it is more than 1.5 cm off
    const a = path[i0], b = path[i1], ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l2 = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2 || 1;
    let far = 0, at = -1;
    for (let i = i0 + 1; i < i1; i++) {
      const p = path[i], u = ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / l2, d = Math.hypot(p[0] - a[0] - ab[0] * u, p[1] - a[1] - ab[1] * u, p[2] - a[2] - ab[2] * u);
      if (d > far) { far = d; at = i; }
    }
    if (far > 0.015) { keep.add(at); cut(i0, at); cut(at, i1); }
  };
  cut(0, last);
  // (Nothing kept within half a metre of the end: the last length runs straight into the box's side.)
  const end = path[last], key = [...keep].sort((a, b) => a - b).map((i) => path[i]).filter((p) => p === end || Math.hypot(p[0] - end[0], p[1] - end[1], p[2] - end[2]) > 0.5), K = key.length - 1;
  let inner = null;
  if (top > 1) {
    // Cut the elevation's outline of this leg square across at the box's side; keep the funnel end.
    // (A little before the box's side, so the duct's end opens well inside this piece.)
    const J = [at(pe.q, ce, 0, 0.88), at(pe.q, ce, 1, 0.88)], d = [at(pe.q, ce, 0, Math.min(top, 1.05)) - at(pe.q, ce, 0, 0.9), at(pe.q, ce, 1, Math.min(top, 1.05)) - at(pe.q, ce, 1, 0.9)];
    const side = (p) => (p[0] - J[0]) * d[0] + (p[1] - J[1]) * d[1];
    inner = [];
    elev.forEach((p, i) => {
      const n = elev[(i + 1) % elev.length], sp = side(p), sn = side(n);
      if (sp >= 0) inner.push(p.map(r2));
      if (sp * sn < 0) { const u = sp / (sp - sn); inner.push([r2(lerp(p[0], n[0], u)), r2(lerp(p[1], n[1], u))]); }
    });
  }
  // The same rectangular section from end to end, on every leg of every
  // funnel (SECTION): one standard duct. It is carried along the line without
  // twisting: at the foot one side is square across the ship, and round each
  // bend the section turns only as the line turns.
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((c) => c / l); };
  let u = [1, 0, 0]; // along the ship: the foot runs across it
  key.forEach(([x, y, z], j) => {
    const a = key[Math.max(0, j - 1)], b = key[Math.min(K, j + 1)], T = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    const d = u[0] * T[0] + u[1] * T[1] + u[2] * T[2];
    u = unit(u.map((c, k) => c - d * T[k])); // what is left of `u` square to the line here
    const v = cross(T, u);
    const ring = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([s, r]) => [0, 1, 2].map((k) => [x, y, z][k] + (s * u[k] * SECTION[0]) / 2 + (r * v[k] * SECTION[1]) / 2));
    if (j === K && top > 1) for (const p of ring) p[1] = box.half; // the end: flush with the box's side
    rings.push(ring.map((p) => p.map(r2)));
  });
  return { rings, inner, hood: null };
}
// A leg on a side view: how long it is from its knee to its end, and how far
// along that it has come when it is `xj` along the ship (where the plan has
// it meet the box's side).
function elevRun(chain, xj) {
  const c = band(chain, (p) => -p[1]), k = footEnd(c, HOOD), d = lengthFrom(c, k);
  let to = d.at(-1);
  if (xj !== undefined) for (let i = k + 1; i < c.length; i++) if ((c[i][0] - xj) * (c[k][0] - xj) <= 0) { to = d[i]; break; }
  return { total: d.at(-1), to };
}
// A funnel's flues: a duct for each leg, and the box they run into, as the
// pieces of the elevation's outline that lie inside it.
const uptake = (tubes, body) => ({ legs: tubes.map((t) => t.rings), hoods: tubes.map((t) => t.hood).filter(Boolean), box: [body.map((p) => p.map(r2)), ...tubes.map((t) => t.inner).filter((p) => p && p.length > 2)] });
const run3 = elevLegs.map((leg, k) => elevRun(leg, plan3[k].c.at(-1)[0]));
const out = { 'uptake 3': uptake(elevLegs.map((leg, k) => tube(leg, plan3[k], run3[k].to)), elevBody) };

// --- The other two funnels ---
const centre = (f) => (f.trunk[0] + f.trunk[1]) / 2;
const gHalf = (casing, x) => { const b = S.structures.casings.find((c) => c.id === casing).levels.find((l) => l[0] === 'G')[1]; return (b.find((q) => x > q[0] - 1 && x < q[1] + 1) ?? b[0])[2]; };
const footX = (chain) => band(chain, (p) => -p[1])[0][0];
const g3 = gHalf('uptake 3', footX(elevLegs[2]));
// What part of a leg's length, from its knee, lies outside the box, on No. 3.
const share = [null, run3[1].to / run3[1].total, run3[2].to / run3[2].total];
for (const f of S.structures.flues.filter((q) => q.casing !== 'uptake 3')) {
  const cf = centre(f);
  // The middle of the box, between the legs: from the trunk's bottom corner,
  // by where each pair of legs runs together and where the two pairs meet
  // under the funnel, to the trunk's other corner. (Each leg's outline was
  // drawn from where it runs into its neighbour, round its foot, and up to
  // where it ends: under the trunk for an outer leg, at the middle for an
  // inner one.)
  const L = f.legs, mid = [[f.trunk[0], f.bottom], L[0].at(-1), L[0][0], L[1].at(-1), L.at(-1)[0], L.at(-1).at(-1), [f.trunk[1], f.bottom]];
  out[f.casing] = uptake(L.map((leg) => {
    const fx = footX(leg), k = Math.abs(fx - cf) > 9 ? 2 : 1; // an outer leg, or an inner one
    return tube(leg, plan3[k], Math.min(0.95, share[k]) * elevRun(leg).total, Math.min(1, gHalf(f.casing, fx) / g3));
  }), mid);
}
// The piece between the legs' meeting and the funnel, as outlined on the elevation.
const collar = (() => { try { const c = outline('boilerElev', 'outline 2'); return { x: xRange(c).map(r2), z: [r2(Math.min(...c.map((p) => p[1]))), r2(Math.max(...c.map((p) => p[1])))] }; } catch { return null; } })();

const body = (v) => JSON.stringify(v);
writeFileSync(here('../src/ship/flueSolids.js'), `// Written by tools/flues.mjs: re-run it, do not edit by hand.
// The flues as solids, from the outlines drawn by hand on The Shipbuilder's
// elevation and plan of boiler rooms 1 and 2 (No. 3 funnel) and on the NARA
// profile (Nos. 1 and 2). The way the smoke goes: up out of the outermost
// boiler into a hood, along a duct to the box under the funnel, up the trunk.
// Per boiler uptake: \`hoods\`, one a leg, each a plain box [x aft, x forward,
// y inner, y outer, z bottom, z top] standing on the boiler; \`legs\`, each a
// rectangular duct of one section in a few straight lengths from its hood's
// top to the side of the box, as the ring of four corners [x, y, z] at each
// of its corners; both for the port side (starboard is the same with y the
// other way); \`box\`, the box the legs run into, as the pieces [x, z] of the
// elevation's outline that lie inside it, each as broad as \`FLUE_BOX\`
// either side of the centre line. \`FLUE_COLLAR\`: the piece between the box
// and the funnel, on No. 3.
export const FLUE_BOX = ${body({ half: r2(box.half), x: box.x.map(r2) })};
export const FLUE_COLLAR = ${body(collar)};
export const FLUES = {
${Object.entries(out).map(([id, f]) => `  '${id}': {\n    legs: [\n${f.legs.map((l) => `      ${body(l)},`).join('\n')}\n    ],\n    hoods: ${body(f.hoods)},\n    box: [\n${f.box.map((l) => `      ${body(l)},`).join('\n')}\n    ],\n  },`).join('\n')}
};
`);
console.log(`standard duct ${SECTION.map((v) => v.toFixed(2)).join(" x ")} m; box: half-breadth ${box.half.toFixed(2)} m, x ${box.x.map((v) => v.toFixed(2)).join(' to ')}; collar ${JSON.stringify(collar)}`);
for (const [id, f] of Object.entries(out)) {
  f.legs.forEach((l, k) => {
    const mid = (r) => [0, 1, 2].map((q) => (r[0][q] + r[1][q] + r[2][q] + r[3][q]) / 4), a = mid(l[0]), b = mid(l.at(-1));
    console.log(`${id} leg ${k + 1}: ${l.length} rings; from x ${a[0].toFixed(1)}, ${a[1].toFixed(1)} m out, ${a[2].toFixed(1)} m up to the box at x ${b[0].toFixed(1)}, ${b[2].toFixed(1)} m up`);
  });
  console.log(`${id}: box in ${f.box.length} pieces`);
}
