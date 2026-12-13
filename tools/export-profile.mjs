import {rudder} from '../src/ship/rudder.js';
// Writes the model's side profile and plan outlines as plain polylines in
// metres, for laying over a drawing (see tools/overlay.py).
//
//   node tools/export-profile.mjs out.json

import { writeFileSync } from 'node:fs';
import { SHIP as S } from '../src/ship/shipDef.js';
import { halfBreadth, outerHalfBreadth, xAft, xFwd, deckZ, hullTop, X_STERN, X_BOW, PROFILE } from '../src/ship/hull.js';
import { solids, funnels, funnelProfile, bulkheadTop, casingLofts, casingTop, flats, flatZ, tankTopZ, doubleBottomExtent } from '../src/ship/structures.js';

const lines = []; // { name, color, points: [[x, z]] } in the side view
const plan = []; // { name, color, points: [[x, y]] } in the plan view
const top = (x) => hullTop(x);

// Outline of the hull in profile: sternpost and counter, then the top, then the stem.
const aft = [], fwd = [];
for (let z = 0; z <= top(X_STERN + 0.01); z += 0.1) aft.push([xAft(z), z]);
for (let z = top(X_BOW - 0.01); z >= 0; z -= 0.1) fwd.push([xFwd(z), z]);
const sheerLine = [];
for (let x = X_STERN; x <= X_BOW; x += 0.25) sheerLine.push([x, top(x)]);
lines.push({ name: 'hull outline', color: 'red', points: [...aft, ...sheerLine, ...fwd] });

for (const name of Object.keys(S.decks)) {
  if (name === 'tankTop') continue; // drawn below, as the double bottom's top
  const pts = [];
  for (let x = X_STERN; x <= X_BOW; x += 0.5) {
    const z = deckZ(name, x);
    if (x > xAft(z) && x < xFwd(z) && z <= top(x) + 1e-6) pts.push([x, z]);
  }
  lines.push({ name: `deck ${name}`, color: 'blue', points: pts });
}
lines.push({ name: 'rudder', color: 'magenta', points: [...rudder.outline, rudder.outline[0]] });
const ap = S.aperture, apPts = [];
for (let k = 0; k <= 72; k++) {
  const t = (k / 72) * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t), p = 2 / ap.power;
  apPts.push([
    (ap.x[0] + ap.x[1]) / 2 + ((ap.x[1] - ap.x[0]) / 2) * Math.sign(c) * Math.pow(Math.abs(c), p),
    (ap.z[0] + ap.z[1]) / 2 + ((ap.z[1] - ap.z[0]) / 2) * Math.sign(s) * Math.pow(Math.abs(s), p),
  ]);
}
lines.push({ name: 'aperture', color: 'magenta', points: apPts });
for (const pr of [S.appendages.centrePropeller, S.appendages.wingPropellers]) {
  lines.push({ name: 'propeller', color: 'green', points: [[pr.x, pr.z - pr.diameter / 2], [pr.x, pr.z + pr.diameter / 2]] });
}
lines.push({ name: 'load waterline', color: 'cyan', points: [[X_STERN - 5, S.draft], [X_BOW + 5, S.draft]] });
for (const b of S.bulkheads) lines.push({ name: `bulkhead ${b.id}`, color: 'orange', points: [[b.x, 0], [b.x, bulkheadTop(b)]] });

{
  const pts = [];
  for (let x = doubleBottomExtent.x0; x <= doubleBottomExtent.x1; x += 0.25) pts.push([x, tankTopZ(x, 0)]);
  lines.push({ name: 'tank top', color: 'cyan', points: pts });
}

for (const f of flats()) {
  const pts = [];
  for (let x = f.x0; x <= f.x1 + 1e-9; x += 0.5) pts.push([Math.min(x, f.x1), flatZ(f.deck, Math.min(x, f.x1))]);
  lines.push({ name: f.id, color: 'blue', points: pts });
}
{
  const t = S.firemensTunnel, at = (id) => S.bulkheads.find((b) => b.id === id).x;
  lines.push({ name: "firemen's tunnel roof", color: 'cyan', points: [[at(t.from), t.roof], [at(t.to), t.roof]] });
}

// Level 2: the through-deck structures, as their side elevations.
const kindColor = { hatch: 'green', stair: 'magenta', lift: 'purple' };
for (const s of solids().filter((k) => k.kind !== 'casing')) {
  lines.push({ name: s.id, color: s.class === 'crew' ? 'cyan' : kindColor[s.kind], points: [[s.x0, s.z0], [s.x1, s.z0], [s.x1, s.z1], [s.x0, s.z1], [s.x0, s.z0]] });
}
for (const c of S.structures.casings) {
  for (const { z0, z1, a, b } of casingLofts(c)) lines.push({ name: c.id, color: 'red', points: [[a.x0, z0], [a.x1, z0], [b.x1, z1], [b.x0, z1], [a.x0, z0]] });
}
for (const f of S.structures.flues) {
  const top = casingTop(S.structures.casings.find((k) => k.id === f.casing));
  lines.push({ name: 'flue', color: 'orange', points: [[f.trunk[0], top], [f.trunk[0], f.bottom], [f.trunk[1], f.bottom], [f.trunk[1], top]] });
  for (const leg of f.legs) lines.push({ name: 'flue', color: 'orange', points: leg });
}
for (const f of funnels()) {
  const p = funnelProfile(f);
  lines.push({ name: f.id, color: 'red', points: [...p, p[0]] });
}
{
  const m = S.structures.masts;
  for (const { id, x, from } of m.at) { const z0 = deckZ(from, x); lines.push({ name: id, color: 'green', points: [[x, z0], [x - (m.topZ - z0) * m.rake, m.topZ]] }); }
}

// Plan: the hull's half-breadth along each deck, and at the rail.
const planAt = (name, zOf, color) => {
  const pts = [];
  for (let x = X_STERN; x <= X_BOW; x += 0.25) pts.push([x, halfBreadth(x, zOf(x))]);
  plan.push({ name, color, points: pts });
};
for (const name of ['E', 'D', 'C', 'B']) planAt(`deck ${name}`, (x) => deckZ(name, x), 'blue');
planAt('rail', (x) => top(x) - 0.01, 'red');
planAt('load waterline', () => S.draft, 'cyan');

// Sections: half-breadth against height at a few stations near the stern.
const sections = [];
for (const x of [-6, -3, 0.5, 5, 10, 20, 35, 55]) {
  const pts = [];
  for (let z = 0; z <= top(x); z += 0.1) pts.push([outerHalfBreadth(x, z), z]);
  sections.push({ x, points: pts });
}

writeFileSync(process.argv[2], JSON.stringify({ lines, plan, sections, PROFILE, X_STERN, X_BOW }));
console.log(`wrote ${process.argv[2]}`);
