// Turns the sections marked on Harland & Wolff's body plan in the
// control-point tool (data/controls/bodyPlan.json, only read) into
// data/evidence/body-plan.json, and prints them against the model hull.
//
//   node tools/body-plan.mjs
//
// The marks are rows of handles, one row a station, running from the keel up
// the section to the deck at the ship's side. Some rows were laid by a
// tracing program and
// left as they were; the rest were put on the drawn lines by hand. Only
// handles that are on the drawn line (`placed`) are taken.
//
// The body plan is placed by its own ruled grid (see its entry in
// data/evidence/plan-registration.json) and is not straightened further.
// There are 25 stations 850/24 ft apart, No. 1 at the aft perpendicular and
// No. 25 at the forward one (Halpern, Appendix B), with half stations at the
// ends.

import { readFileSync, writeFileSync } from 'node:fs';
import { controlTargets } from '../src/ship/controls.js';
import { SHIP as S } from '../src/ship/shipDef.js';
import { offSection } from './outline-evidence.mjs';

const marks = JSON.parse(readFileSync(new URL('../data/controls/bodyPlan.json', import.meta.url), 'utf8'));
const r2 = (v) => Math.round(v * 100) / 100;
const out = {
  what: 'Sections of the hull from Harland & Wolff\'s body plan, as reproduced in S. Halpern, "A Matter of Stability and Trim", Appendix B: for each station, [height above the keel, half-breadth] in metres, moulded, in order from the keel up to the deck at the side. Stations are 850/24 ft apart, No. 1 at the aft perpendicular. From the handles marked in the control-point tool (data/controls/bodyPlan.json): `by` says whether a station\'s were put there by hand or left as a tracing program laid them. One pixel of the picture is 0.07 m, so a handle is good to 0.1 m at best. The plan may be the 1926 redrawing for Olympic, which the museum\'s inventory says changed the propeller and nothing else of the hull\'s form; that it is the same hull as Titanic\'s is taken on that word. Written by tools/body-plan.mjs: re-run it, do not edit by hand.',
  stations: {},
};
// The picture is a little out in breadth: along the middle body, where the
// ship's side stands upright at the documented half-breadth of 46 ft, the
// handles sit about a pixel outside it. As with the deck plans, the drawing
// gives the shape and the documented beam gives the size: each half of the
// plan (the after sections to the left, the forward ones to the right) is
// scaled so that its middle-body sides come to 46 ft.
const HB = S.beam / 2, scale = {};
for (const [half, names] of [['aft', [9, 10, 11, 12]], ['fwd', [14, 15, 16]]]) {
  const v = names.flatMap((n) => { const m = marks[`station ${n}`]; return m?.img ? m.img.filter((p, i) => m.placed?.[i] && p[1] > 5 && p[1] < 20).map((p) => Math.abs(p[0])) : []; });
  scale[half] = v.length ? HB / (v.reduce((a, b) => a + b, 0) / v.length) : 1;
}
out.scale = { aft: Math.round(scale.aft * 1e4) / 1e4, fwd: Math.round(scale.fwd * 1e4) / 1e4, what: 'What each half\'s breadths were multiplied by, to put the middle-body sides on the documented half-breadth' };
for (const t of controlTargets('bodyPlan')) {
  const m = marks[t.id];
  if (!m?.img) continue;
  const k = scale[t.station < 13 ? 'aft' : 'fwd'];
  const rows = m.img.filter((_, i) => m.placed?.[i]).map(([y, z]) => [r2(Math.max(0, z)), r2(Math.min(HB, Math.abs(y) * k))]);
  if (rows.length >= 3) out.stations[String(t.station)] = { x: r2(t.x[0]), by: m.by === 'trace' ? 'trace' : 'hand', rows };
}
writeFileSync(new URL('../data/evidence/body-plan.json', import.meta.url), `${JSON.stringify(out)}\n`);
console.log(`breadths scaled by ${out.scale.aft} (after half) and ${out.scale.fwd} (forward half)`);

console.log('station      x   handles  by      handle to model section (m): rms   mean   worst   (+ is outside the model)');
let n = 0, sum = 0;
for (const [name, s] of Object.entries(out.stations)) {
  const d = s.rows.map((r) => offSection(s.x, r));
  const worst = d.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a), 0);
  n += d.length; sum += d.reduce((a, v) => a + v * v, 0);
  console.log(`${name.padStart(7)} ${s.x.toFixed(1).padStart(6)} ${String(s.rows.length).padStart(7)}    ${s.by.padEnd(6)} ${Math.sqrt(d.reduce((a, v) => a + v * v, 0) / d.length).toFixed(2).padStart(28)} ${(d.reduce((a, v) => a + v, 0) / d.length).toFixed(2).padStart(6)} ${worst.toFixed(2).padStart(7)}`);
}
console.log(`all: ${n} handles at ${Object.keys(out.stations).length} stations, rms ${Math.sqrt(sum / n).toFixed(3)} m`);
