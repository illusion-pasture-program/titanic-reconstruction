// Whose turn it is to write the shared lists crew/runs/*.json, and a copy of them before
// each writing. On 25 December a run of runs-finish.mjs rewrote five lists at 08:05 while
// their keepers were at work on them; nobody could tell who had done it.
//
//   node fresh/crew/tools/runs-lock.mjs                       who has the turn
//   node fresh/crew/tools/runs-lock.mjs take <who> <why>      the lead gives the turn
//   node fresh/crew/tools/runs-lock.mjs free <who>
//   node fresh/crew/tools/runs-lock.mjs put <folder/list.json ...> [new] --as <who>     lists made on a copy go in; never cp
//        counts before and after, and refuses what is worse; --although "<reason>" goes on the board
//
// No tool writes the shared lists itself: copy them, FRESH_RUNS=<copy>, run the tool, then `put`.
import {readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync, readdirSync, rmSync, unlinkSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {basename, dirname, resolve} from 'node:path';

const RUNS = new URL('../runs/', import.meta.url), LOCK = new URL('../runs-turn.json', import.meta.url), KEPT = new URL('../../out/runs-kept/', import.meta.url);
// For tests only: <FRESH_LOCK_TRIAL>/runs counts as shared too, by the turn in <FRESH_LOCK_TRIAL>/runs-turn.json.
// The real lists and the real turn are never set aside by it.
const TRIAL = process.env.FRESH_LOCK_TRIAL ? resolve(process.env.FRESH_LOCK_TRIAL) : null;
export const turn = (lock = LOCK) => existsSync(lock) ? JSON.parse(readFileSync(lock, 'utf8')) : null;

// The arguments without `--as <who>`, for tools that take theirs by position.
export const argv = process.argv.filter((a, i, all) => a !== '--as' && all[i - 1] !== '--as');

// Stops the program unless `who` has the turn, or nobody has.
export function mayWrite(argv, lock = LOCK) {
  const at = argv.indexOf('--as'), who = at > 0 ? argv[at + 1] : null, t = turn(lock);
  if (t && t.who !== who) { console.error(`The lists are ${t.who}'s to write since ${t.at}: ${t.why}\nUse --dry to look, or ask on the board. With the turn: --as ${t.who}`); process.exit(3); }
  return who ?? 'nobody named';
}

// Is that file one of the shared lists, and not a copy of its maker's own?
export const isLive = file => dirname(resolve(file)).toLowerCase() === resolve(fileURLToPath(RUNS)).toLowerCase();

// For every tool that writes a list: import {writeFileSync} from here and not from node:fs.
// A file elsewhere is written as always. A shared list is written by `put` alone, which counts
// first; a tool that names one is stopped, turn or no turn. With FRESH_RUNS set, a tool that has
// the path of the live list in its text writes the copy instead, unless that was changed before:
// it has read the live one, and would undo the change.
// A list with one maker only, and no runs in it, is free to him at any time.
const OWN = /^(stowage(-flood|-places)?|signs(-routes)?)\.json$/;
const written = new Set();
export function whereTo(file) {
  const p = resolve(file instanceof URL ? fileURLToPath(file) : String(file)), name = basename(p), same = (a, b) => resolve(a).toLowerCase() === resolve(b).toLowerCase();
  const live = isLive(p) || TRIAL && same(dirname(p), resolve(TRIAL, 'runs')); if (!live || !name.endsWith('.json') || OWN.test(name)) return file;
  const dir = process.env.FRESH_RUNS, copy = dir && !isLive(resolve(dir, name)) && !same(dir, dirname(p)) ? resolve(dir, name) : null, stop = m => { console.error(m); process.exit(3); };
  if (!copy) stop(`Not written: ${name} is a shared list. Copy fresh/crew/runs/*.json to a folder of yours, run this tool with FRESH_RUNS=<copy>, then: node fresh/crew/tools/runs-lock.mjs put <copy>/${name} --as <who>`);
  if (!written.has(copy) && existsSync(copy) && existsSync(p) && !readFileSync(copy).equals(readFileSync(p))) stop(`Not written: this tool reads the live ${name}, and ${copy} differs from it already. Copy that list afresh and run this tool first.`);
  console.error(`${name} goes to the copy, ${copy}`); return copy;
}
export function writeListSync(file, ...rest) { const to = whereTo(file); writeFileSync(to, ...rest); if (to !== file) written.add(to); } // a second time in one program is its own change
export {writeListSync as writeFileSync};

// All lists as they stand, with the name of who is about to write.
export function keepCopy(who) {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-'), to = new URL(`${stamp}-${String(who).replace(/[^a-z0-9-]/gi, '_')}/`, KEPT); mkdirSync(to, {recursive: true});
  for (const f of readdirSync(RUNS)) if (f.endsWith('.json')) copyFileSync(new URL(f, RUNS), new URL(f, to));
  return fileURLToPath(to);
}

// Lists made on a copy, into the shared ones. Lists that belong together go in one call. Before
// anything is written the runs are counted on the lists as they are and as they would be
// (runs-count.mjs, about 40 s): more runs through steel, faults, runs through doorways or over
// stairs, or pairs of runs in one place than before, and nothing is written. Not nought is asked
// for, only no worse. What must go in all the same says why, and that goes on the board first.
async function put() {
  const T = process.argv, after = k => { const i = T.indexOf(k); return i < 0 ? null : T[i + 1] ?? ''; }, words = T.slice(3).filter((a, i, all) => !['--as', '--although'].includes(a) && !['--as', '--although'].includes(all[i - 1])), files = words.filter(w => w !== 'new'), reason = after('--although');
  const at = TRIAL ? resolve(TRIAL, 'runs') : fileURLToPath(RUNS), lock = TRIAL ? resolve(TRIAL, 'runs-turn.json') : LOCK, live = n => resolve(at, n), names = files.map(f => basename(f));
  if (!files.length || names.some(n => !n.endsWith('.json') || !existsSync(live(n)) && !words.includes('new'))) throw Error('put <file.json ...> [new] --as <who> [--although "<reason>"]; a file bears the name of its list, `new` if there is none of that name yet');
  if (new Set(names).size < names.length) throw Error('one list is named twice');
  if (reason !== null && reason.trim().split(/\s+/).length < 5) throw Error('--although wants the reason in words, five at least: it goes on the board');
  if (!turn(lock)) { console.error('Take the turn first.'); process.exit(3); }
  const by = mayWrite(T, lock), next = files.map(f => readFileSync(f)); next.forEach(b => JSON.parse(b));
  const {LISTS} = await import('../../ship/networks.mjs'), counted = names.some(n => n === 'hull.json' || LISTS.includes(n.slice(0, -5)));
  if (!counted) console.log('No list of runs or steel among them: nothing to count.');
  else {
    // Both sides from copies: a list that its one maker writes meanwhile (OWN) is then the same in both.
    const base = TRIAL ?? fileURLToPath(new URL('../../out/runs-guard/', import.meta.url)), dir = resolve(base, `count-${process.pid}`), A = resolve(dir, 'before'), B = resolve(dir, 'after'); let r, told;
    try {
      for (const d of [A, B]) mkdirSync(d, {recursive: true}); for (const f of readdirSync(at)) if (f.endsWith('.json')) for (const d of [A, B]) copyFileSync(live(f), resolve(d, f));
      names.forEach((n, i) => writeFileSync(resolve(B, n), next[i]));
      const count = await import('./runs-count.mjs'); r = await count.compare(A, B); told = count.told(r);
      // Was a list of ours changed under our hands by somebody without the turn?
      const moved = names.filter(n => existsSync(live(n)) && !readFileSync(live(n)).equals(readFileSync(resolve(A, n)))); if (moved.length) { console.error(`${moved.join(', ')} changed while the count ran. Nothing is written; lay your change on the lists as they are now.`); process.exitCode = 4; return; }
      for (const l of told) console.log(l);
      if (r.worse.length && reason === null) { console.error(`\nREFUSED: ${names.join(', ')} would leave the ship worse than she is. Nothing is written.\nMend the runs named as new. If they must go in now: --although "<why, and who mends it by when>"; that goes on the board.`); process.exitCode = 4; return; }
      if (r.worse.length) {
        const entry = resolve(dir, 'post.json'); writeFileSync(entry, JSON.stringify({who: by, to: ['lead', 'all'], kind: 'decision', status: 'measured', weight: 5, topic: `Lists written although worse: ${names.join(', ')}`, place: 'crew/runs', text: `Reason: ${reason.trim()}\n${told.join('\n')}`, files: names.map(n => `fresh/crew/runs/${n}`)}));
        const {spawnSync} = await import('node:child_process'), p = spawnSync(process.execPath, [fileURLToPath(new URL('../board.mjs', import.meta.url)), 'post', entry], {encoding: 'utf8', env: {...process.env, ...(TRIAL ? {} : {CREW_BOARD: fileURLToPath(new URL('../board.db', import.meta.url))}) /* the board of all */}}); if (p.status) { console.error(`The reason did not reach the board, so nothing is written: ${(p.stderr || p.stdout).slice(-500)}`); process.exitCode = 4; return; } console.log(p.stdout.trim());
      } else if (reason !== null) console.log('No worse than before: the reason was not needed and is not posted.');
    } finally { rmSync(dir, {recursive: true, force: true}); }
  }
  if (turn(lock)?.who !== by) { console.error('The turn was given away while the count ran. Nothing is written.'); process.exitCode = 3; return; }
  if (!TRIAL) keepCopy(by); names.forEach((n, i) => writeFileSync(live(n), next[i])); console.log(`${names.join(', ')} written by ${by}`);
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('/runs-lock.mjs')) {
  const [what, who, ...why] = process.argv.slice(2), t = turn();
  if (what === 'take') {
    if (!who) throw Error('take <who> <why>');
    // Nobody takes a turn that another holds (25 December, 11:32). `wx` also settles two who come at once.
    if (t && t.who !== who) { console.error(`${t.who} has the turn since ${t.at}: ${t.why}\nWait until it is free.`); process.exit(3); }
    if (!t) writeFileSync(LOCK, JSON.stringify({who, why: why.join(' '), at: new Date().toISOString()}) + '\n', {flag: 'wx'});
    console.log(`turn: ${who}`);
  } else if (what === 'put') {
    put().catch(e => { console.error(`${e.stack}\nNothing is written.`); process.exitCode = 1; }); // not awaited: a file that put() loads may load this one
  }
  else if (what === 'free') { if (t && t.who !== who) throw Error(`${t.who} has the turn, not ${who}`); if (t) unlinkSync(LOCK); console.log('free'); }
  else console.log(t ? `${t.who} since ${t.at}: ${t.why}` : 'free');
}
