// Side lights stand midway between two frames, so that no hole breaks a row of rivets.
//
// The owner saw it in the photographs: not one light interrupts a riveted row. A frame can
// not be cut for a cabin's light, and the row that holds the plating to it runs down on each
// side of the hole. The readings agree without having been asked. The large lights of C,
// taken from photographs, gather on the middle of the frame space (.9 of 1), and so do D
// and E where good sheets gave them. The rows traced from small plans (E, F, G, the ends of
// D) stood anywhere in it, which is the error of the tracing: up to half a space. The ends of
// D have since been read in photographs (D_SIDE in plan.mjs) and stand in the middle too.
//
// Every light goes to the nearest free middle, its row keeping its order: two lights at one
// height never share a space. Heights follow the sheer. crew/tools/ports-clear.mjs checks.
import {readFileSync} from 'node:fs';

const X = Object.values(JSON.parse(readFileSync(new URL('./frames.json', import.meta.url), 'utf8')).x).sort((a, b) => a - b);
export const MIDDLES = X.slice(1).map((x, i) => (x + X[i]) / 2);
const R = v => Math.round(v * 1e4) / 1e4, SPAN = 3;

// The nearest middles for stations in rising order, each used once, with the least sum of
// squared moves. Stations beyond the last frame at either end stay.
export function middlesFor(stations, middles = MIDDLES) {
  const first = X[0] - .2, last = X.at(-1) + .2, inside = stations.map(x => x > first && x < last), S = stations.filter((_, i) => inside[i]);
  let states = new Map([[-1, {cost: 0, way: []}]]);
  for (const x of S) {
    const near = middles.map((m, i) => [Math.abs(m - x), i]).sort((a, b) => a[0] - b[0]).slice(0, SPAN * 2 + 1), next = new Map();
    for (const [d, i] of near) for (const [last, s] of states) if (i > last) { const cost = s.cost + d * d, old = next.get(i); if (!old || cost < old.cost) next.set(i, {cost, way: [...s.way, i]}); }
    if (!next.size) throw new Error(`no free frame space for a light at ${x}`); states = next;
  }
  const best = [...states.values()].reduce((a, b) => b.cost < a.cost ? b : a).way; let n = 0;
  return stations.map((x, i) => inside[i] ? R(middles[best[n++]]) : x);
}

export const framed = p => p.d === 'C' && p.kind === 'box';
export const MOVED = [];
export function betweenFrames(data) {
  const height = (d, x) => { const at = data.strips[d].flatMap(s => s.at), i = Math.min(at.length - 1, Math.max(1, at.findIndex(p => p[0] >= x))), [a, b] = [at[i - 1], at[i]]; return b[0] - a[0] < 1e-6 ? a[2] : a[2] + (b[2] - a[2]) * (x - a[0]) / (b[0] - a[0]); };
  const rows = [];
  // A row is what stands at one height on one deck and side: pairs one over the other are two.
  // The tall windows of C aft stay where H1559 has them: 1.37 apart, a frame space and a half,
  // and .76 broad, so every other one stands on a frame, which was cut and framed for it.
  for (const p of data.ports.filter(p => !framed(p)).sort((a, b) => a.x - b.x)) {
    const same = r => r.d === p.d && r.side === p.side && Math.abs(r.last.h - p.h) < .35 && p.x - r.last.x > .3;
    const row = rows.filter(same).sort((a, b) => Math.abs(a.last.h - p.h) - Math.abs(b.last.h - p.h))[0]; if (row) { row.ports.push(p); row.last = p; } else rows.push({d: p.d, side: p.side, last: p, ports: [p]});
  }
  for (const {ports} of rows) middlesFor(ports.map(p => p.x)).forEach((x, i) => {
    const p = ports[i], by = x - p.x; if (Math.abs(by) < .0005) return;
    MOVED.push({id: p.id, d: p.d, side: p.side, from: p.x, to: x, by: R(by)}); p.z = R(p.z + height(p.d, x) - height(p.d, p.x)); p.read = p.x; p.x = x;
  });
}
