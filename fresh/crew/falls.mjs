// Where does one fall out of the ship? Walkers push outwards from every room of
// a finished pack in eight directions, jumping now and then. For each that ends
// outside the hull or more than a storey below its room, the last place where it
// stood on something is named, with what it stood on: the hole is beside that.
//
//   node fresh/crew/falls.mjs <pack> [--every 6] [--room part-of-id] [--secs 1.5]
//
// Places within half a metre of each other are told once, with the number of
// rooms that lead there. A fall down an open stair or hatch inside the ship is a
// fall too: read the place before you call it a fault.
import {readFileSync} from 'node:fs';
import {Solid} from '../app/solid.ts';
import {Walker} from '../app/walker.ts';

const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args.splice(i, 2)[1]; };
const every = +opt('every', 1), only = opt('room', ''), secs = +opt('secs', 1.5), name = args[0] ?? 'fresh', DT = 1 / 60;
const dir = new URL(`../../public/${name}/`, import.meta.url), read = n => { const b = readFileSync(new URL(n, dir)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const pack = JSON.parse(readFileSync(new URL('ship.json', dir), 'utf8')), solid = new Solid(pack, read('geometry.bin'), read('kinds.bin'), read('spots.bin')); solid.warm();

// Shafts plated on all four sides, without a door on any deck: only this test, which starts its walkers in every
// room, can put anybody in them. Looked at with rays on fresh-v5, 25 December.
const SHUT = {
  'turbine-top': 'casing over the turbine room, x 76.14 to 81.38',
  'boat-galley-light': 'light and air trunk to the galley, x 85.28 to 86.10', 'a-galley-light': 'the same on A', 'b-galley-light': 'the same on B',
};
const found = []; let tried = 0;
for (let i = 0; i < pack.rooms.length; i += every) {
  const r = pack.rooms[i]; if (SHUT[r.id] || only && !r.id.includes(only)) continue; tried++;
  for (let d = 0; d < 8; d++) {
    const w = new Walker(solid), a = d * Math.PI / 4 + .1; if (!w.place(r.eye)) break;
    let last = [...w.at], was = w.at[2], drop = 0;
    for (let k = 0; k < secs / DT; k++) {
      w.step(DT, [5 * Math.cos(a), 5 * Math.sin(a)], k % 40 === 0);
      // Standing still in height for a frame means there is something below.
      if (Math.abs(w.at[2] - was) < 1e-5) last = [...w.at]; was = w.at[2]; drop = Math.max(drop, last[2] - w.at[2]);
    }
    // The cabs of the bridge stand out over the side: there one may.
    const cab = Math.abs(w.at[2] - was) < .1 && w.at[2] > 28.5, out = !cab && Math.abs(w.at[1]) > 14.4 || w.at[2] < 0, deep = w.at[2] < r.lo[2] - 3.5; if (!out && !deep) continue;
    const near = found.find(f => Math.hypot(f.at[0] - last[0], f.at[1] - last[1], f.at[2] - last[2]) < .5);
    if (near) near.rooms.add(r.id); else found.push({at: last, way: Math.round(a * 180 / Math.PI), end: [...w.at], out, rooms: new Set([r.id])});
  }
}
found.sort((a, b) => b.out - a.out || b.rooms.size - a.rooms.size);
const say = p => p.map(v => v.toFixed(2)).join(', ');
for (const f of found) console.log(`${f.out ? 'OUT ' : 'down'} last stood at ${say(f.at)}, heading ${f.way}°, ended at ${say(f.end)}; from ${[...f.rooms].slice(0, 3).join(', ')}${f.rooms.size > 3 ? ` and ${f.rooms.size - 3} more` : ''}`);
console.log(`${found.length} places, ${tried} rooms tried`);
