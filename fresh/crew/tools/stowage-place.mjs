// Gives every stack of the account its place on the floor: against walls and other
// stacks, clear of doors, ways, hatches, stairs, pillars, pipes and ducts, inside the
// frames of the ship's side. What finds no floor goes on top of another stack, if there
// is headroom. A stack without a place is an error: then the room was given too much.
//
//   node fresh/crew/tools/stowage-place.mjs            write crew/runs/stowage-places.json
//   node fresh/crew/tools/stowage-place.mjs <room>     draw the floor of a room in letters
//
// No stowage plan is known: where a stack stands in its room is invented, by this rule.
import {readFileSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {fileURLToPath} from 'node:url';
import {plan, roomOf, inside, deckZ, half, itemsIn, above} from '../../ship/plan.mjs';
import {pillarsOn} from '../../ship/steel.mjs';
import {beam} from '../../ship/section.mjs';
import {HOLDS, LADDERS, POSTS, WELL, ceilingOf} from '../../ship/rooms/machinery-holds.mjs';
import {listAt} from './stowage-account.mjs';
import {entries} from '../../ship/networks.mjs';

// Courses of a stack. One that was started goes down in steps from its full height.
export const tiers = s => s.started ? s.grid[2] : Math.ceil(s.n / (s.grid[0] * s.grid[1]));
const at = listAt, read = name => JSON.parse(readFileSync(at(name), 'utf8'));
export const C = .05, DUNNAGE = .05, SIDE = .34, WAY = .6;     // cell; battens under a stack, 2 in. as Barr has it between decks (p. 74); plate, frame and spar at the ship's side; breadth of a way
export const PLANKS = d => d === 'tankTop' || d === 'lowerOrlop' ? .03 : .004;
// Things of the plan that stay where they are; the rest was a sketch of goods and goes.
// The shelves of the potato store are taken for its bins: the sacks stand there.
export const STAYS = /table|desk|sort|strongbox|safe|stair|ladder|basin|sink|counter|chair|machine|cabinet|worktop|shelves/i, stays = i => STAYS.test(i.kind) && !/^e-potato/.test(i.parent ?? '');
// Pillars, ladders, ceilings and beams of the three fore holds: asked of rooms/machinery-holds.mjs, which draws them.
// In the square of the hatch there are no beams: there it may stand higher.
const headOf = (r, x, y, a, b) => { const q = HOLDS.find(q => q.ids.includes(r.id)), h = q?.hatch; return q ? ceilingOf(q) - .02 - (x - a > h.a + .05 && x + a < h.b - .05 && y - b > h.lo + .05 && y + b < h.hi - .05 ? 0 : WELL.deep) : null; };
const footOf = (k, grid) => [grid[0] * k.size[0], grid[1] * k.size[1], grid[2] * k.size[2]];

// Boxes in the way: [x0, y0, x1, y1, z0, z1].
let pipes = null;
function inTheWay(r) {
  const [x0, y0, x1, y1] = r.box, out = [], add = (a, b, c, d, z0 = -99, z1 = 99, what) => out.push({b: [a, b, c, d], z: [z0, z1], what});
  for (const p of pillarsOn(r.d, x0, x1)) if (p.y > y0 - .3 && p.y < y1 + .3) add(p.x - .13, p.y - .13, p.x + .13, p.y + .13, undefined, undefined, 'pillar');
  if (r.d === 'tankTop') for (const {key, b} of HOLDS) { const l = LADDERS[key]; for (const [x, y] of POSTS[key]) add(x - .22, y - .22, x + .22, y + .22, undefined, undefined, 'pillar'); add(b - .75, l - .35, b, l + .35, undefined, undefined, 'ladder'); }
  for (const c of plan.cuts) if (c.deck === r.d && c.a < x1 && c.b > x0 && c.lo < y1 && c.hi > y0) add(c.a - .05, c.lo - .05, c.b + .05, c.hi + .05, undefined, undefined, c.kind);
  for (const i of itemsIn(r.id)) if (stays({...i, parent: r.id})) { const c = Math.abs(Math.cos(i.angle)), s = Math.abs(Math.sin(i.angle)), a = (i.length * c + i.breadth * s) / 2, b = (i.length * s + i.breadth * c) / 2; add(i.x - a - .05, i.y - b - .05, i.x + a + .05, i.y + b + .05, undefined, undefined, i.kind); }
  pipes ??= entries().filter(e => e.path).map(e => { const [w, h] = Array.isArray(e.size) ? [e.size[0], e.size[1] ?? e.size[0]] : [e.d ?? e.w ?? .03, e.d ?? e.h ?? .03]; return {id: e.id, path: e.path, r: Math.max(w, h) / 2 + .03}; });
  const f = r.floor((x0 + x1) / 2);
  for (const e of pipes) for (let i = 1; i < e.path.length; i++) {
    const p = e.path[i - 1], q = e.path[i], lo = [0, 1, 2].map(k => Math.min(p[k], q[k]) - e.r), hi = [0, 1, 2].map(k => Math.max(p[k], q[k]) + e.r);
    if (lo[0] > x1 || hi[0] < x0 || lo[1] > y1 || hi[1] < y0 || lo[2] > f + r.height || hi[2] < f + .02) continue;
    const n = Math.max(1, Math.ceil(Math.hypot(...p.map((v, k) => q[k] - v)) / .25)); // a slanting leg is taken in short lengths
    for (let j = 0; j < n; j++) { const a = p.map((v, k) => v + (q[k] - v) * j / n), b = p.map((v, k) => v + (q[k] - v) * (j + 1) / n); add(Math.min(a[0], b[0]) - e.r, Math.min(a[1], b[1]) - e.r, Math.max(a[0], b[0]) + e.r, Math.max(a[1], b[1]) + e.r, Math.min(a[2], b[2]) - e.r, Math.max(a[2], b[2]) + e.r, e.id); }
  }
  return out;
}

export function floorPlan(id) {
  const r = roomOf(id), [x0, y0, x1, y1] = r.box, W = Math.ceil((x1 - x0) / C), H = Math.ceil((y1 - y0) / C), at = (i, j) => [x0 + (i + .5) * C, y0 + (j + .5) * C], free = new Uint8Array(W * H), way = new Uint8Array(W * H);
  const hold = ['tankTop', 'lowerOrlop', 'orlop'].includes(r.d), ways = inTheWay(r), low = ways.filter(o => o.what && !/^(pillar)$/.test(o.what));
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const [x, y] = at(i, j); if (!inside(r.ring, x, y)) continue; const z = r.floor(x) + .1;
    if (Math.abs(y) > half(x, z) - SIDE - .02) continue;
    if (!inside(r.ring, x + .06, y) || !inside(r.ring, x - .06, y) || !inside(r.ring, x, y + .06) || !inside(r.ring, x, y - .06)) continue; // the wall and its stiffeners
    free[j * W + i] = 1;
  }
  const block = (b, map, v) => { for (let j = Math.max(0, Math.floor((b[1] - y0) / C)); j < Math.min(H, Math.ceil((b[3] - y0) / C)); j++) for (let i = Math.max(0, Math.floor((b[0] - x0) / C)); i < Math.min(W, Math.ceil((b[2] - x0) / C)); i++) map[j * W + i] = v; };
  const always = ways.filter(o => o.z[0] === -99); for (const o of always) block(o.b, free, 0);
  // Low pipes stand in the way from the floor up to a man's knee: nothing is put there.
  for (const o of ways) if (o.z[0] !== -99 && o.z[0] < r.floor((o.b[0] + o.b[2]) / 2) + .4) block(o.b, free, 0);
  // Doors: the way in, .8 deep; and a way from them to the farthest corner of the room.
  const doors = r.walls.flatMap(w => w.openings.filter(o => /door|open|arch/.test(o.type) || o.lo < .1).map(o => { const L = w.length, e = [(w.q[0] - w.p[0]) / L, (w.q[1] - w.p[1]) / L], m = (o.a + o.b) / 2, p = [w.p[0] + e[0] * m, w.p[1] + e[1] * m]; let n = [-e[1], e[0]]; if (!inside(r.ring, p[0] + n[0] * .3, p[1] + n[1] * .3)) n = [e[1], -e[0]]; return {p, n, e, wide: o.b - o.a}; }));
  const starts = [];
  for (const d of doors) { const q = [d.p[0] + d.n[0] * .4, d.p[1] + d.n[1] * .4], h = d.wide / 2; block([q[0] - Math.abs(d.e[0]) * h - Math.abs(d.n[0]) * .42, q[1] - Math.abs(d.e[1]) * h - Math.abs(d.n[1]) * .42, q[0] + Math.abs(d.e[0]) * h + Math.abs(d.n[0]) * .42, q[1] + Math.abs(d.e[1]) * h + Math.abs(d.n[1]) * .42], way, 1); starts.push([d.p[0] + d.n[0] * .45, d.p[1] + d.n[1] * .45]); }
  // Where a hatch, stair or lift comes down or goes on, one has to get to it. A hold without
  // doors is entered by the hatch over it.
  for (const c of plan.cuts) if ((c.deck === r.d || c.deck === above(r.d)) && /cargo|stairs|lift/.test(c.kind)) { const m = [(c.a + c.b) / 2, (c.lo + c.hi) / 2]; if (!inside(r.ring, ...m)) continue; if (c.kind === 'cargo') { starts.push(m); if (c.deck !== r.d) block([m[0] - .8, m[1] - .8, m[0] + .8, m[1] + .8], way, 1); } else { starts.push([c.a - .4, m[1]], [c.b + .4, m[1]]); block([c.a - .75, c.lo, c.b + .75, c.hi], way, 1); } }
  const inn = starts.filter(p => inside(r.ring, ...p)); if (!inn.length) inn.push([x0 + .5, r.mid?.[1] ?? (y0 + y1) / 2]);
  // Cheapest way with few turns, .7 broad, from the first entrance to all others and to the
  // farthest place. Cells next to a wall cost more.
  const k = Math.round(WAY / 2 / C), ok = (i, j) => { for (const [a, b] of [[0, 0], [-k, 0], [k, 0], [0, -k], [0, k]]) { const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= W || q >= H || !free[q * W + p] && !way[q * W + p]) return false; } return true; };
  const cell = ([x, y]) => [Math.min(W - 1, Math.max(0, Math.floor((x - x0) / C))), Math.min(H - 1, Math.max(0, Math.floor((y - y0) / C)))];
  const search = (from, used) => { // `used`: a way that is there already costs next to nothing
    const D = new Float32Array(W * H * 2).fill(1e9), P = new Int32Array(W * H * 2).fill(-1), Q = [[], []]; let now = 0; const [a, b] = cell(from), s = b * W + a; D[s * 2] = D[s * 2 + 1] = 0; let list = [[0, s * 2], [0, s * 2 + 1]]; void Q; void now;
    const buckets = new Map([[0, list]]); let top = 0, most = 0;
    for (; top <= most; top++) for (const l = buckets.get(top) ?? []; l.length;) {
      const [d, n] = l.pop(); if (d > D[n]) continue; const c = n >> 1, dir = n & 1, i = c % W, j = (c - i) / W;
      for (const [di, dj, e] of [[1, 0, 0], [-1, 0, 0], [0, 1, 1], [0, -1, 1]]) { const p = i + di, q = j + dj; if (p < 0 || q < 0 || p >= W || q >= H || !ok(p, q)) continue; const w = d + (used && way[q * W + p] ? 1 : 6) + (e !== dir ? 40 : 0), t = (q * W + p) * 2 + e; if (w < D[t]) { D[t] = w; P[t] = n; (buckets.get(w) ?? buckets.set(w, []).get(w)).push([w, t]); most = Math.max(most, w); } }
    }
    return {D, P};
  };
  let {D, P} = search(inn[0]); const lay = t => { for (let n = t; n >= 0; n = P[n]) { const c = n >> 1, i = c % W, j = (c - i) / W; block([x0 + (i - k) * C, y0 + (j - k) * C, x0 + (i + k + 1) * C, y0 + (j + k + 1) * C], way, 1); } };
  for (const p of inn.slice(1)) { const [i, j] = cell(p), n = (j * W + i) * 2; const t = D[n] < D[n + 1] ? n : n + 1; if (D[t] < 1e9) { lay(t); ({D, P} = search(inn[0], true)); } }
  // One entrance only: a way on to the far end, as far as an arm from it.
  let far = -1; for (let n = 0; n < D.length; n++) if (D[n] < 1e9 && (far < 0 || D[n] > D[far])) far = n; if (far >= 0 && inn.length === 1 && !hold && r.area > 16 /* a small store is filled up to its door */) { let n = far; for (let q = 0; q < 16 && P[n] >= 0; q++) n = P[n]; lay(n); }
  return {r, W, H, x0, y0, free, way, block, over: ways.filter(o => o.z[0] !== -99), hold, low, doors, starts: inn};
}

