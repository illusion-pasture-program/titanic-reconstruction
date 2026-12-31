// The falls of the lifeboats: fresh/ship/props/_boat-falls.mjs. Measured from
// where the parts really stand, not from the laws that put them there.
import test from 'node:test';
import assert from 'node:assert/strict';
import {through, along} from '../fresh/ship/works.mjs';
import {check} from '../fresh/ship/works-check.mjs';
import {Ship} from '../fresh/ship/core.mjs';
import {SETTINGS, loadProps} from '../fresh/ship/props.mjs';
import {ROPE, R, GROOVE, TRAVEL, HOOK, ringAt, hang, eight, EIGHTS, hauling, COIL, headLine, spareLine, HITCH, curve, slantOf} from '../fresh/ship/props/_boat-falls.mjs';
import {berth, berths, setDown} from '../fresh/ship/boats.mjs';
import {Lines, BOATS} from '../fresh/ship/props/_lifeboat.mjs';
import {turns, eyeAt, LEAN, SETS} from '../fresh/ship/props/_davit-welin.mjs';

const NAMES = ['boat-falls', 'boat-falls-left', 'boat-falls-twin-a', 'boat-falls-twin-b', 'boat-falls-cutter', 'boat-falls-cutter-left', 'boat-falls-cutter-twin-a', 'boat-falls-cutter-twin-b'];
SETTINGS.sheets = 'own'; SETTINGS.mesh = true;
const props = await loadProps({only: [...NAMES, 'davit-welin', 'davit-welin-left', 'davit-welin-twin', 'lifeboat', 'lifeboat-cutter']}), def = n => { const e = props.found.get(n); if (e.error) throw e.error; return e.def; };
const sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b) => a.map((v, i) => v + b[i]), mul = (a, k) => a.map(v => v * k), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), len = a => Math.hypot(...a), unit = a => mul(a, 1 / len(a));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const RAD = Math.PI / 180, range = (a, b, n) => Array.from({length: n}, (_, i) => a + (b - a) * i / (n - 1));
const state = (w, {lean = w.rig.lean, down = 0, list = 0, trim = 0} = {}) => hang(w, {lean, down, list, trim}).state;

// The middle line of every rope that bears, as [name, from, to].
function ropes(w, v) {
  const r = w.rig, P = w.pose(v), out = [], at = (part, p) => through(P[part], p), mid = l => l.reduce((a, b) => a + b, 0) / l.length;
  out.push(['s', at('s', w.spans.s.p), at('s-low', w.spans.s.q)]);
  if (w.spans.a) for (let i = 0; i < r.n - 1; i++) { const o = r.at[i] - mid(r.at.slice(0, -1)); out.push(['a' + i, at('a', add(w.spans.a.p, [0, o, 0])), at('a-low', add(w.spans.a.q, [0, o, 0]))]); }
  for (let i = 0; i < r.n; i++) { const o = r.at[i] - mid(r.at); out.push(['b' + i, at('b', add(w.spans.b.p, [0, o, 0])), at('b-low', add(w.spans.b.q, [0, o, 0]))]); }
  const h = hauling(r); out.push(['haul', at('haul', h.a), at('haul-low', h.b)]);
  return out;
}
// How near two lengths of rope come.
function apart([p, q], [a, b]) {
  let best = Infinity; const u = sub(q, p), v = sub(b, a), clamp = t => Math.max(0, Math.min(1, t));
  let s = .5, t = .5; for (const s0 of [0, .5, 1]) { s = s0; for (let i = 0; i < 40; i++) { t = clamp(dot(sub(add(p, mul(u, s)), a), v) / dot(v, v)); s = clamp(dot(sub(add(a, mul(v, t)), p), u) / dot(u, u)); } best = Math.min(best, len(sub(add(p, mul(u, s)), add(a, mul(v, t))))); }
  return best;
}
// From a point to a triangle.
function near(p, a, b, c) {
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap); if (d1 <= 0 && d2 <= 0) return len(ap);
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return len(bp); const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return len(sub(ap, mul(ab, d1 / (d1 - d3))));
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return len(cp); const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return len(sub(ap, mul(ac, d2 / (d2 - d6))));
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const k = (d4 - d3) / (d4 - d3 + d5 - d6); return len(sub(bp, mul(sub(c, b), k))); }
  const n = unit(cross(ab, ac)); return Math.abs(dot(ap, n));
}
const LEANS = range(LEAN.in, LEAN.out, 25), downs = w => range(w.rig.hoist, 20, 25); // from full hoist to 20 m out

