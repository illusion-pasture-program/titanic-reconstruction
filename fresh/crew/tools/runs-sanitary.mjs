// Leads the water and waste pipes of every bathroom, closet and washplace to the fittings that stand
// there (ship/sanitary.mjs). plumbing-fresh-runs.mjs ended them on a grid near the symbol of the plan:
// they crossed the floor .15 to .38 over it and rose through the bath. Here each goes round the room
// along its walls, one over the other, keeps off the doorways, and ends in the joint of the object; each
// waste begins in the object's own trap and joins under the deck the way it had before.
//
//   copy crew/runs to a folder of your own, then
//   FRESH_RUNS=<copy> node fresh/crew/tools/runs-sanitary.mjs         and runs-lock.mjs put
//
// What it has laid says `laid: "sanitary"`, and `was` keeps the path and the source it had, so that a
// second run starts from the same place and changes nothing. A pipe that would lie in another run keeps
// its old way: `kept` in what it prints.
import {readFileSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {RUNS_AT, entries, plain} from '../../ship/networks.mjs';
import {inside, inset} from '../../ship/plan.mjs';
import {all, doorsOf, floorAt, jointsAt, site, wet} from '../../ship/sanitary.mjs';
import {nameOf, passes, resolve, work} from '../../ship/systems.mjs';
import {clashes} from './runs-clash.mjs';

const r4 = v => Math.round(v * 1e4) / 1e4, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], (a[2] ?? 0) - (b[2] ?? 0)), one = v => [].concat(v ?? [])[0];
const KEY = {'fresh/cold': 'fc', 'fresh/hot': 'fh', 'salt/cold': 'sc', 'salt/hot': 'sh'}, LANE = {fc: 0, sc: 1, fh: 2, sh: 3}, UP = [.15, .22, .30, .38], OVER = 2.16, OFF = .165; // OFF: the pipes along a wall, from the middle of the partition; what rises to a tap stands between them and the wall
const keyOf = id => KEY[id.split('/').slice(0, 2).join('/')], target = id => /^(?:fresh|salt)\/(?:cold|hot)\/to\/(.+)$/.exec(id)?.[1];

