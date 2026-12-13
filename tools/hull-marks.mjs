// Turns the hull marks made by hand in the control-point tool into ship
// metres and writes data/evidence/hull-marks.json. The marks themselves
// (data/controls) are only read.
//
//   node tools/hull-marks.mjs
//
// What is taken:
//   - from each deck plan, the handles of its hull lines that were put on the
//     drawn line by hand (`placed`): [x, half-breadth], under that plan's own
//     correction. A handle still where it was laid, on the model's line, says
//     nothing and is left out.
//   - from the NARA profile, the outline of the bow and of the stern (placed
//     handles only, in the order marked) and the deck lines lettered at each
//     end: [x, height above the keel], under the profile's correction.

import { readFileSync, writeFileSync } from 'node:fs';
import { controlTargets } from '../src/ship/controls.js';
import { tiedTargets } from '../src/ship/ties.js';
import { solvePlan } from '../src/ship/planSolve.js';

const here = (p) => new URL(p, import.meta.url);
const read = (d) => JSON.parse(readFileSync(here(`../data/controls/${d}.json`), 'utf8'));
const r2 = (v) => Math.round(v * 100) / 100;
const profile = read('profile');
const out = {
  what: 'The hull as marked by hand in the control-point tool (data/controls), in ship metres. plans: for each deck plan, the handles of its hull lines that were put on the drawn line, as [x forward of the AP, half-breadth], the dashed line being the hull at that deck\'s floor. profile: the outline of each end of the hull on the NARA profile as [x, height above the keel] in the order marked, and the deck lines lettered there. Each drawing\'s own correction from its control marks has been applied. Written by tools/hull-marks.mjs: re-run it, do not edit by hand.',
  plans: {}, profile: { bow: { decks: {} }, stern: { decks: {} } },
};
for (const d of ['B', 'C', 'D', 'E', 'F', 'G', 'orlop', 'lowerOrlop', 'tankTop']) {
  // The plan's correction WITHOUT its hull line. In the tool a deck plan's
  // dashed hull line holds the plan's breadth to the hull's; here the same
  // handles are the evidence the hull is compared with, so the plan must be
  // placed by everything else and by nothing that knows the hull.
  const targets = tiedTargets(d, profile);
  for (const t of targets) if (t.hull) t.measure = true;
  const marks = read(d), fit = solvePlan(targets, marks);
  for (const kind of ['dashed', 'solid']) {
    const m = marks[`hull, ${kind} line`];
    if (!m?.img) continue;
    const pts = m.img.map(([x, y], i) => (m.placed?.[i] ? fit.map(x, y).map(r2) : null)).filter(Boolean);
    if (pts.length) (out.plans[d] ??= {})[kind] = pts;
  }
}
const targets = controlTargets('profile'), fit = solvePlan(targets, profile);
for (const t of targets) {
  const end = { Bow: 'bow', Stern: 'stern' }[t.group], m = profile[t.id];
  if (!end || !m?.img) continue;
  const pts = m.img.map(([x, y]) => fit.map(x, y).map(r2));
  if (t.type === 'path') out.profile[end].outline = pts.filter((_, i) => m.placed?.[i]);
  else out.profile[end].decks[t.id.split(' deck')[0]] = pts;
}
writeFileSync(here('../data/evidence/hull-marks.json'), `${JSON.stringify(out, null, 1)}\n`);
for (const [d, k] of Object.entries(out.plans)) console.log(`${d}: ${Object.entries(k).map(([kind, p]) => `${kind} ${p.length} handles`).join(', ')}`);
for (const end of ['bow', 'stern']) console.log(`${end}: outline ${out.profile[end].outline?.length ?? 0} handles, decks ${Object.keys(out.profile[end].decks).join(', ')}`);
