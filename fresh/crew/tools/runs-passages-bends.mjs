// The last hand on what runs-passages.mjs laid, on the same copy, after runs-passages-ease.mjs:
//
//   FRESH_PASSAGE=B FRESH_RUNS=<the copy> node fresh/crew/tools/runs-passages-bends.mjs <folder with the lists as they were before>
//
// Only runs that differ from those before are touched, or things that hang on one. Each gets what ship/systems.mjs asks for:
//   joints  a start whose main goes another way now is led to it
//   bends   six times its own width for a cable, once for a pipe. The corners stay where they are if their legs are long
//           enough; if not, they are drawn along their own legs (easePath of runs-finish.mjs)
//   holes   where a deck is crossed now
// runs-finish.mjs does the same for all lists, and looks at each run alone: on 31 December that left 163 pairs of these runs in
// each other. Here a course is taken only if it lies in no other run, in no steel, and is no more in sight than before.
import {readFileSync, existsSync} from 'node:fs';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve as at_} from 'node:path';
import {writeFileSync} from './runs-lock.mjs'; // refuses the live lists
import {LISTS, RUNS_AT, plain, entries} from '../../ship/networks.mjs';
import {resolve, work} from '../../ship/systems.mjs';
import {clashes} from './runs-clash.mjs';
import {field} from './steel-cross.mjs';
import {easePath, holes} from './runs-finish.mjs';
import {showsAtPoint} from '../passage-sight.mjs';

const dir = fileURLToPath(RUNS_AT), before = process.argv[2]; if (!before || at_(dir) === at_(fileURLToPath(new URL('../runs/', import.meta.url)))) { console.error('Prepare it on a copy: FRESH_RUNS=<folder> … <folder before>'); process.exit(1); }
const L = v => v == null ? [] : [v].flat(), r4 = v => Math.round(v * 1e4) / 1e4, sub = (a, b) => a.map((v, k) => v - b[k]), len = v => Math.hypot(...v), more = (p, d, k) => p.map((v, i) => v + d[i] * k), dot = (a, b) => a.reduce((s, v, k) => s + v * b[k], 0);
const read = (d, n) => JSON.parse(readFileSync(at_(d, n + '.json'), 'utf8')), MINE = ['electrical', 'electrical-cabins', 'plumbing-fresh', 'plumbing-waste', 'ventilation', 'signs-wires'];
const was = new Map(MINE.flatMap(n => plain(n, read(before, n)).map(e => [e.id, JSON.stringify([e.path, e.at, e.size, e.from])]))), WAS = new Map(MINE.flatMap(n => plain(n, read(before, n)).map(e => [e.id, e])));
const all = entries().map(e => structuredClone(e)), byId = new Map(all.map(e => [e.id, e])), mine = new Set(all.filter(e => MINE.includes(e.by) && was.get(e.id) !== JSON.stringify([e.path, e.at, e.size, e.from])).map(e => e.id));
for (const e of all) if (e.path && MINE.includes(e.by) && [...L(e.from), ...L(e.to)].some(i => mine.has(i))) mine.add(e.id);

