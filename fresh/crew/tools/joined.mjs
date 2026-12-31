// Does every pipe go somewhere? Draws the machinery in memory and looks for work that
// is only decoration:
//
//   node fresh/crew/tools/joined.mjs            a table by kind of fault and by part
//   node fresh/crew/tools/joined.mjs --list     every fault with its place
//   node fresh/crew/tools/joined.mjs --only br2,steam      parts whose name has one of these
//   node fresh/crew/tools/joined.mjs --json out.json
//
//   end      a pipe whose end touches nothing. The flange or gland on it does not count:
//            something must be behind that.
//   branch   a pipe that runs into the side of another without a tee or a saddle
//   flange   a single flange with neither a second one nor a solid body against it
//   stranger an end of a run that lies on a pipe or thing it has nothing to do with
//   stops    a drawing that ends where its run goes on, with no plate before it or with
//            nothing drawn in the room beyond
//   plane    two surfaces that face the same way in one plane, less than 2 mm apart:
//            they flicker. Upright and level ones only; clash.mjs `flat` sees the rest
//   trunk    an air trunk that stops at a deck, with no mouth, no other trunk and no
//            named thing at its end
//
// The pipes come from pipe() and flange() of rooms/machinery-kit.mjs and from
// rooms/machinery-joints.mjs, which write into LOG what they draw. What somebody draws
// with g.tube() alone is not known as a pipe here. Written after the owner's notes 38 to 54.
import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(...a);
const clamp = v => Math.min(1, Math.max(0, v));
export function toLine(p, a, b) { const d = sub(b, a), l = dot(d, d), t = l ? clamp(dot(sub(p, a), d) / l) : 0; return {t, d: len([0, 1, 2].map(k => p[k] - a[k] - d[k] * t))}; }
// Distance of a point from a triangle.
export function toFace(p, a, b, c) {
  const u = sub(b, a), v = sub(c, a), n = cross(u, v), l = dot(n, n);
  if (l > 1e-18) { const w = sub(p, a), s = dot(cross(w, v), n) / l, t = dot(cross(u, w), n) / l; if (s >= 0 && t >= 0 && s + t <= 1) return Math.abs(dot(w, n)) / Math.sqrt(l); }
  return Math.min(toLine(p, a, b).d, toLine(p, b, c).d, toLine(p, c, a).d);
}
// Common area of two triangles in the plane.
export function common(A, B) {
  const area = P => P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - p[1] * q[0]; }, 0) / 2; if (area(B) < 0) B = [...B].reverse(); let P = A;
  for (let i = 0; i < 3 && P.length; i++) { const a = B[i], b = B[(i + 1) % 3], s = p => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), out = []; P.forEach((p, k) => { const q = P[(k + 1) % P.length], x = s(p), y = s(q); if (x >= 0) out.push(p); if (x * y < 0) out.push([0, 1].map(c => p[c] + (q[c] - p[c]) * x / (x - y))); }); P = out; }
  return P.length > 2 ? Math.abs(area(P)) : 0;
}

// A grid over triangles {pos, idx}: near(p, r) calls back with the number of each triangle about p.
function grid(pos, idx, n, size = .5) {
  const cells = new Map(), key = (i, j, k) => (i + 2000) * 16777216 + (j + 2000) * 4096 + k + 2000, at = v => Math.floor(v / size), big = [];
  for (let i = 0; i < n; i += 3) {
    const lo = [0, 1, 2].map(k => Math.min(...[0, 1, 2].map(c => pos[idx[i + c] * 3 + k]))), hi = [0, 1, 2].map(k => Math.max(...[0, 1, 2].map(c => pos[idx[i + c] * 3 + k])));
    if ([0, 1, 2].reduce((m, k) => m * (at(hi[k]) - at(lo[k]) + 1), 1) > 400) { big.push(i); continue; }
    for (let a = at(lo[0]); a <= at(hi[0]); a++) for (let b = at(lo[1]); b <= at(hi[1]); b++) for (let c = at(lo[2]); c <= at(hi[2]); c++) { const k = key(a, b, c); const l = cells.get(k); if (l) l.push(i); else cells.set(k, [i]); }
  }
  return (p, r) => { const out = new Set(big); for (let a = at(p[0] - r); a <= at(p[0] + r); a++) for (let b = at(p[1] - r); b <= at(p[1] + r); b++) for (let c = at(p[2] - r); c <= at(p[2] + r); c++) for (const i of cells.get(key(a, b, c)) ?? []) out.add(i); return out; };
}

