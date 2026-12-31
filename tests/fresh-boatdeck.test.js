// Joints between two things on the boat deck, each measured on both of them: the crank
// of a davit on its shaft, a collapsible and her gripes on the deck, the guys of the
// funnels beside the boats. The owner's notes 86, 87, 89 and 90.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../fresh/ship/photo-places.mjs';
import {deckZ, plan} from '../fresh/ship/plan.mjs';
import {readings} from '../fresh/ship/readings.mjs';
import {roofOver} from '../fresh/ship/side.mjs';
import {funnelOf} from '../fresh/ship/props/_funnel.mjs';
import {HANDLE} from '../fresh/ship/props/_davit-welin.mjs';
import {feet} from '../fresh/ship/props/lifeboat-collapsible.mjs';
import {through} from '../fresh/ship/works.mjs';
import {Ship, MATERIALS, cross} from '../fresh/ship/core.mjs';
import {loadProps} from '../fresh/ship/props.mjs';
import {front} from '../fresh/ship/front.mjs';
import {WIRES, foreRigging, mastheadLead} from '../fresh/ship/masts.mjs';
import {leafAt, husks, curtain} from '../fresh/ship/rooms/restaurant-lib.mjs';
import {lineOf} from '../fresh/ship/networks.mjs';
import {sash, door, mitred} from '../fresh/ship/fittings.mjs';
import {stations, STIFF, BAND} from '../fresh/ship/bridge/wings.mjs';
import {kinds} from '../fresh/ship/cabins.mjs';
import {lining} from '../fresh/ship/trades/bridge-gear.mjs';
import {hung, paged, propOf} from './boats-page.mjs';

const s = await hung(), page = paged(s), sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((t, v, i) => t + v * b[i], 0), add = (a, b, k) => a.map((v, i) => v + b[i] * k), len = a => Math.hypot(...a);
const under = (x, y) => deckZ('boat', x) + (Math.abs(y) < 7 ? roofOver(x) : 0), folded = s.placed.filter(u => propOf(u) === 'lifeboat-collapsible' && u.night?.[0].launch.what === 'day');
// Nearest point of a triangle.
function near(p, [a, b, c]) {
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap); if (d1 <= 0 && d2 <= 0) return len(ap);
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return len(bp); const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return len(sub(p, add(a, ab, d1 / (d1 - d3))));
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return len(cp); const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return len(sub(p, add(a, ac, d2 / (d2 - d6))));
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 >= d3 && d5 >= d6) return len(sub(p, add(b, sub(c, b), (d4 - d3) / (d4 - d3 + d5 - d6)))); const k = 1 / (va + vb + vc); return len(sub(p, add(add(a, ab, vb * k), ac, vc * k)));
}

// --- the bridge front as it is drawn: notes 91 to 97 ---
const F = new Ship(); F.props = await loadProps(); front(F); foreRigging(F);
const drawnOf = (...ids) => ids.flatMap(id => { const part = F.parts.find(p => p.id === id); assert.ok(part, id); const out = []; for (let i = part.from; i < part.to; i += 3) out.push({mat: Object.keys(MATERIALS)[F.vmat[F.idx[i]]], p: [0, 1, 2].map(k => F.pos.slice(F.idx[i + k] * 3, F.idx[i + k] * 3 + 3))}); return out; });
// Highest face of these under a point.
const surface = (tris, [x, y, z]) => { let best = -99; for (const {p: [a, b, c]} of tris) { const d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(d) < 1e-9) continue; const u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / d, v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / d; if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue; const h = a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]); if (h < z + .01 && h > best) best = h; } return best; };
const {wing: WING} = readings, CAB = readings.boat.rooms.find(r => r.id === 'starboard-cab'), WOOD = m => /teak|mahogany|brownTrim/.test(m);

