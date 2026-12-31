// Lifts what hangs under the lining of the first-class passages up behind it, where there is room.
//
//   FRESH_LINING=passages FRESH_RUNS=<folder with a copy> node --max-old-space-size=8000 fresh/crew/tools/passage-raise.mjs [B,C] [minutes]
//
// Writes only to a copy. A run keeps its way, its ends and its joints: only its low level pieces go up, with a slope
// at each side, and take along the branches that sit on them and the cables of a tray (runs-raise-step.mjs). A piece
// goes up only if afterwards no run lies deeper in another, or in steel, or in the deck, than before. What finds no
// room stays: passage-trunks.mjs cases it in.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {writeFileSync} from './runs-lock.mjs';
import {LISTS, RUNS_AT, plain} from '../../ship/networks.mjs';
import {sunk} from '../../ship/passage-trunks.mjs';
import {work} from '../../ship/systems.mjs';
import {deckZ, headAt, stripsAt} from '../../ship/plan.mjs';
import {REACH, beyond, bitsOf, counts, flangeBits, half, joints, together} from './runs-clash.mjs';
import {field} from './steel-cross.mjs';
import {raise} from './runs-raise-step.mjs';

const dir = fileURLToPath(RUNS_AT); if (resolve(dir) === resolve(fileURLToPath(new URL('../runs/', import.meta.url)))) { console.error('Prepare it on a copy: FRESH_RUNS=<folder>'); process.exit(1); }
const decks = (process.argv[2] ?? 'B,C').split(','), END = Date.now() + 6e4 * (process.argv[3] ?? 30), began = Date.now(), say = t => console.log(`${((Date.now() - began) / 1000).toFixed(0).padStart(5)} s ${t}`);
const MINE = ['ventilation', 'electrical', 'electrical-cabins', 'plumbing-fresh'], list = v => v == null ? [] : [v].flat(), len = (a, b) => Math.hypot(...a.map((v, k) => v - b[k]));

// --- all runs, by name ---------------------------------------------------------------------
const J = new Map(LISTS.flatMap(n => { try { return [[n, JSON.parse(readFileSync(resolve(dir, n + '.json'), 'utf8'))]]; } catch { return []; } }));
const E = new Map(), home = new Map(); for (const [n, j] of J) for (const e of plain(n, j)) { E.set(e.id, e); home.set(e.id, n); }
const raw = new Map(MINE.flatMap(n => { const j = J.get(n), L = Array.isArray(j) ? j : j.groups ? j.groups.filter(g => !g.mirror).flatMap(g => g.entries.filter(e => !e.mirror)) : j.entries ?? j.runs; return L.map(e => [e.id, e]); }));
const kin = new Map(), tie = (a, b) => { if (E.has(a) && E.has(b)) for (const [p, q] of [[a, b], [b, a]]) (kin.get(p) ?? kin.set(p, new Set()).get(p)).add(q); };
for (const e of E.values()) for (const k of [...list(e.from), ...list(e.to), ...list(e.needs), ...list(e.inside)]) tie(e.id, k);

// --- who lies where --------------------------------------------------------------------------
const cells = new Map(), W = new Map(), key = (x, y, z) => (x + 100) * 1e6 + (y + 100) * 1e3 + z + 100;
const over = function* (b) { for (let x = Math.floor(b.lo[0]); x <= Math.floor(b.hi[0]); x++) for (let y = Math.floor(b.lo[1]); y <= Math.floor(b.hi[1]); y++) for (let z = Math.floor(b.lo[2]); z <= Math.floor(b.hi[2]); z++) yield key(x, y, z); };
const bodyOf = (e, w) => [...bitsOf(w, e.id), ...flangeBits(w, e.id)];
const enter = (e, w) => { W.set(e.id, w); if (counts(e)) for (const b of bodyOf(e, w)) for (const k of over(b)) (cells.get(k) ?? cells.set(k, new Set()).get(k)).add(b); };
const leave = id => { const e = E.get(id); if (counts(e)) for (const b of bodyOf(e, W.get(id))) for (const k of over(b)) for (const q of cells.get(k) ?? []) if (q.i === id) cells.get(k).delete(q); };
for (const e of E.values()) if (e.path) enter(e, work(e));
const steel = field(); say(`${E.size} entries, ${W.size} runs`);

