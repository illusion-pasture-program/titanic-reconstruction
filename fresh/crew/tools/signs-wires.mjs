// Lays the lead of every lit sign from a lamp box to the foot of its stem:
//
//   node --max-old-space-size=8000 fresh/crew/tools/signs-wires.mjs <list.json> [part of an id] --as signs
//
// The places of the signs come from ship/trades/signs.mjs (FRESH_SIGNS: a trial of signs-fit.mjs).
// The way is found by electrical-route.mjs, as for the ship's other cables: clear of the steel, of
// doors, stairs and of every other run, over the ceiling where there is one. Then each lead is tried
// as the tests will try it, against all runs (runs-clash.mjs) and the steel (steel-cross.mjs); where
// it touches, that spot is barred and the way sought again.
//
// On the open deck a sign branches from the line of the deck lamps. Elsewhere: which box? Of the sign's own deck, on the same side of every watertight bulkhead that reaches the
// deck; among those the one between the same two bulkheads by name first, then the nearest. That a
// sign hung from a lamp box is known of lamps in general (Shipbuilder 1911, p. 304), box and way
// are inferred.
import {existsSync, readFileSync} from 'node:fs';
import {argv, writeFileSync} from './runs-lock.mjs';
import {W, all, laidIn, refused} from './signs-runs.mjs';
import {deckZ, headAt, plan} from '../../ship/plan.mjs';
import {passes, resolve, work} from '../../ship/systems.mjs';
import {caseOf, sizeOf} from '../../ship/props/ship-sign.mjs';
import {hangs, idOf, stemOf} from '../../ship/trades/signs.mjs';
import {clashes, counts} from './runs-clash.mjs';
import {field} from './steel-cross.mjs';
import {surfaces, free as freeOf, FREE, CASE} from './signs-hang.mjs';
import {closedAt} from './casings-closed.mjs';
import {inside, roomAt} from '../../ship/plan.mjs';
import {toEdge} from '../../ship/casings.mjs';
import {seenFrom} from '../../ship/trades/signs.mjs';

const OUT = argv[2], only = argv[3]; if (!OUT?.endsWith('.json')) throw Error('which list?');
const D = .014, BEND = .06, r4 = v => +v.toFixed(4), hyp = Math.hypot, list = v => v == null ? [] : [v].flat(), began = Date.now(), say = t => console.log(`${((Date.now() - began) / 1000).toFixed(0).padStart(4)} s ${t}`);
const byId = new Map(all.map(e => [e.id, e])), steel = field();
for (const t of refused) say(`not laid: ${t}`);
say(`${laidIn} runs laid beside the ${W.others.length} of the router`);

// --- the box ---------------------------------------------------------------------------------
const letter = {}; for (const b of plan.bulkheads) { const m = b.id.match(/^Bulkhead ([A-P])$/); if (m) (letter[m[1]] ??= []).push(b); }
const across = (d, y) => Object.entries(letter).filter(([, L]) => L.some(b => b.d === d)).map(([k, L]) => ({k, x: L.filter(b => b.d === d).map(b => ({x: b.a[0], off: Math.max(Math.min(b.a[1], b.b[1]) - y, y - Math.max(b.a[1], b.b[1]), 0)})).sort((a, b) => a.off - b.off)[0].x}));
const mean = k => letter[k] ? letter[k].reduce((s, b) => s + b.a[0], 0) / letter[k].length : null;
const OVER = {G: 'F', F: 'E', E: 'D', D: 'C', C: 'B', B: 'A', A: 'boat'}; // where the sign's own deck has no way, a box of the deck above feeds it, down through the plate
export function boxes(s, deck = s.d) {
  const wall = across(s.d, s.p[1]), aft = p => wall.filter(b => b.x < p[0]).map(b => b.k).sort().join(''), here = aft(s.p), out = [];
  for (const e of all) { if (e.what !== 'box' || !e.id.startsWith(`el/box/${deck}-`) || !e.joints?.out) continue; if (aft(e.at) !== here) continue;
    const m = e.id.match(/-([A-P])-([A-P])-[ps]/), named = m && s.p[0] > mean(m[1]) - .8 && s.p[0] < mean(m[2]) + .8; out.push({e, far: hyp(e.at[0] - s.p[0], e.at[1] - s.p[1]), named: !!named}); }
  return out.sort((a, b) => a.far + (a.named ? 0 : 12) - b.far - (b.named ? 0 : 12));
}