test('every halyard that comes down to a deck or roof has its cleat bolted on it', () => {
  const mast = drawnOf('upper/fore-rigging'), floors = drawnOf('front/bridge-roof', 'front/quarters-roof', 'front/forecastle', 'front/well-deck'), down = WIRES.filter(w => /signal halyard|arc-lamp halyard|upper halyard/.test(w.id) && w.b[0] > 190 && !/mainmast/.test(w.id)); assert.ok(down.length >= 5, `${down.length}`);
  for (const w of down) { const h = surface(floors, w.b); assert.ok(w.b[2] - h < .14, `${w.id} ends ${(w.b[2] - h).toFixed(3)} over what is under it`); const near = mast.flatMap(t => t.p).filter(p => Math.hypot(p[0] - w.b[0], p[1] - w.b[1]) < .2 && Math.abs(p[2] - h) < .012); assert.ok(near.length > 3, `${w.id}: no plate on the roof`); }
});

test('sash, architrave and door frame meet in a mitre', () => {
  const S = new Ship(); S.part({id: 'x', name: 'x', parent: 'ship', material: 'white', evidence: 'test', status: 'inferred'}, g => { sash(g, 1, 1, {frame: .06, architrave: .08, glass: null}); g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [5, 0, 0], flip: false}, () => door(g, 1, 2)); mitred(g, 9.5, 0, 10.5, 1, .1, 0, .02); });
  const pts = Array.from({length: S.pos.length / 3}, (_, i) => S.pos.slice(i * 3, i * 3 + 3)), on = (x, z) => pts.some(p => Math.abs(p[0] - x) < .0065 && Math.abs(p[2] - z) < .0065);
  // Where two pieces meet end to end there is a corner in the middle of the outer edge; in a mitre there is none.
  for (const [x, z, what] of [[-.44, 1, 'sash'], [.44, 1, 'sash'], [-.44, 0, 'sash'], [-.5, 1.08, 'architrave'], [.5, 1.08, 'architrave'], [4.5, 2.05, 'door frame'], [5.5, 2.05, 'door frame'], [9.5, 1.1, 'frame'], [10.5, -.1, 'frame']]) assert.ok(!on(x, z), `${what}: pieces end to end at ${x}, ${z}`);
  for (const [x, z, what] of [[-.5, 1, 'sash'], [-.58, 1.08, 'architrave'], [4.45, 2.05, 'door frame'], [9.4, 1.1, 'frame']]) assert.ok(on(x, z), `${what} has no corner at ${x}, ${z}`);
});

// Cabin doors (all but first class: there the salvaged wall hw_60 has the post running through) and the casings of the bridge.
test('frames of the cabin doors and casings of the bridge are mitred', () => {
  const S = new Ship(); kinds(S); const K = S.kinds, seen = [];
  const corner = (pts, x, z, e = .0085) => pts.some(p => Math.abs(p[0] - x) < e && Math.abs(p[2] - z) < e);
  for (const p of K.parts.filter(q => /^kind\/cabins\/door-/.test(q.id))) {
    const pts = []; for (let i = p.from; i < p.to; i++) { const v = K.idx[i] * 3; pts.push([K.pos[v], K.pos[v + 1], K.pos[v + 2]]); }
    const out = Math.max(...pts.map(q => q[0])), top = Math.max(...pts.map(q => q[2])), first = top > 2.08; // .05 over the opening, first class goes up to the head board
    if (first) continue; seen.push(p.id); const wide = top - 2.0; // the face of the frame
    assert.ok(corner(pts, -out, top) && corner(pts, out, top), `${p.id} has no corner`); for (const k of [-1, 1]) assert.ok(!corner(pts.filter(q => Math.abs(q[1]) > .05), k * (out - wide), top), `${p.id}: head and post end to end`);
  }
  assert.ok(seen.length > 3, `${seen}`);
  const L = new Ship(), door = {a: 1, b: 1.8, lo: 0, hi: 2.02}, win = {a: 2.4, b: 3, lo: .96, hi: 2.09}; L.part({id: 'x', name: 'x', parent: 'ship', material: 'white', evidence: 'x', status: 'inferred'}, g => lining(g, 4, 2.46, [door, win], {mat: 'white', trim: 'store/teak'}));
  const teak = L.vmat.flatMap ? Array.from({length: L.pos.length / 3}, (_, i) => i).filter(i => Object.keys(MATERIALS)[L.vmat[i]] === 'store/teak').map(i => L.pos.slice(i * 3, i * 3 + 3)) : [];
  for (const o of [door, win]) for (const x of [o.a, o.b]) { assert.ok(corner(teak, x + (x === o.a ? -.055 : .055), o.hi + .055), 'no corner of the casing'); assert.ok(!corner(teak, x, o.hi + .055), `casing end to end at ${x}`); }
});

