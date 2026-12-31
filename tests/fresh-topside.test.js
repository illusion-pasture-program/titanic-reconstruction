// What stands on the open decks: fresh/ship/topside.mjs, crew/briefs/topside.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../fresh/ship/front.mjs';
import {Ship} from '../fresh/ship/core.mjs';
import {SETTINGS, loadProps} from '../fresh/ship/props.mjs';
import {MIDDLE, berth, frames, setDown} from '../fresh/ship/boats.mjs';
import {LEAN} from '../fresh/ship/props/_davit-welin.mjs';
import {plan, deckZ, inside, roomAt, roomOf} from '../fresh/ship/plan.mjs';
import {lining} from '../fresh/ship/rooms/second-parts.mjs';
import {between, nearest} from '../fresh/ship/steel.mjs';
import {funnelOf, A, B} from '../fresh/ship/props/_funnel.mjs';
import {readings, stuart} from '../fresh/ship/readings.mjs';
import {camera, counter, standing, worst} from './drawn.mjs';
import * as top from '../fresh/ship/topside.mjs';
import {wall, drawn, travel} from './touch.mjs';
import {ENTRY_HOUSE, FIFTH, GUY,HEADS, POOP} from '../fresh/ship/photo-places.mjs';
import {open} from '../fresh/ship/upper.mjs';
import {NEW} from '../fresh/ship/bridge/switch.mjs';
import {PLACES, DOCK} from '../fresh/ship/bridge/places.mjs';

const listed = JSON.parse(readFileSync(new URL('../fresh/crew/runs/ventilation.json', import.meta.url))).roofFans.list;
const s = new Ship(); s.props = await loadProps(); s.step = .6;
for (const [id, parent] of [['front', 'ship'], ['front/boat-deck', 'front'], ['front/quarters-roof', 'front'], ['deck/boat', 'ship'], ['deck/A', 'ship'], ['deck/B', 'ship'], ['hull', 'ship'], ['upper/roofs', 'ship'], ['upper/platforms', 'ship'], ['upper/ladders', 'ship']]) s.part({id, parent, material: 'white', evidence: 'test', status: 'inferred'});
s.kind('boatWinch', {evidence: 'test'}, g => g.box([-.55, -.85, 0], [.55, .85, .86]));
top.frontRoof(s); top.frontRail(s); top.boatRail(s); top.platformRails(s); top.roofGear(s); top.roofSteps(s); top.engineLight(s); top.loungeTop(s);
top.afterRail(s); top.poop(s); top.dockingBridge(s); top.plainLadders(s); top.promenadeLamps(s);
s.part({id: 'chairs', parent: 'ship', material: 'white', evidence: 'test', status: 'inferred'}, () => top.seats(s));

const kindOf = new Map(s.kinds.parts.filter(p => p.kind).map(p => [p.kind, p]));
// Corners on the plan, foot and head of everything set down, but for the rails.
const every = s.placed.filter(p => !/stanchion/.test(p.kind)).map(p => {
  const k = kindOf.get(p.kind), c = Math.cos(p.turn), t = Math.sin(p.turn), at = (x, y) => [p.p[0] + (x * c - y * t) * p.scale[0], p.p[1] + (x * t + y * c) * p.scale[1]];
  return {kind: p.kind, p: p.p, ring: [at(k.lo[0], k.lo[1]), at(k.hi[0], k.lo[1]), at(k.hi[0], k.hi[1]), at(k.lo[0], k.hi[1])], lo: p.p[2] + k.lo[2] * p.scale[2], hi: p.p[2] + k.hi[2] * p.scale[2]};
});
// The boat deck and what is above it; A, B and the poop have tests of their own.
const set = every.filter(f => f.lo > deckZ('boat', Math.max(56, f.p[0])) - .1), below = every.filter(f => !set.includes(f));
const trisOf = id => { const part = s.parts.find(p => p.id === id), out = []; for (let i = part.from; i < part.to; i += 3) out.push([0, 1, 2].map(k => s.pos.slice(s.idx[i + k] * 3, s.idx[i + k] * 3 + 3))); return out; };
// The same of things set down, in the ship's axes.
const trisPlaced = kind => s.placed.filter(p => kind.test(p.kind)).flatMap(p => {
  const k = kindOf.get(p.kind), c = Math.cos(p.turn), t = Math.sin(p.turn), at = i => { const [x, y, z] = [0, 1, 2].map(a => s.kinds.pos[s.kinds.idx[i] * 3 + a] * p.scale[a]); return [p.p[0] + x * c - y * t, p.p[1] + x * t + y * c, p.p[2] + z]; };
  return Array.from({length: (k.to - k.from) / 3}, (_, i) => [0, 1, 2].map(j => at(k.from + i * 3 + j)));
});
const edge = ring => ring.flatMap((p, i) => { const q = ring[(i + 1) % 4]; return Array.from({length: 7}, (_, k) => p.map((v, j) => v + (q[j] - v) * k / 7)); });

