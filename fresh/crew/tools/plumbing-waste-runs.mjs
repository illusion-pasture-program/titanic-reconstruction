// Every drain of the ship, from the fixture to the sea or to a tank, as runs.
//   node fresh/crew/tools/plumbing-waste-runs.mjs          writes fresh/crew/runs/plumbing-waste.json
//   node fresh/crew/tools/plumbing-waste-runs.mjs --check  the same, and writes nothing
//
// Research. Nothing in the ship reads this file. No source gives a route: all
// ways are worked out here and `inferred`. Heights come from the plan data, so
// run it again when decks move. It lays everything twice: on the decks of today
// and with F and G dropped between x 149.0 and 183.8 (board #184).
//
// One grid for all: x on the middle and quarters of every frame space (never on
// a beam), y every .23 m. A pipe under a deck lies between two beams when it runs
// athwart and under the beams when it runs fore and aft. A drain may end in the
// side of the ship or in any drain laid before it that lies no higher, so that
// neighbours join and nothing runs twice. The order is stacks, closets, baths
// and sinks, cabin basins.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {evidenceOf} from './waste-evidence.mjs';
import {fileURLToPath} from 'node:url';
import {plan, rooms, roomOf, deckZ, deckHalf, inside} from '../../ship/plan.mjs';
import {RUNS_AT} from '../../ship/networks.mjs';
import {half} from '../../ship/sheets.mjs';

const T0 = Date.now(), WL = 10.54, DROP = {a: 149.0, b: 183.794, F: .457, G: .305};
const L = ['boat', 'A', 'B', 'C', 'D', 'E', 'F', 'G'], DY = .23;
const r3 = v => Math.round(v * 1000) / 1000, sum = (a, f) => a.reduce((s, v) => s + f(v), 0);
const runsOf = n => JSON.parse(readFileSync(new URL(`${n}.json`, RUNS_AT), 'utf8')); // with FRESH_RUNS=<copy> all of it reads and writes there
const reg = runsOf('fixtures'), steel = runsOf('hull').runs, look = new Map(runsOf('ceilings').rooms.map(r => [r.id, r]));
const board = JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL('../board.mjs', import.meta.url)), 'read', '--kind', 'reserve', '--limit', '5000', '--json'], {encoding: 'utf8', maxBuffer: 1e8}));
const TAKEN = board.filter(e => e.box && !e.who.startsWith('plumbing') && !['withdrawn', 'done'].includes(e.state)).map(e => ({...e, who: e.who}));

// Sizes: outside, over flanges, bore. Bores are the boss's assumptions (#299).
const PIPE = {soil: {d: .114, f: .178, bore: .102, bend: .114}, waste: {d: .061, f: .1, bore: .051, bend: .092}, basin: {d: .048, f: .075, bore: .038, bend: .072}, vent: {d: .089, f: .14, bore: .076, bend: .1}};

// --- the grid -----------------------------------------------------------------
const beams = [...new Set(steel.filter(r => r.g?.startsWith('beam')).map(r => r.path[0][0]))].sort((a, b) => a - b).filter((v, i, a) => !i || v - a[i - 1] > .3);
const XS = [], BEAM = [];
beams.forEach((b, i) => { XS.push(b); BEAM.push(true); const s = (beams[i + 1] ?? b + .9) - b; for (const t of s < .7 || s > 1.2 ? [.5] : [.25, .5, .75]) { XS.push(b + s * t); BEAM.push(false); } });
const near = x => { let lo = 0, hi = XS.length - 1; while (hi - lo > 1) { const m = lo + hi >> 1; if (XS[m] > x) hi = m; else lo = m; } return x - XS[lo] < XS[hi] - x ? lo : hi; };
const NY = 65, Y = j => (j - NY) * DY, J = y => Math.round(y / DY) + NY, W = 2 * NY + 1, key = (l, i, j) => (l * XS.length + i) * W + j;
const light = d => d === 'boat' || d === 'A', under = d => light(d) ? .252 : .354;      // foot of the beams below the top of the deck