test('the side lights burn, red to port and green to starboard, each on its own lead, and the Morse cable has a gland in the roof', () => {
  const lit = F.lamps.filter(l => l.part === 'front/cabs'); assert.equal(lit.length, 2);
  for (const [side, k] of [['port', 1], ['starboard', -1]]) { const l = lit.find(q => q.p[1] * k > 0), [r, g] = l.color; assert.ok(k > 0 ? r > 10 * g : g > 5 * r, side); assert.equal(l.feed, 'el/side-light/' + side);
    // It is seen from right ahead on its own bow, and not across the bow.
    const cabs = drawnOf('front/cabs').filter(t => !/lantern-(red|green)/.test(t.mat)), hits = (o, d, t) => { const [A, B, C] = t.p, e1 = sub(B, A), e2 = sub(C, A), h = cross(d, e2), q = dot(e1, h); if (Math.abs(q) < 1e-12) return false; const s = sub(o, A), u = dot(s, h) / q, w = cross(s, e1), v = dot(d, w) / q, m = dot(e2, w) / q; return u >= 0 && v >= 0 && u + v <= 1 && m > 1e-4; };
    const goes = deg => { const a = deg * Math.PI / 180, d = [Math.cos(a), k * Math.sin(a), 0]; return !cabs.some(t => hits(l.p, d, t)); };
    // Rule of 1910: from right ahead to two points abaft the beam, 112.5 degrees, and nowhere else.
    for (const deg of [0, .5, 5, 10, 45, 90, 105, 112]) assert.ok(goes(deg), `${side}: dark ${deg} degrees on its own bow`); for (const deg of [-3, -10, -45, -90, 122, 150, 180]) assert.ok(!goes(deg), `${side}: seen at ${deg} degrees`);
    // Nothing of it into the bridge, nor on the deck inboard of the cab.
    for (const [x, y, z] of [[199.5, 0, 30.6], [200.5, 8, 30.6], [201, -5, 29.2], [198.5, 13.2, 30.7], [195, 12, 29.1], [192, 10, 30.6]]) { const d = sub([x, k * y, z], l.p); assert.ok(cabs.some(t => hits(l.p, d, t)), `${side}: light falls on ${[x, y, z]}`); }
    const top = surface(drawnOf('front/cabs'), [197.705, k * 12.8, 40]), brass = drawnOf('front/morse-lamps').filter(t => t.mat === 'store/brass-dull').flatMap(t => t.p).filter(p => p[1] * k > 0 && p[0] < 197.9 /* the lamp has a ring of brass as well */); assert.ok(brass.length > 60 && brass.some(p => Math.abs(p[2] - top) < .004) && brass.every(p => Math.hypot(p[0] - 197.705, p[1] - k * 12.8) < .05), side); }
});

