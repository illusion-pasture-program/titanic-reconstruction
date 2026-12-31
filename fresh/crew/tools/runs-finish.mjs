// The last hand on a list of runs, the same for every generator *-runs.mjs:
//
//   ease(run)          gives a cable or pipe the bends it needs. A jog too short for
//                      them is laid slanting, as a fitter would: the corner points move
//                      along their own legs, never sideways out of the way that was found
//   join(list, get)    a branch that was given the corner of its main starts where the
//                      main really goes: the bend cuts that corner off
//   holes(list)        `through` as the finished line goes: every deck, bulkhead and the
//                      shell it crosses, at the place where it crosses it
//
// Written because three generators worked out their joints and holes from corner
// points, and the runs do not pass through their corners.
import {work, passes, nameOf, resolve, collar} from '../../ship/systems.mjs';

const sub = (a, b) => a.map((v, k) => v - b[k]), len = v => Math.hypot(...v), more = (p, d, k) => p.map((v, q) => v + d[q] * k), dot = (a, b) => a.reduce((s, v, k) => s + v * b[k], 0), unit = v => { const l = len(v) || 1; return v.map(q => q / l); };
const r4 = v => Math.round(v * 1e4) / 1e4, list = v => v == null ? [] : Array.isArray(v) ? v : [v];
const STRAIGHT = 3 * Math.PI / 180, turnAt = (a, p, b) => { const u = sub(p, a), v = sub(b, p); return len(u) < 1e-9 || len(v) < 1e-9 ? 0 : Math.acos(Math.max(-1, Math.min(1, dot(unit(u), unit(v))))); };

// How much of a leg a bend of radius r takes.
const takes = (r, a) => a < STRAIGHT ? 0 : r * Math.tan(a / 2);
// Metres missing on each leg of a path with a bend of r at every corner.
function short(P, r) {
  const cut = P.map((p, i) => i && i < P.length - 1 ? takes(r, turnAt(P[i - 1], p, P[i + 1])) : 0);
  return P.slice(1).map((p, i) => cut[i] + cut[i + 1] - len(sub(p, P[i])));
}
const worst = (P, r) => Math.max(...short(P, r)), total = (P, r) => short(P, r).reduce((s, v) => s + Math.max(0, v), 0);

