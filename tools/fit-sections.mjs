// Works out what the hull's formula (shipDef's `form`, fitted by
// tools/fit-hull.mjs) leaves over at each section of Harland & Wolff's body
// plan, and writes it as the table the hull adds back:
// src/ship/hullSections.js.
//
//   node tools/fit-sections.mjs      (after tools/body-plan.mjs and tools/fit-hull.mjs)
//
// For each station marked on the body plan (data/evidence/body-plan.json) and
// each half metre of height, the table holds the marked half-breadth minus
// the formula's. Rules:
//   - A section is read between its lowest and highest handle. Outside that
//     stretch its last difference is carried on, dying away over 2 m, so a
//     station marked over part of its height does not end in a step.
//   - Nothing in the lowest metre (the bottom is nearly flat there, and a
//     hair's breadth of height is metres of breadth): the correction runs
//     from nothing at half a metre up to its full value at 1 m.
//   - At each height the hull widens once from the stern and narrows once to
//     the stem: stations that break that by a pixel's worth are levelled.
//   - No handle is taken as wider than the documented beam.
//   - A difference under 5 cm, less than a pixel of the picture, is not one.
//   - Each station's column is smoothed a little up and down, to take out the
//     jitter of handles placed to the nearest pixel.

import { readFileSync, writeFileSync } from 'node:fs';
import { SHIP as S } from '../src/ship/shipDef.js';
import { formulaHalfBreadth, midshipHalfBreadth } from '../src/ship/hull.js';

const plan = JSON.parse(readFileSync(new URL('../data/evidence/body-plan.json', import.meta.url), 'utf8'));
const stations = Object.values(plan.stations).sort((a, b) => a.x - b.x);
const zs = Array.from({ length: 53 }, (_, k) => k * 0.5); // keel to 26 m
const HB = S.beam / 2;
// The marked half-breadth of a section at height z: where its line of handles
// crosses that height (the widest crossing), or null outside its stretch.
function marked(rows, z) {
  let y = null;
  for (let i = 1; i < rows.length; i++) {
    const [z0, y0] = rows[i - 1], [z1, y1] = rows[i];
    if ((z0 - z) * (z1 - z) <= 0 && z0 !== z1) y = Math.max(y ?? 0, y0 + ((y1 - y0) * (z - z0)) / (z1 - z0));
  }
  return y === null ? null : Math.min(y, HB);
}
const d = stations.map((s) => {
  const lo = Math.max(1, Math.min(...s.rows.map((r) => r[0]))), hi = Math.max(...s.rows.map((r) => r[0]));
  const diff = (z) => { const y = marked(s.rows, z); return y === null ? 0 : y - formulaHalfBreadth(s.x, z); };
  let col = zs.map((z) => {
    if (z < 1) return 0; // nothing in the lowest metre
    if (z >= lo && z <= hi) return diff(z);
    const edge = z < lo ? lo : hi;
    return diff(edge) * Math.exp(-Math.abs(z - edge) / 2);
  });
  col = col.map((v, k) => (zs[k] < 1 ? 0 : k === col.length - 1 ? v : (col[k - 1] + 2 * v + col[k + 1]) / 4));
  return col.map((v, k) => {
    const base = formulaHalfBreadth(s.x, zs[k]), w = Math.abs(v) < 0.05 ? 0 : v;
    return Math.round(Math.min(midshipHalfBreadth(zs[k]) - base, Math.max(-base, w)) * 100) / 100;
  });
});
const xs = stations.map((s) => s.x);
// Handles a pixel out on neighbouring stations must not put a ripple in the
// hull: at each height the half-breadth has to widen from the stern to the
// middle body and narrow from there to the stem, once. Where the marked
// values do not, neighbours that are out of order are levelled to their mean.
for (let k = 0; k < zs.length; k++) {
  const base = stations.map((s) => formulaHalfBreadth(s.x, zs[k])), T = base.map((b, i) => b + d[i][k]);
  const peak = T.indexOf(Math.max(...T));
  const level = (v) => { // make v never fall, by pooling neighbours that do
    const blocks = [];
    for (const x of v) { blocks.push([x, 1]); while (blocks.length > 1 && blocks.at(-2)[0] > blocks.at(-1)[0]) { const [b, m] = blocks.pop(), [a, n] = blocks.pop(); blocks.push([(a * n + b * m) / (n + m), n + m]); } }
    return blocks.flatMap(([x, n]) => Array(n).fill(x));
  };
  const left = level(T.slice(0, peak + 1)), right = level(T.slice(peak).reverse()).reverse();
  const fixed = [...left, ...right.slice(1)];
  for (let i = 0; i < T.length; i++) d[i][k] = Math.round((fixed[i] - base[i]) * 100) / 100;
}
writeFileSync(new URL('../src/ship/hullSections.js', import.meta.url), `// Written by tools/fit-sections.mjs: re-run it, do not edit by hand.
// What the hull's formula leaves over at each station of Harland & Wolff's
// body plan (data/evidence/body-plan.json): metres of half-breadth to add,
// d[station][height]. xs: metres forward of the AP; zs: metres above the keel.
export const SECTIONS = {
  xs: ${JSON.stringify(xs)},
  zs: ${JSON.stringify(zs)},
  d: [
${d.map((c) => `    ${JSON.stringify(c)},`).join('\n')}
  ],
};
`);
const all = d.flat(), big = Math.max(...all.map(Math.abs));
console.log(`${xs.length} stations by ${zs.length} heights; largest correction ${big.toFixed(2)} m; mean size ${(all.reduce((a, v) => a + Math.abs(v), 0) / all.length).toFixed(3)} m`);
for (const [i, s] of stations.entries()) console.log(`  x ${s.x.toFixed(1).padStart(6)}: largest ${Math.max(...d[i].map(Math.abs)).toFixed(2)} m at z ${zs[d[i].map(Math.abs).indexOf(Math.max(...d[i].map(Math.abs)))]}`);