test('the masthead light burns in its lantern at the end of its own lead, from ahead to two points abaft the beam', () => {
  const [l, ...more] = F.lamps.filter(q => q.feed === 'el/masthead-light'); assert.ok(l && !more.length); assert.equal(l.part, 'front/foremast');
  const list = JSON.parse(readFileSync(new URL('../fresh/crew/runs/bridge.json', import.meta.url), 'utf8')), run = list.find(e => e.id === 'el/masthead-light'), end = run.path.at(-1);
  assert.deepEqual(list.find(e => e.id === 'el/lantern/masthead').at, end); assert.ok(Math.hypot(...sub(l.p, end)) < .25, 'the lead ends elsewhere');
  run.path.slice(-mastheadLead.length).forEach((p, i) => assert.ok(Math.hypot(...sub(p, mastheadLead[i])) < .001, 'the list and the drawn lead differ'));
  // What stands round the lamp keeps it from the after quarter and nothing else.
  const wall = drawnOf('front/foremast').filter(t => t.mat !== 'store/lamp-glass' && t.p.every(p => Math.hypot(...sub(p, l.p)) < .6)), shut = deg => { const a = deg * Math.PI / 180, d = [Math.cos(a), Math.sin(a), 0]; return wall.some(({p: [A, B, C]}) => { const e1 = sub(B, A), e2 = sub(C, A), h = cross(d, e2), q = dot(e1, h); if (Math.abs(q) < 1e-12) return false; const s = sub(l.p, A), u = dot(s, h) / q, w = cross(s, e1), v = dot(d, w) / q; return u >= 0 && v >= 0 && u + v <= 1 && dot(e2, w) / q > 1e-4; }); };
  for (const k of [1, -1]) { for (const deg of [1, 30, 60, 90, 108]) assert.ok(!shut(k * deg), `dark at ${k * deg}`); for (const deg of [118, 140, 178]) assert.ok(shut(k * deg), `seen at ${k * deg}`); }
});

// The figure leaned at every mitre of the ship: both edges of a strip had the distance along the path.
test('grain runs along a moulding, up to every mitre', () => {
  const lean = (outline, path, opt) => { const g = new Ship(); g.part({id: 'm', parent: 'ship', material: 'oak', name: 'm', evidence: '-', status: 'inferred'}, b => b.mould(outline, path, opt)); let worst = 0;
    for (let i = 0; i < g.idx.length; i += 3) { const [a, b, c] = [0, 1, 2].map(k => g.idx[i + k]), P = v => g.pos.slice(v * 3, v * 3 + 3), T = v => g.uv.slice(v * 2, v * 2 + 2), e = sub(P(b), P(a)), f = sub(P(c), P(a)), s = sub(T(b), T(a)), w = sub(T(c), T(a)), d = s[0] * w[1] - w[0] * s[1];
      const V = e.map((x, k) => (-w[0] * x + s[0] * f[k]) / d), U = e.map((x, k) => (w[1] * x - s[1] * f[k]) / d); worst = Math.max(worst, Math.abs(dot(U, V)) / len(U) / len(V), Math.abs(len(V) - 1)); } return worst; };
  const flat = [[0, 0], [.1, 0], [.1, .03]], square = [[0, 0, 0], [2, 0, 0], [2, 1, 0], [0, 1, 0]];
  assert.ok(lean(flat, square, {closed: true}) < 1e-6); assert.ok(lean(flat, square) < 1e-6); assert.ok(lean([[0, 0], [.1, .02]], square.map(([x, y]) => [x, 0, y]), {closed: true, up: [0, 1, 0]}) < 1e-6);
  assert.ok(lean(flat, [[0, 0, 0], [3, 0, 1.5]]) < 1e-6, 'a sloping rail');
});