// ---- what one run wants ------------------------------------------------------------------------
const turnAt = (a, p, b) => { const u = sub(p, a), v = sub(b, p), m = len(u), n = len(v); return m < 1e-9 || n < 1e-9 ? 0 : Math.acos(Math.max(-1, Math.min(1, dot(u, v) / m / n))); }, STRAIGHT = 3 * Math.PI / 180;
const wire = e => e.sys !== 'rig' && (e.sys === 'el' && e.what !== 'conduit' || e.what === 'cable');
const least = e => typeof e.size === 'number' ? (wire(e) ? 6 * (e.strand ?? e.size) : e.size) : typeof e.size?.d === 'number' ? e.size.d : null;
// A flat cable is bent over its broad or its narrow side: asked of systems.mjs, corner by corner.
const wide = (e, i) => { const w = work({...e, bend: .001}), P = e.path, u = sub(P[i], P[i - 1]), v = sub(P[i + 1], P[i]), k = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], m = len(k) || 1, j = w.line.findIndex(p => len(sub(p, P[i])) < .002), s = w.sides[Math.max(0, j)]; return (Math.abs(dot(s, k) / m) > .7 ? e.size[1] : e.size[0]) / 2 + .05; };
const clean = P => { let Q = P.filter((p, i) => !i || len(sub(p, P[i - 1])) > .004); for (let i = 1; i < Q.length - 1; i++) if (turnAt(Q[i - 1], Q[i], Q[i + 1]) > Math.PI - .09) { Q.splice(i, 1); i = Math.max(0, i - 2); } return Q.filter((p, i) => !i || len(sub(p, Q[i - 1])) > .004); };
const radii = e => e.path.slice(1, -1).map((p, i) => { if (turnAt(e.path[i], p, e.path[i + 2]) < STRAIGHT) return 0; const own = Array.isArray(e.bend) ? e.bend[i] ?? 0 : e.bend ?? 0, r = least(e) ?? wide(e, i + 1); return {own, r: Math.ceil(r * 1e4 - 1e-6) / 1e4}; });
// Bends for the path as it is: what it has where that is enough and has room, else the least. Null where the legs are too short.
function fit(e, P) {
  const q = {...e, path: P}; delete q.bend; if (P.length < 3) return q; if (e.mitre) return {...q, ...(e.bend !== undefined ? {bend: e.bend} : {})};
  const same = JSON.stringify(P) === JSON.stringify(e.path), R = radii({...q, bend: same ? e.bend : undefined}).map(v => v ? v.r : 0), O = radii({...q, bend: same ? e.bend : undefined}).map((v, i) => v ? Math.max(v.r, v.own) : 0);
  // A flat cable may lie turned after a bend aslant: then the bend of its broad side is asked for.
  const F = Array.isArray(e.size) ? R.map(r => r && Math.max(r, r4(Math.max(...e.size) / 2 + .0501))) : R;
  for (const bend of [O, R, F]) { const t = {...q, bend}, w = work(t); if (!w.bad.length && !(F !== R && resolve([{...t, from: []}]).faults.some(f => /bends to/.test(f)))) return t; }
  return null;
}
const joints = o => o.path ? null : Object.keys(o.joints ?? {}).length ? Object.values(o.joints) : [o.at];
const nearest = (o, p) => { const J = joints(o); if (J) return J.map(q => ({p: q, off: len(sub(p, q))})).sort((a, b) => a.off - b.off)[0]; const l = work(o).line; let best = {off: 9e9}; for (let i = 1; i < l.length; i++) { const d = sub(l[i], l[i - 1]), t = Math.max(0, Math.min(1, dot(sub(p, l[i - 1]), d) / (dot(d, d) || 1))), q = more(l[i - 1], d, t), off = len(sub(p, q)); if (off < best.off) best = {off, p: q}; } return best; };
const mains = (e, end) => (end ? L(e.to) : [...L(e.from), ...L(e.needs)]).map(i => byId.get(i)).filter(Boolean);
const loose = (e, end) => { const M = mains(e, end), p = e.path.at(end ? -1 : 0); if (!M.length) return null; const N = M.map(o => nearest(o, p)).sort((a, b) => a.off - b.off); if (N[0].off < .0095) return null; /* or the main ends on it */ if (M.some(o => o.path && [o.path[0], o.path.at(-1)].some(q => nearest(e, q).off < .0095))) return null; return N[0]; };

