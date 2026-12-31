// The cables of the twelve stokehold fans: node fresh/crew/tools/cabin-wires-fans.mjs <electrical.json> [fan-joints.json] --as cabin-wires
//
// The Shipbuilder 1911, Figs 49 and 50: each motor has a controller of its own. The current goes from the
// box of the fan room to the controller (el/fan/cable/stoke-N/x/box) and from there to the motor
// (el/fan/cable/stoke-N/x, the one the fan `needs`). Where controllers and motors have their plugs is
// worked out by `air` from its models (out/air/fan-joints.json). The controllers' plugs look down 8.6 cm
// over the floor, so the cables lie under deck F and come up through it, as they did.
// Every bend has six diameters, the rule of systems.mjs for a cable. Each way is tried against everything
// in the lists (FRESH_RUNS) and against the steel; the first clean one is taken, else the one that
// touches least, and that is said. The ways are inferred. ONLY=stoke-3/p,stoke-5/s lays these anew and
// keeps the rest.
import {readFileSync} from 'node:fs';
import {argv, writeFileSync} from './runs-lock.mjs';
import {entries, overFlights} from '../../ship/networks.mjs';
import {passes, work} from '../../ship/systems.mjs';
import {deckZ} from '../../ship/plan.mjs';
import {clashes} from './runs-clash.mjs';
import {field} from './steel-cross.mjs';
import {FLIGHTS, up5, wire} from './cabin-wires-sizes.mjs';

const args = argv.slice(2).filter((a, i, l) => a !== '--as' && l[i - 1] !== '--as'), FILE = args[0], ENDS = args[1] ?? new URL('../../out/air/fan-joints.json', import.meta.url);
const j = JSON.parse(readFileSync(FILE, 'utf8')), J = JSON.parse(readFileSync(ENDS, 'utf8')), byId = new Map(j.entries.map(e => [e.id, e])), others = entries().filter(e => !byId.has(e.id)), r4 = v => +v.toFixed(4), list = v => v == null ? [] : [v].flat();
if (process.env.ONLY) for (const k of Object.keys(J)) if (!process.env.ONLY.split(',').includes(k)) delete J[k];
for (const k of Object.keys(J)) for (const id of [`el/fan/cable/${k}`, `el/fan/cable/${k}/box`, `el/fan/cable/${k}/motor`, `el/fan/controller/${k}`]) byId.delete(id); // laid anew
const steelHits = field(), kept = new WeakMap(), rooms = Object.values(J).map(q => q.stands), hereabouts = others.filter(e => rooms.some(r => [e.at, ...e.path ?? []].some(p => p && Math.abs(p[0] - r[0]) < 14) || e.path?.some((p, i) => i && (p[0] - r[0]) * (e.path[i - 1][0] - r[0]) < 0)));
const box = e => { let b = kept.get(e); if (!b) kept.set(e, b = boxOf(e)); return b; };
const boxOf = e => { const p = e.path ?? [e.at, ...Object.values(e.joints ?? {})].filter(Array.isArray), r = Math.max(...[e.size ?? 0].flat()) + .3; return [0, 1, 2].map(k => [Math.min(...p.map(q => q[k])) - r, Math.max(...p.map(q => q[k])) + r]); };
const inSteel = e => [...steelHits(e, work(e)).map(c => `steel ${c.steel} ${(c.deep * 1000).toFixed(0)} mm at ${c.at.map(v => v.toFixed(3)).join(' ')}`), ...overFlights(FLIGHTS, [e]).map(() => 'over a stair')];
const inRuns = e => { const B = box(e), set = [...hereabouts, ...byId.values()].filter(o => box(o).every(([a, b], k) => a < B[k][1] && b > B[k][0])), ids = new Set(set.map(o => o.id)); for (const o of [e, ...set.slice()]) for (const id of [...list(o.from), ...list(o.to)]) if (!ids.has(id) && byId.has(id)) { ids.add(id); set.push(byId.get(id)); }
  return clashes([...set, e], {only: new Set([e.id])}).map(c => `${c.a === e.id ? c.b : c.a} ${(c.deep * 1000).toFixed(0)} mm`); };