test('hood 7 is seen from outside on every side, and its fan stands clear behind it', () => {
  // The sides were once wound inwards and came out dark.
  const T = trisOf('front/hood'), xs = T.flat().map(p => p[0]), back = Math.min(...xs), fore = Math.max(...xs), z0 = Math.min(...T.flat().map(p => p[2])), mid = [(back + fore) / 2, -3.7];
  let sides = 0, top = 0;
  for (const [p, q, r] of T) {
    const u = q.map((v, i) => v - p[i]), w = r.map((v, i) => v - p[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n);
    if (l < .02 || Math.abs(n[0]) > .01 * l || Math.min(p[2], q[2], r[2]) < z0 + .02 && Math.abs(n[2]) > .9 * l) continue;
    if (Math.max(p[0], q[0], r[0]) - Math.min(p[0], q[0], r[0]) < .5) continue;
    if (n[2] > .9 * l) top++; else if (Math.abs(n[1]) > .7 * l) { sides++; assert.ok(n[1] * (p[1] - mid[1]) > 0, `a side at y ${p[1].toFixed(2)} looks inward`); }
    if (Math.abs(n[2]) > .9 * l) assert.ok(n[2] > 0, 'the top looks down');
  }
  assert.ok(sides >= 6 && top >= 2, `${sides} sides, ${top} top`);
  const f = top7(); assert.ok(f.x + .5 * f.q <= back + .005, `the bed of fan 7 ends at ${(f.x + .5 * f.q).toFixed(2)}, the hood begins at ${back.toFixed(2)}`);
});
function top7() { const f = top.FANS.find(t => t.no === '7'); return {x: f.x, q: top.SCALE[f.kind]}; }

test('the mouth of every roof fan lies on the side where its trunk or cowl stands', () => {
  const DIR = {f: [1, 0], a: [-1, 0], p: [0, 1], s: [0, -1]}; let other = 0;
  for (const f of top.FANS.filter(f => !f.wall)) {
    const p = s.placed.find(p => /sirocco-fan/.test(p.kind) && Math.hypot(p.p[0] - f.x, p.p[1] - f.y) < .01), hand = /hand=-1/.test(p.kind) ? -1 : 1, to = DIR[f.to]; if (hand < 0) other++;
    const y = [-Math.sin(p.turn) * hand, Math.cos(p.turn) * hand]; assert.ok(y[0] * to[0] + y[1] * to[1] > .99, `no. ${f.no} blows away from its trunk`);
  }
  assert.ok(other > 10, `${other} of the other hand`);
});

test('all 37 fans of the ventilation list stand at their places', () => {
  assert.equal(top.FANS.length, 37);
  assert.deepEqual(top.FANS.map(f => f.no).sort(), listed.map(f => f[0]).sort());
  for (const [no, , x, y] of listed) {
    const f = top.FANS.find(t => t.no === no), d = Math.min(...[[f.x, f.y], ...(f.tank ? [f.tank] : [])].map(p => Math.hypot(p[0] - x, p[1] - y)));
    // For these the list gives the middle of the group, not of the scroll; and
    // no 8 follows st0261, which sets its cowl 1.5 m aft of the book.
    assert.ok(d < (['7', '8', '9', '10', '25', '32', '46'].includes(no) ? 2.2 : 1), `${no} is ${d.toFixed(2)} m off`);
  }
  // Nos 46, 48b and 49 are tank and fan in one machine (H1527); 25 and 48a have a drum beside a fan.
  const used = n => s.props.uses.filter(u => u.name === n).length;
  assert.equal(top.FANS.filter(f => f.wall).length, 3); assert.equal(used('sirocco-fan'), 34); assert.equal(used('thermotank'), 5);
});

test('no cowl of the roofs is taller than the photographs of April 1912 show it', () => {
  // The heights were once added from the head of the fan, not from the roof (#1918).
  const cowls = every.filter(t => /topside\/cowl/.test(t.kind)); assert.equal(cowls.length, top.FANS.filter(f => f.kind.startsWith('cowl')).length + 2);
  for (const c of cowls) { const h = c.hi - top.surface(c.p[0], c.p[1]), want = top.HEAD[c.kind.replace('topside/', '')]; assert.ok(Math.abs(h - want) < .06, `${c.kind} at ${c.p.map(v => v.toFixed(1))} stands ${h.toFixed(2)} over the roof, not ${want}`); }
});

test('no rail stands in the walk beside the boats but the one between the classes', () => {
  // Bowed stanchions once stood on the planks inside every boat, read from the bent near
  // corner of another rail. Free walk: from the houses to 1.5 m inside the edge.
  const posts = s.placed.filter(p => /stanchion/.test(p.kind) && !/a-end|compass/.test(p.kind) && Math.abs(p.p[2] - deckZ('boat', p.p[0])) < .05 && p.p[0] > 57 && p.p[0] < 190);
  const loose = posts.filter(p => Math.abs(p.p[1]) > 9 && Math.abs(p.p[1]) < 12.3 && Math.abs(p.p[0] - top.CLASS_BAR.x) > .1); assert.deepEqual(loose.map(p => p.p.map(v => +v.toFixed(1))), []);
  // The bar goes from the house to the boats on both sides, and each has its board, not mirrored.
  for (const k of [-1, 1]) { const own = posts.filter(p => p.p[1] * k > 6 && Math.abs(p.p[0] - top.CLASS_BAR.x) < .01).map(p => Math.abs(p.p[1])); assert.ok(Math.min(...own) < 7 && Math.max(...own) > 11.5, `side ${k}: ${own}`); }
  const board = trisOf('upper/class-boards').flat(); for (const k of [-1, 1]) assert.ok(board.some(p => Math.abs(p[1] - k * top.CLASS_BAR.board.y) < .2));
});

test('the roof cowls are open to the dark: nothing stands up in the bowl', () => {
  // A plug across the throat once made a white ring round a black hole. Down the axis of the
  // trunk from the middle of the mouth nothing is met for .6.
  for (const [name, k] of kindOf) if (/^topside\/(cowl|poop-cowl)/.test(name)) {
    const T = []; for (let i = k.from; i < k.to; i += 3) T.push([0, 1, 2].map(j => k.pos ? k.pos.slice(k.idx[i + j] * 3, k.idx[i + j] * 3 + 3) : s.kinds.pos.slice(s.kinds.idx[i + j] * 3, s.kinds.idx[i + j] * 3 + 3)));
    const lip = Math.max(...T.flat().map(p => p[0])), head = Math.max(...T.flat().map(p => p[2])), rim = T.flat().filter(p => p[0] > lip - .03), mid = (Math.min(...rim.map(p => p[2])) + head) / 2;
    const hits = T.flatMap(([a, b, c]) => { const d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(d) < 1e-9) return []; const x = .003 - a[0], y = .002 - a[1], u = (x * (c[1] - a[1]) - y * (c[0] - a[0])) / d, v = (y * (b[0] - a[0]) - x * (b[1] - a[1])) / d; return u < 0 || v < 0 || u + v > 1 ? [] : [a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2])]; }).filter(h => h < mid);
    assert.ok(hits.length && mid - Math.max(...hits) > .6, `${name}: ${(mid - Math.max(...hits)).toFixed(2)} below the middle of the mouth something closes the trunk`);
  }
});

