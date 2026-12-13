// Solves the hull's shape numbers from evidence and prints the block to put
// in `form` in src/ship/shipDef.js.
//
//   node tools/fit-hull.mjs
//
// One search over all the numbers, against three kinds of evidence:
//   - above the waterline, the hull lines traced on the corrected 1911 deck
//     plans: where the hull meets the floor of G, F, E, D, C and B decks, at
//     stations along both ends of the ship (data/evidence/hull-lines.json;
//     how they are read is in tools/outline-evidence.mjs);
//   - at the stern, the aftmost section on the Olympic body plan;
//   - below the waterline, Harland & Wolff's hydrostatic figures:
//     displacement at two draughts, tons per inch, waterplane area, centre of
//     flotation, metacentric radius and centre of buoyancy.
// The search is a pattern search: try each number up and down, keep what
// helps, halve the step when nothing does.

import { readFileSync } from 'node:fs';
import { SHIP as S } from '../src/ship/shipDef.js';
import { hydrostatics, checkAgainstRecords } from '../src/ship/hydrostatics.js';
import { halfBreadth } from '../src/ship/hull.js';
import { linePoints, lineMismatch, markPoints, markMismatch, sectionPoints, sternSectionMismatch } from './outline-evidence.mjs';

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const evidence = read('../data/evidence/hull.json');
// Each deck's floor: the dashed line as marked by hand on its plan. The traced
// lines are kept only for the limits the solid outlines set.
const marked = markPoints(read('../data/evidence/hull-marks.json'));
const points = linePoints(read('../data/evidence/hull-lines.json')).filter((p) => p.rule !== 'floor');
// The sections marked on H&W's body plan: the first authority on the shape.
const sections = sectionPoints(read('../data/evidence/body-plan.json'));
const T = S.draft;
const base = S.form;
const zBow = base.entrance.slice(2).map((r) => r[0]); // rows above the waterline
const zRun = base.runA.slice(2).map((r) => r[0]);
const NB = zBow.length, NR = zRun.length;

// A candidate form from a flat parameter list:
//   bow rows, run A rows, run B rows, entranceFrom, runFrom, then the keel and
//   waterline values: entrance keel, entrance waterline, runA keel, runA waterline, runB.
function build(p) {
  const e = p.slice(0, NB), a = p.slice(NB, NB + NR), b = p.slice(NB + NR, NB + 2 * NR);
  const [entranceFrom, runFrom, ek, ewl, ak, awl, bwl, qwl, ...q] = p.slice(NB + 2 * NR);
  return {
    ...base, entranceFrom, runFrom,
    entrance: [[0, ek], [T, ewl], ...zBow.map((z, i) => [z, e[i]])],
    // The entrance's second power: 1 at the keel, solved from the waterline up.
    entranceB: [[0, 1], [T, qwl], ...zBow.map((z, i) => [z, q[i]])],
    runA: [[0, ak], [T, awl], ...zRun.map((z, i) => [z, a[i]])],
    // One value from keel to waterline: the tail is drawn to a point all the way down.
    runB: [[0, bwl], [T, bwl], ...zRun.map((z, i) => [z, b[i]])],
  };
}

function cost(p, nx = 240, nz = 32) {
  const form = build(p);
  let c = 0;
  // Each deck's marked line counts as one item, right when it is within 0.15 m
  // rms; the solid lines' limits as another, at half the weight.
  // Each station of the body plan counts as one item; each deck plan's marked
  // line as half of one; the traced solid lines' limits as a quarter.
  for (const d of Object.values(markMismatch(sections, form).per)) c += Math.pow(d.rms / 0.15, 2);
  for (const d of Object.values(markMismatch(marked, form).per)) c += 0.5 * Math.pow(d.rms / 0.15, 2);
  for (const d of Object.values(lineMismatch(points, form).per)) c += 0.25 * Math.pow(d.rms / 0.15, 2);
  // The builders' own figures outrank lines traced off a drawing: each counts
  // four times over, and is aimed at half its allowed difference.
  for (const r of checkAgainstRecords(form, nx, nz)) c += 4 * Math.pow((r.model - r.record) / (r.allowed / 2), 2);
  return c;
}

