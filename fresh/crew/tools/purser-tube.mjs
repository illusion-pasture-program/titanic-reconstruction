// What the pneumatic tubes meet on their way: every other listed run, every steel member, every
// wall and deck; the same for their air pipe and cable.
//   node fresh/crew/tools/purser-tube.mjs            only look
//   node fresh/crew/tools/purser-tube.mjs --write    write crew/runs/purser.json as well
import {writeFileSync} from './runs-lock.mjs';
import {runs} from '../../ship/purser-tube.mjs';
import {resolve} from '../../ship/systems.mjs';
import {holes} from './runs-finish.mjs';
import {entries} from '../../ship/networks.mjs';
import {work} from '../../ship/systems.mjs';
import {bitsOf, depth, counts} from './runs-clash.mjs';
import {field} from './steel-cross.mjs';
import {plan, deckZ} from '../../ship/plan.mjs';

const all = runs(), ids = new Set(all.map(e => e.id)); holes(all);
const mine = all.filter(e => e.path), P = v => v.map(q => q.toFixed(2)).join(' '), steel = field();
const others = entries().filter(e => counts(e) && !ids.has(e.id)).map(e => { const w = work(e); return {e, w}; });
let faults = 0;
for (const e of mine) {
  const w = work(e), bits = bitsOf(w, 0, .1), lo = [0, 1, 2].map(k => Math.min(...bits.map(b => b.lo[k]))), hi = [0, 1, 2].map(k => Math.max(...bits.map(b => b.hi[k])));
  console.log(`${e.id}: ${w.length.toFixed(2)} m, ${w.bend.filter(r => r > 0).length} bends`); for (const b of w.bad) { faults++; console.log('  BAD', b); }
  for (const {e: o, w: v} of others) { let worst = null; for (const b of bitsOf(v)) if (b.lo.every((q, k) => q < hi[k]) && b.hi.every((q, k) => q > lo[k])) for (const m of bits) { const d = depth(m, b); if (d && d.deep > (worst?.deep ?? 0)) worst = d; } if (worst) { faults++; console.log(`  RUN ${o.id} (${o.what}, ${[].concat(o.size).join('x')}) deep ${worst.deep.toFixed(3)} at ${P(worst.at)}`); } }
  for (const h of steel(e, w)) { faults++; console.log(`  STEEL ${h.steel} (${h.what}) deep ${h.deep.toFixed(3)} at ${P(h.at)}`); }
  for (let i = 1; i < w.line.length; i++) { const a = w.line[i - 1], b = w.line[i];
    for (const d of ['boat', 'A', 'B', 'C']) for (const q of plan.houses[d].walls) { const z = a[2]; if (z < deckZ(d, a[0]) || z > deckZ(d, a[0]) + 2.75) continue; const D = (p, r, s) => (r[0] - p[0]) * (s[1] - p[1]) - (r[1] - p[1]) * (s[0] - p[0]); if (D(a, b, q.p) * D(a, b, q.q) < 0 && D(q.p, q.q, a) * D(q.p, q.q, b) < 0) { const top = q.opening ? deckZ(d, a[0]) + (q.opening.sill ?? 0) + q.opening.height : 0; console.log(`  wall ${d} ${q.room} at ${P(a)}${q.opening ? ` over a ${q.opening.type}, ${(z - .038 - top).toFixed(2)} clear` : ''}`); } } }
}
for (const f of resolve([...entries().filter(e => !ids.has(e.id)), ...all]).faults) if (ids.has(f.slice(0, f.indexOf(': ')))) { faults++; console.log('  LINK', f); }
if (process.argv.includes('--write')) writeFileSync(new URL('../runs/purser.json', import.meta.url), '[\n' + all.map(e => JSON.stringify(e)).join(',\n') + '\n]\n');
console.log(faults, 'faults');