test('every fan stands on what is under it, and none in a funnel', () => {
  for (const f of set.filter(t => /sirocco|topside\/fan|thermotank/.test(t.kind))) {
    const want = top.surface(f.p[0], f.p[1]);
    assert.ok(Math.abs(f.lo - want) < .05, `${f.kind} at ${f.p.map(v => v.toFixed(1))} hangs ${(f.lo - want).toFixed(2)}`);
  }
  for (const f of set) for (const n of [1, 2, 3, 4]) {
    const F = funnelOf(n);
    for (const [x, y] of edge(f.ring)) for (const z of [f.lo, f.hi]) { const q = F.local([x, y, z]); assert.ok(Math.hypot(q[0] / A, q[1] / B) > 1, `${f.kind} at ${f.p.map(v => v.toFixed(1))} stands in funnel ${n}`); }
  }
});

test('nothing set down cuts a house wall', () => {
  const b = plan.houses.boat;
  // A stokehold trunk stands on its casing; only its mouth reaches down, outside the wall.
  for (const f of set) if (!/trunk/.test(f.kind)) for (const r of b.roofs) {
    const roof = deckZ('boat', r.x ?? (r.a + r.b) / 2) + r.rise; if (f.lo > roof - .25) continue;
    for (const [x, y] of edge(f.ring)) assert.ok(!(x > r.a + .06 && x < r.b - .06 && y > r.lo + .06 && y < r.hi - .06), `${f.kind} at ${f.p.map(v => v.toFixed(1))} stands in the wall of ${r.id}`);
  }
});

test('nothing set down bars a door of the casings', () => {
  // Fan 46 and the hood of 16a once reached .1 m into these two doorways. This
  // looks at fittings only; whether the door itself opens is for fresh-walk.test.js.
  for (const [x, y] of [[116.0, 3.1], [145.5, 3.1]]) for (const f of set) {
    if (f.lo > deckZ('boat', x) + 3) continue;
    for (const [u, v] of edge(f.ring)) assert.ok(Math.abs(u - x) > .55 || v < y - .1 || v > y + 1.2, `${f.kind} at ${f.p.map(t => t.toFixed(1))} bars the door at ${x}, ${y}`);
  }
});

test('nothing set down stands in a boat', () => {
  for (const f of set) for (const o of plan.boats) {
    if (f.hi < o.z + .1 || f.lo > o.z + o.depth) continue;
    for (const [x, y] of edge(f.ring)) assert.ok(Math.hypot((x - o.x) / (o.length / 2), (y - o.y) / (o.beam / 2)) > 1, `${f.kind} at ${f.p.map(v => v.toFixed(1))} stands in boat ${o.id}`);
  }
});