const fill = (n, v) => new Array(n).fill(v);
let p = [
  ...base.entrance.slice(2).map((r) => r[1]), ...base.runA.slice(2).map((r) => r[1]), ...base.runB.slice(2).map((r) => r[1]),
  base.entranceFrom, base.runFrom,
  base.entrance[0][1], base.entrance[1][1], base.runA[0][1], base.runA[1][1], base.runB[1][1],
  ...base.entranceB.slice(1).map((r) => r[1]),
];
// (The entrance's second power is kept between 0.8 and 1.6: lower and the stem is blunt, higher and the waterlines are hollow.)
const lo = [...fill(NB, 1.05), ...fill(NR, 1.05), ...fill(NR, 0.15), 110, 60, 1, 1, 1, 1, 1.5, ...fill(NB + 1, 0.8)]; // never below 1: a lower power puts a knuckle where the entrance or run begins. The last (how sharply the tail closes below the waterline) is held at 1.5 or more, or the waterlines end in a step at the sternpost
const hi = [...fill(NB, 8), ...fill(NR, 8), ...fill(NR, 2.5), 200, 150, 4, 6, 6, 8, 3, ...fill(NB + 1, 1.6)];
let step = [...fill(NB, 0.4), ...fill(NR, 0.4), ...fill(NR, 0.1), 8, 8, 0.3, 0.3, 0.3, 0.4, 0.2, ...fill(NB + 1, 0.1)];
let best = cost(p);
console.log(`cost before ${best.toFixed(2)}`);
for (let round = 0; round < 800 && step[0] > 2e-3; round++) {
  let improved = false;
  for (let i = 0; i < p.length; i++) {
    for (const dir of [1, -1]) {
      const q = p.slice();
      q[i] = Math.min(hi[i], Math.max(lo[i], q[i] + dir * step[i]));
      if (q[i] === p[i]) continue;
      const c = cost(q);
      if (c < best - 1e-6) { best = c; p = q; improved = true; break; }
    }
  }
  if (!improved) step = step.map((s) => s / 2);
}
const form = build(p);
console.log(`cost after  ${best.toFixed(2)}   (about 1 per item would mean every item is right at its allowed difference)`);
const sm = markMismatch(sections, form);
console.log(`\nsections on the body plan: rms ${sm.rms.toFixed(3)} m over ${sections.length} handles`);
console.log('  ' + Object.entries(sm.per).sort((a, b) => Number(a[0]) - Number(b[0])).map(([n, e]) => `${n}: ${e.rms.toFixed(2)}`).join('  '));
const mm = markMismatch(marked, form), lm = lineMismatch(points, form);
console.log(`\nhull lines marked on the plans: rms ${mm.rms.toFixed(3)} m over ${marked.length} handles`);
for (const [d, e] of Object.entries(mm.per)) console.log(`  ${d} deck floor: rms ${e.rms.toFixed(2)}, mean ${e.bias.toFixed(2)}, worst ${e.worst.toFixed(2)} at x=${e.worstX.toFixed(0)}  (${e.n} handles; plan's breadth scaled by ${e.scale.toFixed(3)})`);
for (const p of marked) { const e = halfBreadth(p.x, p.z, form) - p.y; if (Math.abs(e) > 0.4) console.log(`    ${p.level} x ${p.x.toFixed(1)}: model ${halfBreadth(p.x, p.z, form).toFixed(2)}, marked ${p.y.toFixed(2)} (${e >= 0 ? '+' : ''}${e.toFixed(2)})`); }
console.log(`limits from the traced solid lines: rms ${lm.rms.toFixed(3)} m; passed by more than 0.3 m at ${Object.entries(lm.per).map(([d, e]) => `${d} ${e.broken}`).join(', ')} stations`);
console.log(`stern section: worst ${sternSectionMismatch(evidence, form).toFixed(2)} m`);
for (const r of checkAgainstRecords(form)) {
  console.log(`${r.ok ? 'ok  ' : 'MISS'} ${r.name.padEnd(38)} ${r.model.toFixed(r.unit === 'm' ? 2 : 0).padStart(8)} vs ${r.record.toFixed(r.unit === 'm' ? 2 : 0).padStart(8)} ${r.unit}  (allowed +-${r.allowed.toFixed(r.unit === 'm' ? 2 : 0)})`);
}
const h = hydrostatics(T, form);
console.log(`\nat load draft: Cb ${h.cb.toFixed(3)}  Cm ${h.cm.toFixed(3)}  Cp ${h.cp.toFixed(3)}  Cwp ${h.cwp.toFixed(3)}  KB ${h.kb.toFixed(2)} m`);
const atLimit = p.map((v, i) => (v <= lo[i] + 1e-9 || v >= hi[i] - 1e-9 ? i : -1)).filter((i) => i >= 0);
if (atLimit.length) console.log(`numbers resting on a search limit (index): ${atLimit.join(', ')}`);

const r3 = (v) => Math.round(v * 1000) / 1000;
const rows = (t) => '[' + t.map(([z, v]) => `[${r3(z)}, ${r3(v)}]`).join(', ') + ']';
console.log('\n--- for shipDef.js form ---');
console.log(`    entranceFrom: ${r3(form.entranceFrom)},`);
console.log(`    runFrom: ${r3(form.runFrom)},`);
console.log(`    entrance: ${rows(form.entrance)},`);
console.log(`    entranceB: ${rows(form.entranceB)},`);
console.log(`    runA: ${rows(form.runA)},`);
console.log(`    runB: ${rows(form.runB)},`);
