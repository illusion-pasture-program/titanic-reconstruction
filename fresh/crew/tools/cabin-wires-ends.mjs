// Brings the ends of the cabins' cables to where their pushes, switches and heaters now stand, when the rule has moved
// those a little along their wall. What moved farther, or cannot follow, is told: cabin-wires-runs.mjs lays that anew.
//
//   FRESH_RUNS=<folder with a copy> node fresh/crew/tools/cabin-wires-ends.mjs
//
// Writes only to a copy. The upright piece at the end goes along with its thing, and with it the starts of the branches on it.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {writeFileSync} from './runs-lock.mjs';
import {RUNS_AT, entries} from '../../ship/networks.mjs';
import {CABINS, fittings} from '../../ship/trades/cabin-wires-rule.mjs';
import {work} from '../../ship/systems.mjs';
import {clashes} from './runs-clash.mjs';
import {field} from './steel-cross.mjs';

const dir = fileURLToPath(RUNS_AT); if (resolve(dir) === resolve(fileURLToPath(new URL('../runs/', import.meta.url)))) { console.error('Prepare it on a copy: FRESH_RUNS=<folder>'); process.exit(1); }
const FAR = .20, NEAR = .0105, r4 = v => Math.round(v * 1e4) / 1e4, len = (a, b) => Math.hypot(...a.map((v, k) => v - b[k])), list = v => v == null ? [] : [v].flat();
const file = resolve(dir, 'electrical-cabins.json'), text = readFileSync(file, 'utf8'), J = JSON.parse(text), E = new Map(J.entries.map(e => [e.id, e])), kids = new Map();
for (const e of J.entries) for (const k of list(e.from)) (kids.get(k) ?? kids.set(k, []).get(k)).push(e);
const at = new Map([...CABINS.keys()].map(fittings).flatMap(f => [...f.push.map((p, i) => [`signal/bell/push/${f.id}-${i + 1}`, p.at]), ...f.heater ? [[`el/heater/${f.id}`, f.heater.at]] : [], ...f.switch ? [[`el/switch/${f.id}`, f.switch.at]] : []]));
const onLine = (P, p) => { for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = len(a, b) || 1, t = Math.max(0, Math.min(1, a.reduce((s, v, k) => s + (p[k] - v) * (b[k] - v), 0) / l / l)); if (len(p, a.map((v, k) => v + (b[k] - v) * t)) < NEAR) return i; } return 0; };

const others = entries().filter(e => !E.has(e.id)), steel = field(), first = new Map(clashes([...others, ...J.entries]).map(c => [c.a + ' | ' + c.b, c.deep])), touched = new Set(), failed = [];
// The end of `e` (its last point, or its first) goes by D; every corner that stands in one upright line with it goes too.
function carry(e, tail, D, undo, depth = 0) {
  if (depth > 6 || !e.path) return false; undo.push([e, structuredClone(e.path)]); const old = structuredClone(e.path), P = structuredClone(old), n = P.length, k = [0, 1, 2].reduce((m, i) => Math.abs(D[i]) > Math.abs(D[m]) ? i : m, 0), order = [...P.keys()]; if (tail) order.reverse();
  let stop = 0; while (stop < n && Math.abs(old[order[stop]][k] - old[order[0]][k]) < .012) stop++; if (stop === n) return false; // no leg along the wall that could be longer or shorter
  for (let i = 0; i < stop; i++) P[order[i]] = P[order[i]].map((v, j) => r4(v + D[j])); e.path = P; if (work(e).bad.length) return false; touched.add(e.id);
  for (const c of kids.get(e.id) ?? []) if (c.path) { const i = onLine(old, c.path[0]); if (i && !onLine(P, c.path[0]) && !carry(c, false, D, undo, depth + 1)) return false; }
  return true;
}
// Else only the foot of the last leg goes over, where that is so long that the cable leans by less than 3.5 degrees; no branch may sit on it.
function lean(e, tail, D, undo) {
  for (const [q, path] of undo.splice(0).reverse()) q.path = path; const P = structuredClone(e.path), i = tail ? P.length - 1 : 0, j = tail ? i - 1 : 1; if (P.length < 2 || Math.hypot(...D) > .061 * len(P[i], P[j])) return false;
  const old = e.path; undo.push([e, old]); P[i] = P[i].map((v, k) => r4(v + D[k])); e.path = P; if (work(e).bad.length || (kids.get(e.id) ?? []).some(c => c.path && onLine(old, c.path[0]) && !onLine(P, c.path[0]))) return false; touched.add(e.id); return true;
}
let n = 0, moved = 0; for (const [id, p] of at) { const t = E.get(id); if (!t) continue; const D = p.slice(0, 3).map((v, i) => v - t.at[i]), far = Math.hypot(...D); if (far < .002) continue; n++;
  const e = E.get(list(t.from)[0]), undo = [], was = {at: t.at, joints: t.joints}; if (far > FAR || !e?.path) { failed.push(`${id}: ${far > FAR ? 'moved ' + far.toFixed(2) : 'no cable'}`); continue; }
  const tail = len(e.path.at(-1), t.at) <= len(e.path[0], t.at); let ok = carry(e, tail, D, undo) || lean(e, tail, D, undo), no = ok ? '' : 'the cable has no leg along the wall, or no room for its bend';
  if (ok) for (const [q, path] of undo) { const now = steel(q).length; const P = q.path; q.path = path; const before = steel(q).length; q.path = P; if (now > before) { ok = false; no = 'steel'; } }
  if (!ok) { for (const [q, path] of undo.reverse()) q.path = path; failed.push(`${id}: ${no}`); continue; }
  t.at = p.slice(0, 3).map(r4); if (t.joints) t.joints = Object.fromEntries(Object.entries(t.joints).map(([k, q]) => [k, q.map((v, i) => r4(v + D[i]))])); moved++; void was; }
const worse = clashes([...others, ...J.entries]).filter(c => c.deep > (first.get(c.a + ' | ' + c.b) ?? 0) + .002);
console.log(`${n} things had moved; ${moved} wires follow, ${touched.size} cables changed; ${failed.length} to be laid anew; ${worse.length} new contacts between runs`); for (const f of failed.slice(0, 40)) console.log('  ', f); for (const c of worse.slice(0, 20)) console.log('   contact', c.a, c.b, c.deep.toFixed(3), c.at.map(v => v.toFixed(2)).join(','));
const by = new Map(J.entries.map(e => [e.id, e])); writeFileSync(file, text.split('\n').map(l => { const c = l.endsWith(',') ? ',' : '', b = c ? l.slice(0, -1) : l; if (!b.startsWith('{"id"')) return l; return JSON.stringify(by.get(JSON.parse(b).id)) + c; }).join('\n'));
