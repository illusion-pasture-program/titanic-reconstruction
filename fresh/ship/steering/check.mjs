// Would the steering gear run? The train and the parts of each object by works-check.mjs; what is
// new here: all objects of one engine, set down together and carried through the whole travel,
// asked for triangles that cross from one object into another.
//
//   node fresh/ship/steering/check.mjs [port|starboard] [near]
import {pathToFileURL} from 'node:url';
import {Ship, sub, cross, dot, unit} from '../core.mjs';
import {lineOf, stretch} from '../networks.mjs';
import {SETTINGS, loadProps, worksOf} from '../props.mjs';
import {STILL, through} from '../works.mjs';
import {check} from '../works-check.mjs';
import {HARD_OVER} from '../helm-log.mjs';
import {STROKE, TURNS, CRANK, ZC} from './numbers.mjs';

export const PARTS = ['steering-engine-bed', 'steering-engine-cylinders', 'steering-engine-wheels', 'steering-engine-motion', 'steering-engine-control', 'steering-telemotor', 'steering-hand-gear', 'steering-quadrant', 'steering-tiller', 'steering-tiller-spare', 'steering-stock', 'steering-carrier', 'steering-transmitter'];
// Where one object runs in another by design: a journal in its brass, a gland, a tooth in a gap.
export const JOINTS = [
  [/bed:still/, /motion:crank/, 'journals in the main bearings'], [/bed:still/, /wheels:(upright|across|fore)/, 'shafts in their bearings'],
  [/cylinders:still/, /motion:(head|valve)\d/, 'rods in their glands, slippers in the guides'], [/bed:still/, /motion:head\d/, 'slippers in the guides'],
  [/wheels:(across|upright|fore)/, /motion:crank|control:collar|quadrant:rudder/, 'teeth in gear, collar on the screw'], [/(bed|cylinders):still/, /control:(collar|valve|screw|control|nut)/, 'shafts in bearings, valve rod in its gland'],
  [/telemotor:still/, /control:ram/, 'ram in its cylinder'], [/control:still/, /control:/, 'shafts in their brackets'],
  [/carrier:still/, /stock:rudder/, 'stock in its bearing'], [/stock:rudder/, /transmitter:rudder/, 'arm clamped on the head of the stock'],[/(quadrant|tiller|tiller-spare|stock):rudder/, /(quadrant|tiller|tiller-spare|stock):rudder/, 'keyed or pinned together'],
];
const make = (props, name, w) => { const def = props.found.get(name).def, given = Object.fromEntries(Object.entries(w).filter(([k]) => k in def.options)), got = props.make(new Ship(), name, {with: given}); if (got.error) throw got.error; return {name: name.replace(/^steering-(engine-)?/, ''), W: worksOf(def, given), mesh: got.mesh, still: !!w.idle && /engine/.test(name)}; }; // an engine out of gear stands, while the quadrant goes past it

export async function load(side = 'port', {form = 'plain', idle = false} = {}) { SETTINGS.mesh = true; const props = await loadProps(); return PARTS.map(n => make(props, n, {side, idle, form})); }
// Object by object: train, and what crosses inside it.
export const single = list => list.filter(o => o.W && !o.still).flatMap(o => check(o.W, {mesh: o.mesh, steps: 13}).map(f => ({...f, what: `${o.name}: ${f.what}`})));

