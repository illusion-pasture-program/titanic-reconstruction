// Doorways without a door: every opening of the plan that is called a door, asked in
// a finished pack what closes it, and whether the hole is there at all.
//
//   node fresh/crew/doorways.mjs <pack> [--all]
//
// What may be in a doorway: a leaf of the page (`leaf`); a door that is a machine of its own,
// with a knob that turns (`works`); a watertight door that slides (`slides`); a curtain; a leaf
// that is drawn standing open (`stands open`); or nothing, where the evidence has nothing (OPEN,
// each with its source). Whatever is left is not explained: `bare`, an open hole, or `closed by`,
// where the plan has a door and the ship something else. The list has to stay empty.
//
// The plan is asked after all its corrections by photographs, which stand in the modules that
// cabins.mjs reads. Asked before them, doors that a photograph had moved were called walled up.
import '../ship/cabins.mjs';
import {open} from './places.mjs';
import {machines} from './door-swing.mjs';
import {plan, deckZ, raisedAt} from '../ship/plan.mjs';
import {FIDLEY_DOORS, WIDE} from '../ship/fidley-doors.mjs';
import {Doors} from '../app/doors.ts';
import {readFileSync} from 'node:fs';

// Open in the ship. `both`: the same on the other side of the middle line.
export const OPEN = [
  {d: 'C', x: 159.90, y: -9.54, why: 'counter of the enquiry office, no door: a dashed front in The Shipbuilder, NARA 5722336 and the White Star plan'},
  {d: 'D', x: 172.82, y: 6.05, both: true, why: 'forward entrance to the passage: drawn open in The Shipbuilder 1911, Plate IV, and the White Star plan'},
  {d: 'D', x: 170.87, y: 5.50, both: true, why: 'forward entrance to the reception room: the White Star plan prints “arched opening”'},
  {d: 'D', x: 104.28, y: 3.18, both: true, why: 'wide way in the first-class pantries, no door in The Shipbuilder 1911, Plate IV'},
  {d: 'D', x: 101.70, y: -8.01, why: 'wide way in the first-class pantries, no door in The Shipbuilder 1911, Plate IV'},
  {d: 'D', x: 99.99, y: 8.39, why: 'wide way in the first-class pantries, no door in The Shipbuilder 1911, Plate IV'},
  {d: 'D', x: 109.67, y: 4.28, both: true, why: 'pantry and the way to the saloon are one room in BL24990/038 (Olympic); The Shipbuilder 1911, Plate IV, draws a wall here, and a leaf in it opening forward'},
  {d: 'A', x: 56.05, y: 6.45, both: true, stands: true, why: 'pairs of the verandah stand open in st0401'},
];
const opened = w => OPEN.find(o => o.d === w.d && Math.abs(o.x - w.m[0]) < .15 && Math.abs((o.both ? Math.abs(w.m[1]) : w.m[1]) - o.y) < .15);

const sliding = (pack, spots) => { const s = new Float32Array(spots); return pack.stands.filter(g => /^prop\/watertight-door/.test(g.kind)).flatMap(g => Array.from({length: g.count}, (_, i) => (g.first + i) * 20).map(o => [s[o], s[o + 1], s[o + 2]])); };

export function doorways(pack, solid, spots) {
  const doors = new Doors(pack, spots).list, works = machines(pack, spots), slides = sliding(pack, spots), all = [], seen = new Set(), was = solid.leaves; solid.leaves = false;
  const want = [];
  for (const d of ['boat', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'orlop']) for (const w of plan.houses[d]?.walls ?? []) if (w.opening?.type === 'door') want.push({d, p: w.p, q: w.q, sill: w.opening.sill ?? 0, by: (w.shared ?? [w.room]).join('+'), leafed: w.opening.leafed, curtain: w.opening.status === 'curtain'});
  for (const f of FIDLEY_DOORS) want.push({d: 'E', p: [f.x - WIDE / 2, f.y], q: [f.x + WIDE / 2, f.y], z: f.z, sill: 0, by: f.id});
  for (const w of want) {
    const l = Math.hypot(w.q[0] - w.p[0], w.q[1] - w.p[1]), m = [(w.p[0] + w.q[0]) / 2, (w.p[1] + w.q[1]) / 2]; if (l < .35) continue;
    const key = w.d + m.map(v => v.toFixed(1)); if (seen.has(key)) continue; seen.add(key);
    const z = (w.z ?? deckZ(w.d, m[0]) + (raisedAt?.(w.d, ...m) ?? 0)) + w.sill, n = [-(w.q[1] - w.p[1]) / l, (w.q[0] - w.p[0]) / l], by = (p, foot, r) => Math.hypot(p[0] - m[0], p[1] - m[1]) < r && Math.abs(foot - z) < 1.3, r = Math.max(.35, l / 2 + .1);
    const has = doors.some(d => by(d.mid, d.a[2], r)) ? 'leaf' : works.some(d => by(d.mid, d.a[2], r)) ? 'works' : slides.some(p => by(p, p[2], .6)) ? 'slides' : w.curtain ? 'curtain' : w.leafed || opened({...w, m})?.stands ? 'stands open' : opened({...w, m}) ? 'open' : '';
    const hit = has === 'leaf' || has === 'works' ? null : solid.cast([m[0] - n[0] * .22, m[1] - n[1] * .22, z + 1.1], [n[0], n[1], 0], .44);
    all.push({...w, m, z, l, has, why: opened({...w, m})?.why ?? '', what: hit ? hit.kind ?? pack.parts[hit.part].id : ''});
  }
  solid.leaves = was;
  // Open by the evidence, and yet something stands in it: not explained either.
  return {list: all, out: all.filter(w => !w.has || w.has === 'open' && w.what), all: all.length};
}

if (process.argv[1]?.endsWith('doorways.mjs')) {
  const args = process.argv.slice(2), whole = args.includes('--all'), name = args.find(a => !a.startsWith('--')) ?? 'fresh', {pack, solid} = open(name), b = readFileSync(new URL(`../../public/${name}/spots.bin`, import.meta.url)), {list, out, all} = doorways(pack, solid, b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  const say = w => `${w.d} ${w.m.map(v => v.toFixed(2)).join(', ')} z ${w.z.toFixed(2)}, ${w.l.toFixed(2)} wide, ${w.by}`;
  if (whole) for (const w of list) if (w.has && w.has !== 'leaf') console.log(`${w.has}  ${say(w)}${w.why && ': ' + w.why}`);
  for (const w of out) console.log(`${w.what ? 'closed by ' + w.what : 'BARE'}  ${say(w)}`);
  const n = {}; for (const w of list) n[w.has || 'not explained'] = (n[w.has || 'not explained'] ?? 0) + 1;
  console.log(`${all} doorways of the plan: ${Object.entries(n).map(([k, v]) => `${v} ${k}`).join(', ')}; ${out.length} left over`);
}
