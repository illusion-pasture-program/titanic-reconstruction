// What the goods leave free for the water, room by room, for a flood run to take in.
// An offer: nothing reads it until the lead has said so (fresh/flood/cargo.mjs keeps its .75).
//
//   node fresh/crew/tools/stowage-flood.mjs     writes crew/runs/stowage-flood.json
//
// free(room, hours under water): tight at first, when the packages are still full of air,
// then rising to `soaked` as they fill. Each kind fills in the hours the account gives it.
import {readFileSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {listAt as at} from './stowage-account.mjs';

export function shares(account = JSON.parse(readFileSync(at('stowage.json'), 'utf8'))) {
  const kinds = Object.fromEntries(account.kinds.map(k => [k.id, k])), out = {};
  for (const r of account.rooms) {
    if (!r.m3 || !r.goodsM3) continue; const by = new Map();
    for (const s of account.stacks) if (s.room === r.id) { const k = kinds[s.pack], v = by.get(k.soak) ?? {goods: 0, solid: 0}; v.goods += s.n * k.m3; v.solid += s.n * k.m3 * k.solid; by.set(k.soak, v); }
    const steps = [...by].sort((a, b) => a[0] - b[0]).map(([hours, v]) => ({hours, opens: +((v.goods - v.solid) / r.m3).toFixed(4)}));
    out[r.id] = {tight: +(1 - [...by.values()].reduce((s, v) => s + v.goods, 0) / r.m3).toFixed(4), soaked: +(1 - [...by.values()].reduce((s, v) => s + v.solid, 0) / r.m3).toFixed(4), steps};
  }
  return out;
}
// Free share after so many hours under water; each kind fills evenly over its hours.
export const free = (room, hours, on = true) => !on || !room ? 1 : Math.min(room.soaked, room.tight + room.steps.reduce((s, q) => s + q.opens * Math.min(1, hours / Math.max(q.hours, 1e-3)), 0));

if (import.meta.filename === process.argv[1]) {
  const rooms = shares(); writeFileSync(at('stowage-flood.json'),JSON.stringify({about: 'Free share of each room for water, by the account of goods. Not used by any flood run yet: `on` is the switch.', on: false, status: 'estimated', by: 'crew/tools/stowage-flood.mjs', rooms}, null, 1) + '\n');
  console.table(Object.fromEntries(Object.entries(rooms).filter(([id]) => /tank|lower|orlop-(cargo|mail|baggage|aft)|g-baggage/.test(id)).map(([id, r]) => [id, {tight: r.tight, 'half an hour': +free(r, .5).toFixed(2), 'two hours': +free(r, 2).toFixed(2), soaked: r.soaked}])));
}