// --- what stands in the way ----------------------------------------------------
const seg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
const HOLES = {}, hole = (d, a, b, lo, hi, name) => (HOLES[d] ??= []).push({a, b, lo, hi, name});
for (const c of [...plan.cuts, ...plan.cargo.hatches, ...plan.wells.seats]) hole(c.d ?? c.deck, c.a, c.b, c.lo, c.hi, c.name);
for (const d of L) {
  if (!'boat F G'.includes(d)) hole(d, 167.8, 169.95, -3.05, 3.05, 'first-class lifts');
  for (const [a, b] of [[106.14, 120.26], [141.54, 155.57], [176.94, 191.11], [95.41, 102.41], [76.14, 81.38]]) hole(d, a, b, -3.12, 3.12, 'casing');
  hole(d, 73.3, 76.1, -3.1, 3.1, 'electrical trunk'); hole(d, 55.3, 57.1, -3.1, 3.1, 'vent stack');
}
{ const p = plan.baths.pool; hole('F', p.a, p.b, p.lo, p.hi, 'pool'); }
const BAYS = [[107.73, 108.65], [117.05, 117.97], [143.84, 144.76], [152.86, 153.78], [179.28, 180.2], [188.34, 189.26]];
const bay = (x, y, m) => BAYS.some(([a, b]) => x > a + m && x < b - m && y > -3.02 + m && y < -2.2 - m), bayWall = (x, y) => BAYS.some(([a, b]) => x > a && x < b && y > -3.3 && y < -2.2);
const taken = (x, y, z0, z1, m) => TAKEN.find(({box: b}) => x > b[0] - m && x < b[3] + m && y > b[1] - m && y < b[4] + m && z1 > b[2] && z0 < b[5]);
const inHole = (d, x, y, m) => bayWall(x, y) ? undefined : (HOLES[d] ?? []).find(h => x > h.a - m && x < h.b + m && y > h.lo - m && y < h.hi + m);
const girders = {}, pillars = {};
for (const r of steel) if (r.g === 'girder') (girders[r.id.split('/')[2]] ??= []).push({y: r.path[0][1], a: r.path[0][0] - .5, b: r.path.at(-1)[0] + .5}); else if (r.g === 'pillar') (pillars[r.id.split('/')[2]] ??= []).push(r.path[0]);
const girder = (d, x, y, m) => (girders[d] ?? []).find(g => x > g.a && x < g.b && Math.abs(y - g.y) < .075 + m);
const pillar = (d, x, y, m) => (pillars[d] ?? []).some(p => Math.abs(p[0] - x) < .065 + m && Math.abs(p[1] - y) < .065 + m);
const BULK = {P: [10.973, 10.973], O: [28.346, 28.346], N: [44.806, 44.806], M: [64.008, 65.017], L: [81.382, 81.382], K: [102.413, 102.413], J: [113.386, 113.386], H: [131.674, 131.674], G: [148.207, 149.047], F: [167.071, 166.421], E: [183.794, 183.794], D: [199.135, 200.254], C: [215.798, 215.798], B: [229.033, 231.343], A: [248.859, 248.859]};
const wall = (d, p, q) => Object.entries(BULK).find(([k, [f, g]]) => { const b = d === 'G' ? g : f; return (d === 'G' || d === 'F' || d === 'E' && !'JHGFEC'.includes(k)) && (p - b) * (q - b) <= 0; })?.[0];
const wallMemo = {}, wallAt = (d, i) => (wallMemo[d] ??= XS.map((x, n) => !!wall(d, x, XS[n + 1] ?? x)))[i];
const PUBLIC = /reception|dining saloon|à la carte|café|lounge|conversation|smoking|library|reading|swimming|turkish|entrance hall|private sitting|enclosed promenade|private enclosed|social/i;
const EASY = /lavator|bath|water closet|washroom|toilet|pantry|service|store|linen|locker|scullery|cupboard|dressing|recess|wash/i;
const NEVER = /stair|lift|hatch|casing|steam gen|turbine|propulsion|power gen|uptake|tunnel|hoist|trunk/i;
const kindOf = r => NEVER.test(r.purpose) && !/recess/.test(r.purpose) ? 'never' : PUBLIC.test(r.purpose) ? 'public' : EASY.test(r.purpose) ? 'easy' : 'plain';
const byDeck = {}; for (const r of rooms) { const b = roomOf(r.id).box; (byDeck[r.d] ??= []).push({r, b, k: kindOf(r)}); }
const seenRoom = new Map();
function room(l, i, j) { const k = key(l, i, j); let v = seenRoom.get(k); if (v === undefined) { const x = XS[i], y = Y(j); v = byDeck[L[l]].find(({r, b}) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] && inside(r.ring, x, y)) ?? null; seenRoom.set(k, v); } return v; }
const furn = {}; for (const d of L) furn[d] = plan.houses[d].items.filter(i => !['wc', 'bath', 'wash', 'sink'].includes(i.kind));
const inItem = (i, x, y, m) => { const c = Math.cos(i.angle), s = Math.sin(i.angle), dx = x - i.x, dy = y - i.y; return Math.abs(dx * c + dy * s) < i.length / 2 + m && Math.abs(-dx * s + dy * c) < i.breadth / 2 + m; };
const shaftMemo = new Map();
// Price of a pipe standing in a room, in a box of half-width h against a wall. No box: Infinity.
function shaft(l, i, j, h) {
  const k = key(l, i, j) * 4 + (h > .1 ? 1 : 0); let v = shaftMemo.get(k); if (v !== undefined) return v;
  shaftMemo.set(k, v = work()); return v;
  function work() {
    const d = L[l], x = XS[i], y = Y(j); if (BEAM[i]) return Infinity;
    if (taken(x, y, deckZ(d, x) - .1, deckZ(L[l - 1] ?? d, x) - .1, h)) return Infinity;
    if (bay(x, y, h)) return .6;
    if (bayWall(x, y) || inHole(d, x, y, h + .02) || girder(L[l - 1], x, y, h) || girder(d, x, y, h * .6) || pillar(d, x, y, h)) return Infinity;
    const q = room(l, i, j); if (!q || q.k === 'never') return Infinity;
    const n = roomOf(q.r.id).walls.map(w => ({w, s: seg([x, y], w.p, w.q)})).sort((a, b) => a.s - b.s);
    if (n[0].s < h + .03 || n[0].s > h + .28) return Infinity;
    for (const {w} of n) for (const o of w.openings) { const at = v => [w.p[0] + (w.q[0] - w.p[0]) * v / w.length, w.p[1] + (w.q[1] - w.p[1]) * v / w.length]; if (seg([x, y], at(o.a), at(o.b)) < h + (o.type === 'door' ? .45 : .2)) return Infinity; }
    return (q.k === 'public' ? 24 : q.k === 'easy' ? .3 : 1.6) + (n[1]?.s < h + .32 ? 0 : .8) + 2.5 * furn[d].filter(t => Math.abs(t.x - x) < 2 && Math.abs(t.y - y) < 2 && inItem(t, x, y, h * .8)).length;
  }
}
const HOLE = {}; // openings in the side an outlet must miss
for (const p of plan.ports) (HOLE[p.side] ??= []).push([p.x, p.z, p.rx + .15, p.rz + .12]);
for (const p of plan.gangways.doors) (HOLE[p.side] ??= []).push([p.x, p.z, p.rx + .3, p.rz + .3]);
class Heap { a = []; push(v) { const a = this.a; let i = a.push(v) - 1; while (i) { const p = i - 1 >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } } pop() { const a = this.a, t = a[0], l = a.pop(); if (a.length) { a[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1][0] < a[c][0]) c++; if (a[i][0] <= a[c][0]) break; [a[c], a[i]] = [a[i], a[c]]; i = c; } } return t; } }