test('carved leaves and husks stand clear of the face behind them, and the band of a curtain goes round its folds', () => {
  const draw = (mat, f) => { const g = new Ship(); g.part({id: 'm', parent: 'ship', material: mat, name: 'm', evidence: '-', status: 'inferred'}, f); return {g, p: Array.from({length: g.pos.length / 3}, (_, i) => g.pos.slice(i * 3, i * 3 + 3)), mats: g.vmat.map(m => Object.keys(MATERIALS)[m])}; };
  const leaf = draw('restGiltCarved', g => leafAt(g, [0, .004, 0], [.55, 0, -.83], [.83, 0, .55], .06, .028, [0, 1, 0]));
  assert.ok(leaf.p.every(p => p[1] >= .004)); assert.ok(leaf.mats.every(m => m === 'restGilt'), 'a leaf takes scraps of the sheet of strips');
  const drop = draw('restGilt', g => husks(g, 11, .66, .042)); assert.ok(drop.p.every(p => p[1] > -1e-9 && p[2] <= 1e-9 && p[2] > -.67 && Math.abs(p[0]) < .022));
  for (let z = -.01; z > -.65; z -= .005) assert.ok(drop.g.idx.length && drop.p.some(p => Math.abs(p[2] - z) < .012), `a gap at ${z}`);
  for (const tie of [-1, 1]) { const c = draw('restSilk', g => curtain(g, 1, 1.2, .1, 2.2, .03, {folds: 3, deep: .045, tie, tieAt: 1.47, band: 'restRose'})), of = m => c.p.filter((p, i) => c.mats[i] === m && Math.abs(p[2] - 1.47) < .07), cloth = of('restSilk'), band = of('restRose');
    const reach = (l, k) => [Math.min(...l.map(p => p[k])), Math.max(...l.map(p => p[k]))], [a, b] = reach(cloth.filter(p => Math.abs(p[2] - 1.47) < .001), 0), [u, v] = reach(band, 0); assert.ok(b - a < .08 && u < a && v > b, 'the band does not hold it'); assert.ok(reach(band, 1)[1] > reach(cloth, 1)[1]); }
});

test('no wood runs up the swept edge of a wing cab, and the rails meet the cab where the sweep ends', () => {
  const wood = drawnOf('front/cabs').filter(t => WOOD(t.mat)).flatMap(t => t.p), z = deckZ('boat', 199.4); assert.equal(wood.filter(p => p[2] < z + CAB.rise - .1 && Math.abs(p[1]) < 13).length, 0);
  for (const side of [-1, 1]) for (const [id, x] of [['front/wings', CAB.b], ['front/screens', CAB.a + .02]]) { const rail = drawnOf(id).filter(t => WOOD(t.mat)).flatMap(t => t.p).filter(p => Math.abs(p[0] - x) < .1 && p[1] * side > 11.9); assert.ok(rail.length, id); const top = Math.max(...rail.map(p => p[2])) - deckZ('boat', x), out = Math.max(...rail.map(p => p[1] * side)); assert.ok(top > WING.cap && top < WING.cap + .06, `${id}: rail ${top.toFixed(3)} over the deck`); assert.ok(Math.abs(out + CAB.hi) < .01, `${id}: rail ends at ${out.toFixed(3)}`); }
});

test('the side light stands in a closed casing: from the cab nothing is seen of the sea or the lantern', () => {
  const cabs = drawnOf('front/cabs'), a = CAB.a, z = deckZ('boat', 199.4), hits = (o, d, t) => { const [A, B, C] = t.p, e1 = sub(B, A), e2 = sub(C, A), h = cross(d, e2), k = dot(e1, h); if (Math.abs(k) < 1e-12) return 0; const s = sub(o, A), u = dot(s, h) / k, q = cross(s, e1), v = dot(d, q) / k, w = dot(e2, q) / k; return u >= -1e-7 && v >= -1e-7 && u + v <= 1 + 1e-7 && w > 1e-6 && w < 1 ? w : 0; };
  for (const side of [-1, 1]) for (const eye of [[a + 1.4, side * 13.1, z + 1.6], [a + 1.8, side * 14.1, z + 1.5], [a + .4, side * 12.6, z + .6]]) for (const x of [a + .08, a + .4, a + .9]) for (const y of [13.75, 14.1, 14.3]) for (const h of [.12, .4, .6]) {
    const p = [x, side * y, z + h], d = sub(p, eye); assert.ok(cabs.some(t => hits(eye, d, t)), `open to ${p.map(v => v.toFixed(2))} from ${eye.map(v => v.toFixed(2))}`);
  }
  const lens = m => cabs.filter(t => t.mat === m).flatMap(t => t.p); assert.ok(lens('store/lantern-green').length && lens('store/lantern-green').every(p => p[1] < 0)); assert.ok(lens('store/lantern-red').length && lens('store/lantern-red').every(p => p[1] > 0));
  for (const s of ['port', 'starboard']) { const end = lineOf('el/side-light/' + s).line.at(-1), glass = lens(s === 'port' ? 'store/lantern-red' : 'store/lantern-green'), c = [0, 1].map(k => (Math.min(...glass.map(p => p[k])) + Math.max(...glass.map(p => p[k]))) / 2); assert.ok(Math.hypot(end[0] - c[0], end[1] - c[1]) < .16, `${s}: the lead ends ${Math.hypot(end[0] - c[0], end[1] - c[1]).toFixed(3)} from its lantern`); }
});