// ---- what a course costs -----------------------------------------------------------------------
const steel = field(), box = (P, r) => [0, 1, 2].map(k => [Math.min(...P.map(p => p[k])) - r, Math.max(...P.map(p => p[k])) + r]), thick = e => Array.isArray(e.size) ? Math.max(...e.size) / 2 : (e.size?.d ?? e.size ?? .02) / 2;
const cell = new Map(), CELL = 1, put = e => { if (!e.path) return; const r = thick(e) + .1; for (let i = 1; i < e.path.length; i++) { const B = box([e.path[i - 1], e.path[i]], r).map(([a, b]) => [Math.floor(a / CELL), Math.floor(b / CELL)]); if (B[2][1] < 20) continue; for (let x = B[0][0]; x <= B[0][1]; x++) for (let y = B[1][0]; y <= B[1][1]; y++) for (let z = B[2][0]; z <= B[2][1]; z++) { const k = `${x} ${y} ${z}`; (cell.get(k) ?? cell.set(k, new Set()).get(k)).add(e.id); } } };
all.forEach(put);
const round = e => { const out = new Set([e.id]), r = thick(e) + .3; for (let i = 1; i < e.path.length; i++) { const B = box([e.path[i - 1], e.path[i]], r).map(([a, b]) => [Math.floor(a / CELL), Math.floor(b / CELL)]); for (let x = B[0][0]; x <= B[0][1]; x++) for (let y = B[1][0]; y <= B[1][1]; y++) for (let z = B[2][0]; z <= B[2][1]; z++) for (const i of cell.get(`${x} ${y} ${z}`) ?? []) out.add(i); } for (const i of [...L(e.from), ...L(e.to), ...L(e.needs)]) if (byId.has(i)) out.add(i); if (e.inside) out.add(e.inside); return [...out].map(i => byId.get(i)); };
const sight = e => { if (e.inside) return 0; const l = work(e).line, h = Math.min(...L(e.size).map(Number).filter(Number.isFinite), .3) / 2; let m = 0; for (let i = 1; i < l.length; i++) { const d = len(sub(l[i], l[i - 1])), n = Math.max(1, Math.round(d / .06)); if (l[i][2] < 21) continue; for (let k = 0; k < n; k++) if (showsAtPoint(more(l[i - 1], sub(l[i], l[i - 1]), (k + .5) / n), h) === 'B') m += d / n; } return m; };
const kids = id => all.filter(o => o.path && L(o.from).includes(id)), lost = (e, K) => K.filter(o => !loose({...o}, 0) ? false : true).length;
function cost(q, by, base, K) {
  const e = byId.get(q.id), keep = {...e}; Object.assign(e, q); // the clash tool reads the set
  const c = clashes(by.map(o => o.id === q.id ? e : o), {only: new Set([q.id])}).reduce((s, c) => s + 1 + c.deep * 100, 0), st = steel(e).length, off = lost(e, K), v = {c, st, off}; Object.keys(e).forEach(k => delete e[k]); Object.assign(e, keep);
  return v;
}
const strays = (P, Q) => { const w = (a, l) => { let m = 9; for (let i = 1; i < l.length; i++) { const d = sub(l[i], l[i - 1]), t = Math.max(0, Math.min(1, dot(sub(a, l[i - 1]), d) / (dot(d, d) || 1))); m = Math.min(m, len(sub(a, more(l[i - 1], d, t)))); } return m; }; return P.reduce((s, p) => s + w(p, Q), 0); };

