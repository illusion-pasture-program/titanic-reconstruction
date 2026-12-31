// Takes pictures of a package with a browser of its own, without a window. It
// shares nothing with the tabs anyone has open, so many may work at once: at
// most PAGES have a page of the ship on the card, the others wait in line.
//
//   node fresh/shots.mjs <pack> <view> [<view> ...] [--size 1280x720] [--as prefix] [--neutral]
//
// The pictures go to fresh/out/<prefix><view>.png. In a script:
//
//   import {shots} from './shots.mjs';
//   await shots('fresh-passage', [{as: 'passage-a', view: 'passage-aft', w: 1280, h: 720}, {as: 'passage-b', view: {eye, target, fov}}]);
import {spawn} from 'node:child_process';
import {closeSync, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, rmSync, statSync, writeFileSync, writeSync} from 'node:fs';
import {constants, setPriority, tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const here = import.meta.dirname, SITE = process.env.FRESH_SITE ?? 'http://localhost:5229', PAGES = +(process.env.FRESH_PAGES ?? 3), PATIENCE = 120000;
const EDGE = [process.env.FRESH_BROWSER, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p => p && existsSync(p));
// Runs something long that fills every core behind everything else: what it
// starts inherits the lowest priority, and short jobs pass it. Never use
// BELOW_NORMAL for the short ones: on this computer a drawing of 5 s then took
// over 60 (measured 23 December), and the whole crew stood still.
export function lowest(run) {
  const set = p => { try { setPriority(p); } catch { /* as it was */ } };
  set(constants.priority.PRIORITY_LOW); try { return run(); } finally { set(constants.priority.PRIORITY_NORMAL); }
}
export const wait = ms => new Promise(r => setTimeout(r, ms));

// --- the watch -----------------------------------------------------------------
// Whoever holds a place and shows no progress for QUIET keeps everybody waiting (a
// bench held a page for 27 minutes on 23 December). So he is stopped by the one who
// started him, his place is given back, and he gets one more try. Only what this
// process started itself is ever stopped.
export const QUIET = +(process.env.FRESH_QUIET ?? 180) * 1000;
export function watch(stuck, ms = QUIET) {
  let last = Date.now(), tick = last; const every = Math.min(2000, ms / 4);
  // A tick that comes late means that this process was busy or the computer slept: that does not count.
  const t = setInterval(() => { const n = Date.now(), late = n - tick - every; tick = n; if (late > every + 1000) last += late; if (n - last > ms) { last = n; stuck(ms / 1000); } }, every);
  return {stir() { last = Date.now(); }, end() { clearInterval(t); }};
}
// Somebody who waits in a line says so to the one who watches him.
let told = 0; export const pulse = () => { const f = process.env.FRESH_PULSE; if (f && Date.now() - told > 5000) { told = Date.now(); try { writeFileSync(f, ''); } catch { /* nobody watches any more */ } } };
const running = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
// How many seconds of processor time a program and all it has started use within `gap`
// seconds, and which processes those are. Numbers of processes are given out again, so
// a child is one only if it began after its parent. Null if it cannot be told.
const effort = (pid, gap) => new Promise(done => {
  const table = `Get-CimInstance Win32_Process | ForEach-Object { '{0} {1} {2} {3}' -f $_.ProcessId, $_.ParentProcessId, ($_.UserModeTime + $_.KernelModeTime), $_.CreationDate.Ticks }`, ps = 'ps -eo pid=,ppid=,times= | sed "s/$/0000000 0/"';
  const c = process.platform === 'win32' ? spawn('powershell', ['-NoProfile', '-Command', `${table}; '---'; Start-Sleep -Milliseconds ${gap * 1000}; ${table}`], {windowsHide: true, stdio: ['ignore', 'pipe', 'ignore']}) : spawn('sh', ['-c', `${ps}; echo ---; sleep ${gap}; ${ps}`], {stdio: ['ignore', 'pipe', 'ignore']}); let s = '';
  c.stdout.setEncoding('utf8').on('data', d => { s += d; }); c.on('error', () => done(null)); c.on('close', () => {
    const [a, b] = s.split('---').map(t => { const all = new Map(t.trim().split('\n').map(l => { const [p, q, used, at] = l.trim().split(/\s+/).map(Number); return [p, {q, used, at}]; })), mine = new Set(all.has(pid) ? [pid] : []); for (let n = -1; n !== mine.size;) { n = mine.size; for (const [p, r] of all) if (mine.has(r.q) && r.at >= all.get(r.q).at) mine.add(p); } return {mine, used: [...mine].reduce((t, p) => t + all.get(p).used / 1e7, 0)}; });
    done(a?.mine.size && b?.mine.size ? {used: b.used - a.used, mine: [...b.mine]} : null);
  });
});
// Runs a program under the watch. A line it prints, work of the processor and its
// own waiting in a line are progress. {status, out, stuck}; `echo` prints as it comes;
// `again` is awaited before the second try: give your place back there and ask for a new one.
export async function watched(exe, args, {env = process.env, cwd, ms = QUIET, low = false, echo = true, say = console.log, name = exe.split(/[\\/]/).pop(), tries = 2, again} = {}) {
  for (let turn = 1; ; turn++) {
    const beat = join(tmpdir(), `fresh-pulse-${process.pid}-${Math.random().toString(36).slice(2)}`), start = () => spawn(exe, args, {cwd, env: {...env, FRESH_PULSE: beat}, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true});
    let c, out = '', stuck = false, mine = [], asking = false; c = low ? lowest(start) : start();
    const w = watch(async quiet => {
      if (asking || c.exitCode !== null) return; asking = true;
      let when = 0; try { when = statSync(beat).mtimeMs; } catch { /* it does not wait */ }
      if (Date.now() - when > quiet * 1000) { const e = await effort(c.pid, Math.min(20, quiet / 5)); stuck = !!e && e.used < .3 && c.exitCode === null; mine = e?.mine ?? []; }
      asking = false; if (!stuck) return;
      say(`${name} has shown no progress for ${quiet} s. It is stopped${turn < tries ? again ? ', its place is given back, and it is tried once more' : ' and tried once more' : ''}.`);
      c.kill('SIGKILL'); for (const p of mine) if (p !== c.pid) try { process.kill(p, 'SIGKILL'); } catch { /* it went with the first */ }
    }, ms);
    for (const [s, to] of [[c.stdout, process.stdout], [c.stderr, process.stderr]]) s.setEncoding('utf8').on('data', d => { w.stir(); out += d; if (echo) to.write(d); });
    const status = await new Promise(done => { c.on('error', e => { out += String(e); done(null); }); c.on('close', done); });
    w.end(); rmSync(beat, {force: true}); if (!stuck || turn >= tries) return {status: stuck ? null : status, out, stuck};
    await again?.();
  }
}

// One of `n` places at something everybody on the machine shares. A place whose
// holder is no longer running is free again.
export async function place(what, n, say = () => {}) {
  const dir = join(tmpdir(), 'fresh-places'); mkdirSync(dir, {recursive: true});
  const alive = running; let named = Date.now();
  // Waiting is counted apart from working: build.mjs and crew/tests.mjs print both.
  const asked = performance.now(), waited = () => { const c = globalThis.freshClock ??= {}; c.wait = (c.wait ?? 0) + (performance.now() - asked) / 1000; };
  for (let told = false; ; await wait(150 + Math.random() * 200)) {
    for (let i = 0; i < n; i++) {
      const file = join(dir, `${what}-${i}`);
      try { const f = openSync(file, 'wx'); writeSync(f, String(process.pid)); closeSync(f); globalThis.freshPlaced = (globalThis.freshPlaced ?? 0) + 1; let held = true; const free = () => { if (!held) return; held = false; globalThis.freshPlaced--; process.off('exit', free); rmSync(file, {force: true}); }; process.once('exit', free); waited(); return free; } catch (e) { if (!['EEXIST', 'EPERM', 'EBUSY', 'EACCES'].includes(e.code)) throw e; }
      // Read again before it is freed: the holder may have ended by itself, and another may have the place by now.
      try { const pid = +readFileSync(file, 'utf8'); if (pid && !alive(pid) && +readFileSync(file, 'utf8') === pid) rmSync(file, {force: true}); } catch { /* just let go */ }
    }
    if (!told) { told = true; say(`waiting for a free place: ${what}`); } pulse();
    // Nobody stops another's work, but it can be known who has the places.
    if (Date.now() - named > 300000) { named = Date.now(); say(`still waiting for a free place: ${what}. Held by ${Array.from({length: n}, (_, i) => { try { const f = join(dir, `${what}-${i}`); return `process ${readFileSync(f, 'utf8')} for ${Math.round((Date.now() - statSync(f).mtimeMs) / 60000)} min`; } catch { return ''; } }).filter(Boolean).join(', ')}`); }
  }
}

// A browser spoken to through a pipe: no port, no window, a profile of its own.
export async function open() {
  if (!EDGE) throw Error('Neither Edge nor Chrome is installed');
  const kept = process.env.FRESH_PROFILE /* a folder that stays: the ship's shaders are then made once, not anew for 85 s each time; one browser at a time */, profile = kept ?? mkdtempSync(join(tmpdir(), 'fresh-shots-'));
  const child = spawn(EDGE, ['--headless=new', '--remote-debugging-pipe', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-sync', '--mute-audio', '--enable-unsafe-webgpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--window-size=640,480', 'about:blank'], {stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'], windowsHide: true});
  const asked = new Map(), hears = new Set(); let n = 0, rest = '', gone = null;
  const end = why => { gone = Error(why); for (const [, r] of asked) r.no(gone); asked.clear(); };
  child.once('exit', c => end(`the browser ended (${c})`)); child.once('error', e => end(e.message)); child.stdio[3].on('error', () => {});
  child.stdio[4].setEncoding('utf8').on('data', d => {
    const list = (rest + d).split('\0'); rest = list.pop();
    for (const t of list) { const m = JSON.parse(t), r = asked.get(m.id); if (r) { asked.delete(m.id); m.error ? r.no(Error(m.error.message)) : r.yes(m.result); } else for (const h of hears) h(m); }
  });
  const ask = (method, params = {}, sessionId) => new Promise((yes, no) => { if (gone) return no(gone); asked.set(++n, {yes, no}); child.stdio[3].write(JSON.stringify({id: n, method, params, ...(sessionId && {sessionId})}) + '\0'); });
  const close = async () => { await Promise.race([ask('Browser.close').catch(() => {}), wait(1500)]); if (child.exitCode === null) { child.kill(); await wait(200); } if (kept) return; for (let i = 0; i < 150; i++) try { rmSync(profile, {recursive: true, force: true}); break; } catch { await wait(200); } }; // 30 s: on a busy machine the browser lets go late, and 2 s left 1,940 folders (77 GB) on C
  return {ask, close, hears, stop: () => { child.kill(); end('it was stuck and has been closed'); }};
}