// The faults among the things in `log`, drawn as the triangles {pos, idx, n}.
// `home(entry, p)`: true where an end is fixed to what lies outside this drawing.
export function faults(log, {pos, idx, n = idx.length}, home = () => false) {
  const out = [], near = grid(pos, idx, n), P = i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], tri = i => [P(idx[i]), P(idx[i + 1]), P(idx[i + 2])];
  const pipes = log.filter(e => e.what === 'pipe'), trims = log.filter(e => ['joint', 'flange', 'gland'].includes(e.what)).map(e => [e.from, e.to]).sort((a, b) => a[0] - b[0]), fits = log.filter(e => ['branch', 'tee', 'valve', 'blank'].includes(e.what));
  const isTrim = i => { let a = 0, b = trims.length - 1; while (a <= b) { const m = (a + b) >> 1; if (trims[m][1] <= i) a = m + 1; else if (trims[m][0] > i) b = m - 1; else return true; } return false; };
  const touch = (p, r, skip) => { for (const i of near(p, r)) if (!skip(i) && toFace(p, ...tri(i)) <= r) return true; return false; };
  // The middle of an end and six points of its rim: one of them must lie on something.
  const mouth = (p, q, r) => { const d = sub(p, q), X = (v => v.map(c => c / (len(v) || 1)))(cross(Math.abs(d[2]) > .9 * len(d) ? [1, 0, 0] : [0, 0, 1], d)), Y = (v => v.map(c => c / (len(v) || 1)))(cross(d, X)); return [p, ...[0, 1, 2, 3, 4, 5].map(i => [0, 1, 2].map(c => p[c] + r * (X[c] * Math.cos(i * Math.PI / 3) + Y[c] * Math.sin(i * Math.PI / 3))))]; };
  // An end that lies inside a body: somewhere on the way back along the pipe more walls
  // have been left from behind than entered from the front. Behind a bulkhead its front
  // comes first, and a sheet has both at one place.
  const within = (e, k, own) => {
    const P = k ? e.at.toReversed() : e.at, most = Math.max(.3, e.r * 2.6), hits = [];
    for (let j = 1, gone = 0; j < P.length && gone < most; gone += len(sub(P[j], P[j - 1])), j++) {
    const p = P[j - 1], l = len(sub(P[j], p)), d = sub(P[j], p).map(v => v / (l || 1)), reach = Math.min(l, most - gone), mid = p.map((v, i) => v + d[i] * reach / 2);
    for (const i of near(mid, reach / 2 + .02)) {
      if (own(i) || isTrim(i)) continue; const [a, b, c] = tri(i), u = sub(b, a), v = sub(c, a), h = cross(d, v), m = dot(u, h); if (Math.abs(m) < 1e-12) continue;
      const s = sub(p, a), x = dot(s, h) / m, w = cross(s, u), y = dot(d, w) / m, t = dot(v, w) / m; if (x < 0 || y < 0 || x + y > 1 || gone + t < .001 || t > reach) continue;
      const way = dot(d, cross(u, v)) > 0 ? 1 : -1; if (!hits.some(g => g[1] === way && Math.abs(g[0] - gone - t) < .001)) hits.push([gone + t, way]); // an edge of two triangles counts once
    } }
    return hits.some(([t]) => hits.reduce((n, h) => h[0] < t + .002 ? n + h[1] : n, 0) > 0);
  };
  for (const e of pipes) for (const k of [0, -1]) {
    const p = e.at.at(k), own = i => i >= e.from && i < e.to, say = (what, more) => out.push({what, part: e.part, run: e.run, at: p, r: e.r, ...more});
    // Into the side of a wider pipe, or of one as wide, away from its ends?
    const into = pipes.find(o => o !== e && o.r >= e.r * .98 && o.at.some((b, i) => i && (q => q.d < o.r && len(sub(p, o.at[0])) > o.r * 1.6 && len(sub(p, o.at.at(-1))) > o.r * 1.6)(toLine(p, o.at[i - 1], b))));
    if (into && !fits.some(f => f.at.some(a => len(sub(a, p)) < into.r * 2.2 + .12))) say('branch', {into: into.part});
    // In the mouth of a fitting: its note says where that is.
    const fitted = fits.some(f => f.at.some(a => len(sub(a, p)) < e.r * .6 + .03)) || within(e, k, own) || log.some(f => f.what === 'bellows' && f.at.some((a, i) => len(sub(a, p)) < e.r * .1 + .06 && pipes.some(o => o !== e && o.r > e.r * .7 && o.at.some((b, j) => j && toLine(f.at[1 - i], o.at[j - 1], b).d < .1))));
    if (!into && !fitted && !mouth(p, e.at.at(k ? -2 : 1), e.ends?.at(k) ?? e.r).some(q => home(e, q) || touch(q, .03, i => own(i) || isTrim(i)))) say('end');
  }
  const F = log.filter(e => e.what === 'flange');
  for (const e of F) {
    const [o, q] = e.at, d = sub(q, o), mate = log.some(f => f !== e && (f.what === 'flange' || f.what === 'joint') && (v => Math.abs(dot(v, d)) < e.t * 1.6 + .03 && len(sub(v, d.map(c => c * dot(v, d)))) < .02)(sub(f.at[0], o))); if (mate) continue;
    const X = (v => v.map(c => c / len(v)))(cross(Math.abs(d[2]) > .9 ? [1, 0, 0] : [0, 0, 1], d)), Y = cross(d, X), own = i => i >= e.from && i < e.to;
    // Something against one of its faces, at the ring of the bolts.
    const held = [1, -1].some(s => [0, 1, 2, 3, 4, 5].filter(i => { const t = i / 6 * 2 * Math.PI, p = [0, 1, 2].map(c => o[c] + d[c] * s * e.t / 2 + (X[c] * Math.cos(t) + Y[c] * Math.sin(t)) * e.R * .84); return touch(p, .035, own); }).length >= 2);
    if (!held && !home(e, o)) out.push({what: 'flange', part: e.part, at: o, r: e.R});
  }
  const ends = log.filter(e => ['trunk', 'mouth', 'outlet'].includes(e.what));
  for (const e of ends) if (e.what === 'trunk') for (const k of [0, -1]) {
    const p = e.at.at(k), reach = Math.max(e.w, e.h) + .15;
    if (!ends.some(o => o !== e && (o.what === 'trunk' ? o.at.some((b, i) => i && toLine(p, o.at[i - 1], b).d < reach + Math.max(o.w, o.h)) : o.what === 'outlet' ? len(sub(p, o.at[0])) < .3 : len(sub(p, o.at[1])) < .02))) out.push({what: 'trunk', part: e.part, at: p, r: reach});
  }
  return out;
}

