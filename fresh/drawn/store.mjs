// The store of drawn ships: fresh/out/drawn. assemble() asks it first.
//
// A ship of the same modules, drawn from the same files, is not drawn twice, by
// whichever test or build it is wanted. The files are not guessed: make.mjs draws
// each ship in a process of its own, with trace.mjs listening, and writes down
// what the drawing really imported and read. An entry holds only while every one
// of those files is as it was. An object nobody set down does not count, except
// for the older kinds it stands for.
//
//   FRESH_DRAWN=0    draws everything anew and keeps nothing, to compare
import {existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, utimesSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {deserialize, serialize} from 'node:v8';
import {zstdCompressSync, zstdDecompressSync} from 'node:zlib';
import {MATERIALS, Ship, addMaterial, lateMaterials} from '../ship/core.mjs';
import {TEXTURES} from '../ship/materials.mjs';
import {OUTSIDE, keepTakes, putTakes} from '../ship/claims.mjs';
import {SETTINGS, USUAL, loadProps, meansNow, sheetsNow, worksOf} from '../ship/props.mjs';
import {plan} from '../ship/plan.mjs';
import {changed, print, sha} from './files.mjs';

const here = import.meta.dirname, dir = join(here, '../out/drawn'), KEEP = 3, MOST = 90, FORMAT = 2;
const wait = ms => new Promise(r => setTimeout(r, ms));
// The settings by the environment that change a drawing; those of the tools do not.
const env = () => Object.entries(process.env).filter(([k]) => /^(FRESH|WT)_/.test(k) && !/^FRESH_(DRAWN|PAGES|OLD|TRACE|SITE|BROWSER|NOTES|LIGHT|PULSE|QUIET)$/.test(k)).sort().map(p => p.join('=')).join(' ');
export const usable = (ship, how) => process.env.FRESH_DRAWN !== '0' &&!globalThis.freshDrawing && !how.modules && !how.each && how.only && !OUTSIDE.takes && !Object.values(ship).some(v => typeof v === 'function') && !ship.props && !(ship.kinds?.parts.length > 1) && ship.parts.length === 1 && !ship.pos.length && JSON.stringify(SETTINGS) === USUAL;

// --- what an entry hangs on besides files ------------------------------------
// The older kinds each object stands for; the names and kinds of the materials
// (not their colours, which the ship does not hold); of the list and the shared
// sheets only the lines of the objects that were used.
const plain = v => sha(JSON.stringify(v) ?? '');
const LATE = () => new Set(lateMaterials());
export function besides(props, {stands, sheets, textures}) {
  const late = LATE(), means = meansNow(), e = n => { const f = props.found.get(n); return !f ? 'none' : f.def ? 'there' : String(f.error?.message); };
  return {
    node: process.version, format: FORMAT,
    as: plain([...props.found.values()].filter(f => f.def?.as).map(f => [f.name, f.def.as])),
    materials: plain(Object.entries(MATERIALS).filter(([n]) => !late.has(n)).map(([n, {tint, pass, rough, bump, coat, metal, known, ...m}]) => [n, m, !!known])),
    ...Object.fromEntries(stands.map(n => ['stands ' + n, plain([e(n), props.wanted.get(n)])])),
    ...Object.fromEntries(sheetsNow(sheets).map((v, i) => ['sheet ' + sheets[i], v === 'old' ? v : sha(v)])),
    textures: textures.filter(t => !means[t]).join(' '),
  };
}
const unlike = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].find(k => a[k] !== b[k]);