test('a solid breastwork runs between the banks of boats and nowhere beside one', () => {
  const {a, b} = top.BREAST;
  for (const id of [3, 5, 7, 9, 11, 13, 15]) assert.ok(MIDDLE[id] + 4.57 < a || MIDDLE[id] - 4.57 > b, `boat ${id} is behind the breastwork`);
  assert.ok(b - a > 55.5, `${(b - a).toFixed(2)} m long`);
  // Every half metre closed from the deck to the head, on both sides of the ship,
  // here and abaft the wing cabs. Stuart gives the middle of the cap as .90 to 1.00.
  for (const [id, {a, b, y, h, sweep = 0}] of [['upper/boat-rail', top.BREAST], ['front/boat-rail', top.FORE_BREAST]]) {
    const mid = h + top.CAP.up; assert.ok(mid >= .9 && mid <= 1, `${id}: cap at ${mid}`);
    const part = s.parts.find(p => p.id === id), tris = []; for (let i = part.from; i < part.to; i += 3) tris.push([0, 1, 2].map(k => s.pos.slice(s.idx[i + k] * 3, s.idx[i + k] * 3 + 3)));
    const plate = tris.filter(t => t.every(p => Math.abs(Math.abs(p[1]) - y) < .0125)), xs = t => t.map(p => p[0]), zs = t => t.map(p => p[2]);
    for (const k of [-1, 1]) for (let x = a + sweep + .25; x < b; x += .5) for (const up of [.05, .3, .7, h - .02]) { const z = deckZ('boat', x) + up;
      assert.ok(plate.some(t => t.every(p => p[1] * k > 0) && Math.min(...xs(t)) <= x && Math.max(...xs(t)) >= x && Math.min(...zs(t)) <= z + .03 && Math.max(...zs(t)) >= z - .03), `${id} open at x ${x}, ${up} up`); }
  }
});

test('the white wall abaft the bridge meets the wing cab and stops at the bow of boats 3 and 4', () => {
  const {a, b, y} = top.FORE_BREAST, cab = readings.boat.rooms.find(r => r.id === 'starboard-cab');
  assert.ok(Math.abs(cab.a - b) < .03 && y < -cab.lo && y > -cab.hi, 'a gap at the cab');
  assert.ok(MIDDLE[3] + 4.57 < a, 'it runs before boat 3');
  // Stuart shows its after end upright at x 185.1, with .1 to .3 m of doubt.
  assert.ok(Math.abs(a - 185.1) < .3, `it begins at ${a.toFixed(2)}`);
});

test('boat 1 swings out over the white wall, through the whole travel of her davits', () => {
  // The davit in the pose its own drive gives it, triangle against triangle.
  const SMALL = {own: SETTINGS.sheets, mesh: SETTINGS.mesh}; SETTINGS.sheets = 'own'; SETTINGS.mesh = true;
  const plate = wall(trisOf('front/boat-rail').filter(t => t.some(p => p[0] > 184) && t.every(p => Math.abs(p[1]) > 13))), one = new Map(), STEPS = 24, bad = [];
  const once = (name, options, works) => { const key = name + JSON.stringify(options); if (!one.has(key)) { const {forms, ...def} = s.props.found.get(name).def; one.set(key, drawn(s.props.draw(new Ship(), def, key, {}, {...def.options, ...options}).mesh, works)); } return one.get(key); };
  const say = (what, {hits}) => bad.push(...hits.map(h => `${what} at ${h.step}/${STEPS}, x ${h.p[0].toFixed(2)}, ${(h.p[2] - deckZ('boat', h.p[0])).toFixed(2)} up`));
  const cutters = frames().filter(f => f.arms.some(a => a.boat < 3)); assert.equal(cutters.length, 4);
  for (const f of cutters) {
    // On the frame she shares, the cutter hangs on the forward arm: to port that is
    // the second, for which the lever is thrown over first.
    const W = s.props.found.get(f.name).def.works, second = !f.single && f.arms.find(a => a.boat < 3).hand < 0, drive = second ? 'b' : 'main', D = W.drives[drive], start = second ? W.at(W.drives.throw.to, {drive: 'throw', start: W.rest}) : W.rest;
    say(`${f.name} of side ${f.side}`, travel(plate, once(f.name, {}, W), Array.from({length: STEPS + 1}, (_, i) => ({at: f.p, turn: f.turn, v: W.at(D.from + (D.to - D.from) * i / STEPS, {drive, start})}))));
  }
  // And her own hull, hanging at every lean on falls as long as at sea.
  for (const id of [1, 2]) {
    const ways = Array.from({length: STEPS + 1}, (_, i) => setDown(berth(id, {lean: LEAN.in + (LEAN.out - LEAN.in) * i / STEPS})));
    say(`boat ${id}`, travel(plate, once('lifeboat-cutter', {trim: ways[0].trim}), ways.map(w => ({at: w.p, turn: w.turn}))));
  }
  SETTINGS.sheets = SMALL.own; SETTINGS.mesh = SMALL.mesh; assert.deepEqual(bad, []);
});

test('the lamps of the A promenade are one row on each side, one pitch, one height', () => {
  const all = top.aRow(0, 300), cut = [...top.aRow(0, 169), ...top.aRow(169, 200)]; assert.deepEqual(cut.toSorted((a, b) => a[0] - b[0]), all, 'the two parts do not make up the row');
  for (const k of [-1, 1]) { const row = all.filter(l => l[1] * k > 0); assert.ok(row.length > 15); row.forEach(([x, y, zc], i) => { assert.equal(Math.abs(y), 12); assert.ok(Math.abs(deckZ('boat', x) - .1 - zc) < 1e-9); assert.ok(Math.abs(Math.abs(nearest(x).off) - .457) < .01, 'midway between two beams'); if (i) assert.equal(between(row[i - 1][0], x).length, 8, 'eight frames apart'); }); }
  const down = s.placed.filter(p => /ceiling-lamp/.test(p.kind) && Math.abs(Math.abs(p.p[1]) - 12) < .01); assert.equal(down.length, top.aRow(0, 169).length);
});

