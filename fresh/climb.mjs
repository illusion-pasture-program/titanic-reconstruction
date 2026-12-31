// Walks every stair of the plan and every ladder of the ship up and down and
// says which ones stop one:
//   node fresh/climb.mjs [pack] [--ladders list.json]
// The list takes the place of the pack's own, to try ladders before a build.
import {readFileSync} from 'node:fs';
import {Solid} from './app/solid.ts';
import {Walker} from './app/walker.ts';
import {plan, deckZ} from './ship/plan.mjs';
import {SPIRAL, spiralSteps, spiralTop} from './ship/ways-plan.mjs';
const args = process.argv.slice(2), own = args.indexOf('--ladders'), list = own < 0 ? null : JSON.parse(readFileSync(args.splice(own, 2)[1], 'utf8'));
const dir = new URL(`../public/${args[0] ?? 'fresh'}/`, import.meta.url), read = n => { const b = readFileSync(new URL(n, dir)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const pack = JSON.parse(readFileSync(new URL('ship.json', dir), 'utf8')), solid = new Solid(pack, read('geometry.bin'), read('kinds.bin'), read('spots.bin')); solid.leaves = false;
if (list) pack.ladders = list;
const f = p => p.map(v => v.toFixed(2)).join(); let bad = 0, tried = 0;
// The third-class stairs are holes in the decks on the plan, not runs.
const D = {}; for (const d of ['C', 'D', 'E', 'F', 'G']) D[d] = x => deckZ(d, x);
const third = (id, lo, hi, x0, x1, y) => ({id: `third-${id}-${lo}${hi}`, c: {flights: [{start: [x0, y], finish: [x1, y], lo: D[lo](x0), hi: D[hi](x1)}]}});
// The top one aft starts at 15.50 and has five handrails (RMG 20508): walk between two of them.
const more = [third('aft', 'D', 'C', 15.5, 18.5, .67), third('aft', 'E', 'D', 15.05, 18.5, 1.2), third('aft', 'F', 'E', 15.05, 18.5, 1.2), third('aft', 'G', 'F', 15.05, 18.46, 0), third('fore', 'D', 'C', 225.92, 222.43, 5.8), third('fore', 'D', 'C', 225.92, 222.43, -5.8), third('fore', 'E', 'D', 225.92, 222.43, -5.8), third('fore', 'F', 'E', 225.92, 222.43, -5.8), third('fore', 'G', 'F', 225.72, 222.7, -5.25), {id: 'engineers-FE', c: plan.engineStair.climb}];
for (const r of [...plan.runs, ...more, ...plan.halls.map(h => ({id: `${h.c.name}-${h.c.from}${h.c.to}`, c: h.c}))]) for (const [n, one] of (r.c?.flights ?? []).entries()) for (const up of [true, false]) {
  // Broad flights have a rail down the middle, so keep to one side of it.
  const wide = Math.abs(one.start[1]) < .01 && /[gG]rand/.test(r.id) ? .75 : 0, from = [one.start[0], one.start[1] + wide], till = [one.finish[0], one.finish[1] + wide];
  const [a, b, za, zb] = up ? [from, till, one.lo, one.hi] : [till, from, one.hi, one.lo], l = Math.hypot(b[0] - a[0], b[1] - a[1]), e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], w = new Walker(solid); tried++;
  const say = why => { bad++; console.log(`${r.id}/${n} ${up ? 'up' : 'down'} ${f([...a, za])} -> ${f([...b, zb])}: ${why}`); };
  // Set off a pace before the stair, or closer where a wall stands there.
  let ok = false; for (const back of [.6, .45, .3, .1]) if (!solid.cast([a[0], a[1], za + 1.2], [-e[0], -e[1], 0], back + .26) && w.place([a[0] - e[0] * back, a[1] - e[1] * back, za + 1.62], 2.2) && Math.abs(w.at[2] - za) < .35) { ok = true; break; }
  if (!ok) { say('nothing to stand on at the start, floor at ' + f(w.at)); continue; }
  const to = [b[0] + e[0] * .3, b[1] + e[1] * .3]; let i = 0;
  for (; i < 700; i++) { const dx = to[0] - w.at[0], dy = to[1] - w.at[1], q = Math.hypot(dx, dy); if (q < .1) break; w.step(1 / 60, [dx / q * 1.8, dy / q * 1.8]); }
  const past = (w.at[0] - a[0]) * e[0] + (w.at[1] - a[1]) * e[1];
  if (past > l - .12 && Math.abs(w.at[2] - zb) < .35) continue;
  const by = new Map(); for (const h of [.1, .3, .6, .95, 1.2, 1.44, 1.65]) for (let k = 0; k < 32; k++) { const t = k * Math.PI / 16, q = solid.cast([w.at[0], w.at[1], w.at[2] + h], [Math.cos(t), Math.sin(t), 0], .36); if (q) { const n = q.kind ?? pack.parts[q.part].id; by.set(n, (by.get(n) ?? new Set()).add(h)); } }
  say(`stopped at ${f(w.at)}${w.ground ? '' : ' in the air'}; near ${[...by].map(([n, h]) => n + ' (' + [...h].join(' ') + ')').join(', ')}`);
}
// The round stair of the galleys is walked from step to step, from the galley on D past B to the boat deck.
{
  const S = SPIRAL, way0 = (S.post * 1.15 + S.r - .033) / 2 /* midway between the post and the stanchions: .56 m, and the body has .52 */, at = t => [S.x + way0 * Math.cos(t.turn * Math.PI / 180), S.y + way0 * Math.sin(t.turn * Math.PI / 180), t.z], mid = d => (S.door[d][0] + S.door[d][1]) / 2;
  const way = [[81.9, mid('D'), deckZ('D', 81.9)], ...spiralSteps(deckZ).slice(0, -1).map(at), [S.x + .14, S.y + .50, spiralTop(deckZ)], [mid('boat'), 3.5, spiralTop(deckZ)]] /* over the last step on its side to the door: its middle is .1 from the rail at its edge */, toB = [...way.slice(0, S.to[0][1] + 1), [mid('B'), 3.4, deckZ('B', S.x)]];
  for (const [name, path] of [['D to boat', way], ['D to B', toB]]) for (const up of [true, false]) {
    const list = up ? path : [...path].reverse(), w = new Walker(solid); tried++; let why = '';
    if (!w.place([list[0][0], list[0][1], list[0][2] + 1.62], 2.2) || Math.abs(w.at[2] - list[0][2]) > .35) why = `nothing to stand on at the start, floor at ${f(w.at)}`;
    for (const [n, to] of list.entries()) { if (why || !n) continue; let i = 0; for (; i < 240; i++) { const dx = to[0] - w.at[0], dy = to[1] - w.at[1], q = Math.hypot(dx, dy); if (q < .1) break; w.step(1 / 60, [dx / q * 1.2, dy / q * 1.2]); } if (i === 240 || Math.abs(w.at[2] - to[2]) > .45) why = `stopped at ${f(w.at)} on the way to ${f(to)}`; }
    if (why) { bad++; console.log(`round stair ${name} ${up ? 'up' : 'down'}: ${why}`); }
  }
}
console.log(bad, 'of', tried, 'climbs fail');

// Ladders. Nothing stops the body on one, so what stands in the way is looked
// for apart, and named without counting as a failure.
let fell = 0; const all = pack.ladders ?? [];
for (const l of all) {
  const w = new Walker(solid), [low, high] = w.floors(l), [x, y] = l.side, say = why => console.log(`ladder ${l.id} ${f(l.foot)} -> ${f(l.head)}: ${why}`);
  for (const up of [true, false]) {
    const from = up ? low : high, to = up ? high : low; let why = '';
    if (!from || !to) why = `no floor, or no room to stand on it, at the ${low ? 'head' : 'foot'}`;
    else if (!w.place([from[0], from[1], from[2] + 1.62], 2.2)) why = 'nothing to stand on at the start';
    else {
      // From below against the ladder, from above over the place where one hangs.
      const aim = up ? l.foot : [l.head[0] + x * .32, l.head[1] + y * .32], d = [aim[0] - w.at[0], aim[1] - w.at[1]], q = Math.hypot(...d), go = d.map(v => v / q * 2.3); let i = 0;
      for (; i < 2400 && !(w.ground && Math.abs(w.at[2] - to[2]) < .1); i++) w.step(1 / 60, w.on ? [(up ? -x : x) * 2.3, (up ? -y : y) * 2.3] : go);
      if (i === 2400) why = `stopped at ${f(w.at)}${w.on ? ' on the ladder' : ''}`;
    }
    if (why) { fell++; say((up ? 'up: ' : 'down: ') + why); }
  }
  const way = [0, 1, 2].map(i => l.head[i] - l.foot[i]), L = Math.hypot(...way), dir = way.map(v => v / L), met = new Set();
  for (const [a, b] of [[.32, 0], [.18, 0], [.5, 0], [.32, .18], [.32, -.18]]) {
    const at = (p, z) => [p[0] + x * a - y * b, p[1] + y * a + x * b, p[2] + z];
    for (const h of [solid.cast(at(l.foot, .1), dir, L), solid.cast(at(l.head, .05), [0, 0, 1], 1.7)]) if (h) met.add(h.kind ?? pack.parts[h.part].id);
  }
  if (met.size) say('in the way of the body: ' + [...met].join(', '));
}
if (all.length) console.log(fell, 'of', all.length * 2, 'ladder climbs fail');
