// Every run and all the steel of the ship as the router of the cables knows them
// (electrical-route.mjs), with the lists it does not lay itself: for signs-fit.mjs, so that no lit
// sign hangs through a pipe or a tray, drawn or not, and for signs-wires.mjs.
import * as W from './electrical-route.mjs';
import {entries} from '../../ship/networks.mjs';

export const all = entries().filter(e => !e.id.startsWith('el/signs/'));
const there = new Set(W.others.map(e => e.id)); export const refused = []; let n = 0;
for (const e of all) if (!there.has(e.id)) {
  if (e.path) { try { W.layRun(W.work(e, 'electrical', () => {})); n++; } catch (x) { refused.push(`${e.id}: ${x.message}`); } }
  else if (Array.isArray(e.size) && e.size.length === 3 && /^(board|master|pull box)$/.test(e.what)) W.layBox(e.at.map((v, k) => v - e.size[k] / 2), e.at.map((v, k) => v + e.size[k] / 2), {id: e.id, by: e.by});
}
export const laidIn = n;
// What hangs on the walls by the lists: lamp boxes (`at` is the top; the joints lie along the wall)
// and bell boards with their cells (`at` is the middle of the glass, on the wall; sizes of props/bell-board.mjs).
export const cases = all.flatMap(e => {
  if (e.path || !e.at) return []; const [x, y, z] = e.at;
  if (e.what === 'box' && Array.isArray(e.size)) { const J = Object.values(e.joints ?? {}), far = k => Math.max(0, ...J.map(j => Math.abs(j[k] - e.at[k]))), [a, b] = far(0) > far(1) ? [e.size[1], e.size[0]] : e.size; return [{id: e.id, lo: [x - a / 2, y - b / 2, z - e.size[2]], hi: [x + a / 2, y + b / 2, z]}]; }
  if (/^signal\/bell\/board\//.test(e.id)) { const w = e.cols && e.cols !== 6 ? .046 + e.cols * .0557 + .012 : .392, n = [Math.round(Math.cos(e.turn)), Math.round(Math.sin(e.turn))], q = [0, 1].map(k => [Math.min(0, n[k] * .105) - Math.abs(n[1 - k]) * w, Math.max(0, n[k] * .105) + Math.abs(n[1 - k]) * w]); return [{id: e.id, lo: [x + q[0][0], y + q[1][0], z - .61], hi: [x + q[0][1], y + q[1][1], z + .22]}]; }
  return [];
});
// The runs and the steel in a box, by name; the reserved spaces of stairs and rooms are no matter here.
export const inTheWay = (lo, hi) => W.whatMeets(lo, hi).filter(t => !t.startsWith('space:'));
export {W};
