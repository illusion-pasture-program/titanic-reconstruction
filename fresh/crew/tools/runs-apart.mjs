// Two rules by which runs that serve the same places keep out of each other. Called by
// runs-finish.mjs after the links, every time: a second call finds nothing to do.
//
//   stems(net)    Branches of one service that leave their main at one place and go the same
//                 way are one pipe as far as that. The stouter is the stem, or else the longer;
//                 the other leaves it by a tee where it turns away. What came off the part that
//                 is gone comes off the stem.
//   glands(net)   Every cable has a gland of its own in a box, board or pull box, beside the
//                 others in the order in which they lie in the tray. The lists brought all the
//                 cables of a box to one point.
//
// Both follow from the runs themselves and place nothing new: the ways stay `inferred`.
import {work} from '../../ship/systems.mjs';
import {bitsOf, depth, half} from './runs-clash.mjs';

const L = v => v == null || v === '' ? [] : Array.isArray(v) ? v : [v], sub = (a, b) => a.map((v, k) => v - b[k]), len = v => Math.hypot(...v), mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t), r4 = p => p.map(v => Math.round(v * 1e4) / 1e4), NEAR = .0105;
const onto = (line, p) => { let best = {off: Infinity}; for (let i = 1; i < line.length; i++) { const a = line[i - 1], d = sub(line[i], a), l = d.reduce((s, v) => s + v * v, 0) || 1, t = Math.max(0, Math.min(1, d.reduce((s, v, k) => s + v * (p[k] - a[k]), 0) / l)), q = mix(a, line[i], t), off = len(sub(p, q)); if (off < best.off) best = {off, p: q}; } return best; };

