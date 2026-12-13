import {mx,mz} from './profile-registration.mjs';
// Turns the marks made in the control-point tool for the structures that run
// up through the decks into ship metres, and writes
// data/evidence/structure-marks.json. The marks (data/controls) are only read.
//
//   node tools/structure-marks.mjs
//
// What is taken, each under its own drawing's correction:
//   breaks    the ends of the poop, the bridge deck and the forecastle, on the
//             B deck plan (at the ship's side) and on the NARA profile
//   funnels   each funnel's foot on the profile: its after and forward edges
//             and the height of the joint with its casing
//   flues     each flue's outline on the profile, as the handles put round it
//             (down one edge and back up the other), and each trunk's sides
//             and the height the flues join it at
//   casings   the opening each casing has on E, F and G decks, where its walls
//             slope: after wall, forward wall, half-breadth
// The numbers in src/ship/shipDef.js are set from this file by hand, and a
// test holds them to it (tests/structures.test.js).

import { readFileSync, writeFileSync } from 'node:fs';
import { SHIP as S } from '../src/ship/shipDef.js';
import { tiedTargets } from '../src/ship/ties.js';
import { solvePlan, boxIn } from '../src/ship/planSolve.js';
import { bulkhead, bulkheadX, levelZ } from '../src/ship/structures.js';

