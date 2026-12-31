// After runs-passages.mjs, on the same copy: cables that touch another run within the hollow of a partition are put a
// finger's breadth aside in it.
//
//   FRESH_PASSAGE=B FRESH_RUNS=<folder with a copy> node fresh/crew/tools/runs-passages-ease.mjs [x0,x1]
//
// Only cables of B near its two long passages are moved, only what lies in the plane of a wall, and never an end, for something is
// joined there. A hollow is .098 across: nothing goes further than .038 from its middle, and a thick cable not so far that it
// touches the board. What cannot be eased is told.
import {readFileSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {RUNS_AT, entries} from '../../ship/networks.mjs';
import {clashes} from './runs-clash.mjs';
import {baysOf} from '../../ship/passage-lamps.mjs';
import {deckZ} from '../../ship/plan.mjs';
import {footOver} from '../../ship/overhead.mjs';

const dir = fileURLToPath(RUNS_AT); if (resolve(dir) === resolve(fileURLToPath(new URL('../runs/', import.meta.url)))) { console.error('Prepare it on a copy: FRESH_RUNS=<folder>'); process.exit(1); }
const [x0, x1] = (process.argv[2] ?? '93.4,156.8').split(',').map(Number), LISTS = ['electrical-cabins', 'electrical', 'signs-wires'], HOLLOW = .098, LINES = [3.12, 4.51, 6.2353];
const files = LISTS.map(n => ({n, text: readFileSync(resolve(dir, n + '.json'), 'utf8')})), mine = new Set(files.flatMap(f => [...f.text.matchAll(/^\{.*?"id":"([^"]+)"/gm)].map(m => m[1])));
const near = entries().filter(e => (e.path ?? [e.at]).some(p => p && p[0] > x0 - 3 && p[0] < x1 + 3 && Math.abs(p[1]) < 10 && p[2] > 21.9 && p[2] < 25.4)).map(e => structuredClone(e)), byId = new Map(near.map(e => [e.id, e]));
const spot = c => c.at[0] > x0 && c.at[0] < x1 && c.at[2] > 22, depth = l => l.reduce((s, c) => s + c.deep, 0), found = () => clashes(near).filter(spot), key = c => c.a + '|' + c.b;
const thick = e => (typeof e.size === 'number' ? e.size : Array.isArray(e.size) ? Math.max(...e.size) : e.size?.d ?? .02) / 2;
const legs = e => { const P = e.path ?? [e.at]; return P.slice(P.length > 1 ? 1 : 0).map((p, i) => { const o = P.length > 1 ? P[i] : p; return [[0, 1, 2].map(k => Math.min(p[k], o[k])), [0, 1, 2].map(k => Math.max(p[k], o[k]))]; }); };
// How many of its legs go through a beam of A: none may do so for being put aside.
const BEAMS = baysOf('B').flatMap(v => [v - .457, v + .457]), steel = (e, P) => { const r = thick(e); let n = 0; for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], lo = Math.min(a[0], b[0]) - r, hi = Math.max(a[0], b[0]) + r; if (Math.max(a[2], b[2]) < 24) continue; const top = Math.max(...[a, b].map(p => p[2] - deckZ('B', p[0]) - footOver('B', p[0]))) + r; if (top > .003 && top < .2 && BEAMS.some(f => f + .092 > lo && f - .092 < hi)) n++; } return n; };
// What branches off a cable stays joined to it: how many of its branches begin beside it.
const KIN = new Map(); for (const q of near) for (const id of [q.from].flat()) if (q.path && id) (KIN.get(id) ?? KIN.set(id, []).get(id)).push(q);
const beside = (p, P) => Math.min(...P.slice(1).map((b, i) => { const a = P[i], u = b.map((v, k) => v - a[k]), t = Math.max(0, Math.min(1, u.reduce((s, v, k) => s + v * (p[k] - a[k]), 0) / (u.reduce((s, v) => s + v * v, 0) || 1))); return Math.hypot(...a.map((v, k) => v + u[k] * t - p[k])); }));
const loose = (e, P) => (KIN.get(e.id) ?? []).filter(q => beside(q.path[0], P) > .010).length, worse = (e, P, was) => steel(e, P) > steel(e, was) || loose(e, P) > loose(e, was);
const before = found(), left = new Map(before.map(c => [key(c), c])), moved = new Set(); let list = before;
for (let round = 0; round < 8 && list.length; round++) {
  let done = 0;
  for (const c of list) for (const id of [c.a, c.b]) {
    const e = byId.get(id); if (!mine.has(id) || !e?.path || e.inside || /^el\/tray/.test(id) || !left.has(key(c))) continue;
    // Whatever lies near it, for a shift must not trade one for another.
    const E = legs(e), kin = new Set([e.from, e.to, e.needs].flat()), by = near.filter(q => q === e || kin.has(q.id) || legs(q).some(([lo, hi]) => E.some(([a, b]) => [0, 1, 2].every(k => hi[k] > a[k] - .16 && lo[k] < b[k] + .16))));
    const own = () => clashes(by, {only: new Set([id])}).filter(spot), was = e.path, start = depth(own()), far = Math.min(.038, HOLLOW / 2 - thick(e) - .001); let best = null;
    for (const k of [1, 0]) {
      const mid = c.at[k], line = was.slice(1, -1).map(p => p[k]).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))[0]; if (line === undefined || Math.abs(line - mid) > .06) continue;
      const wall = k ? LINES.flatMap(y => [y, -y]).find(y => Math.abs(y - line) < .040) : wallAt(line); if (wall === undefined) continue;
      for (const o of [.010, .016, .022, .028, .034, .038].flatMap(v => [v, -v])) { if (Math.abs(o) > far) continue; e.path = was.map((p, i) => i && i < was.length - 1 && p[2] > 22.6 && Math.abs(p[k] - line) < .004 ? p.map((v, j) => j === k ? +(wall + o).toFixed(4) : v) : p); if (worse(e, e.path, was)) continue; const d = depth(own()); if (d < (best?.d ?? start - .0005) - 1e-9) best = {d, path: e.path}; }
    }
    // Up or down in the wall where it lies along it: a hand's breadth is free there under the beams.
    { const mid = c.at[2], line = was.slice(1, -1).map(p => p[2]).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))[0]; if (line !== undefined && Math.abs(line - mid) < .05) for (const o of [-.02, .02, -.035, .035, -.05, -.07]) { if (o < 0 && Math.abs(c.at[1]) > 7.3 && Math.abs(c.at[1]) < 8.6 && c.at[2] > 23.5) continue; /* the mains lie under it */ const P = was.map((p, i) => i && i < was.length - 1 && Math.abs(p[2] - line) < .02 ? [p[0], p[1], +(p[2] + o).toFixed(4)] : p); if (P.some((p, i) => p !== was[i] && !inWall(p)) || worse(e, P, was)) continue; e.path = P; const d = depth(own()); if (d < (best?.d ?? start - .0005) - 1e-9) best = {d, path: P}; } }
    e.path = best?.path ?? was; if (best) { moved.add(id); done++; }
  }
  // Three in one hollow: where neither can go aside alone, the two go apart together.
  if (!done) for (const c of list) {
    const A = byId.get(c.a), B = byId.get(c.b); if (!left.has(key(c)) || [A, B].some(e => !e?.path || !mine.has(e.id) || e.inside || /^el\/tray/.test(e.id))) continue;
    const E = [...legs(A), ...legs(B)], by = near.filter(q => q === A || q === B || [A.from, B.from].flat().includes(q.id) || legs(q).some(([lo, hi]) => E.some(([a, b]) => [0, 1, 2].every(k => hi[k] > a[k] - .16 && lo[k] < b[k] + .16)))), own = () => depth(clashes(by, {only: new Set([c.a, c.b])}).filter(spot)), was = [A.path, B.path], start = own(); let best = null;
    const put = (P, k, o) => { const line = P.slice(1, -1).map(p => p[k]).sort((a, b) => Math.abs(a - c.at[k]) - Math.abs(b - c.at[k]))[0]; if (line === undefined || Math.abs(line - c.at[k]) > .06) return P; const wall = k ? LINES.flatMap(y => [y, -y]).find(y => Math.abs(y - line) < .040) : wallAt(line); return wall === undefined ? P : P.map((p, i) => i && i < P.length - 1 && p[2] > 22.6 && Math.abs(p[k] - line) < .004 ? p.map((v, j) => j === k ? +(wall + o).toFixed(4) : v) : p); };
    for (const k of [0, 1]) for (const a of [-.036, -.024, -.012, 0, .012, .024, .036]) for (const b of [-.036, -.024, -.012, 0, .012, .024, .036]) { if (Math.abs(a - b) < .012) continue; A.path = put(was[0], k, a); B.path = put(was[1], k, b); if (worse(A, A.path, was[0]) || worse(B, B.path, was[1])) continue; const d = own(); if (d < (best?.d ?? start - .0005) - 1e-9) best = {d, p: [A.path, B.path]}; }
    [A.path, B.path] = best?.p ?? was; if (best) { moved.add(c.a).add(c.b); done++; }
  }
  list = found(); left.clear(); for (const c of list) left.set(key(c), c); if (!done) break;
}
// The walls athwart: the lines on which most of these cables stand.
function wallAt(x) { return (wallAt.L ??= [95.253, 95.918, 98.743, 99.53, 102.32, 103.11, 107.006, 107.833, 110.78, 111.55, 114.42, 115.24, 118.21, 119.03, 121.821, 122.601, 124.19, 125.154, 125.25, 125.98, 126.867, 128.72, 129.54, 130.35, 131.334, 132.43, 133.22, 134.794, 136.04, 136.84, 137.886, 139.71, 140.56, 142.746, 155.571]).find(v => Math.abs(v - x) < .040) ?? x; }
// Not over the panel nor behind a cove, where each has its measured place.
function inWall(p) { return LINES.some(y => Math.abs(Math.abs(p[1]) - y) < .040) || (Math.abs(p[1]) > 4.55 || Math.abs(p[1]) < 3.09) && (wallAt(0), wallAt.L.some(v => Math.abs(v - p[0]) < .040)); }
for (const f of files) writeFileSync(resolve(dir, f.n + '.json'), f.text.split('\n').map(l => { const id = l.match(/^\{.*?"id":"([^"]+)"/)?.[1]; if (!moved.has(id)) return l; const e = byId.get(id), j = JSON.parse(l.replace(/,$/, '')); j.path = e.path;
  // A corner that was straight and is one now gets a small bend.
  if (Array.isArray(j.bend)) j.bend = j.bend.map((r, i) => { if (r > .001) return r; const [a, b, c] = e.path.slice(i, i + 3), u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - b[k]), m = Math.hypot(...u), n = Math.hypot(...w), t = Math.tan(Math.acos(Math.min(1, u.reduce((s, v, k) => s + v * w[k], 0) / m / n)) / 2); return t < .017 ? 0 : +Math.min(.05, .4 * Math.min(m, n) / t).toFixed(4); });
  return JSON.stringify(j) + (l.endsWith(',') ? ',' : ''); }).join('\n'));
console.log(`x ${x0} to ${x1}: ${before.length} places where runs touched, ${list.length} left; ${moved.size} cables put aside`);
for (const c of list.sort((a, b) => b.deep - a.deep)) console.log(`${(c.deep * 1000).toFixed(0)} mm at ${c.at.map(v => v.toFixed(2)).join(' ')}: ${c.a} | ${c.b}`);