// Does each end belong to what it touches? Asked of every pipe that says which run it is:
//   stranger  the end lies on a pipe or thing that its run has nothing to do with
//   stops     the run goes on in the list, but the drawing ends with no plate before it, or
//             beyond that plate there is a room in which nothing of it is drawn
// `net`: {entry(id), line(id), kin(id)}; kin gives the entries that name the run as their
// source or end, and those it names. `part(i)`: the part of triangle i. `seen(p)`: true
// where a man in one of the drawn rooms would see the pipe.
const PLATE = /^(hull|deck|openings)\b|^(hull|deck|openings)\/|^machinery-(er|tr|el|br\d)-(floor|casing|shaft|skin|head|walls?|shell)|^machinery-(boiler-casings|tunnels|passages)/;
export function services(log, {pos, idx, n = idx.length}, part, net, seen = () => false) {
  const out = [], near = grid(pos, idx, n), P = i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], tri = i => [P(idx[i]), P(idx[i + 1]), P(idx[i + 2])], pipes = log.filter(e => e.what === 'pipe');
  const off = (p, L) => Math.min(...L.slice(1).map((b, i) => toLine(p, L[i], b).d));
  for (const e of pipes) if (e.run) {
    const kin = net.kin(e.run), ids = new Set([e.run, ...kin.map(o => o.id)]), {line} = net.line(e.run), along = [0]; line.slice(1).forEach((b, i) => along.push(along[i] + len(sub(b, line[i]))));
    const where = p => { let best = {d: Infinity}; for (let i = 1; i < line.length; i++) { const q = toLine(p, line[i - 1], line[i]); if (q.d < best.d) best = {d: q.d, m: along[i - 1] + q.t * (along[i] - along[i - 1])}; } return best.m; };
    const at = m => { let i = 1; while (i < line.length - 1 && along[i] < m) i++; const t = (m - along[i - 1]) / (along[i] - along[i - 1] || 1); return line[i].map((v, c) => line[i - 1][c] + (v - line[i - 1][c]) * t); };
    const M = [where(e.at[0]), where(e.at.at(-1))];
    for (const k of [0, 1]) {
      const p = k ? e.at.at(-1) : e.at[0], m = M[k], ahead = M[k] >= M[1 - k] ? 1 : -1, left = ahead > 0 ? along.at(-1) - m : m, say = (what, more) => out.push({what, part: e.part, run: e.run, at: p, r: e.r, ...more});
      if (left < .16) {
        // The end of the run itself. A thing of the list with a joint here, a cap, the sea or the open air, or a pipe of its kin.
        const e0 = net.entry(e.run); if (e0.outlet || kin.some(o => o.path ? off(p, net.line(o.id).line) < .16 : Object.values(o.joints && Object.keys(o.joints).length ? o.joints : {at: o.at}).some(q => len(sub(q, p)) < .3))) continue;
        const by = pipes.find(o => o !== e && !ids.has(o.run) && off(p, o.at) < o.r + .03); say('stranger', {into: by?.run ?? by?.part ?? '-'}); continue;
      }
      // The last piece lies in the body of the tee, valve or bellows that stands on the end of
      // this very run; or in the side of a wider pipe that the run is joined to.
      const tip = ahead > 0 ? line.at(-1) : line[0], body = f => f.what === 'bellows' ? {c: f.at[0].map((v, c) => (v + f.at[1][c]) / 2), L: len(sub(f.at[0], f.at[1])) / 2} : ['tee', 'valve'].includes(f.what) ? {c: f.at[0], L: f.L} : null;
      if (left < 1.2 && (log.some(f => { const b = body(f); return b && len(sub(b.c, tip)) < .05 && len(sub(b.c, p)) < b.L + .06; }) || pipes.some(o => o.run !== e.run && ids.has(o.run) && o.r > e.r && off(p, o.at) < o.r + .03))) continue;
      const go = at(m + ahead * Math.min(left, .35)), more = pipes.some(o => o !== e && o.run === e.run && (off(go, o.at) < .1 || off(p, o.at) < .1)); if (more) continue;
      let plate = false; for (const i of near(p, e.r + .06)) if (PLATE.test(part(i)) && toFace(p, ...tri(i)) < e.r + .06) { plate = true; break; }
      if (!plate || seen(go)) say('stops');
    }
  }
  return out;
}

