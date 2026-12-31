// The water pipes in sight in the bathrooms, closets and washplaces: from the wall or the deck where each
// comes in, along the walls, to the joint of the fitting. No course is typed here: every line is that of
// its run in crew/runs/plumbing-fresh.json, laid to the fittings by crew/tools/runs-sanitary.mjs
// and, where its rule finds no room, runs-sanitary-lead.mjs (`laid: "sanitary"`). Most wastes go from the
// object's own trap straight down through the deck and are not in sight in the room; where steel or
// another pipe lies right under the trap, they turn above the deck first, and that turn is drawn. What else stands here: fittings of the lists that the plan has no symbol for.
import {place, sub, unit, len} from '../core.mjs';
import {inside} from '../plan.mjs';
import {listOf} from '../networks.mjs';
import {work} from '../systems.mjs';
import {added, all, classOf, floorAt, sanitary, site, wet} from '../sanitary.mjs';

const target = id => /^(?:fresh|salt)\/(?:cold|hot)\/to\/(.+)$/.exec(id)?.[1];
// The stretches of a line inside a room: [[points], begins in a wall, ends in a wall].
export function inRoom(R, line) {
  const on = p => { const f = R.floor(p[0]); return p[2] > f - .02 && p[2] < f + 2.6 && inside(R.ring, p[0], p[1]); }, mid = (p, q, t) => p.map((v, k) => v + (q[k] - v) * t), out = []; let cur = on(line[0]) ? [[line[0]], false] : null;
  for (let i = 1; i < line.length; i++) {
    const p = line[i - 1], q = line[i], n = Math.max(1, Math.ceil(len(sub(q, p)) / .05)); let was = on(p);
    for (let k = 1; k <= n; k++) { const now = on(mid(p, q, k / n)); if (now === was) continue; let a = (k - 1) / n, b = k / n; for (let m = 0; m < 16; m++) { const c = (a + b) / 2; if (on(mid(p, q, c)) === was) a = c; else b = c; } const e = mid(p, q, (a + b) / 2); if (now) cur = [[e], true]; else if (cur) { cur[0].push(e); out.push([cur[0], cur[1], true]); cur = null; } was = now; }
    if (cur) cur[0].push(q);
  }
  if (cur && cur[0].length > 1) out.push([cur[0], cur[1], false]);
  return out;
}
// A line cut close to one of its own points has a last length of a millimetre, and that one's direction is not the pipe's.
const tidy = L => L.filter((p, i) => !i || i === L.length - 1 || len(sub(p, L[0])) > .003 && len(sub(p, L.at(-1))) > .003);
// Of a bend of 15 degrees a step every other point is enough for a pipe as thick as a finger.
const thin = L => L.filter((p, i) => { if (!i || i === L.length - 1) return true; const a = len(sub(p, L[i - 1])), b = len(sub(L[i + 1], p)); return a > .03 || b > .03 || i % 2 === 0; });

// The nearest wall of a room to a point: how far its line is, and the way to it.
function wallAt(R, [x, y]) {
  let best = {d: 9}; R.ring.forEach((a, i) => { const b = R.ring[(i + 1) % R.ring.length], ex = b[0] - a[0], ey = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey))), dx = a[0] + ex * t - x, dy = a[1] + ey * t - y, d = Math.hypot(dx, dy); if (d < best.d) best = {d, n: [dx / d, dy / d]}; });
  return best;
}

const dist = (a, b) => len(sub(a, b)), off = (p, L) => { let d = 9; for (let i = 1; i < L.length; i++) { const v = sub(L[i], L[i - 1]), w = sub(p, L[i - 1]), k = Math.max(0, Math.min(1, (v[0] * w[0] + v[1] * w[1] + v[2] * w[2]) / (len(v) ** 2 || 1))); d = Math.min(d, dist(p, add2(L[i - 1], v, k))); } return d; };
const OVERHEAD = 1.98; // so high it may cross the room, under the beams
// What may be seen: a pipe that comes out of a wall or the deck, or off another that is seen, keeps to the
// walls, and ends in a tap, in a wall or where another takes the water on. The rest stays in the list alone:
// it has its old way across the floor still, or its end where the plan had a symbol.
export function inOrder(R, S) {
  const flat = L => L.every((p, i) => !i || Math.min(p[2], L[i - 1][2]) > R.floor(p[0]) + OVERHEAD || Math.abs(p[2] - L[i - 1][2]) > .05 || dist(p, L[i - 1]) < .5 || wallAt(R, [(p[0] + L[i - 1][0]) / 2, (p[1] + L[i - 1][1]) / 2]).d < .36); let left = S.filter(t => flat(t.line));
  for (let again = true; again;) {
    again = false;
    for (const t of left) {
      const rest = left.filter(o => o !== t); let bad = !t.a && !rest.some(o => off(t.line[0], o.line) < .03);
      if (!bad && !t.b && !t.tap) {
        const kids = rest.filter(o => !o.a && off(o.line[0], t.line) < .03).map(o => o.line[0]), end = t.line.at(-1); if (!kids.length) bad = true;
        else if (!kids.some(p => dist(p, end) < .03)) { // cut at the last that leaves it
          let best = null; for (const p of kids) for (let i = 1; i < t.line.length; i++) if (off(p, [t.line[i - 1], t.line[i]]) < .03 && (!best || i > best.i || i === best.i && dist(p, t.line[i - 1]) > dist(best.p, t.line[i - 1]))) best = {i, p};
          t.line = [...t.line.slice(0, best.i), best.p]; again = true; if (t.line.every(p => dist(p, best.p) < .03)) bad = true; // it leaves at the very start: nothing remains
        }
      }
      if (bad) { left = rest; again = true; break; }
    }
  }
  return left;
}