test('the train is whole in all eight, near, plain and far, within the budgets', () => {
  for (const n of NAMES) for (const spare of ['boat', 'deck']) {
    const d = def(n), got = props.make(new Ship(), n, {with: {spare}}); assert.ifError(got.error); assert.ok(got.tris <= d.budget * 1.05, `${n} ${spare}: ${got.tris} triangles`);
    for (const f of ['near', 'far']) { const g = props.make(new Ship(), n, {with: {spare, form: f}}); assert.ifError(g.error); assert.ok(g.tris <= d.forms[f].budget * 1.05, `${n} ${spare} ${f}: ${g.tris} triangles`); }
    assert.deepEqual(check(d.works, {mesh: got.mesh, steps: 9}).filter(c => !c.ok), []);
  }
});

test('the hidden davit is the davit: same lean at the same turn, block under its eye', () => {
  for (const n of NAMES) { const w = def(n).works; for (const l of LEANS) { const v = w.at(turns(l)), e = through(w.pose(v).arm, w.rig.eye), [x, z] = eyeAt(l); assert.ok(Math.hypot(e[0] - x, e[2] - z) < 1e-4, `${n} at ${l}`); assert.ok(Math.abs(w.reading(v, 'arm') - l) < 1e-3); } }
  const [t, d] = [def('boat-falls-twin-a').works, def('davit-welin-twin').works]; assert.ok(Math.abs(t.drives.main.secs - d.drives.main.secs) < 1e-6);
});

test('rope meets every sheave on its groove, at every position', () => {
  for (const n of NAMES) {
    const w = def(n).works, r = w.rig; let worst = 0, where = '';
    const DOWNS = downs(w); // the ship on an even keel by the head; what trim does is the next test
    for (const s of [...LEANS.map(lean => ({lean})), ...DOWNS.map(down => ({down})), ...DOWNS.map(down => ({lean: LEAN.out, down})), {lean: LEAN.out, down: 15, list: 10}, {lean: LEAN.out, down: 15, list: -10}]) {
      const v = state(w, s), P = w.pose(v), hung = {u: P.trim, l: P.lower};
      const off = (name, [, p, q], c, m, radius, y) => { // distance of the line from the axis, and across the groove where it touches
        const Y = m ? along(m, [0, 1, 0]) : [0, 1, 0], C = m ? through(m, c) : c, u = unit(sub(q, p)), d = Math.abs(dot(sub(C, p), unit(cross(u, Y)))), end = [p, q].sort((a, b) => len(sub(a, C)) - len(sub(b, C)))[0], side = Math.abs(dot(sub(end, C), Y) - y), e = Math.max(Math.abs(d - radius), side);
        if (e > worst) { worst = e; where = `${name} ${JSON.stringify(s)}`; }
      };
      const L = Object.fromEntries(ropes(w, v).map(o => [o[0], o]));
      for (let i = 0; i < r.n; i++) { const U = [r.x, r.at[i], r.top], D = [r.x, r.at[i], r.low]; off(`b${i} up`, L['b' + i], U, hung.u, R, 0); off(`b${i} low`, L['b' + i], D, hung.l, R, 0); if (i < r.n - 1) off(`a${i} up`, L['a' + i], U, hung.u, R, 0); if (i) off(`a${i} low`, L['a' + (i - 1)], D, hung.l, R, 0); }
      off('haul up', L.haul, r.U, hung.u, R, 0); off('haul lead', L.haul, r.L, null, GROOVE, 0);
      { const D = through(hung.l, [r.x + R, r.at[0], r.low]); worst = Math.max(worst, len(sub(D, L.s[2])) - 1e-3); }
    }
    assert.ok(worst < .003, `${n}: ${(worst * 1000).toFixed(1)} mm off its groove, ${where}`);
  }
});

