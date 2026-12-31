// Where the sea can come in: every opening between the sea and the inside, put
// together by place. With two packs, only what differs.
//
//   node fresh/flood/mouths.mjs <pack> [<earlier pack>] [--under 24]
import {load} from './tight.mjs';

const args = process.argv.slice(2), k = args.indexOf('--under'), under = k < 0 ? 24 : +args.splice(k, 2)[1];
const mouths = pack => {
  const s = load(pack), all = [];
  for (let l = 0; l < s.m; l++) { const p = s.a[l], q = s.b[l]; if (!!s.sea[p] === !!s.sea[q] || s.sill[l] > under) continue; const c = s.sea[p] ? q : p; all.push({x: s.x(c), y: s.y(c), sill: s.sill[l], area: Math.max(0, s.head[l] - s.sill[l]) * s.dx * s.clear[l], door: s.door[l] >> 1}); }
  const out = []; all.sort((a, b) => a.x - b.x);
  for (const m of all) { const g = out.findLast(g => m.x - g.x1 < .8 && Math.abs(m.y - g.y) < 1.2 && Math.abs(m.sill - g.sill) < 1.2 && g.door === m.door); if (g) { g.x1 = m.x; g.area += m.area; g.sill = Math.min(g.sill, m.sill); g.n++; } else out.push({...m, x0: m.x, x1: m.x, n: 1}); }
  return out;
};
const now = mouths(args[0]), was = args[1] ? mouths(args[1]) : null, like = (m, l) => l.find(o => Math.abs(o.y - m.y) < 1.5 && Math.abs(o.sill - m.sill) < .5 && o.x0 < m.x1 + .6 && o.x1 > m.x0 - .6);
const say = (sign, m, more = '') => console.log(`${sign} x ${m.x0.toFixed(1)} to ${m.x1.toFixed(1)}  y ${m.y.toFixed(1)}  sill ${m.sill.toFixed(2)}  ${m.area.toFixed(3)} m2${m.door ? '  door ' + m.door : ''}${more}`);
for (const m of now) { if (!was) { say(' ', m); continue; } const o = like(m, was); if (!o) say('+', m); else if (m.area > o.area * 1.5 + .02) say('>', m, `  (was ${o.area.toFixed(3)})`); }
if (was) for (const m of was) if (!like(m, now)) say('-', m);
