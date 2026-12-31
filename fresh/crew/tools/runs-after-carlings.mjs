// Runs that were led round the carlings of 26 December (hull-runs.mjs: one along each side of every stair and lift opening)
// by a program that asked only for the steel, laid again so that they also lie on something and touch no beam.
//
//   FRESH_RUNS=<folder with a copy> node fresh/crew/tools/runs-after-carlings.mjs
//
// Writes only to a copy; a second call changes nothing. No drawing shows these ways: all stay `inferred`.
//   fresh/cold/soil-S80                         stood against the back of beam 40F in the working passage of E; back in the
//                                               middle of its bay, over the carlings and under the plate as its three neighbours are
//   el/signs/d/lift-first                       hung .06 m under the ceiling of the reception room from the staircase on, and went
//                                               through the lamp at 157.73, -3.40; now round lamp and columns, close under the ceiling
//   el/signs/d/turn-second-smoking-room-42-p2   hung in the opening of the after second-class stairs; now along the under side of
//                                               the carling beside it, 8 m shorter and no longer through the plate of C
// The pneumatic tubes, moved by the same program, have their own line: ship/purser-tube.mjs, crew/tools/purser-tube.mjs.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {writeFileSync} from './runs-lock.mjs';
import {holes} from './runs-finish.mjs';

const DIR = process.env.FRESH_RUNS; if (!DIR || resolve(DIR).toLowerCase() === resolve('fresh/crew/runs').toLowerCase()) { console.error('Name a copy of crew/runs in FRESH_RUNS'); process.exit(2); }
// Of each run the stretch from corner a to corner b, both kept, gets the corners between; `up`: what lies after b goes up by that.
const WAYS = {
  'plumbing-fresh': {'fresh/cold/soil-S80': {whole: [[165.622, 4.885, 16.255], [165.622, 4.885, 16.776], [165.622, 13.682, 16.776], [165.622, 13.682, 16.355], [166.758, 13.682, 16.373], [166.758, 13.682, 19.833], [166.758, 9.37, 19.833], [166.758, 9.37, 20.0812]]}},
  'signs-wires': {
    'el/signs/d/lift-first': {a: [156.5, -3.44, 19.5445], b: [161.9, -3.44, 19.5595], up: .06, tall: {from: [168.4, -1.84], high: .3}, end: [168.298, .1077, 19.728], under: [167.9, 168.2, 19.725],
      // From the carling on all of it had been let down by .06, with a drop at the lamp. `under`: between those x no higher, for the carling across the end of the opening.
      by: [[156.7, -3.44, 19.552], [157, -3.74, 19.556], [161.35, -3.74, 19.6165], [161.65, -3.44, 19.6158]]},
    'el/signs/d/turn-second-smoking-room-42-p2': {a: [34.76, 2.82, 19.6848], b: [40.8877, 1.9225, 19.854],
      by: [[34.9, 2.82, 19.683], [35.07, 2.99, 19.6986], [40.25, 2.99, 19.6288], [40.36, 2.99, 19.6273], [40.36, 2.99, 19.879], [40.36, 2.1, 19.879], [40.5375, 1.9225, 19.8765]]},
  },
};
const near = (p, q) => p.every((v, k) => Math.abs(v - q[k]) < .0015), same = (p, q) => p.length === q.length && p.every((v, i) => near(v, q[i])), r4 = v => +v.toFixed(4), told = [];
function mend(e, w) {
  if (w.whole) { if (same(e.path, w.whole)) return false; e.path = w.whole; } else {
    const i = e.path.findIndex(p => near(p, w.a)), j = e.path.findIndex(p => near(p, w.b)); if (i >= 0 && e.path[i + 1] && near(e.path[i + 1], w.by[0])) return false; if (i < 0 || j <= i) throw Error(`${e.id} lies otherwise now: look at it, and mend its line here`);
    e.path = [...e.path.slice(0, i + 1), ...w.by, ...e.path.slice(j).map(p => [p[0], p[1], r4(p[2] + (w.up ?? 0))])];
    if (w.under) for (const p of e.path) if (p[0] > w.under[0] && p[0] < w.under[1]) p[2] = Math.min(p[2], w.under[2]);
    if (w.end) { while (Math.hypot(e.path.at(-1)[0] - w.end[0], e.path.at(-1)[1] - w.end[1]) < .002) e.path.pop(); e.path.push(w.end); }
    // The casing goes by the number of the leg: all of it is cased as before, and no leg lies on oak any more.
    e.cased = e.path.slice(1).map((_, k) => k); delete e.clad; delete e.tall; if (w.tall) { const k = e.path.findIndex(p => Math.hypot(p[0] - w.tall.from[0], p[1] - w.tall.from[1]) < .002); if (k < 0) throw Error(`${e.id}: no corner at ${w.tall.from}`); e.tall = {[k]: w.tall.high}; }
  }
  delete e.was; holes([e]); if (!e.through?.length) delete e.through; told.push(e.id); return true;
}
for (const [f, W] of Object.entries(WAYS)) {
  const at = resolve(DIR, f + '.json'), text = readFileSync(at, 'utf8'), left = new Set(Object.keys(W)); let n = 0, out;
  if (f === 'signs-wires') { const J = JSON.parse(text); for (const e of J.entries) if (W[e.id]) { left.delete(e.id); if (mend(e, W[e.id])) n++; } out = JSON.stringify(J, null, 1) + /\s*$/.exec(text)[0]; }
  else out = text.split('\n').map(line => { const m = /^(\s*)(\{.*\})(,?\s*)$/.exec(line), id = m && /"id":\s*"([^"]+)"/.exec(m[2])?.[1]; if (!W[id]) return line; const e = JSON.parse(m[2]); left.delete(id); return mend(e, W[id]) ? (n++, m[1] + JSON.stringify(e) + m[3]) : line; }).join('\n');
  if (left.size) throw Error(`not in ${f}: ${[...left].join(', ')}`); if (n) writeFileSync(at, out);
}
console.log(told.length ? told.join('\n') : 'nothing to change');