export function placeRoom(id, stacks, kinds) {
  const F = floorPlan(id), {r, W, H, x0, y0, free, way} = F, busy = new Uint8Array(W * H); for (let n = 0; n < busy.length; n++) busy[n] = free[n] && !way[n] ? 0 : 1;
  const S = new Int32Array((W + 1) * (H + 1)), sum = () => { for (let j = 0; j < H; j++) { let a = 0; for (let i = 0; i < W; i++) { a += busy[j * W + i]; S[(j + 1) * (W + 1) + i + 1] = S[j * (W + 1) + i + 1] + a; } } }, area = (a, b, c, d) => { a = Math.max(0, a); b = Math.max(0, b); c = Math.min(W, c); d = Math.min(H, d); return S[d * (W + 1) + c] - S[b * (W + 1) + c] - S[d * (W + 1) + a] + S[b * (W + 1) + a]; };
  sum(); const placed = [], left = [];
  // Heavy and tall kinds first; stacks of one kind stay together.
  const kg = s => kinds[s.pack].density, big = s => kinds[s.pack].size[0] > 2.5 ? 1 : 0, order = [...stacks].sort((a, b) => big(b) - big(a) || kg(b) - kg(a) || (a.id < b.id ? -1 : 1));
  const clear = (x, y, a, b, z, h) => { // under pipes, inside the side of the ship, under the beams
    const head = headOf(r, x, y, a, b) ?? r.floor(x) + r.height - (r.d === 'tankTop' ? .34 : beam(r.d, x) + .01); if (z + h > head) return false;
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) for (const t of [0, .5, 1]) if (Math.abs(y + v * b) > half(x + u * a, z + h * t) - SIDE) return false;
    for (const o of F.over) if (o.b[0] < x + a && o.b[2] > x - a && o.b[1] < y + b && o.b[3] > y - b && o.z[0] < z + h && o.z[1] > z) return false;
    return true;
  };
  for (const s of order) {
    const k = kinds[s.pack], [l, b, h] = footOf(k, s.grid); let best = null; const high = tiers(s) * k.size[2];
    // A rack stands where the plan has it, its back to the wall.
    const rack = k.form === 'bin' && itemsIn(id).filter(i => i.kind === 'bottles')[placed.filter(p => /\/WB\//.test(p.id)).length];
    // Frames of the side in its way: as far into the room as they need.
    if (rack) {
      const w = Math.ceil(l / C - .2), d = Math.ceil(b / C - .2), to = Math.sign(r.mid[1] - rack.y); let i, j, y = rack.y; for (; Math.abs(y - rack.y) < .6; y += to * C) { i = Math.max(0, Math.round((rack.x - l / 2 - x0) / C)); j = Math.max(0, Math.round((y - b / 2 - y0) / C)); let hit = 0; for (let q = j; q < j + d; q++) for (let p = i; p < i + w; p++) hit += busy[q * W + p]; if (!hit) break; }
      best = {i, j, w, d, x: rack.x, y, z: r.floor(rack.x) + PLANKS(r.d) + DUNNAGE, turn: rack.angle, fx: l, fy: b}; }
    else
    for (const turned of [0, 1]) {
      const [fx, fy] = turned ? [b, l] : [l, b], w = Math.ceil(fx / C - .2), d = Math.ceil(fy / C - .2); if (w > W || d > H) continue;
      for (let j = 0; j + d <= H; j++) for (let i = 0; i + w <= W; i++) {
        if (area(i, j, i + w, j + d)) continue;
        // How much of its edge touches something: a tight corner is best.
        const touch = area(i - 1, j, i, j + d) + area(i + w, j, i + w + 1, j + d) + area(i, j - 1, i + w, j) + area(i, j + d, i + w, j + d + 1) + (i ? 0 : d) + (j ? 0 : w) + (i + w < W ? 0 : d) + (j + d < H ? 0 : w), score = touch / (2 * (w + d)) - i * 1e-5 - j * 1e-6;
        if (best && score <= best.score) continue; const x = x0 + (i + w / 2) * C, y = y0 + (j + d / 2) * C, z = Math.max(r.floor(x - fx / 2), r.floor(x + fx / 2)) + PLANKS(r.d) + (k.form === 'meat' ? .03 : DUNNAGE);
        if (!clear(x, y, fx / 2, fy / 2, z, high)) continue; best = {score, i, j, w, d, x, y, z, turn: turned ? Math.PI / 2 : 0, fx, fy};
      }
    }
    void h; if (!best) { left.push(s); continue; }
    for (let j = best.j; j < best.j + best.d; j++) busy.fill(1, j * W + best.i, j * W + best.i + best.w); sum();
    placed.push({id: s.id, x: best.x, y: best.y, z: best.z, turn: best.turn, high, fx: best.fx, fy: best.fy, level: 0, kg: kg(s), ...((s.started || /bin|opensack/.test(k.form)) && {topped: true})});
  }
  // The rest on top of the first tier. A stack broader than the one below it hangs over, and was never asked
  // whether a wall stands there: nine did reach through one (owner's note 144).
  const WALL = .06, within = (x, y, a, b) => { a += WALL; b += WALL; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([u, v]) => inside(r.ring, x + u * a, y + v * b)) && !r.ring.some(([p, q]) => Math.abs(p - x) < a && Math.abs(q - y) < b); };
  // One that would touch the wall stands off it, as far as nothing beside it is in the way.
  const off = (q, high) => { const {p, fx, fy} = q, z = p.z + p.high + DUNNAGE, ok = (x, y) => within(x, y, fx / 2, fy / 2) && clear(x, y, fx / 2, fy / 2, z, high); if (ok(p.x, p.y)) return [p.x, p.y];
    for (const d of [.05, .1, .15, .2, .25]) for (const [u, v] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const x = p.x + u * d, y = p.y + v * d; if (ok(x, y) && !placed.some(o => o !== p && o.z < z + high && o.z + o.high > z && Math.abs(o.x - x) < (o.fx + fx) / 2 && Math.abs(o.y - y) < (o.fy + fy) / 2)) return [x, y]; } return null; }, twice = [];
  for (const s of [...left]) {
    const k = kinds[s.pack], [l, b] = footOf(k, s.grid), high = tiers(s) * k.size[2]; if (/meat|beams|carcase/.test(k.form)) continue;
    const under = placed.filter(p => !p.topped && !/\/(BQ|MU|SD|A)\//.test(p.id)).map(p => { const t = [[l, b, 0], [b, l, 1]].map(([fx, fy, q]) => ({fx, fy, q, over: Math.max(fx - p.fx, fy - p.fy)})).sort((a, b) => a.over - b.over)[0]; return {p, ...t}; }).filter(q => q.over < .32 /* .16 m over each edge */ && (q.at = off(q, high))).sort((a, b) => a.p.level - b.p.level || a.over - b.over)[0];
    if (!under) { twice.push(s); continue; } lay(s, under, high);
  }
  // What is broader still lies on two of one height, side by side.
  for (const s of twice) {
    const k = kinds[s.pack], [l, b] = footOf(k, s.grid), high = tiers(s) * k.size[2], on = (o, x, y, fx, fy) => (o.fx + fx) / 2 - Math.abs(o.x - x) > .1 && (o.fy + fy) / 2 - Math.abs(o.y - y) > .1;
    for (const p of placed.filter(p => !p.topped && p.level < 2 && !/\/(BQ|MU|SD|A)\//.test(p.id))) { let done = false;
      for (const [fx, fy, q] of [[l, b, 0], [b, l, 1]]) { const over = Math.max(fx - p.fx, fy - p.fy), at = over < .5 && off({p, fx, fy}, high), o = at && placed.find(o => o !== p && !o.topped && Math.abs(o.z + o.high - p.z - p.high) < .02 && on(o, ...at, fx, fy)); if (o) { o.topped = true; lay(s, {p, fx, fy, q, at}, high); done = true; break; } } if (done) break; }
  }
  return {placed, left, F, busy};
  function lay(s, under, high) {
    const {p, fx, fy, q} = under; p.topped = true; left.splice(left.indexOf(s), 1);
    placed.push({id: s.id, x: under.at[0], y: under.at[1], z: p.z + p.high + DUNNAGE, turn: q ? Math.PI / 2 : 0, high, fx, fy, level: p.level + 1, on: p.id});
  }
}

export function places(account = read('stowage.json')) {
  const kinds = Object.fromEntries(account.kinds.map(k => [k.id, k])), by = new Map(); for (const s of account.stacks) if (s.verdict === 'drawn') (by.get(s.room) ?? by.set(s.room, []).get(s.room)).push(s);
  const all = [], short = []; for (const [id, list] of by) { const q = placeRoom(id, list, kinds); all.push(...q.placed); if (q.left.length) short.push({room: id, stacks: list.length, left: q.left.length, packages: q.left.reduce((n, s) => n + s.n, 0)}); }
  return {all, short};
}

if (import.meta.filename === process.argv[1]) {
  const id = process.argv[2], account = read('stowage.json');
  if (id) {
    const kinds = Object.fromEntries(account.kinds.map(k => [k.id, k])), {placed, left, F} = placeRoom(id, account.stacks.filter(s => s.room === id && s.verdict === 'drawn'), kinds), n = 4, rows = [];
    for (let j = F.H - 1; j >= 0; j -= n) { let t = ''; for (let i = 0; i < F.W; i += 2) { const x = F.x0 + (i + 1) * C, y = F.y0 + (j - 1) * C, s = placed.find(p => !p.level && Math.abs(x - p.x) < p.fx / 2 && Math.abs(y - p.y) < p.fy / 2), c = j * F.W + i; t += s ? (placed.some(q => q.on === s.id) ? s.id.split('/')[1][0].toUpperCase() : s.id.split('/')[1][0].toLowerCase()) : F.way[c] ? '.' : F.free[c] ? ' ' : '#'; } rows.push(t); }
    console.log(rows.join('\n')); console.log(`${id}: ${placed.length} placed, ${placed.filter(p => p.level).length} of them on another, ${left.length} without a place: ${left.map(s => s.id).join(' ')}`);
  } else {
    const t = Date.now(), {all, short} = places(account), r3 = v => Math.round(v * 1000) / 1000;
    console.table(short); console.log(`${all.length} stacks have a place, ${Date.now() - t} ms`);
    if (short.length) { console.log('Nothing written: a room was given more than stands in it.'); process.exitCode = 1; }
    else writeFileSync(at('stowage-places.json'),'{\n' + all.sort((a, b) => a.id < b.id ? -1 : 1).map(p => ` "${p.id}": ${JSON.stringify([r3(p.x), r3(p.y), r3(p.z), r3(p.turn), p.level, ...(p.on ? [p.on] : [])])}`).join(',\n') + '\n}\n');
  }
}
