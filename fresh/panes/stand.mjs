// What closes a stretch of a deck against the water: every wall opening of the plan, every hole of the hull, and
// every pane of the stock in it.
//
//   node fresh/panes/stand.mjs <deck> <x from> <x to> [least |y|]
import {plan, deckZ} from '../ship/plan.mjs';
import {stock} from './stock.mjs';

const [d, x0, x1, y0 = 0] = process.argv.slice(2).map((v, i) => i ? +v : v), R = v => v.toFixed(2), inside = (x, y) => x >= x0 && x <= x1 && Math.abs(y) >= y0, rows = [];
for (const w of plan.houses[d]?.walls ?? []) {
  const o = w.opening; if (!o) continue; const x = (w.p[0] + w.q[0]) / 2, y = (w.p[1] + w.q[1]) / 2; if (!inside(x, y)) continue;
  rows.push([x, `${y < 0 ? 'stbd' : 'port'} x ${R(x)} y ${R(y)}  ${o.type} ${R(o.end - o.start)} x ${o.height} sill ${o.sill ?? 0} ${o.fitted ?? ''} ${o.glass ?? ''}  room ${w.room}`]);
}
const z0 = deckZ(d, (x0 + x1) / 2); for (const p of stock()) if (inside(p.x, p.y) && p.z > z0 && p.z < z0 + 2.7) rows.push([p.x, `${p.y < 0 ? 'stbd' : 'port'} x ${R(p.x)} y ${R(p.y)} z ${R(p.z)}  PANE ${p.kind} ${R(p.w)} x ${R(p.h)}  ${p.id}`]);
for (const [, t] of rows.sort((a, b) => a[0] - b[0])) console.log(t);
for (const k of Object.keys(plan)) if (/weather|side|gang|entr|shell/i.test(k)) console.log('plan.' + k, Array.isArray(plan[k]) ? plan[k].length : Object.keys(plan[k]).join(' ').slice(0, 300));