test('the ways of the boat deck stay free', () => {
  // At every half metre there is a gap of 1.2 m between houses, fans and boats.
  for (const k of [-1, 1]) for (let x = 60; x < 194; x += .5) {
    const wide = [], lo = Math.max(3.2, ...plan.houses.boat.roofs.filter(r => x > r.a && x < r.b).map(r => k > 0 ? r.hi : -r.lo), ...plan.houses.boat.platforms.filter(p => !p.interior && inside(p.ring, x, k * 4)).map(p => k > 0 ? p.hi : -p.lo));
    for (let y = lo + .05; y < 14; y += .1) wide.push(!set.some(f => f.lo < deckZ('boat', x) + 1.8 && inside(f.ring, x, k * y)));
    let run = 0, best = 0; for (const free of wide) best = Math.max(best, run = free ? run + .1 : 0);
    assert.ok(best > 1.2, `only ${best.toFixed(1)} m free at x ${x}, ${k > 0 ? 'port' : 'starboard'}`);
  }
});

test('no folded chair hangs through a ceiling, and none in funnel 4', () => {
  for (const c of top.CHAIRS) assert.ok(Math.hypot(...funnelOf(4).local([c.x, c.y, top.surface(c.x, c.y)]).slice(0, 2).map((v, i) => v / [A, B][i])) > 1);
  for (const c of top.CHAIRS) { const p = s.placed.find(q => q.p[0] === c.x && q.p[1] === c.y); assert.ok(p.p[2] >= top.surface(c.x, c.y) - .001); }
});

test('benches and chairs have their backs to a wall and stand in none', () => {
  // A quarter turn wrong, as they once were, sends them up to .8 m through it.
  const seats = every.filter(f => /bench|chair/.test(f.kind)); assert.ok(seats.length > 150, `${seats.length} seats`);
  for (const f of seats) {
    // The boat deck has the test of its houses above; here A and B.
    const d = ['A', 'B'].find(k => Math.abs(f.p[2] - deckZ(k, f.p[0])) < .06); if (!d) continue;
    for (const p of edge(f.ring)) { const [x, y] = p.map((v, i) => v + (f.p[i] - v) * .03), r = roomAt(d, x, y); assert.ok(!r || /prom/i.test(r.purpose), `${f.kind} at ${f.p.map(v => v.toFixed(1))} stands in ${r?.id}`); }
  }
  // Every open chair of A looks outboard.
  const open = s.placed.filter(p => p.kind === 'topside/chair-open' || /deck-chair/.test(p.kind) && p.p[2] < deckZ('boat', 80) - 1 && p.p[2] > deckZ('A', 80) - .5);
  assert.equal(open.length, 128); for (const c of open) assert.ok(Math.sin(c.turn) * Math.sign(c.p[1]) > .99, `chair at ${c.p.map(v => v.toFixed(1))} turned ${c.turn.toFixed(2)}`);
});

test('the steps aft stand where st0393 and st0394 show them, and the rail opens for them', () => {
  const at = trisPlaced(/^topside\/steps/).flat().filter(p => p[0] < 66 && p[2] < deckZ('boat', 64) + .3), mid = k => { const y = at.filter(p => p[1] * k > 0).map(p => p[1]); return (Math.min(...y) + Math.max(...y)) / 2; };
  assert.ok(Math.abs(mid(-1) + 4.63) < .04, `starboard at ${mid(-1).toFixed(2)}`); assert.ok(Math.abs(mid(1) - 4.69) < .04, `port at ${mid(1).toFixed(2)}`);
});

test('at the head of every flight to a raised roof rail and coaming are open, as wide as the steps', () => {
  // The edge ran on across the steps, so that one had to step over it; the gaps in the rail
  // lay up to .25 beside the steps.
  assert.equal(HEADS.length, 8); const rails = trisOf('upper/platform-rails'), ring = plan.houses.boat.platforms.filter(p => /raised-roof/.test(p.id)).map(p => p.ring);
  for (const {at, half, j} of HEADS) {
    const across = t => Math.min(...t.map(p => p[j])) < at[j] - .1 && Math.max(...t.map(p => p[j])) > at[j] + .1 && t.every(p => Math.abs(p[1 - j] - at[1 - j]) < .2);
    assert.ok(!rails.some(across), `a rail bars the steps at ${at}`);
    const posts = s.placed.filter(p => /stanchion/.test(p.kind) && Math.abs(p.p[1 - j] - at[1 - j]) < .1 && Math.abs(Math.abs(p.p[j] - at[j]) - half) < .03); assert.equal(posts.length, 2, `${posts.length} posts beside the steps at ${at}`);
    const lines = ring.flatMap(R => open(R, HEADS.filter(h => R.some((a, i) => { const b = R[(i + 1) % R.length]; return Math.abs(a[1 - h.j] - h.at[1 - h.j]) < .02 && Math.abs(b[1 - h.j] - h.at[1 - h.j]) < .02 && h.at[h.j] > Math.min(a[h.j], b[h.j]) && h.at[h.j] < Math.max(a[h.j], b[h.j]); }))));
    for (const l of lines) for (let i = 1; i < l.length; i++) assert.ok(!(across([l[i - 1], l[i], l[i]])), `the coaming runs on across the steps at ${at}`);
    assert.ok(lines.flat().some(p => Math.abs(p[1 - j] - at[1 - j]) < .001 && Math.abs(Math.abs(p[j] - at[j]) - half) < .001));
  }
});