// The bodies of the fittings: how deep from the wall, how far to each side, how high. Many a riser of the lists
// was placed before the fittings were and goes down through a slab or a bath; that one is not shown, nor what
// hangs on it alone.
const BODY = {wash: [.54, .36, .85], wc: [.64, .19, .43], sink: [.5, .27, .6], stall: [.4, .3, 1.2], shower: [.8, .4, .2], bath: [1.7, .38, .6]};
export function through(t, kind, z, line) {
  const [deep, side, high] = BODY[kind] ?? [0, 0, 0], c = Math.cos(t.turn), s = Math.sin(t.turn); // a bath's origin lies at its tap end, and it runs along x as the depth of the others does
  return line.some((q, i) => { if (!i) return false; const p = line[i - 1], lo = Math.min(p[2], q[2]), hi = Math.max(p[2], q[2]), dx = q[0] - t.at[0], dy = q[1] - t.at[1], x = dx * c + dy * s, y = dy * c - dx * s;
    return hi - lo > .6 && Math.hypot(p[0] - q[0], p[1] - q[1]) < .05 && x > .01 && x < deep && Math.abs(y) < side && lo < z + high - .1 && hi > z + high + .1; });
}

// The rooms with pipes in sight: id -> {R, runs: [run]}. With the runs laid to the fittings go the risers they stand on.
export function pipesIn() {
  const list = listOf('plumbing-fresh'), laid = [...list.values()].filter(e => e.laid === 'sanitary' && e.path && target(e.id)), up = new Set(laid.flatMap(e => [].concat(e.from ?? [])).filter(id => list.get(id)?.path && !laid.includes(list.get(id)))), rooms = new Map(), runs = [...laid, ...[...up].map(id => list.get(id))];
  for (const i of all()) if (wet(i)) { const t = site(i, i.d), R = t.R; if (!rooms.has(R.id)) rooms.set(R.id, {R, id: i.id, runs: [], stand: []}); rooms.get(R.id).stand.push([t, i.kind, floorAt(t, i)]); }
  for (const e of runs) { const L = work(e).line, X = L.map(p => p[0]), Y = L.map(p => p[1]), box = [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)]; for (const o of rooms.values()) { o.box ??= [Math.min(...o.R.ring.map(p => p[0])), Math.max(...o.R.ring.map(p => p[0])), Math.min(...o.R.ring.map(p => p[1])), Math.max(...o.R.ring.map(p => p[1]))]; if (box[1] < o.box[0] || box[0] > o.box[1] || box[3] < o.box[2] || box[2] > o.box[3]) continue; for (const [line, a, b] of inRoom(o.R, L)) if (line.length > 1 && (e.tap || !o.stand.some(([t, kind, z]) => through(t, kind, z, line)))) o.runs.push({id: e.id, d: e.size, line, a, b, tap: !!e.tap}); } }
  for (const o of rooms.values()) o.runs = inOrder(o.R, o.runs);
  return [...rooms.values()].filter(o => o.runs.length);
}

// A waste with a beam right under its outlet turns above the deck, under the fitting, and goes down beside the
// beam (runs-sanitary-lead.mjs). That turn is in sight: the stretch above the deck.
export function turned() {
  const W = listOf('plumbing-waste'), out = [];
  for (const i of all()) if (wet(i)) { const e = [W.get(`waste/${i.id.replaceAll('/', '.')}`), W.get('waste/tap/' + i.id)].find(e => e?.led && e.path); if (!e) continue; const t = site(i, i.d), z = floorAt(t, i); if (e.path[0][2] < z + .01) continue; const [line, , wall] = inRoom(t.R, work(e).line)[0] ?? []; if (!line) continue;
    // It may run into a stack that stands in the same room: then that is in sight as well.
    const to = !wall && W.get(e.to), stack = to?.path ? inRoom(t.R, work(to).line).map(s => s[0]).find(l => l.length > 1 && off(line.at(-1), l) < .03) : null; out.push({i, t, z, e, line, ...(stack ? {stack, to} : {})}); }
  return out;
}

