// Turns the stairs found on the deck plans (data/evidence/stair-finds.json),
// as sorted by hand (data/evidence/stair-verdicts.json), into ship metres under
// each plan's own correction, and writes data/evidence/connections.json.
//
//   node tools/connections.mjs
//
// A stair drawn on several plans is one connection: it joins the lowest and
// the highest deck it is drawn on, and its place is the mean of where the
// plans have it. The numbers in src/ship/shipDef.js are set from this file by
// hand, and a test holds them to it (tests/connections.test.js).

import { readFileSync, writeFileSync } from 'node:fs';
import { tiedTargets } from '../src/ship/ties.js';
import { solvePlan } from '../src/ship/planSolve.js';

const here = (p) => new URL(p, import.meta.url);
const read = (p) => JSON.parse(readFileSync(here(p), 'utf8'));
const r2 = (v) => Math.round(v * 100) / 100;
export const DECK_ORDER = ['tankTop', 'lower orlop', 'orlop', 'G', 'F', 'E', 'D', 'C', 'B', 'A', 'boat'];
const LEVEL = { lowerOrlop: 'lower orlop' };

const finds = read('../data/evidence/stair-finds.json').finds, verdicts = read('../data/evidence/stair-verdicts.json');
const profile = read('../data/controls/profile.json');
// Each find's box in ship metres: its four corners through the plan's correction.
const fits = {}, at = {};
for (const [plan, list] of Object.entries(finds)) {
  let marks = null;
  try { marks = read(`../data/controls/${plan}.json`); } catch { /* nothing marked on this plan */ }
  const fit = marks ? solvePlan(tiedTargets(plan, profile), marks) : null;
  fits[plan] = !!fit;
  for (const f of list) {
    const c = [[f.x0, f.y0], [f.x0, f.y1], [f.x1, f.y0], [f.x1, f.y1]].map(([x, y]) => (fit ? fit.map(x, y) : [x, y]));
    const xs = c.map((p) => p[0]), ys = c.map((p) => p[1]);
    at[f.id] = { deck: LEVEL[plan] ?? plan, box: [(xs[0] + xs[1]) / 2, (xs[2] + xs[3]) / 2, (ys[0] + ys[2]) / 2, (ys[1] + ys[3]) / 2], asDrawn: [f.x0, f.x1, f.y0, f.y1], treads: f.treads };
  }
}
function connection(ids) {
  // On each plan, the box round every flight found there; then the mean of the plans.
  const per = {};
  for (const id of ids) {
    if (!at[id]) throw new Error(`no find called ${id}`);
    const { deck, box } = at[id], p = per[deck];
    per[deck] = p ? [Math.min(p[0], box[0]), Math.max(p[1], box[1]), Math.min(p[2], box[2]), Math.max(p[3], box[3])] : [...box];
  }
  const decks = Object.keys(per).sort((a, b) => DECK_ORDER.indexOf(a) - DECK_ORDER.indexOf(b)), n = decks.length;
  const mean = (k) => decks.reduce((s, d) => s + per[d][k], 0) / n;
  const cx = decks.map((d) => (per[d][0] + per[d][1]) / 2), cy = decks.map((d) => (per[d][2] + per[d][3]) / 2);
  return {
    from: decks[0], to: decks[n - 1], x: [r2(mean(0)), r2(mean(1))], y: [r2(mean(2)), r2(mean(3))],
    // How far apart the plans have it, fore and aft and across.
    spread: [r2(Math.max(...cx) - Math.min(...cx)), r2(Math.max(...cy) - Math.min(...cy))],
    treads: at[ids[0]].treads, drawnOn: Object.fromEntries(decks.map((d) => [d, per[d].map(r2)])),
  };
}
const out = {
  what: 'The stairs and ladders found on the deck plans, in ship metres under each plan\'s own correction (the control marks in data/controls). known: the finds that are a stair the model already had, for checking it. connections: stairs and ladders it did not have: from and to are the lowest and highest deck the stair is drawn on, x and y the box round its treads (metres forward of the AP, metres to port), spread how far apart the plans have its middle [along, across], drawnOn its box on each plan. unsure: drawn on one plan only or not clearly a stair. corrected: whether each plan has control marks to straighten it by. Written by tools/connections.mjs from data/evidence/stair-finds.json and stair-verdicts.json: re-run it, do not edit by hand.',
  corrected: fits, known: {}, connections: {}, unsure: {},
};
for (const [id, ids] of Object.entries(verdicts.known)) out.known[id] = connection(ids);
for (const [id, ids] of Object.entries(verdicts.connections)) out.connections[id] = connection(ids);
for (const [id, note] of Object.entries(verdicts.unsure)) out.unsure[id] = { ...connection([id]), asDrawn: at[id].asDrawn, note };
writeFileSync(here('../data/evidence/connections.json'), `${JSON.stringify(out, null, 1)}\n`);
const row = ([id, c]) => `${id.padEnd(58)} ${c.from.padEnd(6)}-> ${c.to.padEnd(5)} x ${c.x.join(' to ').padEnd(16)} y ${c.y.join(' to ').padEnd(15)} spread ${c.spread.join(', ')}`;
console.log('corrected', JSON.stringify(fits));
console.log('\nknown\n' + Object.entries(out.known).map(row).join('\n'));
console.log('\nconnections\n' + Object.entries(out.connections).map(row).join('\n'));
console.log('\nunsure\n' + Object.entries(out.unsure).map(row).join('\n'));
