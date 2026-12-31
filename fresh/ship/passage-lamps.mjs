// Where the lamps of the finished first-class passages hang: on the centre line, each in the middle of a bay between
// two beams, evenly spaced along a passage, and as far as that allows opposite the cross passages.
//
// SISTER: a row of ceiling bowls along a first-class passage of Olympic, some 2.26 m apart (sale list of 1935, by way
// of crew/briefs/lights.md). SIMILAR: single lamps on the centre line at equal steps, Aquitania (RMG G10930).
// INFERRED: the step here, three bays of .914 = 2.74 m, for a lamp in the middle of a bay cannot stand at 2.26; and
// every place. No electrical arrangement of these decks is known to us.
//
// The runs give way to these lamps, not the lamps to the runs (crew/tools/runs-passages.mjs); so lamp-air.mjs is not asked.
//
//   lampsOf(d)      [{x, y, lane, along, under}]; `under`: it hangs from the case of a beam, for in a narrow
//                   athwart passage the beam runs along the very middle
//   lanesOf(d)      the passages: [{along: 'x' | 'y', u0, u1, at: [[v, a, b]..]}], the walls a and b at each v
import {above, deckHalf, inside, plan, stripsAt} from './plan.mjs';
import {CASE, over} from './overhead.mjs';
import {facing} from './steel.mjs';
import {passable} from './bare-steel.mjs';
import {panelledAt} from './passage-walls.mjs';

export const BAYS = 3, BROAD = 2.4, LEAST = .55;
const kept = new Map(), once = (k, f) => { if (!kept.has(k)) kept.set(k, f()); return kept.get(k); };
const open = (d, x, y) => stripsAt(d, x).length > 0 && Math.abs(y) < deckHalf(d, x) && panelledAt(d, x, y) && passable(d, x, y);
const well = (d, x, y) => plan.cuts.some(c => c.deck === above(d) && x > c.a - .15 && x < c.b + .15 && y > c.lo - .15 && y < c.hi + .15 && (c.outline.length < 5 || inside(c.outline, x, y)));
// The middle of the case of each beam, and the middles of the bays.
const casesOf = d => once('c' + d, () => [...new Set(over(d, -20, 290).beams.map(b => +(b.x + facing(b.x, above(d)) * .0445).toFixed(3)))].sort((a, b) => a - b).filter((v, i, l) => !i || v - l[i - 1] > .2));
export const baysOf = d => once('b' + d, () => { const C = casesOf(d); return C.slice(1).flatMap((v, i) => v - C[i] < 1.7 ? [(v + C[i]) / 2] : []); });