// A build marks its folder until it has finished. One that failed leaves the ship
// of the time before in it, and pictures of that have been judged as new (#1898).
export function fit(pack) {
  if (process.env.FRESH_OLD) return;
  let mark; try { mark = readFileSync(join(here, '../public', pack, 'unfinished.txt'), 'utf8'); } catch { return; }
  let runs = true; try { process.kill(+mark.split('\n')[0], 0); } catch (e) { runs = e.code === 'EPERM'; }
  throw Error(`${pack} still holds the OLD ship: its last build ${runs ? 'is not finished yet' : 'FAILED'} (${mark.split('\n')[1]}). No pictures were taken. If you want the old one, set FRESH_OLD=1 and say so under the picture.`);
}

// `list`: [{as, view, w, h, change}]. `view` is a name in the package or a view
// of one's own. Returns what the page said of each, and what went wrong on it.
export async function shots(pack, list, {say = () => {}, seconds = +(process.env.FRESH_WAIT ?? 300), query = ''} = {}) {
  fit(pack);
  // A page that is stuck answers nothing, not even that it is not ready. Then its
  // browser is closed, its place given back, and what is missing asked of a new one.
  const before = {done: [], errors: []};
  for (let turn = 1; ; turn++) {
    const r = await sitting(pack, list.slice(before.seen ?? 0), {say, seconds, query}, before).catch(e => { if (!e.stuck || turn > 1) throw e; say(`${e.message} Its browser is closed and its place given back; once more.`); return null; });
    if (r) return {done: before.done, errors: [...new Set([...before.errors, ...r.errors])], graded: r.graded};
  }
}
async function sitting(pack, list, {say: tell, seconds, query}, before) {
  const free = await place('page', PAGES, tell), b = await open().catch(e => { free(); throw e; }), errors = [];
  let stuck = null; const w = watch(quiet => { stuck ??= Object.assign(Error(`The page of ${pack} has shown no progress for ${quiet} s (${before.done.length} pictures done).`), {stuck: true}); b.stop(); }), say = t => { w.stir(); tell(t); };
  try {
    const {targetId} = await b.ask('Target.createTarget', {url: 'about:blank'}), {sessionId} = await b.ask('Target.attachToTarget', {targetId, flatten: true});
    b.hears.add(m => {
      if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value ?? a.description).join(' '));
    });
    await b.ask('Runtime.enable', {}, sessionId); await b.ask('Page.enable', {}, sessionId);
    const run = async text => { const r = await b.ask('Runtime.evaluate', {expression: text, awaitPromise: true, returnByValue: true}, sessionId); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
    const load = async () => {
      await b.ask('Page.navigate', {url: `${SITE}/fresh.html?pack=${pack}${query}`}, sessionId);
      for (const until = Date.now() + seconds * 1000; ; await wait(120)) {
        const s = await run(`(() => { const s = document.getElementById('status')?.textContent ?? ''; return {ready: !!window.fresh?.ready, s}; })()`).catch(() => ({s: ''}));
        if (stuck) throw stuck; if (s.ready) { w.stir(); return; }
        if (/no WebGPU|missing|does not belong|error|invalid|must be/i.test(s.s)) throw Error(`the page says: ${s.s}`);
        if (Date.now() > until) throw Error(`the page did not get ready in ${seconds} s. It says: ${s.s || 'nothing'}. ${errors[0] ?? ''}`);
      }
    };
    await load();
    const look = await run(`({grade: typeof fresh.r.look.grade === 'number', views: Object.keys(fresh.views)})`), done = before.done;
    for (const q of list) {
      before.seen = (before.seen ?? 0) + 1;
      if (typeof q.view === 'string' && !look.views.includes(q.view)) throw Error(`${pack} has no view ${q.view}. There are: ${look.views.join(', ')}`);
      if (q.graded && !look.grade) continue;
      const once = () => Promise.race([run(`${q.first ? q.first + ';' : '' /* said to the page before the picture: crew/moving.mjs turns doors and engines by it */}fresh.shot(${JSON.stringify(q.view)}, ${q.w ?? 1280}, ${q.h ?? 720}, 1, ${JSON.stringify(q.as)}, ${JSON.stringify({...q.change, ...(look.grade && q.graded !== undefined && {grade: +q.graded})})})`), wait(40000).then(() => { throw Error('no picture within 40 s'); })]);
      // The page loads itself anew when somebody changes its code, and draws
      // nothing while its shader is half written. Then wait, and once more.
      const take = async () => { const n = errors.length, said = await once(); await wait(30); const bad = errors.slice(n).find(e => /^GPU:/.test(e)); if (bad) throw Error(bad); return said; };
      let said; for (const until = Date.now() + PATIENCE; said === undefined;) try { said = await take(); w.stir(); } catch (e) {
        if (stuck) { before.seen--; throw stuck; }
        if (Date.now() > until) throw Error(`the page draws nothing, and has not for ${PATIENCE / 1000} s. Somebody is at work on fresh/app; try again soon. It says: ${e.message.split('\n')[0]}`);
        say(`again: ${e.message.split('\n')[0]}`); await wait(4000); await load().catch(() => {}); errors.length = 0;
      }
      done.push({...q, said});
    }
    return {errors, graded: look.grade};
  } catch (e) { before.errors.push(...errors); throw stuck ?? e; } finally { w.end(); await b.close(); free(); }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a.splice(i, 2)[1]; }, flag = k => { const i = a.indexOf('--' + k); return i >= 0 && !!a.splice(i, 1); };
  const [w, h] = opt('size', '1280x720').split('x').map(Number), as = opt('as', ''), neutral = flag('neutral'), night = opt('night'), hour = opt('hour'), [pack, ...views] = a; // --night: seconds since she struck; the package needs its flood
  if (!pack || !views.length) { console.log('node fresh/shots.mjs <pack> <view> [<view> ...] [--size 1280x720] [--as prefix] [--neutral] [--hour day|evening|night: in the film look] [--night 5400]'); process.exit(1); }
  try {
    const r = await shots(pack, views.map(v => ({as: (as + v).toLowerCase().replace(/[^a-z0-9-]/g, '-').slice(0, 60), view: v, w, h, ...(neutral ? {graded: 0} : (night !== undefined || hour) && {graded: 1}), ...(hour && {change: {day: {day: 1, evening: .12, night: .004}[hour] ?? +hour}}), ...(night !== undefined && {change: {night: +night}})})), {say: console.log});
    for (const d of r.done) console.log(`fresh/out/${d.as}.png: ${d.said}`);
    for (const e of r.errors) console.error('The page: ' + e);
  } catch (e) { console.error(e.message); process.exit(1); }
  process.exit(0);
}
void here;
