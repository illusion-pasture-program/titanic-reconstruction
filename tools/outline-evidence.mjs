// How the deck outlines from the 1911 plates are compared with the hull.
// Shared by tools/fit-hull.mjs and the tests, so both judge the same thing.
//
// Two things about the plates decide this:
//   - They disagree with the labelled beam and length by up to a few percent
//     (paper), so an outline is compared as a shape: as a fraction of its own
//     greatest breadth, stretched so its two ends land on the hull's ends.
//   - At the stern a deck plan does not always show the hull at that deck's
//     floor. On the D deck plan the floor-level plating is the dashed V
//     closing on the sternpost, and the solid rounded outline is the counter
//     above it, at about C deck. On the C deck plan the solid outline runs
//     right aft to the taffrail, so it is the hull at poop level. The E deck
//     plan comes to a point at the sternpost: that one is floor level.

import { SHIP as S } from '../src/ship/shipDef.js';
import { halfBreadth, midshipHalfBreadth, xAft, xFwd, deckZ } from '../src/ship/hull.js';

// The height at which a plan's outline shows the hull, at x.
export function outlineLevel(name, x) {
  if (name === 'D' && x < 20) return deckZ('C', x) - 0.4;
  if (name === 'C' && x < 12) return deckZ('B', x);
  return deckZ(name, x);
}

// Every outline point as { name, x, z, frac }: where it is on the model, and
// the half-breadth there as a fraction of the full half-breadth.
export function outlinePoints(evidence) {
  const out = [];
  for (const [deck, o] of Object.entries(evidence.deckOutlines)) {
    const name = deck.toUpperCase();
    const widest = Math.max(...o.halfBreadth.map((r) => r[1]));
    const a = xAft(outlineLevel(name, o.aftEnd)), f = xFwd(outlineLevel(name, o.fwdEnd));
    for (const [xe, y] of o.halfBreadth) {
      const x = a + ((xe - o.aftEnd) / (o.fwdEnd - o.aftEnd)) * (f - a);
      // Between the two rules the level jumps; leave the few points there out.
      if ((name === 'D' && x >= 20 && x < 26) || (name === 'C' && x >= 12 && x < 18)) continue;
      out.push({ name, x, z: outlineLevel(name, x), frac: y / widest });
    }
  }
  return out;
}

// Mismatch in metres of half-breadth: per deck and overall.
export function outlineMismatch(points, form = undefined) {
  const per = {};
  let total = 0;
  for (const p of points) {
    const model = halfBreadth(p.x, p.z, form) / midshipHalfBreadth(p.z);
    const err = (model - p.frac) * (S.beam / 2);
    const d = (per[p.name] ??= { sum: 0, n: 0, worst: 0, worstX: 0 });
    d.sum += err * err; d.n++;
    if (Math.abs(err) > Math.abs(d.worst)) { d.worst = err; d.worstX = p.x; }
    total += err * err;
  }
  for (const d of Object.values(per)) d.rms = Math.sqrt(d.sum / d.n);
  return { per, rms: Math.sqrt(total / points.length) };
}