// --- one stem for branches that go the same way --------------------------------------------
const LISTS = ['plumbing-fresh'], TAKES = ['branch'], TOGETHER = .3 /* so near do the two leave the main */;
export function stems(net, {tell = () => {}} = {}) {
  let done = 0; const rows = LISTS.flatMap(n => net.rows(n)).filter(e => e.path && e.laid !== 'links'), service = e => e.id.split('/').slice(0, 2).join('/'), kids = new Map();
  for (const e of rows) for (const id of L(e.from)) (kids.get(id) ?? kids.set(id, []).get(id)).push(e);
  const line = e => work(e).line, size = e => typeof e.size === 'number' ? e.size : 0, long = e => { try { return work(e).length; } catch (x) { throw Error(`${e.id} has no way: ${JSON.stringify(e.path)}`, {cause: x}); } };
  // f, laid from the stem e: from where it leaves it for good. Null where it does not go along with it.
  const from = (e, f) => {
    const E = line(e), P = f.path, R = half(work(e)) + half(work(f)) - .003; let last = null, met = false;
    // Along f by its corners, a centimetre at a time, for as long as it lies in the stem.
    out: for (let i = 1; i < P.length; i++) { const l = len(sub(P[i], P[i - 1])), n = Math.max(1, Math.ceil(l / .01)); for (let k = i > 1 ? 1 : 0; k <= n; k++) { const p = mix(P[i - 1], P[i], k / n), o = onto(E, p).off; if (o < R) { met = true; last = {i, p, o}; } else if (met) break out; else if (len(sub(p, P[0])) > TOGETHER) break out; } }
    if (!last) return null;
    // Where the axis of f leaves that of the stem: the nearest place on the leg by which it goes.
    // The last such place, so that nothing of f is left in the stem behind it.
    const {i} = last, a = P[i - 1], n = 40, at = Array.from({length: n + 1}, (_, k) => { const p = mix(a, last.p, k / n), o = onto(E, p); return {off: o.off, p, q: o.p}; }), least = Math.min(...at.map(o => o.off)), root = at.findLast(o => o.off <= least + .003);
    const gone = len(sub(root.p, P[0])); if (gone < .02) return null;
    const rest = P.slice(i); let path = [r4(root.q), ...rest.map(p => [...p])];
    // The leg stays square: what the axes lie apart is taken up by its first corner, where the next leg runs that way.
    const d = sub(root.q, root.p); if (len(d) > .002 && rest.length > 1) { const u = sub(rest[1], rest[0]), k = [0, 1, 2].findIndex(k => Math.abs(u[k]) > .98 * len(u)); if (k >= 0 && Math.abs(d[k]) > .8 * len(d)) path[1][k] = r4([path[1][k] + d[k]])[0]; }
    path = path.filter((p, j) => !j || len(sub(p, path[j - 1])) > .004); return path.length < 2 ? null : {path, gone};
  };
  for (const [main, list] of kids) for (let turn = 0; turn < 40; turn++) {
    let any = false;
    const here = [...new Set([...rows.filter(e => e.id === main), ...rows.filter(e => L(e.from).includes(main))])].filter(e => TAKES.includes(e.what));
    for (const f of here) { let best = null;
      for (const e of here) {
        if (e === f || service(e) !== service(f) || L(e.from).includes(f.id)) continue; const child = L(f.from).includes(e.id);
        if (!child && (e.id === main || size(e) < size(f) - 1e-6 || Math.abs(size(e) - size(f)) < 1e-6 && (long(e) < long(f) - 1e-6 || Math.abs(long(e) - long(f)) < 1e-6 && e.id > f.id) || len(sub(e.path[0], f.path[0])) > TOGETHER)) continue;
        const w = from(e, f); if (w && (!best || w.gone > best.gone)) best = {e, ...w};
      }
      if (!best) continue; const {e, path} = best, was = line(f), old = f.path;
      const now = work({...f, path}).line, moved = []; let ok = true;
      for (const c of rows) if (L(c.from).includes(f.id) && c !== e) { if (onto(now, c.path[0]).off < NEAR) continue; const q = onto(line(e), c.path[0]); if (onto(was, c.path[0]).off < NEAR && q.off < .06) moved.push([c, q.p]); else ok = false; }
      if (!ok) continue; f.path = path; delete f.through; f.from = L(f.from).map(id => id === main || id === e.id ? e.id : id).filter((id, i, a) => a.indexOf(id) === i); if (!f.from.includes(e.id)) f.from.push(e.id);
      for (const [c, p] of moved) { c.path[0] = r4(p); c.from = L(c.from).map(id => id === f.id ? e.id : id).filter((id, i, a) => a.indexOf(id) === i); }
      void old; tell(`${f.id} leaves ${e.id} at ${path[0]}`); done++; any = true; break;
    }
    if (!any) break;
  }
  // A stem that feeds no tap itself ends where its last branch leaves it: that branch is the
  // rest of it, and no blind end is left behind.
  const every = LISTS.flatMap(n => net.rows(n)), at = o => o.path ? [o.path[0]] : Object.values(o.joints && Object.keys(o.joints).length ? o.joints : {at: o.at});
  for (const e of rows) if (TAKES.includes(e.what) && !L(e.to).length) {
    const w = work(e), P = e.path, own = every.filter(o => o !== e && o.what !== 'cap' && [...L(o.from), ...L(o.needs)].includes(e.id)); if (!own.length || own.some(o => at(o).some(p => len(sub(p, P.at(-1))) < NEAR))) continue;
    const along = p => { let best = {off: 9}; for (let i = 1; i < w.line.length; i++) { const o = onto([w.line[i - 1], w.line[i]], p); if (o.off < best.off) best = {off: o.off, s: w.along[i - 1] + len(sub(o.p, w.line[i - 1])), p: o.p}; } return best; };
    const all = own.map(o => ({o, ...at(o).map(along).reduce((a, b) => a.off < b.off ? a : b)})).sort((a, b) => b.s - a.s), last = all[0]; if (last.off > NEAR || !last.o.path || !TAKES.includes(last.o.what) || w.length - last.s < .02) continue;
    // The corners before that place, with the length their bends take.
    let i = 1, s = 0, cut = null; for (; i < P.length; i++) { const l = len(sub(P[i], P[i - 1])); const t = i < P.length - 1 ? onto(w.line, P[i]).off < 1e-6 ? 0 : (() => { const u = sub(P[i], P[i - 1]), v = sub(P[i + 1], P[i]), c = u.reduce((q, m, k) => q + m * v[k], 0) / (len(u) * len(v) || 1); return (Array.isArray(e.bend) ? e.bend[i - 1] : e.bend ?? 0) * Math.tan(Math.acos(Math.max(-1, Math.min(1, c))) / 2); })() : 0;
      const q = onto([P[i - 1], P[i]], last.p); if (q.off < .004 && len(sub(q.p, P[i])) >= t - .002) { cut = {path: [...P.slice(0, i), r4(q.p)]}; break; }
      if (t && len(sub(last.p, P[i])) < t + .01) { const p = r4(mix(P[i], P[i - 1], t / l)); cut = {path: [...P.slice(0, i), p], corner: P[i], p}; break; } s += l; }
    if (!cut || len(sub(cut.path.at(-1), cut.path.at(-2))) < .02) continue; const c = last.o, line = work({...e, path: cut.path}).line;
    if (all.slice(1).some(a => a.o.path ? onto(line, a.o.path[0]).off > NEAR : at(a.o).every(p => onto(line, p).off > NEAR))) continue;
    if (cut.corner) { const rest = c.path.slice(1), u = sub(rest[0], cut.corner); if (len(u) < .02) continue; c.path = [cut.p, cut.corner, ...rest]; } else c.path[0] = cut.path.at(-1);
    e.path = cut.path.map(r4); delete e.through; delete c.through; done++; tell(`${e.id} ends where ${c.id} goes on`);
  }
  return done;
}

