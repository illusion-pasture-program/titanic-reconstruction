// The pipes, ducts, cables and fittings about the firemen's wash place and W.C.s on D, after their walls went to where
// Plate IV has them (ship/crew-fore-plan.mjs, walk-2 159), and the few that stood in the carlings of stair openings
// elsewhere (hull-runs.mjs, walk-2 164).
//
//   FRESH_RUNS=<folder with a copy> node fresh/crew/tools/runs-under-stairs.mjs [--dry]
//
// Writes only to a copy; a second call changes nothing. No drawing shows these ways: all stay `inferred`.
//   steam to the boilers in the galley on C, and their wastes: they went through the steps of the port stair, or round
//     its fore end at head height; now they pass abaft it
//   foul air from E: its trunk stood in the middle of the bay beside the stair; now against the inboard wall
//   salt water to the middle W.C. on E: it lay .15 over the floor of the passage on D; now under that deck
//   switch box D-C-B: it hung half in the wash place; now on the passage side of the new wall, with its fuses beside it
//   basin 2 of the wash place: .034 aft, with its wall
//   two trunks beside stairs aft and at the service stair of D, moved .2 and .1 between or clear of the carlings;
//     the cable to the boats .03 lower under the end of a beam at the grand staircase
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {writeFileSync} from './runs-lock.mjs';
import {holes} from './runs-finish.mjs';