// ---- ways to try -------------------------------------------------------------------------------
function* ways(e) {
  const P0 = clean(e.path), s = loose(e, 0), t = loose(e, 1), S = [];
  // the start: moved, or led there; or further along its way where the first corners only lead back
  const heads = s ? [[s.p, ...P0.slice(1)], [s.p, ...P0], ...[2, 3, 4].filter(k => k < P0.length - 1).map(k => [s.p, ...P0.slice(k)]), ...[.07, .12, .17].flatMap(u => [0, 1, 2].filter(k => k < P0.length - 1).flatMap(k => [[s.p, more(s.p, [0, 0, 1], u), more(P0[k], [0, 0, 1], s.p[2] + u - P0[k][2]), ...P0.slice(k + 1)], [s.p, more(s.p, [0, 0, -1], u), more(P0[k], [0, 0, 1], s.p[2] - u - P0[k][2]), ...P0.slice(k + 1)]]))] : [P0];
  for (const H of heads) S.push(...t ? [[...H.slice(0, -1), t.p], [...H, t.p]] : [H]);
  for (const P of S) yield clean(P);
  const R = least(e) ?? Math.max(...L(e.size)) / 2 + .05, eased = P => [.3, .6, .9, 1.4].map(far => easePath(P, R, far));
  for (const P of S) for (const Q of eased(clean(P))) yield clean(Q);
  // Only round the corners that have no room, the rest as it lies.
  for (const P of S.map(clean)) for (const n of [2, 3, 4]) { let Q = P, guard = 12; while (guard-- && Q.length > 2) { const w = work({...e, path: Q, bend: Q.slice(1, -1).map((p, i) => turnAt(Q[i], p, Q[i + 2]) < STRAIGHT ? 0 : R + 1e-4)}), m = /leg from ([-\d., ]+) is/.exec(w.bad.find(b => /^the leg/.test(b)) ?? ''); if (!m) break; const v = m[1].split(', ').map(Number), i = Q.findIndex(p => len(sub(p, v)) < .002); if (i < 0) break; const a = Math.max(0, i - n + 1), b = Math.min(Q.length - 1, i + n), M = easePath(Q.slice(a, b + 1), R, .9), N = clean([...Q.slice(0, a), ...M, ...Q.slice(b + 1)]); if (JSON.stringify(N) === JSON.stringify(Q)) break; Q = N; } yield Q; }
}
// The same way a finger's breadth aside, one line of it at a time; in the hollow of its wall, over the panel or up and down.
function* aside(e, spots) {
  const P = e.path; for (const c of spots) for (const k of [0, 1, 2]) { const V = [...new Set(P.map(p => p[k]).filter(v => Math.abs(v - c[k]) < .09))]; for (const v of V) for (const o of [.008, .014, .02, .028, .036, .05, .07, .1].flatMap(v => [v, -v])) { if (k < 2 && Math.abs(o) > .036) continue; const near = P.map((p, i) => Math.abs(p[k] - v) < .02 && [P[i - 1], p, P[i + 1]].some((q, j, l) => q && j !== 1 && seg(p, q, c) < .5) || Math.abs(p[k] - v) < .02 && len(sub(p, c)) < .5), Q = P.map((p, i) => near[i] && i && i < P.length - 1 ? p.map((q, j) => j === k ? q + o : q) : p); if (Q.some((p, i) => p !== P[i])) yield clean(Q); } } }
const seg = (a, b, p) => { const d = sub(b, a), t = Math.max(0, Math.min(1, dot(sub(p, a), d) / (dot(d, d) || 1))); return len(sub(p, more(a, d, t))); };

