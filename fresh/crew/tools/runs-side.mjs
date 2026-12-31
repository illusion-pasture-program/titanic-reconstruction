// The openings in the ship's side as read in the photographs (crew/runs/side-outlets.json), and
// the run that ends in each. Called by runs-links.mjs.
//
//   node fresh/crew/tools/runs-side.mjs         every reading: its run, or why it has none
//   node fresh/crew/tools/runs-side.mjs --hull  the holes the hull is to cut, as rows
//
// A run is led to a reading only where one of the same service comes down to the side within
// a metre or two and can fall to that height on its way. Which run ends in which opening is
// `inferred`: the pictures show the opening, not the pipe. No run is made up for an opening.
import {pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';
import {plating} from '../../ship/systems.mjs';

const r3 = p => p.map(v => Math.round(v * 1e3) / 1e3), CSTAR = 'waste/C.c-starboard-outside-wardrobe-bath-modules-observed-';
const read = () => JSON.parse(readFileSync(new URL('../runs/side-outlets.json', import.meta.url), 'utf8')).groups;

// [group, place in the group, the run, its way from the corner `after` on]. In the way, y may
// be 'side': the plating at that place.
const WAYS = [
  // Singles under the lap of E, starboard, st0406: the stacks of the C deck bathrooms.
  ['E-singles', 18, 'waste/C.cabin-c-77.wash-3', 3, [[111.329, -13.57, 14.83], [110.8, -13.57, 14.79], [110.8, 'side', 14.76]]],
  ['E-singles', 17, CSTAR + 'wc-1.wc-1', 2, [[112.014, -13.57, 14.85], [112.9, -13.57, 14.8], [112.9, 'side', 14.78]]],
  ['E-singles', 13, 'waste/C.cabin-c-67.wash-3', 2, [[128.702, -13.8, 15.0], [129.6, -13.8, 14.97], [129.6, 'side', 14.95]]],
  ['E-singles', 10, CSTAR + 'wc-3.wc-1', 1, [[138.304, -13.57, 16.1], [139.2, -13.57, 16.07], [139.2, -13.57, 15.08], [139.2, 'side', 15.06]]],
  ['E-singles', 3, CSTAR + 'wc-4.wc-1', 6, [[156.82, -13.57, 15.3], [156.7, 'side', 15.28]]],
  // Lower port side, st0139 and st0158: the kettles of the galley over it.
  ['low-port', 2, 'waste/tap/galley/stockpot-1', 0, [[82.1, 2, 15.883], [81, 3.1, 15.863], [81, 12.9, 15.742], [81.6, 13.55, 15.731], [81.6, 13.55, 14.32], [81.6, 'side', 14.3]], .012], // over the lines to the after bridge (15.754), under the tray where it stands higher (15.87), aft of flue and wing mains
  // Forward, port, H1712: closets of the seamen, wash room of the firemen.
  ['forward-port', 1, 'waste/E.e-seamen-water-closets.wc-1', 1, [[225.648, 7.9, 15.281], [223.6, 7.9, 15.24], [223.6, 7.9, 14.62], [223.6, 'side', 14.6]]],
  ['forward-port', 0, 'waste/E.e-firemen-washroom.wash-1', 2, [[232.373, 5.7, 15.44], [234.5, 5.7, 15.39], [234.5, 5.7, 15.12], [234.5, 'side', 15.1]]],
];
// Ends that lie in a reading already: runs-links.mjs lays them so.
const THERE = [['engine-discharge', 0, ['salt/circ-out-stbd/a', 'salt/circ-out-stbd/b']], ['engine-discharge-port', 0, ['salt/circ-out-port/a', 'salt/circ-out-port/b']]];
// Why the others have none. By group, or by group and place.
export const WHY = {
  'E-singles': 'No drain of any list comes down to the side here: E has washstands with tanks, D the saloon and the reception room. Not known what they served.',
  'E-pairs': 'Four pairs 10.7 to 11.8 m apart, each two flat ovals one over the other. No service of ours has such a rhythm; the ash ejectors stand by the boiler rooms, 17 to 18 m apart. Not known.',
  'pairs-olympic': 'As the pairs under E on Titanic. Not known.',
  'forward-port': 'No drain of ours can fall to this place: it lies over the deck that is drained, or 2 m and more from the next.',
  'over-the-paint-forward': 'Unsure by the examiner himself: scuppers of G or plugged holes of the launching gear. Our lists have no scuppers on G.',
  'turn-of-the-side': 'Two rows of small holes, twelve and seven, .3 to .4 m apart: rivet or bolt holes of a fitting of the launch are as likely as drains. No run.',
  'over-the-paint-aft': 'Close together, in the same places on both ships after the launch: as the turn of the side. No run.',
  'well-aft': 'Its middle is .55 over the deck of the well: water on the deck cannot leave by it. A port in the bulwark, the work of the hull.',
  'well-fore': 'Day shines through them: freeing slots in the bulwark, the work of the hull.',
  'low-port': 'Between the ends of our pumps\' discharges, 1.5 to 5 m from the next; 130.7 lies beyond bulkhead H from the only one near it.',
  'quarter-starboard': 'Read only as dots of the picture, without a place on the ship.',
};

export function toSide({row, add}) {
  let n = 0;
  for (const [group, k, id, after, way, fall] of WAYS) {
    const e = row(id), wide = e?.size?.d ?? e?.size, bend = Math.round(Math.max(1.05 * wide, .06) * 1e3) / 1e3; if (!e?.path) continue; if (e.side === `${group}/${k}`) { if (!Number.isFinite(e.bend)) e.bend = bend;
      // Laid before: only a way that ends elsewhere than the reading is put right.
      const end = way.at(-1), at = r3([end[0], Math.sign(way[0][1]) * (plating(end[0], end[2]) + .03), end[2]]), p = e.path.at(-1); if (Math.hypot(...p.map((v, i) => v - at[i])) < .005) continue; const q = e.path.at(-2), d = at[2] - p[2]; e.path = [...e.path.slice(0, -2), [q[0], q[1], r3([0, 0, q[2] + d])[2]], at]; delete e.through; const had = row(e.to); if (had) { had.at = at; if (had.joints) for (const j in had.joints) had.joints[j] = at; } n++; continue; } if (e.path.length <= after) throw Error(`runs-side: ${id} is not the run it was`);
    const s = Math.sign(way[0][1]), path = [...e.path.slice(0, after + 1), ...way.map(p => p[1] === 'side' ? [p[0], s * (plating(p[0], p[2]) + .03), p[2]] : p)].map(r3), g = read().find(q => q.id === group);
    Object.assign(e, {path, side: `${group}/${k}`, to: 'waste/outlet/' + id.slice(6), bend, note: `${e.note ? e.note + ' ' : ''}It ends in the opening read in ${g.evidence}; that this run belongs to it is inferred.`}); if (fall) e.fall = fall; delete e.through;
    const at = path.at(-1), had = row(e.to), kind = 'flap at the side'; if (had) { had.at = at; if (had.joints) for (const j in had.joints) had.joints[j] = at; } else add('plumbing-waste', {id: e.to, sys: 'waste', what: 'outlet', at, bore: e.bore ?? e.size, kind, fails: [], from: [id], status: 'inferred', evidence: g.evidence});
    n++;
  }
  return n;
}

// Every reading with its run or its reason.
export function table() {
  return read().flatMap(g => g.at.length ? g.at.map((at, k) => { const w = WAYS.find(w => w[0] === g.id && w[1] === k), t = THERE.find(t => t[0] === g.id && t[1] === k); return {group: g.id, k, x: at[0], z: at[1], side: g.side, d: g.d, h: g.h ?? g.d, sure: g.sure, ship: g.ship, runs: w ? [w[2]] : t ? t[2] : [], why: w || t ? null : WHY[g.id]}; }) : [{group: g.id, k: 0, runs: [], why: WHY[g.id]}]);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const T = table(); if (process.argv.includes('--hull')) console.log(JSON.stringify(T.filter(t => t.runs.length), null, 1));
  else { for (const t of T) console.log(`${t.group}/${t.k}  ${t.x ?? ''} ${t.z ?? ''}  ${t.runs.join(', ') || '- ' + t.why}`); console.log(`${T.length} readings: ${T.filter(t => t.runs.length).length} with a run, ${T.filter(t => t.why).length} without, each with its reason`); }
}