// --- packing -----------------------------------------------------------------
const REAL = ['pos', 'nrm', 'uv'], WHOLE = ['vmat', 'vpart', 'vleaf', 'idx'];
const flat = s => { const o = {}; for (const [k, v] of Object.entries(s)) o[k] = REAL.includes(k) ? Float64Array.from(v) : WHOLE.includes(k) ? Int32Array.from(v) : v; return o; };
const PROPS = ['made', 'stands', 'uses', 'warnings', 'later', 'deep'];
// What a ship is, in one piece, so that things pointing at each other still do.
export function pack(ship, result, memory) {
  const p = ship.props, works = [], bare = {...flat(ship), props: undefined, kinds: ship.kinds && flat(ship.kinds)};
  for (const r of ship.kinds?.parts ?? []) if (r.works) { works.push([r.index, r.prop]); }
  const held = works.map(([i]) => { const r = ship.kinds.parts[i], w = r.works; r.works = null; return () => { r.works = w; }; });
  try {
    const late = lateMaterials().map(n => [n, MATERIALS[n]]);
    return zstdCompressSync(serialize({ship: bare, works, props: Object.fromEntries(PROPS.map(k => [k, p[k]])), errors: [...p.found.values()].filter(f => f.def && f.error).map(f => [f.name, f.error]), late, names: Object.keys(MATERIALS), textures: [...TEXTURES], takes: keepTakes(), memory, result}), {params: {[100]: 1}});
  } finally { for (const f of held) f(); }
}
const list = a => { if (process.env.FRESH_TYPED === '1') return a; const n = a.length, out = new Array(n); for (let i = 0; i < n; i++) out[i] = a[i]; return out; };
export async function unpack(o, ship, props) {
  const {memory, takes, result} = o;
  for (const [n, m] of o.late) addMaterial(n, m);
  for (const t of o.textures) if (!TEXTURES.includes(t)) TEXTURES.push(t);
  // Objects drawn here before may have brought their materials in another order.
  const at = new Map(Object.keys(MATERIALS).map((n, i) => [n, i])), to = o.names.map(n => at.get(n)), moved = to.some((v, i) => v !== i);
  const full = (s, k) => { for (const f of [...REAL, ...WHOLE]) k[f] = list(s[f]); for (const f of Object.keys(s)) if (!(f in k) || ![...REAL, ...WHOLE].includes(f)) k[f] = s[f]; if (moved) { const m = k.vmat; for (let i = 0; i < m.length; i++) m[i] = to[m[i]]; } return k; };
  full(o.ship, ship); if (o.ship.kinds) ship.kinds = full(o.ship.kinds, Object.create(Ship.prototype)); if (moved) ship.material = to[ship.material] ?? -1;
  Object.assign(props, o.props); for (const [n, e] of o.errors) props.found.get(n).error = e;
  for (const [i, n] of o.works) ship.kinds.parts[i].works = worksOf(props.found.get(n).def, ship.kinds.parts[i].options);
  ship.props = props; putTakes(takes);
  // What a module keeps for others to read, such as the list of the wires.
  for (const [file, name, was] of memory) {
    const has = (await import(new URL('../../' + file, import.meta.url).href))[name];
    if (Array.isArray(has)) { has.length = 0; for (const v of was) has.push(v); } else if (has instanceof Map) { has.clear(); for (const [k, v] of was) has.set(k, v); } else if (has instanceof Set) { has.clear(); for (const v of was) has.add(v); } else { for (const k of Object.keys(has)) delete has[k]; Object.assign(has, was); }
  }
  return result;
}

// --- looking up ----------------------------------------------------------------
const json = f => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } };
const nameOf = (how, all) => { const names = Object.keys(all).filter(n => (!how.only || how.only.includes(n)) && !how.without?.includes(n)), e = env(); return (how.only ? names.length > 6 ? `${names.length}-${plain(names)}` : names.join('+') : `whole${how.without?.length ? '-' + how.without.join('-') : ''}`) + (e ? `-${sha(e).slice(0, 6)}` : ''); };
const entries = name => { try { return readdirSync(dir).filter(f => f.startsWith(name + '@') && f.endsWith('.json')).map(f => join(dir, f)).sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs); } catch { return []; } };
// The entry that holds today, and why the newest one does not.
export function find(name, props) {
  let why = 'never drawn before';
  for (const [i, f] of entries(name).entries()) {
    const m = json(f); if (!m || !existsSync(f.replace(/json$/, 'bin'))) continue;
    const no = m.besides.format !== FORMAT ? 'the store' : changed(m.notes) ?? unlike(m.besides, besides(props, m.used)); if (no === undefined) return {file: f, ...m}; if (!i) why = `${no.replace(/^[fde]\|/, '')} has changed`;
  }
  return {why};
}
const clock = (k, t) => { const c = globalThis.freshClock ??= {}; c[k] = (c[k] ?? 0) + (performance.now() - t) / 1000; };
const alive = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };

// Fills `ship` from the store, drawing it first if need be. Returns what assemble()
// returns, or nothing if it cannot be kept: then the caller draws it himself.
export async function fetch(ship, how, all, props, place) {
  const {pulse, watched} = await import('../shots.mjs'), name = nameOf(how, all), lock = join(dir, name + '.busy'); mkdirSync(dir, {recursive: true});
  for (let turn = 0; turn < 3; turn++) {
    const e = find(name, props);
    if (e.file) {
      const t = performance.now(); let held; try { held = deserialize(zstdDecompressSync(readFileSync(e.file.replace(/json$/, 'bin')))); utimesSync(e.file, new Date(), new Date()); } catch { rmSync(e.file, {force: true}); continue; } // damaged, or just taken away
      // The modules are loaded as ever, only not asked to draw: some mend the plan while
      // they load, some in `before`. If the plan is not as it was for the one who drew,
      // because a test has changed it, the store cannot help.
      const mods = []; for (const n of Object.keys(all)) if (how.only.includes(n) && !how.without?.includes(n)) mods.push(await all[n]());
      if (print(plan) !== e.plan) return;
      if (e.again.length) {
        const aside = new Ship(); aside.props = await loadProps(); if (globalThis.freshTrace) globalThis.freshTrace.loads--;
        OUTSIDE.inside++; try { for (const m of mods) m.before?.(aside); } finally { OUTSIDE.inside--; }
        for (const [file, n, sum] of e.again) if (print((await import(new URL('../../' + file, import.meta.url).href))[n]) !== sum) return;
      }
      const out = await unpack(held, ship, props); globalThis.freshTrace?.ship(name, e); clock('read', t); return out;
    }
    // One draws, the others wait for it.
    let mine = false; try { writeFileSync(lock, String(process.pid), {flag: 'wx'}); mine = true; } catch { /* somebody is at it */ }
    if (!mine) { const t = performance.now(); while (existsSync(lock)) { const pid = +(json(lock) ?? 0); if (pid && !alive(pid)) { rmSync(lock, {force: true}); break; } pulse(); await wait(300); } clock('wait', t); turn -= .5; continue; }
    try {
      if (find(name, props).file) continue;
      const free = globalThis.freshPlaced ? null : await place('draw', 4), t = performance.now();
      try {
        const args = ['--max-old-space-size=9000', '--import', new URL('./trace.mjs', import.meta.url).href, join(here, 'make.mjs'), name, JSON.stringify({only: how.only, without: how.without})];
        const {status: code, out: said} = await watched(process.execPath, args, {echo: false, name: `the drawing of ${name}`, say: console.error, env: {...process.env, NODE_OPTIONS: '', NODE_TEST_CONTEXT: undefined}});
        // 3: its files changed while it was drawn. Not once more: where many write, that went on
        // for minutes. The caller draws it himself, as ever, and the next one keeps it.
        if (code) { if (process.env.FRESH_TRACE) console.error(`${name} is not kept: ${said.trim().split('\n').slice(-3).join(' | ')}`); return; }
      } finally { free?.(); clock('draw', t); }
    } finally { rmSync(lock, {force: true}); }
  }
}

// Called by make.mjs.
export function keep(name, bytes, m) {
  mkdirSync(dir, {recursive: true}); const base = join(dir, `${name}@${sha(JSON.stringify([m.notes, m.besides]))}`), aside = `${base}.${process.pid}`;
  writeFileSync(aside, bytes); renameSync(aside, base + '.bin'); writeFileSync(aside, JSON.stringify(m)); renameSync(aside, base + '.json');
  const drop = f => { for (const e of ['json', 'bin']) try { rmSync(f.replace(/json$/, e), {force: true}); } catch { /* being read */ } };
  for (const f of entries(name).slice(KEEP)) drop(f);
  const every = readdirSync(dir).filter(f => f.endsWith('.json')).map(f => join(dir, f)).sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs); for (const f of every.slice(MOST)) drop(f);
}