test('the two lengths of the hauling part lie in one line at every lean', () => {
  for (const n of NAMES) for (const lean of LEANS) for (const list of [-10, 0, 10]) {
    const w = def(n).works, h = hauling(w.rig), P = w.pose(state(w, {lean, list})), up = l => through(P.haul, add(h.a, mul(h.dir, l))), low = l => through(P['haul-low'], add(h.b, mul(h.dir, -l)));
    const a = up(0), b = low(0), u = unit(sub(b, a)), off = p => len(cross(sub(p, a), u)), e = Math.max(off(up(2.4)), off(low(2.4))); assert.ok(e < (list ? .006 : .003), `${n} at ${lean}, list ${list}: ${(e * 1000).toFixed(1)} mm`); assert.ok(len(sub(b, a)) < 4.75, 'the two lengths still meet');
  }
});

test('down by the head the hauling part leaves the middle of its groove by the lean of the block, no more', () => {
  for (const n of NAMES) for (const trim of [-5, 5]) { // a real block would turn a little on its swivel; ours does not
    const w = def(n).works, r = w.rig, v = state(w, {lean: LEAN.out, down: 15, trim}), P = w.pose(v), h = ropes(w, v).at(-1), side = Math.abs(dot(sub(h[1], through(P.trim, r.U)), along(P.trim, [0, 1, 0])));
    assert.ok(side < R * Math.sin(5 * RAD) + .004, `${n}: ${(side * 1000).toFixed(1)} mm`);
  }
});

test('no rope cuts another, from full hoist to 20 m out', () => {
  for (const n of NAMES) {
    const w = def(n).works; let least = Infinity, where = '';
    const DOWNS = downs(w); for (const s of [...DOWNS.map(down => ({down})), ...DOWNS.map(down => ({lean: LEAN.out, down})), ...LEANS.map(lean => ({lean})), {lean: LEAN.out, down: 10, list: 10}, {lean: LEAN.out, down: 10, list: -10}]) {
      const L = ropes(w, state(w, s)); for (let i = 0; i < L.length; i++) for (let j = 0; j < i; j++) { const d = apart(L[i].slice(1), L[j].slice(1)); if (d < least) { least = d; where = `${L[i][0]} and ${L[j][0]} at ${JSON.stringify(s)}`; } }
    }
    assert.ok(least > 2 * ROPE - .0003, `${n}: ${where} are ${(least * 1000).toFixed(1)} mm apart, the rope is ${(2000 * ROPE).toFixed(1)} thick`);
  }
});

test('the turns on the bollard clear each other and the bollard', () => {
  for (const n of NAMES) {
    const r = def(n).works.rig, N = 90, P = Array.from({length: EIGHTS * N + 1}, (_, i) => eight(r, EIGHTS * 2 * Math.PI * i / (EIGHTS * N))), s = [0]; for (let i = 1; i < P.length; i++) s.push(s[i - 1] + len(sub(P[i], P[i - 1])));
    let least = Infinity; for (let i = 0; i < P.length; i++) for (let j = 0; j < i; j++) if (s[i] - s[j] > .14) least = Math.min(least, len(sub(P[i], P[j])));
    assert.ok(least > 2 * ROPE * .97, `${n}: turns ${(least * 1000).toFixed(1)} mm apart`);
    const [bx, by] = r.bollard; for (const p of P) { if (p[2] < .31) assert.ok(Math.hypot(p[0] - bx, p[1] - by) > .074 + ROPE * .9, `${n}: ${Math.hypot(p[0] - bx, p[1] - by)} from the post`); if (Math.abs(p[1] - by) < .145) assert.ok(Math.hypot(p[0] - bx, p[2] - .225) > .046 + ROPE * .9, `${n}: ${Math.hypot(p[0] - bx, p[2] - .225)} from the horn`); }
  }
});