// ---- one after the other ------------------------------------------------------------------------
const STILL = new Map(), changed = new Set(); let looks = 0;
function settle(e, spots = []) {
  const by = round(e), K = kids(e.id), base = {sight: sight(e)}, tried = new Set(); let best = null;
  const see = P => {
    P = P.map(p => p.map(r4)); const key = JSON.stringify(P); if (tried.has(key) || P.length < 2) return false; tried.add(key); const q = fit(e, P); if (!q) return false; q.path = P; looks++;
    const {c, st, off} = cost(q, by, base, K), l = {...byId.get(e.id), ...q}, so = loose(l, 0) || loose(l, 1) ? 1 : 0, far = strays(P, e.path) + strays(e.path, P); if (best && c * 10 + st * 10 + off * 5 + so * 10 > best.v) return false;
    const v = c * 10 + st * 10 + off * 5 + so * 10 + Math.max(0, sight(l) - base.sight - .02) * 20 + far; if (!best || v < best.v - 1e-9) best = {v, q, c, st, off, so, far}; return c + st + off + so === 0 && far < 1e-6; };
  for (const P of ways(e)) if (see(P)) break;
  if (!best || best.c || best.st) { const from = {...e, path: best?.q.path ?? e.path}, S = spots.length ? spots : spotsOf(best?.q ?? e, by); for (const Q of aside(from, S)) { see(Q); if (best && best.v < .6) break; } if (!best || best.c) { const R = least(e) ?? .1; for (const Q of aside(from, S)) for (const far of [.4, .9]) { see(clean(easePath(Q, R, far))); if (best && best.v < .6) break; } } }
  return best;
}
const spotsOf = (q, by) => { const e = {...byId.get(q.id), ...q}; if (!e.path) return []; try { return clashes(by.map(o => o.id === q.id ? e : o), {only: new Set([q.id])}).map(c => c.at); } catch { return []; } };
const sick = () => { const F = new Set(resolve(all).faults.filter(f => /bends to|without a bend|turns back|two corners|its bends need|meets nothing|no joint/.test(f)).map(f => f.slice(0, f.indexOf(': '))).filter(i => mine.has(i) && byId.get(i)?.path)), C = clashes(all).filter(c => mine.has(c.a) || mine.has(c.b)); return {F, C}; };
const free = e => e?.path && mine.has(e.id) && e.sys !== 'air' && e.what !== 'tray';
for (let turn = 0; turn < 6; turn++) {
  const {F, C} = sick(), at = new Map(); for (const c of C) for (const i of [c.a, c.b]) (at.get(i) ?? at.set(i, []).get(i)).push(c.at);
  // First what gives its place to others: mains before branches.
  const todo = [...new Set([...F, ...at.keys()])].map(i => byId.get(i)).filter(free).sort((a, b) => L(b.size)[0] - L(a.size)[0]); console.log(`turn ${turn + 1}: ${F.size} runs with a fault of their own, ${C.length} pairs`); if (!todo.length) break; let n = 0;
  for (const e of todo) { if (!F.has(e.id) && !clashes(round(e), {only: new Set([e.id])}).length) continue; const b = settle(e, at.get(e.id)); if (!b) { STILL.set(e.id, 'no way found'); continue; } if (JSON.stringify([e.path, e.bend]) !== JSON.stringify([b.q.path, b.q.bend])) { e.path = b.q.path; if (b.q.bend !== undefined) e.bend = b.q.bend; else delete e.bend; changed.add(e.id); put(e); n++; } if (b.c || b.st || b.off || b.so) STILL.set(e.id, JSON.stringify({clash: +b.c.toFixed(2), steel: b.st, branches: b.off, loose: b.so})); else STILL.delete(e.id); }
  if (!n) break;
}
{ const own = all.filter(e => mine.has(e.id)), t = new Map(own.map(e => [e.id, JSON.stringify(e.through)])); holes(own); for (const e of own) if (JSON.stringify(e.through) !== t.get(e.id)) changed.add(e.id); }

// ---- back into the lists, in the form of the lists before ----------------------------------------
const rows = a => '[\n' + a.map(e => JSON.stringify(e)).join(',\n') + '\n]', LONG = ['entries', 'runs', 'things', 'outlets', 'plant'];
const text = j => Array.isArray(j) ? rows(j) + '\n' : '{\n' + Object.entries(j).map(([k, v]) => JSON.stringify(k) + ': ' + (k === 'groups' && Array.isArray(v) ? '[\n' + v.map(({entries, ...g}) => JSON.stringify(g).slice(0, -1) + ', "entries": ' + rows(entries) + '}').join(',\n') + '\n]' : LONG.includes(k) && Array.isArray(v) ? rows(v) : JSON.stringify(v))).join(',\n') + '\n}\n';
let wrote = 0; for (const n of MINE) { const j = read(dir, n), slots = Array.isArray(j) ? [j] : [...['entries', 'runs', 'things'].filter(k => Array.isArray(j[k])).map(k => j[k]), ...(Array.isArray(j.groups) ? j.groups.map(g => g.entries).filter(Boolean) : [])]; let m = 0;
  for (const s of slots) for (const o of s) if (changed.has(o.id)) { const e = byId.get(o.id); o.path = e.path; if (e.bend !== undefined) o.bend = e.bend; else delete o.bend; if (e.through) { delete o.through; o.through = e.through; } m++; } if (m || n === 'ventilation') writeFileSync(at_(dir, n + '.json'), text(j)); wrote += m; }
const {F, C} = sick(); console.log(`${changed.size} runs mended (${wrote} written), ${looks} courses looked at; left: ${F.size} with a fault of their own, ${C.length} pairs`);
for (const [i, w] of STILL) console.log('  still', i, w); for (const c of C.slice(0, 60)) console.log(`  ${(c.deep * 1000).toFixed(0)} mm at ${c.at.map(v => v.toFixed(2)).join(' ')}: ${c.a} | ${c.b}`);