// The walk round a room: its walls set in by `off`, a length s along them, and the doorways on it.
// `lane`: the lowest pipe goes up nearest to a door, so that none rises through another.
export function round(R, off, lane = 0) {
  const ring = inset(R.ring, off), n = ring.length, len = ring.map((p, i) => dist(p, ring[(i + 1) % n])), at = [0]; for (const l of len) at.push(at.at(-1) + l); const P = at.at(-1), mod = v => ((v % P) + P) % P;
  const point = s => { s = mod(s); let i = at.findIndex((v, k) => k && v > s) - 1; if (i < 0) i = n - 1; const t = (s - at[i]) / len[i], a = ring[i], b = ring[(i + 1) % n]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
  const near = ([x, y]) => { let best = null; ring.forEach((a, i) => { const b = ring[(i + 1) % n], t = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / len[i] ** 2)), q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], d = Math.hypot(q[0] - x, q[1] - y); if (!best || d < best.d - 1e-6) best = {d, s: at[i] + t * len[i]}; }); return best; };
  const doors = doorsOf(R).map(o => ({s: near(o.m).s, w: o.half + .10 + .06 * lane}));
  // From a to b, way 1 or -1: the corners and the doorways passed, by their distance from a.
  const go = (a, b, way) => {
    const L = way > 0 ? mod(b - a) : mod(a - b), on = s => way > 0 ? mod(s - a) : mod(a - s), stops = at.slice(0, -1).map(s => ({u: on(s), s})).filter(o => o.u > .002 && o.u < L - .002), gates = [];
    for (const d of doors) for (const u of [on(d.s), on(d.s) - P]) if (u + d.w > .02 && u - d.w < L - .02) gates.push([Math.max(0, u - d.w), Math.min(L, u + d.w)]);
    const kept = []; for (const g of gates.sort((p, q) => p[0] - q[0])) if (kept.length && g[0] < kept.at(-1)[1] + .3) kept.at(-1)[1] = Math.max(kept.at(-1)[1], g[1]); else kept.push(g); // two doors side by side are one bridge
    return {a, b, L, way, stops, gates: kept};
  };
  // A place in a doorway goes to that side of it which is nearer.
  const aside = s => { for (const d of doors) { const u = mod(s - d.s + P / 2) - P / 2; if (Math.abs(u) < d.w) return mod(d.s + (u < 0 ? -1 : 1) * (d.w + .001)); } return s; };
  return {P, mod, point, near: p => ({s: aside(near(p).s)}), go, lane};
}
// The points of a way at its height over the floor, over a doorway if it has to pass one.
export function walk(R, W, w) {
  const h = UP[W.lane], top = OVER + .06 * W.lane, z = (p, up) => [r4(p[0]), r4(p[1]), r4(R.floor(p[0]) + up)], out = [], high = u => w.gates.some(([p, q]) => u > p + 1e-6 && u < q - 1e-6);
  const marks = [{u: 0, end: 1}, ...w.stops.map(o => ({u: o.u, s: o.s})), {u: w.L, end: 1}, ...w.gates.flatMap(([p, q]) => [{u: p, gate: 1}, {u: q, gate: -1}])].sort((p, q) => p.u - q.u || (p.gate ? 1 : 0) - (q.gate ? 1 : 0));
  for (const m of marks) { const p = W.point(m.s ?? w.a + w.way * m.u); if (m.gate) out.push(z(p, m.gate > 0 ? h : top), z(p, m.gate > 0 ? top : h)); else if (!(m.end && w.gates.some(([a, b]) => m.u ? b > w.L - 1e-6 : a < 1e-6))) out.push(z(p, high(m.u) ? top : h)); }
  return slim(out);
}
export const slim = P => { const q = P.filter((p, i) => !i || dist(p, P[i - 1]) > .012); return q.filter((p, i) => { if (!i || i === q.length - 1) return true; const a = q[i - 1], b = q[i + 1], u = dist(a, p), v = dist(p, b); return [0, 1, 2].reduce((n, k) => n + (p[k] - a[k]) * (b[k] - p[k]), 0) / u / v < .99995; }); };
// A bend needs its length of pipe on both sides: where two corners stand too close, the pipe goes aslant past one of them.
const angle = (a, p, b) => { const u = dist(a, p), v = dist(p, b); return Math.acos(Math.max(-1, Math.min(1, [0, 1, 2].reduce((n, k) => n + (p[k] - a[k]) * (b[k] - p[k]), 0) / u / v))); };
export function ease(P, r) {
  P = slim(P); const needs = i => i && i < P.length - 1 ? r * Math.tan(Math.min(1.5, angle(P[i - 1], P[i], P[i + 1]) / 2)) : 0;
  for (let i = 0; i + 1 < P.length && P.length > 2;) { if (dist(P[i], P[i + 1]) > needs(i) + needs(i + 1) + .001) { i++; continue; } P.splice(!i ? 1 : i + 2 === P.length || needs(i) > needs(i + 1) ? i : i + 1, 1); P = slim(P); i = Math.max(0, i - 2); }
  return P;
}
// Where a pipe that leaves another at a bend of it sits on it: a little before the bend.
function before(P, p, back = .05) { const i = P.findIndex(q => dist(q, p) < .02); if (i < 1 || i === P.length - 1) return null; const a = P[i - 1], l = dist(a, P[i]), t = Math.min(back, l * .7) / l; return P[i].map((v, k) => r4(v + (a[k] - v) * t)); }
// The other went aslant past that corner: the place on it before it turns off.
function nearOn(P, p) {
  let best = null; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = dist(a, b), t = Math.max(0, Math.min(1, [0, 1, 2].reduce((n, k) => n + (p[k] - a[k]) * (b[k] - a[k]), 0) / l / l)), q = a.map((v, k) => v + (b[k] - v) * t), d = dist(p, q); if (!best || d < best.d - 1e-6) best = {d, i, t, l}; }
  const a = P[best.i - 1], b = P[best.i], t = Math.max(Math.min(.5, best.t), Math.min(best.t, 1 - .06 / best.l)); return a.map((v, k) => r4(v + (b[k] - v) * t));
}
const cost = w => w.L + 6 * w.gates.length;
// The best way to s from what is laid in this room already: from its end nearest that way, or from its side.
function branch(W, legs, s) {
  let best = null; for (const l of legs) {
    const u = W.mod(s - l.lo), on = u <= l.L, tries = on ? [{...W.go(s, s, 1), L: 0, stops: [], gates: []}] : [W.go(l.lo + l.L, s, 1), W.go(l.lo, s, -1)];
    for (const w of tries) if (!legs.some(o => o !== l && over(W, o, w))) { const c = on ? 0 : cost(w); if (!best || c < best.c) best = {c, w, id: l.id}; }
  }
  return best;
}
const over = (W, l, w) => { const lo = w.way > 0 ? w.a : w.b, d = W.mod(lo - l.lo); return w.L > .02 && (d < l.L - .02 || d + w.L > W.P + .02); };
// Where the way from p to q goes through the wall of R.
function cross(R, p, q) { let a = p, b = q; const A = inside(R.ring, a[0], a[1]); for (let n = 0; n < 24; n++) { const m = a.map((v, i) => (v + b[i]) / 2); if (inside(R.ring, m[0], m[1]) === A) a = m; else b = m; } return a; }
// Through a party wall between two rooms with fittings the pipe goes along the wall that the fittings
// back on, as near to `to` as the wall lets it: a row of closets has one straight pipe behind the pans.
function party(R, S, c, to, off) {
  const n = R.ring.length; let best = null;
  for (let i = 0; i < n; i++) {
    const a = R.ring[i], b = R.ring[(i + 1) % n], L = dist(a, b), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], t = (c[0] - a[0]) * u[0] + (c[1] - a[1]) * u[1], far = Math.abs((c[0] - a[0]) * u[1] - (c[1] - a[1]) * u[0]); if (far > .15 || t < -.05 || t > L + .05) continue;
    const spot = s => [a[0] + u[0] * s, a[1] + u[1] * s], both = s => { const [x, y] = spot(s), o = off + .02; return [R, S].every(Q => [1, -1].some(k => inside(Q.ring, x - u[1] * o * k, y + u[0] * o * k) && [-1, 1].every(e => inside(Q.ring, x - u[1] * o * k + u[0] * (off - .004) * e, y + u[0] * o * k + u[1] * (off - .004) * e)))); };
    const want = (to[0] - a[0]) * u[0] + (to[1] - a[1]) * u[1], tries = [off, L - off]; for (let s = off; s < L - off; s += .02) tries.push(s);
    for (const s of tries) { const d = Math.abs(s - want); if ((!best || d < best.d - 1e-6) && both(s)) best = {d, p: spot(s)}; }
  }
  return best ? [best.p[0], best.p[1], c[2]] : c;
}