// --- The hull lines traced on the corrected plans (data/evidence/hull-lines.json) ---
// Each plan draws the hull twice. The dashed line is the hull at that deck's
// floor. The solid outline is the hull higher up within that deck's space,
// but not at any one height: set against the next deck's dashed line, station
// by station, it sits anywhere from a fifth of the way up to all the way up
// (mostly 50 to 95 per cent), and under the counter, where the hull widens
// more than a metre for every metre of height, it is metres inside the deck
// above. So:
//   - a deck's own dashed line says where its floor is ('floor');
//   - the solid line on the plan below is somewhere under that floor, so the
//     floor is at least that wide ('atLeast');
//   - a deck's own solid line is somewhere above its floor, so the floor is
//     at most that wide ('atMost').
// B deck has no plan of its own here: the C plan's solid line is taken as its
// floor at low weight (on the D plan the solid line does reach C deck's floor).
const SLACK = 0.15; // metres a limit may be passed by before it counts
const LINE_LEVELS = [
  ['G', [['G', 'dashed', 'floor', 1], ['G', 'solid', 'atMost', 1]]],
  ['F', [['F', 'dashed', 'floor', 1], ['G', 'solid', 'atLeast', 1], ['F', 'solid', 'atMost', 1]]],
  ['E', [['E', 'dashed', 'floor', 1], ['F', 'solid', 'atLeast', 1], ['E', 'solid', 'atMost', 1]]],
  ['D', [['D', 'dashed', 'floor', 1], ['E', 'solid', 'atLeast', 1], ['D', 'solid', 'atMost', 1]]],
  ['C', [['C', 'dashed', 'floor', 1], ['D', 'solid', 'atLeast', 1], ['C', 'solid', 'atMost', 1]]],
  ['B', [['C', 'solid', 'floor', 0.3], ['C', 'solid', 'atLeast', 1]]],
];
// Every station as { level, x, z, y, w }: the half-breadth y the plans give the
// hull at that deck's floor. Only the ends of the ship are taken: amidships
// every line is the full beam and says nothing. Aft of the sternpost and at
// the very stem the outline is the counter and the stem, which the profile
// drawing fixes instead.
export function linePoints(lines, { aft = [2.5, 70], fwd = [185, 256.5], step = 2.5 } = {}) {
  const out = [];
  for (const [level, sources] of LINE_LEVELS) {
    for (const [plan, kind, rule, w] of sources) {
      const rows = lines[plan][kind];
      for (const [x0, x1] of [aft, fwd]) {
        for (let x = x0; x <= x1 + 1e-9; x += step) {
          const near = rows.filter((r) => Math.abs(r[0] - x) <= 1).map((r) => r[1]).sort((a, b) => a - b);
          if (near.length < 2) continue;
          out.push({ level, plan, kind, rule, x, z: deckZ(level, x), y: near[Math.floor(near.length / 2)], w });
        }
      }
    }
  }
  return out;
}
// How far the hull is from those stations, in metres of half-breadth: per
// level (weighted rms, with any one station's miss counted as at most
// `clip`, so a mistraced point cannot steer the hull) and the worst station.
export function lineMismatch(points, form = undefined, clip = 0.8) {
  const per = {};
  for (const p of points) {
    const gap = halfBreadth(p.x, p.z, form) - p.y;
    // A limit only counts where it is passed, and then by how much.
    const err = p.rule === 'atLeast' ? Math.min(0, gap + SLACK) : p.rule === 'atMost' ? Math.max(0, gap - SLACK) : gap;
    const e = Math.max(-clip, Math.min(clip, err));
    const d = (per[p.level] ??= { sum: 0, w: 0, n: 0, worst: 0, worstX: 0, bias: 0, bw: 0, broken: 0 });
    d.sum += p.w * e * e; d.w += p.w;
    if (p.rule === 'floor') {
      d.n++; d.bias += p.w * e; d.bw += p.w;
      if (p.w >= 1 && Math.abs(err) > Math.abs(d.worst)) { d.worst = err; d.worstX = p.x; }
    } else if (Math.abs(err) > 0.3) d.broken++;
  }
  let total = 0, tw = 0;
  for (const d of Object.values(per)) { d.rms = Math.sqrt(d.sum / d.w); d.bias = d.bw ? d.bias / d.bw : 0; total += d.sum; tw += d.w; }
  return { per, rms: Math.sqrt(total / tw) };
}

