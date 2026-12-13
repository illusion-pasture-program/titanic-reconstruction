// How wide each upright trunk is drawn on every deck plan that has it marked
// (data/controls), each plan under its own correction, and the median of
// those: the half-breadth the model gives the trunk. The centreline hatches,
// the boiler uptakes from E deck up, and the engine casing from D deck up.
//
//   node tools/trunk-breadths.mjs
//
// These pass straight up through the decks, so each is one size on every
// deck. The plans draw the half-breadth up to 0.25 m different from one deck
// to the next; the median is used so that one plan drawn or marked badly does
// not move the figure. The figures in src/ship/shipDef.js are set from this by
// hand, and a test holds them to it (tests/deckTies.test.js). Every plan is
// then brought to that size where it draws the trunk (planSolve.js, "Ties
// between the decks, in breadth").

import { readFileSync } from 'node:fs';
import { tiedTargets } from '../src/ship/ties.js';
import { solvePlan, boxIn } from '../src/ship/planSolve.js';

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
export const median = (v) => { const s = [...v].sort((a, b) => a - b), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const DECKS = ['boat', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'orlop', 'lowerOrlop', 'tankTop'];
// Which marks are which trunk, and the plans on which it stands upright.
const TRUNKS = [
  [/^No\. \d hatch$/, DECKS, (id) => id.replace(' hatch', '')],
  [/^uptake \d$/, ['E', 'D', 'C', 'B', 'A', 'boat'], (id) => id],
  [/^engine casing$/, ['D', 'C', 'B', 'A', 'boat'], (id) => id],
];

// { 'No. 6': { median, on: { C: 2.86, ... } }, 'uptake 1': ... }, half-breadths in metres.
export function trunkBreadths() {
  const profile = read('../data/controls/profile.json'), out = {};
  for (const d of DECKS) {
    // (Without the tie that brings each plan's trunks to the model's breadth:
    // this is where that breadth comes from, so it must be read off the plans
    // as they draw it.)
    const marks = read(`../data/controls/${d}.json`), targets = tiedTargets(d, profile);
    for (const t of targets) t.sized = false;
    const fit = solvePlan(targets, marks);
    for (const [id, m] of Object.entries(marks)) {
      const trunk = TRUNKS.find(([re, on]) => re.test(id) && on.includes(d));
      if (!trunk || !m?.img || m.absent) continue;
      // Each side wall at the mean of its two corners (as placed by hand, where they were).
      const b = boxIn(fit, m);
      ((out[trunk[2](id)] ??= { on: {} }).on)[d] = (b.y1 - b.y0) / 2;
    }
  }
  for (const h of Object.values(out)) h.median = median(Object.values(h.on));
  return out;
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('tools/trunk-breadths.mjs') && process.argv.includes('--json')) {
  // For tools/follow-marks.mjs: { id: median half-breadth, to the centimetre }.
  console.log(JSON.stringify(Object.fromEntries(Object.entries(trunkBreadths()).map(([id, h]) => [id, Math.round(h.median * 100) / 100]))));
} else if (process.argv[1]?.replace(/\\/g, '/').endsWith('tools/trunk-breadths.mjs')) {
  for (const [id, h] of Object.entries(trunkBreadths())) {
    const v = Object.values(h.on);
    console.log(`${id.padEnd(14)} median ${h.median.toFixed(2)}  mean ${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2)}  on ${Object.entries(h.on).map(([d, b]) => `${d} ${b.toFixed(2)}`).join(', ')}`);
  }
}
