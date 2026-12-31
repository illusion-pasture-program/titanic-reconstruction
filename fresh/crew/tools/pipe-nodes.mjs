// Counts where two branches leave a pipe at one point, or closer than two branch pieces need, and
// how the pipes of the ship meet end to end. Of the lists alone: ship/pipe-nodes.mjs says what counts.
//
//   [FRESH_RUNS=<copy>] node fresh/crew/tools/pipe-nodes.mjs [--list <re>]
import {APART, KIND, crowded, ends, nodes} from '../../ship/pipe-nodes.mjs';
import {entryOf} from '../../ship/networks.mjs';

const i = process.argv.indexOf('--list'), re = i < 0 ? null : new RegExp(process.argv[i + 1] ?? '.'), {cross, close} = crowded(), T = {}, row = k => T[k] ??= {'two at one point': 0, 'too close': 0, piece: 0, saddle: 0, screwed: 0, 'corner of two': 0, 'three ends': 0, 'four or more': 0};
for (const [k, L] of [['two at one point', cross], ['too close', close]]) for (const c of L) { row(c.a.kind)[k]++; if (re?.test(`${c.a.main} ${c.a.run} ${c.b.run} ${c.a.kind}`)) console.log(`${k}  ${c.a.main} (${(2 * c.a.R).toFixed(3)})  ${c.a.run} (${(2 * c.a.r).toFixed(3)}) and ${c.b.run} (${(2 * c.b.r).toFixed(3)})  ${(c.d * 1000).toFixed(0)} mm apart, want ${(APART(c.a.R, c.a.r, c.b.r) * 1000).toFixed(0)}, at ${c.a.at.map(v => v.toFixed(2)).join(' ')}`); }
for (const b of nodes().mine.values()) row(b.kind)[b.form]++;
for (const n of ends()) { const [a, b] = n.runs, k = KIND(entryOf(a.id)); if (n.runs.length === 2 && a.dir.reduce((s, v, j) => s + v * b.dir[j], 0) < -.97) continue; row(k)[n.runs.length === 2 ? 'corner of two' : n.runs.length === 3 ? 'three ends' : 'four or more']++; if (re && n.runs.length > 2 && re.test(n.runs.map(r => r.id).join(' '))) console.log(`${n.runs.length} ends at ${n.at.map(v => v.toFixed(2)).join(' ')}: ${n.runs.map(r => r.id).join(', ')}`); }
console.table(T);