// The path with bends of at least `r` everywhere, or as near to it as the way allows.
// `far` is how far a corner may move along its leg.
export function easePath(path, r, far = .9) {
  let P = path.filter((p, i) => !i || len(sub(p, path[i - 1])) > .002).map(p => [...p]);
  // Points on a straight line say nothing and hold the corners fast. A long run that follows
  // the sheer turns by next to nothing at each point and is no straight line for all that.
  const off = (p, a, b) => { const d = sub(b, a), l = dot(d, d) || 1, t = Math.max(0, Math.min(1, dot(sub(p, a), d) / l)); return len(sub(more(a, d, t), p)); };
  const need = (i, j) => { let k = -1, m = .003; for (let q = i + 1; q < j; q++) { const o = off(P[q], P[i], P[j]); if (o > m) { m = o; k = q; } } return k < 0 ? [i] : [...need(i, k), ...need(k, j)]; };
  const thin = () => { if (P.length > 2) P = [...need(0, P.length - 1), P.length - 1].map(i => P[i]); };
  thin(); let guard = 60;
  while (guard-- && P.length > 2 && worst(P, r) > 1e-6) {
    const was = total(P, r), miss = short(P, r), i = miss.indexOf(Math.max(...miss)); let best = null;
    const see = Q => { Q = Q.filter((p, k) => !k || len(sub(p, Q[k - 1])) > .002); if (Q.length < 2 || Q.some((p, k) => k && k < Q.length - 1 && turnAt(Q[k - 1], p, Q[k + 1]) > 2.4)) return; const t = total(Q, r), moved = Q.reduce((s, q) => s + Math.min(...P.map(p => len(sub(p, q)))), 0), v = t * 20 + moved; if (t < was - 1e-6 && (!best || v < best.v)) best = {v, Q}; };
    // The corners at both ends of the short leg, each drawn back along the leg before or
    // after it; at the end of a run there is only one. A corner may also be left out.
    const a = i, b = i + 1, first = a === 0, last = b === P.length - 1;
    for (let s = 0; s <= far + 1e-9; s += .02) for (const t of new Set([s, s / 2, 0])) for (const [x, y] of [[s, t], [t, s]]) {
      const A = first ? null : more(P[a], unit(sub(P[a - 1], P[a])), Math.min(x, len(sub(P[a - 1], P[a])))), B = last ? null : more(P[b], unit(sub(P[b + 1], P[b])), Math.min(y, len(sub(P[b + 1], P[b]))));
      if (first && last) break;
      see([...P.slice(0, a), ...first ? [P[0]] : [A], ...last ? [P.at(-1)] : [B], ...P.slice(b + 1)]);
      if (first) see([P[0], ...P.slice(b + 1).length ? [B, ...P.slice(b + 1)] : [B]]);
      // A sharp corner between two short legs is cut off by a slanting piece.
      if (!first && x > .02) see([...P.slice(0, a), A, more(P[a], unit(sub(P[b], P[a])), Math.min(x, len(sub(P[b], P[a])) * .5)), ...P.slice(b)]);
      if (!last && y > .02) see([...P.slice(0, b), more(P[b], unit(sub(P[a], P[b])), Math.min(y, len(sub(P[b], P[a])) * .5)), B, ...P.slice(b + 1)]);
    }
    if (!best) break; P = best.Q; thin();
  }
  return P.map(p => p.map(r4));
}
// A run with bends of `r` where that is not so already. Returns what is still short, in metres.
export function ease(run, r, far) {
  if (run.path.length < 3) return 0;
  const has = i => Array.isArray(run.bend) ? run.bend[i - 1] ?? 0 : run.bend ?? 0, P = run.path;
  const bad = P.some((p, i) => i && i < P.length - 1 && turnAt(P[i - 1], p, P[i + 1]) >= STRAIGHT && has(i) < r - 1e-6) || work(run).bad.length;
  if (!bad) return 0;
  run.path = easePath(P, r, far); run.bend = r4(r); return Math.max(0, worst(run.path, r));
}

// --- joints -------------------------------------------------------------------------
const nearest = (w, p) => { let best = {off: Infinity}; for (let i = 1; i < w.line.length; i++) { const a = w.line[i - 1], d = sub(w.line[i], a), t = Math.max(0, Math.min(1, dot(sub(p, a), d) / (dot(d, d) || 1))), q = more(a, d, t), off = len(sub(p, q)); if (off < best.off) best = {off, p: q}; } return best; };
const ends = o => o.path ? [] : Object.values(o.joints && Object.keys(o.joints).length ? o.joints : {at: o.at});
// `get(id)`: an entry of this or another list. What lies farther off than the section of
// the main, or `most`, is no slip of the pen and is left to be told by resolve().
export function join(all, get, most = .10) {
  const lines = new Map(), lineOf = o => { if (!lines.has(o)) lines.set(o, work(o)); return lines.get(o); }, moved = [];
  for (const e of all) if (e.path) for (const [names, k] of [[[...list(e.from), ...list(e.needs)], 0], [list(e.to), -1]]) {
    const mine = e.path.at(k); let best = null, met = false;
    for (const id of names) { const o = get(id); if (!o || o === e) continue; const c = o.path ? [nearest(lineOf(o), mine)] : ends(o).map(p => ({off: len(sub(p, mine)), p})); for (const q of c) { if (q.off <= .0095) met = true; const reach = Math.max(most, o.path ? (typeof o.size === 'number' ? o.size : Math.max(...list(o.size))) / 2 + .02 : 0); if (q.off <= reach && (!best || q.off < best.off)) best = q; } }
    // A main that runs on past the branches named in `from` or `to` is joined where they end on it.
    if (!met) for (const id of names) { const o = get(id); if (o?.path && o !== e && [o.path[0], o.path.at(-1)].some(p => nearest(lineOf(e), p).off <= .0095)) met = true; }
    // A branch that stops short beside its main gets the piece that is missing.
    if (!met &&!best && most < .35) { let c = null; for (const id of names) { const o = get(id); if (!o?.path || o === e) continue; const q = nearest(lineOf(o), mine); if (q.off < .35 && (!c || q.off < c.off)) c = q; } if (c) { k ? e.path.push(c.p.map(r4)) : e.path.unshift(c.p.map(r4)); if (!e.bend) e.bend = typeof e.size === 'number' ? e.size : .1; lines.delete(e); moved.push({id: e.id, end: 'piece', off: c.off}); } }
    if (met || !best) continue;
    const i = k ? e.path.length - 1 : 0; e.path[i] = best.p.map(r4); lines.delete(e); moved.push({id: e.id, end: k ? 'end' : 'start', off: best.off});
  }
  return moved;
}