// The quick check, steel, comes first; the other runs are asked only of a way that can still win.
const best = offers => { let got = null, n = 0; for (const e of offers) { if (work(e).bad.length) continue; n++; let f = inSteel(e); if (got && f.length >= got.f.length) continue; f = [...f, ...inRuns(e)]; if (!got || f.length < got.f.length) got = {e, f}; if (!f.length) break; } return got && {...got, n}; };
const EV = 'Shipbuilder 1911, p0241, Figs 49 and 50, Olympic: Sirocco fan with its motor and the controller of it';
const done = new Map(); for (const [id, e] of byId) { const m = /^el\/fan\/cable\/stoke-(\d)\/[ps]\/box$/.exec(id); if (m) done.set(m[1], e.path[0]); }
let faulty = 0;
for (const [k, at] of Object.entries(J)) {
  const [, n] = /stoke-(\d)\/([ps])/.exec(k), B = byId.get(`el/box/stoke-fans-${n}`), amps = B.amps / 2, size = up5(2 * wire(amps)), bend = r4(6 * size), long = B.size[1] > B.size[0] ? 1 : 0, inn = B.joints.in, em = B.joints.em, hand = Math.sign(inn[long] - em[long]) || 1;
  // Where it leaves the box: one of the clamps beside the lead, so that no beam lies under it.
  const starts = [.20, .32, .26, .14, .38].map(v => { const q = [...inn]; q[long] = r4(inn[long] + hand * v); return q; }).filter(q => !done.has(n) || Math.abs(q[long] - done.get(n)[long]) > .055);
  // A plug with a beam right under it gives way to the spare one beside it.
  const clear = p => !steelHits({id: 'try', sys: 'el', path: [p, [p[0], p[1], r4(deckZ('F', p[0]) - .34)]], size}).length, spare = at['controller spare'],
    plugs = [at['controller in'], at['controller out'], spare, [r4(spare[0] + .02 * Math.sign(at.stands[0] - spare[0])), spare[1], spare[2]]].filter(clear); // the last: the spare one .02 nearer to the middle of the controller
  const first = clear(at['controller in']) ? at['controller in'] : plugs.find(p => p !== at['controller out']), second = plugs.find(p => p !== first && (p === at['controller out'] || !clear(at['controller out'])));
  if (!first || !second) throw Error(`${k}: no two plugs clear of the beams`);
  const ctl = `el/fan/controller/${k}`, feed = `el/fan/cable/${k}/box`; byId.set(ctl, {id: ctl, sys: 'el', what: 'switch', at: at.stands, joints: {in: first, out: second}, from: [feed], fails: ['wet', 'cut'], amps, status: 'sister', ship: 'Olympic', evidence: EV, note: 'Its place in the room and the plugs below it are inferred.', laid: 'cabin-wires'});
  const cable = (id, from, to, path) => ({id, sys: 'el', what: 'cable', path: path.map(p => p.map(r4)), bend, size, hold: {by: 'cleat', every: .45, dir: [0, 0, 1], reach: .4}, fails: ['wet', 'cut'], amps, status: 'inferred', evidence: EV, from: [from], to: [to], note: 'Lead and return together, under deck F and up through it. Way inferred.', laid: 'cabin-wires'});
  const lay = (id, from, to, offers) => { const g = best(function* () { for (const p of offers) yield cable(id, from, to, p); }()); if (!g) { faulty++; console.log(`${id}: NO WAY with room for its bends`); return; }
    const holes = passes(work(g.e)).filter(c => !c.open).map(c => ({what: c.name, at: c.p.map(r4), by: 'steel tube filled with bitumen', d: r4(size + .03)})); if (holes.length) g.e.through = holes; byId.set(id, g.e); if (g.f.length) faulty++; console.log(`${id}: ${work(g.e).length.toFixed(1)} m, ${amps} A, ${size}, bends ${bend}; ${g.f.length ? 'TOUCHES ' + g.f.slice(0, 5).join('; ') : 'clean'}, way ${g.n}`); };
  const [c, o, m] = [first, second, at.motor], floor = (x, d) => deckZ('F', x) - d;
  const LOW = [.34, .28, .40, .46, .52, .60, .70, .85, 1.0], SIDE = [.42, -.42, .55, -.55, .8, -.8, 1.2, -1.2];
  lay(feed, B.id, ctl, function* () {
    for (const a of starts) for (const d of LOW) { const p = (x, y) => [x, y, floor(x, d)], s = p(a[0], a[1]), e = p(c[0], c[1]);
      yield [a, s, e, c]; yield [a, s, p(c[0], a[1]), e, c]; yield [a, s, p(a[0], c[1]), e, c];
      for (const q of SIDE) { yield [a, s, p(a[0] + q, a[1]), p(a[0] + q, c[1]), e, c]; yield [a, s, p(a[0], c[1] + q), p(c[0], c[1] + q), e, c]; yield [a, s, p(c[0] + q, a[1]), p(c[0] + q, c[1]), e, c]; } } }());
  { const g = byId.get(feed); if (g) { B.joints[k] = g.path[0]; done.set(n, g.path[0]); B.joints.out = B.joints[`stoke-${n}/p`] ?? g.path[0]; } }
  lay(`el/fan/cable/${k}`, ctl, `air/fan/${k}`, function* () {
    for (const d of LOW) { const p = (x, y) => [x, y, floor(x, d)], s = p(o[0], o[1]), e = p(m[0], m[1]);
      yield [o, s, e, m]; yield [o, s, p(m[0], o[1]), e, m]; yield [o, s, p(o[0], m[1]), e, m];
      for (const q of SIDE) { yield [o, s, p(o[0] + q, o[1]), p(o[0] + q, m[1]), e, m]; yield [o, s, p(o[0], o[1] + q), p(m[0], o[1] + q), e, m]; } }
    // The gland sits high enough to come up beside a beam and cross over the floor to it.
    for (const d of LOW) for (const q of [.42, -.42, .5, -.5, .62, -.62]) for (const k of [0, 1]) { const u = [m[0] + (k ? 0 : q), m[1] + (k ? q : 0)], s = [o[0], o[1], floor(o[0], d)], t = [...u, floor(u[0], d)], h = m[2] - bend - .03; yield [o, s, t, [...u, h], [m[0], m[1], h], m]; yield [o, s, [u[0], o[1], floor(u[0], d)], t, [...u, h], [m[0], m[1], h], m]; } }());
}
const {entries: rows, ...top} = j; writeFileSync(FILE, `{\n${Object.entries(top).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)},\n`).join('')}"entries": [\n${[...byId.values()].map(e => JSON.stringify(e)).join(',\n')}\n]}\n`);
console.log(`${rows.length} entries before, ${byId.size} now, ${faulty} cables not clean`);