// How deep each of `these` lies in what: other runs (by name), steel, the deck above. `at`: the entries as they would be.
function touches(ids, at, way) {
  const T = new Map(), near = new Set(ids); for (const id of ids) for (const k of kin.get(id) ?? []) { near.add(k); for (const m of kin.get(k) ?? []) if (E.get(k) && !E.get(k).path || at.has(m)) near.add(m); }
  const get = id => at.get(id) ?? E.get(id), wOf = id => way.get(id) ?? W.get(id), all = [...near].map(get), Js = joints(all, {get: wOf}), deep = (k, v) => T.set(k, Math.max(T.get(k) ?? 0, v));
  for (const id of ids) { const e = get(id); if (!counts(e)) continue; const w = wOf(id), P = bodyOf(e, w), seen = new Set();
    const ask = (p, q) => { if (q.i === id) return; const o = get(q.i), fl = !!(p.flange || q.flange); if (together(e, o, fl)) return; const k = id < q.i ? `${id} | ${q.i}` : `${q.i} | ${id}`; for (const d of beyond(p, q, Js.get(k), REACH(half(w), half(wOf(q.i))))) deep(k, d.deep); };
    for (const p of P) { seen.clear(); for (const c of over(p)) for (const q of cells.get(c) ?? []) if (!seen.has(q)) { seen.add(q); if (!at.has(q.i)) ask(p, q); } }
    for (const o of ids) if (o > id && counts(get(o))) for (const p of P) for (const q of bodyOf(get(o), wOf(o))) ask(p, q);
    for (const h of steel(e, w)) deep(`${id} # ${h.steel}`, h.deep);
    const up = Array.isArray(e.size) ? e.size[1] / 2 : (e.size ?? .02) / 2;
    for (const p of w.line) for (const d of decks) if (stripsAt(d, p[0]).length && p[2] > deckZ(d, p[0]) + 1.5 && p[2] < headAt(d, p[0]) + .02) { const v = p[2] + up + .012 - headAt(d, p[0]); if (v > 0) deep(`${id} # deck`, v); } }
  return T;
}
const copy = e => structuredClone(e), changedOf = (a, b) => JSON.stringify([a.path, a.at, a.joints, a.through]) !== JSON.stringify([b.path, b.at, b.joints, b.through]);
// One try: the low pieces of `id` go up by BY, and what lies in the way above them with them, layer after layer.
const near = (id, pts) => { const L = W.get(id).line, out = []; for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], l = len(a, b), n = Math.max(1, Math.round(l / .1)); if (Math.abs(b[2] - a[2]) > .06 * l + 1e-6) continue; for (let k = 0; k <= n; k++) { const p = a.map((v, j) => v + (b[j] - v) * k / n); if (pts.some(q => Math.abs(q[0] - p[0]) < .45 && Math.abs(q[1] - p[1]) < .45 && p[2] > q[2] - .06)) out.push(p); } } return out; };
function attempt(id, pts, BY) {
  const pieces = {[id]: pts}; let no = null;
  for (let layer = 0; layer < 7; layer++) {
    no = once(pieces, id, BY); if (no === null || typeof no === 'string') return no;
    const over = no.run; if (pieces[over] || !raw.has(over) || Object.keys(pieces).length > 12) return 'run ' + home.get(over); const up = near(over, Object.values(pieces).flat()); if (!up.length) return 'run ' + home.get(over) + ', upright'; pieces[over] = up;
  }
  return 'too many layers';
}
function once(pieces, id, BY) {
  const some = new Set(Object.keys(pieces)); for (let r = 0, edge = [...some]; r < 3; r++) { const next = []; for (const k of edge) for (const m of kin.get(k) ?? []) if (!some.has(m)) { some.add(m); next.push(m); } edge = next; if (some.size > 700) break; }
  const L = [...some].map(k => copy(E.get(k))), duct = E.get(id).mitre === true;
  const told = raise(L, pieces, new Set(), {BY, SLOPE: duct ? Math.max(.3, BY * 2) : Math.max(.5, BY * 20) /* under 3 degrees, where a cable or a pipe needs no bend */, again: true}); if (!Object.keys(told.pieces).length) return 'short';
  const at = new Map(L.filter(e => changedOf(e, E.get(e.id))).map(e => [e.id, e])); if (!at.size) return 'short';
  for (const k of at.keys()) if (!raw.has(k)) return 'joined to a list of others'; const way = new Map();
  for (const [k, e] of at) if (e.path) { const w = work(e); if (w.bad.length > W.get(k).bad.length) { if (process.env.TELL) console.log(k, 'by', BY, w.bad.slice(0, 2).join('; ')); return 'bend ' + home.get(k) + ' ' + E.get(k).what; } way.set(k, w); }
  const ids = [...way.keys()], was = touches(ids, new Map(), new Map()), is = touches(ids, at, way); for (const [k, v] of is) if (v > (was.get(k) ?? 0) + .002) { if (k.includes('#')) return k.split(' # ')[1].replace(/[-/\d.].*/, ''); const o = k.split(' | ').find(q => !at.has(q)); return o ? {run: o} : 'two that went up'; }
  for (const [k, e] of at) { if (e.path) leave(k); E.set(k, e); if (e.path) enter(e, way.get(k)); const r = raw.get(k); for (const f of ['path', 'at', 'joints', 'through', 'bend']) if (e[f] !== undefined && r[f] !== undefined) r[f] = e[f]; }
  return null;
}