function lay(dropped) {
  const Z = new Map(), z = (l, i) => { const k = l * 4096 + i; let v = Z.get(k); if (v === undefined) Z.set(k, v = deckZ(L[l], XS[i]) - (dropped && XS[i] >= DROP.a && XS[i] <= DROP.b ? DROP[L[l]] ?? 0 : 0)); return v; };
  const occ = new Map(), stands = L.map(() => []), runs = [], fails = [], outlets = [], ends = [];
  const RANK = {soil: 2, waste: 1, basin: 1};
  // May a pipe of `sort` be at this node at height q? 'join', false or true.
  function meet(l, i, j, q, sort, own) {
    for (const o of occ.get(key(l, i, j)) ?? []) {
      const gap = (PIPE[sort].f + PIPE[o.sort].f) / 2 + .01;
      if (o.top !== undefined ? q > o.bot - gap && q < o.top + gap : Math.abs(q - o.z) < gap || q > o.z && q - o.z < .6) {
        if (o.sort !== 'vent' && (sort !== 'soil' || o.sort === 'soil') && (o.top !== undefined ? q >= o.bot && q <= o.top : q >= o.z - 1e-4)) return o;
        if (o.top !== undefined || Math.abs(q - o.z) < gap) return false;
      }
    }
    return true;
  }
  const note = (l, i, j, v) => { const k = key(l, i, j), a = occ.get(k); if (a) a.push(v); else occ.set(k, [v]); };
  const clearStand = (l, i, j, h) => !stands[l].some(s => { const m = s.h + h + .03; return Math.abs(s.x - XS[i]) < m && Math.abs(s.y - Y(j)) < m; });
  const sideFree = (x, y, q) => !(HOLE[Math.sign(y)] ?? []).some(([a, b, c, e]) => Math.abs(a - x) < c && Math.abs(b - q) < e) && !outlets.some(o => o.y * y > 0 && Math.abs(o.x - x) < .45 && Math.abs(o.z - q) < .4);
  // Way for one drain. o: {top, x, y, sort, h, pull, reach, open} -> run or null
  function way(o) {
    const P = PIPE[o.sort], from = L.indexOf(o.top) + 1, h = o.h, cost = new Map(), back = new Map(), heap = new Heap();
    const st = (l, i, j, dir) => key(l, i, j) * 3 + dir, last = 'FG'.includes(o.top) ? 7 : 6;
    const go = (l, i, j, dir, c, q, b) => { const k = st(l, i, j, dir); if (c < (cost.get(k) ?? 1e9) - 1e-9) { cost.set(k, c); back.set(k, {b, l, i, j, q}); heap.push([c + hope(l), k]); } }, hope = l => (last - l) * (o.open ? 1.8 : .7);
    if (from > 7) return null;
    const i0 = near(o.x), j0 = J(o.y);
    for (let i = i0 - 4; i <= i0 + 4; i++) for (let j = j0 - 3; j <= j0 + 3; j++) {
      const s = Math.hypot(XS[i] - o.x, Y(j) - o.y); if (BEAM[i] || s > (o.slack ?? .5) || stands[from - 1].some(v => Math.abs(v.x - XS[i]) < .2 && Math.abs(v.y - Y(j)) < .2) || taken(XS[i], Y(j), z(from - 1, i) - .1, z(from - 1, i) + .02, P.f / 2) ||girder(L[from - 1], XS[i], Y(j), P.f / 2) || inHole(L[from - 1], XS[i], Y(j), .05) || Math.abs(Y(j)) > deckHalf(L[from - 1], XS[i]) - .2) continue;
      // A long way may start lower, to pass under cable troughs and pipes that fill the space below the deck.
      const q = z(from - 1, i) - (o.sort === 'soil' ? .25 : .19) - (o.more ?? 0), m = meet(from, i, j, q, o.sort); if (m === false || (occ.get(key(from, i, j)) ?? []).some(v => v !== m && v.run !== m.run && (v.top ?? v.z) > q) || taken(XS[i], Y(j), q - P.f / 2, z(from - 1, i) - .1, P.f / 2)) continue;
      go(from, i, j, 0, s * 2, q, null);
    }
    let pops = 0; const began = heap.a.length;
    if (process.env.WHY && o.open) o.why = () => { const n = [...back.values()]; return {began, pops, decks: L.map((d, l) => n.filter(v => v.l === l).length).join(','), x: [Math.min(...n.map(v => XS[v.i])), Math.max(...n.map(v => XS[v.i]))].map(r3), y: [Math.min(...n.map(v => Y(v.j))), Math.max(...n.map(v => Y(v.j)))].map(r3)}; };
    while (heap.a.length) {
      const [f, k] = heap.pop(), c = k < 0 ? f : f - hope(back.get(k).l); if (c > cost.get(k) + 1e-9) continue; if (++pops > (o.open ? 150000 : 25000)) return null;
      const n = back.get(k), {l, i, j, q} = n, dir = k % 3, x = XS[i], y = Y(j), d = L[l], up = L[l - 1], hit = meet(l, i, j, q, o.sort);
      const done = target => { const a = []; for (let t = n; t; t = back.get(t.b)) a.push(t); return {path: a.reverse(), target, cost: c, last: n}; };
      if (typeof hit === 'object') return done(hit);
      if (l === last && n.sea) return done(null);
      if (l === last && dir === 2 || l === last && Math.abs(y) > deckHalf(up, x) - .6) {
        if (Math.abs(y) > half(x, q) - .45 && !BEAM[i] && sideFree(x, y, q)) { const e = {b: k, l, i, j, q, sea: true}; const kk = -k - 1; if (c + (o.sort === 'soil' ? 3 : 5) < (cost.get(kk) ?? 1e9)) { cost.set(kk, c + (o.sort === 'soil' ? 3 : 5)); back.set(kk, e); heap.push([c + (o.sort === 'soil' ? 3 : 5), kk]); } }
      }
      if (n.sea) return done(null);
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const a = i + di, b = j + dj; if (a < 0 || a >= XS.length || b < 0 || b >= W) continue;
        const o2 = back.get(n.b); if (o2 && o2.l === l && o2.i === a && o2.j === b) continue;      // never straight back
        const nx = XS[a], ny = Y(b); if (Math.abs(nx - o.x) > (o.reach ?? 14) || Math.abs(ny) > deckHalf(up, nx) - .22) continue;
        const step = Math.abs(nx - x) + Math.abs(ny - y); let nq = q - step / 50;
        const foot = z(l - 1, a) - under(up);
        if (di) { if (nq + P.f / 2 > foot - .01) nq = foot - .01 - P.f / 2; }        // fore and aft: under the beams
        else if (BEAM[i] && nq + P.f / 2 > foot - .01) continue;                    // athwart: between them
        // Over a casing or hatch that is wider below than above, a pipe may hang close under the deck that covers it.
        const w = inHole(d, nx, ny, 0); if (inHole(up, nx, ny, P.f / 2) || w && !/pool|casing|uptake|turbine/i.test(w.name) || di && wallAt(d, Math.min(i, a))) continue;
        const g = girder(up, nx, ny, P.f / 2), low = foot - .3; let extra = w && w.name !== 'pool' ? step * 3 : 0;
        if (g && nq - P.f / 2 < foot + .01) { if (di) continue; extra = nq + P.f / 2 < low ? 0 : .4; }  // athwart: a hole in the girder
        const clear = w ? 9 : nq - P.f / 2 - z(l, a); if (clear < 1.8) continue; if (clear < 2) extra += step * 5;
        if (taken(nx, ny, nq - P.f / 2, nq + P.f / 2, P.f / 2) || pillar(d, nx, ny, P.f / 2)) continue;
        const m = meet(l, a, b, nq, o.sort); if (m === false) continue;
        const r = room(l, a, b), pub = r?.k === 'public', turn = dir && dir !== (di ? 1 : 2) ? .5 : 0;
        go(l, a, b, di ? 1 : 2, c + step * (pub ? di ? 5 : 1.4 : r?.k === 'easy' ? .4 : .5) * (di ? 1.5 : 1) + extra + turn, nq, k);
      }
      if (l < last && l < 7) {
        const p = shaft(l, i, j, h); if (p === Infinity || !clearStand(l, i, j, h)) continue;
        const nq = z(l, i) - (o.sort === 'soil' ? .25 : .19), m = meet(l + 1, i, j, nq, o.sort); if (m === false || taken(x, y, nq - P.f / 2, z(l, i) - .1, P.f / 2)) continue;
        const pull = o.pull ? sum([Math.max(0, ...o.pull.filter(f => f.deck === d).map(f => Math.hypot(f.at[0] - x, f.at[1] - y)))], v => v * .3) : 0;
        go(l + 1, i, j, 0, c + p + pull + 1, nq, k);
      }
    }
    return null;
  }
  // Write a found way down as a run, and mark its nodes.
  function put(o, w, more) {
    const P = PIPE[o.sort], run = {id: more.id, g: more.g, what: more.what, from: more.from, path: [], sort: o.sort, load: 0, legs: []}, a = w.path.filter(p => !p.sea), pts = [];
    // Before a leg fore and aft the pipe must already be under the beams: lower the corner, and share the
    // difference out along the leg athwart that leads to it (or lengthen the drop it comes from).
    for (let n = a.length - 1; n; n--) {
      const p = a[n - 1], t = a[n]; if (p.l !== t.l || p.i === t.i) continue; const want = t.q + Math.abs(XS[p.i] - XS[t.i]) / 50; if (p.q <= want + 1e-6) continue;
      let s = n - 1; while (s && a[s - 1].l === p.l && a[s - 1].i === p.i) s--; const q0 = a[s].q, w0 = Math.abs(Y(a[s].j) - Y(p.j)); p.q = want;
      for (let m = s + 1; m < n - 1; m++) a[m].q = q0 + (want - q0) * Math.abs(Y(a[m].j) - Y(a[s].j)) / w0;
    }
    pts.push([XS[a[0].i], Y(a[0].j), z(L.indexOf(o.top), a[0].i) + .02, 'top']);      // from the trap down through its deck
    note(a[0].l, a[0].i, a[0].j, {top: z(a[0].l - 1, a[0].i) - .1, bot: a[0].q, z: a[0].q, sort: o.sort, run});
    // A drop in a deck: down the room, then away under the next deck.
    a.forEach((p, n) => { if (n && p.l !== a[n - 1].l) pts.push([XS[p.i], Y(p.j), a[n - 1].q, 'top']); pts.push([XS[p.i], Y(p.j), p.q, 'run', p]); });
    if (w.target) { const e = pts.at(-1); if (w.target.top === undefined) e[2] = w.target.z; run.to = w.target.run.id; run.into = w.target.run; } else {
      const e = pts.at(-1), s = Math.sign(e[1]) || 1; let y = Math.abs(e[1]); const q = e[2] - .01; y = half(e[0], q); if (Math.abs(y - Math.abs(e[1])) < .1) pts.pop(); pts.push([e[0], s * y, q, 'sea']);
      run.to = 'waste/outlet/' + more.id.split('/').slice(1).join('-'); run.outlet = {id: run.to, x: r3(e[0]), y: r3(s * y), z: r3(q)}; outlets.push(run.outlet);
    }
    // Corners only; a leg may lie .02 m off the true line.
    const keep = [pts[0]]; for (let n = 1; n < pts.length - 1; n++) { const u = keep.at(-1), v = pts[n], t = pts[n + 1], A = [v[0] - u[0], v[1] - u[1], v[2] - u[2]], B = [t[0] - v[0], t[1] - v[1], t[2] - v[2]], flat = Math.abs(A[0]) + Math.abs(A[1]) > .01 && Math.abs(B[0]) + Math.abs(B[1]) > .01; if (Math.hypot(...A) < .005) continue; if (flat && Math.abs(A[0] * B[1] - A[1] * B[0]) < 1e-6 && Math.abs(A[2] / Math.hypot(A[0], A[1]) - B[2] / Math.hypot(B[0], B[1])) * Math.hypot(A[0], A[1]) < .02) continue; keep.push(v); }
    keep.push(pts.at(-1)); run.path = keep.map(p => [r3(p[0]), r3(p[1]), r3(p[2])]);
    a.forEach((p, n) => {
      note(p.l, p.i, p.j, {z: p.q, sort: o.sort, run});
      const t = a[n + 1]; if (t && t.l !== p.l) { note(p.l, p.i, p.j, {top: p.q, bot: z(p.l, p.i) + .1, z: p.q, sort: o.sort, run}); stands[p.l].push({x: XS[p.i], y: Y(p.j), h: o.h, run}); (run.drops ??= []).push({deck: L[p.l], x: r3(XS[p.i]), y: r3(Y(p.j)), room: bay(XS[p.i], Y(p.j), 0) ? 'boiler casing, starboard bay' : room(p.l, p.i, p.j)?.r.id}); }
      const bottom = p.q - P.f / 2 - z(p.l, p.i); if (bottom < (run.clear ?? 9)) run.clear = r3(bottom);
      if (room(p.l, p.i, p.j)?.k === 'public') run.pub = (run.pub ?? 0) + 1;
    });
    run.top = a.filter((p, n) => p.l === a[0].l && !BEAM[p.i] && (!n || n < a.length - 2)).slice(0, 16); runs.push(run); return run;
  }

  const F = reg.fixtures, byId = new Map(F.map(f => [f.id, f])), done = new Map();
  const wet = f => ['soil', 'waste'].includes(f.drain) && f.deck !== 'G', sortOf = f => f.drain === 'soil' ? 'soil' : f.kind === 'wash' ? 'basin' : 'waste';
  const DFU = {wc: 6, urinal: 4, bath: 3, shower: 2, sink: 3, stall: 3, wash: 1, boilerPot: 3, bubbler: 1};
  const serve = (f, extra = {}) => {
    const sort = sortOf(f), o = {top: f.deck, x: f.at[0], y: f.at[1], sort, h: sort === 'soil' ? .2 : .06, reach: 14, ...extra};
    let w = way(o); if (!w) { Object.assign(o, {open: true, slack: .8, reach: 24}); for (const more of [0, .3, .5]) { o.more = more; w = way(o); if (w) break; } }
    if (!w) { if (o.why) console.log(f.id, JSON.stringify(o.why())); fails.push({id: f.id, deck: f.deck, at: f.at, why: 'no way found'}); return null; }
    const r = put(o, w, {id: 'waste/' + f.id.replaceAll('/', '.'), g: sort, what: extra.pull ? 'stack' : 'branch', from: [f.id]}); r.load = DFU[f.kind] ?? 1; done.set(f.id, r); return r;
  };
  // 1. a stack for each group of the register: the topmost closet first
  const S = reg.stacks.filter(s => s.kind === 'soil').map(s => ({s, m: s.members.map(id => byId.get(id)).filter(wet)})).filter(v => v.m.length);
  S.sort((a, b) => L.indexOf(a.m.reduce((t, f) => L.indexOf(f.deck) < L.indexOf(t) ? f.deck : t, 'F')) - L.indexOf(b.m.reduce((t, f) => L.indexOf(f.deck) < L.indexOf(t) ? f.deck : t, 'F')) || b.s.count - a.s.count);
  for (const {s, m} of S) for (const low of [false, true]) {
    const part = m.filter(f => (f.deck === 'F') === low), soil = part.filter(f => f.drain === 'soil'); if (!soil.length) continue;
    const top = L.find(d => soil.some(f => f.deck === d)), t = soil.filter(f => f.deck === top), cx = sum(t, f => f.at[0]) / t.length, cy = sum(t, f => f.at[1]) / t.length;
    const lead = t.sort((a, b) => Math.hypot(a.at[0] - cx, a.at[1] - cy) - Math.hypot(b.at[0] - cx, b.at[1] - cy))[0], r = serve(lead, {pull: part}); if (r) { r.stack = s.id; }
  }
  vents();
  // 2 to 4. closets, then baths and sinks, then basins, from the top deck down
  const rest = F.filter(f => wet(f) && !done.has(f.id));
  for (const sort of ['soil', 'waste', 'basin']) for (const d of L) for (const f of rest) if (f.deck === d && sortOf(f) === sort && !fails.some(v => v.id === f.id)) serve(f);
  // 5. a drain in the floor of every room with closets, urinals, showers or stalls
  const tiled = new Map(); for (const f of F) if (wet(f) && ['wc', 'urinal', 'shower', 'stall'].includes(f.kind)) { const s = byId.get(f.id).stack + f.deck; if (!tiled.has(s)) tiled.set(s, f); }
  for (const [s, f] of tiled) { const a = f.at, o = {top: f.deck, x: a[0], y: a[1], sort: 'waste', h: .06, slack: 1.1, reach: 14}, w = way(o); if (w) { const r = put(o, w, {id: 'waste/floor-drain/' + s, g: 'waste', what: 'branch', from: ['waste/drain/' + s]}); r.load = 1; r.drain = {id: 'waste/drain/' + s, sys: 'waste', what: 'trap', at: r.path[0], deck: f.deck}; } else fails.push({id: 'floor drain ' + s, deck: f.deck, at: a, why: 'no way found'}); }

  // The working passage on E had scuppers (Joughin, British inquiry q6323); the gutters are 7 in wide. Places by rule.
  for (const x of [112, 127, 142, 158, 174, 190]) { const s = 'passage-' + x, w = way({top: 'E', x, y: 5.4, sort: 'waste', h: .06, slack: .8, reach: 24, open: true}); if (w) { const r = put({top: 'E', sort: 'waste', h: .06}, w, {id: 'waste/scupper/' + s, g: 'waste', what: 'branch', from: ['waste/drain/' + s]}); r.load = 1; r.drain = {id: 'waste/drain/' + s, sys: 'waste', what: 'trap', at: r.path[0], deck: 'E'}; } else fails.push({id: 'scupper ' + s, deck: 'E', at: [x, 5.4, r3(deckZ('E', x))], why: 'no way found'}); }

  // Load of each run in fixture units, and its bore at 1 in 50: 38 mm to 3, 51 to 26, 102 to 200, else 152.
  for (const r of runs) for (let t = r.into, n = 0; t && n < 60; t = t.into, n++) t.load += DFU[byId.get(r.from[0])?.kind] ?? 1;
  for (const r of runs) { const p = PIPE[r.sort]; r.bore = p.bore; r.size = p.d; r.bend = p.bend; r.flange = p.f; if (r.sort === 'basin' && r.load > 3) { r.bore = .051; r.size = .061; r.flange = .1; } if (r.sort !== 'soil' && r.load > 26) { r.bore = .076; r.size = .089; r.flange = .14; r.bend = .1335; } if (r.sort === 'soil' && r.load > 200) { r.bore = .152; r.size = .168; r.flange = .24; r.bend = .168; } }

  // Vents, laid after the stacks so that branches keep clear of them: from the top of the soil pipe near its
  // head, up the room and out through the side (builders' letter of 1911: soil pipes ventilated by pipes
  // through the ship's side). The leg under the floor stays between two beams.
  function vents() { for (const r of runs.filter(v => v.what === 'stack')) {
    const f = byId.get(r.from[0]), d = f.deck, l = L.indexOf(d), P = PIPE.vent, tried = new Set(); let best = null;
    // under the floor to a wall of the room, up it, then athwart under the deck above
    for (const n of r.top) for (let i = n.i - 2; i <= n.i + 2; i++) for (let j = n.j - 13; j <= n.j + 13; j++) {
      if (i < 0 || i >= XS.length || BEAM[i] || BEAM.slice(Math.min(i, n.i), Math.max(i, n.i)).includes(true) || tried.has(i * W + j)) continue; const p = d === 'boat' ? 1 : shaft(l, i, j, .08); if (p === Infinity || !clearStand(l, i, j, .06)) continue;
      const i0 = n.i, j0 = n.j, q0 = n.q, x = XS[i], y = Y(j), s = Math.abs(x - XS[i0]) + Math.abs(y - Y(j0)); if (inHole(d, x, y, .08)) continue;
      const leg = []; for (let a = i0; a !== i; a += Math.sign(i - i0)) leg.push([a + Math.sign(i - i0), j0]); for (let b = j0; b !== j; b += Math.sign(j - j0)) leg.push([i, b + Math.sign(j - j0)]);
      if (leg.some(([a, b]) => meet(n.l, a, b, q0 + .02, 'vent') !== true || inHole(d, XS[a], Y(b), .05))) continue;
      const from = {i0, j0, q0, l0: n.l, leg}; tried.add(i * W + j);
      if (d === 'boat') { const c = p + s; if (!best || c < best.c) best = {c, i, j, side: 0, ...from}; continue; }
      const zs = z(l - 1, i) - .19;
      for (const side of [1, -1]) {
        const w = deckHalf(L[l - 1], x) || deckHalf(d, x); let c = p + s + Math.abs(side * w - y) * .3, bad = false;
        for (let b = j; Math.abs(Y(b)) < w + .2 && !bad; b += side) { if (inHole(L[l - 1], x, Y(b), .07) || inHole(d, x, Y(b), .07) || taken(x, Y(b), zs - .1, zs + .1, .07) || meet(l, i, b, zs, 'vent') !== true) bad = true; const g = girder(L[l - 1], x, Y(b), 0); if (g) c += .4; if (room(l, i, b)?.k === 'public') c += .15; if ('AB'.includes(d) && !room(l, i, b) && Math.abs(Y(b)) > 4) break; }
        if (!bad && (!best || c < best.c) && !(HOLE[side] ?? []).some(([a, b, m, e]) => Math.abs(a - x) < m && Math.abs(b - zs) < e)) best = {c, i, j, side, zs, ...from};
      }
    }
    if (!best) { fails.push({id: 'vent of ' + r.id, deck: d, at: f.at, why: 'no way to the side for the vent'}); continue; }
    const {i, j, side, i0, j0, q0, l0, leg} = best, x = XS[i], y = Y(j), pts = [[XS[i0], Y(j0), q0]];
    for (const [a, b] of leg) note(l0, a, b, {z: q0 + .02, sort: 'vent', run: {id: 'vent'}}); note(l0, i, j, {top: z(l0 - 1, i), bot: q0, z: q0, sort: 'vent', run: {id: 'vent'}});
    if (Math.abs(x - XS[i0]) > .01) pts.push([x, Y(j0), q0 + .01]); if (Math.abs(y - Y(j0)) > .01) pts.push([x, y, q0 + .02]);
    if (d === 'boat') pts.push([x, y, z(0, i) + 2.6 + 1.2]);
    else { let e = side * half(x, best.zs + .1); if ('AB'.includes(d)) for (let b = j; Math.abs(Y(b)) < deckHalf(d, x); b += side) if (!room(l, i, b) && Math.abs(Y(b)) > 4) { e = Y(b); break; } pts.push([x, y, best.zs]); pts.push([x, e, best.zs + Math.min(.06, Math.abs(e - y) / 100)]); for (let b = j; Math.abs(Y(b)) < Math.abs(e); b += side) note(l, i, b, {z: best.zs, sort: 'vent', run: {id: 'vent'}}); stands[l].push({x, y, h: .06}); note(l, i, j, {top: best.zs, bot: z(l, i), z: best.zs, sort: 'vent', run: {id: 'vent'}}); }
    const v = {id: r.id.replace('waste/', 'waste/vent/'), g: 'vent', what: 'vent', sort: 'vent', from: [r.id], to: 'open air', path: pts.map(p => p.map(r3)), size: P.d, bore: P.bore, bend: P.bend, flange: P.f}; runs.push(v); ends.push({id: v.id, deck: d, at: v.path.at(-1), where: d === 'boat' ? 'open pipe over the roof' : 'AB'.includes(d) && Math.abs(v.path.at(-1)[1]) < half(x, best.zs) - .5 ? 'side of the deck house' : 'side of the ship'});
  } }
  return {runs, fails, outlets, ends, z, done, byId};
}