test('the rope is as long in every position', () => {
  for (const n of NAMES) {
    const w = def(n).works, r = w.rig, all = (s) => {
      const v = state(w, s), P = w.pose(v), L = ropes(w, v), h = L.at(-1), d = sub(h[2], h[1]), axis = along(P.trim, [0, 0, 1]);
      // Round the last sheave from the outboard side to where it leaves, and round the lead sheave.
      const off = Math.acos(dot(unit(d), mul(axis, -1))), lead = Math.atan2(-d[2], d[0]);
      return L.reduce((t, [, p, q]) => t + len(sub(p, q)), 0) + (2 * r.n - 1) * Math.PI * R + R * (Math.PI - off) - GROOVE * lead - 2 * r.n * (s.down ?? 0); // less what was paid out over the bollard
    }, first = all({});
    const DOWNS = downs(w); for (const s of [...LEANS.map(lean => ({lean})), ...DOWNS.map(down => ({down})), ...DOWNS.map(down => ({lean: LEAN.out, down}))]) assert.ok(Math.abs(all(s) - first) < .03,`${n}: ${((all(s) - first) * 1000).toFixed(0)} mm longer at ${JSON.stringify(s)}`);
    for (const list of [-10, 10]) assert.ok(Math.abs(all({lean: LEAN.out, down: 15, list}) - first) < .08, `${n} listing ${list}: ${((all({lean: LEAN.out, down: 15, list}) - first) * 1000).toFixed(0)} mm`);
  }
});

test('plumb at a list of ten degrees, and the parts stay taut between the blocks', () => {
  for (const n of NAMES) for (const list of [-10, 0, 10]) for (const trim of [0, 6]) for (const down of [0, 15]) {
    const w = def(n).works, h = hang(w, {lean: LEAN.out, down, list, trim}), P = w.pose(h.state), a = list * RAD, b = trim * RAD;
    // Down in the axes of a ship that turned by the list about her length and by the trim across it.
    const plumb = [-Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b)];
    const eye = through(P.trim, w.rig.eye), line = unit(sub(h.ring, eye)); assert.ok(len(sub(line, plumb)) < 1e-6, `${n} ${list} ${trim}: ${line} is not ${plumb}`);
    for (const [k, s] of Object.entries(w.spans)) { // each length begins inside the one above and ends inside the one below
      const top = through(P[k], s.p), low = through(P[k + '-low'], s.q), d = unit(sub(low, top)), at = q => dot(sub(q, top), d), D = len(sub(low, top));
      const [a0, z0] = [at(through(P[k + '-mid'], add(s.p, mul(s.d, s.a)))), at(through(P[k + '-mid'], add(s.p, mul(s.d, s.z))))]; assert.ok(a0 < s.t - .02 && a0 > 0 && z0 > D - s.t + .02 && z0 < D, `${n} ${k}: from ${a0} to ${z0} of ${D}, true to ${s.t}`);
    }
  }
});

test('sheaves turn by the rope that runs over them, and the coil is used up', () => {
  for (const n of NAMES) {
    const w = def(n).works, r = w.rig, a = w.at(0, {drive: 'lower'}), b = w.at(10, {drive: 'lower'});
    for (let i = 1; i <= r.n; i++) { assert.ok(Math.abs(Math.abs(b['u' + i] - a['u' + i]) * R - 10 * 2 * i) < 1e-6); assert.ok(Math.abs(Math.abs(b['l' + i] - a['l' + i]) * R - 10 * (2 * i - 1)) < 1e-6); }
    const top = 'coil-' + (r.tiers - 1), drop = d => w.at(d, {drive: 'lower'})[top]; let last = 1; for (const d of range(0, TRAVEL.out, 20)) { assert.ok(drop(d) < last + 1e-9); last = drop(d); } assert.ok(Math.abs(drop(TRAVEL.out) + 2 * (r.tiers - 1) * ROPE) < 1e-3);
    // What lies in the coil is what the boat will want: seven turns to a tier.
    const held = r.tiers * Array.from({length: 7}, (_, i) => 2 * Math.PI * (COIL.r - ROPE - 2 * ROPE * i)).reduce((a, b) => a + b), want = 2 * r.n * TRAVEL.out; assert.ok(Math.abs(held / want - 1) < .05, `${n}: ${held.toFixed(0)} m in the coil, ${want} wanted`);
  }
});

