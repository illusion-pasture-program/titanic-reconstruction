// The mender of runs-steel.mjs by several hands: the ship is cut by length into as many parts,
// and each hand leads the runs of its part round steel and doorways. What they found is
// written to one file, which runs-finish.mjs puts into the lists:
//
//   node fresh/crew/tools/runs-steel-hands.mjs out.json [hands] [re]
//   node fresh/crew/tools/runs-finish.mjs --moved out.json
//
// With --runs the hands lead the runs round each other (runs-clash.mjs), never into steel.
//
// A way of one hand that lies in a new way of another is left out: the next call tries again.
import {fork} from 'node:child_process';
import {writeFileSync, readFileSync, unlinkSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {entries} from '../../ship/networks.mjs';
import {work} from '../../ship/systems.mjs';
import {field, looked} from './steel-cross.mjs';
import {doorways, serves} from './doorways.mjs';
import {clearSteel} from './runs-steel.mjs';
import {clashes} from './runs-clash.mjs';

const [out, hands = '1' /* each hand is a program of 1 to 1.6 GB: more only on a computer with room */, re = '.', part] = process.argv.slice(2).filter(a => a !== '--runs' && a !== '--join'), runs = process.argv.includes('--runs'), join = process.argv.includes('--join') /* only puts together what hands that were stopped have left */, re2 = new RegExp(re), KEYS = ['path', 'bend', 'at', 'joints'];
const pick = e => Object.fromEntries(KEYS.filter(k => e[k] !== undefined).map(k => [k, e[k]])), all = structuredClone(JSON.parse(JSON.stringify(entries())));
if (part === undefined) {
  const lain = new Map(); if (runs) for (const c of clashes(all)) if (re2.test(c.a) || re2.test(c.b)) for (const id of [c.a, c.b]) (lain.get(id) ?? lain.set(id, []).get(id)).push(c);
  const steel = [...looked(), ...doorways()], solid = field(steel), hits = e => [...solid(e), ...(lain.get(e.id) ?? [])], bad = all.filter(e => e.path && re2.test(e.id) && !['steel', 'rig', 'coal'].includes(e.sys)).map(e => ({e, h: hits(e).filter(h => !(h.what === 'doorway' && serves(e)))})).filter(q => q.h.length).sort((p, q) => p.h[0].at[0] - q.h[0].at[0]);
  const n = +hands, share = bad.map((q, i) => [q.e.id, Math.floor(i * n / bad.length)]); console.log(bad.length, 'runs,', bad.reduce((s, q) => s + q.h.length, 0), 'places');
  const got = await Promise.all(Array.from({length: n}, (_, i) => new Promise(ok => { const f = `${out}.${i}`; if (join) { const r = JSON.parse(readFileSync(f, 'utf8')); return ok(Array.isArray(r) ? {groups: []} : r); } writeFileSync(f, JSON.stringify(share.filter(s => s[1] === i).map(s => s[0]))); const c = fork(fileURLToPath(import.meta.url), [out, hands, re, String(i), ...(runs ? ['--runs'] : [])]); c.on('exit', () => { const r = JSON.parse(readFileSync(f, 'utf8')); unlinkSync(f); ok(Array.isArray(r) ? {groups: []} : r); }); })));
  // Put together: whole groups (a run and what moved with it), nothing in the way of another's.
  const M = {}, W = [], wide = e => { const s = work(e).sec; return (s.d ?? Math.hypot(s.w, s.h)) / 2; }, byId = new Map(all.map(e => [e.id, e])); let left = 0;
  const span = a => a.box ??= [0, 1, 2].map(k => [Math.min(...a.pts.map(p => p[k])) - a.r, Math.max(...a.pts.map(p => p[k])) + a.r]);
  const near = (a, b) => { const A = span(a), B = span(b); if ([0, 1, 2].some(k => A[k][0] > B[k][1] || B[k][0] > A[k][1])) return false; const R = a.r + b.r, c = v => Math.floor(v / .5), key = (x, y, z) => ((x + 100) * 1000 + y + 100) * 1000 + z; if (!b.net) { b.net = new Map(); for (const q of b.pts) { const k = key(c(q[0]), c(q[1]), c(q[2])); (b.net.get(k) ?? b.net.set(k, []).get(k)).push(q); } } for (const p of a.pts) for (let x = c(p[0] - R); x <= c(p[0] + R); x++) for (let y = c(p[1] - R); y <= c(p[1] + R); y++) for (let z = c(p[2] - R); z <= c(p[2] + R); z++) for (const q of b.net.get(key(x, y, z)) ?? []) if (Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < R) return true; return false; };
  const points = e => { const l = work(e).line, P = []; for (let i = 1; i < l.length; i++) { const n = Math.max(1, Math.ceil(Math.hypot(...l[i].map((v, k) => v - l[i - 1][k])) / .03)); for (let k = 0; k <= n; k++) P.push(l[i - 1].map((v, q) => v + (l[i][q] - v) * k / n)); } return P; };
  got.forEach((g, hand) => { const mine = {}; for (const [id, d] of g.groups) mine[id] = d; const laid = []; let clash = false; for (const id in mine) if (mine[id].path) { const e = {...byId.get(id), ...mine[id]}, a = {id, hand, r: wide(e), pts: points(e)}; if (M[id] || W.some(b => b.hand !== hand && near(a, b))) { left++; clash = true; delete mine[id]; continue; } laid.push(a); } void clash; W.push(...laid); Object.assign(M, mine); });
  writeFileSync(out, JSON.stringify(M)); console.log(Object.keys(M).length, 'moved,', left, 'left for the next call');
} else {
  const ids = new Set(JSON.parse(readFileSync(`${out}.${part}`, 'utf8'))), was = new Map(all.map(e => [e.id, JSON.stringify(pick(e))]));
  // Kept after every run, so that a hand that is stopped has not worked for nothing.
  const keep = () => writeFileSync(`${out}.${part}`, JSON.stringify({groups: all.filter(e => JSON.stringify(pick(e)) !== was.get(e.id)).map(e => [e.id, pick(e)])}));
  const s = clearSteel(all, {only: e => ids.has(e.id), runs, budget: 25000, tell: t => { console.log(part, t); keep(); }}); console.log(part, s); keep();
}