// The angle under the roof ran on where the wall sweeps down, and the Morse lead went up outside the roof: both stood in the air.
test('in a wing cab nothing stands beyond the plate: roof angle and Morse lead keep to wall and roof', () => {
  const z = deckZ('boat', 199.4), roof = -CAB.hi + .60, t = drawnOf('front/cabs').filter(q => q.mat === 'white').flatMap(q => q.p).filter(p => p[2] > z + CAB.rise - .07); assert.ok(t.length > 50);
  assert.deepEqual(t.filter(p => Math.abs(p[1]) < roof - .012 /* flange of the edge */), []);
  for (const [s, k] of [['port', 1], ['starboard', -1]]) { const line = lineOf('signal/morse/' + s).line.map((p, i, all) => i ? [p, p.map((v, j) => (v + all[i - 1][j]) / 2)] : [p]).flat(), over = line.filter(p => p[2] > z + .3 && p[1] * k > 8 /* not its start, on the board in the wheelhouse */); assert.ok(over.some(p => p[2] < z + CAB.rise - .15) && over.some(p => p[2] > z + CAB.rise)); for (const p of over) { assert.ok(p[1] * k > roof + .05 && p[1] * k < -CAB.lo, `${s}: lead at ${p.map(v => v.toFixed(2))} is beside the roof`); if (p[2] < z + CAB.rise - .15) assert.ok(p[0] - CAB.a - .04 < .08, `${s}: lead ${(p[0] - CAB.a - .04).toFixed(3)} off the wall`); } }
});

test('the wing bulwark is stiffened from the deck to its band, at every frame', () => {
  const path = [[WING.curve[0][0], CAB.hi], ...WING.curve.filter((_, i) => i % 5 === 0 || i === WING.curve.length - 1).map(([x, y]) => [x, -y])], list = stations(path, STIFF.every, .55), t = drawnOf('front/wings').flatMap(q => q.p); assert.ok(list.length >= 7);
  for (const {p, q, u} of list) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), c = [p[0] + (q[0] - p[0]) * u / l, p[1] + (q[1] - p[1]) * u / l], n = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l], at = c.map((v, k) => v + n[k] * (.04 + STIFF.deep)), z = t.filter(v => Math.hypot(v[0] - at[0], v[1] - at[1]) < .03).map(v => v[2] - deckZ('boat', c[0])); assert.ok(z.length && Math.min(...z) < .01 && Math.max(...z) > WING.cap - BAND - .005, `stiffener at ${c.map(v => v.toFixed(2))} from ${Math.min(...z).toFixed(2)} to ${Math.max(...z).toFixed(2)}`); }
});