const here = (p) => new URL(p, import.meta.url);
const read = (d) => JSON.parse(readFileSync(here(`../data/controls/${d}.json`), 'utf8'));
const r2 = (v) => Math.round(v * 100) / 100;
const profile = read('profile');
// A drawing's marks in ship metres: id -> [[X, Y], ...] (placed handles only, for a row of handles).
function placed(d) {
  const marks = read(d), fit = solvePlan(tiedTargets(d, profile), marks), out = {};
  for (const [id, m] of Object.entries(marks)) {
    if (!m?.img) continue;
    if (d==='profile' && id.startsWith('flue')) {
      out[id]=m.scan.filter((_,i)=>!m.placed||m.placed[i]).map(([u,v])=>[r2(mx(u)),r2(mz(u,v))]);
      continue;
    }
    out[id] = m.img.filter((_, i) => !m.placed || m.placed[i]).map(([x, y]) => (fit ? fit.map(x, y) : [x, y]).map(r2));
  }
  return out;
}
const span = (pts, k) => [r2(Math.min(...pts.map((p) => p[k]))), r2(Math.max(...pts.map((p) => p[k])))];
const mean = (v) => r2(v.reduce((a, b) => a + b, 0) / v.length);
const BREAKS = ['poop, forward end', 'bridge deck, after end', 'bridge deck, forward end', 'forecastle, after end'];
const out = {
  what: 'The structures that run up through the decks, as marked by hand in the control-point tool (data/controls), in ship metres under each drawing\'s own correction. breaks: where the poop ends, the bridge deck begins and ends, and the forecastle begins, metres forward of the AP, on the B deck plan (at the ship\'s side) and on the NARA profile. funnels: each funnel\'s foot on the profile, x: [after edge, forward edge], z: the joint with its casing. flues: per boiler uptake, each leg\'s outline as [x, z] in the order marked, the trunk\'s two sides and the height its marked box starts at. casings: per deck, each opening as [after wall, forward wall, half-breadth], its walls taken from that plan\'s own bulkheads either side (moved by what those bulkheads are out from their documented places, and put on a bulkhead where within 0.2 m of one); casingsAsMarked: the same before that. Written by tools/structure-marks.mjs: re-run it, do not edit by hand.',
  breaks: { B: {}, profile: {} }, funnels: {}, flues: {}, casings: {},
};
const P = placed('profile'), B = placed('B');
for (const id of BREAKS) {
  if (B[id]) out.breaks.B[id] = mean(B[id].map((p) => p[0]));
  if (P[id]) out.breaks.profile[id] = mean(P[id].map((p) => p[0]));
}
for (const n of [1, 2, 3, 4]) if (P[`funnel ${n}`]) out.funnels[`funnel ${n}`] = { x: span(P[`funnel ${n}`], 0), z: span(P[`funnel ${n}`], 1)[0] };
for (const fl of S.structures.flues) {
  const legs = fl.legs.map((_, k) => P[`flue, ${fl.casing}, leg ${k + 1}`] ?? null), trunk = P[`flue trunk, ${fl.casing}`];
  out.flues[fl.casing] = { legs, trunk: trunk ? span(trunk, 0) : null, bottom: trunk ? span(trunk, 1)[0] : null };
}
// A casing's opening is drawn in a room between two bulkheads, and a deck
// plan does not always have its bulkheads where they are documented even
// after it is straightened (on the F plan L, G, F and E are left 0.3 to 0.8 m
// out, some one way and some the other: draughting, which the solver rightly
// declines to bend the plan round). So each wall is taken from the plan's own
// bulkheads either side of it: it is moved by what those bulkheads are out,
// in proportion between them. A wall that then falls within 0.2 m of a
// bulkhead is the bulkhead, and is given its documented place.
out.casingsAsMarked = {};
for (const d of ['E', 'F', 'G']) {
  const marks = read(d), targets = tiedTargets(d, profile), fit = solvePlan(targets, marks), M = placed(d);
  const out0 = targets.filter((t) => t.id.startsWith('bulkhead ') && marks[t.id]?.img).map((t) => [t.x, marks[t.id].img.reduce((s, [x, y]) => s + fit.map(x, y)[0] - t.x, 0) / marks[t.id].img.length]).sort((a, b) => a[0] - b[0]);
  const off = (x) => {
    if (x <= out0[0][0]) return out0[0][1];
    for (let i = 1; i < out0.length; i++) if (x <= out0[i][0]) { const [a, b] = [out0[i - 1], out0[i]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); }
    return out0.at(-1)[1];
  };
  const wall = (x) => { const v = x - off(x), b = S.bulkheads.find((q) => Math.abs(q.x - v) < 0.2); return r2(b ? b.x : v); };
  out.casings[d] = {}; out.casingsAsMarked[d] = {};
  for (const t of targets.filter((q) => q.group?.startsWith('Casings where the walls slope'))) {
    if (!M[t.id]) continue;
    // (From its four corners where they were placed by hand: boxIn.)
    const b = boxIn(fit, marks[t.id]), a = r2(b.x0), f = r2(b.x1), hb = r2((b.y1 - b.y0) / 2);
    out.casingsAsMarked[d][t.id] = [a, f, hb];
    // A boiler uptake is two openings on these decks, one over each boiler
    // room, either side of the bulkhead it sits astride. Each stays in its
    // own room: 5 cm clear of that bulkhead where the plan draws it on it.
    let [wa, wf] = [wall(a), wall(f)];
    const c = S.structures.casings.find((k) => t.id.startsWith(`${k.id}, `) && k.straddles);
    if (c) {
      const bx = bulkheadX(bulkhead(c.straddles), levelZ(d, (a + f) / 2));
      if (t.id.endsWith('after opening')) wf = Math.min(wf, r2(bx - 0.05)); else wa = Math.max(wa, r2(bx + 0.05));
    }
    out.casings[d][t.id] = [wa, wf, hb];
  }
}
writeFileSync(here('../data/evidence/structure-marks.json'), `${JSON.stringify(out, null, 1)}\n`);
console.log('breaks', JSON.stringify(out.breaks));
console.log('funnels', JSON.stringify(out.funnels));
for (const [c, f] of Object.entries(out.flues)) { console.log(`flues ${c}: trunk ${JSON.stringify(f.trunk)} from ${f.bottom}`); f.legs.forEach((l) => console.log('        ' + JSON.stringify(l) + ',')); }
for (const [d, c] of Object.entries(out.casings)) console.log(`casings ${d}: ` + Object.entries(c).map(([id, v]) => `${id} ${JSON.stringify(v)}`).join('; '));