// A sign on the open deck branches from the line of the deck's own lamps, if that passes close by: it is
// lit and goes dark with them.
export function line(s) {
  let best = null; if (s.open) for (const e of all) if (e.path && /^el\/decks\/[ps]\/lamps\/[a-z]+$/.test(e.id)) for (let L = work(e).line /* with its bends: beside a corner the path runs outside the cable */, i = 1; i < L.length; i++) {
    const a = L[i - 1], v = L[i].map((c, k) => c - a[k]), l = hyp(...v); if (l < .5 || Math.abs(v[0]) < .9 * l) continue; const t = Math.max(.2 / l, Math.min(1 - .2 / l, (s.p[0] - a[0]) / v[0])), at = a.map((c, k) => r4(c + v[k] * t)), far = hyp(...at.map((c, k) => c - s.p[k])); if (far < 2 && !(best?.far < far)) best = {e, far, at};
  } return best ? [best] : [];
}

// --- the way ---------------------------------------------------------------------------------
// The lattice stands up to .05 m from the true ends. Each end is moved there, and the moving is taken up by the first leg that runs along it.
// An end that came beside the stem goes over to it level, above the box.
function ends(path, a, b) {
  const g = path.at(-1); if (hyp(g[0] - b[0], g[1] - b[1]) > .075) return [...ends(path, a, [g[0], g[1], b[2]]), b.map(r4)];
  const P = path.map(p => [...p]); for (const [from, to, step] of [[0, a, 1], [P.length - 1, b, -1]]) {
    const off = to.map((v, k) => v - P[from][k]); for (let i = from; i >= 0 && i < P.length && (i === from || i !== P.length - 1 - from) /* the other end stays where it is */; i += step) { if (i !== from) { const q = path[i], p = path[i - step], v = q.map((c, k) => Math.abs(c - p[k])); for (let k = 0; k < 3; k++) if (v[k] > .09 && v[k] > .9 * Math.max(...v) || Math.max(...v) > 1.5) off[k] = 0; } if (off.every(v => Math.abs(v) < 1e-6)) break; P[i] = P[i].map((v, k) => v + off[k]); }
  } return P.filter((p, i) => !i || hyp(...p.map((v, k) => v - P[i - 1][k])) > .004).map(p => p.map(r4));
}
const near = (e, w) => { const lo = [0, 1, 2].map(k => Math.min(...w.line.map(p => p[k])) - .4), hi = [0, 1, 2].map(k => Math.max(...w.line.map(p => p[k])) + .4); return [...all, ...rest, ...laid].filter(o => { const q = o.path ?? [o.at]; return [0, 1, 2].every(k => Math.min(...q.map(p => p[k])) < hi[k] && Math.max(...q.map(p => p[k])) > lo[k]); }); };
function trouble(e) {
  const w = work(e), set = new Set(near(e, w)); for (const o of [...set, e]) for (const id of [...list(o.from), ...list(o.to), ...list(o.needs)]) if (byId.has(id)) set.add(byId.get(id));
  return [...w.bad.map(t => ({t})), ...across1(w),...clashes([...set, e], {only: new Set([e.id])}).map(c => ({t: `${c.a === e.id ? c.b : c.a}, ${(c.deep * 1000).toFixed(0)} mm`, at: c.at})), ...steel(e, w).map(c => ({t: 'steel ' + (c.steel ?? c.id ?? ''), at: c.at}))];
}
// --- the hold --------------------------------------------------------------------------------
// A cable lies on a ceiling, a beam, a wall or a cornice; none hangs across a hall (board #3711, note 52:
// 14 m of it did). Asked of the surfaces of a built ship, for the ceilings of the finished halls stand
// higher than the plan has them. Box and stem are let off for .3 m: signs-hang.mjs measures what is drawn.
const PACK = process.env.PACK ?? 'fresh-v6', HOLD = .078 /* half a step of the lattice more than what is allowed in the end */, WIDE = +(process.env.WIDE ?? 4);
function holds(a, b, d) {
  const z0 = Math.min(deckZ(d, a[0]), deckZ(d, b[0])), box = [[Math.min(a[0], b[0]) - WIDE, Math.min(a[1], b[1]) - WIDE, z0 + 1.9], [Math.max(a[0], b[0]) + WIDE, Math.max(a[1], b[1]) + WIDE, Math.max(a[2], b[2]) + .5]];
  const S = surfaces(PACK, [box], .12, {whole: true}), memo = new Map(); return {near: S.near, on: (x, y, z) => { const k = `${Math.round(x * 100)},${Math.round(y * 100)},${Math.round(z * 100)}`; let v = memo.get(k); if (v === undefined) memo.set(k, v = S.near([x, y, z], .12).far); return v; }};
}
// Not in a closed shaft or across an open well: what tests/fresh-casings.test.js looks for in walls.
const UP = Object.fromEntries(Object.keys(OVER).map(k => [k, OVER[k]])), CUTS = plan.cuts.filter(c => ['well', 'shaft', 'light', 'cargo', 'lift', 'stairs'].includes(c.kind)).map(c => ({c, x: [Math.min(...c.outline.map(p => p[0])), Math.max(...c.outline.map(p => p[0]))]}));
const hole = (d, x, y) => CUTS.some(({c, x: X}) => c.deck === d && x > X[0] && x < X[1] && inside(c.outline, x, y) && toEdge(c.outline, [x, y]) > .02);
const DZ = ['G', 'F', 'E', 'D', 'C', 'B', 'A', 'boat'], inHole = (x, y, z) => { let d = null; for (const k of DZ) if (deckZ(k, x) - .1 < z) d = k; if (!d || !hole(d, x, y)) return false; const up = UP[d]; return !up || z < deckZ(up, x) - .75 || hole(up, x, y); };
const bent = path => work({id: 'el/signs/try', sys: 'el', what: 'cable', path, size: D, strand: .007, bend: BEND}).bad;
// Every straight run of the way is pushed as a whole against what it lies on. The two ends stay where they are.
function tight(path, half, near, may = null /* asked after each push: a run that would touch steel stays where it was */) {
  const P = path.map(p => [...p]), cost = (i, j) => { let n = 0; for (let m = Math.max(1, i); m <= Math.min(P.length - 1, j + 1); m++) { const a = P[m - 1], b = P[m], l = hyp(...b.map((v, k) => v - a[k])), c = Math.max(1, Math.ceil(l / .15)); for (let q = 0; q <= c; q++) { const f = Math.min(.2, near(a.map((v, k) => v + (b[k] - v) * q / c), .12).far); n += (Math.max(0, f - half - FREE + .008) * 20 + Math.max(0, .014 - f) * 20 /* its own half and a little: the steel is no pillow */) * l / (c + 1); } } return n; };
  for (let turn = 0; turn < 2; turn++) for (const k of [2, 0, 1]) for (let i = 1; i < P.length - 1; i++) {
    let j = i; const level = m => { const v = P[m + 1].map((c, q) => Math.abs(c - P[m][q])), l = Math.hypot(...v); return v[k] < .05 * l; }; while (j + 1 < P.length - 1 && level(j)) j++;
    if (level(i - 1) || j < P.length - 1 && level(j)) if (i === 1 && level(0) || j === P.length - 2 && level(j)) { i = j; continue; }
    if (j >= P.length - 2 && hyp(P.at(-1)[0] - P.at(-2)[0], P.at(-1)[1] - P.at(-2)[1]) > .05) { i = j; continue; } // the last leg over to the stem keeps its corner
    const poor = () => bent(P).length, bends = poor(), was = P.slice(i, j + 1).map(p => p[k]); let best = cost(i, j), d = 0; for (const e of [.01, -.01, .02, -.02, .03, -.03, .04, -.04, .05, -.05, .06, -.06]) { was.forEach((v, m) => { P[i + m][k] = v + e; }); const c = cost(i, j) + Math.abs(e) * .02; if (c < best - 1e-6 && poor() <= bends) { best = c; d = e; } } was.forEach((v, m) => { P[i + m][k] = r4(v + d); }); if (d && may && !may(P)) { was.forEach((v, m) => { P[i + m][k] = r4(v + d / 2); }); if (!may(P)) was.forEach((v, m) => { P[i + m][k] = v; }); } i = j;
  } return P;
}
const ENDS = [[0, 0, 0], [0, 0, -.05], [.1, 0, 0], [-.1, 0, 0], [0, .1, 0], [0, -.1, 0], [.2, 0, 0], [-.2, 0, 0], [0, .2, 0], [0, -.2, 0], [0, 0, .05], [.1, 0, .05], [-.1, 0, .05], [0, .1, .05], [0, -.1, .05]]; // the lattice has an end free of the beam beside the stem or a little under it
const laid = [], lost = [];
// `only`: parts of ids with commas, or `lost`: what had no way last time. The others of the list stay and are in the way.
const before = only && existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : null, gone = new Set((before?.lost ?? []).map(q => q.id)), wanted = id => only === 'lost' ? gone.has(id) : only.split(',').some(t => id.includes(t));
const rest = (before?.entries ?? []).filter(e => e.path && !wanted(e.id)); for (const e of rest) W.layRun(W.work(e, 'electrical', () => {}));
// The boxes of the signs themselves: no cable lies across the glass, not even that of the sign.
const cases = hangs().filter(s => s.kind === 'box').map(s => ({id: s.id, p: s.p, n: [Math.cos(s.turn), Math.sin(s.turn)], w: sizeOf(s).w / 2, d: caseOf(s).deep / 2, h: caseOf(s).high / 2}));
const inCase = (x, y, z, m = .03) => cases.find(c => { const v = [x - c.p[0], y - c.p[1]], u = z - c.p[2]; return u > -c.h - m && u < c.h + .008 && Math.abs(v[0] * c.n[0] + v[1] * c.n[1]) < c.d + (u < c.h ? .6 : m) /* nor before the glass, on either side */ && Math.abs(v[1] * c.n[0] - v[0] * c.n[1]) < c.w + m; });
const across1 = w => { for (let i = 1; i < w.line.length; i++) { const a = w.line[i - 1], v = w.line[i].map((c, k) => c - a[k]), n = Math.ceil(hyp(...v) / .02) || 1; for (let k = 0; k <= n; k++) { const q = a.map((c, j) => c + v[j] * k / n), c = inCase(...q, .012); if (c) return [{t: `the box of ${c.id}`, at: q}]; } } return []; };
for (const s of hangs().filter(s => s.kind === 'box')) {
  const id = `el/signs/${idOf(s.id).slice(6)}`; if (only && !wanted(id)) continue;
  const top = stemOf(s).map((v, k) => k === 2 ? v - (s.hang > .1 ? .035 : .013) : v); /* in at the side of the stem, close under the beam; between box and beam there may be only .05 */ let done = null; const why = [];
  for (const {e: box, far, at} of [...line(s), ...boxes(s).slice(0, 3), ...boxes(s, OVER[s.d]).slice(0, 2)]) {
    const J = at ?? box.joints.out, bars = [], dead = new Set(), ref = x => headAt(s.d, x), wall = across(s.d, s.p[1]).map(b => b.x), hold = holds(J, top, s.d), bar = (x, y, z) => !(hyp(x - J[0], y - J[1]) < .3 || hyp(x - top[0], y - top[1], z - top[2]) < .3) && (hold.on(x, y, z) > HOLD && !(process.env.LOOSE && [.05, .1, .15, .2].some(h => hold.on(x, y, z + h) < .06)) /* LOOSE: also under the beams, where the casing reaches up to the panel */ || inHole(x, y, z)) || !!closedAt([x, y, z], s.stair || /LIFT|ELEVATOR/.test(s.text) ? ['lift'] : []) || !!inCase(x, y, z) || bars.some(q => hyp(x - q[0], y - q[1], z - q[2]) < q[3]) || wall.some(b => (b - s.p[0]) * (b - x) < 0 && Math.abs(b - s.p[0]) > .1);
    const free = [{id: box.id, p: J, r: .3}, ...[...all, ...laid].filter(o => o.path && (list(o.from).includes(box.id) || list(o.to).includes(box.id))).map(o => ({id: o.id, p: J, r: .22}))];
    for (let t = 0; t < +(process.env.TRIES ?? 6) && !done; t++) {
      const o = {ref, d: D, r: BEND, free, bar, starts: [{p: W.snap(J, ref)}], goals: ENDS.map(v => ({p: W.snap(top.map((c, k) => c + v[k]), ref)})).filter(g => !dead.has(String(g.p)) && !inCase(...g.p, 0) && g.p[2] > s.p[2] + caseOf(s).high / 2 - .02 &&W.isFree(g.p.map(c => c - .02), g.p.map(c => c + .02), free))}; if (!o.goals.length) { why.push(`the foot of the stem is not free: ${W.whatMeets(top.map(c => c - .02), top.map(c => c + .02)).slice(0, 3).join(' | ')}`); break; } let r = null; for (const [greed, most, guide] of [[1.2, 2e5, true], [1.6, 3e5, true], [1.8, 4e5, false], [3, 6e5, false], [2.5, 3e6, true]]) if (r = W.route({...o, greed, most, guide})) break;
      if (!r) { why.push(`${box.id}: no way, nearest ${JSON.stringify(W.route.near?.at)}, left ${W.route.near?.left} open ${W.route.near?.open}`); break; }
      const e = {id, sys: 'el', what: 'cable', from: [box.id], path: tight(ends(r.path, J, top), CASE, hold.near), size: D, strand: .007 /* lead and return side by side */, bend: BEND, hold: {by: 'clip', every: .6, dir: [0, 0, 1], reach: .3}, fails: ['wet', 'cut'], amps: .6, serves: 1, status: 'inferred', evidence: 'Shipbuilder 1911, p0304: from the lamp boxes of each deck to its lamps', note: `Lead and return in one lead sheath, from the ${at ? 'line of the deck lamps' : 'box'} ${far.toFixed(0)} m away to the rosette of a stem of the sign. Box and way inferred.`, laid: 'signs'};
      if (process.env.TELL) say(JSON.stringify({goals: o.goals.map(g => g.p), way: r.path.slice(-4), path: e.path.slice(-4), top}));
      let bad = trouble(e); if (bad.length) { const loose = {...e, path: ends(r.path, J, top)}, b = trouble(loose); if (b.length < bad.length) { e.path = b.length ? loose.path : tight(loose.path, CASE, hold.near, P => !trouble({...e, path: P}).length); bad = b; } } /* pushed into the steel: then as it was found */ if (!bad.length) { const w = work(e), holes = passes(w).filter(c => !c.open).map(c => ({what: c.name, at: c.p.map(r4), by: 'steel tube filled with bitumen', d: r4(D + .03)})); if (holes.length) e.through = holes;
        // Where passengers may look no cable is seen: those legs lie in a wood casing. Bare only in crew's spaces and on the open deck.
        e.cased = e.path.slice(1).flatMap((q, i) => { const p = e.path[i], n = Math.max(2, Math.ceil(hyp(q[0] - p[0], q[1] - p[1]) / .3)); return Array.from({length: n + 1}, (_, k) => W.kindAt(s.d, p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n)).every(k => k === W.T.CREW || k === W.T.AIR) && ![0, .5, 1].some(k => /first|second|saloon|entrance|smoking|lounge|reading/i.test(roomAt(s.d, p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k)?.name ?? '')) /* a bath of the passengers is no crew's place */ ? [] : [i]; });
        done = {e, w, near: hold.near}; break; }
      why.push(`${box.id}: ${bad.slice(0, 3).map(b => b.t + (b.at ? ' at ' + b.at.map(v => v.toFixed(2)).join(' ') : '')).join('; ')}`); const spots = bad.filter(b => b.at); if (bad.some(b => /^the leg/.test(b.t))) dead.add(String(r.end.p)); /* that end leaves no room for the last bend: another */ if (!spots.length) { if (dead.size) continue; bars.push([...e.path[Math.min(2, e.path.length - 1)], .12]); continue; } for (const b of spots) if (hyp(...b.at.map((v, k) => v - J[k])) > .12 && hyp(...b.at.map((v, k) => v - top[k])) > .12) bars.push([...b.at, .05 + .03 * t]);
    }
    if (done) break;
  }
  if (!done) { lost.push({id, sign: s.id, text: s.text, why: why.slice(-4)}); say(`${id}: NO WAY. ${why.slice(only ? 0 : -3).join(' | ')}`); continue; }
  laid.push(done.e); W.layRun(W.work(done.e, 'electrical', () => {})); say(`${id}: ${done.w.length.toFixed(1)} m from ${done.e.from[0]}, ${done.e.path.length} points${why.length ? ', after ' + why.length + ' tries' : ''}${((F, n) => n ? `; ${n.toFixed(2)} m FREE: ${F.map(q => `${q.long.toFixed(2)} by ${q.off.toFixed(2)} at ${q.at.map(v => v.toFixed(2)).join(' ')}`).join(', ')}` : '')(...(F => [F, F.reduce((n, q) => n + q.long, 0)])(freeOf(done.e.path.slice(seenFrom(done.e)), CASE, done.near)))}`);
}
// The same check as in the build: joints, bends, sources.
const lit = laid.map(e => ({id: `${e.id}/lamp`, sys: 'el', what: 'lamp', at: e.path.at(-1), from: [e.id], fails: ['wet', 'cut'], status: e.status, evidence: e.evidence, note: 'The lamps in the box of the sign.'}));
const mine = new Set([...laid, ...lit].map(e => e.id)), faults = resolve([...all, ...laid, ...lit]).faults.filter(f => mine.has(f.split(': ')[0])); for (const f of faults.slice(0, 20)) say(`FAULT ${f}`); say(`${faults.length} faults in the network check`);
const old = only && existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : null, fresh = new Set([...laid, ...lost].map(e => e.id));
writeFileSync(OUT, JSON.stringify({who: 'signs', by: 'crew/tools/signs-wires.mjs', note: 'Leads of the lit signs. Boxes and ways inferred.', lost: [...old?.lost.filter(e => !fresh.has(e.id)) ?? [], ...lost], entries: [...old?.entries.filter(e => !fresh.has(e.id.replace(/\/lamp$/, ''))) ?? [], ...laid, ...lit]}, null, 1));
say(`${laid.length} leads, ${lost.length} without a way, ${laid.reduce((n, e) => n + work(e).length, 0).toFixed(0)} m`);
