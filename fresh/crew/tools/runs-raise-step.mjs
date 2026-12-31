// Back up by the step of 24 December: the low pieces of the runs that hangLower (runs-steel.mjs)
// alone brought under 2.03 over a floor where people walk. Lead's decision: these, by that
// step, and no others. Where they are is counted by out/switchboard/heads.mjs (`spots`).
//
//   FRESH_RUNS=<folder with a copy> node fresh/crew/tools/runs-raise-step.mjs <pieces.json> [leave.json]
//
// pieces.json: {id: [[x, y, z] of every sample that hangs low]}. leave.json: names of pieces,
// `id#n`, that are not to go up. Writes only to a copy; tells what moved in <pieces>-told.json.
//
// Only the low piece goes up, by .07, with a slope of 1.6 m to each side, or as far as the
// nearest upright piece, which takes up the rest. The whole run cannot go: elsewhere it lies
// close under the beams, and they came down as well. An end stays where it sits. A tray takes its
// cables with it, a run the ends of the branches that sit on it.
import {readFileSync, existsSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs'; // refuses the live lists
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {RUNS_AT} from '../../ship/networks.mjs';

const FILES = ['electrical', 'plumbing-fresh', 'bridge', 'galleys', 'galley-branches', 'bridge-doors'], STEP_BY = .07, TOUCH = .0105, STEP_SLOPE = 1.6 /* 2.5 degrees: more asks for a bend */, OVER = .3, GAP = 1.5;
const list = v => v == null ? [] : Array.isArray(v) ? v : [v], len = (a, b) => Math.hypot(...a.map((v, k) => v - b[k])), r4 = v => Math.round(v * 1e4) / 1e4;
const onLine = (P, p) => { let best = {o: 9}, s = 0; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = len(a, b), t = l < 1e-6 ? 0 : Math.max(0, Math.min(1, a.reduce((q, v, k) => q + (p[k] - v) * (b[k] - v), 0) / l / l)), o = len(p, a.map((v, k) => v + (b[k] - v) * t)); if (o < best.o - 1e-9) best = {o, i, t, s: s + l * t}; s += l; } return best; };
const sums = P => P.reduce((S, p, i) => (S.push(i ? S[i - 1] + len(p, P[i - 1]) : 0), S), []);
const level = (a, b) => Math.abs(b[2] - a[2]) < .06 * len(a, b) + 1e-6;
// A new corner at s, unless one is there. No bend on it: it turns by four degrees.
function corner(e, s) { const S = sums(e.path), i = S.findIndex(v => v > s); if (i < 1 || s - S[i - 1] < .02 || S[i] - s < .02) return; const a = e.path[i - 1], b = e.path[i], t = (s - S[i - 1]) / (S[i] - S[i - 1]); e.path.splice(i, 0, a.map((v, k) => r4(v + (b[k] - v) * t))); if (Array.isArray(e.bend)) e.bend.splice(i - 1, 0, 0); }
const bay = (P, S, s) => { let i = Math.max(1, S.findIndex(v => v >= s - 1e-6)), a = i, b = i; if (!level(P[i - 1], P[i])) return null; while (a > 1 && level(P[a - 2], P[a - 1])) a--; while (b < P.length - 1 && level(P[b], P[b + 1])) b++; return [S[a - 1], S[b]]; };

