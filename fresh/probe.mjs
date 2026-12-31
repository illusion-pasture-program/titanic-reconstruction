// Walk a line and say what stops it:
//   node fresh/probe.mjs <pack> x,y,z(eye) x,y [x,y ...]   (several lines: separate with +)
import {readFileSync} from 'node:fs';
import {Solid} from './app/solid.ts';
import {Walker} from './app/walker.ts';
const dir = new URL(`../public/${process.argv[2]}/`, import.meta.url), read = n => { const b = readFileSync(new URL(n, dir)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const pack = JSON.parse(readFileSync(new URL('ship.json', dir), 'utf8')), solid = new Solid(pack, read('geometry.bin'), read('kinds.bin'), read('spots.bin')); solid.leaves = false;
const f = p => p.map(v => v.toFixed(2)).join();
for (const line of process.argv.slice(3).join(' ').split('+')) {
  const [start, ...to] = line.trim().split(' ').map(p => p.split(',').map(Number)), w = new Walker(solid);
  if (!w.place(start, 4)) { console.log('no floor at', f(start)); continue; }
  console.log('start', f(w.at));
  for (const t of to) {
    let i = 0; for (; i < 900; i++) { const dx = t[0] - w.at[0], dy = t[1] - w.at[1], l = Math.hypot(dx, dy); if (l < .15) break; w.step(1 / 60, [dx / l * 2.4, dy / l * 2.4]); }
    if (i < 900) { console.log('  reached', f(w.at)); continue; }
    const l = Math.hypot(t[0] - w.at[0], t[1] - w.at[1]), d = [(t[0] - w.at[0]) / l, (t[1] - w.at[1]) / l], hits = [];
    for (const h of [.1, .3, .45, .7, 1, 1.4]) for (const e of [-.22, 0, .22]) { const q = solid.cast([w.at[0] - d[1] * e, w.at[1] + d[0] * e, w.at[2] + h], [...d, 0], .8); if (q) hits.push(`${h}/${e}: ${q.kind ?? pack.parts[q.part].id} ${q.t.toFixed(2)}`); }
    // And whatever the body touches on any side.
    const by = new Map(); for (const h of [.6, .95, 1.2, 1.44, 1.65]) for (let k = 0; k < 32; k++) { const a = k * Math.PI / 16, q = solid.cast([w.at[0], w.at[1], w.at[2] + h], [Math.cos(a), Math.sin(a), 0], .34); if (q) { const n = q.kind ?? pack.parts[q.part].id; by.set(n, [...(by.get(n) ?? []), `${h}@${(k * 11.25).toFixed(0)}:${q.t.toFixed(2)}`]); } }
    for (const [n, l] of by) hits.push('touching ' + n + ' ' + l.slice(0, 6).join(' '));
    console.log('  STOPPED', f(w.at), 'going to', f(t), '\n    ' + hits.join('\n    ')); break;
  }
}