test('collapsibles A to D: keel, chocks and eyes of the gripes all stand on what is under them', () => {
  assert.equal(folded.length, 4);
  for (const u of folded) {
    const t = page.tris(u).flat(), gap = p => p[2] - under(p[0], u.p[1]), low = t.filter(p => gap(p) < .012);
    assert.ok(Math.min(...t.map(gap)) > -.02, `boat at ${u.p}: ${Math.min(...t.map(gap)).toFixed(3)} in the deck`);
    for (const [what, dx, dy] of [['keel', 0, 0], ...feet().chocks.map(p => ['chock', ...p]), ...feet().eyes.map(p => ['eye of the gripe', ...p])]) assert.ok(low.some(p => Math.abs(p[0] - u.p[0] - dx) < (what === 'keel' ? 4.1 : .07) && Math.abs(p[1] - u.p[1] - dy) < .06), `${what} at ${dx}, ${dy} of the boat at ${u.p.map(v => v.toFixed(2))} hangs in the air`);
  }
});

// The owner's second word on note 90: the fifth guy stood before the head of the ladder from A.
test('no guy and no lashing of a collapsible stands in the way out of the ladders to the boat deck', () => {
  const heads = plan.runs.filter(r => r.to === 'boat' && r.group === 'Forward bridge' && r.c).map(r => { const f = r.c.flights.at(-1), l = Math.hypot(f.finish[0] - f.start[0], f.finish[1] - f.start[1]); return {id: r.id, at: f.finish, u: [(f.finish[0] - f.start[0]) / l, (f.finish[1] - f.start[1]) / l], half: r.width / 2}; }), bad = []; assert.equal(heads.length, 2);
  const eyes = folded.flatMap(u => feet().eyes.map(([x, y]) => ({id: 'gripe', p: [u.p[0] + x, u.p[1] + y]}))), guys = [1, 2, 3, 4].flatMap(f => funnelOf(f).guys).flatMap(g => { const l = len(sub(g.head, g.foot)); return Array.from({length: 24}, (_, i) => ({id: g.id, p: add(g.foot, sub(g.head, g.foot), i * .1 / l)})).filter(q => q.p[2] - g.foot[2] < 1.95); });
  for (const h of heads) for (const q of [...eyes, ...guys]) { const d = [q.p[0] - h.at[0], q.p[1] - h.at[1]], along = d[0] * h.u[0] + d[1] * h.u[1], across = Math.abs(d[1] * h.u[0] - d[0] * h.u[1]); if (along > -.2 && along < 2.5 && across < h.half + .10) bad.push(`${q.id} ${along.toFixed(2)} from the head of ${h.id}, ${across.toFixed(2)} off its middle`); }
  assert.deepEqual(bad, []);
});

test('the fifth guy of funnel 1 is made fast on the officers\' roof, where st0403 has it, and no other guy narrows the walk', () => {
  const F = funnelOf(1), five = F.guys.filter(g => / stay 5 /.test(g.id)); assert.equal(five.length, 2); assert.equal(five[0].foot[1], -five[1].foot[1]);
  for (const g of five) assert.ok(Math.abs(g.foot[2] - F.roof(g.foot[0], g.foot[1])) < .005, 'stands on the canvas');
  // The camera of the print: the strap goes behind the edge of the roof at dots 1363, 109; the foot lies on that sight, hidden just below it.
  const C = JSON.parse(readFileSync(new URL('../fresh/crew/photos/officers-starboard.json', import.meta.url), 'utf8')).camera, [f] = [C.forward], r = cross(f, C.up), see = p => { const q = sub(p, C.eye), w = dot(q, f); return [C.size[0] / 2 + C.focal * dot(q, r) / w, C.size[1] / 2 - C.focal * dot(q, C.up) / w]; };
  const g = five.find(g => g.foot[1] < 0), l = len(sub(g.head, g.foot)), on = [.2, .3, .4, .5].map(k => see(add(g.foot, sub(g.head, g.foot), k / l))); assert.ok(on.some(p => Math.hypot(p[0] - 1363, p[1] - 109) < 14), JSON.stringify(on));
  // Between the houses and the foot of any guy that stands on the deck two can pass a third.
  for (const g of [1, 2, 3, 4].flatMap(n => funnelOf(n).guys)) { const [x, y, z] = g.foot; if (z - deckZ('boat', x) > 1) continue; const k = Math.sign(y), side = Math.max(0, ...plan.houses.boat.roofs.filter(r => x > r.a - .2 && x < r.b + .2).map(r => Math.max(k * r.lo, k * r.hi))); assert.ok(Math.abs(y) - side > 2, `${g.id}: ${(Math.abs(y) - side).toFixed(2)}`); }
});