test('the hauling part clears the davit at every lean', () => {
  for (const [n, davit] of [['boat-falls', 'davit-welin'], ['boat-falls-left', 'davit-welin-left'], ['boat-falls-twin-a', 'davit-welin-twin'], ['boat-falls-twin-b', 'davit-welin-twin']]) {
    const w = def(n).works, D = def(davit).works, got = props.make(new Ship(), davit, {}); assert.ifError(got.error);
    const m = got.mesh, bag = new Map(); for (let i = 0; i < m.idx.length; i += 3) { const k = m.leaf[m.idx[i]] ?? 0; if (!bag.has(k)) bag.set(k, []); bag.get(k).push([0, 1, 2].map(j => m.pos.slice(m.idx[i + j] * 3, m.idx[i + j] * 3 + 3))); }
    let least = Infinity, where = '';
    for (const lean of range(LEAN.in, LEAN.out, 13)) {
      const drive = n.endsWith('twin-b') ? 'b' : 'main', P = D.pose(D.at(turns(lean), {drive})), rope = ropes(w, state(w, {lean})), haul = rope.at(-1);
      for (const [k, tris] of bag) { const M = k ? P[D.names[k - 1]] : null, T = M ? tris.map(t => t.map(p => through(M, p))) : tris;
        for (const [name, p, q] of [haul, rope[0], rope.at(-2)]) for (const t of range(0, .90, 46)) { const c = add(p, mul(sub(q, p), t)); for (const [a, b, e] of T) { if (Math.min(a[0], b[0], e[0]) - c[0] > .1 || c[0] - Math.max(a[0], b[0], e[0]) > .1 || Math.min(a[2], b[2], e[2]) - c[2] > .1 || c[2] - Math.max(a[2], b[2], e[2]) > .1 || Math.min(a[1], b[1], e[1]) - c[1] > .1 || c[1] - Math.max(a[1], b[1], e[1]) > .1) continue; const d = near(c, a, b, e); if (d < least) { least = d; where = `${name} at ${lean.toFixed(0)}, ${c.map(v => v.toFixed(2))}, part ${k ? D.names[k - 1] : 'frame'}`; } } }
      }
    }
    assert.ok(least > ROPE, `${n}: ${(least * 1000).toFixed(0)} mm, ${where}`);
  }
});

// The boats at sea, and those of 10 April with the arms at their inner stop, all
// posed as boats.mjs poses them: the falls of the cutters lean toward her.
const STATES = [['at sea', berths()], ['10 April', Array.from({length: 8}, (_, i) => berth(i + 1, {lean: LEAN.in}))]];
const posed = q => { const w = def(q.falls).works, h = hang(w, {lean: q.lean, down: q.down, trim: q.slant}); return {q, w, r: w.rig, ring: h.ring, P: w.pose(h.state)}; };
// The other head, seen from this davit: what the options ask for.
const head = e => e.q.world(through(e.P.level, e.r.eye));
const other = (e, o) => { const d = sub(head(o), head(e)), c = Math.cos(e.q.turn), s = Math.sin(e.q.turn); return {apart: e.r.hand * (d[1] * c - d[0] * s), rise: d[2], askew: d[0] * c + d[1] * s, lean: e.q.lean, down: e.q.down}; };

test('the two halves of the line between the heads meet over every boat', () => {
  for (const [when, boats] of STATES) for (const b of boats) {
    const [f, a] = b.ends.map(posed), end = (x, y) => x.q.world(through(x.P.level, headLine(x.r, other(x, y), 1))), gap = len(sub(end(f, a), end(a, f)));
    assert.ok(gap < .002, `${when}, boat ${b.id}: ${(gap * 1000).toFixed(1)} mm apart`);
  }
});

