// What stands in the room of a hand-worked watertight door: runs, partitions, fittings.
// By hand: node fresh/crew/tools/hand-doors.mjs [name] [--boxes]
//          node fresh/crew/tools/hand-doors.mjs --write    door, rod and deck plate into runs/openings.json
import {readFileSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {plan} from '../../ship/plan.mjs';
import {entries} from '../../ship/networks.mjs';
import {work} from '../../ship/systems.mjs';
import {SITES, GEAR, boxesOf} from '../../ship/trades/hand-doors-sites.mjs';

const TOUCH = .003;
const cuts = (a, b, B, r) => { let lo = 0, hi = 1; for (let i = 0; i < 3; i++) { const d = b[i] - a[i], p = B[i] - r, q = B[i + 3] + r; if (Math.abs(d) < 1e-9) { if (a[i] <= p || a[i] >= q) return false; continue; } let s = (p - a[i]) / d, t = (q - a[i]) / d; if (s > t) [s, t] = [t, s]; lo = Math.max(lo, s); hi = Math.min(hi, t); if (lo >= hi) return false; } return true; };

// Runs that enter plate, guides or shaft: {door, run, part: gear | shaft}.
export function runsIn(all = entries(), sites = SITES) {
  const out = [], own = sites.map(s => ({s, B: boxesOf(s)}));
  for (const e of all) {
    if (!e.path || ['steel', 'rig', 'coal', 'door'].includes(e.sys) || e.id.startsWith('signal/doors/')) continue;
    if (!own.some(({s}) => e.path.some((p, i) => i && Math.min(p[0], e.path[i - 1][0]) < s.x + 1 && Math.max(p[0], e.path[i - 1][0]) > s.x - 1))) continue;
    const w = work(e), up = (w.sec.d ?? Math.min(w.sec.w, w.sec.h)) / 2;
    for (const {s, B} of own) for (const part of ['gear', 'shaft']) if (w.line.some((p, i) => i && cuts(w.line[i - 1], p, B[part], up - TOUCH))) out.push({door: s.id, run: e.id, part, over: Math.min(...w.line.flatMap((p, i) => i && cuts(w.line[i - 1], p, B[part], up - TOUCH) ? [Math.min(p[2], w.line[i - 1][2])] : [])) - s.z, r: up});
  }
  return out;
}
// Partitions of the houses that run into the bulkhead across the way of the plate.
export function wallsIn(sites = SITES) {
  const out = [];
  for (const s of sites) { const B = boxesOf(s).gear; for (const q of plan.houses[s.d]?.walls ?? []) {
    const m = [q.p[0], q.q[0]].sort((a, b) => a - b), n = [q.p[1], q.q[1]].sort((a, b) => a - b);
    const beside = n[1] + .05 > s.shaft[1] - .09 && n[0] - .05 < s.shaft[1] + .09, deep = beside ? GEAR.deep : GEAR.slot, from = s.face > 0 ? s.x : s.x - deep; // the pinions stand out farther than plate and guides
    if (m[1] > from + .06 && m[0] < from + deep - .06 && m[1] - m[0] > .06 && n[1] + .05 > B[1] + .02 && n[0] - .05 < B[4] - .02) out.push({door: s.id, room: q.room, p: q.p, q: q.q, opening: q.opening?.type});
  } }
  return out;
}

// The three entries of a door in runs/openings.json: door, rod and deck plate, as they stand.
export function linesOf(s, old = {}) {
  const r = v => +v.toFixed(3), [x, y] = s.shaft, top = [x, y, s.deck + .018].map(r), deck = [x, y, s.deck].map(r), foot = [x, y, s.z + .05].map(r), id = `door/${s.id}`, model = 'builder\'s model SLR3033, Greenwich';
  const {unbuilt: _, ...door} = old.door ?? {}, side = s.go > 0 ? 'port' : 'starboard';
  return [
    {...door, id, at: [s.x, s.y, s.z].map(r), slide: 'side', joints: {rod: foot}, part: `hand-doors/${s.id}`, evidence: `British report, table and text; Shipbuilder 1911 p0217; Plates IV and V; H1598; ${model}`, note: `Slides level, to ${side}, on the ${s.face > 0 ? 'forward' : 'after'} face: ${s.why}. Inferred, but for bulkhead K starboard.`},
    {...old.rod, id: id + '-rod', from: [id + '-plate'], path: [top, foot], size: .046, hold: {at: [r(top[2] - s.z - s.h - .11)], by: 'bearing', dir: [-s.face, 0, 0], reach: .14}, through: [{what: `deck ${s.up}`, at: deck, by: 'deck plate', d: .16}], part: `hand-doors/${s.id}`, evidence: `British report: worked at the door and from the deck above; ${model}`, note: 'One upright shaft with two pinions. That it stood so is after the model, of a ship not named; size and place inferred.'},
    {...old.plate, id: id + '-plate', at: top, part: `hand-doors/${s.id}`, evidence: `British report; ${model}`, note: 'Worked by a box spanner, .457 m of the plate for each turn.'},
  ];
}
function write() {
  const file = process.env.FRESH_RUNS ? join(process.env.FRESH_RUNS, 'openings.json') : new URL('../runs/openings.json', import.meta.url), all = JSON.parse(readFileSync(file, 'utf8')), get = id => all.findIndex(e => e.id === id); let n = 0;
  for (const s of SITES) { const at = ['', '-rod', '-plate'].map(k => get(`door/${s.id}${k}`)), now = linesOf(s, {door: all[at[0]], rod: all[at[1]], plate: all[at[2]]}); at.forEach((i, k) => { if (i < 0) throw Error(`runs/openings.json has no ${now[k].id}`); if (JSON.stringify(all[i]) !== JSON.stringify(now[k])) { all[i] = now[k]; n++; } }); }
  if (n) writeFileSync(file, '[\n' + all.map(e => JSON.stringify(e)).join(',\n') + '\n]\n'); console.log(`${n} entries written`);
}

const main = import.meta.url === pathToFileURL(process.argv[1] ?? '').href;
if (main && process.argv.includes('--write')) write();
else if (main) {
  const re = new RegExp(process.argv.slice(2).find(a => !a.startsWith('--')) ?? '.'), runs = runsIn(), walls = wallsIn();
  for (const s of SITES.filter(s => re.test(s.id))) {
    const B = boxesOf(s), f = b => b.map(v => v.toFixed(2)).join(', ');
    console.log(`${s.id}  ${s.face > 0 ? 'forward' : 'after'} face, to ${s.go > 0 ? 'port' : 'starboard'}\n   gear [${f(B.gear)}]\n   shaft [${f(B.shaft)}]`);
    if (process.argv.includes('--boxes')) continue;
    for (const r of runs.filter(r => r.door === s.id)) console.log(`   ${r.part}: ${r.run}  ${r.over.toFixed(2)} over the sill, r ${r.r.toFixed(3)}`);
    for (const w of walls.filter(w => w.door === s.id)) console.log(`   wall: ${w.room} ${w.p.map(v => v.toFixed(2))} > ${w.q.map(v => v.toFixed(2))} ${w.opening ?? ''}`);
  }
  console.log(`${SITES.length} doors, ${runs.length} passages of runs, ${walls.length} partitions in the way`);
}