const T = 1e-7, plane = t => { const n = cross(sub(t[1], t[0]), sub(t[2], t[0])); return [n, dot(n, t[0])]; };
function crosses(a, b) { // edges of the one through the face of the other
  for (const [p, q] of [[a, b], [b, a]]) { const [n, d] = plane(q), l = Math.hypot(...n); if (l < 1e-12) return null; const s = p.map(v => (dot(n, v) - d) / l);
    for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; if (s[i] * s[j] >= 0 || Math.min(Math.abs(s[i]), Math.abs(s[j])) < T) continue; const k = s[i] / (s[i] - s[j]), x = p[i].map((v, c) => v + (p[j][c] - v) * k); if ([0, 1, 2].every(e => dot(cross(sub(q[(e + 1) % 3], q[e]), sub(x, q[e])), n) > 1e-9 * l)) return x; } }
  return null;
}
export function together(list, {steps = 9} = {}) {
  const found = new Map(), CELL = .12; let last = 0;
  for (let i = 0; i < steps; i++) {
    const r = -HARD_OVER + 2 * HARD_OVER * i / (steps - 1), all = [], grid = new Map();
    for (const o of list) {
      const v = o.W ? o.name === 'hand-gear' || o.still ? o.W.at(0) : o.W.drives.order ? o.W.at(r, {with: {order: -STROKE / 2 * r / HARD_OVER}}) : o.W.at(r) : null, P = o.W?.pose(v), at = o.W ? [STILL, ...o.W.names.map(k => P[k])] : [STILL], names = [o.tag ?? 'still', ...(o.W?.names ?? [])], {pos, idx, leaf} = o.mesh, pts = Array.from({length: pos.length / 3}, (_, n) => through(at[leaf?.[n] ?? 0], pos.slice(n * 3, n * 3 + 3)));
      for (let k = 0; k < idx.length; k += 3) all.push({id: `${o.name}:${names[leaf?.[idx[k]] ?? 0]}`, o: o.name, t: [pts[idx[k]], pts[idx[k + 1]], pts[idx[k + 2]]]});
    }
    last = all.length;
    all.forEach((e, n) => { const lo = [0, 1, 2].map(c => Math.min(e.t[0][c], e.t[1][c], e.t[2][c])), hi = [0, 1, 2].map(c => Math.max(e.t[0][c], e.t[1][c], e.t[2][c])); e.lo = lo; e.hi = hi; const near = new Set();
      for (let x = Math.floor(lo[0] / CELL); x <= hi[0] / CELL; x++) for (let y = Math.floor(lo[1] / CELL); y <= hi[1] / CELL; y++) for (let z = Math.floor(lo[2] / CELL); z <= hi[2] / CELL; z++) { const k = x * 1e6 + y * 1e3 + z, c = grid.get(k); if (c) { for (const m of c) near.add(m); c.push(n); } else grid.set(k, [n]); }
      for (const m of near) { const f = all[m]; if (f.o === e.o || f.id.endsWith(':still') && e.id.endsWith(':still') || f.id.endsWith(':run') && e.id.endsWith(':run') /* those: tools/runs-clash.mjs */) continue; const key = [f.id, e.id].sort().join(' | '); if (JOINTS.some(([a, b]) => a.test(f.id) && b.test(e.id) || a.test(e.id) && b.test(f.id))) continue; if ([0, 1, 2].some(c => f.lo[c] > e.hi[c] || f.hi[c] < e.lo[c])) continue; const x = crosses(f.t, e.t); if (x) { const h = found.get(key) ?? {n: 0, at: x, r}; h.n++; found.set(key, h); } } });
  }
  return found.size ? [...found].map(([k, h]) => ({ok: false, what: k, says: `${h.n} crossings, first at ${h.at.map(v => v.toFixed(3)).join(', ')} with the rudder at ${h.r.toFixed(0)} degrees`})) : [{ok: true, what: 'nothing of one object passes through another', says: `${steps} positions, ${last} triangles`}];
}
// The pipes, cables and shafts that come to the gear, as thick as they are, in the frame of the
// machine: what they go through, they go through by mistake. The last .09 before a joint is left out.
export const RUNS = ['steam/steering', 'steam/steering-exhaust', ...['port', 'starboard'].flatMap(n => ['steam/steering-branch/' + n, 'steam/steering-exhaust-branch/' + n]), ...['a', 'b'].flatMap(k => ['signal/telemotor-pipe/' + k, 'signal/telemotor-branch/' + k]), 'signal/helm-indicator', 'el/fixed/cable/helm-transmitter', 'signal/after-wheel/rod-2'];
export const pipes = () => RUNS.map(id => {
  const w = lineOf(id), {line} = stretch(id, .09, w.length - .09), r = w.sec.d / 2 * .98, near = line.filter((p, i) => Math.min(p[0], line[i + 1]?.[0] ?? 99, line[i - 1]?.[0] ?? 99) < 7.6), pos = [], idx = [], n = 8;
  near.forEach((p, i) => { const a = near[Math.max(0, i - 1)], b = near[Math.min(near.length - 1, i + 1)], d = unit(sub(b, a)), X = unit(Math.abs(d[2]) > .8 ? cross(d, [1, 0, 0]) : cross(d, [0, 0, 1])), Y = cross(d, X); for (let k = 0; k < n; k++) { const t = k / n * 2 * Math.PI; pos.push(...p.map((v, c) => v + r * (X[c] * Math.cos(t) + Y[c] * Math.sin(t)) - [CRANK.x, 0, ZC][c])); if (i) { const k1 = (k + 1) % n, o = i * n; idx.push(o - n + k, o - n + k1, o + k1, o - n + k, o + k1, o + k); } } });
  return {name: id, tag: 'run', W: null, mesh: {pos, idx}};
});
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const a = process.argv.slice(2), side = a.includes('starboard') ? 'starboard' : 'port', list = await load(side, {form: a.includes('near') ? 'near' : 'plain', idle: side === 'starboard'}), facts = [...single(list), ...together([...list, ...pipes()])];
  for (const f of facts) if (!f.ok || a.includes('all')) console.log(`${f.ok ? 'ok ' : 'NO '} ${f.what}: ${f.says}`); console.log(`${facts.filter(f => f.ok).length} of ${facts.length} hold, ${side}; ${TURNS.crank.toFixed(1)} turns of the crank from hard over to hard over`);
}