export default s => {
  for (const {i, t, z, e, line, stack, to} of turned()) s.part({id: `plumbing/waste/${i.id}`, name: 'Waste, turned above the deck', parent: 'deck/' + t.R.d, material: 'store/gloss-white~1', region: 'cabins-' + t.R.d, net: [e.id, ...(to ? [to.id] : [])], evidence: 'A beam stands under the outlet; no drawing of the wastes is known', status: 'inferred'}, g => {
    const L = thin(line), p = L[0], r = e.size / 2; g.mat('store/gloss-white~1'); g.tube(L, r, 8); g.tube([[p[0], p[1], z], [p[0], p[1], p[2] + r + .012]], r + .006, 10, {caps: true}); // the box the outlet comes down into
    if (stack) { const R = (to.size.d ?? to.size) / 2, q = L.at(-1), w = unit(sub(q, L.at(-2))); g.tube(thin(stack), R, 12); g.tube([add2(q, w, -R - .05), add2(q, w, -R - .02)], r + .014, 10, {caps: true}); }
    const f = L.at(-1); if (f[2] < z + .02) g.tube([[f[0], f[1], z - .002], [f[0], f[1], z + .008]], r + .024, 12, {caps: true});
  });
  for (const {R, id, runs} of pipesIn()) {
    const fine = classOf(id, R.id) === 'first' || /captain|private/.test(R.id), mat = fine ? 'store/nickel-plate' : 'store/gloss-white~1';
    s.part({id: `plumbing/${R.d}/${R.id}`, name: 'Water pipes of the room', parent: 'deck/' + R.d, material: mat, region: 'cabins-' + R.d, net: [...new Set(runs.map(r => r.id))], evidence: 'Harland and Wolff H1530, Olympic: plated pipes in sight at the fittings; no drawing of the pipes is known', status: 'inferred', note: 'Hot and cold, fresh and salt, are as the fittings want them; the way along the walls is inferred.'}, g => {
      for (const {d, line, a, b, tap} of runs) {
        const r = d / 2, L = thin(tidy(line)); if (L.length < 2 || len(sub(L.at(-1), L[0])) < .003) continue; g.mat(mat); g.tube(L, r, 8);
        // The union nut that holds it to the thinner leg of the tap, and closes its end.
        if (tap && !b) { const e = L.at(-1), w = unit(sub(e, L.at(-2))); if (w[2] > .7) g.at(place(e[0], e[1], e[2], 0), () => g.turn([[r, -.03], [r + .006, -.028], [r + .006, .006], [r, .012], [0, .012]], 6));
          else { g.tube([add2(e, w, -r - .022), add2(e, w, r + .002)], r + .004, 8, {caps: true}); g.tube([[e[0], e[1], e[2] - r - .004], [e[0], e[1], e[2] + r + .014]], r + .005, 8, {caps: true}); } } // from the side: an elbow, with the union on its upper mouth
        // A main that ends in the room, where a thinner one goes on from it, is closed with a blank flange.
        if (!tap && !b) { const e = L.at(-1), w = unit(sub(e, L.at(-2))); g.tube([add2(e, w, -.012), add2(e, w, .016)], r + .022, 14, {caps: true}); }
        // A plate where it goes through the wall or the deck: on the face, .05 from the line of the plan.
        for (const [p, q] of [...a ? [[L[0], L[1]]] : [], ...b ? [[L.at(-1), L.at(-2)]] : []]) { const w = unit(sub(q, p)), up = Math.abs(w[2]) > .7 ? (w[2] > 0 ? .021 : .004) : .049; /* a line is cut .02 under the floor */ g.tube([add2(p, w, up), add2(p, w, up + .006)], r + .016, 10, {caps: true}); }
        // Clips to the wall, not more than 1.2 apart, one at least on every length along it.
        for (let i = 1; i < L.length; i++) { const l = len(sub(L[i], L[i - 1])); if (l < .35) continue; const n = Math.ceil(l / 1.2); for (let k = 0; k < n; k++) { const p = add2(L[i - 1], unit(sub(L[i], L[i - 1])), l * (k + .5) / n), w = wallAt(R, p); if (w.d > .26 || w.d < .06) continue; const deep = w.d - .047, u = unit(sub(L[i], L[i - 1])), e = Math.abs(u[2]) > .7; g.at(place(p[0], p[1], p[2], Math.atan2(w.n[1], w.n[0])), () => { g.box([r * .6, e ? -r - .004 : -.009, e ? -.009 : -r - .004], [deep, e ? r + .004 : .009, e ? .009 : r + .004]); }); g.tube([add2(p, u, -.009), add2(p, u, .009)], r + .003, 8, {caps: true}); } }
      }
    });
  }
  // Those that stand in a room of their own, but not on the plan.
  for (const i of added()) s.part({id: `plumbing/fitting/${i.id}`, name: i.kind === 'bath' ? 'Bath' : 'Shower', parent: 'deck/' + i.d, material: i.kind === 'bath' ? 'store/porcelain' : 'store/nickel-plate', region: 'cabins-' + i.d, evidence: i.evidence, status: 'inferred', note: 'The plan names the room and draws no fitting in it.'}, g => { const t = site(i, i.d); sanitary(g, i, t.R.floor(i.x) + .004, i.d); });
};
const add2 = (p, w, k) => p.map((v, q) => v + w[q] * k);
export const views = {};
