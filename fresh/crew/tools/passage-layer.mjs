// Lifts what hangs in a passage into one layer right under the beams, so that a flat lining can go in
// under it: node fresh/crew/tools/passage-layer.mjs <folder with a copy of the lists> <deck> <x0> <x1> <y0> <y1> <lining> --as <who>
//
// For trials, on a copy only. A run that goes along the passage and hangs lower than the lining allows is
// lifted until its upper side is .02 under the beams, with a set at each end of the stretch, outside the
// lining. What branches off it follows. What crosses the passage is left alone: the branches of the water
// pipes go up between two beams already. It says what still hangs too low, and why: that decides the height.
import {readFileSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {entries, LISTS} from '../../ship/networks.mjs';
import {work} from '../../ship/systems.mjs';
import {deckZ} from '../../ship/plan.mjs';
import {footOver} from '../../ship/overhead.mjs';

const args = process.argv.slice(2).filter((a, i, l) => a !== '--as' && l[i - 1] !== '--as'), [DIR, d] = args, [x0, x1, y0, y1, lining] = args.slice(2).map(Number);
if (/crew[\\/]runs/.test(DIR) || process.env.FRESH_RUNS !== DIR) throw Error('only on a copy, and with FRESH_RUNS set to it');
const AIR = .02, BOARD = .015, SET = .4, foot = x => deckZ(d, x) + footOver(d, x), r4 = v => +v.toFixed(4), list = v => v == null ? [] : [v].flat();
const all = entries(), inP = p => p[0] > x0 && p[0] < x1 && p[1] > y0 && p[1] < y1, moved = new Map(), stuck = [];
const at = (P, x) => { for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]]; if (Math.abs(b[0] - a[0]) > .01 && (a[0] - x) * (b[0] - x) <= 0) return a.map((v, k) => v + (b[k] - v) * (x - a[0]) / (b[0] - a[0])); } return null; };
for (const e of all) {
  if (!e.path || e.inside) continue; const h = Array.isArray(e.size) ? e.size[1] : e.size?.d ?? e.size ?? 0, w = work(e), low = [];
  for (let i = 1; i < w.line.length; i++) { const a = w.line[i - 1], b = w.line[i], m = a.map((v, k) => (v + b[k]) / 2); for (const p of [a, b, m]) { const up = p[2] - h / 2 - deckZ(d, p[0]); if (inP(p) && up > 1.6 && up < footOver(d, p[0]) && up < lining + BOARD) low.push([p, up, Math.abs(b[0] - a[0]) > .9 * Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])]); } }
  if (!low.length) continue;
  const top = x => foot(x) - AIR - h / 2, along = e.path.every(p => !inP(p) || Math.abs(p[1] - e.path.find(inP)?.[1]) < .01) && low.some(l => l[2]) && Math.max(...e.path.filter(inP).map(p => p[0]), -1) - Math.min(...e.path.filter(inP).map(p => p[0]), 999) > 2 | Math.abs(e.path.at(-1)[0] - e.path[0][0]) > 2; // a dip on the way is taken out
  const down = [e.path[0], e.path.at(-1)].some(p => inP(p) && p[2] - deckZ(d, p[0]) < 2.1); // it goes down to a box or a switch on the wall
  if (!along || down || e.sys === 'air') { const l = low.sort((a, b) => a[1] - b[1])[0]; stuck.push(`${e.id}: +${l[1].toFixed(3)} at x ${l[0][0].toFixed(2)} y ${l[0][1].toFixed(2)}, ${along ? 'along' : 'across, down or bent'}, ${JSON.stringify(e.size)}`); continue; }
  // Along the path in its own order: a run may double back elsewhere. Each corner keeps its bend.
  const P = e.path, cut = [x0 - .1 - SET, x0 - .1, x1 + .1, x1 + .1 + SET], in1 = p => p[1] > y0 && p[1] < y1, out = [], bends = [], one = Array.isArray(e.bend) ? e.bend.find(Boolean) : e.bend;
  const dy = ['fresh', 'salt'].includes(e.sys) ? +(process.env.ASIDE ?? 0) : 0; // ASIDE=.14: the water pipes move that far to port as well, to make room for a duct
  const put = (q, hi, b = one) => { const v = [r4(q[0]), r4(q[1] + (hi ? dy : 0)), r4(hi ? top(q[0]) : q[2])], l = out.at(-1); if (l && Math.hypot(...v.map((k, j) => k - l[j])) < .001) return; /* a dip that is taken out leaves its two corners in one place */ out.push(v); bends.push(b); };
  P.forEach((p, i) => { const a = P[i - 1];
    if (a && in1(a) && in1(p)) { const dir = Math.sign(p[0] - a[0]); for (const k of dir > 0 ? [0, 1, 2, 3] : [3, 2, 1, 0]) if (dir && (cut[k] - a[0]) * dir > 0 && (p[0] - cut[k]) * dir > 0) put(a.map((v, q) => v + (p[q] - v) * (cut[k] - a[0]) / (p[0] - a[0])), k === 1 || k === 2); }
    const high = in1(p) && p[0] >= cut[1] && p[0] <= cut[2], set = in1(p) && !high && p[0] > cut[0] - .15 && p[0] < cut[3] + .15; if (set && i && i < P.length - 1) return;
    put(p, high, Array.isArray(e.bend) ? e.bend[i - 1] : one); });
  moved.set(e.id, {old: P.map(p => p.slice()), path: out, bend: Array.isArray(e.bend) ? bends.slice(1, -1) : e.bend});
}
// Ends that lay on a lifted run go up with it.
const lift = p => { for (const {old, path} of moved.values()) { const a = at(old, p[0]) ?? old.find(q => Math.hypot(...q.map((v, k) => v - p[k])) < .012); if (!a || Math.hypot(...a.map((v, k) => v - p[k])) > .02) continue; const b = at(path, p[0]) ?? [path[0], path.at(-1)].find(q => Math.abs(q[0] - p[0]) < .01); if (b && Math.abs(b[2] - a[2]) > .001) return [p[0], r4(p[1] + b[1] - a[1]), r4(b[2] + p[2] - a[2])]; } return null; };
let n = 0, ends = 0; const named = new Set(all.filter(e => moved.has(e.id)).flatMap(e => [...list(e.from), ...list(e.to)])); // what a lifted run hangs on
for (const name of LISTS) {
  const file = `${DIR}/${name}.json`; let text; try { text = readFileSync(file, 'utf8'); } catch { continue; }
  const out = text.split('\n').map(line => { const m = /^\s*\{"id":\s*"([^"]+)"/.exec(line); if (!m) return line; const tail = /,\s*$/.test(line), e = JSON.parse(line.replace(/,\s*$/, '')), was = JSON.stringify(e);
    if (moved.has(e.id)) { e.path = moved.get(e.id).path; e.bend = moved.get(e.id).bend; n++; }
    else { const kin = new Set([e.id, ...list(e.from), ...list(e.to), ...list(e.needs)]), near = [...kin].some(id => moved.has(id)) || named.has(e.id); if (e.path && near) for (const i of [0, e.path.length - 1]) { const q = lift(e.path[i]); if (q) { const n = e.path[i ? i - 1 : 1], was = e.path[i]; if (Math.hypot(n[0] - was[0], n[1] - was[1]) < .004) n[1] = r4(n[1] + q[1] - was[1]); e.path[i] = q; ends++; } } if (e.joints) for (const [k, p] of Object.entries(e.joints)) if (Array.isArray(p)) { const q = lift(p); if (q) { e.joints[k] = q; ends++; } } }
    const now = JSON.stringify(e); return now === was ? line : now + (tail ? ',' : ''); }).join('\n');
  if (out !== text) { writeFileSync(file, out); console.log(`${name}: written`); }
}
console.log(`${moved.size} runs to lift, ${n} lifted, ${ends} ends went with them`); for (const id of moved.keys()) console.log('  up', id); console.log(`${stuck.length} still too low for a lining at ${lining}:`); for (const s of stuck) console.log('  ' + s);