const DIR = process.env.FRESH_RUNS, DRY = process.argv.includes('--dry'); if (!DIR || resolve(DIR).toLowerCase() === resolve('fresh/crew/runs').toLowerCase()) { console.error('Name a copy of crew/runs in FRESH_RUNS'); process.exit(2); }
const WAYS = {
  'steam/plant/steam/c-boiler5.2': [[229.3772, -1.12, 20.6328], [229.3772, 3.6, 20.6328], [228.2, 3.6, 20.579], [228.2, 5.84, 20.579], [229.363, 5.84, 20.6322], [229.363, 5.84, 21.7306]],
  'waste/tap/galley/c-boiler7.6': [[229.2, 7.4, 21.585], [229.2, 7.4, 21.203], [229.2, 5.5, 21.165], [228.15, 5.5, 21.144], [228.15, 3.9, 21.112], [229.2, 3.9, 21.091], [229.2, -9.483, 20.823]],
  'waste/tap/galley/c-boiler6.4': [[229.45, 6.6, 21.579], [229.45, 6.6, 21.192], [229.2, 6.5985, 21.187]],
  'waste/tap/galley/c-boiler5.2': [[228.95, 5.4, 21.582], [228.95, 5.4, 21.165], [228.95, 5.5, 21.16]],
  'waste/tap/galley/c-sink': [[227.65, 9.2, 21.522], [227.65, 9.2, 21.275], [227.65, 4.6, 21.151], [228.15, 4.6, 21.126]],
  'salt/cold/to/E/e-firemen-water-closets/wc-3': [[229.439, -3.68, 18.10], [230.772, -3.68, 18.16], [230.772, -3.68, 16.269]],
  'el/feeder/cable/D-C-B-p': [[229.4, -3.14, 21.1518], [229.4, 2.4, 21.1518], [229.4, 2.7, 21.05], [230.017, 2.7, 21.05], [230.017, 2.7, 20.8], [230.017, 3.53, 20.8], [230.017, 3.53, 20.404]],
  'el/em/cable/D-C-B-p': [[229.3, 1.66, 21.0486], [229.4, 1.66, 21.0518], [229.5, 1.76, 21.055], [229.5, 2.3, 21.055], [229.5, 2.5, 20.985], [230.017, 2.5, 20.985], [230.017, 2.5, 20.73], [230.017, 3.13, 20.73], [230.017, 3.13, 20.404]],
  'air/duct/D-foul-1725': [[231.95, 3.75, 20.913], [231.95, 3.75, 21.013], [231.75, 3.75, 21.007], [231.05, 3.75, 20.984], [231.05, 3.55, 20.984], [229.7, 3.55, 20.941], [229.7, 3.19, 20.941], [228.65, 3.19, 20.907]],
  'air/duct/DE-foul-229-p36': [[228.65, 3.19, 20.907], [228.65, 3.19, 18.003]],
  'air/duct/E-foul-1561': [[228.65, 3.19, 18.003], [228.65, 3.55, 18.003], [228.65, 3.95, 18.003], [228.65, 4.35, 17.903]],
  'air/duct/DE-fresh-195-s53': [[195.05, -5.15, 19.734], [195.05, -5.15, 16.984]],
  'air/duct/E-fresh-375': [[195.05, -5.15, 16.984], [194.9, -5.25, 16.98], [194.75, -5.25, 16.977], [194.45, -5.25, 16.97], [194.45, -6.05, 16.97]],
  // The drain of the passage on E by wing stair 3 lay across both carlings of the stair, and has its fall to keep. It
  // lies one space of beams farther forward now, where no carling runs, over the girder to the soil pipe that is there.
  'waste/scupper/passage-112': [[112.6972, 5.52, 13.666], [112.6972, 5.52, 13.505], [112.6972, 11, 13.392], [112.8082, 11, 13.3885]],
  'waste/E.e-stewards-bath-aft-small-group.bath-1': [[112.6972, 6.7157, 13.7082], [112.6972, 6.7157, 13.4806]],
  'air/duct/E-fresh-446': [[195.05, -5.15, 16.984], [195.05, -5.65, 16.984], [195.05, -7.15, 16.984], [195.05, -7.25, 16.984], [195.05, -7.55, 16.984]],
  'air/duct/FG-fresh-38-p92': [[37.85, 9.35, 13.619], [37.85, 9.35, 11.078]],
  'air/duct/G-fresh-6': [[37.85, 9.35, 11.078], [37.85, 9.45, 11.078], [37.85, 9.55, 11.078], [39.35, 9.55, 11.051]],
  'air/duct/G-fresh-13': [[37.85, 9.35, 11.078], [37.85, 9.15, 11.078], [37.85, 8.85, 11.078], [37.85, 7.75, 11.078]],
};
// Only these points of a long run: [as it was, as it is], or the tail from one point on.
const POINTS = {  'el/feeder/cable/boats-fore': [[[159.9, -3.34, 28.1026], [159.9, -3.34, 28.068]], [[159.9, -3.04, 28.1026], [159.9, -3.04, 28.068]], [[160.1, -3.04, 28.1054], [160.1, -3.04, 28.07]], [[160.2, -3.14, 28.1068], [160.2, -3.14, 28.0715]]],
  'air/duct/F-fresh-151': [[[37.85, 9.15, 13.619], [37.85, 9.35, 13.619]]],
};
const TAIL = {'air/duct/D-fresh-912': [[194.65, -1.55, 19.725], [[194.65, -1.55, 19.725], [195.05, -1.55, 19.734], [195.05, -3.15, 19.734], [195.05, -5.15, 19.734]]]};
const FROM = {'salt/cold/to/E/e-firemen-water-closets/wc-3': ['salt/cold/to/E/e-firemen-water-closets/wc-1'], 'air/duct/E-foul-1632': ['air/duct/E-foul-1561'], 'air/duct/G-fresh-31': ['air/duct/G-fresh-13']};
const SIDE = {'air/duct/DE-foul-229-p36': [1, 0, 0]};
const AIR = {'air/duct/E-foul-1561': .109}; // the branch to the seamen's wash place leaves it now, not the riser: it brings that air too
const PLACES = {'waste/drain/passage-112': {at: [112.6972, 5.52, 13.666]}, 'waste/scupper/passage-112': {to: 'waste/E.e-stewards-wc-aft-small-4.wc-1'},'waste/outlet/tap/galley/c-boiler7.6': {at: [229.2, -9.483, 20.823]}, 'el/box/D-C-B-p': {at: [230.017, 3.53, 20.404], size: [.11, .95, .8], joints: {in: [230.017, 3.53, 20.404], em: [230.017, 3.13, 20.404], out: [230.017, 3.93, 20.404]}}, 'el/em/box/D-C-B-p': {at: [230.017, 3.13, 20.404]}};
// Points of these entries that lie this far forward or more move with the wall.
const BASIN = {by: -.034, from: 231.9, ids: ['D/d-crew-wash/wash-2', 'fresh/cold/to/D/d-crew-wash/wash-2', 'fresh/hot/to/D/d-crew-wash/wash-2', 'fresh/tap/D/d-crew-wash/wash-2', 'waste/D.d-crew-wash.wash-2']}, MARK = 'under-stairs';

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), len = (a, b) => Math.hypot(...a.map((v, k) => v - b[k])), r4 = v => Math.round(v * 1e4) / 1e4, told = [], met = new Set();
const FILES = ['ventilation', 'galley-branches', 'plumbing-fresh', 'plumbing-waste', 'electrical', 'fittings', 'fixtures'], OURS = new Set([WAYS, POINTS, TAIL, FROM, SIDE, PLACES].flatMap(Object.keys).concat(BASIN.ids));
for (const f of FILES) {
  const at = resolve(DIR, f + '.json'), text = readFileSync(at, 'utf8'), eol = text.includes('\r\n') ? '\r\n' : '\n'; let n = 0;
  const lines = text.split(eol).map(line => {
    const m = /^(\s*)(\{.*\})(,?)\s*$/.exec(line), id = m && /"id":\s*"([^"]+)"/.exec(m[2])?.[1]; if (!id || !OURS.has(id)) return line;
    const e = JSON.parse(m[2]), was = JSON.stringify(e); if (e.id !== id) return line; met.add(id); let way = e.path;
    if (WAYS[id]) way = WAYS[id];
    for (const [p, q] of POINTS[id] ?? []) way = way.map(v => len(v, p) < .001 ? q : v);
    if (TAIL[id]) { const i = way.findIndex(p => len(p, TAIL[id][0]) < .001); way = [...way.slice(0, i), ...TAIL[id][1]]; }
    if (AIR[id]) e.air = AIR[id]; if (SIDE[id]) e.side = SIDE[id];if (FROM[id]) e.from = FROM[id]; if (PLACES[id]) Object.assign(e, PLACES[id]);    if (e.path && !same(way, e.path)) { e.path = way; delete e.was; holes([e]); if (!e.through?.length) delete e.through; }
    if (BASIN.ids.includes(id) && e.hand !== MARK) { const go = p => p[0] > BASIN.from ? [r4(p[0] + BASIN.by), ...p.slice(1)] : p; if (e.at) e.at = go(e.at); if (e.path) e.path = e.path.map(go); for (const k in e.joints ?? {}) e.joints[k] = go(e.joints[k]); if (e.through) for (const t of e.through) if (t.at) t.at = go(t.at); e.hand = MARK; }
    const now = JSON.stringify(e); if (now === was) return line; n++; told.push(`${f}: ${id}`); return m[1] + now + m[3];
  });
  if (n && !DRY) writeFileSync(at, lines.join(eol));
}
// --moved <file>: the ways runs-steel-hands.mjs found round the carlings, {id: {path, bend}}. Only these lines are written:
// runs-finish.mjs --moved would lay every other run of the ship afresh with them.
const at = process.argv.indexOf('--moved'); if (at > 0) {
  const M = JSON.parse(readFileSync(process.argv[at + 1], 'utf8')); for (const id in WAYS) delete M[id]; /* the way set above goes before */ const left = new Set(Object.keys(M));
  for (const f of ['electrical', 'electrical-cabins', 'plumbing-fresh', 'plumbing-waste', 'plumbing-pumps', 'machinery', 'bridge', 'purser', 'signs-wires', 'galley-branches']) {
    const p = resolve(DIR, f + '.json'), text = readFileSync(p, 'utf8'), eol = text.includes('\r\n') ? '\r\n' : '\n'; let n = 0;
    const lines = text.split(eol).map(line => {
      const m = /^(\s*)(\{.*\})(,?)\s*$/.exec(line), id = m && /"id":\s*"([^"]+)"/.exec(m[2])?.[1]; if (!id || !M[id]) return line; const e = JSON.parse(m[2]); if (e.id !== id) return line; left.delete(id);
      if (same(e.path, M[id].path)) return line; e.path = M[id].path; if (M[id].bend !== undefined) e.bend = M[id].bend; holes([e]); if (!e.through?.length) delete e.through; n++; told.push(`${f}: ${id} led round the steel`); return m[1] + JSON.stringify(e) + m[3];
    });
    if (n && !DRY) writeFileSync(p, lines.join(eol));
  }
  // This list is written over several lines an entry; it goes in only if it comes out of the parser as it went in.
  { const p = resolve(DIR, 'signs-wires.json'), text = readFileSync(p, 'utf8'), eol = text.includes('\r\n') ? '\r\n' : '\n', j = JSON.parse(text), write = () => JSON.stringify(j, null, 1).replaceAll('\n', eol) + /\s*$/.exec(text)[0]; let n = 0;
    if (write() !== text) console.log('signs-wires.json has another form: left alone'); else {
      for (const e of Array.isArray(j) ? j : j.entries) if (M[e.id]) { left.delete(e.id); if (same(e.path, M[e.id].path)) continue; e.path = M[e.id].path; if (M[e.id].bend !== undefined) e.bend = M[e.id].bend; holes([e]); if (!e.through?.length) delete e.through; n++; told.push(`signs-wires: ${e.id} led round the steel`); }
      if (n && !DRY) writeFileSync(p, write()); } }
  if (left.size) console.log('ways for runs that are not in the lists: ' + [...left].join(', '));
}
const lost = [...OURS].filter(id => !met.has(id)); if (lost.length) console.log('not in the lists: ' + lost.join(', '));
console.log(told.length ? told.join('\n') : 'nothing to change');