// --- the search ------------------------------------------------------------------------------
// The level pieces of one run, apart where they lie apart.
const jobs = new Map(); for (const d of decks) for (const q of sunk(d)) if (raw.has(q.id)) (jobs.get(q.id) ?? jobs.set(q.id, []).get(q.id)).push([q.x, q.y, q.z, q.top - q.low + .012, q.m]);
const parts = []; for (const [id, P] of jobs) { let now = null; for (const p of P) { if (now && len(p, now.at(-1)) < 1.2 && Math.abs(p[2] - now.at(-1)[2]) < .04) now.push(p); else parts.push({id, P: now = [p]}); } }
const need = q => Math.max(...q.P.map(p => p[3])), metres = q => q.P.reduce((s, p) => s + p[4], 0); say(`${parts.length} low pieces, ${parts.reduce((s, q) => s + metres(q), 0).toFixed(0)} m`);
let todo = parts.sort((a, b) => need(a) - need(b)), done = 0, why = {};
for (let round = 0; round < 4 && todo.length && Date.now() < END; round++) {
  const rest = []; why = {}; let went = 0;
  for (const q of todo) { if (Date.now() > END) { rest.push(q); continue; }
    let no = null, up = 0; for (const by of [need(q), ...need(q) > .12 ? [need(q) / 2] : [], ...need(q) > .06 ? [.04] : []]) { no = attempt(q.id, q.P.map(p => p.slice(0, 3)), +by.toFixed(3)); if (no === null) { up = +by.toFixed(3); break; } }
    if (up) { went++; for (const p of q.P) { p[2] += up; p[3] -= up; } } if (need(q) > .002) { rest.push(q); if (!up) why[no] = (why[no] ?? 0) + metres(q); } else done += metres(q); }
  say(`round ${round + 1}: ${went} pieces went up, ${done.toFixed(0)} m now behind the lining, ${rest.reduce((s, q) => s + metres(q), 0).toFixed(0)} m not; in the way of those that stayed: ${Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `${k} ${v.toFixed(0)} m`).join(', ')}`);
  todo = rest.sort((a, b) => need(a) - need(b)); if (!went) break;
}
for (const n of MINE) { const file = resolve(dir, n + '.json'), old = readFileSync(file, 'utf8'), text = old.includes('\n{') ? old.split('\n').map(l => { const c = l.endsWith(',') ? ',' : '', b = c ? l.slice(0, -1) : l; if (!b.startsWith('{"id"')) return l; let id; try { id = JSON.parse(b).id; } catch { return l; } const r = raw.get(id); return r ? JSON.stringify(r) + c : l; }).join('\n') : JSON.stringify(J.get(n)); JSON.parse(text); if (text !== old) { writeFileSync(file, text); say(`${n} written`); } }