// --- what cannot fall to the sea: tanks and pumps --------------------------------
const low = [
  {id: 'forepeak-wash', who: 'firemen’s wash places on G', test: f => f.deck === 'G' && f.at[0] > 220 && f.drain === 'waste', deck: 'orlop', at: [228.2, 5.2], side: 1, note: 'On the orlop abaft bulkhead B'},
  {id: 'cold-stores', who: 'sink of the thawing room on G', test: f => f.deck === 'G' && f.at[0] < 60 && f.drain === 'waste', deck: 'orlop', at: [53.2, -5.386], side: -1, note: 'On the orlop under the sink; the space is a cold store, so ask galleys'},
];

// --- checks on the finished lines -------------------------------------------------
const lines = r => r.path.slice(1).map((p, i) => [r.path[i], p]);
function apart(a, b, c, d) { // least distance of two segments, by stepping and refining
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], w = [a[0] - c[0], a[1] - c[1], a[2] - c[2]], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  const A = dot(u, u), B = dot(u, v), C = dot(v, v), D = dot(u, w), E = dot(v, w), cl = t => Math.max(0, Math.min(1, t)); let s = A * C - B * B > 1e-9 ? cl((B * E - C * D) / (A * C - B * B)) : 0, t = C ? cl((B * s + E) / C) : 0; s = A ? cl((B * t - D) / A) : 0; t = C ? cl((B * s + E) / C) : 0;
  const p = [w[0] + u[0] * s - v[0] * t, w[1] + u[1] * s - v[1] * t, w[2] + u[2] * s - v[2] * t]; return [Math.hypot(...p), [a[0] + u[0] * s, a[1] + u[1] * s, a[2] + u[2] * s]];
}
function check(lay, more) {
  const got = {...lay, runs: [...lay.runs, ...more]};
  const bad = {overlap: [], fall: [], bend: [], bulkhead: [], reserve: []}, cells = new Map(), root = new Map();
  got.runs.forEach((r, n) => { for (const [a, b] of lines(r)) for (let x = Math.floor((Math.min(a[0], b[0]) - .3) / 2); x <= Math.floor((Math.max(a[0], b[0]) + .3) / 2); x++) for (let y = Math.floor((Math.min(a[1], b[1]) - .3) / 2); y <= Math.floor((Math.max(a[1], b[1]) + .3) / 2); y++) { const k = x * 1000 + y; (cells.get(k) ?? cells.set(k, []).get(k)).push([n, a, b]); } });
  const seen = new Set();
  for (const c of cells.values()) for (let i = 0; i < c.length; i++) for (let j = 0; j < i; j++) {
    const [m, a, b] = c[i], [n, p, q] = c[j]; if (m === n) continue; const A = got.runs[m], B = got.runs[n], k = Math.min(m, n) * 1e5 + Math.max(m, n); if (seen.has(k)) continue;
    const [s, at] = apart(a, b, p, q); if (s >= (A.size + B.size) / 2) continue;
    // linked runs meet at their joint; so do two branches that enter one main close together
    const joint = r => r.path.at(-1), close = r => Math.hypot(joint(r)[0] - at[0], joint(r)[1] - at[1], joint(r)[2] - at[2]) < .35, head = r => Math.hypot(r.path[0][0] - at[0], r.path[0][1] - at[1], r.path[0][2] - at[2]) < .35;
    if (A.to === B.id && close(A) || B.to === A.id && close(B) || A.to === B.to && close(A) && close(B) || A.from[0] === B.id && head(A) || B.from[0] === A.id && head(B) || A.to && A.to === B.from[0] && close(A) && head(B) || B.to && B.to === A.from[0] && close(B) && head(A)) continue;
    seen.add(k); bad.overlap.push([A.id, B.id, at.map(r3), r3(s)]);
  }
  for (const r of got.runs) {
    const ls = lines(r);
    if (!['vent', 'overflow', 'pumped'].includes(r.g)) for (const [a, b] of ls) { const s = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s > .02 && a[2] - b[2] < s / 50 - .003) bad.fall.push([r.id, a, b, r3((a[2] - b[2]) / s)]); }
    ls.forEach(([a, b], i) => { const s = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), ends = (i ? 1 : 0) + (i < ls.length - 1 ? 1 : 0); if (s + .005 < r.bend * ends) bad.bend.push([r.id, r3(s), r.bend]); });
    for (const [a, b] of ls) if (Math.abs(a[0] - b[0]) > .02) { const l = L.findIndex((d, n) => n && a[2] > got.z(n, near(a[0]))); const k = l > 0 && wall(L[l], a[0], b[0]); if (k) bad.bulkhead.push([r.id, k]); }
    for (const [a, b] of ls) { const t = TAKEN.find(({box: q}) => Math.max(a[0], b[0]) > q[0] && Math.min(a[0], b[0]) < q[3] && Math.max(a[1], b[1]) > q[1] && Math.min(a[1], b[1]) < q[4] && Math.max(a[2], b[2]) > q[2] && Math.min(a[2], b[2]) < q[5]); if (t) bad.reserve.push([r.id, '#' + t.id]); }
  }
  return bad;
}