// --- holes --------------------------------------------------------------------------
const place = p => p.map(v => Math.round(v * 1e3) / 1e3), HARD = /^(deck|bulkhead|shell)/, across = s => typeof s === 'number' ? s : Array.isArray(s) ? Math.max(...s) : s?.d ?? .05;
// How a hole is made, where the generator did not say: by system.
const BY = {el: 'steel tube filled with bitumen', signal: 'gland', air: 'coaming', rig: 'pipe'};
export function holes(all, {shell = true} = {}) {
  for (const e of all) if (e.path && !['steel', 'rig'].includes(e.sys)) {
    const old = list(e.through), soft = old.filter(t => !HARD.test(nameOf(t.what))), hard = old.filter(t => HARD.test(nameOf(t.what)));
    const now = passes(work(e)).filter(c => !c.open && (shell || c.name !== 'shell')).map(c => { const was = hard.filter(t => nameOf(t.what) === c.name).sort((a, b) => len(sub(a.at ?? c.p, c.p)) - len(sub(b.at ?? c.p, c.p)))[0], any = hard[0]; return {...was, what: c.name, at: place(c.p), by: was?.by ?? any?.by ?? BY[e.sys] ?? 'flanged piece', d: was?.d ?? any?.d ?? r4(across(e.size) * 1.35)}; });
    // A round pipe has its flange there. Cables go through tubes, ducts through coamings; the
    // side of the ship has its valve.
    if (typeof e.size === 'number' && !['el', 'signal', 'air', 'coal', 'door'].includes(e.sys) && e.what !== 'rod') { const f = collar(e.size / 2); for (const t of now) if (/to be checked/.test(t.by)) t.by = e.sys === 'steam' ? 'sleeve with a gland' /* Plate VI, plan: where the steam pipes pass the bunkers */ : 'flanged piece'; for (const t of now) if (t.what !== 'shell') t.flange = {d: r4(2 * f.R), bolts: f.bolts}; }
    const through = [...now, ...soft]; if (through.length || old.length) e.through = through;
  }
}

// --- fall ---------------------------------------------------------------------------
// Drains laid to a slope on a grid lose a millimetre here and there. From the outlet
// upwards every pipe is raised until each leg has its fall again; what enters it follows.
export function slope(all, get) {
  const done = new Set(), out = [];
  const run = e => {
    if (done.has(e)) return; done.add(e); if (!e.path || typeof e.fall !== 'number') return;
    for (const id of list(e.to)) { const m = get(id); if (m?.path) { run(m); const q = nearest(work(m), e.path.at(-1)); if (q.off < .12) e.path[e.path.length - 1] = q.p.map(r4); } }
    const P = e.path; for (let i = P.length - 2; i >= 0; i--) { const flat = Math.hypot(P[i][0] - P[i + 1][0], P[i][1] - P[i + 1][1]), need = P[i + 1][2] + (flat > .001 ? flat * e.fall - 5e-5 : 0), least = P[i + 1][2] + (flat > .001 ? flat * (e.fall + .0004) + .0004 : 0); if (P[i][2] < need) { if (i) P[i] = [P[i][0], P[i][1], r4(least)]; else out.push({id: e.id, short: least - P[i][2]}); } }
  };
  for (const e of all) run(e); return out;
}

