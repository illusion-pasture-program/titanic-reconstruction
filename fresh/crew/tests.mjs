// Runs tests without running anything twice:
//
//   node fresh/crew/tests.mjs --for fresh/ship/boats.mjs [more files]   the tests these files can touch
//   node fresh/crew/tests.mjs boats stern                               fresh-boats and fresh-stern
//   node fresh/crew/tests.mjs --all        every one but those of the whole ship
//   add --list to see the names and the reasons only, --anew to run even what has passed already
//
// A test that passed for anybody, with exactly the files it hangs on now, is not
// run again. If somebody is running it at this moment, his result is awaited.
// Four run at once on the whole computer; the others stand in line. How far it is
// can be read at any time in fresh/out/tests/run-<number>.txt.
//
// What a test hangs on is written down while it runs (fresh/drawn/trace.mjs): what
// it imports and reads, and what the ships it asks for were drawn from. One that
// has not run yet, or that runs other programs, is judged by its text: its imports
// and theirs, the modules named in `only`, and the files named in quotes. A test of
// a finished pack (fresh-walk, fresh-flood, fresh-whole) hangs on more than can be
// seen here, so it always runs, and only when it is named.
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {basename, dirname, join, relative, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {QUIET, place, wait, watched} from '../shots.mjs';
import {now, sha} from '../drawn/files.mjs';

const root = join(import.meta.dirname, '../..'), dir = join(root, 'tests'), kept = join(root, 'fresh/out/tests');
const ALWAYS = ['fresh-walk', 'fresh-flood', 'fresh-whole'], short = p => relative(root, p).replaceAll('\\', '/');
const text = new Map(), read = p => { if (!text.has(p)) text.set(p, readFileSync(p, 'utf8')); return text.get(p); };
const list = d => existsSync(d) ? readdirSync(d).map(f => join(d, f)) : [];

// --- judged by the text --------------------------------------------------------
// The files one file names. Folders read as a whole count as all that is in them.
const CODE = /\.(mjs|js|ts)$/;
function names(p) {
  const out = new Set(), at = dirname(p), t = read(p);
  for (const [, q] of t.matchAll(/['"`]([^'"`\n${}]*\.(?:mjs|js|ts|json|py|wgsl|gz|bin|txt|csv))['"`]/g)) for (const base of [at, root, join(root, 'fresh')]) { const f = resolve(base, q); if (existsSync(f) && statSync(f).isFile()) { out.add(f); break; } }
  return out;
}
const ship = join(root, 'fresh/ship'), hub = join(ship, 'modules.mjs'), props = join(ship, 'props.mjs');
export function hangsOn(test) {
  const seen = new Set(), todo = [test, join(root, 'fresh/shots.mjs')], t = read(test);
  const only = [...t.matchAll(/only:\s*\[([^\]]*)\]/g)].flatMap(m => [...m[1].matchAll(/['"]([\w-]+)['"]/g)].map(q => q[1]));
  const whole = /assemble\(\s*\w+\s*\)/.test(t) || /only:\s*(?!\[)\w/.test(t);
  while (todo.length) {
    const p = todo.pop(); if (seen.has(p)) continue; seen.add(p);
    if (p === hub) {
      // Which rooms and trades are drawn is in the test, not in the hub.
      const some = [...list(ship), ...list(join(ship, 'rooms')), ...list(join(ship, 'trades'))].filter(f => f.endsWith('.mjs'));
      todo.push(...['claims', 'finer', 'plan', 'props'].map(n => join(ship, n + '.mjs')), ...some.filter(f => whole ? dirname(f) !== ship || names(hub).has(f) : only.includes(basename(f, '.mjs'))));
      continue;
    }
    if (p === props) todo.push(join(root, 'fresh/props.py'), join(root, 'fresh/strokes.py'));
    if (CODE.test(p)) for (const f of names(p)) if (!f.includes('node_modules') && !short(f).startsWith('fresh/out/') && !short(f).startsWith('public/')) todo.push(f);
  }
  // Of the objects only those somebody names, and what stands in for an older kind.
  if (seen.has(props)) for (let grown = true; grown;) {
    grown = false; const said = [...seen].filter(f => CODE.test(f)).map(read).join('\n');
    for (const f of list(join(ship, 'props'))) if (/^[a-z][\w-]*\.mjs$/.test(basename(f)) && !seen.has(f)) {
      const n = basename(f, '.mjs'); if (!new RegExp(`['"\`/]${n}(?![\\w-])`).test(said) && !/^\s*as:/m.test(read(f))) continue;
      grown = true; const more = [f, f.replace(/\.mjs$/, '.py')].filter(existsSync);
      while (more.length) { const q = more.pop(); if (seen.has(q)) continue; seen.add(q); if (CODE.test(q)) for (const w of names(q)) more.push(w); else if (q.endsWith('.py')) for (const h of list(join(ship, 'props'))) if (/^_.*\.py$/.test(basename(h)) && read(q).includes(basename(h, '.py'))) more.push(h); }
    }
  }
  return seen;
}
export function stampOf(files) {
  const h = createHash('sha1');
  for (const f of [...files].sort()) { h.update(short(f)); h.update(readFileSync(f)); }
  return h.digest('hex').slice(0, 16);
}

// --- judged by the last run ----------------------------------------------------
// `was` is a kept result: {ok, stamp, notes, via, ships, ...}. Its stamp is that of
// all it hung on; the same sum over the files of today tells whether it still holds.
let world; const today = async () => world ??= (async () => { const [{besides}, {loadProps}] = [await import('../drawn/store.mjs'), await import('../ship/props.mjs')], p = await loadProps(); return used => besides(p, used); })();
const sum = (was, value, extra) => sha(JSON.stringify([was, ...was.ships].map(w => [Object.keys(w.notes).sort().map(k => [k, value(k, w)]), w.besides ? Object.entries(extra(w)).sort() : 0])));
export const sumThen = was => sum(was, (k, w) => w.notes[k], w => w.besides);
export async function sumNow(was) { const b = was.ships.length ? await today() : null; return sum(was, now, w => b(w.used)); }
// Why a test hangs on a file, in words, or nothing.
const chain = (via, p) => { const out = []; for (let q = p; q && out.length < 6; q = via?.[q]) out.push(basename(q).replace(/\.test\.js$|\.mjs$/, '')); return out.slice(1).join(' < ') || 'itself'; };
export async function reason(test, file, was, known) {
  const f = short(file), has = n => ['f|', 'e|', 'd|'].some(k => k + f in n), own = basename(f).replace(/\.\w+$/, '');
  if (f === short(test)) return 'it is the test';
  if (!was?.notes) return hangsOn(test).has(file) ? 'named in its text or below (it has not run yet)' : '';
  if (has(was.notes)) return `through ${chain(was.via, f)}`;
  for (const s of was.ships) {
    if (has(s.notes)) return `ship ${s.name}: through ${chain(s.via, f)}`;
    if (f.startsWith('fresh/ship/props/') && (s.used.stands.includes(own) || s.used.sheets.includes(own))) return `ship ${s.name}: ${s.used.sheets.includes(own) ? 'its drawn sheet' : 'an older form stands for it'}`;
  }
  // Drawings in Python are read by a program of their own; a file no run has met is new.
  if ((f.endsWith('.py') || !known.has(f)) && hangsOn(test).has(file)) return f.endsWith('.py') ? 'named in its text or below' : 'named in its text or below (no test has met this file yet)';
  // An object that stands for older kinds changes ships that never named it.
  if (f.startsWith('fresh/ship/props/') && was.ships.length && existsSync(file) && /^\s*as:/m.test(read(file))) { const b = await today(); for (const s of was.ships) if (b(s.used).as !== s.besides.as) return `ship ${s.name}: what the objects stand for has changed`; }
  // What has changed since that run may name it now.
  for (const w of [was, ...was.ships]) for (const k of Object.keys(w.notes)) if (k[0] === 'f' && CODE.test(k) && now(k) !== w.notes[k]) {
    const seen = new Set(), todo = [join(root, k.slice(2))];
    for (const p of todo) { if (seen.has(p) || !existsSync(p)) continue; seen.add(p); if (p === file || f.startsWith('fresh/ship/props/') && f.endsWith('.mjs') && new RegExp(`['"\`/]${own}(?![\\w-])`).test(read(p))) return `${basename(k)} has changed since the last run and names it`; if (p !== hub && CODE.test(p)) todo.push(...names(p)); }
  }
  return '';
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2), flag = n => args.includes(n), plain = args.filter(a => !a.startsWith('--')), start = Date.now();
  const every = list(dir).filter(f => /[\\/]fresh-[\w-]+\.test\.js$/.test(f)), nameOf = f => basename(f, '.test.js');
  if (!plain.length && !flag('--all')) { console.log(readFileSync(import.meta.filename, 'utf8').split('\n').filter(l => l.startsWith('//')).slice(0, 8).join('\n')); process.exit(2); }
  const json = f => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } }, last = t => json(join(kept, nameOf(t) + '.json'));
  let want; const why = new Map();
  if (flag('--for')) {
    const mine = plain.map(p => resolve(p)); for (const m of mine) if (!existsSync(m)) { console.error(`${m} is not there`); process.exit(2); }
    const all = every.filter(t => !ALWAYS.includes(nameOf(t))).map(t => [t, last(t)]), known = new Set(all.flatMap(([, w]) => w?.notes ? [w, ...w.ships].flatMap(s => Object.keys(s.notes).map(k => k.slice(2))) : []));
    for (const [t, was] of all) { const said = []; for (const m of mine) { const r = await reason(t, m, was, known); if (r) said.push(`${basename(m)}: ${r}`); } if (said.length) why.set(t, said.join('; ')); }
    want = [...why.keys()]; if (!want.length) console.log('No test meets these files. The bench, and a draft in its room, are their test.');
  } else if (flag('--all')) want = every.filter(t => !ALWAYS.includes(nameOf(t)));
  else want = plain.map(p => { const n = basename(p, '.test.js').replace(/^(fresh-)?/, 'fresh-'), f = every.find(t => nameOf(t) === n); if (!f) { console.error(`There is no test ${n}`); process.exit(2); } return f; });
  for (const t of want) if (flag('--list') || why.has(t)) console.log(nameOf(t) + (why.has(t) ? `  because of ${why.get(t)}` : ''));
  if (flag('--list')) process.exit(0);
  mkdirSync(kept, {recursive: true});
  const alive = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };

  // The tally, for whoever wants to look in.
  const tally = join(kept, `run-${process.pid}.txt`), done = [], at = new Map(), secs = t => Math.round((Date.now() - t) / 1000);
  for (const f of list(kept)) if (/run-\d+\.txt$/.test(f)) try { if (Date.now() - statSync(f).mtimeMs > 864e5) rmSync(f); } catch { /* gone already */ }
  const write = end => { const s = [args.join(' '), `${end} at ${new Date().toTimeString().slice(0, 8)}, after ${secs(start)} s: ${done.length} of ${want.length} done, ${done.filter(r => !r.ok).length} bad`, '', ...done.map(r => `${r.ok ? 'ok  ' : 'BAD '} ${r.name}: ${r.said}`), ...[...at].map(([n, [what, t]]) => `...  ${n}: ${what}, ${secs(t)} s`)]; try { writeFileSync(tally, s.join('\n') + '\n'); } catch { /* being read */ } };
  setInterval(() => write('running'), 3000).unref(); write('running'); if (want.length > 1) console.log(`Look in while it runs: ${short(tally)}`);

  const one = async t => {
    const name = nameOf(t), file = join(kept, name + '.json'), sure = !ALWAYS.includes(name), log = join(kept, name + '.txt'), notes = join(kept, `${name}.${process.pid}.notes`); let stamp, busy;
    for (let told = false; ;) {
      const was = json(file); stamp = was?.notes ? await sumNow(was) : stampOf(hangsOn(t)); busy = join(kept, `${name}.${stamp}.busy`);
      if (sure && !flag('--anew') && was?.stamp === stamp && was.ok) return {name, ok: true, said: `passed at ${was.at} with the same files (${was.tests} tests)`};
      try { writeFileSync(busy, String(process.pid), {flag: 'wx'}); break; } catch { /* somebody has it */ }
      const pid = +(existsSync(busy) ? readFileSync(busy, 'utf8') : 0); if (pid && !alive(pid)) { rmSync(busy, {force: true}); continue; }
      if (!told) { console.log(`${name}: somebody is running it with the same files; waiting for his result`); at.set(name, ['somebody else is running it', Date.now()]); } told = true; await wait(1500);
    }
    const asked = Date.now(), mine = () => { at.set(name, ['waiting for a place', Date.now()]); return place('test', +(process.env.FRESH_TESTS ?? 4)); }; // FRESH_TESTS=2 when memory is short
    let free = await mine(), began = Date.now(); const before = stampOf([t]); at.set(name, ['at work', began]);
    try {
      const {status, out} = await watched(process.execPath, ['--max-old-space-size=9000', '--import', new URL('../drawn/trace.mjs', import.meta.url).href, '--test', '--test-reporter=spec', t],
        {cwd: root, env: {...process.env, FRESH_NOTES: notes}, echo: false, ms: QUIET * 5 / 3, name, again: async () => { free(); free = await mine(); began = Date.now(); at.set(name, ['at work', began]); }});
      writeFileSync(log, out);
      const tests = +(out.match(/ℹ pass (\d+)/)?.[1] ?? 0), ok = status === 0 && tests > 0, n = json(notes), c = n?.clock ?? {}, idle = (began - asked) / 1000 + (c.wait ?? 0), work = (Date.now() - began) / 1000 - (c.wait ?? 0);
      let same = false, r = {ok, tests, secs: Math.round(work), waited: Math.round(idle), drawn: Math.round(c.draw ?? 0), read: Math.round(c.read ?? 0), gb: +(n?.gb ?? 0).toFixed(1), at: new Date().toTimeString().slice(0, 5)};
      text.clear();
      if (n) {
        // Another program may read what nobody here sees: then its text counts as well.
        // Not so if they see only a copy the test has made by reading (fresh-drawn).
        if (n.odd.length && !/^\/\/ Its programs see only the copy\./m.test(read(t))) for (const f of hangsOn(t)) n.notes[`f|${short(f)}`] ??= now(`f|${short(f)}`);
        r = {...r, notes: n.notes, via: n.via, ships: n.ships}; r.stamp = sumThen(r);
        same = [r, ...r.ships].every(w => Object.keys(w.notes).every(k => now(k) === w.notes[k]));
      } else { r.stamp = stampOf(hangsOn(t)); same = r.stamp === stamp && stampOf([t]) === before; }
      // Files changed while it ran: the result is told, but holds only for the files it saw.
      if (sure && (n || same)) writeFileSync(file, JSON.stringify(r));
      const bad = [...new Set([...out.matchAll(/^\s*✖ (.+?)(?: \([\d.]+ms\))?$/gm)].map(m => m[1]))].filter(b => b !== 'failing tests:');
      const took = `${r.secs} s at work${r.drawn ? ` (${r.drawn} drawing its ship)` : ''}${idle >= 1 ? `, ${r.waited} s waiting` : ''}${r.gb ? `, ${r.gb} GB` : ''}`;
      return {name, ok, work, idle, said: ok ? `${tests} tests, ${took}${same ? '' : '; files changed meanwhile'}` : `FAILED, ${took}: ${bad.slice(0, 8).join(' | ') || 'it did not start'}. All of it: ${short(log)}`};
    } finally { free(); rmSync(busy, {force: true}); rmSync(notes, {force: true}); }
  };
  // The longest first, four at a time, so that none is left alone at the end.
  const queue = want.map(t => [t, last(t)?.secs ?? 99]).sort((a, b) => b[1] - a[1]).map(([t]) => t);
  await Promise.all(Array.from({length: Math.max(4, +(process.env.FRESH_TESTS ?? 4))}, async () => { for (let t; (t = queue.shift());) { const r = await one(t); at.delete(r.name); done.push(r); write('running'); console.log(`${r.ok ? 'ok  ' : 'BAD '} ${r.name}: ${r.said}`); } }));
  const bad = done.filter(r => !r.ok), add = k => Math.round(done.reduce((s, r) => s + (r[k] ?? 0), 0));
  write('finished'); console.log(`${done.length} test files, ${bad.length ? bad.length + ' bad' : 'all pass'}: ${secs(start)} s by the clock, ${add('work')} s of work, ${add('idle')} s waiting for others`); process.exit(bad.length ? 1 : 0);
}
