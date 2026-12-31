// Cargo in the three holds. The inquiry's flooding plans (Wilding) allow it about a
// quarter of the space. Nobody drew it, so it may take up room but must not show: it
// used to be stacks of 1.5 m that only the water knew of, and the water stood dammed
// behind them, lay on top of them and poured off them into an empty room. Now every
// cell of a hold keeps a share of its plan free, the same from floor to ceiling,
// and has one level surface.
//
//   node fresh/flood/cargo.mjs [pack]
//
// Writes flood/cargo.bin beside cells.bin: a byte a cell, the free share of it in 1/250.
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {inside, PASSAGE, plan, roomOf} from '../ship/plan.mjs';
import {lids} from './openings.mjs';

export const FREE = .75, WHOLE = 250;
// What is in these rooms is drawn, or nothing is: mail, luggage, the passage of the firemen.
const TUNNEL = roomOf('tank-firemen-tunnel'), VEST = plan.bulkheads.find(b => b.id === 'Bulkhead D' && b.d === 'tankTop').a[0];
export function share(x, y, lo, hi) {
  if (x < 200.4 || x > 245 || lo > 9 || hi - lo < 1.2) return 1;
  if (x < 215.8 && lo > 7) return 1; // the orlop of No. 3: mail, luggage, specie and the landing of the hatch
  // The passage is free of goods up to its roof, its vestibule and the trunk of its stairs up to the orlop. Over the roof lies cargo.
  if (inside(TUNNEL.ring, x, y) && lo < (x > VEST && x < PASSAGE.shaft.a ? PASSAGE.head : TUNNEL.floor(x) + TUNNEL.height)) return 1;
  if (lids.some(({ring: [a, b, c, d]}) => x > a - .5 && x < b + .5 && y > c - .5 && y < d + .5)) return 1; // the squares of the hatches
  return FREE;
}
// Free share of every cell, 1 where nothing is written down.
export function shares(pack, n) {
  const p = fileURLToPath(new URL(`../../public/${pack}/flood/cargo.bin`, import.meta.url)); if (!existsSync(p)) return new Float32Array(n).fill(1);
  const b = readFileSync(p); if (b.length !== n) throw Error(`cargo.bin of ${pack} is of another slicing`); return Float32Array.from(b, v => v / WHOLE);
}
if (import.meta.filename === process.argv[1]) {
  const pack = process.argv[2] ?? 'fresh', {load} = await import('./tight.mjs'), s = load(pack), out = new Uint8Array(s.n).fill(WHOLE); let all = 0, taken = 0;
  for (let c = 0; c < s.n; c++) { if (s.sea[c]) continue; const v = share(s.x(c), s.y(c), s.lo[c], s.hi[c]); if (v === 1) continue; out[c] = Math.round(v * WHOLE); const m3 = (s.hi[c] - s.lo[c]) * s.dx * s.dx; all += m3; taken += m3 * (1 - v); }
  writeFileSync(fileURLToPath(new URL(`../../public/${pack}/flood/cargo.bin`, import.meta.url)), out); console.log(`cargo takes ${taken.toFixed(0)} of ${all.toFixed(0)} m3 of the holds`);
}
