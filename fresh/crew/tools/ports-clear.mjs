// Does every side light stand in bare plate? In the photographs none breaks a row of
// rivets: a light lies between two frames, clear of the lap at a butt and of the seams.
//
//   node fresh/crew/tools/ports-clear.mjs            counts by deck and by kind of fault
//   node fresh/crew/tools/ports-clear.mjs --list     every light with a fault, and long moves
//
//   frame   the row of the frame passes through the hole, or within EDGE of it
//   butt    the hole reaches into the lap of two plates, or within EDGE of it
//   seam    the hole reaches into the landing of two strakes
//
// Gangway doors are left out: they are wider than a frame space, and there the frames were
// cut and the opening was framed. So are the tall windows of C aft (port-frames.mjs).
import {pathToFileURL} from 'node:url';
import {FRAMES} from '../../ship/steel.mjs';
import {plan} from '../../ship/plan.mjs';
import {MOVED, framed} from '../../ship/port-frames.mjs';
import {plates, edges} from '../../ship/structure/plates.mjs';
import {strapped} from '../../ship/plating.mjs';

export const EDGE = .02; // half a rivet's head past the hole
const DOORS = new Set([...plan.gangways.doors, ...plan.ports.filter(framed)].map(d => d.id)), port = h => !DOORS.has(h.id) && !/hawse|mooring/.test(h.id);
export const lights = side => new Map(plates().filter(p => p.side === side).flatMap(p => p.holes).filter(port).map(h => [h.id + '/' + h.z.toFixed(2), h]));
export function faults(side) {
  const out = [], seen = new Set();
  for (const p of plates()) if (p.side === side) for (const h of p.holes.filter(port)) {
    const f = (kind, by, at) => { const k = h.id + h.z + kind + at; if (!seen.has(k)) { seen.add(k); out.push({id: h.id, x: h.x, z: h.z, strake: p.strake, side, kind, by, at}); } };
    // h.w and h.h are half the hole.
    for (const {x, name} of FRAMES) { const d = h.w + EDGE - Math.abs(x - h.x); if (d > 0) f('frame', d, name); }
    const [lo, hi] = edges(p.strake, h.x).seen, mine = h.z + h.h > lo && h.z - h.h < hi;
    if (mine) for (const e of [p.aft, p.fore]) if (!e.stem && !e.cut) {
      const lap = strapped({...e, strake: p.strake}) ? [e.x - .02, e.x + .02] : e.turned ? [e.x - e.lap, e.x] : [e.x, e.x + e.lap];
      const d = Math.min(h.x + h.w + EDGE - lap[0], lap[1] - h.x + h.w + EDGE); if (d > 0) f('butt', d, `${p.strake} ${e.x.toFixed(2)} ${e.status}`);
    }
    if (h.z > lo && h.z < hi) { const d = Math.max(lo - (h.z - h.h - EDGE), h.z + h.h + EDGE - hi); if (d > 0) f('seam', d, p.strake); }
  }
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const side of [-1, 1]) {
    const F = faults(side), L = lights(side), T = {}, deck = id => id.replace(/[-/].*$/, '');
    for (const h of L.values()) (T[deck(h.id)] ??= {lights: 0, frame: 0, butt: 0, seam: 0}).lights++;
    for (const f of F) T[deck(f.id)][f.kind]++;
    console.log(side < 0 ? 'starboard' : 'port', L.size, 'lights;', new Set(F.map(f => f.id + f.z)).size, 'with a fault'); console.table(T);
    if (process.argv.includes('--list')) for (const f of F) console.log(f.kind.padEnd(6), f.id.padEnd(26), f.x.toFixed(2), f.z.toFixed(2), 'by', f.by.toFixed(3), f.at);
  }
  const by = MOVED.map(m => Math.abs(m.by)).sort((a, b) => a - b); console.log(`${by.length} lights moved to the middle of a frame space: half of them under ${by[by.length >> 1]?.toFixed(3)}, at most ${by.at(-1)?.toFixed(3)}`);
  if (process.argv.includes('--list')) for (const m of MOVED.filter(m => Math.abs(m.by) > .46)) console.log('far   ', m.id.padEnd(26), m.from.toFixed(2), 'to', m.to.toFixed(2));
}