// --- all lists at once -----------------------------------------------------------------
//   FRESH_RUNS=<copy> node fresh/crew/tools/runs-finish.mjs     links, joints, bends, holes; writes the copy
//   node fresh/crew/tools/runs-finish.mjs --dry    only tells
// To be run after any generator has written its list. A second run changes nothing.
const here = process.argv[1]?.replaceAll('\\', '/').endsWith('/runs-finish.mjs');
if (here) {
  const {readFileSync, existsSync} = await import('node:fs'), {whereTo, writeFileSync} = await import('./runs-lock.mjs'), {LISTS, RUNS_AT, plain} = await import('../../ship/networks.mjs'), {links} = await import('./runs-links.mjs');
  // Only on a copy (FRESH_RUNS). The live lists are written by runs-lock.mjs put; said here, before the work.
  if (!process.argv.includes('--dry')) whereTo(new URL('electrical.json', RUNS_AT));
  const url = n => new URL(`${n}.json`, RUNS_AT), files = new Map(LISTS.filter(n => existsSync(url(n))).map(n => [n, JSON.parse(readFileSync(url(n), 'utf8'))]));
  // Lists with a keeper of their own are read, for what ends on them, and never written.
  // --keep a,b: so are these, for as long as somebody else is at work on them.
  const OTHERS = ['decks-pipes', ...process.argv.includes('--keep') ? process.argv[process.argv.indexOf('--keep') + 1].split(',') : []];
  // What was laid by an earlier run goes, and the marks that depend on it.
  // Not the trap of a drain that another maker has moved since (runs-sanitary.mjs): the drain is his and stays, and begins at it.
  const taken = new Set(['runs', 'things'].flatMap(k => files.get('plumbing-waste')?.[k] ?? []).filter(e => e.laid !== 'links' && e.was?.laid === 'links').map(e => `${e.id}/trap`));
  const strip = a => a.filter(e => e.laid !== 'links' || taken.has(e.id)), bare = (n, j) => { if (Array.isArray(j)) return strip(j); for (const k of ['entries', 'runs', 'things']) if (Array.isArray(j[k]) && n !== 'ventilation') j[k] = strip(j[k]); if (n === 'ventilation') j.groups = j.groups.filter(g => g.group !== 'links'); return j; };
  // What links.mjs lays afresh and the steel then turned aside keeps its way for as long as it
  // is laid the same: `asked` is the way that was asked for.
  const ask = e => { let h = 7; for (const c of JSON.stringify([e.path, e.at, e.size])) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return h; }, turned = new Map([...files.values()].flatMap(j => Array.isArray(j) ? j : [...j.entries ?? [], ...j.runs ?? [], ...j.things ?? [], ...(j.groups?.flatMap?.(g => g.entries) ?? [])]).filter(e => e?.laid === 'links' && e.asked !== undefined).map(e => [e.id, e])), asked = new Map();
  const before = new Map([...files.values()].flatMap(j => Array.isArray(j) ? j : [...j.entries ?? [], ...j.runs ?? [], ...j.things ?? []]).filter(e => e?.laid === 'links').map(e => [e.id, e])); // as an earlier run left them: runs-drains.mjs
  for (const [n, j] of files) files.set(n, bare(n, j));
  // The switchboard gallery is said by its maker alone, crew/tools/switchboard-runs.mjs. Its
  // foot of the trunkway in the list tells that it is laid: then these entries are set aside
  // here and put back as they were before anything is written. Four steps on the way would lay
  // them for the board that stood there before (25 December: 27 of them through steel, 28 faults).
  const GALLERY = /^el\/(board$|board\/|pillar-|pillar\/cable\/|dynamo\/cable\/|tray\/cable\/(pillar|dynamo)-|emergency-board$|cable\/emergency-dynamo-|em\/cable\/(rise-|drop-s$)|feeder\/cable\/[A-Za-z]+-[ps]-\d+\/1$)/;
  const gallery = files.get('electrical')?.entries?.some(e => e.id === 'el/board/foot-p') ? files.get('electrical').entries.filter(e => GALLERY.test(e.id)).map(e => structuredClone(e)) : [];
  // An entry of a group sees what the group says without having it written on itself.
  { const v = files.get('ventilation'); for (const g of v.groups) { const {entries, ...o} = g; for (const e of entries) Object.setPrototypeOf(e, o); } const w = files.get('plumbing-waste'); for (const r of w.runs) Object.setPrototypeOf(r, w.groups[r.g]); }
  const rowsOf = n => { const j = files.get(n); return Array.isArray(j) ? j : n === 'plumbing-waste' ? [...j.things, ...j.runs] : n === 'ventilation' ? j.groups.flatMap(g => g.entries) : j.entries ?? j.runs; };
  let index = null; const seek = () => index ??= new Map([...files.keys()].flatMap(n => rowsOf(n).map(e => [e.id, e])));
  const net = {
    names: [...files.keys()], before: id => before.get(id), raw: n => files.get(n), rows: n => [...rowsOf(n)],
    row: id => { const e = seek().get(id); if (e?.id === id) return e; index = null; return seek().get(id); },
    add: (n, e) => { if (net.row(e.id)) { const was = net.row(e.id); if (was.was?.laid === 'links') return; /* laid from here once, moved since by another maker, who keeps the old way in `was` (runs-sanitary.mjs): it is his */ if (was.laid !== 'links') throw Error(`${e.id} is in the lists already`); Object.assign(was, e); return; } const j = files.get(n); if (Array.isArray(j)) j.push(e); else if (n === 'plumbing-waste') j.things.push(e); else if (n === 'ventilation') { let g = j.groups.find(g => g.group === 'links'); if (!g) j.groups.push(g = {group: 'links', evidence: 'Follows from the ducts that meet here', status: 'inferred', entries: []}); g.entries.push(e); } else (j.entries ?? j.runs).push(e); seek().set(e.id, e); },
    drop: id => { for (const [n, j] of files) { const cut = a => a.filter(e => e.id !== id); if (Array.isArray(j)) files.set(n, cut(j)); else if (n === 'ventilation') for (const g of j.groups) g.entries = cut(g.entries); else for (const k of ['entries', 'runs', 'things']) if (Array.isArray(j[k])) j[k] = cut(j[k]); } index = null; },
    near: (id, p) => { const e = net.row(id); if (!e?.path) throw Error(`links: ${id} is no run`); return nearest(work(e), p).p.map(r4); },
  };
  { const {hangLower} = await import('./runs-steel.mjs'), n = hangLower(net); if (n) console.log(`${n} runs hung lower with their decks`); }
  links(net);
  // Branches that go the same way are one pipe, and every cable has a gland of its own.
  { const {stems, glands} = await import('./runs-apart.mjs'), tell = process.argv.includes('--tell') ? t => console.log('  ' + t) : undefined, a = stems(net, {tell}), b = glands(net, {tell}); if (a + b) console.log(`${a} branches taken off the one beside them, ${b} glands set`); index = null; }
  // --anew <re>: these forget the way that the steel once turned them to.
  const anew = process.argv.includes('--anew') ? new RegExp(process.argv[process.argv.indexOf('--anew') + 1]) : null;
  // Drains led over the girders, once after the generators: the lists keep the way.
  if (process.argv.includes('--over')) { const {over} = await import('./runs-over.mjs'), {done, none} = over(net); console.log(`${done.length} drains led over girders\n  ${done.join('\n  ')}\nno room over: ${none.join(' ')}`); }
  for (const n of files.keys()) for (const e of rowsOf(n)) if (e.laid === 'links') { const h = ask(e), old = turned.get(e.id); asked.set(e.id, h); if (old?.asked === h && !anew?.test(e.id)) for (const k of ['path', 'bend', 'at', 'joints', 'asked']) if (old[k] !== undefined) e[k] = old[k]; }
  // The cables of a tray each in a lane of their own, in the order in which they leave it.
  { const {lanes} = await import('./runs-lanes.mjs'), n = lanes(net, t => console.log('  lanes: ' + t)); if (n) console.log(`${n} cables laid in the lanes of their trays`); index = null; }
  const all = [...files].flatMap(([n, j]) => plain(n, structuredClone(JSON.parse(JSON.stringify(j)))).map(e => ({...e, by: n}))), byId = new Map(all.map(e => [e.id, e])), get = id => byId.get(id);
  const was = new Map(all.filter(e => e.path).map(e => [e.id, JSON.stringify([e.path, e.bend, e.through])]));
  const cable = e => ['el', 'signal'].includes(e.sys) && !Array.isArray(e.size) && (e.what === 'cable' || e.sys === 'el'), tight = [];
  let moved = [];
  const own = all.filter(e => !OTHERS.includes(e.by));
  for (let turn = 0; turn < 3; turn++) {
    moved.push(...join(own, get));
    if (!turn) slope(own, get);
    tight.length = 0;
    // Not what has cast elbows read from a drawing: they turn tighter than a bent pipe may (castBend in machinery-runs.mjs).
    for (const e of own) if (e.path && !e.mitre && !e.cast && e.what !== 'rod' && !['rig', 'steel'].includes(e.sys) && (typeof e.fall !== 'number' || work(e).bad.length)) {
      const across = Array.isArray(e.size) ? Math.max(...e.size) / 2 + .05 : cable(e) ? 6 * (e.strand ?? e.size) : e.size, own = [e.bend].flat().filter(v => v > 0), first = Math.max(across, own.length ? Math.min(...own) : 0), path = e.path, bend = e.bend;
      let left = ease(e, r4(first)); if (left > 1e-4 && first > across) { const p = e.path, b = e.bend; e.path = path; e.bend = bend; const l2 = ease(e, r4(across)); if (l2 > left) { e.path = p; e.bend = b; } else left = l2; }
      if (left > 1e-4) tight.push([e.id, left]);
    }
  }
  moved.push(...join(own, get)); const low = slope(own, get); join(own, get);
  // Round, over and under the ship's steel: runs-steel.mjs. Some minutes, so only with --steel;
  // to be asked for once after the generators have run. The lists keep what it finds.
  // --moved <file>: what several hands of the mender found (runs-steel-hands.mjs), {id: {path, ...}}.
  if (process.argv.includes('--moved')) { const M = JSON.parse(readFileSync(process.argv[process.argv.indexOf('--moved') + 1], 'utf8')); let n = 0; const seaward = new Set(own.filter(e => e.side).flatMap(e => [e.id, e.to])) /* led to an opening of the photographs since */; for (const e of own) if (M[e.id] && !seaward.has(e.id) && !/^el\/tray\//.test(e.inside ?? '') /* those lie as runs-lanes.mjs lays them */) { Object.assign(e, M[e.id]); delete e.through; if (asked.has(e.id)) net.row(e.id).asked = asked.get(e.id); n++; } console.log(`${n} of ${Object.keys(M).length} led round the steel`); }
  if (process.argv.includes('--steel')) { const {clearSteel} = await import('./runs-steel.mjs'), t = Date.now(), now = e => JSON.stringify([e.path, e.at]), before = new Map(own.filter(e => asked.has(e.id)).map(e => [e.id, now(e)])), s = clearSteel(all);
    for (const e of own) if (before.has(e.id) && before.get(e.id) !== now(e)) net.row(e.id).asked = asked.get(e.id); if (s.start) console.log(`${s.start} places in steel, ${s.left} left after ${s.done} moves; ${((Date.now() - t) / 1000).toFixed(0)} s`);
    // A cap that went with its pipe.
    for (const e of own) if (!e.path && e.at && ['cap', 'outlet'].includes(e.what)) { const o = net.row(e.id); if (o && JSON.stringify(o.at) !== JSON.stringify(e.at)) { o.at = e.at; if (e.joints) o.joints = e.joints; } } }
  // Ends that go on past the last branch: cut off there, or closed by a blank flange where
  // the main was meant to go on.
  const LIST = new Map([...files].flatMap(([n]) => plain(n, files.get(n)).map(e => [e.id, n]))), SHORT = 1.2; let cut = 0, caps = 0;
  for (const f of resolve(all).faults) {
    const m = /^(.*): its (start|end) at .* meets nothing$/.exec(f), e = m && get(m[1]); if (!e || m[2] === 'start' || OTHERS.includes(e.by)) continue;
    const own = new Set([...list(e.from), ...list(e.needs), ...list(e.to)]); // what brings water in along the way counts as well as what takes it off
    const w = work(e), kids = all.filter(o => own.has(o.id) || [...list(o.from), ...list(o.needs), ...list(o.to)].includes(e.id)).flatMap(o => o.path ? [o.path[0], o.path.at(-1)] : ends(o)); let last = 0;
    for (const p of kids) for (let i = 1; i < w.line.length; i++) { const a = w.line[i - 1], d = sub(w.line[i], a), t = Math.max(0, Math.min(1, dot(sub(p, a), d) / (dot(d, d) || 1))); if (len(sub(p, more(a, d, t))) < .0101) last = Math.max(last, w.along[i - 1] + t * len(d)); }
    const P = e.path, tail = len(sub(P.at(-1), P.at(-2))), over = w.length - last, r = Array.isArray(e.bend) ? e.bend.at(-1) ?? 0 : e.bend ?? 0;
    if (last && over < Math.min(SHORT, tail - r * 1.05)) { P[P.length - 1] = more(P.at(-1), unit(sub(P.at(-2), P.at(-1))), over).map(r4); cut++; }
    else { const n = LIST.get(e.id), wire = ['el', 'signal'].includes(e.sys), c = {id: `${e.sys}/end/${e.id}`, sys: e.sys, what: 'cap', at: P.at(-1), from: [e.id], fails: [], status: 'inferred', evidence: 'The run goes no farther', note: e.what === 'trunk' ? 'Head of the trunkway, closed round its cables.' : wire ? 'Sealed end behind the last box.' : 'Blank flange behind the last branch.', laid: 'links'}; net.add(n, c); all.push({...c, by: n}); byId.set(c.id, c); caps++; }
  }
  if (cut + caps) console.log(`${cut} ends cut off at the last branch, ${caps} closed`);
  holes(all);
  // Back into the lists: line, bends and holes only.
  let n = 0; for (const e of own) if (e.path && JSON.stringify([e.path, e.bend, e.through]) !== was.get(e.id)) {
    if (e.id.endsWith('/s') && !net.row(e.id)) continue; const o = net.row(e.id) ?? net.row(e.id.replace(/\/p$/, '')); o.path = e.path; if (e.bend !== undefined) o.bend = e.bend; if (e.through) { delete o.through; o.through = e.through; } /* always at the end, or a second run writes the same in another order */ n++;
  }
  console.log(`${all.length} entries; ${n} lines changed; ${moved.length} ends moved to their joint; ${tight.length} still too tight; ${low.length} with too little fall at the top`);
  for (const [id, m] of tight.slice(0, 40)) console.log('  tight', id, m.toFixed(3)); for (const l of low.slice(0, 20)) console.log('  fall', l.id, l.short.toFixed(3));
  if (gallery.length) { const L = files.get('electrical').entries, at = new Map(L.map((e, i) => [e.id, i])); for (const e of gallery) if (at.has(e.id)) L[at.get(e.id)] = e; else L.push(e); }
  const rows = a => '[\n' + a.map(e => JSON.stringify(e)).join(',\n') + '\n]', LONG = ['entries', 'runs', 'things', 'outlets', 'plant'];
  const text = j => Array.isArray(j) ? rows(j) + '\n' : '{\n' + Object.entries(j).map(([k, v]) => JSON.stringify(k) + ': ' + (k === 'groups' && Array.isArray(v) ? '[\n' + v.map(({entries, ...g}) => JSON.stringify(g).slice(0, -1) + ', "entries": ' + rows(entries) + '}').join(',\n') + '\n]' : LONG.includes(k) && Array.isArray(v) ? rows(v) : JSON.stringify(v))).join(',\n') + '\n}\n';
  if (!process.argv.includes('--dry')) for (const [k, j] of files) if (!OTHERS.includes(k)) { const t = text(j); if (t !== readFileSync(url(k), 'utf8')) { writeFileSync(url(k), t); console.log('  wrote', k); } }
}
