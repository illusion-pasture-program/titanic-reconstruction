// Lays the branches that the plant of the galleys and pantries still wanted: steam to the
// presses, stock pots, bains-marie and ovens and their drain back, waste from what had none,
// brine to the cold lockers, power to the mixers, peelers and small machines.
// Writes crew/runs/galley-branches.json, one of the LISTS of ship/networks.mjs.
//
//   node --max-old-space-size=8000 fresh/crew/tools/galley-branches-runs.mjs [out.json]
//
// What each machine needs stands in crew/runs/galleys.json (`needs`, `drain`); where it stands,
// in ship/trades/galleys-rule.mjs. A branch leaves the nearest main of its kind under the deck
// and rises through the floor under its machine, so nothing of it is seen in the room. The way
// round the steel and the other services is found by runs-way.mjs. No drawing shows these pipes:
// every way here is inferred.
import {readFileSync} from 'node:fs';
import {argv, writeFileSync} from './runs-lock.mjs';
import {LISTS, listOf} from '../../ship/networks.mjs';
import {passes, resolve, work} from '../../ship/systems.mjs';
import {ZONES, plan4} from '../../ship/trades/galleys-rule.mjs';
import {bodies, gap as gapOf, looked} from './steel-cross.mjs';
import {doorways} from './doorways.mjs';
import {bitsOf, clashes, counts, flangeBits} from './runs-clash.mjs';
import {holes} from './runs-finish.mjs';
import {way} from './runs-way.mjs';

const OWN = 'galley-branches', OUT = argv[2] ?? new URL(`../runs/${OWN}.json`, import.meta.url), r4 = v => +v.toFixed(4);
const t0 = Date.now(), say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s', ...a);
const plant = JSON.parse(readFileSync(new URL('../runs/galleys.json', import.meta.url), 'utf8')).plant;
const others = LISTS.filter(n => n !== OWN).flatMap(n => [...listOf(n).values()]), byId = new Map(others.map(e => [e.id, e])), lines = others.filter(e => e.path);
const at = new Map(); for (const [id] of ZONES) for (const c of plan4(id).stand) if (c.plant) at.set(c.plant, [...at.get(c.plant) ?? [], c]);
const inside = (P, x, y) => { let o = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) o = !o; return o; };

