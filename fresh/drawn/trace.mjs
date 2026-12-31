// What a program really hangs on: node --import ./fresh/drawn/trace.mjs <program>
//
// Writes down every file that is imported, and by whom, and every file or folder
// that is read, and by whom. So nobody has to guess it from the text. The store
// of drawn ships (store.mjs) and crew/tests.mjs both build on this.
import {registerHooks, syncBuiltinESMExports} from 'node:module';
import cp from 'node:child_process';
import fs from 'node:fs';
import {names, now, real, sha, short} from './files.mjs';

class Trace {
  // `loaded`: what came in as a module. Node's loader reads those too, for nobody in particular.
  constructor() { this.loads = 0; this.loaded = new Set(); this.edges = new Map(); this.reads = new Map(); this.odd = new Map(); this.asked = new Set(); this.ships = []; this.files = new Map(); }
  put(map, by, what) { if (!map.has(by)) map.set(by, new Set()); map.get(by).add(what); }
  note(kind, p, value) { const s = short(p); if (!s || s.startsWith('fresh/out/')) return; const by = reader(); if (by === 'fresh/drawn/files.mjs' || !by && this.loaded.has(s)) return; const k = `${kind}|${s}`; if (!this.files.has(k)) this.files.set(k, value ?? now(k)); this.put(this.reads, by, k); }
  // An object somebody asked for, so that those nobody asked for can be left out.
  want(name) { this.asked.add(name); }
  // A ship that came from the store: it hangs on what it was drawn from. The
  // objects were loaded only to look it up, so those do not count.
  ship(name, {notes, besides, used, via}) { this.loads--; if (!this.ships.some(s => s.name === name)) this.ships.push({name, notes, besides, used, via}); }

  // Everything that is reached from the files `from`. `skip(by, to)` cuts an import,
  // `mute` names readers whose reading is written down in another way.
  reach(from, {skip = () => false, mute = new Set()} = {}) {
    // `via`: by which file each was reached, on the shortest way.
    const seen = new Set(from), todo = [...from], notes = {}, via = {};
    for (const p of todo) {
      notes[`f|${p}`] = this.files.get(`f|${p}`) ?? now(`f|${p}`);
      for (const q of this.edges.get(p) ?? []) if (!seen.has(q) && !skip(p, q)) { seen.add(q); via[q] = p; todo.push(q); }
      if (!mute.has(p)) for (const k of this.reads.get(p) ?? []) { notes[k] = this.files.get(k); via[k.slice(2)] ??= p; }
    }
    return {notes, seen, via, odd: [...this.odd].filter(([p]) => seen.has(p) && !mute.has(p)).flatMap(([p, s]) => [...s].map(w => `${p}: ${w}`))};
  }
}

// The file whose code is at work: the nearest one that is not this.
function reader() {
  const was = Error.stackTraceLimit; Error.stackTraceLimit = 16; const s = new Error().stack; Error.stackTraceLimit = was;
  for (const [u] of s.matchAll(/file:\/\/\/[^\s)]+?(?=:\d+:\d+)/g)) if (!u.endsWith('/drawn/trace.mjs')) return short(u);
  return '';
}

if (!globalThis.freshTrace) {
  const trace = globalThis.freshTrace = new Trace(), bare = u => u?.split(/[?#]/)[0];
  registerHooks({
    resolve(what, at, next) {
      const by = at.parentURL?.startsWith('file:') ? short(bare(at.parentURL)) : ''; let r;
      try { r = next(what, at); } catch (e) { if (by && /^[./]/.test(what)) { const k = `f|${short(new URL(what, at.parentURL))}`; trace.files.set(k, '-'); trace.put(trace.reads, by, k); } throw e; }
      if (r.url.startsWith('file:')) { const to = short(bare(r.url)); if (to) trace.put(trace.edges, by, to); }
      return r;
    },
    load(url, at, next) { if (url.startsWith('file:')) { const p = short(bare(url)); if (p) { trace.loaded.add(p); trace.files.set(`f|${p}`, now(`f|${p}`)); } } return next(url, at); },
  });
  // Node's own functions call each other, and so do these: only the outermost call is heard.
  let deep = 0;
  const wrap = (o, name, see) => { const f = o[name]; o[name] = Object.assign(function (...a) { if (deep) return f.apply(this, a); deep++; try { let r; try { r = f.apply(this, a); } catch (e) { see(a, null); throw e; } see(a, r); return r; } finally { deep--; } }, f); };
  const file = (a, r) => { if (typeof a[0] !== 'number') trace.note('f', a[0], r == null ? '-' : typeof r === 'string' || Buffer.isBuffer(r) ? sha(r) : undefined); };
  const seen = a => { if (typeof a[0] !== 'number') { let dir = false; try { dir = real.statSync(a[0]).isDirectory(); } catch { /* not there */ } if (!dir) trace.note('f', a[0]); } };
  wrap(fs, 'readFileSync', file); wrap(fs, 'existsSync', (a, r) => trace.note('e', a[0], r ? '+' : '-'));
  wrap(fs, 'statSync', seen); wrap(fs, 'openSync', a => { if (/^r|^undefined/.test(String(a[1]))) seen(a); }); wrap(fs, 'readFile', seen); wrap(fs, 'createReadStream', seen); wrap(fs.promises, 'readFile', seen);
  wrap(fs, 'readdirSync', (a, r) => trace.note('d', a[0], r?.every(n => typeof n === 'string') ? names(r) : undefined));
  // Another program: the files it is given are written down; what it reads besides is not known.
  for (const n of ['spawnSync', 'spawn', 'execFileSync', 'execFile', 'execSync', 'exec', 'fork']) wrap(cp, n, a => {
    const list = [a[0], ...Array.isArray(a[1]) ? a[1] : []].filter(v => typeof v === 'string'); trace.put(trace.odd, reader(), `runs ${list.join(' ').slice(0, 160)}`);
    for (const v of list) if (v.length < 250 && /\.\w+$/.test(v) && real.existsSync(v)) trace.note('f', v);
  });
  syncBuiltinESMExports();
  // A test tells crew/tests.mjs what it hung on: FRESH_NOTES=<file> <test>. Pictures
  // and packs under public/ change all day and count only if the test itself reads them.
  const to = process.env.FRESH_NOTES, main = short(process.argv[1] ?? '');
  if (to && /^tests\/fresh-.*\.test\.js$/.test(main)) process.once('exit', () => {
    const PROPS = 'fresh/ship/props.mjs', r = trace.reach([main, ''], {mute: new Set(trace.loads <= 0 ? [PROPS, 'fresh/drawn/store.mjs'] : []), skip: (by, q) => by === PROPS && /^fresh\/ship\/props\//.test(q) && trace.loads <= 0 && !trace.asked.has(q.slice(17, -4))});
    for (const k of Object.keys(r.notes)) if (k.slice(2).startsWith('public/') && !trace.reads.get(main)?.has(k) || k === 'f|') delete r.notes[k];
    real.writeFileSync(to, JSON.stringify({notes: r.notes, via: r.via, odd: r.odd, ships: trace.ships, clock: globalThis.freshClock ?? {}, secs: process.uptime(), cpu: process.cpuUsage().user / 1e6, gb: process.resourceUsage().maxRSS / 1e6}));
  });
}
export const trace = globalThis.freshTrace;