test('no guy of a funnel is made fast in the walk', () => {
  // The feet stood free on the planks, .7 to 2 m inboard of the line of the davits.
  // But for the two a side that would come up through the collapsibles C and D: tests/fresh-boatdeck.test.js.
  // The fifth of funnel 1 ends on the roof of the officers' house, as st0403 shows (owner's note 90): its foot
  // must be within that roof and on its canvas. All others stand on the deck.
  const roof = plan.houses.boat.roofs.find(r => r.id === 'officers'), up = plan.funnels.stays.filter(g => Math.abs(g.foot[0] - FIFTH.roof[0]) < .01); assert.deepEqual(up.map(g => Math.sign(g.foot[1])).sort(), [-1, 1], 'one a side on the roof');
  for (const g of plan.funnels.stays) {
    const y = Math.abs(g.foot[1]), off = g.foot[2] - deckZ('boat', g.foot[0]), at = `foot at x ${g.foot[0].toFixed(1)}, y ${g.foot[1].toFixed(2)}, ${off.toFixed(3)} over the deck`;
    if (up.includes(g)) { assert.ok(inside(roof.ring, g.foot[0], g.foot[1]), at + ': not over the roof'); assert.ok(Math.abs(off - roof.rise - .06) < .02, at + `: the canvas lies ${(roof.rise + .06).toFixed(3)} over it`); continue; }
    assert.ok(y >= GUY.y - .01 || GUY.under(g.foot[0], Math.sign(g.foot[1]) * GUY.y), at); assert.ok(Math.abs(off) < .02, at);
  }
});

test('house of the second-class entrance: every plan of it ends at one line, blank wall before the corner, windows level with Rau', () => {
  // Rooms, roof and walls were at 64.278, the deck plan of Titanic has 63.9 to 64.05.
  const H = plan.houses.boat, r = H.roofs.find(r => r.id === 'second-house'), own = H.walls.filter(w => w.room === 'second-house'), ends = own.flatMap(w => [w.p[0], w.q[0]]);
  // The room within has moved with it, and its panelling stays behind the round corners.
  const within = roomOf('second-house'), c = ENTRY_HOUSE.r * (1 - Math.SQRT1_2); assert.equal(within.box[2], ENTRY_HOUSE.b);
  for (const W of lining('second-house', {height: 2.4})) for (let t = 0; t <= 1; t += .02) { const [x, y] = [0, 1].map(i => W.p[i] + (W.q[i] - W.p[i]) * t), dx = x - (ENTRY_HOUSE.b - ENTRY_HOUSE.r), dy = Math.abs(y) - (3.16 - ENTRY_HOUSE.r); if (dx > 0 && dy > 0) assert.ok(Math.hypot(dx, dy) < ENTRY_HOUSE.r - .03, `panelling at ${x.toFixed(2)}, ${y.toFixed(2)} comes through the corner`); }
  assert.ok(c > 0);
  // Rail on the house of funnel 4: each post by st0394 to port and st0393 to starboard.
  const feet = s.placed.filter(p => /stanchion/.test(p.kind) && p.p[0] > 71.3 && p.p[0] < 75.6 && Math.abs(p.p[1]) < 3.1 && p.p[2] > 30.5).map(p => p.p);
  assert.equal(feet.length, 2 * top.HOUSE4.length); for (const [x, y] of [[75.37, 2.96], [73.96, 2.96], [72.61, 2.96], [71.42, 1.65], [71.42, .41], [75.28, -2.96], [73.78, -2.96], [72.39, -2.96], [71.42, -1.64], [71.42, -.37]]) assert.ok(feet.some(p => Math.hypot(p[0] - x, p[1] - y) < .13), `no post at ${x}, ${y}`);
  assert.equal(r.b, ENTRY_HOUSE.b); assert.ok(Math.max(...ends) <= r.b + .001 && Math.max(...r.ring.map(p => p[0])) === r.b); assert.ok(r.b > 63.85 && r.b < 64.1);
  for (const k of [-1, 1]) { const w = own.filter(w => w.opening?.type !== 'door' && w.opening && Math.abs(w.p[1] - k * 3.16) < .02 && Math.abs(w.q[1] - k * 3.16) < .02); assert.equal(w.length, 2); assert.ok(Math.max(...w.flatMap(w => [w.p[0], w.q[0]])) < 62.36, 'st0393 and st0394 have bare plate from there to the corner'); }
});

test('the compass platform stands where st0386 has it, with its awning and its stair', () => {
  const p = plan.houses.boat.platforms.find(q => q.id === 'compass-platform'), t = plan.houses.boat.stairs.find(q => q.base);
  assert.ok(Math.abs(p.a - 131.12) < .1 && Math.abs(p.b - 132.93) < .1, `box ${p.a} to ${p.b}`); assert.ok(Math.abs(t.finish[0] - p.a) < .02, 'its stair goes with it');
  const T = trisOf('upper/platform-rails').flat().filter(q => q[0] > 128.4 && q[0] < 135 && Math.abs(q[1]) < 2.2), floor = deckZ('boat', 132) + top.COMPASS.floor, over = T.filter(q => q[2] > floor + 1.3 && q[2] < floor + 1.7);
  assert.ok(over.length > 200, 'no awning'); assert.ok(Math.min(...T.map(q => q[0])) < 129.3, 'the foot of the stair');
});