// The holes in the decks go with the pipe that was moved. One in a bulkhead does not: such a run stays where it was.
function holes(e) {
  const crossed = passes(work(e)).filter(c => /^deck/.test(c.name) && !c.open), asked = [].concat(e.through ?? []), like = asked.find(h => /^deck/.test(nameOf(h.what))); if (!like && !crossed.length) return;
  const out = asked.filter(h => !/^deck/.test(nameOf(h.what))); if (like) for (const c of crossed) out.push({...(asked.find(h => nameOf(h.what) === c.name) ?? like), what: c.name, at: c.p.map(r4)}); if (out.length) e.through = out; else delete e.through;
}

// Pipes that stand upright in the rooms and stay: risers and vents. What goes along a wall is set round them.
let posts = null; const upright = () => posts ??= entries().filter(e => e.path && !target(e.id) && typeof e.size === 'number' && e.size < .13 && (!/^waste\//.test(e.id) || /^waste\/vent/.test(e.id))).flatMap(e => e.path.slice(1).map((p, i) => [e.path[i], p]).filter(([a, b]) => Math.hypot(a[0] - b[0], a[1] - b[1]) < .02 && Math.abs(a[2] - b[2]) > .1).map(([a, b]) => ({id: e.id, x: a[0], y: a[1], lo: Math.min(a[2], b[2]), hi: Math.max(a[2], b[2]), r: e.size / 2})));
function round_(P, r, own, roomAt) {
  const out = [P[0]];
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], l = dist(a, b), R = Math.abs(a[2] - b[2]) < .04 && l > .4 && roomAt(a.map((v, k) => (v + b[k]) / 2));
    if (R) {
      const e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-e[1], e[0]], z = (a[2] + b[2]) / 2, near = upright().filter(o => o.id !== own && z > o.lo - r - .01 && z < o.hi + r + .01).map(o => ({o, t: (o.x - a[0]) * e[0] + (o.y - a[1]) * e[1], d: (o.x - a[0]) * n[0] + (o.y - a[1]) * n[1]})).filter(h => Math.abs(h.d) < .4 && h.t > 0 && h.t < l), hit = near.filter(h => Math.abs(h.d) < h.o.r + r + .014).sort((p, q) => p.t - q.t), sets = [];
      for (const h of hit) if (sets.length && h.t - sets.at(-1).at(-1).t < .34) sets.at(-1).push(h); else sets.push([h]);
      for (const s of sets) {
        const t0 = s[0].t, t1 = s.at(-1).t, m = [a[0] + e[0] * (t0 + t1) / 2, a[1] + e[1] * (t0 + t1) / 2], k = inside(R.ring, m[0] + n[0] * .24, m[1] + n[1] * .24) ? 1 : -1, gap = .035; let off = Math.max(...s.map(h => h.o.r + r + .018 + k * h.d));
        for (const h of near.filter(h => h.t > t0 - .1 && h.t < t1 + .1).sort((p, q) => k * (p.d - q.d))) if (Math.abs(k * h.d - off) < h.o.r + r + .014) off = k * h.d + h.o.r + r + .018; // where it goes to, it clears the next one too
        if (off < .012 || off > .32 || t0 - gap - off < .02 || t1 + gap + off > l - .02) continue;
        const at = (t, w) => [r4(a[0] + e[0] * t + n[0] * w * k), r4(a[1] + e[1] * t + n[1] * w * k), r4(a[2] + (b[2] - a[2]) * t / l)]; out.push(at(t0 - gap - off, 0), at(t0 - gap, off), at(t1 + gap, off), at(t1 + gap + off, 0));
      }
    }
    out.push(b);
  }
  return out;
}

