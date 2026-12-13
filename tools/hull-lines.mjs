// Turns the hull lines traced on the rectified plans (tools/trace-hull-lines.py)
// into ship metres, using each plan's correction solved from the control marks
// (data/controls, read only), and writes data/evidence/hull-lines.json:
//
//   { deck: { solid: [[x, halfBreadth], ...], dashed: [[x, halfBreadth], ...] } }
//
// one row per half metre of ship, the mean of the port and starboard sides,
// each the median of the traced points in that half metre.
//
//   node tools/hull-lines.mjs TRACE_DIR        (TRACE_DIR holds tr_<deck>.json)

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tiedTargets } from '../src/ship/ties.js';
import { solvePlan } from '../src/ship/planSolve.js';

const dir = process.argv[2], DECKS = ['C', 'D', 'E', 'F', 'G'];
const here = (p) => new URL(p, import.meta.url);
const index = JSON.parse(readFileSync(here('../evidence/plans/index.json'), 'utf8'));
const K = index.pxPerM, X0 = index.x0, YT = index.yTop;
// The shared features take their place from the marks on the profile, if there are any yet.
const onProfile = existsSync(here('../data/controls/profile.json')) ? JSON.parse(readFileSync(here('../data/controls/profile.json'), 'utf8')) : null;
const median = (v) => { const s = [...v].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
const out = { what: 'The hull lines drawn on the 1911 deck plans, in ship metres: x forward of the AP, half-breadth from the centre line. solid is the outer outline; dashed is the line drawn inside it towards the ends. Traced by tools/trace-hull-lines.py on the rectified plans and placed by each plan\'s correction from the control marks (tools/hull-lines.mjs). Port and starboard are averaged; where only one side was traced that side is used.' };
for (const deck of DECKS) {
  const marks = JSON.parse(readFileSync(here(`../data/controls/${deck}.json`), 'utf8'));
  // (Without the plan's own hull line as a control: these traces are evidence
  // about the hull, so the plan must not be placed by the hull. See tools/hull-marks.mjs.)
  const targets = tiedTargets(deck, onProfile);
  for (const t of targets) if (t.hull) t.measure = true;
  const fit = solvePlan(targets, marks);
  const trace = JSON.parse(readFileSync(`${dir}/tr_${deck}.json`, 'utf8'));
  const bins = { solid: new Map(), dashed: new Map() };
  for (const side of ['port', 'starboard']) {
    for (const [u, vs, vd] of trace[side]) {
      for (const [kind, v] of [['solid', vs], ['dashed', vd]]) {
        if (v === null) continue;
        const [X, Y] = fit.map(X0 + u / K, YT - v / K), key = Math.round(X * 2) / 2;
        const b = bins[kind].get(key) ?? { port: [], starboard: [] };
        b[side].push(Math.abs(Y));
        bins[kind].set(key, b);
      }
    }
  }
  out[deck] = {};
  for (const kind of ['solid', 'dashed']) {
    out[deck][kind] = [...bins[kind].entries()].sort((a, b) => a[0] - b[0]).map(([x, b]) => {
      const sides = [b.port, b.starboard].filter((s) => s.length).map(median);
      return [x, Math.round((sides.reduce((p, q) => p + q, 0) / sides.length) * 100) / 100, sides.length === 2 ? Math.round(Math.abs(sides[0] - sides[1]) * 100) / 100 : null];
    });
  }
  console.log(deck, 'solid', out[deck].solid.length, 'dashed', out[deck].dashed.length);
}
writeFileSync(here('../data/evidence/hull-lines.json'), `${JSON.stringify(out)}\n`);