test('chairs of A let their foot rests hang, and the quarters roof has two rods from x 190.25', () => {
  // st0312 and st0285; st0403.
  const chairs = s.placed.filter(p => /^prop\/deck-chair/.test(p.kind) && p.p[2] < deckZ('boat', 80) - 1); assert.equal(chairs.length, 128); assert.ok(chairs.every(p => /rest=down/.test(p.kind)));
  for (const k of [-1, 1]) {
    const T = trisOf('front/roof-rail').flat().filter(p => p[1] * k > 0), end = Math.min(...T.map(p => p[0])), z = T.filter(p => p[0] < end + .1).map(p => p[2]).sort((a, b) => a - b);
    assert.ok(Math.abs(end - 190.25) < .05, `it ends at ${end.toFixed(2)}`); assert.equal(1 + z.filter((v, i) => i && v - z[i - 1] > .1).length, 2);
  }
});

test('rail and buoys of the docking bridge go out to its ends with it', () => {
  const b = plan.moorings.bridge, T = trisOf('upper/docking-bridge').flat(); assert.ok(Math.abs(b.half - POOP.bridge.half) < .001);
  for (const k of [-1, 1]) { const rail = T.filter(p => p[2] > b.z + 1.1).map(p => p[1] * k); assert.ok(Math.max(...rail) > b.half - .1, `the rail ends at ${Math.max(...rail).toFixed(2)}`); }
  const treads = b.treads; assert.ok(Math.abs(treads.at(-1).z - b.z) < .002, 'its stair reaches its floor');
});

test('the docking bridge carries what the plan and st0402 give it', () => {
  assert.equal(s.placed.filter(p => /lifebuoy/.test(p.kind)).length, 4);
  // The made instruments are set down by trades/bridge-gear.mjs; FRESH_BRIDGE=old has the symbols.
  const gear = trisOf('upper/docking-gear').flat(), D = plan.moorings.bridge.z, OBJECT = {wheel: /dock-wheel/, telegraph: /telegraph/, compass: /binnacle|compass/};
  const stands = NEW ? (kind, x, y) => PLACES.some(([name, p]) => OBJECT[kind].test(name) && Math.hypot(p[0] - x, p[1] - y) < .35 && Math.abs(p[2] - DOCK) < .01) : (kind, x, y) => gear.some(p => Math.hypot(p[0] - x, p[1] - y) < .35 && p[2] > D + .8);
  for (const [kind, x, y] of plan.moorings.bridge.fittings.filter(f => f[0] !== 'telephone')) assert.ok(stands(kind, x, y), `no ${kind} at ${x}, ${y}`);
  // Nothing but the wires crosses the way up the middle ladder.
  assert.ok(s.ladders.some(l => l.id === 'docking-bridge-middle'));
  // Clear of the telegraph wires and the steering rod that rise under it.
  for (const [x, y] of [[5.05, 1.5], [4.95, -1.5], [4.45, .9]]) for (const id of ['upper/docking-bridge', 'upper/docking-stair']) assert.ok(!trisOf(id).flat().some(p => Math.hypot(p[0] - x, p[1] - y) < .08 && p[2] < D - .2), `${id} stands in the wire at ${x}, ${y}`);
});

test('what stands on A, B and the poop hangs from nothing and stands in nothing else', () => {
  for (const f of below) if (!/lamp|lifebuoy/.test(f.kind)) { const d = ['A', 'B'].map(k => Math.abs(f.p[2] - deckZ(k, f.p[0]))); assert.ok(Math.min(...d) < .06, `${f.kind} at ${f.p.map(v => v.toFixed(1))} is ${Math.min(...d).toFixed(2)} off its deck`); }
  for (const c of top.COWLS) for (const i of plan.moorings.items) if (!/cowl/.test(i.kind)) assert.ok(c.x + .3 < i.a || c.x - .3 > i.b || c.y + .3 < i.lo || c.y - .3 > i.hi, `cowl at ${c.x}, ${c.y} stands in ${i.id}`);
});

test('every thing set down in numbers has a plainer form for the distance', () => {
  const n = new Map(); for (const p of s.placed) if (/^topside/.test(p.kind)) n.set(p.kind, (n.get(p.kind) ?? 0) + 1);
  for (const [kind, c] of n) { const k = kindOf.get(kind), t = (k.to - k.from) / 3; if (c * t < 2000) continue; const far = kindOf.get(k.forms?.far?.kind); assert.ok(far && k.forms.far.px > 20, `${kind} has none`); assert.ok((far.to - far.from) / 3 < t * .45, `${kind}: ${(far.to - far.from) / 3} of ${t} triangles are left`); }
});

test('gratings lie clear of the funnels and of the fresh water tank', () => {
  const all = [1, 2, 3].flatMap(top.gratings);
  assert.ok(all.length >= 9); assert.ok(!all.some(g => g.n === 1 && g.k < 0 && g.b < 181));
});

