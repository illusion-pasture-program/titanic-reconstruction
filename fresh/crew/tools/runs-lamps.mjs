// The leads to the lamps that hang from a ceiling, as pipes of their own: from the box of
// the room up into the space over the plaster, and there from lamp to lamp.
//
//   node fresh/crew/tools/runs-lamps.mjs            says what it finds
//   node fresh/crew/tools/runs-lamps.mjs write      and puts it into crew/runs/electrical.json
//
// Where the lamps hang is not typed here: the room is drawn, and the hooks are taken from
// it. What a picture shows is the lamp; the pipe over the plaster is in no source and is
// `inferred`. Rules (brief how-she-was-routed.md): athwart in the bay between two beams, over
// the girders; along the ship under the beams or beside a girder, over the plaster; clear of
// steel and of every other run; each lamp from the nearest place of what is laid.
import {existsSync, readFileSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {steelUnder} from '../../ship/lay.mjs';
import {drawn} from './networks.mjs';
import {bodies, looked} from './steel-cross.mjs';
import {bitsOf, counts} from './runs-clash.mjs';
import {way} from './runs-way.mjs';
import {entries} from '../../ship/networks.mjs';
import {work} from '../../ship/systems.mjs';
import {deckZ} from '../../ship/plan.mjs';
import {add, sub, mul, dot, len} from '../../ship/core.mjs';

const ROOMS = [{
  id: 'smoke', module: 'smoking', box: 'el/box/A-M-L-s', kinds: /^smoke\/electrolier-(\d)/, names: ['deck boat'], least: .6 /* over the deck of the boats: so high does the ceiling lie */,
  // Out of the box and up in the wall to over the plaster.
  rise: p => [p, [75.45, p[1], p[2]], [75.45, p[1], deckZ('boat', 75.45) + .665]] /* between the beams 60A and 59A */,
  why: 'Harland & Wolff H1548 and H1549 (the lamps); their leads are in no source',
}];
const RISE = .032, LINE = .016, r4 = p => p.map(v => Math.round(v * 1e4) / 1e4);
const FILE = new URL('../runs/electrical.json', import.meta.url), write = process.argv[2] === 'write', out = [];
const solids = looked().flatMap(m => bodies(m)), all = entries().filter(e => e.path && e.laid !== 'lamps');

for (const R of ROOMS) {
  const kept = process.env.FRESH_HOOKS && existsSync(process.env.FRESH_HOOKS) ? JSON.parse(readFileSync(process.env.FRESH_HOOKS, 'utf8')) : {} /* the hooks of an earlier drawing, while the rules here are worked on */;
  const hooks = kept[R.id] ??= (await drawn([R.module])).ship.placed.filter(q => R.kinds.test(q.kind)).map(q => ({p: r4(q.p), n: +R.kinds.exec(q.kind)[1]})); if (process.env.FRESH_HOOKS) writeFileSync(process.env.FRESH_HOOKS, JSON.stringify(kept));
  const beams = steelUnder('boat').beams.map(b => ({a: b.aft, b: b.fore})), beside = x => { const b = beams.find(b => x > b.a - .02 && x < b.b + .02); return !b ? x : x < (b.a + b.b) / 2 ? b.a - .03 : b.b + .03; };
  const box = entries().find(e => e.id === R.box), start = r4([box.at[0] - .1, box.at[1] - .06 /* outboard of the girder over it */, box.at[2]]), near = p => hooks.some(h => len(sub(h.p, p)) < 14);
  const pipes = all.filter(counts).flatMap(e => bitsOf(work(e))).filter(b => near(b.a)).map(b => ({...b, pipe: true}));
  const row = (id, path, size, from, to, note) => ({id, sys: 'el', what: 'conduit', path: path.map(r4), bend: Math.round(size * 3 * 1e3) / 1e3, size, from: [from], ...(to ? {to} : {}), hold: {by: 'clip', every: .9, dir: [0, 0, 1], reach: .3}, fails: ['cut'], status: 'inferred', evidence: R.why, note, under: .1, laid: 'lamps'});
  const tree = [row(`el/${R.id}/rise`, R.rise(start), RISE, R.box, null, 'Up in the wall to over the plaster; the leads of all lamps of the room lie in it.')], left = [...hooks], failed = [];
  box.joints = {...box.joints, [`${R.id}/rise`]: start};
  const mine = () => tree.flatMap(e => bitsOf(work(e), 0, .1).map(b => ({...b, pipe: true, by: e.id})));
  while (left.length) {
    // The lamp that lies nearest to what is laid already, from the nearest places there.
    const spots = tree.flatMap(e => { const L = e.path, o = []; for (let i = 1; i < L.length; i++) { const d = sub(L[i], L[i - 1]), l = len(d), n = Math.floor((l - .1) / .1); for (let k = 0; k <= n; k++) o.push({e, p: r4(add(L[i - 1], mul(d, (.05 + k * .1) / l))), u: mul(d, 1 / l)}); } return o; }).filter(s => s.p[2] > deckZ('boat', s.p[0]) - .1);
    const far = (s, h) => Math.abs(s.p[0] - h.p[0]) + Math.abs(s.p[1] - h.p[1]) + Math.abs(s.p[2] - h.p[2]);
    let pick = null; for (const h of left) for (const s of spots) { const d = far(s, h); if (!pick || d < pick.d) pick = {d, h}; } const {h} = pick; left.splice(left.indexOf(h), 1);
    // The hook is the end; the pipe comes to it from above, over the plaster.
    // Where the hook sits on the foot of a beam, the pipe ends at the side of that beam.
    const T = r4([beside(h.p[0]), h.p[1], h.p[2] + .012]); let got = null;
    if (!spots.length) spots.push({e: tree[0], p: tree[0].path.at(-1), u: [0, 0, 1]});
    const tries = [], sorted = spots.map(s => ({...s, d: far(s, h)})).sort((a, b) => a.d - b.d); for (const s of [{e: tree[0], p: tree[0].path.at(-1), d: far({p: tree[0].path.at(-1)}, h)}, ...sorted]) if (!tries.some(t => len(sub(t.p, s.p)) < .4)) tries.push(s);
    tries.sort((a, b) => a.d - b.d);
    for (const s of tries.slice(0, 14)) for (const room of [.6, 1.2]) {
      const S = s.p, lo = [0, 1, 2].map(k => Math.min(S[k], T[k]) - room - .5), hi = [0, 1, 2].map(k => Math.max(S[k], T[k]) + room + .5), sees = b => [0, 1, 2].every(k => b.hi[k] > lo[k] && b.lo[k] < hi[k]);
      const own = mine().filter(b => len(sub(mul(add(b.a, b.b), .5), S)) > .12), L = way({S, T, r: LINE / 2, bend: LINE * 3, solids: [...solids, ...pipes, ...own].filter(sees), names: new Set(R.names), least: h.p[2] > deckZ('boat', h.p[0]) ? R.least : null, room});
      if (!L) continue; const cost = L.slice(1).reduce((q, p, i) => q + len(sub(p, L[i])), 0) + .25 * L.length; if (!got || cost < got.cost) got = {cost, L, s}; break;
    }
    if (!got) { failed.push(h); continue; }
    const id = `el/${R.id}/lamp-${hooks.indexOf(h) + 1}`; tree.push(row(id, got.L, LINE, got.s.e.id, null, `To an electrolier of ${h.n} lights, over the plaster.`)); tree.at(-1).ends = 'lamp';
  }
  console.log(`${R.id}: ${hooks.length} lamps, ${tree.length - 1} leads, ${tree.reduce((s, e) => s + work(e).length, 0).toFixed(0)} m${failed.length ? '; no way to ' + failed.map(h => h.p.join(' ')).join(', ') : ''}`);
  const w = tree.filter(e => work(e).bad.length); if (w.length) console.log(' bends without room:', w.map(e => e.id).join(' ')); out.push({box, tree});
}
void dot;
if (write) {
  const file = JSON.parse(readFileSync(FILE, 'utf8')); file.entries = file.entries.filter(e => e.laid !== 'lamps');
  for (const {box, tree} of out) { const b = file.entries.find(e => e.id === box.id); b.joints = box.joints; for (const e of tree) { if (e.ends) { delete e.ends; const lamp = {id: e.id + '/hook', sys: 'el', what: 'lamp', at: e.path.at(-1), from: [e.id], fails: ['cut'], status: e.status, evidence: e.evidence, laid: 'lamps'}; file.entries.push(e, lamp); } else file.entries.push(e); } }
  writeFileSync(FILE, JSON.stringify(file)); console.log('written; now runs-finish.mjs');
}