// --- The hull lines marked by hand on the plans (data/evidence/hull-marks.json) ---
// Each plan's dashed line, as the handles put on it in the control-point
// tool: the hull at that deck's floor. These outrank the traced dashed lines
// above (a person followed the line; the tracer followed whatever was dark).
// Every station as { level, x, z, y, w }.
//   - Breadth: a plan's paper is out across the ship by a per cent or two,
//     which the handles amidships show (they read up to 0.4 m outside the
//     documented beam). So each plan's handles are scaled by what puts its
//     midbody ones on the model's full breadth at that height: the plan gives
//     the shape of the ends, the documented beam gives the size.
//   - The handles where the outline closes are left out: where the hull ends
//     at each height is the profile's to say, not a deck plan's.
//   - The B plan has no control mark aft of the engine casing, so its handles
//     along the after third of the ship count for less.
export function markPoints(marks) {
  const out = [];
  for (const [plan, kinds] of Object.entries(marks.plans)) {
    const rows = kinds.dashed;
    if (!rows || !(plan in S.decks)) continue;
    const mid = rows.filter(([x]) => x > 90 && x < 165).map(([x, y]) => y / midshipHalfBreadth(deckZ(plan, x)));
    const k = mid.length ? mid.length / mid.reduce((a, b) => a + b, 0) : 1;
    for (const [x, y] of rows) {
      if (y < 0.5) continue;
      out.push({ level: plan, x, z: deckZ(plan, x), y: y * k, w: plan === 'B' && x < 90 ? 0.3 : 1, scale: k });
    }
  }
  return out;
}
// How far the hull is from those handles, in metres of half-breadth: per
// level, with any one handle's miss counted as at most `clip`.
export function markMismatch(points, form = undefined, clip = 0.8) {
  const per = {};
  for (const p of points) {
    const err = halfBreadth(p.x, p.z, form) - p.y, e = Math.max(-clip, Math.min(clip, err));
    const d = (per[p.level] ??= { sum: 0, w: 0, n: 0, worst: 0, worstX: 0, bias: 0, scale: p.scale });
    d.sum += p.w * e * e; d.w += p.w; d.n++; d.bias += p.w * e;
    if (p.w >= 1 && Math.abs(err) > Math.abs(d.worst)) { d.worst = err; d.worstX = p.x; }
  }
  let total = 0, tw = 0;
  for (const d of Object.values(per)) { d.rms = Math.sqrt(d.sum / d.w); d.bias /= d.w; total += d.sum; tw += d.w; }
  return { per, rms: Math.sqrt(total / tw) };
}

// --- The sections marked on H&W's body plan (data/evidence/body-plan.json) ---
// Every handle as { level: station, x, z, y, w }. This is the builders' own
// drawing of the hull's shape, so it outranks every deck plan. A handle in
// the lowest metre is left out (there the bottom is nearly flat, and a
// hair's breadth in height is metres in breadth), and none is taken as wider
// than the documented beam, which the picture overshoots by a pixel.
export function sectionPoints(plan) {
  const out = [];
  for (const [name, s] of Object.entries(plan.stations)) {
    for (const [z, y] of s.rows) if (z >= 1) out.push({ level: name, x: s.x, z, y: Math.min(y, S.beam / 2), w: 1, scale: 1 });
  }
  return out;
}

// How far a handle [z, y] is from the hull's section at x: the shortest
// distance to the section's line, not the difference in breadth at the
// handle's height (along the nearly flat bottom those are very different).
// + is outside the hull.
export function offSection(x, [z, y]) {
  let best = Infinity, prev = null;
  for (let h = 0; h <= 27; h += 0.05) {
    const p = [halfBreadth(x, h), h];
    if (prev) {
      const l2 = (p[0] - prev[0]) ** 2 + (p[1] - prev[1]) ** 2, u = l2 ? Math.min(1, Math.max(0, ((y - prev[0]) * (p[0] - prev[0]) + (z - prev[1]) * (p[1] - prev[1])) / l2)) : 0;
      const d = Math.hypot(y - prev[0] - (p[0] - prev[0]) * u, z - prev[1] - (p[1] - prev[1]) * u);
      if (d < Math.abs(best)) best = d * (y >= prev[0] + (p[0] - prev[0]) * u ? 1 : -1);
    }
    prev = p;
  }
  return best;
}

// The aftmost section on the Olympic body plan (station 1, at the AP):
// mismatch in metres, worst case.
export function sternSectionMismatch(evidence, form = undefined) {
  let worst = 0;
  for (const [z, y] of evidence.sternSection.points) worst = Math.max(worst, Math.abs(halfBreadth(0.3, z, form) - y));
  return worst;
}