if (process.env.WHY) { lay(false); process.exit(); }
const now = lay(false), t1 = Date.now(), drop = lay(true), t2 = Date.now(), pumpNow = pumped(now), pumpDrop = pumped(drop), bad = check(now, pumpNow.runs), bad2 = check(drop, pumpDrop.runs);
const bottom = (o, r) => r3(o.z - r.bore / 2 - WL), sinks = got => got.runs.filter(r => r.outlet).map(r => ({run: r.id, ...r.outlet, bore: r.bore, load: r.load, above: bottom(r.outlet, r)})).sort((a, b) => a.x - b.x);
const klass = v => v >= 1 ? 'free' : v >= .3 ? 'valve' : v >= 0 ? 'awash' : 'below';

// --- pumped sets ------------------------------------------------------------------
function pumped(got) {
  const out = [], things = [];
  const add = (id, inlets, tank, up, out0, side, why) => {
    const T = 'waste/tank/' + id, Pm = 'waste/pump/' + id, h = .9, top = tank[2] + h;
    things.push({id: T, sys: 'waste', what: 'tank', at: tank.map(r3), size: [1.2, .9, h], from: inlets.map(v => v.id), fails: ['wet', 'cut'], why}, {id: Pm, sys: 'waste', what: 'pump', at: [r3(tank[0] + 1.1), r3(tank[1]), r3(tank[2] + .4)], from: [T], fails: ['wet', 'cut'], why: 'Steam or electric duplex, float gear; kind unknown'});
    out.push(...inlets.map(v => ({...v, to: T, path: v.path.concat([[tank[0], tank[1], top]]).map(p => p.map(r3))})));
    const p = things.at(-1).at; out.push({id: 'waste/discharge/' + id, g: 'pumped', what: 'main', from: [Pm], to: 'waste/outlet/' + id, path: [[p[0], p[1], p[2]], [p[0], p[1], up], [p[0], side * half(p[0], out0), out0]].map(q => q.map(r3)), sort: 'soil', size: .089, bore: .076, bend: .1335, flange: .14, fall: 'pumped', outlet: {id: 'waste/outlet/' + id, x: r3(p[0]), y: r3(side * half(p[0], out0)), z: r3(out0)}});
  };
  for (const s of low) {
    const clearX = x => { const i = near(x); return BEAM[i] ? XS[i + 1] : XS[i]; }; // not on a beam
    const f = reg.fixtures.filter(s.test).map(v => ({...v, at: [clearX(v.at[0]), v.at[1], v.at[2]]})); if (!f.length) continue; const base = deckZ(s.deck, s.at[0]), e =deckZ('E', s.at[0]);
    // One main athwart to the tank; a branch fore and aft for each row of basins, the nearer ones let into it.
    const X = s.at[0], rows = [], inlets = [], pipe = (id, from) => ({id, g: 'waste', what: 'branch', from: [from], sort: 'waste', size: .061, bore: .051, bend: .092, flange: .1, load: 2});
    for (const v of f) { const r = rows.find(q => Math.abs(q.y - v.at[1]) < .3); if (r) r.f.push(v); else rows.push({y: v.at[1], f: [v]}); }
    rows.sort((a, b) => Math.abs(b.y - s.at[1]) - Math.abs(a.y - s.at[1])); const far = rows[0], z0 = Math.min(...f.map(v => deckZ('G', v.at[0]))) - .42 - Math.max(...f.map(v => Math.abs(v.at[0] - X))) / 50, mainAt = y => z0 - Math.abs(y - far.y) / 50;
    for (const r of rows) {
      r.f.sort((a, b) => Math.abs(b.at[0] - X) - Math.abs(a.at[0] - X)); const at = x => mainAt(r.y) + Math.abs(x - X) / 50;
      r.f.forEach((v, n) => { const x = v.at[0], b = pipe('waste/' + v.id.replaceAll('/', '.'), v.id), top = [x, r.y, deckZ('G', x) + .02]; if (n) out.push({...b, to: r.id, path: [top, [x, r.y, at(x)]].map(p => p.map(r3))}); else { r.id = b.id; const own = r === far || rows.length === 1, tail = own ? [[X, r.y, at(X)], ...(Math.abs(r.y - s.at[1]) > .1 ? [[X, s.at[1], mainAt(s.at[1])]] : [])] : [[X, r.y, at(X)]]; const run = {...b, path: [top, [x, r.y, at(x)], ...tail]}; if (own) inlets.push(run); else out.push({...run, to: 'main', path: run.path.map(p => p.map(r3))}); } });
    }
    for (const r of out) if (r.to === 'main') r.to = inlets[0].id;
    add(s.id, inlets, [s.at[0], s.at[1], base], e - .3, e - .32, s.side, s.who + '. ' + s.note + '. Below the water line, so tank and pump. Straight ways, tested only against each other.');
  }
  { const p = plan.baths.pool, x = p.a + .7, y = Math.max(p.lo, -13) + .6, f = 9.565 - (got === drop ? DROP.F : 0); things.push({id: 'waste/pool-valve', sys: 'waste', what: 'valve', at: [r3(x), r3(y), r3(f)], from: ['add/F/pool'], fails: ['wet'], why: 'Bottom of the bath is about a metre below the load line; it can only be pumped out. Pump: the sanitary or bilge pump of the room, see plumbing-pumps'}); }
  // Deck scuppers of the wells and open decks. The boat deck drains by a pipe down the ship's side of the
  // promenade to the waterway of A; A and the wells drain through the side just under their own deck.
  for (const f of reg.fixtures.filter(v => v.drain === 'sea' && v.kind === 'scupper')) {
    const i = near(f.at[0] - (f.deck === 'A' ? .9 : 0)) + (BEAM[near(f.at[0] - (f.deck === 'A' ? .9 : 0))] ? 1 : 0), x = XS[i], s = Math.sign(f.at[1]), y = s * (deckHalf(f.deck, x) - (f.deck === 'boat' ? .22 : .45)), top = deckZ(f.deck, x) - .02;
    const run = {id: 'waste/' + f.id.replaceAll('/', '.'), g: 'scupper', what: 'branch', from: [f.id], sort: 'waste', size: .089, bore: .076, bend: .1, flange: .14, load: 1};
    if (f.deck === 'boat') Object.assign(run, {to: 'open air', path: [[x, y, top], [x, y, deckZ('A', x) + .06]]});
    else { const q = top - .28, e = q - Math.abs(half(x, q) - Math.abs(y)) / 40, w = s * half(x, e); Object.assign(run, {to: 'waste/outlet/' + run.id.slice(6), path: [[x, y, top], [x, y, q], [x, w, e]]}); run.outlet = {id: run.to, x: r3(x), y: r3(w), z: r3(e)}; }
    run.path = run.path.map(p => p.map(r3)); out.push(run);
  }
  // Tank overflows: the roof tanks by a bent pipe over the roof (Davies-Garner, tanks at No. 3 funnel); the others to the space below them.
  for (const f of reg.fixtures.filter(v => v.kind === 'tank')) {
    const [x, y, q] = f.at, roof = 'boat A'.includes(f.deck) ? deckZ('boat', x) + 2.75 : 0, run = {id: 'waste/' + f.id.replaceAll('/', '.'), g: 'overflow', what: 'branch', from: [f.id], sort: 'waste', size: .061, bore: .051, bend: .092, flange: .1, load: 3};
    if (roof) Object.assign(run, {to: 'open air', path: [[x, y, q + 1.5], [x, y, roof + .5], [x, y + .3, roof + .5], [x, y + .3, roof + .2]]}); else Object.assign(run, {to: 'open air', path: [[x + .9, y, q + 1.2], [x + .9, y, q - .5]]});
    run.path = run.path.map(p => p.map(r3)); out.push(run);
  }
  return {runs: out, things};
}