// A million triangles took .11 to .21 ms on the 4070 Ti (briefs/speed.md) and a
// 3060 is reckoned 2.1 to 3.2 times slower, so .7 ms at the most. The boat deck may
// take it 8 of its 16.7 ms. What is mine shall cost no more than .3 ms of the rest
// at the worst place to stand, and a third of that without the seats.
// Bare was 100,000 until the electric fans had a near form, with bolts and blades that are looked for from an arm's
// length: at the worst place two of them are that near, 23,000 together. Halves of squares without a face, and a dish
// over the far lamps that nobody sees, were taken out first (127,061 to 119,097); this is that and 5 per cent, 26 December.
const MOST = {worst: 400000, bare: 125000, stuart: 100000};
test('what the page draws of it stays within its budget, from the worst places and from Stuart', () => {
  const count = counter(s), net = []; for (let x = 50; x < 196; x += 4) for (const y of [-12, -9.6, -6, 0, 6, 9.6, 12]) net.push([x, y]);
  const eyes = standing(net, set.filter(f => /bench|chair/.test(f.kind)), set.filter(f => f.hi > f.lo + .5), top.surface), five = worst(count, eyes, {many: Infinity}), seats = n => [...n.by].reduce((t, [k, o]) => t + (/bench|chair/.test(k) ? o.tris : 0), 0);
  assert.ok(eyes.length > 250 && five.length >= 5);
  // All of them, not the first alone: whoever mends one place should see the others.
  const over = five.flatMap(n => { const at = `at ${n.eye.map(v => v.toFixed(1))} looking ${n.way}`; return [...n.all < MOST.worst ? [] : [`${n.all} triangles ${at}`], ...n.all - seats(n) < MOST.bare ? [] : [`${n.all - seats(n)} without the seats ${at}`]]; });
  assert.deepEqual(over, []);
  // The frame of his that the page shows, and his whole plate.
  for (const cam of [camera(stuart), camera({...stuart, crop: undefined}, 1469, 1080)]) { const n = count(cam); assert.ok(n.all - seats(n) < MOST.stuart, `${n.all - seats(n)} for Stuart`); assert.ok(n.all < MOST.worst); }
});

test('the forms change with the distance, as the page changes them', () => {
  const count = counter(s), b = top.BENCHES[2], from = (d, fov) => { const n = count(camera({eye: [b.x, b.y - d, 30.5], target: [b.x, b.y, 29.4], fov})); return [...n.by.keys()].filter(k => /bench/.test(k)); };
  assert.ok(from(5, 60).includes('prop/deck-bench')); assert.ok(!from(24, 60).includes('prop/deck-bench') && from(24, 60).includes('prop/deck-bench@form=far'));
  assert.ok(from(24, 20).includes('prop/deck-bench'), 'a long lens brings the finer form');
});

test('folded chairs stand clear of each other and of the benches, and st0394 has its two makes', () => {
  const near = every.filter(f => /deck-(chair|bench)/.test(f.kind)), span = (f, k) => [Math.min(...f.ring.map(p => p[k])), Math.max(...f.ring.map(p => p[k]))];
  for (const [i, f] of near.entries()) for (const g of near.slice(i + 1)) {
    if (Math.abs(f.p[2] - g.p[2]) > .5 || !(/folded/.test(f.kind) || /folded/.test(g.kind))) continue;
    // Two of one stack lie on each other, so their outlines cross. Whether there is room for
    // the wood is tested on the mesh, in fresh-deck-chair.test.js.
    const d = [g.p[0] - f.p[0], g.p[1] - f.p[1]], stack = /folded/.test(f.kind) && /folded/.test(g.kind) && Math.min(Math.abs(d[0]), Math.abs(d[1])) < .001;
    if (stack) { assert.ok(Math.hypot(...d) > top.PACK - .001, `${Math.hypot(...d)} apart`); continue; }
    const [x, y] = [0, 1].map(k => Math.min(span(f, k)[1], span(g, k)[1]) - Math.max(span(f, k)[0], span(g, k)[0])); assert.ok(Math.min(x, y) < .055, `${f.kind} at ${f.p.map(v => v.toFixed(2))} and ${g.kind} at ${g.p.map(v => v.toFixed(2))}`);
  }
  // Nor in a fan, a cowl or anything else set down: the row on the raised roof once stood in the
  // motor of fan 37. The bed of a fan is drawn with the roof, so it is reckoned here as well.
  const box = f => [span(f, 0), span(f, 1), [f.lo, f.hi]], beds = top.FANS.filter(f => f.motor === 'f').map(f => { const q = top.SCALE[f.kind], z = top.surface(f.x, f.y); return {kind: `bed of fan ${f.no}`, b: [[f.x - .5 * q, f.x + 1.02 * q], [f.y - .72 * q, f.y + .72 * q], [z, z + .1]]}; });
  const others = [...every.filter(g => !/deck-(chair|bench)/.test(g.kind)).map(g => ({kind: g.kind, b: box(g)})), ...beds];
  for (const f of near) if (/folded/.test(f.kind)) for (const g of others) assert.ok(box(f).some((r, k) => Math.min(r[1], g.b[k][1]) - Math.max(r[0], g.b[k][0]) < .005), `${f.kind} at ${f.p.map(v => v.toFixed(2))} stands in ${g.kind}`);
  const front = top.CHAIRS.filter(c => c.x === top.FRONT).sort((a, b) => b.y - a.y); assert.deepEqual(front.map(c => c.holman), [true, false, false, false, true]);
});
