// No pipe, duct or cable goes through the opening of a door. A run passes a bulkhead beside
// the door or over its head, by its own flange: H1598 (Olympic, E at bulkhead K) has three
// pipes at 2.27 to 2.37 over a door whose head is at 2.05.
//
//   node fresh/crew/tools/doorways.mjs              how many, by door
//   node fresh/crew/tools/doorways.mjs --list [re]  every passage, or those with `re`
//
// Two sorts of door: the watertight ones (crew/runs/openings.json) and every door and
// loading port in the walls of the houses (plan.houses). The whole section of the run counts,
// with its lagging, and not only its middle line. Let off are only `serves`: what works the
// door itself.
import {pathToFileURL} from 'node:url';
import {plan, deckZ} from '../../ship/plan.mjs';
import {entries, listOf, WALKER} from '../../ship/networks.mjs';
import {SITES, boxesOf} from '../../ship/trades/hand-doors-sites.mjs';
import {work} from '../../ship/systems.mjs';

export const TOUCH = .005; // so much may the lagging come over the edge of the opening
const HEAD = 2.02;         // where the plan gives no height: as cabins.mjs draws it

// Every opening as {id, wt, a, b: ends across, z0, z1, d}.
export function doors() {
  const out = [];
  for (const e of listOf('openings').values()) if (/^(drop|hand) door$/.test(e.what)) { const [x, y, z] = e.at, [w, h] = e.size; out.push({id: e.id, wt: true, a: [x, y - w / 2], b: [x, y + w / 2], z0: z /* the place of a door is the middle of its sill */, z1: z + h}); }
  const seen = new Set();
  for (const d in plan.houses) for (const w of plan.houses[d].walls) {
    const o = w.opening; if (!o || !['door', 'loading'].includes(o.type)) continue;
    const m = [(w.p[0] + w.q[0]) / 2, (w.p[1] + w.q[1]) / 2], k = d + m.map(v => v.toFixed(2)); if (seen.has(k)) continue; seen.add(k); // a wall between two rooms stands twice
    const z = deckZ(d, m[0]) + (o.sill ?? 0); out.push({id: `${d}/${w.room}@${m.map(v => v.toFixed(2))}`, wt: false, a: w.p, b: w.q, z0: z, z1: z + (o.height ?? HEAD), d});
  }
  return out;
}

// The openings as bodies that stand in the way of a run, like a member of the steel: for the
// tools that lead runs round things (runs-steel.mjs). DEEP to each side of the wall.
const DEEP = .06;
// With them go the plates, guides and shafts of the doors worked by hand, and over every flight
// of stairs the room in which a man walks (WALKER in ship/networks.mjs).
const block = (id, what, [x0, y0, z0, x1, y1, z1]) => { const x = (x0 + x1) / 2, z = (z0 + z1) / 2, h = (z1 - z0) / 2, d = (x1 - x0) / 2; return {id, what, path: [[x, y0, z], [x, y1, z]], side: [0, 0, 1], section: [[-h, -d, h, d]]}; };
const gears = () => SITES.flatMap(s => { const B = boxesOf(s); return ['gear', 'shaft'].map(k => block(`hand-door/${s.id}/${k}`, 'doorway', B[k])); });
export const flights = () => [...plan.runs, ...plan.halls.map(h => ({id: `${h.c.name}-${h.c.from}${h.c.to}`, c: h.c}))].flatMap(r => (r.c?.flights ?? []).map((f, i) => ({...f, id: `${r.id}/${i}`})));
const walks = () => flights().map(f => {
  const [x0, y0] = f.start, dx = f.finish[0] - x0, dy = f.finish[1] - y0, l = Math.hypot(dx, dy), up = f.hi - f.lo, c = l / Math.hypot(l, up), m = (WALKER.over + WALKER.head) / 2, h = (WALKER.head - WALKER.over) / 2 * c, w = WALKER.across, at = t => [x0 + dx * t, y0 + dy * t, f.lo + up * t + m], cut = Math.min(.4, h * up / l / l / 2);
  return {id: `stair/${f.id}`, what: 'stair', path: [at(cut), at(1 - cut)], side: [0, 0, 1], section: [[-h, -w, h, w]]};
});
export const doorways = () => [...openings(), ...gears(), ...walks()];
const openings = () => doors().filter(o => Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1]) > .05).map(o => { const h = (o.z1 - o.z0) / 2, z = (o.z0 + o.z1) / 2; return {id: `doorway/${o.id}`, what: 'doorway', wt: o.wt, path: [[...o.a.slice(0, 2), z], [...o.b.slice(0, 2), z]], side: [0, 0, 1], section: [[-h, -DEEP, h, DEEP]]}; });
// What works a door itself passes by it.
export const serves = e => e.sys === 'door' || e.id.startsWith('signal/doors/');