// Pairs of upright or level surfaces in one plane. `name(i)`: the part of triangle i.
export function planes({pos, idx, n = idx.length}, name, {within = .002, least = .004} = {}) {
  const sorts = new Map(), out = new Map(), P = i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
  for (let i = 0; i < n; i += 3) {
    const [a, b, c] = [P(idx[i]), P(idx[i + 1]), P(idx[i + 2])], q = cross(sub(b, a), sub(c, a)), l = len(q); if (l < .004) continue;
    const k = q.findIndex(v => Math.abs(v) > l * .99999); if (k < 0) continue;
    const s = q[k] > 0 ? 1 : -1, [u, v] = [0, 1, 2].filter(c => c !== k), T = [a, b, c].map(p => [p[u], p[v]]), key = `${k}${s}`; if (!sorts.has(key)) sorts.set(key, []);
    sorts.get(key).push({i, at: a[k], T, u, v, k, lo: [Math.min(...T.map(p => p[0])), Math.min(...T.map(p => p[1]))], hi: [Math.max(...T.map(p => p[0])), Math.max(...T.map(p => p[1]))]});
  }
  for (const list of sorts.values()) {
    list.sort((a, b) => a.at - b.at);
    for (let i = 0; i < list.length; i++) {
      const A = list[i];
      for (let j = i + 1; j < list.length && list[j].at - A.at < within; j++) {
        const B = list[j]; if (A.lo[0] >= B.hi[0] || B.lo[0] >= A.hi[0] || A.lo[1] >= B.hi[1] || B.lo[1] >= A.hi[1]) continue;
        const area = common(A.T, B.T); if (area < least) continue;
        const [m, o] = [name(A.i), name(B.i)].sort(), key = `${m} | ${o} | ${'xyz'[A.k]} ${A.at.toFixed(2)}`, f = out.get(key) ?? {what: 'plane', part: m, with: o, area: 0, gap: B.at - A.at, at: null};
        f.area += area; if (!f.at) { f.at = []; f.at[A.k] = A.at; f.at[A.u] = (Math.max(A.lo[0], B.lo[0]) + Math.min(A.hi[0], B.hi[0])) / 2; f.at[A.v] = (Math.max(A.lo[1], B.lo[1]) + Math.min(A.hi[1], B.hi[1])) / 2; } out.set(key, f);
      }
    }
  }
  return [...out.values()].filter(f => f.area > .01);
}

