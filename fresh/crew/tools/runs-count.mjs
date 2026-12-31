// What is wrong in a set of lists, by number and by name, before a write and after it. For
// `put` of runs-lock.mjs, which refuses a write that leaves more wrong than it found. On 25
// December the ship had no run in her steel at 15:12 and 90 of them at 16:02, after one write.
//
//   node fresh/crew/tools/runs-count.mjs <folder before> <folder after>     both must hold all lists
//
// Counted: runs through steel (steel-cross.mjs), faults of the networks (resolve), runs through
// doorways (doorways.mjs) and over stairs (overFlights), pairs of runs in one place
// (runs-clash.mjs). Before and after are counted by the same code at the same time, each in a
// process of its own, for the lists are read once in a process.
//
// Whether a run goes through steel depends on that run and the steel alone. So where hull.json
// is the same in both, only runs that differ are held against the steel, on both sides.
import {fork} from 'node:child_process';
import {existsSync, readFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export const SORTS = {steel: 'runs through steel', faults: 'faults of the networks', doorways: 'runs through doorways', stairs: 'runs over stairs', pairs: 'pairs of runs in one place'};
const ME = fileURLToPath(import.meta.url);

// --- one side, in its own process -----------------------------------------------------------
async function side() {
  const say = m => new Promise(ok => process.send(m, ok)), heard = new Promise(ok => process.once('message', ok)), P = p => p.map(v => v.toFixed(2)).join(' '), mm = d => `${(d * 1000).toFixed(0)} mm`;
  const {entries, overFlights} = await import('../../ship/networks.mjs'), runs = entries();
  await say({state: Object.fromEntries(runs.map(e => [e.id, JSON.stringify(e)]))});
  const {differ} = await heard, found = {};
  const {resolve: judge} = await import('../../ship/systems.mjs'), {clashes} = await import('./runs-clash.mjs'), {through, flights} = await import('./doorways.mjs'), {crossings, all} = await import('./steel-cross.mjs');
  found.faults = judge(runs).faults.map(f => [f, f]);
  found.pairs = clashes(runs).map(c => [`${c.a} | ${c.b}`, `${c.a} and ${c.b}, ${mm(c.deep)} at ${P(c.at)}`]);
  found.doorways = through(runs).map(h => [`${h.run} | ${h.door}`, `${h.run} through ${h.door} at ${P(h.at)}`]);
  found.stairs = overFlights(flights(), runs).map(b => [`${b.run} | ${b.flight}`, `${b.run} over ${b.flight} at ${P(b.at)}`]);
  const only = differ && new Set(differ), some = only && runs.filter(e => only.has(e.id));
  found.steel = (!only ? await all() : some.length ? crossings(some) : []).map(c => [`${c.run} | ${c.steel}`, `${c.run} through ${c.steel}, ${mm(c.deep)} at ${P(c.at)}`]);
  await say({found}); process.disconnect();
}

// --- both, and what the second has that the first has not --------------------------------------
export async function compare(before, after) {
  const kids = [before, after].map(dir => {
    const env = {...process.env, FRESH_RUNS: resolve(dir)}, kid = fork(ME, ['--side'], {env, stdio: ['ignore', 'ignore', 'pipe', 'ipc']}); let err = ''; kid.stderr.on('data', d => err += d);
    const waits = [], got = [], next = () => got.length ? Promise.resolve(got.shift()) : new Promise((ok, no) => waits.push([ok, no])); let gone = null;
    kid.on('message', m => waits.length ? waits.shift()[0](m) : got.push(m));
    kid.on('exit', code => { gone = Error(`the count of ${dir} broke off (${code}): ${err.slice(-900)}`); for (const [, no] of waits) no(gone); });
    return {kid, next: () => gone && !got.length ? Promise.reject(gone) : next()};
  });
  try {
    const [a, b] = await Promise.all(kids.map(k => k.next())).then(l => l.map(m => m.state)), same = ['hull.json'].every(f => { const [p, q] = [before, after].map(d => join(d, f)); return existsSync(p) === existsSync(q) && (!existsSync(p) || readFileSync(p).equals(readFileSync(q))); });
    const differ = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(id => a[id] !== b[id]);
    for (const k of kids) k.kid.send({differ: same ? differ : null});
    const [was, now] = await Promise.all(kids.map(k => k.next())).then(l => l.map(m => m.found));
    return {differ, all: !same, worse: Object.keys(SORTS).filter(s => now[s].length > was[s].length), sorts: Object.fromEntries(Object.keys(SORTS).map(s => { const had = new Set(was[s].map(x => x[0])); return [s, {was: was[s].length, now: now[s].length, fresh: now[s].filter(x => !had.has(x[0])).map(x => x[1])}]; }))};
  } finally { for (const {kid} of kids) if (kid.exitCode === null && kid.connected) kid.kill(); }
}

// As lines to read. New ones are named even where the number is no higher.
export function told(r, most = 40) {
  const out = [`${r.differ.length} things and runs differ`];
  for (const [s, {was, now, fresh}] of Object.entries(r.sorts)) {
    out.push(`${r.worse.includes(s) ? 'WORSE  ' : '       '}${SORTS[s]}${s === 'steel' && !r.all ? ', of those that differ' : ''}: ${was} before, ${now} after`);
    for (const f of fresh.slice(0, most)) out.push('         new: ' + f); if (fresh.length > most) out.push(`         and ${fresh.length - most} more`);
  }
  return out;
}

if (process.argv.includes('--side') && process.send) await side();
else if (process.argv[1] && resolve(process.argv[1]) === ME) {
  const [a, b] = process.argv.slice(2); if (!a || !b) throw Error('runs-count.mjs <folder before> <folder after>');
  const t = Date.now(), r = await compare(a, b); for (const l of told(r)) console.log(l); console.log(`${((Date.now() - t) / 1000).toFixed(0)} s`); process.exit(r.worse.length ? 1 : 0);
}