test('no guy of a funnel comes near a boat, by day, on either side', () => {
  const boats = s.placed.filter(u => ['lifeboat', 'lifeboat-cutter', 'lifeboat-collapsible'].includes(propOf(u)) && (u.night?.[0].launch.what ?? 'day') === 'day').map(u => ({u, tris: page.tris(u)})), bad = []; let n = 0;
  for (const f of [1, 2, 3, 4]) for (const g of funnelOf(f).guys) for (const {u, tris} of boats) {
    if (Math.abs(u.p[0] - g.foot[0]) > 8 || u.p[1] * g.foot[1] < 0) continue; n++; const l = len(sub(g.head, g.foot)), at = k => add(g.foot, sub(g.head, g.foot), k / l), line = Array.from({length: 60}, (_, i) => at(i * .07)); let least = 9;
    for (const t of tris) { const m = t[0]; if (Math.min(...[line[0], line[30], line[59]].map(p => len(sub(p, m)))) > 3) continue; for (const p of line) least = Math.min(least, near(p, t)); }
    if (least < .05) bad.push(`${g.id} is ${least.toFixed(3)} from the ${propOf(u)} at ${u.p.map(v => v.toFixed(1))}`); // the rope of the tackle is .05 thick to either side
  }
  assert.ok(n > 20, `${n} looked at`); assert.deepEqual(bad, []);
});

test('the crank of every davit: one bar from boss to grip, on its square both stowed and shipped, and shipped before it turns', () => {
  for (const name of ['davit-welin', 'davit-welin-left', 'davit-welin-twin']) {
    const W = s.props.found.get(name).def.works, kind = s.placed.find(u => propOf(u) === name).kind, {pos, leaf} = s.props.made.get(kind).mesh, own = W.names.indexOf('handle') + 1, [a, b] = HANDLE.square.map(d => d - 1);
    // All that is the handle hangs together, by points in the same place or bosses let into the bar.
    const p = []; for (let i = 0; i < leaf.length; i++) if (leaf[i] === own) p.push([pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]); assert.ok(p.length > 50, name);
    const reach = p.reduce((m, q) => Math.min(m, q[0]), 9); assert.ok(Math.abs(HANDLE.stowed - 1 - reach - HANDLE.grip) < .003, `${name}: the grip is ${(HANDLE.stowed - 1 - reach).toFixed(3)} long`);
    const boss = v => { const P = W.pose(v), x = p.map(q => through(P.handle, q)), c = through(P.handle, W.parts.handle.at), hub = x.filter(q => Math.hypot(q[1] - c[1], q[2] - c[2]) < .034 && Math.abs(q[0] - c[0]) < .06).map(q => q[0]); return {lo: Math.min(...hub), hi: Math.max(...hub), c, all: x}; };
    for (const [how, ship] of [['stowed', 0], ['shipped', 1]]) { const q = boss(W.at(ship, {drive: 'ship'})), S = W.parts.crank.at; assert.ok(q.lo > a - .001 && q.hi < b + .001, `${name} ${how}: boss from ${q.lo.toFixed(3)} to ${q.hi.toFixed(3)}, square from ${a.toFixed(3)} to ${b.toFixed(3)}`); assert.ok(Math.hypot(q.c[1] - S[1], q.c[2] - S[2]) < 1e-6); }
    const off = boss(W.at(.5, {drive: 'ship'})); assert.ok(Math.min(...off.all.map(q => q[0])) > b + .02, `${name}: half turned about, it still touches its shaft`);
    for (const d of ['main', ...(W.drives.b ? ['b'] : [])]) assert.ok(W.at(3, {drive: d}).ship === 1, `${name}: turned with the handle stowed`);
  }
});