// The runs that come into the opening where they go through its wall.
export function through(runs = entries(), openings = doors()) {
  const out = [], cells = new Map(), sq = v => Math.floor(v / 2);
  for (const o of openings) { o.w = Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1]); if (o.w < .05) continue; o.t = [(o.b[0] - o.a[0]) / o.w, (o.b[1] - o.a[1]) / o.w]; const m = [(o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2]; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const k = `${sq(m[0]) + i},${sq(m[1]) + j}`; if (!cells.has(k)) cells.set(k, new Set()); cells.get(k).add(o); } }
  for (const e of runs) {
    if (!e.path || ['steel', 'rig', 'coal'].includes(e.sys)) continue;
    const w = work(e), rad = w.sec.d ? [w.sec.d / 2, w.sec.d / 2] : [Math.max(w.sec.w, w.sec.h) / 2, Math.min(w.sec.w, w.sec.h) / 2], met = new Map();
    for (let i = 1; i < w.line.length; i++) {
      const a = w.line[i - 1], b = w.line[i], near = new Set();
      for (let x = sq(Math.min(a[0], b[0])); x <= sq(Math.max(a[0], b[0])); x++) for (let y = sq(Math.min(a[1], b[1])); y <= sq(Math.max(a[1], b[1])); y++) for (const o of cells.get(`${x},${y}`) ?? []) near.add(o);
      for (const o of near) {
        const side = p => (p[0] - o.a[0]) * -o.t[1] + (p[1] - o.a[1]) * o.t[0], u = side(a), v = side(b); if (u > 0 === v > 0) continue;
        const k = u / (u - v), p = a.map((q, n) => q + (b[n] - q) * k), s = (p[0] - o.a[0]) * o.t[0] + (p[1] - o.a[1]) * o.t[1];
        // A flat tray or duct has its broad side level here, so its least half counts upward.
        if (s < -rad[0] + TOUCH || s > o.w + rad[0] - TOUCH || p[2] - rad[1] > o.z1 - TOUCH || p[2] + rad[1] < o.z0 + TOUCH) continue;
        if (!met.has(o)) met.set(o, p);
      }
    }
    for (const [o, p] of met) if (!(e.sys === 'door' || e.id.startsWith('signal/doors/')) || !o.wt) out.push({run: e.id, by: e.by, door: o.id, wt: o.wt, at: p, over: p[2] - o.z0, head: o.z1 - o.z0, r: rad[1]});
  }
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const i = process.argv.indexOf('--list'), re = i < 0 ? null : new RegExp(process.argv[i + 1] ?? '.'), all = doors(), hits = through(entries(), all), by = new Map();
  for (const h of hits) by.set(h.door, [...by.get(h.door) ?? [], h]);
  if (re) for (const h of hits.filter(h => re.test(h.run) || re.test(h.door)).sort((a, b) => a.door < b.door ? -1 : 1)) console.log(`${h.door}  ${h.run}  ${h.at.map(v => v.toFixed(2)).join(' ')}  ${h.over.toFixed(2)} over the sill, head ${h.head.toFixed(2)}, r ${h.r.toFixed(3)}`);
  else for (const [d, l] of [...by].sort((a, b) => b[1].length - a[1].length)) console.log(String(l.length).padStart(4), d);
  const n = w => hits.filter(h => h.wt === w).length, k = w => new Set(hits.filter(h => h.wt === w).map(h => h.door)).size;
  console.log(`${all.filter(d => d.wt).length} watertight doors: ${n(true)} runs through ${k(true)} of them; ${all.filter(d => !d.wt).length} other doorways: ${n(false)} runs through ${k(false)}`);
  process.exit(hits.length ? 1 : 0);
}