// Everything, drawn anew: the store of drawings has no record of joints.
export async function look({only = ['hull', 'machinery', 'openings']} = {}) {
  process.env.FRESH_DRAWN = '0';
  const {Ship} = await import('../../ship/core.mjs'), {assemble} = await import('../../ship/modules.mjs'), {LOG} = await import('../../ship/rooms/machinery-joints.mjs');
  const ship = new Ship(); ship.kinds = new Ship(); LOG.on = true; LOG.list.length = 0; let hull = 0, n = 0;
  // Counted before finer() cuts triangles smaller, or their numbers would not hold.
  let idx; try { await assemble(ship, {only, each: name => { if (name === 'hull') hull = ship.idx.length; n = ship.idx.length; idx = ship.idx.slice(); }}); } finally { LOG.on = false; }
  const log = LOG.list.splice(0), mine = {pos: ship.pos, idx, n}, kinds = {pos: ship.kinds.pos, idx: ship.kinds.idx}, part = i => ship.parts[ship.vpart[idx[i]]].id;
  // What is set down may hold the end of a pipe too: a valve, a pump, a lamp.
  const K = new Map(); for (let i = 0; i < kinds.idx.length; i += 3) { const id = ship.kinds.parts[ship.kinds.vpart[kinds.idx[i]]].id; if (!K.has(id)) K.set(id, []); K.get(id).push(i); }
  // The rooms are not drawn here; the two brine tanks of G stand in one of them (fixtures.json).
  const inRoom = p => p[0] > 81.4 && p[0] < 86.2 && p[1] > 11.9 && p[1] < 13.9 && p[2] > 8.78 && p[2] < 10.66 && (Math.abs(p[0] - 83.392) < .03 || Math.abs(p[0] - 84.674) < .03);
  const placed = p => inRoom(p) || ship.placed.some(q => { const k = ship.kinds.byId.get('kind/' + q.kind); if (!k || Math.hypot(p[0] - q.p[0], p[1] - q.p[1]) > 4) return false; const c = Math.cos(q.turn), s = Math.sin(q.turn), d = sub(p, q.p), v = [d[0] * c + d[1] * s, -d[0] * s + d[1] * c, d[2]].map((x, i) => x / q.scale[i]); if (v.some((x, i) => x < k.lo[i] - .03 || x > k.hi[i] + .03)) return false; return K.get('kind/' + q.kind)?.some(i => toFace(v, ...[0, 1, 2].map(j => kinds.pos.slice(kinds.idx[i + j] * 3, kinds.idx[i + j] * 3 + 3))) < .06); });
  const list = faults(log.filter(e => !e.part.startsWith('kind/')), mine, (e, p) => placed(p));
  { const {entries, entryOf, lineOf} = await import('../../ship/networks.mjs'), {FLOORS, deckZ} = await import('../../ship/plan.mjs'), all = entries(), L = v => [v ?? []].flat(), kids = new Map();
    for (const e of all) for (const id of [...L(e.from), ...L(e.to), ...L(e.needs)]) { if (!kids.has(id)) kids.set(id, []); kids.get(id).push(e); }
    const byId = new Map(all.map(e => [e.id, e])), kin = id => { const e = byId.get(id); return [...[...L(e.from), ...L(e.to), ...L(e.needs)].map(i => byId.get(i)).filter(Boolean), ...kids.get(id) ?? []]; };
    // The two engine rooms, over the plates and under G.
    const seen = p => (p[0] > 65.1 && p[0] < 81.3 || p[0] > 81.47 && p[0] < 102.3) && p[2] > (p[0] > 81.4 ? FLOORS.engine : p[0] > 69.48 ? FLOORS.turbineForward : FLOORS.turbineAft) + .1 && p[2] < deckZ('G', p[0]) - .25;
    list.push(...services(log.filter(e => !e.part.startsWith('kind/')), mine, part, {entry: entryOf, line: lineOf, kin}, seen)); }
  // A kind is bolted to a wall behind it or stands on a floor; a tube that leaves it upward goes on in the room.
  for (const id of new Set(log.map(e => e.part).filter(p => p.startsWith('kind/machinery/')))) list.push(...faults(log.filter(e => e.part === id), {pos: kinds.pos, idx: (K.get(id) ?? []).flatMap(i => [kinds.idx[i], kinds.idx[i + 1], kinds.idx[i + 2]])}, (e, p) => p[0] < .06 || p[2] < .06).filter(f => f.what === 'branch'));
  list.push(...planes(mine, part).filter(f => !(f.part.startsWith('hull') && f.with.startsWith('hull'))));
  void hull; return {list, log, ship};
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const arg = k => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1] ?? ''; }, names = arg('--only')?.split(',');
  const {list, log} = await look(), mine = names ? list.filter(f => names.some(n => f.part.includes(n) || f.with?.includes(n))) : list, sorts = new Map();
  for (const f of mine) { const k = `${f.what.padEnd(7)} ${f.part}${f.with ? ` and ${f.with}` : ''}${f.into && f.into !== f.part ? ` into ${f.into}` : ''}`; if (!sorts.has(k)) sorts.set(k, []); sorts.get(k).push(f); }
  console.log(`${log.filter(e => e.what === 'pipe').length} pipes, ${log.filter(e => e.what === 'joint').length} joints, ${mine.length} faults`);
  for (const [k, l] of [...sorts].sort()) { console.log(`${String(l.length).padStart(4)}  ${k}   ${l[0].at.map(v => v.toFixed(2)).join(' ')}`); if (process.argv.includes('--list')) for (const f of l) console.log(`          ${f.at.map(v => v.toFixed(3)).join(', ')}${f.area ? `  ${f.area.toFixed(3)} m2, ${(f.gap * 1000).toFixed(1)} mm` : `  r ${f.r.toFixed(3)}`}`); }
  if (arg('--json')) writeFileSync(arg('--json'), JSON.stringify(mine, null, 1));
}