// --- where each stretch can be seen ------------------------------------------------
const SEEN = /crew|third-class|convertible|second-class cabins|machinery/;
function seen(r, got) {
  const s = []; let m = 0, on = null, first = null;
  for (const [a, b] of lines(r)) { const n = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); for (let t = 0; t < n; t += .25) { const x = a[0] + (b[0] - a[0]) * t / n, y = a[1] + (b[1] - a[1]) * t / n, q = a[2] + (b[2] - a[2]) * t / n, i = near(x); let l = L.findIndex((d, k) => k && got.z(k, i) < q); if (l < 0) l = 7; const R = room(l, i, J(y))?.r, o = R && look.get(R.id), v = !!o && o.type === 'bare' && (SEEN.test(o.kind) && !/second-class cabins/.test(o.kind) || /baths, closets/.test(o.kind) && /crew|third|firem|seam|steward|cook|waiter|greaser|engineer/i.test(R.id + R.name + R.purpose)); if (v) { on ??= m + t; first ??= R.id; } else if (on !== null) { s.push([r3(on), r3(m + t)]); on = null; } } m += n; }
  if (on !== null) s.push([r3(on), r3(m)]); const joined = []; for (const v of s) if (joined.length && v[0] - joined.at(-1)[1] < .3) joined.at(-1)[1] = v[1]; else joined.push(v); return {s: joined.filter(v => v[1] - v[0] > .3), len: r3(m)};
}
// Decks, casings, girders and the shell passed.
function through(r, got) {
  const out = []; let last = null;
  for (const [a, b] of lines(r)) {
    if (Math.abs(a[0] - b[0]) < .01 && Math.abs(a[1] - b[1]) < .01) { const i = near(a[0]); for (let l = 0; l < 8; l++) { const q = got.z(l, i) - .05; if ((a[2] - q) * (b[2] - q) < 0) out.push({what: 'deck ' + L[l], at: [a[0], a[1], r3(q)], by: 'flanged deck piece', d: r.flange}); } }
    else if (Math.abs(a[1] - b[1]) > .05) { const l = L.findIndex((d, n) => n && got.z(n, near(a[0])) < a[2]), up = L[l - 1], foot = up && got.z(l - 1, near(a[0])) - under(up); for (const g of (girders[up] ?? [])) if (a[0] > g.a && a[0] < g.b && (a[1] - g.y) * (b[1] - g.y) < 0) { const q = a[2] + (b[2] - a[2]) * (g.y - a[1]) / (b[1] - a[1]); if (q - r.flange / 2 < foot && q + r.flange / 2 > foot - .3) out.push({what: 'girder under ' + up, at: [a[0], g.y, r3(q)], by: 'hole', d: r3(r.flange + .02)}); } }
    last = b;
  }
  if (r.outlet) out.push({what: 'shell', at: [r.outlet.x, r.outlet.y, r.outlet.z], by: 'flanged storm valve', d: r3(r.flange + .06)}); return out;
}
const SRC = 'No source gives a route, a bore or an outlet. Sizes by plumbing (#299)';
const groups = {
  soil: {sys: 'waste', fall: .02, hold: {by: 'hanger', every: 2, dir: [0, 0, 1], reach: .7}, fails: ['cut'], flangeEvery: 2.7, status: 'inferred', evidence: SRC, note: 'Cast or galvanized iron, flanged. Closets have their trap in the pan'},
  waste: {sys: 'waste', fall: .02, hold: {by: 'hanger', every: 1.5, dir: [0, 0, 1], reach: .7}, fails: ['cut'], flangeEvery: 3, status: 'inferred', evidence: SRC, note: 'Baths, sinks, showers, floor drains. Trap under the fixture'},
  basin: {sys: 'waste', fall: .02, hold: {by: 'clip', every: 1.2, dir: [0, 0, 1], reach: .7}, fails: ['cut'], flangeEvery: 3, status: 'inferred', evidence: SRC, note: 'Trap under the bowl'},
  vent: {sys: 'waste', hold: {by: 'clip', every: 2, dir: [0, 0, 1], reach: .4}, fails: ['cut'], flangeEvery: 3, status: 'inferred', evidence: 'Letter of Harland & Wolff in T. S. Blair, Public Hygiene II, 1911: soil pipes separately ventilated by pipes through the ship’s side. The place of each is inferred', note: 'Rises to its end'},
  scupper: {sys: 'waste', fall: .02, hold: {by: 'clip', every: 1.5, dir: [0, 0, 1], reach: .3}, fails: ['cut'], flangeEvery: 3, status: 'inferred', evidence: 'Places by rule in fixtures.json. Davies-Garner shows scuppers at the ends of the A screen and drain pipes down deck-house walls', note: 'Not laid by the router: tested against all other pipes only'},
  overflow: {sys: 'waste', hold: {by: 'clip', every: 1.5, dir: [0, 0, 1], reach: .3}, fails: ['cut'], flangeEvery: 3, status: 'inferred', evidence: 'Davies-Garner: overflow pipes of the roof tanks at No. 3 funnel. The rest is reasoned', note: 'Rises to the bend. Not laid by the router: tested against all other pipes only. Where the lower tanks spill is open'},
  pumped: {sys: 'waste', fall: 'pumped', hold: {by: 'hanger', every: 2, dir: [0, 0, 1], reach: .7}, fails: ['wet', 'cut'], flangeEvery: 3, status: 'inferred', evidence: 'No source: worked out because these fixtures lie at or below the load line'},
};
const clean = got => r => { const s = seen(r, got); const v = {id: r.id, g: r.g, what: r.what, from: r.from, to: r.to, path: r.path, bend: r.bend, size: {d: r.size}, bore: r.bore, flange: r.flange, through: through(r, got)}; if (s.s.length) v.seen = s.s; if (r.stack) v.stack = r.stack; if (r.load) v.load = r.load; if (r.clear < 2) v.headroom = r.clear; if (r.drops) v.stands = r.drops; return v; };
const all = [...now.runs, ...pumpNow.runs], out = all.map(clean(now));
const outs = sinks(now), outs2 = sinks(drop), tally = (l, f) => l.reduce((o, v) => { const k = f(v); o[k] = (o[k] ?? 0) + 1; return o; }, {});
const inX = v => v.x >= DROP.a && v.x <= DROP.b, onF = (got, r) => got.byId.get(r.from[0])?.deck === 'F' || r.id.includes('floor-drain') && r.id.endsWith('F');
// Which F fixtures still reach the sea by their own fall, and how high they come out.
function lowOnes(got, list) { const at = new Map(list.map(o => [o.run, o])); const o = {}; for (const r of got.runs) { if (r.sort === 'vent') continue; let t = r, n = 0; while (t.into && n++ < 80) t = t.into; const v = at.get(t.id); if (!v || v.z > 12.2) continue; const k = klass(v.above); (o[k] ??= []).push(r.from[0]); } return o; }
const lowNow = lowOnes(now, outs), lowDrop = lowOnes(drop, outs2);
const regById = new Map(reg.fixtures.map(f => [f.id, f])), things = [
  ...reg.fixtures.filter(f => now.done.has(f.id)).map(f => ({id: f.id, sys: 'waste', what: f.drain === 'soil' ? 'closet' : 'fixture', at: now.done.get(f.id).path[0]})),
  ...pumpNow.runs.filter(r => /scupper|overflow|waste/.test(r.g)).map(r => ({id: r.from[0], sys: 'waste', what: r.g === 'overflow' ? 'tank' : r.g === 'scupper' ? 'scupper' : 'fixture', at: r.path[0]})),
  ...now.runs.filter(r => r.drain).map(r => r.drain), ...pumpNow.things,
  ...outs.map(o => ({id: o.id, sys: 'waste', what: 'outlet', at: [o.x, o.y, o.z], bore: o.bore, above: o.above, kind: klass(o.above) === 'free' ? 'flap at the side' : 'storm valve with spindle to the deck above', fails: []})),
  ...pumpNow.runs.filter(r => r.outlet).map(r => ({id: r.outlet.id, sys: 'waste', what: 'outlet', at: [r.outlet.x, r.outlet.y, r.outlet.z], bore: r.bore, above: bottom(r.outlet, r), kind: 'non-return valve'})),
].map(t => ({...t, ...evidenceOf(t, regById)}));
const len = l => r3(sum(l, r => sum(lines(r), ([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]))));
const shown = out.filter(r => r.seen), counts = {
  runs: out.length, corners: sum(out, r => r.path.length), metres: Object.fromEntries(Object.keys(groups).map(g => [g, Math.round(len(all.filter(r => r.g === g)))])), served: now.done.size, notServed: now.fails.length,
  outlets: {all: outs.length, soil: outs.filter(o => o.bore > .1).length, ...tally(outs, o => klass(o.above))}, stacks: now.runs.filter(r => r.what === 'stack').length, stacksThatJoinAnother: now.runs.filter(r => r.what === 'stack' && r.into).length,
  vents: now.ends.length, ventEnds: tally(now.ends, e => e.where), under2m: out.filter(r => r.headroom).length, leastHeadroom: Math.min(...out.map(r => r.headroom ?? 9)), seen: {runs: shown.length, metres: Math.round(sum(shown, r => sum(r.seen, v => v[1] - v[0])))},
  girderHoles: sum(out, r => r.through.filter(t => t.what.startsWith('girder')).length), longest: r3(Math.max(...now.runs.map(r => len([r])))), checks: Object.fromEntries(Object.entries(bad).map(([k, v]) => [k, v.length])),
  dropped: {served: drop.done.size, notServed: drop.fails.length, outlets: tally(outs2, o => klass(o.above)), checks: Object.fromEntries(Object.entries(bad2).map(([k, v]) => [k, v.length])), lowNow: Object.fromEntries(Object.entries(lowNow).map(([k, v]) => [k, v.length])), lowDropped: Object.fromEntries(Object.entries(lowDrop).map(([k, v]) => [k, v.length]))},
};
const file = {
  role: 'plumbing-waste', note: 'Drains, wastes and vents, made by fresh/crew/tools/plumbing-waste-runs.mjs. Do not edit by hand. RULES.md section 5, shortened: a run takes sys, fall, hold, fails, status, evidence and note from groups[g]; flange is its width. `stack` names the group of fixtures.json, `load` fixture units, `stands` where it comes down through a room, `headroom` is given only under 2.0 m.',
  counts, groups, fails: now.fails, checks: bad, outlets: outs, ventEnds: now.ends,
  droppedDecks: {note: 'F .457 and G .305 lower between x 149.0 and 183.8. Heights are the bottom of the bore over the load line, z 10.54. free 1 m or more, valve .3 to 1, awash 0 to .3, below under it', outlets: outs2.filter(o => o.z < 12.2), byFall: lowDrop, today: lowNow, fails: drop.fails, checks: bad2, runs: drop.runs.filter(r => onF(drop, r) && inX({x: r.path[0][0]})).map(clean(drop))},
  things, runs: out,
};
const rows = l => '[\n' + l.map(v => JSON.stringify(v)).join(',\n') + '\n]';
if (!process.argv.includes('--check')) writeFileSync(new URL('plumbing-waste.json', RUNS_AT),'{\n' + Object.entries(file).map(([k, v]) => JSON.stringify(k) + ': ' + (Array.isArray(v) ? rows(v) : JSON.stringify(v))).join(',\n') + '\n}\n');
console.log(JSON.stringify(counts, null, 1)); console.log('seconds', (t1 - T0) / 1000, (t2 - t1) / 1000, (Date.now() - t2) / 1000);
if (process.argv.includes('--say')) { console.log(now.fails); console.log(bad.overlap.slice(0, 25), bad.fall.slice(0, 8), bad.bend.slice(0, 12), bad.reserve.slice(0, 12), bad.bulkhead.slice(0, 5)); }
