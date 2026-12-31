// The purser's offices: every drawer, door, lid and leaf goes its whole way and through nothing.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {SETTINGS, loadProps} from '../fresh/ship/props.mjs';
import {works} from '../fresh/ship/works.mjs';
import {crossings} from '../fresh/ship/works-check.mjs';
import {FRONT, LINING, PAPERS, STANDS, THINGS, X0, X1} from '../fresh/ship/purser-plan.mjs';

const before = SETTINGS.mesh; SETTINGS.mesh = true;
const props = await loadProps(), mine = [...props.found].filter(([n]) => n.startsWith('purser-'));
const make = (n, w = {}) => { const got = props.make(new Ship(), n, {with: w}); if (got.error) throw got.error; return got; };
test.after(() => { SETTINGS.mesh = before; });

test('every object of the office draws in each of its forms and keeps to its budget', () => {
  assert.ok(mine.length > 20); for (const [n, e] of mine) { assert.ifError(e.error); assert.ok(make(n).tris <= e.def.budget, `${n}: ${make(n).tris}`); for (const [form, f] of Object.entries(e.def.forms ?? {})) assert.ok(make(n, f.with).tris <= f.budget, `${n}, ${form}: ${make(n, f.with).tris}`); }
});

test('what the plan sets down exists', () => { for (const n of [...THINGS.map(t => t[0]), ...PAPERS.map(p => p[1])]) assert.ok(props.found.get(n)?.def, n); });

test('nothing stands in another thing, or outside the two rooms', () => {
  const all = [...THINGS, ...PAPERS.map(p => p.slice(1))].map(([n, a, v, z, t]) => { const {lo, hi} = make(n), c = Math.cos(t), s = Math.sin(t); return {n, z: [z + lo[2], z + hi[2]], ax: [[c, s], [-s, c]], ring: [[lo[0], lo[1]], [hi[0], lo[1]], [hi[0], hi[1]], [lo[0], hi[1]]].map(([x, y]) => [a + x * c - y * s, v + x * s + y * c])}; });
  // The counter and the rack are set down by the trade itself, from their own lines of the plan.
  const bad = [], span = (r, x) => { const q = r.map(p => p[0] * x[0] + p[1] * x[1]); return [Math.min(...q), Math.max(...q)]; }, E = .004;
  for (const p of all) for (const [a, v] of p.ring) if (a < -.001 || a > X1 - X0 + .001 || v < LINING - .02 || v > .3) { bad.push(`${p.n} stands out of the room at ${a.toFixed(2)}, ${v.toFixed(2)}`); break; }
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const p = all[i], q = all[j]; if (p.z[1] < q.z[0] + E || q.z[1] < p.z[0] + E) continue; if ([...p.ax, ...q.ax].every(x => { const [a, b] = span(p.ring, x), [c, d] = span(q.ring, x); return a < d - E && c < b - E; })) bad.push(`${p.n} and ${q.n}, near ${p.ring[0].map(v => v.toFixed(2))}, z ${p.z.map(v => v.toFixed(2))} and ${q.z.map(v => v.toFixed(2))}`); }
  assert.deepEqual(bad, []);
});

test('a person passes between the writing stands and the counter', () => {
  const {lo, hi} = make('purser-stand'), counter = make('purser-counter');
  for (const [a, v] of STANDS.at) {
    const free = v - Math.max(-lo[0], hi[0]) - (FRONT.counter.out + counter.hi[0]);   // x of the counter looks into the hall
    assert.ok(free >= .52, `stand at ${a.toFixed(2)}: ${free.toFixed(2)} m free`);
  }
});

// Where two things meet on purpose: a pin in its hole, a lid on its rivet. Everything else is a fault.
const at = (n, k, p = [0, 0, 0]) => props.found.get(n).def.moving[k].at.map((v, i) => v + p[i]);
const LET = {
  'purser-book': [-15, -14, -13, -12, -11, -10, -9, -8, -7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map(i => ['cover', 'frame', 'the cloth of the joint', {at: at('purser-book', 'cover', [i * .0115, 0, 0]), r: .014}]),
  'purser-dater': [['arm', 'frame', 'the arm on its pin', {at: at('purser-dater', 'arm'), r: .05}]],
  'purser-inkstand': [['lid', 'frame', 'the hinge of the lid', {at: at('purser-inkstand', 'lid'), r: .012}]],
  'purser-lamp-bracket': [['arms', 'frame', 'the arm in its joint', {at: at('purser-lamp-bracket', 'arms'), r: .035}]],
  'purser-tube-blower': [['lever', 'frame', 'the spindle in the box', {at: at('purser-tube-blower', 'lever'), r: .03}]],
};
// What must be opened before something else can move: the pillars that lock the drawers.
const FIRST = {'purser-chest-ten': [/^drawer/, /^pillar/]};
test('the works too go through nothing: the safes, and a carrier sent down and sent up', () => {
  const bad = [];
  for (const [n, {def}] of mine) if (def.works) for (const w of n === 'purser-tube-way' ? [{way: 0}, {way: 1}] : [{}]) {
    const W = typeof def.works === 'function' ? def.works({...def.options, ...w}) : def.works, {mesh} = make(n, w), states = [];
    let start = W.rest; for (const [d, D] of Object.entries(W.drives)) { for (let i = 0; i <= 40; i++) states.push({x: i / 40, d, v: W.at(D.from + (D.to - D.from) * i / 40, {drive: d, start})}); start = W.at(D.to, {drive: d, start}); }
    for (const c of crossings(W, mesh, states)) if (!c.ok) bad.push(`${n} ${JSON.stringify(w)}: ${c.what} ${c.says}`.slice(0, 260));
  }
  assert.deepEqual(bad, []);
});
test('nothing that moves passes through anything', () => {
  const bad = [];
  for (const [n, {def}] of mine) {
    const moving = Object.entries(def.moving ?? {}); if (!moving.length || def.works) continue;
    const unit = m => m.how === 'turn' ? Math.PI / 180 : 1, drive = ([k, m]) => ({part: k, unit: m.how === 'turn' ? 'degrees' : 'metres', from: Math.min(m.from, m.to), to: Math.max(m.from, m.to), rest: m.rest ?? 0, secs: 1, by: 'by hand'});
    const w = works({parts: Object.fromEntries(moving.map(([k, m]) => [k, {[m.how]: m.axis, at: m.at ?? [0, 0, 0]}])), links: [], driver: drive(moving[0]), drives: Object.fromEntries(moving.slice(1).map(e => [e[0], drive(e)])), touch: LET[n] ?? []});
    // Only an object with works tells which triangle belongs to which part: the same drawing under another name.
    const twin = n + '-as-works'; props.found.set(twin, {name: twin, def: {...def, name: twin, moving: undefined, works: w}}); const {mesh} = make(twin); props.found.delete(twin);
    const rest = Object.fromEntries(moving.map(([k, m]) => [k, (m.rest ?? 0) * unit(m)])), states = moving.flatMap(([k, m]) => [0, .08, .3, .6, 1].map(t => ({x: t, d: k, v: {...rest, ...(FIRST[n]?.[0].test(k) && Object.fromEntries(moving.filter(([q]) => FIRST[n][1].test(q)).map(([q, o]) => [q, o.to * unit(o)]))), [k]: (m.from + (m.to - m.from) * t) * unit(m)}})));
    for (const c of crossings(w, mesh, states)) if (!c.ok) bad.push(`${n}: ${c.what} ${c.says}`.slice(0, 260));
  }
  assert.deepEqual(bad, []);
});
