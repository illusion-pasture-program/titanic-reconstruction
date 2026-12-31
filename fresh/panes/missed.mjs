// Windows of the plan that have no pane in the stock, and the drawn glass that stands near them.
//
//   node fresh/panes/missed.mjs
import {readFileSync} from 'node:fs';
import {plan, deckZ} from '../ship/plan.mjs';
import {stock} from './stock.mjs';

const s = stock(), drawn = JSON.parse(readFileSync(new URL('../out/panes/drawn.json', import.meta.url), 'utf8')), g = new Map(), plain = v => v.replace(/[0-9.]+/g, '#');
for (const d in plan.houses) for (const w of plan.houses[d].walls ?? []) {
  const o = w.opening; if (o?.type !== 'window') continue; const x = (w.p[0] + w.q[0]) / 2, y = (w.p[1] + w.q[1]) / 2, z = deckZ(d, x) + o.sill + o.height / 2;
  if (s.some(p => Math.hypot(p.x - x, p.y - y) < .6 && Math.abs(p.z - z) < 1)) continue;
  const near = new Set(drawn.filter(q => Math.hypot((q.lo[0] + q.hi[0]) / 2 - x, (q.lo[1] + q.hi[1]) / 2 - y) < .5 && Math.abs((q.lo[2] + q.hi[2]) / 2 - z) < 1).map(q => plain(`${q.part} ${q.mat} ${q.kind ?? ''}`)));
  const k = `${d} ${plain(w.room)} ${(o.end - o.start).toFixed(2)} x ${o.height} ${o.fitted ?? ''} < ${[...near].slice(0, 3).join('; ')}`; g.set(k, (g.get(k) ?? 0) + 1);
}
for (const [k, n] of [...g].sort((a, b) => b[1] - a[1])) console.log(n, k);
