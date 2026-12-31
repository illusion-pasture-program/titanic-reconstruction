// Pipes that ran through openings of ship/ways-plan.mjs, laid round them in the lists as they stand:
//   - the soil branch of the forward stewards' closet 6 on E, along under the step ladder `ash-1`: same length and fall;
//   - the two feeds of the second basin of C 142, across the shaft of the restaurant lift (#3328): they stay behind
//     the cabin's after wall, where they come from, and go through it at the basin, past the shaft;
//   - the wash-up sink of the starboard third-class pantry on F, which stood where Plate V has the ash place and its
//     shoot (#3548, #3595): it goes to the forward wall, to the place of the register and of its own drain. Its feeds
//     come from the risers under deck E and down that wall. The second waste branch goes: it ran through the ash place.
// The makers' own tools keep clear of plan.cuts, or mark what does not (`fails`); run this after them.
//
//   FRESH_RUNS=<copy of crew/runs> node fresh/crew/tools/runs-ways.mjs
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {isLive, writeFileSync} from './runs-lock.mjs';

const dir = process.env.FRESH_RUNS; if (!dir || isLive(join(dir, 'x.json'))) { console.error('Name a copy: FRESH_RUNS=<folder>'); process.exit(2); }
// Only the run named changes; the rest of the file stays letter for letter.
function change(name, id, how) {
  const file = join(dir, name), text = readFileSync(file, 'utf8'), all = JSON.parse(text), run = [all.plant, all.things, all.runs, all.entries].flatMap(l => l ?? []).find(r => r.id === id), before = JSON.stringify(run); if (!run) throw new Error('no ' + id);
  if (!how(run)) return console.log('already clear', id);
  const at = text.indexOf(before); if (at < 0) throw new Error(id + ' is not written as expected');
  writeFileSync(file, text.slice(0, at) + JSON.stringify(run) + text.slice(at + before.length)); console.log(id, JSON.stringify(run.path));
}
// Takes one entry out, with its comma and the end of its line.
function drop(name, id) {
  const file = join(dir, name), text = readFileSync(file, 'utf8'), run = JSON.parse(text).runs.find(r => r.id === id); if (!run) return console.log('already gone', id);
  const s = JSON.stringify(run), at = text.indexOf(s); if (at < 0) throw new Error(id + ' is not written as expected');
  const rest = text.slice(at + s.length), after = /^,\s*/.exec(rest), next = after ? text.slice(0, at) + rest.slice(after[0].length) : text.slice(0, at).replace(/,\s*$/, '') + rest;
  JSON.parse(next); writeFileSync(file, next); console.log('gone', id);
}
change('plumbing-waste.json', 'waste/E.e-forward-stewards-wc-6.wc-1', ({path: P}) => {
  const X = 185.686, i = P.findIndex(p => p[0] === 185.166); if (i < 0) return false;
  const end = P.findIndex((p, n) => n > i + 2 && p[0] === X), a = P[i - 1], b = P[end], L = Math.abs(X - a[0]) + Math.abs(b[1] - a[1]);
  P.splice(i, end - i, [X, a[1], Math.round((a[2] - (a[2] - b[2]) * Math.abs(X - a[0]) / L) * 1e4) / 1e4]); return true;
});
// The feed of basin 8 of the restaurant's galley leaves the cold one of these two.
change('plumbing-fresh.json', 'fresh/cold/to/B/b-restaurant-galley/wash-8', run => { if (run.path[0][0] !== 83.987) return false; run.path[0][0] = 83.733; return true; });
for (const [sort, x] of [['cold', 83.733], ['hot', 83.762]]) change('plumbing-fresh.json', `fresh/${sort}/to/C/cabin-c-142/wash-2`, run => {
  const P = run.path, end = P.at(-1), first = P[0]; if (!P.some(p => p[1] > 5.8 && p[1] < 6.75 && p[0] > 83.84)) return false;
  const y = end[1], z = P.at(-2)[2]; run.path = [first, ...(first[0] === x ? [] : [[x, first[1], first[2]]]), [x, y, z], [end[0], y, z], end];
  if (run.fails) { run.fails = run.fails.filter(f => f !== 'cut'); if (!run.fails.length) delete run.fails; } return true;
});
// The wash-up sink of the starboard pantry on F. X and Y of its two feeds behind it; under the beams of E, whose foot is at 13.30.
const SINK = 'galley/f-sinks-s', AT = [117.309, -12.924, 11.063], W = 117.64, UP = 11.564, FEED = {drink: {y: -12.894, z: 13.13, from: 116.259, turn: -11.7}, hot: {y: -12.954, z: 13.23, from: 116.332, turn: -11.6}};
change('galleys.json', SINK, e => { if (e.at[0] === AT[0]) return false; Object.assign(e, {kind: 'wash-up sink', at: AT, size: [.7, 1.5, .9], evidence: 'Shipbuilder 1911, Plate V: the corner by the side is the ash place; the sink of the plan data at the forward wall. Paul Lee, annotated F deck plan (modern)'}); return true; });
drop('galley-branches.json', 'waste/plant/waste/f-sinks-s'); drop('galley-branches.json', SINK); // its waste is the register's own: waste/F.f-third-class-pantry-starboard.sink-4
change('plumbing-fresh.json', 'fresh/hot/galley-24/low', run => { const e = run.path.at(-1), z = FEED.hot.z; if (e[2] === z) return false; const less = z - e[2]; e[2] = z; run.seen = run.seen.map(([a, b]) => [a, Math.round((b - less) * 1e3) / 1e3]); return true; }); // it fed the sink alone
for (const [sort, f] of Object.entries(FEED)) change('plumbing-fresh.json', `fresh/${sort}/to/${SINK}`, run => {
  if (run.path.at(-1)[0] === W) return false;
  run.path = [[f.from, -11.6, f.z], ...(f.turn === -11.6 ? [] : [[f.from, f.turn, f.z]]), [W, f.turn, f.z], [W, f.y, f.z], [W, f.y, UP]];
  run.seen = [[0, Math.round(run.path.slice(1).reduce((s, q, i) => s + Math.hypot(...q.map((v, k) => v - run.path[i][k])), 0) * 1e3) / 1e3]];
  run.fails = run.fails?.filter(v => v !== 'cut'); if (!run.fails?.length) delete run.fails; return true;
});
const TAPS = {dw: [W, FEED.drink.y, UP], fh: [W, FEED.hot.y, UP]};
change('plumbing-fresh.json', 'fresh/tap/' + SINK, e => { if (e.at[0] === W) return false; e.at = TAPS.dw; e.joints = TAPS; delete e.fails; return true; });
change('plumbing-waste.json', 'F/f-third-class-pantry-starboard/sink-4', e => { if (e.joints.tap[0] === W) return false; e.joints.tap = TAPS.dw; e.note = `The same fitting as ${SINK} of the galleys, in its place of the register.`; return true; });