test('from the distance of the heads alone the fall finds the hook, whatever that distance', () => {
  for (const n of NAMES) for (const lean of [LEAN.in, LEAN.sea, -31]) for (const more of [-.6, 0, .4, 1.3]) {
    const w = def(n).works, r = w.rig, apart = 2 * r.hooks + more, h = hang(w, {lean, trim: slantOf(w, {lean, apart})}), middle = r.y + r.hand * apart / 2;
    assert.ok(Math.abs(Math.abs(middle - h.ring[1]) - r.hooks) < 1e-6, `${n}, heads ${apart} apart: ring ${Math.abs(middle - h.ring[1])} from the middle, hook ${r.hooks}`);
    const line = curve(spareLine(w, {lean, apart}), 4), end = sub(through(w.pose(h.state)['haul-low'], line.at(-1)), h.ring); assert.ok(end[2] < -.05 && end[0] > .1 && end[0] < .7 && end[1] * r.hand > .8 && end[1] * r.hand < 1.25, `${n}: ends at ${end} from the ring`);
  }
  for (const [k, n] of [['lifeboat', 'boat-falls'], ['lifeboat-cutter', 'boat-falls-cutter']]) assert.ok(Math.abs(def(k).joints['hook-fore'][0] - def(n).works.rig.hooks) < .001, k);
  for (const [when, boats] of STATES) for (const b of boats) { const [f, a] = b.ends.map(posed); for (const [e, o] of [[f, a], [a, f]]) assert.ok(Math.abs(slantOf(e.w, other(e, o)) - e.q.slant) < .05, `${when}, boat ${b.id}: ${slantOf(e.w, other(e, o))} and ${e.q.slant} degrees`); }
});

test('the spare rope goes over the gunwale and ends inside the boat', () => {
  for (const [when, boats] of STATES) for (const b of boats) {
    const d = setDown(b), L = new Lines(BOATS[b.small ? 'lifeboat-cutter' : 'lifeboat']), c = Math.cos(d.turn), s = Math.sin(d.turn), t = d.trim * RAD, ends = b.ends.map(posed);
    for (const e of ends) {
      const {q, ring} = e, P = curve(spareLine(e.w, other(e, ends.find(o => o !== e))), 12).slice(HITCH * 12).map(p => through(e.P['haul-low'], p)), end = P.at(-1); assert.ok(end[2] <= ring[2] - .05, `${when}, ${b.id}: ends ${end[2] - ring[2]} over the ring`);
      let in_ = 0; for (const p of P) {
        const w = sub(q.world(p), d.p),x0 = w[0] * c + w[1] * s, y = -w[0] * s + w[1] * c, x = x0 * Math.cos(t) + w[2] * Math.sin(t), z = -x0 * Math.sin(t) + w[2] * Math.cos(t); // in the axes of the boat
        if (z - ROPE > L.sheer(L.u(x))) continue; in_++; const room = L.inside(x, z) - Math.abs(y) - ROPE; assert.ok(room > 0, `${when}, boat ${b.id}, ${q.falls}: ${(-room * 1000).toFixed(0)} mm through her side at ${[x, y, z].map(v => v.toFixed(2))}`);
      }
      assert.ok(in_ > 3, `${when}, ${b.id}: it never gets into the boat`);
    }
  }
});

test('the ring lies in the hook of the boat', () => {
  const j = def('lifeboat').joints, w = def('boat-falls').works; assert.ok(Math.abs(j['hook-fore'][2] + .42 - w.rig.ring) < .002, `hook ${j['hook-fore'][2]} over the keel, ring ${w.rig.ring} over the deck`);
  assert.ok(len(sub(ringAt(w), [w.rig.x, w.rig.y, w.rig.ring])) < 1e-4); assert.ok(HOOK > R + 2 * ROPE && SETS.single.arm > 0);
});