// The stretches of passage on a line across: [[a, b]..].
function across(d, along, v, lo, hi) {
  const at = u => along === 'x' ? open(d, v, u) : open(d, u, v), out = []; let from = null;
  const edge = (a, b) => { for (let i = 0; i < 8; i++) { const m = (a + b) / 2; if (at(m) === at(a)) a = m; else b = m; } return (a + b) / 2; };
  for (let u = lo; u <= hi; u += .1) { const is = at(u); if (is && from === null) from = u > lo ? edge(u - .1, u) : u; if (!is && from !== null) { out.push([from, edge(u - .1, u)]); from = null; } } return out;
}
export const lanesOf = d => once('l' + d, () => {
  const lanes = [], X = baysOf(d);
  const gather = (along, V, step, lo, hi) => {
    let live = []; for (const v of V) {
      const all = across(d, along, v, lo, hi), S = all.filter(([a, b]) => b - a < BROAD && b - a > LEAST);
      for (const s of S) { const was = live.find(l => { const [w, a, b] = l.at.at(-1); return v - w < step * 1.6 && Math.abs(a - s[0]) < .5 && Math.abs(b - s[1]) < .5 && Math.min(b, s[1]) - Math.max(a, s[0]) > .4; }) ?? live.find(l => { const [w, a, b] = l.at.at(-1); return v - w < step * 4.5 && Math.abs(a - s[0]) < .15 && Math.abs(b - s[1]) < .15; });
        if (!was) { const l = {along, at: [[v, ...s]], cross: []}; lanes.push(l); live.push(l); continue; }
        // The bays between, where a side passage opens and the way across is longer: the walls go on as before and after.
        const [w, a, b] = was.at.at(-1); for (const u of V) if (u > w + .01 && u < v - .01) { was.at.push([u, (a + s[0]) / 2, (b + s[1]) / 2]); was.cross.push(u); } if (was.at.at(-1)[0] < v) was.at.push([v, ...s]); }
      live = live.filter(l => v - l.at.at(-1)[0] < step * 4.5); } };
  gather('x', X, .95, -14, 14);
  gather('y', Array.from({length: 113}, (_, i) => -14 + i * .25), .26, Math.max(-5, X[0] ?? 0), X.at(-1) ?? 0);
  return lanes.map(l => ({...l, u0: l.at[0][0], u1: l.at.at(-1)[0]}));
});
export const lampsOf = d => once('p' + d, () => {
  if (d === 'boat' || !baysOf(d).length) return []; const out = [], L = lanesOf(d), C = casesOf(d), fore = L.filter(l => l.along === 'x' && l.at.length > 1), taken = (x, y, r) => out.some(q => Math.hypot(q.x - x, q.y - y) < r);
  for (const l of fore) {
    const n = l.at.length, good = l.at.map(([x, a, b]) => !well(d, x, (a + b) / 2)); let best = null;
    // Of the three ways to begin, that which meets most cross passages and leaves both ends alike.
    for (let k = 0; k < Math.min(BAYS, n); k++) { const I = []; for (let i = k; i < n; i += BAYS) I.push(i); const hit = I.filter(i => l.cross.some(u => Math.abs(u - l.at[i][0]) < .1)).length, ends = Math.abs(k - (n - 1 - I.at(-1))), cost = ends * .6 - hit - I.filter(i => good[i]).length * .5; if (!best || cost < best.cost) best = {I, cost}; }
    // Its line is that of the whole passage, not of each bay: a door case or a pier does not push a lamp aside.
    for (const i of best.I) if (good[i]) { const [x, a, b] = l.at[i]; if (!taken(x, (a + b) / 2, 1.5)) out.push({x, y: (a + b) / 2, lane: L.indexOf(l), along: 'x', i}); }
  }
  // Athwart: longer than a man's two paces past the lamp of the fore-and-aft passage. Shorter ones are lit from there.
  for (const l of L.filter(l => l.along === 'y' && l.u1 - l.u0 > 2.3)) {
    const a = l.at.reduce((s, q) => s + q[1], 0) / l.at.length, b = l.at.reduce((s, q) => s + q[2], 0) / l.at.length, m = (a + b) / 2, bay = baysOf(d).reduce((p, x) => Math.abs(x - m) < Math.abs(p - m) ? x : p, 1e9), beam = C.reduce((p, x) => Math.abs(x - m) < Math.abs(p - m) ? x : p, 1e9), free = !C.some(c => Math.abs(c - m) < .0445 + CASE + .14);
    const x = free ? m : Math.abs(bay - m) < .12 ? bay : beam, under = !free && Math.abs(bay - m) >= .12, long = l.u1 - l.u0, n = Math.max(1, Math.round(long / 2.74));
    if (under && Math.abs(beam - m) > .16) continue; // neither in the middle of the bay nor under the beam: told by the test
    for (let i = 0; i < n; i++) { const y = l.u0 + long * (i + .5) / n; if (!well(d, x, y) && !taken(x, y, 1.7)) out.push({x, y, lane: L.indexOf(l), along: 'y', under, i}); }
  }
  return out;
});
// Is that a place such a passage lights?
export const litAt = (d, x, y) => lanesOf(d).some(l => l.at.length > 1 && (l.along === 'x' ? x > l.u0 - .5 && x < l.u1 + .5 && l.at.some(([v, a, b]) => Math.abs(v - x) < .5 && y > a - .05 && y < b + .05) : y > l.u0 - .15 && y < l.u1 + .15 && l.at.some(([v, a, b]) => Math.abs(v - y) < .2 && x > a - .05 && x < b + .05)));