// `leave`: rooms whose pipes stay as they were, and wastes, by their id. Before that a waste has
// other ways to try: `<waste>~1` to `~3` goes across square, or to a later corner.
const toLine = (p, P) => { let m = 9; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], d = b.map((v, k) => v - a[k]), l = d.reduce((n, v) => n + v * v, 0), t = l ? Math.max(0, Math.min(1, d.reduce((n, v, k) => n + v * (p[k] - a[k]), 0) / l)) : 0; m = Math.min(m, dist(p, a.map((v, k) => v + d[k] * t))); } return m; };
const close = (R, p) => { const f = R.floor(p[0]); return p[2] > f - .6 && p[2] < f + 3 && [[0, 0], [.2, 0], [-.2, 0], [0, .2], [0, -.2]].some(([x, y]) => inside(R.ring, p[0] + x, p[1] + y)); };
const KEPT = ['path', 'from', 'through', 'laid', 'joints', 'at', 'fitting'], keep = e => { e.was ??= structuredClone(Object.fromEntries(KEPT.filter(k => e[k] !== undefined).map(k => [k, e[k]]))); };
// The runs of the wastes: some stand among the things, `waste/tap/<fitting>`, with their trap beside them.
const drains = waste => [...waste.runs, ...waste.things.filter(e => e.path)], fittingOf = w => { const f = one(w.from) ?? '', t = /^waste\/tap\/(.+)\/trap$/.exec(f)?.[1]; return t ? w.id === 'waste/tap/' + t ? t : null : w.id === `waste/${f.replaceAll('/', '.')}` ? f : null; };
// What the lists of the others take from a run of these, or bring to one: such a run keeps the end they know.
let known = null; const others = () => known ??= new Set(entries().filter(e => e.by !== 'plumbing-fresh' && e.by !== 'plumbing-waste').flatMap(e => [e.from, e.to].flatMap(v => [].concat(v ?? []))));
export function lay(fresh, waste, leave = new Set(), say = () => {}) {
  for (const e of [...fresh, ...waste.runs, ...waste.things]) if (e.was && ['path', 'joints', 'at'].some(k => e.was[k])) { for (const k of KEPT) if (e.was[k] !== undefined) e[k] = e.was[k]; else delete e[k]; delete e.was; delete e.tap; }
  const E = new Map(fresh.map(e => [e.id, e])), sites = new Map(), wants = new Map(), told = {laid: 0, over: 0, stubs: 0, wastes: 0, taps: 0, kept: []};
  for (const i of all()) if (wet(i)) { const t = site(i, i.d); if (leave.has(t.R.id)) continue; sites.set(i.id, {i, t, J: jointsAt(t, i)}); wants.set(t.R.id, t.R); }
  const roomAt = p => { for (const R of wants.values()) { const f = R.floor(p[0]); if (p[2] > f - .05 && p[2] < f + 1.5 && inside(R.ring, p[0], p[1])) return R; } return null; };
  const rounds = new Map(), roundOf = (R, k) => { const key = R.id + k; if (!rounds.has(key)) rounds.set(key, round(R, OFF + (R.d === 'boat' ? .036 : 0), LANE[k])); return rounds.get(key); };
  const net = new Map(), legsOf = (R, k) => net.get(R.id + k) ?? net.set(R.id + k, []).get(R.id + k);
  // In the order of the tree: what a run comes from is laid before it.
  const order = [], seen = new Set(), visit = e => { if (seen.has(e.id)) return; seen.add(e.id); const f = E.get(one(e.from)); if (f?.path) visit(f); order.push(e); }; fresh.filter(e => e.path).forEach(visit);
  const ends = new Set(), gone = new Map(), real = id => { while (gone.has(id)) id = gone.get(id); return id; };
  for (const e of order) {
    const k = keyOf(e.id), mine = target(e.id); if (!k || !mine) continue; // mains and risers stay
    const was = e.path, old = was.flatMap((p, i) => { if (!i) return [p]; const a = was[i - 1], n = Math.ceil(dist(a, p) / .1) || 1; return Array.from({length: n}, (_, m) => m === n - 1 ? p : a.map((v, q) => v + (p[q] - v) * (m + 1) / n)); });
    const s = sites.get(mine), J = s?.J[k], at = old.map(roomAt); let from = real(one(e.from)); if (!at.some(Boolean)) continue;
    if (!s && (at.at(-1) && E.get('fresh/tap/' + mine)?.joints || others().has(e.id))) continue; // no object stands there yet, or it is another trade's
    const up = E.get(from), fed = others().has(e.id) || up?.path && !target(up.id) && dist(up.path.at(-1), was[0]) < .02; // a main ends at this start: it stays
    const out = [], legs = [], through = (R, p, q, S) => { const c = cross(R, p, q); return S && J ? party(R, S, c, J, OFF + (R.d === 'boat' ? .036 : 0)) : c; }; let prev = null;
    for (let i = 0; i < old.length;) {
      const R = at[i]; if (!R) { out.push(old[i]); prev = old[i++]; continue; }
      let j = i; while (j + 1 < old.length && at[j + 1] === R) j++;
      const W = roundOf(R, k), first = !i, last = j === old.length - 1, own = last && J && s.t.R === R, b = own ? W.near(J).s : last ? W.near(old[j]).s : W.near(through(R, old[j], old[j + 1], at[j + 1])).s, laid = legsOf(R, k); let w;
      const got = laid.length && !(first && fed) ? branch(W, laid, b) : null;
      if (got) { w = got.w; from = got.id; out.length = legs.length = 0; } // the room has this water already: from there
      else {
        const a = first ? W.near(old[0]).s : W.near(through(R, prev, old[i], at[i - 1])).s; w = [W.go(a, b, 1), W.go(a, b, -1)].sort((p, q) => cost(p) - cost(q))[0];
        if (first) {
          const p = W.point(a), f = r4(R.floor(old[0][0]) + UP[W.lane]); out.push(old[0], [old[0][0], old[0][1], f]);
          // Three risers stand side by side: each pipe goes a hand's breadth along the wall in its own line before it turns into that of the wall, and so passes its neighbours.
          const run = Math.min(w.L, ...w.stops.map(o => o.u), ...w.gates.map(g => g[0])), side = [old[0][0] - p[0], old[0][1] - p[1]], q = W.point(a + w.way * .10); if (run > .27 && Math.hypot(...side) > .012 && Math.hypot(...side) < .24) { out.push([r4(q[0] + side[0]), r4(q[1] + side[1]), f]); const a2 = W.mod(a + w.way * .19); w = {...W.go(a2, b, w.way)}; } else out.push([r4(p[0]), r4(p[1]), f]);
        }
      }
      out.push(...walk(R, W, w)); told.over += w.gates.length; legs.push({R, k, id: e.id, lo: w.way > 0 ? w.a : w.b, L: w.L});
      if (own) { ends.add(e.id); if (J[2] > R.floor(J[0]) + UP[W.lane] + .1) out.push([r4(J[0]), r4(J[1]), r4(R.floor(J[0]) + UP[W.lane] + .06)]); out.push(J.map(r4)); }
      prev = old[j]; i = j + 1;
    }
    let path = round_(slim(out), (e.size ?? .034) / 2, from, roomAt); const F = E.get(from); let back = null, tee = path[0];
    if (path.length > 1 && F?.laid && F.path) { back = before(F.path, tee); if (!back && toLine(tee, F.path) > .008) { back = nearOn(F.path, tee); path.shift(); } if (back) path = [back, ...path]; } if (path.length > 1) path = ease(path, e.bend || .042);
    // A stub that only handed the water on: the next one starts where the stub did.
    if (path.length < 2) { told.stubs++; gone.set(e.id, from); continue; }
    for (const l of legs) legsOf(l.R, k).push(l);
    keep(e); e.path = path; holes(e); if (back) e.fitting = [back, tee].map(p => ({with: from, at: p, what: 'tee'})); /* the tee stands in the bend of the other */ e.from = Array.isArray(e.from) ? [from, ...e.from.slice(1)] : from; e.laid = 'sanitary'; told.laid++;
  }
  // What came from a stub comes from what the stub came from.
  for (const e of fresh) { if (gone.has(e.id)) { e.gone = 1; continue; } if (e.from) { const f = Array.isArray(e.from) ? e.from.map(real) : real(e.from); if (JSON.stringify(f) !== JSON.stringify(e.from)) { keep(e); e.from = f; } } }
  for (const [id, {J}] of sites) { const e = E.get('fresh/tap/' + id); if (!e?.joints) continue; keep(e); for (const [s, k] of Object.entries(KEY)) { const run = `${s}/to/${id}`; if (!e.joints[k] || !J[k]) continue; if (ends.has(run)) { e.joints[k] = J[k].map(r4); E.get(run).tap = true; told.taps++; } else told.kept.push(run); } e.at = Object.values(e.joints)[0]; }
  // A run that only handed the water on, and that nobody takes it from any more at its end, stops at the last branch, or goes.
  const taken = new Map(); for (const e of fresh) if (!e.gone) for (const f of [].concat(e.from ?? [])) (taken.get(f) ?? taken.set(f, []).get(f)).push(e);
  for (const e of [...order].reverse()) {
    if (e.gone || ends.has(e.id) || e.to || others().has(e.id)) continue;
    if (e.laid !== 'sanitary') { if (target(e.id) && order.some(c => one(c.was?.from ?? c.from) === e.id) && !(taken.get(e.id) ?? []).some(c => !c.gone)) { e.gone = 1; told.stubs++; } continue; } // not moved, but the one it served is
    const by = (taken.get(e.id) ?? []).filter(c => !c.gone), pts = by.flatMap(c => c.path ? [c.path[0]] : Object.values(c.joints ?? {})).filter(p => toLine(p, e.path) < .02); if (pts.some(p => dist(p, e.path.at(-1)) < .011)) continue;
    if (!by.length) { e.gone = 1; told.stubs++; continue; }
    // The last branch along the run, and the run cut off there.
    let best = null; for (const p of pts) for (let i = 1; i < e.path.length; i++) { const d = toLine(p, [e.path[i - 1], e.path[i]]); if (d < .02 && (!best || i > best.i || i === best.i && dist(e.path[i - 1], p) > dist(e.path[i - 1], best.p))) best = {i, p}; }
    if (best && dist(e.path[best.i - 1], best.p) > .02) { e.path = [...e.path.slice(0, best.i), best.p.map(r4)]; holes(e); }
  }
  for (let i = fresh.length; i--;) if (fresh[i].gone) fresh.splice(i, 1);
  // The wastes: out of the trap down through the deck, and close under it across to where they went down before.
  // A run that was not moved, on one that was, by a finger's breadth: its start goes with it.
  const seat = (f, p) => { const L = work(f).line; let q = null; for (let i = 1; i < L.length; i++) { const a = L[i - 1], d = L[i].map((v, n) => v - a[n]), l = d.reduce((n, v) => n + v * v, 0) || 1, t = Math.max(0, Math.min(1, d.reduce((n, v, m) => n + v * (p[m] - a[m]), 0) / l)), c = a.map((v, n) => v + d[n] * t); if (!q || dist(c, p) < dist(q, p)) q = c; } return q; };
  for (const e of fresh) { const f = E.get(one(e.from)); if (!e.path || e.laid === 'sanitary' || f?.laid !== 'sanitary') continue; const q = seat(f, e.path[0]), d = dist(q, e.path[0]); if (d > .006 && d < .04) { keep(e); e.path = [q.map(r4), ...e.path.slice(1)]; } }
  const moved = new Map();
  for (const w of drains(waste)) {
    const id = fittingOf(w), s = sites.get(id); if (leave.has(w.id + '!') || !s?.J.waste || !w.path) continue;
    // Across it falls as its kind must, and it goes across under the deck: to the first corner of the old way that lies low enough.
    const old = w.path, [x, y] = s.J.waste.map(r4), z = r4(floorAt(s.t, s.i)), fall = (w.fall ?? waste.groups[w.g]?.fall ?? 0) * 1.05; if (typeof fall !== 'number' || Math.hypot(x - old[0][0], y - old[0][1]) < .012) continue;
    const way = [3, 2, 1].find(n => leave.has(`${w.id}~${n}`)) ?? 0, turn = p => way === 1 ? [p[0], y] : way === 2 ? [x, p[1]] : null, long = p => { const c = turn(p); return c ? Math.hypot(x - c[0], y - c[1]) + Math.hypot(c[0] - p[0], c[1] - p[1]) : Math.hypot(x - p[0], y - p[1]); };
    const high = p => r4(p[2] + fall * long(p) + .001), k = old.findIndex((p, i) => i >= (way === 3 ? 2 : 1) && high(p) <= z - .16); if (k < 0) continue;
    const p = old[k], c = turn(p), over = c ? [[r4(c[0]), r4(c[1]), r4(p[2] + fall * Math.hypot(c[0] - p[0], c[1] - p[1]) + .0005)]] : [];
    keep(w); w.path = ease([[x, y, z], [x, y, high(p)], ...over, ...old.slice(k)], w.bend || .114); w.laid = 'sanitary'; told.wastes++; holes(w); moved.set(w.id, w);
    const f = waste.things.find(t => t.id === one(w.from)); if (f) { keep(f); f.at = w.path[0]; f.joints = {...f.joints, drain: w.path[0]}; }
  }
  // What ends on a waste that was moved, or starts there, a vent for one, is seated on it again: they met at a bend.
  for (let twice = 0; twice < 2; twice++) for (const e of drains(waste)) for (const [end, ids] of [[0, e.from], [e.path.length - 1, e.to]]) for (const id of [].concat(ids ?? [])) {
    const f = moved.get(id); if (!f) continue; const p = e.path[end], q = seat(f, p);
    if (dist(q, p) < .006 || dist(q, p) > .45) continue; keep(e); e.path = e.path.map((v, i) => i === end ? q.map(r4) : v); if (moved.has(e.id)) holes(e);
  }
  for (const f of waste.things) { const id = f.id.replace(/^waste\/tap\/(.+)\/trap$/, '$1'), e = E.get('fresh/tap/' + id); if (e?.at && f.joints?.tap && sites.has(id)) { keep(f); f.joints = {...f.joints, tap: e.at}; } }
  told.rooms = wants.size; say(told); return told;
}