// --- a gland for each cable ------------------------------------------------------------------
const ROOM = .012; // of the nut round a cable, from one to the next
const tail = id => id.split('/').slice(-2).join('/');
export function glands(net, {tell = () => {}} = {}) {
  const things = new Map(), rows = net.names.flatMap(n => ['electrical', 'bridge', 'bridge-doors'].includes(n) ? net.rows(n) : []); let done = 0;
  for (const e of rows) if (!e.path && e.at) things.set(e.id, e);
  const jointsOf = t => t.joints && Object.keys(t.joints).length ? Object.entries(t.joints) : [['at', t.at]], cable = e => e.path && e.what !== 'tray' && e.what !== 'trunk' && ['el', 'signal'].includes(e.sys) && e.what !== 'rod' && e.what !== 'conduit', wide = e => typeof e.size === 'number' ? [e.size, e.size] : e.size;
  const spots = new Map(); for (const e of rows) if (cable(e)) for (const k of [0, -1]) {
    const p = e.path.at(k), names = new Set([...L(k ? e.to : e.from), ...L(e.needs)]);
    for (const t of things.values()) { if (!names.has(t.id) && !L(t.from).includes(e.id) && !L(t.to).includes(e.id)) continue; const J = jointsOf(t).filter(([, q]) => len(sub(p, q)) < NEAR), j = J[0]; if (!j) continue; if (J.some(([n]) => [e.id, ...L(e.from), ...L(e.to)].some(id => tail(id) === n))) break; /* it has its own */ const key = `${t.id} ${j[0]}`; (spots.get(key) ?? spots.set(key, {t, p: j[1], ends: []}).get(key)).ends.push({e, k}); break; }
  }
  for (const {t, p, ends} of spots.values()) {
    // Cables that go on in one another through the box are one.
    const sets = []; for (const n of ends) { const s = sets.find(s => s.some(m => L(m.e.from).includes(n.e.id) || L(n.e.from).includes(m.e.id) || L(m.e.to).includes(n.e.id) || L(n.e.to).includes(m.e.id))); if (s) s.push(n); else sets.push([n]); }
    if (sets.length < 2) continue;
    // The way they leave: that of the tray, or of most of them.
    const next = n => n.k ? n.e.path.at(-2) : n.e.path[1], sides = new Map();
    for (const s of sets) { const m = s.find(n => n.e.inside && !n.k) ?? s.find(n => n.e.inside) ?? s.find(n => !n.k) ?? s[0], v = sub(next(m), p), c = m.e.inside ?? 'loose'; s.lead = m; s.v = v; const g = `${c} ${m.k}`; s.side = g; const a = sides.get(g) ?? [0, 0, 0]; sides.set(g, a.map((q, k) => q + Math.min(.5, Math.abs(v[k])))); }
    const taken = [], put = []; let ok = true;
    for (const s of sets.sort((a, b) => Math.max(...wide(b.lead.e)) - Math.max(...wide(a.lead.e)))) {
      const sum = sides.get(s.side), axis = sum.indexOf(Math.max(...sum)), o = s.v.map((q, k) => k === axis || Math.abs(q) > .2 ? 0 : q), [w, h] = wide(s.lead.e), pitch = Math.max(w, h) + ROOM, others = [0, 1, 2].filter(k => k !== axis);
      const free = q => taken.every(m => m.side !== s.side /* trays that come from two sides have a face each */ ||[0, 1, 2].some(k => Math.abs(m.q[k] - q[k]) >= (k === axis ? 1 : .999) * ((m.d[k] ?? 0) + (d[k] ?? 0)) / 2)), d = [0, 1, 2].map(k => k === axis ? 0 : typeof s.lead.e.size === 'number' ? w : Math.abs((s.lead.e.side ?? [0, 0, 1])[k]) > .7 ? w : h);
      let best = null; for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const q = p.map((v, k) => v + o[k] + (k === others[0] ? i * pitch : k === others[1] ? j * pitch : 0)), c = Math.hypot(i, j); if ((!best || c < best.c) && free(q)) best = {c, q}; }
      if (!best) { ok = false; break; } taken.push({q: best.q, d, side: s.side}); put.push([s, r4(best.q)]);
    }
    if (!ok) { tell(`${t.id}: no room for ${sets.length} cables`); continue; }
    t.joints ??= {at: t.at}; for (const [s, q] of put) { t.joints[tail(s.lead.e.id)] = q; for (const n of s) { if (n.k) n.e.path[n.e.path.length - 1] = [...q]; else n.e.path[0] = [...q]; delete n.e.through; } } done += put.length; tell(`${t.id}: ${put.length} glands`);
  }
  return done;
}
void bitsOf; void depth;