// --- the kinds of branch -------------------------------------------------------------------------
// `main`: what it may leave. `side`: how far from the middle of the machine, along its front, its
// foot stands. `far`: how long a way is sought at the most.
const STEAM = /^steam\/(galley-(p|s)(-fwd|-aft|-block)?|galley-(2nd|restaurant|third)|windlass|aux-(port|stbd))$/, BACK = /^steam\/(galley-return(-p)?|aux-exhaust-(port|stbd)|pool-return|plant\/return\/.*)$/, LONGEST = +(process.env.EACH ?? 45) * 1000; // so long is a way sought for one branch
const KINDS = {
  steam: {sys: 'steam', what: 'branch', main: e => STEAM.test(e.id) || e.id.startsWith('steam/plant/steam/'), size: .048, bore: .025, side: .14, far: 26, lie: .10, evidence: 'Shipbuilder 1911, p. 101: worked by steam'},
  return: {sys: 'steam', what: 'branch', main: e => BACK.test(e.id), size: .034, bore: .019, side: -.14, far: 26, lie: .08, back: true, evidence: 'The drain of a steam jacket goes back to the feed; inferred'},
  waste: {sys: 'waste', what: 'branch', main: e => e.sys === 'waste' && !/vent|wc|closet|soil|scupper|bath/i.test(e.id) && (e.size ?? 0) >= .06 && !e.inside, size: .061, bore: .051, side: 0, far: 16, fall: .012, back: true, evidence: 'The machine stands on the plan or in the list of the galleys; no source gives the way of its waste'},
  brine: {sys: 'salt', what: 'branch', main: e => /^salt\/(brine-(flow|feed|feed-fore|return|delivery)$|plant\/brine)/.test(e.id), size: .07, bore: .025, side: .26, far: 34, evidence: 'Shipbuilder 1911, p. 103: brine from the refrigerating plant to the cold lockers of the pantries and bars'},
  el: {sys: 'el', what: 'cable', main: e => e.sys === 'el' && !/\/(lead|lamps?|bell|smoke)|lamp|tray|in-tray|\/em\/|^el\/fan\//.test(e.id), size: .018, side: .30, far: 22, evidence: 'Shipbuilder 1911, p. 101: electrically driven'},
};
for (const [k, side] of [['drink', .2], ['hot', -.2]]) KINDS[k] = {sys: 'fresh', what: 'branch', main: e => e.id.startsWith(`fresh/${k}/`) && !e.inside && (e.size ?? 0) >= .02, size: .027, bore: .019, side, far: 16, evidence: 'A sink of the pantry has hot and cold water; the way is inferred'};
const NEED = {freshCold: 'drink', freshHot: 'hot', steam: 'steam', exhaust: 'return', brine: 'brine', el: 'el'};
// What an existing run gives a machine: by its name, or because it says so.
const has = (id, k) => lines.some(e => (e.id.endsWith(id.replace('galley/', '/galley/')) || [e.from, e.to].flat().includes(id)) && (k === 'waste' ? e.sys === 'waste' : k === 'el' ? e.sys === 'el' : k === 'brine' ? /brine/.test(e.id) : k === 'drink' ? /^fresh\/(drink|cold)/.test(e.id) : k === 'hot' ? /^fresh\/hot/.test(e.id) : k === 'return' ? BACK.test(e.id) : e.sys === 'steam' && !BACK.test(e.id)));
// Two machines have their waste by the pipe of the plan data that ends under them.
const near = (cs, k) => k === 'waste' && lines.some(e => e.sys === 'waste' && !/vent|wc/.test(e.id) && [e.path[0], e.path.at(-1)].some(p => cs.some(c => p[2] > c.z - .6 && p[2] < c.z + 1 && inside(c.poly, p[0], p[1]))));

// --- what stands in the way -----------------------------------------------------------------------
const solids = [...looked(), ...doorways()].flatMap(m => bodies(m).map(b => b.lo ? b : null).filter(Boolean)), W = new Map(), workOf = e => W.get(e) ?? W.set(e, work(e)).get(e), all = lines.filter(counts);
say(`${solids.length} pieces of steel, ${all.length} runs`);
const bits = []; for (const e of all) for (const b of [...bitsOf(workOf(e), 0, .3), ...flangeBits(workOf(e))]) bits.push({...b, e, pipe: true});
const laid = []; // our own, as they come

const sub = (a, b) => a.map((v, k) => v - b[k]), len = v => Math.hypot(...v), mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
// Places on a main where a branch may leave it, the nearest first.
function roots(kind, T) {
  const out = []; for (const e of [...lines, ...laid]) if (kind.main(e)) { const L = workOf(e).line; for (let i = 1; i < L.length; i++) { const l = len(sub(L[i], L[i - 1])), n = Math.max(1, Math.ceil(l / .25)); for (let k = 0; k <= n; k++) {
    const p = mix(L[i - 1], L[i], k / n), v = sub(p, T), d = Math.abs(v[0]) + Math.abs(v[1]) + Math.abs(v[2]); if (d > kind.far || Math.min(len(sub(p, L[0])), len(sub(p, L.at(-1)))) < .12) continue; if (kind.fall && T[2] - .12 - p[2] < (Math.abs(v[0]) + Math.abs(v[1])) * kind.fall + .1) continue;
    out.push({e, p, d: d + (kind.fall ? 0 : Math.max(0, p[2] - T[2]) * 2)}); } } }
  out.sort((a, b) => a.d - b.d); const few = []; for (const o of out) { if (few.every(q => len(sub(q.p, o.p)) > .7)) few.push(o); if (few.length > 9) break; } return few;
}
function lay(id, k, cs) {
  const kind = KINDS[k], r = kind.size / 2, bend = k === 'el' ? .11 : Math.max(.05, kind.size * 1.1), tries = [];
  for (const c of [...cs].sort((a, b) => b.l - a.l)) for (const du of [0, .12, -.12, .3, -.3]) for (const dv of [0, -.15, .15]) { const u = kind.side + du, x = c.x - Math.sin(c.a) * u + Math.cos(c.a) * dv, y = c.y + Math.cos(c.a) * u + Math.sin(c.a) * dv; if (inside(c.poly, x, y)) tries.push([x, y, c.z + (k === 'waste' ? .10 : .16)]); }
  const pairs = tries.slice(0, 9).flatMap((T, i) => roots(kind, T).slice(0, 5).map((q, j) => ({T, q, v: q.d + i * .4 + j * .3}))).sort((a, b) => a.v - b.v), until = Date.now() + LONGEST;
  for (const {T, q} of pairs) {
    if (Date.now() > until) break; const S = q.p, near = b => [0, 1, 2].every(a => b.hi[a] > Math.min(S[a], T[a]) - 1.8 && b.lo[a] < Math.max(S[a], T[a]) + 1.8), reach = Math.max(.10, 2.2 * (r + (q.e.size ?? .1) / 2)) + .06;
    const body = [...solids.filter(near), ...bits.filter(b => near(b) && !(b.e === q.e && len(sub(mix(b.a, b.b, .5), S)) < reach + len(sub(b.a, b.b)) / 2))];
    const a = kind.back ? T : S, z = kind.back ? S : T, names = new Set(); for (const c of passes({line: [[S[0], S[1], S[2]], [S[0], S[1], T[2]], T]})) names.add(c.name); for (const c of passes({line: [[S[0], S[1], T[2]], [S[0], T[1], T[2]], T]})) names.add(c.name);
    const P = way({S: a, T: z, into: kind.back ? [0, 0, -1] : null, out: kind.back ? null : [0, 0, 1], r, bend, fall: kind.fall ?? null, solids: body, names, room: 1.3, most: 90000}); if (!P) continue;
    const run = {id: `${kind.sys}/plant/${k}/${id.replace('galley/', '')}`, sys: kind.sys, what: kind.what, from: kind.back ? [id] : [q.e.id], to: kind.back ? [q.e.id] : [id], path: P.map(p => p.map(r4)), bend: r4(bend), size: kind.size, ...kind.bore && {bore: kind.bore}, ...kind.fall && {fall: kind.fall}, hold: {by: 'clip', every: 1.2, dir: [0, 0, 1], reach: .7}, seen: [], fails: ['cut'], status: 'inferred', evidence: kind.evidence, note: 'Laid by rule under the deck: crew/tools/galley-branches-runs.mjs', laid: 'galleys'};
    if (work(run).bad?.length) continue; const hit = clashes([...all, ...laid, run], {only: new Set([run.id])}); if (hit.length) continue;
    return run;
  }
  return null;
}

// --- all of them --------------------------------------------------------------------------------
const things = new Map(), lost = [], count = {};
const wanted = []; for (const p of plant) {
  const cs = at.get(p.id); if (!cs) { lost.push(`${p.id}: it does not stand`); continue; }
  for (const k of [...new Set([...p.needs.map(n => NEED[n]).filter(Boolean), ...p.drain ? ['waste'] : []])]) if (!has(p.id, k) && !near(cs, k)) { const T = [cs[0].x, cs[0].y, cs[0].z + .15]; wanted.push({p, k, cs, d: roots(KINDS[k], T)[0]?.d ?? 99}); }
}
say(`${wanted.length} branches wanted`);
// KEEP=<list>: what an earlier run laid stays where it still ends in its machine and clears the rest, so that a longer EACH goes to what is left.
const kept = new Map(); if (process.env.KEEP) { const was = JSON.parse(readFileSync(process.env.KEEP, 'utf8')).runs.filter(e => e.path); for (const {p, k, cs} of wanted) { const id = `${KINDS[k].sys}/plant/${k}/${p.id.replace('galley/', '')}`, e = was.find(e => e.id === id); if (!e || k === 'el' && e.bend < .108) continue; const q = KINDS[k].back ? e.path[0] : e.path.at(-1); if (cs.some(c => inside(c.poly, q[0], q[1]))) kept.set(id, e); }
  for (const h of clashes([...all, ...kept.values()], {only: new Set(kept.keys())})) for (const id of [...kept.keys()]) if (JSON.stringify(h).includes(`"${id}"`)) kept.delete(id);
  for (let more = true; more;) { more = false; for (const [id, e] of kept) if (![e.from, e.to].flat().every(q => at.has(q) || at.has(q.replace(/-(steam|return|waste|brine|el|drink|hot)$/, '')) || byId.has(q) || kept.has(q))) { kept.delete(id); more = true; } } say(`${kept.size} kept`); wanted.forEach(w => { w.kept = kept.get(`${KINDS[w.k].sys}/plant/${w.k}/${w.p.id.replace('galley/', '')}`); }); wanted.sort((a, b) => !a.kept - !b.kept); }
for (const {p, k, cs, kept: old} of wanted.sort((a, b) => !a.kept - !b.kept || a.d - b.d)) { // the nearest first: the next may leave it
  {
    const run = old ?? (LONGEST && new RegExp(process.env.ONLY ?? '.').test(k) ? lay(p.id, k, cs) : null); if (!run) /* EACH=0 lays nothing new */ { lost.push(`${p.id}: no way for ${k}`); say(`${p.id} ${k}: none`); continue; }
    laid.push(run); W.set(run, work(run)); for (const b of [...bitsOf(workOf(run), 0, .3), ...flangeBits(workOf(run))]) bits.push({...b, e: run, pipe: true}); count[k] = (count[k] ?? 0) + 1; say(run.id, `${workOf(run).along?.at(-1)?.toFixed(1)} m from ${run.from[0]} to ${run.to[0]}`);
    // A machine that other lists have already, with its joints elsewhere: the connection is a thing of its own on it.
    const known = byId.get(p.id), end = KINDS[k].back ? run.path[0] : run.path.at(-1); if (known && ![known.at, ...Object.values(known.joints ?? {})].some(q => Array.isArray(q) && len(sub(q, end)) < .01)) {
      const id = `${p.id}-${k}`, key = KINDS[k].back ? 'from' : 'to'; run[key] = run[key].map(q => q === p.id ? id : q); things.set(id, {id, sys: KINDS[k].sys, what: `connection of the ${p.kind.split(',')[0]}`, at: end, joints: {[k]: end}, from: KINDS[k].back ? ['hand'] : [run.id], fails: ['wet'], status: 'inferred', evidence: p.evidence, laid: 'galleys'});
    } else if (!known) { const c = cs[0], t = things.get(p.id) ?? {id: p.id, sys: k === 'el' ? 'el' : 'steam', what: p.kind.split(',')[0], at: [c.x, c.y, c.z].map(r4), joints: {}, from: [], fails: ['wet'], status: 'inferred', evidence: p.evidence, laid: 'galleys'}; t.joints[k] = KINDS[k].back ? run.path[0] : run.path.at(-1); if (!KINDS[k].back) t.from.push(run.id); things.set(p.id, t); }
  }
}
for (const t of things.values()) if (!t.from.length) { const own = lines.filter(e => e.id.endsWith(t.id.replace('galley/', '/galley/')) && e.sys !== 'waste').map(e => e.id); t.from = own.length ? own : ['hand']; if (t.sys === 'steam' && !t.joints.steam) t.sys = 'waste'; }
// The pipes of other lists that name the machine have a joint on it where they end.
for (const t of things.values()) for (const id of t.from) { const e = byId.get(id); if (e?.path) t.joints[id.split('/').slice(0, 2).join('-')] = [e.path[0], e.path.at(-1)].sort((a, b) => len(sub(a, t.at)) - len(sub(b, t.at)))[0]; }
// --- smoke of the third-class galley ----------------------------------------------------------------
// The boiler casing begins at y -7.7 on F, beside the galley, and the uptake of funnel 3 stands in it:
// the smoke goes under the deckhead over the ovens, through the plate of the casing and into the box
// of the uptake, whose side lies at y -2.42 there (rooms/machinery-boilers.mjs). It meets no room of
// E or D. Inferred: no source gives a way. The crew's range on C has none: photographs show no pipe
// on the forecastle, and the plans none on B or C.
{
  const one = id => at.get('galley/' + id)?.[0], R = one('f-range'), ovens = ['f-oven-9.65', 'f-oven-8.35'].map(one), SIDE = -2.42, evidence = 'Paul Lee, annotated F deck plan (modern), for the range and ovens; Shipbuilder 1911, Plate VI, for the uptake', note = 'Way inferred: no source gives one. crew/tools/galley-branches-runs.mjs';
  if (R && ovens.every(Boolean)) {
    const x = R.x - R.d / 2 + .19, z = R.z + 1.97 /* under the girder at y -8.5, whose foot is 2.12 up */, o = {sys: 'air', what: 'duct', hold: {by: 'hanger', every: 2.4, dir: [0, 0, 1], reach: 1.2}, seen: ['f-third-galley'], fails: ['cut'], status: 'inferred', evidence, note, laid: 'galleys'};
    const start = [[x, R.y, R.z + .85], [x, R.y, z]], turn = [x, -7.35, z], r = .13, near = b => b.hi[0] > 105 && b.lo[0] < 112 && b.hi[1] > -13 && b.lo[1] < -1 && b.hi[2] > 12 && b.lo[2] < 15;
    // Where along the side of the uptake the shortest way ends.
    const long = P => P.reduce((t, p, i) => t + (i ? len(sub(p, P[i - 1])) : 0), P.length * .3), ends = [108.8, 109.1, 109.4, 109.7, 110.0].map(q => { const T = [q, SIDE, z]; return way({S: turn, T, into: [0, 1, 0], out: [0, 1, 0], r, bend: .26, solids: [...solids.filter(near), ...bits.filter(near)], names: new Set(passes({line: [turn, T]}).map(c => c.name)), room: 1, most: 200000}); }).filter(Boolean).sort((a, b) => long(a) - long(b)), P = ends[0];
    if (!P) lost.push('galley/f-range: no way for the flue');
    else {
      const all4 = [...start, ...P].filter((p, i, a) => !i || i === a.length - 1 || len(sub(p, a[i - 1])) > .001).map(p => p.map(r4)), line = all4.filter((p, i, a) => { if (!i || i === a.length - 1) return true; const u = sub(p, a[i - 1]), v = sub(a[i + 1], p); return Math.abs(u.reduce((t, c, k) => t + c * v[k], 0) / len(u) / len(v)) < .99999; });
      const main = {id: 'galley/flue/third', ...o, from: ['galley/f-range'], to: ['galley/uptake-3'], path: line, bend: .26, size: 2 * r}, own = [main];
      ovens.forEach((c, i) => own.push({id: `galley/flue/third-oven-${i + 1}`, ...o, from: [c.plant], to: [main.id], path: [[x, c.y, c.z + 1.66], [x, c.y, z]].map(p => p.map(r4)), bend: .2, size: .2}));
      for (const h of clashes([...all, ...laid, ...own], {only: new Set(own.map(e => e.id))})) say('flue meets', JSON.stringify(h).slice(0, 260));
      for (const s of solids.filter(near)) for (let i = 1; i < line.length; i++) { const g = gapOf(line[i - 1], line[i], s, r + .01).off; if (g < r) say('flue in steel', s.name ?? s.id ?? '', g.toFixed(3), JSON.stringify([s.lo, s.hi])); }
      laid.push(...own); things.set('galley/uptake-3', {id: 'galley/uptake-3', sys: 'air', what: 'socket on the uptake of funnel 3', at: line.at(-1), joints: {'flue-third': line.at(-1)}, from: [main.id], fails: ['cut'], status: 'inferred', evidence, laid: 'galleys'});
      for (const [c, e] of [[R, main], [ovens[0], own[1]], [ovens[1], own[2]]]) things.set(c.plant, {...(things.get(c.plant) ?? {id: c.plant, sys: 'air', what: c.prop === 'range' ? 'range' : 'oven', at: [c.x, c.y, c.z].map(r4), from: ['hand'], fails: ['wet'], status: 'inferred', evidence, note: 'Fired by hand; its smoke goes to the flue.', laid: 'galleys'}), joints: {...things.get(c.plant)?.joints, [e.id.replace('galley/flue/', 'flue-')]: e.path[0]}});
      say('flue', JSON.stringify(line));
    }
  }
}
// --- breeches of the bake house: from both ovens and the pastry range into the foot of galley/flue/bake
// (78.4, 5.1). Inferred: no source shows them.
{
  const f = at.get('galley/bake-range')?.[0], x = 78.4, y = 5.1, z = 18.354, o = {sys: 'air', what: 'duct', hold: {by: 'hanger', every: 2.4, dir: [0, 0, 1], reach: 1.2}, seen: ['d-bake'], fails: ['cut'], status: 'inferred', evidence: 'Shipbuilder 1911, p. 101, for the ovens; Paul Lee, annotated D deck plan (modern), for their places', note: 'Breeches inferred: no source shows them.', laid: 'galleys', to: ['galley/flue/bake']};
  const put = (n, path, size) => laid.push({id: 'galley/flue/bake-' + n, ...o, from: ['galley/bake-' + n], path: path.map(p => p.map(r4)), bend: size, size});
  // All below z 18.654, where the bend of the great pipe begins; its foot is at z 18.47.
  put('perkins', [[x, y + .62, z - .11], [x, y + .62, z + .116], [x, y, z + .116]], .22); put('tube', [[x, y - .62, z - .11], [x, y - .62, z + .116], [x, y, z + .116]], .22);
  if (f) put('range', [[f.x + .33, y, f.z + .8], [f.x + .33, y, z + .116], [x, y, z + .116]], .20);
  // All three meet in one point, the soot box under the great pipe: each is the joint of the others.
  const three = laid.filter(e => /^galley\/flue\/bake-/.test(e.id)); three.forEach((e, i) => { e.to = ['galley/flue/bake', ...three.slice(0, i).map(q => q.id)]; });
  // The ovens themselves are entered by runs-links.mjs.
}
const runs = [...laid, ...things.values()]; holes(runs);
writeFileSync(OUT, `{"role": "galley-branches", "about": "Branches to the plant of the galleys and pantries, by crew/tools/galley-branches-runs.mjs. All inferred.", "count": ${JSON.stringify(count)}, "lost": ${JSON.stringify(lost)}, "runs": [\n${runs.map(r => JSON.stringify(r)).join(',\n')}\n]}\n`);
const {faults} = resolve([...others, ...runs]), mine = faults.filter(e => runs.some(r => e.startsWith(r.id + ':')));
say(JSON.stringify(count), `${lost.length} lost:`, lost.join('; ')); if (mine.length) say('faults:', mine.slice(0, 20).join('\n'));