if (process.argv[1] && import.meta.filename.toLowerCase() === process.argv[1].toLowerCase()) {
  const file = n => new URL(n, RUNS_AT); if (!process.env.FRESH_RUNS) { console.error('Set FRESH_RUNS to a copy of crew/runs'); process.exit(1); }
  const text = {F: readFileSync(file('plumbing-fresh.json'), 'utf8'), W: readFileSync(file('plumbing-waste.json'), 'utf8')}, rest = entries().filter(e => !['plumbing-fresh', 'plumbing-waste'].includes(e.by)), pair = c => `${c.a}|${c.b}`; let F, W;
  const had0 = new Set(resolve(entries()).faults), had = new Set(clashes(entries()).map(pair)), leave = new Set(), rooms = [...new Set(all().filter(wet).map(i => site(i, i.d).R))]; console.log('clashes before', had.size, 'rooms', rooms.length);
  const {through: ways} = await import('./doorways.mjs'), {crossings} = await import('./steel-cross.mjs'), at0 = new Map(entries().map(e => [e.id, JSON.stringify(e.path)])), door0 = new Set(ways(entries()).map(c => `${c.run}|${c.door}`)), steel0 = new Set();
  // LEAVE: the last line of an earlier laying, to go on from there.
  if (process.env.LEAVE) for (const id of JSON.parse(readFileSync(process.env.LEAVE, 'utf8').trim().split('\n').at(-1))) leave.add(id);
  // Room by room: where a pipe laid anew would lie in another run, or would no longer start on the one it comes from, that room keeps its old pipes.
  for (let turn = 1; turn < 25; turn++) {
    F = JSON.parse(text.F); W = JSON.parse(text.W); lay(F.entries, W, leave, turn === 1 ? console.log : undefined);
    const list = [...rest, ...plain('plumbing-fresh', F), ...plain('plumbing-waste', W)], bad = clashes(list).filter(c => !had.has(pair(c))).map(c => ({at: c.at, ids: [c.a, c.b]})), by = new Map(F.entries.map(e => [e.id, e]));
    if (process.env.WHY) for (const b of bad) console.log('clash', turn, b.ids.join(' | '), b.at?.map(v => v.toFixed(2)).join());
    // And what the ship's own check of all networks finds, and did not find before (tests/fresh-networks.test.js):
    // bends, falls, holes, joints, ends that meet nothing.
    const wBy = new Map(drains(W).map(e => [e.id, e])), known = new Set([...by.keys(), ...wBy.keys()]), first = JSON.parse(text.F).entries, was0 = id => first.filter(e => [].concat(e.from ?? []).includes(id)).map(e => e.id);
    for (const f of resolve(list).faults) {
      if (had0.has(f)) continue; const id = f.slice(0, f.indexOf(': ')), other = /^(?:from|to|needs) (.+?) is no joint/.exec(f.slice(id.length + 2))?.[1], ids = [id, other].filter(v => v && known.has(v)), e = by.get(id), p = e?.path?.at(-1) ?? e?.at ?? wBy.get(id)?.path?.[0] ?? [0, 0, -99];
      if (process.env.WHY) console.log(f.slice(0, 200)); const own = ids.some(v => target(v) || wBy.get(v)?.laid === 'sanitary'); bad.push({at: p, ids: own ? ids : [...ids, ...was0(id)], net: true});
    }
    // Steel and doorways, as runs-count.mjs counts them before a list may be put: only for what was changed here.
    const changed = list.filter(e => at0.has(e.id) && at0.get(e.id) !== JSON.stringify(e.path) || !at0.has(e.id)), sent = c => { if (process.env.WHY) console.log('steel or doorway', turn, c.run, c.steel ?? c.door); return {at: c.at, ids: [c.run]}; };
    bad.push(...ways(changed).filter(c => !door0.has(`${c.run}|${c.door}`)).map(sent), ...(await crossings(changed)).filter(c => !steel0.has(`${c.run}|${c.steel}`)).map(sent));
    // A waste gives way first, a small one before the soil pipe of a closet, then one room of the two.
    const wastes = wBy, more = new Set(), open = R => !leave.has(R.id), ofRun = id => rooms.filter(R => open(R) && (target(id) ?? id).includes(`/${R.id}/`));
    let todo = bad.map(b => {
      const laid = id => wastes.get(id)?.laid === 'sanitary', on = b.ids.flatMap(id => laid(id) || !wastes.has(id) ? [id] : [wastes.get(id).from, wastes.get(id).to].flatMap(v => [].concat(v ?? []))); // what was only seated anew: what it sits on
      const both_ = [...new Set(on)].filter(laid), thin = both_.filter(id => !/wc-\d+$/.test(id)), w = thin.length ? thin : both_; if (w.length) return w.map(id => id + (['~1', '~2', '~3'].find(t => !leave.has(id + t)) ?? '!'));
      const own = b.ids.flatMap(ofRun), near = rooms.filter(R => open(R) && close(R, b.at)), both = near.filter(R => own.includes(R)), l = (both.length ? both : near.length ? near : own).map(R => R.id); if (l.length) return l;
      // Its own room keeps its pipes already: then it was moved on its way through another.
      return rooms.filter(R => open(R) && b.ids.some(id => by.get(id)?.laid === 'sanitary' && by.get(id).was.path.some((p, i, P) => close(R, p) || i && close(R, p.map((v, n) => (v + P[i - 1][n]) / 2))))).map(R => R.id);
    }).filter(l => l.length);
    // What has the most faults gives way first; the faults it takes with it are gone.
    while (todo.length) { const n = new Map(); for (const l of todo) for (const id of new Set(l)) n.set(id, (n.get(id) ?? 0) + 1); const [id] = [...n].reduce((a, b) => b[1] > a[1] ? b : a); more.add(id); todo = todo.filter(l => !l.includes(id)); }
    const n = more.size; for (const id of more) leave.add(id);
    console.log(`turn ${turn}: ${bad.length} faults, ${n} rooms and wastes left as they were, ${rooms.filter(open).length} rooms laid`); if (!bad.length || !n) break;
  }
  console.log(JSON.stringify([...leave]));
  const put = (name, j, lists) => writeFileSync(file(name), '{\n' + Object.keys(j).map(k => `${JSON.stringify(k)}: ` + (lists.includes(k) ? '[\n' + j[k].map(e => JSON.stringify(e)).join(',\n') + '\n]' : JSON.stringify(j[k]))).join(',\n') + '\n}\n');
  put('plumbing-fresh.json', F, ['entries']); put('plumbing-waste.json', W, ['outlets', 'things', 'runs']);
}