// BY, SLOPE and `again` (a run may go up more than once): for passage-raise.mjs, which tries how far each can go.
export function raise(all, pieces, leave = new Set(), {BY = STEP_BY, SLOPE = STEP_SLOPE, again = false} = {}) {
  const E = new Map(all.map(e => [e.id, e])), old = new Map(all.filter(e => e.path).map(e => [e.id, structuredClone(e.path)])), now = new Map(), told = {pieces: {}, branches: {}, stay: {}};
  const lift = (id, p, most = TOUCH) => { if (!now.has(id)) return 0; const P = old.get(id), Q = now.get(id), h = onLine(P, p); if (h.o > most) return 0; const q = onLine(Q.map(v => [v[0], v[1], 0]), [p[0], p[1], 0]); const a = Q[q.i - 1], b = Q[q.i], f = P[h.i - 1], g = P[h.i]; return level(f, g) ? a[2] + (b[2] - a[2]) * q.t - f[2] - (g[2] - f[2]) * h.t : (() => { const u = [f, g].map(v => { const k = Q.findIndex(w => w[0] === v[0] && w[1] === v[1] && Math.abs(w[2] - v[2]) < BY + .001 && w[2] >= v[2] - 1e-6); return k < 0 ? 0 : Q[k][2] - v[2]; }); return u[0] + (u[1] - u[0]) * h.t; })(); };
  // The parts of a run that go up: [s0, s1, s2, s3], rising from the first to the second and
  // falling from the third to the fourth. d0, d1: what its ends have to go.
  function shift(id, parts, d0 = 0, d1 = 0) {
    const e = E.get(id), P = old.get(id), S = sums(P), L = S.at(-1), f = s => { let v = 0; for (const q of parts) { if (s < q.a - 1e-6 || s > q.d + 1e-6) continue; const up = s < q.b - 1e-5 ? q.from + (BY - q.from) * Math.max(0, s - q.a) / (q.b - q.a) : s > q.c + 1e-5 ? q.to + (BY - q.to) * Math.max(0, q.d - s) / (q.d - q.c) : BY; v = Math.max(v, up); } return v; };
    // An end that goes with another run takes its first level piece along, or a metre of it.
    const tip = (d, s0, dir) => { if (d < 1e-4) return () => 0; const b = bay(P, S, dir > 0 ? .001 : L - .001), far = b ? (dir > 0 ? b[1] - b[0] : b[1] - b[0]) : 0, whole = far < SLOPE + .15; return s => { const q = Math.abs(s - s0); return q < 1e-6 ? d : !b ? 0 : whole ? (q <= far + 1e-6 ? d : 0) : Math.max(0, d * Math.min(1, (SLOPE + .1 - q) / SLOPE)); }; };
    const t0 = tip(d0, 0, 1), t1 = tip(d1, L, -1); e.path = structuredClone(P);
    for (const s of [...parts.flatMap(q => [q.a, q.b, q.c, q.d]), ...d0 > 1e-4 && (bay(P, S, .001)?.[1] ?? 0) >= SLOPE + .15 ? [.1, SLOPE + .1] : [], ...d1 > 1e-4 && L - (bay(P, S, L - .001)?.[0] ?? L) >= SLOPE + .15 ? [L - .1, L - SLOPE - .1] : []].sort((a, b) => b - a)) corner(e, s);
    const T = sums(e.path); e.path = e.path.map((p, i) => { const d = Math.max(f(T[i]), t0(T[i]), t1(T[i])); return d < 1e-5 ? p : [p[0], p[1], r4(p[2] + d)]; }); now.set(id, e.path); for (const t of e.through ?? []) { const d = lift(id, t.at, .05); if (d) t.at = [t.at[0], t.at[1], r4(t.at[2] + d)]; }
  }
  const parentOf = (e, p) => [...list(e.from), ...list(e.to), ...list(e.needs)].map(k => E.get(k)).find(o => o?.path && onLine(old.get(o.id), p).o < TOUCH), capAt = (e, p) => all.find(o => o.what === 'cap' && o.at && [...list(o.from), ...list(o.to), ...list(o.needs)].includes(e.id) && len(o.at, p) < .3);
  function parts(id) {
    const P = old.get(id), S = sums(P), s = pieces[id].map(p => onLine(P, p)).filter(h => h.o < .12).map(h => h.s).sort((a, b) => a - b), out = []; for (const v of s) { const b = bay(P, S, v); if (!b) continue; const q = out.at(-1); if (q && v - q.hi < GAP && q.bay[0] === b[0]) q.hi = v; else out.push({lo: v, hi: v, bay: b}); }
    return out.map((q, n) => ({...q, name: `${id}#${n}`}));
  }
  const L = S => S.at(-1);
  // Trays first, then what lies in them; then runs that others hang on; then the rest.
  const mine = Object.keys(pieces).filter(id => E.get(id)?.path), order = [...mine.filter(id => E.get(id).what === 'tray'), ...mine.filter(id => E.get(id).what !== 'tray' && !E.get(id).inside).sort((a, b) => all.filter(o => list(o.from).includes(b)).length - all.filter(o => list(o.from).includes(a)).length)];
  const inTray = tray => { for (const c of all) if (c.inside === tray && c.path) {
    const P = old.get(c.id), U = now.get(tray), T = old.get(tray), marks = U.filter(p => !T.some(q => q[0] === p[0] && q[1] === p[1])); c.path = structuredClone(P); for (const m of marks) { const h = onLine(c.path.map(v => [v[0], v[1], 0]), [m[0], m[1], 0]); if (h.o < .25) corner(c, onLine(c.path, c.path[h.i - 1].map((v, k) => v + (c.path[h.i][k] - v) * h.t)).s); }
    c.path = c.path.map(p => { const d = lift(tray, p, .3); return d > 1e-5 ? [p[0], p[1], r4(p[2] + d)] : p; }); if (JSON.stringify(c.path) === JSON.stringify(P)) { c.path = P; continue; } now.set(c.id, c.path); for (const t of c.through ?? []) { const d = lift(tray, t.at, .3); if (d) t.at = [t.at[0], t.at[1], r4(t.at[2] + d)]; } (told.branches[c.id] ??= []).push(tray);
  } };
  for (const id of order) {
    const e = E.get(id), P = old.get(id), S = sums(P), use = [], par = [P[0], P.at(-1)].map(p => parentOf(e, p)), d = [P[0], P.at(-1)].map((p, i) => par[i] ? lift(par[i].id, p) : 0), free = [P[0], P.at(-1)].map((p, i) => !par[i] && !!capAt(e, p));
    for (const q of parts(id)) {
      if (leave.has(q.name)) { told.stay[q.name] = 'left'; continue; } const [A, B] = q.bay; let a = q.lo - OVER - SLOPE, b = q.lo - OVER, c = q.hi + OVER, z = q.hi + OVER + SLOPE, from = 0, to = 0;
      if (a < A) { a = A; if (A > 1e-6 || free[0]) from = BY, b = A; else { from = d[0]; b = Math.max(A + Math.min(.3, (B - A) / 3), Math.min(b, q.lo)); } }
      if (z > B) { z = B; if (B < L(S) - 1e-6 || free[1]) to = BY, c = B; else { to = d[1]; c = Math.min(B - Math.min(.3, (B - A) / 3), Math.max(c, q.hi)); } }
      if (b > c) { told.stay[q.name] = 'too short between two ends that stay'; continue; } use.push({a, b, c, d: z, from, to}); told.pieces[q.name] = {metres: +(q.hi - q.lo + .1).toFixed(1), from: Math.max(0, a), to: z};
    }
    if (e.raised && !again) { for (const q of parts(id)) { delete told.pieces[q.name]; told.stay[q.name] = 'raised already'; } continue; } // a second run changes nothing
    if (use.length && !again) e.raised = BY; if (use.length || d[0] > 1e-4 || d[1] > 1e-4) shift(id, use, d[0], d[1]); if (e.what === 'tray' && now.has(id)) inTray(id);
  }
  // The branches that sit on what went up, and what sits on them; the caps at the ends.
  for (let round = 0; round < 4; round++) for (const e of all) if (e.path && !now.has(e.id)) { const P = old.get(e.id), par = [P[0], P.at(-1)].map(p => parentOf(e, p)), d = par.map((o, i) => o ? lift(o.id, i ? P.at(-1) : P[0]) : 0); if (d[0] > 1e-4 || d[1] > 1e-4) { shift(e.id, [], d[0], d[1]); told.branches[e.id] = par.filter((o, i) => d[i] > 1e-4).map(o => o.id); } }
  for (const e of all) if (e.what === 'cap' && e.at) for (const k of [...list(e.from), ...list(e.to), ...list(e.needs)]) if (now.has(k)) { const P = old.get(k), Q = now.get(k), i = len(P[0], e.at) < len(P.at(-1), e.at); const d = (i ? Q[0][2] - P[0][2] : Q.at(-1)[2] - P.at(-1)[2]); if (len(i ? P[0] : P.at(-1), e.at) < .3 && d) { e.at = [e.at[0], e.at[1], r4(e.at[2] + d)]; for (const j in e.joints ?? {}) e.joints[j] = [e.joints[j][0], e.joints[j][1], r4(e.joints[j][2] + d)]; } break; }
  return told;
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('/runs-raise-step.mjs')) {
  const dir = fileURLToPath(RUNS_AT); if (resolve(dir) === resolve(fileURLToPath(new URL('../runs/', import.meta.url)))) { console.error('Prepare it on a copy: FRESH_RUNS=<folder>'); process.exit(1); }
  const [, , at, not] = process.argv, pieces = JSON.parse(readFileSync(at, 'utf8')), leave = new Set(not && existsSync(not) ? JSON.parse(readFileSync(not, 'utf8')) : []), text = new Map(FILES.map(n => [n, readFileSync(resolve(dir, n + '.json'), 'utf8')])), files = new Map([...text].map(([n, t]) => [n, JSON.parse(t)])), rows = j => Array.isArray(j) ? j : j.entries ?? j.runs;
  const all = [...files.values()].flatMap(rows), before = new Map(all.map(e => [e.id, JSON.stringify(e)])), told = raise(all, pieces, leave), changed = new Map(all.filter(e => JSON.stringify(e) !== before.get(e.id)).map(e => [before.get(e.id), JSON.stringify(e)]));
  // Only the lines of what changed are written anew: one entry to a line, as they stand.
  for (const [n, t] of text) { let hits = 0; const out = t.split('\n').map(l => { const c = l.endsWith(',') ? ',' : '', b = c ? l.slice(0, -1) : l; if (!changed.has(b)) return l; hits++; return changed.get(b) + c; }).join('\n'), want = rows(files.get(n)).filter(e => JSON.stringify(e) !== before.get(e.id)).length; if (hits !== want) throw Error(`${n}: ${want} entries changed, ${hits} lines found`); if (hits) { writeFileSync(resolve(dir, n + '.json'), out); console.log(`${n}: ${hits} entries`); } }
  writeFileSync(at.replace('.json', '-told.json'), JSON.stringify(told, null, 1)); console.log(`${Object.keys(told.pieces).length} pieces went up, ${Object.keys(told.branches).length} branches and cables with them, ${Object.keys(told.stay).length} pieces stay`);
}
