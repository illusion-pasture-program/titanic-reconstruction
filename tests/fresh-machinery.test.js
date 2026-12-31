// Floors, steam mains, ways down and doors of the machinery spaces, drawn in
// memory without the rest of the ship.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Ship} from '../fresh/ship/core.mjs';
import {plan, deckZ, FLOORS} from '../fresh/ship/plan.mjs';
import {notches} from '../fresh/ship/rooms/machinery-floors.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {FONT, PAINTED, bands} from '../fresh/ship/rooms/machinery-fittings.mjs';
import {AXIS, MAINS, FURNACES, HOLE, extents, R, TURN, HEAD, PITCH} from '../fresh/ship/rooms/machinery-boilers.mjs';
import {LAMPS} from '../fresh/ship/rooms/machinery-stokehold.mjs';
import {side} from '../fresh/ship/rooms/machinery-kit.mjs';
import {watch} from '../fresh/ship/rooms/machinery-watch.mjs';
import {WAY6, WAY_CUT} from '../fresh/ship/rooms/machinery-way.mjs';
import {DOORS} from '../fresh/ship/trades/openings.mjs';
import {MOTION, AXLE} from '../fresh/ship/rooms/machinery-allen.mjs';
import {SETTINGS, loadProps} from '../fresh/ship/props.mjs';
import {SETS} from '../fresh/ship/rooms/machinery-electric.mjs';
import {works} from '../fresh/ship/works.mjs';
import {check} from '../fresh/ship/works-check.mjs';

const ship = new Ship(); ship.kinds = new Ship();
await assemble(ship, {only: ['machinery', 'openings']});
const P = i => ship.pos.slice(i * 3, i * 3 + 3), tris = new Map();
for (let i = 0; i < ship.idx.length; i += 3) { const id = ship.parts[ship.vpart[ship.idx[i]]].id; if (!tris.has(id)) tris.set(id, []); tris.get(id).push([0, 1, 2].map(k => ship.idx[i + k])); }
const of = test => [...tris].filter(([id]) => test(id)).flatMap(([, t]) => t);
// Height of the highest level face of `list` over a point, below `under`.
function floorAt(list, x, y, under) {
  let best = -Infinity;
  for (const t of list) {
    const [a, b, c] = t.map(P), d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(d) < 1e-9) continue;
    const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d, v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d; if (u < 0 || v < 0 || u + v > 1) continue;
    const z = u * a[2] + v * b[2] + (1 - u - v) * c[2]; if (z < under && z > best) best = z;
  }
  return best;
}

test('the plates lie at the heights of FLOORS, from boiler room 6 to the turbine room', () => {
  const lay = of(id => /^machinery-(br\d-floor|passages|er-floor|er-steps|tr-floor)$/.test(id));
  for (const [x, y, z] of [[190, 5.3, FLOORS.stokehold], [187.2, .1, FLOORS.stokehold], [184, -2.9, FLOORS.stokehold], [155, -7.9, FLOORS.stokehold], [120.3, 3, FLOORS.stokehold], [105.8, -2.5, FLOORS.stokehold], [98.33, .1, FLOORS.engine], [92, 9.8, FLOORS.engine], [78, -3.3, FLOORS.turbineForward], [69.9, -3.1, FLOORS.turbineStep.z], [66, -3.3, FLOORS.turbineAft]])
    assert.ok(Math.abs(floorAt(lay, x, y, z + .3) - z) < .02, `floor at ${x}, ${y}: ${floorAt(lay, x, y, z + .3)} for ${z}`);
});

test('no step in a way between two rooms is higher than a man goes up', () => {
  const lay = of(id => /^machinery-(br\d-floor|passages|er-floor|er-steps|tr-floor|el-room)$/.test(id));
  for (const [x0, x1, y] of [[104.5, 101.9, -2.57], [82.2, 80, -1.493], [71, 68.8, -3.1], [66, 63.5, -3.62]]) {
    let last = null; for (let x = x0; x > x1; x -= .05) { const z = floorAt(lay, x, y, 3.6); if (z === -Infinity) continue; if (z < 1.7 && Math.abs(x - 65.017) < .1) continue; if (last !== null) assert.ok(Math.abs(z - last) < .32, `a step of ${(z - last).toFixed(3)} at x ${x.toFixed(2)}, y ${y}`); last = z; }
  }
});

test('the main steam pipes pass clear of every uptake', () => {
  const lines = MAINS.flatMap(([pts, size]) => pts.slice(1).map((p, i) => [pts[i], p, size / 2])), worst = [Infinity];
  for (const t of of(id => /^machinery-uptake-/.test(id))) {
    const [a, b, c] = t.map(P); if (Math.min(a[2], b[2], c[2]) > 11) continue;
    for (let i = 0; i <= 5; i++) for (let j = 0; j <= 5 - i; j++) {
      const u = i / 5, v = j / 5, p = [0, 1, 2].map(k => a[k] * u + b[k] * v + c[k] * (1 - u - v)), q = [p[0], Math.abs(p[1]), p[2]];
      for (const [m, n, r] of lines) { const d = m.map((w, k) => n[k] - w), s = Math.min(1, Math.max(0, q.reduce((e, w, k) => e + (w - m[k]) * d[k], 0) / d.reduce((e, w) => e + w * w, 0))), gap = Math.hypot(...q.map((w, k) => w - m[k] - d[k] * s)) - r; if (gap < worst[0]) worst.splice(0, 2, gap, p); }
    }
  }
  assert.ok(worst[0] > .02, `${worst[0].toFixed(3)} left at ${worst[1]?.map(v => v.toFixed(2))}`);
});

test('the feed mains, port and starboard, do not touch each other', () => {
  const runs = JSON.parse(readFileSync(new URL('../fresh/crew/runs/machinery.json', import.meta.url), 'utf8')).runs, main = side => runs.find(r => r.id === `fresh/feed-main-${side}`), [p, s] = ['port', 'stbd'].map(main);
  assert.ok(p && s, 'both feed mains are in the runs');
  const dots = r => r.path.slice(1).flatMap((b, i) => { const a = r.path[i], n = Math.ceil(Math.hypot(...a.map((v, k) => b[k] - v)) / .05); return Array.from({length: n + 1}, (_, j) => a.map((v, k) => v + (b[k] - v) * j / n)); });
  const far = dots(s); let least = Infinity, at; for (const a of dots(p)) for (const b of far) { const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (d < least) { least = d; at = a; } }
  assert.ok(least > (p.size + s.size) / 2, `${least.toFixed(3)} between their centre lines at ${at.map(v => v.toFixed(2))}`);
});

test('no uptake stands in the climbing room of a ladder in the casings', () => {
  const list = ship.ladders.filter(l => /fidley/.test(l.id)), solid = of(id => /^machinery-uptake-/.test(id)); assert.ok(list.length >= 12, `${list.length} ladders`);
  // The body: from the rungs out to .45 on the side of the climber, .2 each way.
  for (const l of list) for (const t of solid) {
    const T = t.map(P), z0 = Math.min(...T.map(v => v[2])), z1 = Math.max(...T.map(v => v[2])); if (z1 < l.foot[2] + .1 || z0 > l.head[2]) continue;
    for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8 - i; j++) {
      const p = [0, 1, 2].map(k => (T[0][k] * i + T[1][k] * j + T[2][k] * (8 - i - j)) / 8), h = (p[2] - l.foot[2]) / (l.head[2] - l.foot[2]); if (h < 0 || h > 1) continue;
      const dx = p[0] - l.foot[0] - (l.head[0] - l.foot[0]) * h, dy = p[1] - l.foot[1] - (l.head[1] - l.foot[1]) * h, out = dx * l.side[0] + dy * l.side[1], across = Math.abs(dx * l.side[1] - dy * l.side[0]);
      assert.ok(!(out > 0 && out < .45 && across < .2), `${l.id} at ${p.map(v => v.toFixed(2))}`);
    }
  }
});

test('a man can come from the door on E to the plates of boiler room 6', () => {
  const ids = ship.ladders.map(l => l.id); for (const id of ['machinery/way-6/upper', 'machinery/way-6/lower']) assert.ok(ids.includes(id), id);
  for (const f of plan.fidleys) assert.equal(ids.filter(i => i.startsWith(`machinery/${f.id}/`)).length, f.runs.length, f.id);
  // Each leg starts where the last one ends.
  assert.ok(Math.abs(WAY6.D.foot[2] - FLOORS.stokehold) < 1e-6); assert.ok(Math.abs(WAY6.A.head[2] - WAY6.door.z) < 1e-6); assert.ok(Math.abs(WAY6.A.foot[2] - WAY6.B.head[2]) < 1e-6);
  assert.ok(plan.cuts.includes(WAY_CUT), 'the slot in F'); assert.ok(plan.houses.F.walls.some(w => w.room === 'f-third-no3-fan-room' && w.opening?.type === 'loading'), 'the way into the fan room');
});

test('there are twelve watertight doors on the tank top, each on its sill', () => {
  assert.equal(DOORS.length, 12); assert.equal(new Set(DOORS.map(d => d.id)).size, 12);
  for (const d of DOORS) { const p = ship.parts.find(p => p.id === `openings/wt-${d.id}`); assert.ok(p, d.id); assert.ok(p.lo[2] < d.base, d.id); // One object with its plate as a moving part, where frame and plate were two stand-ins; let go at the blow.
    const hung = ship.placed.filter(q => q.part === ship.parts.indexOf(p) && /^prop\/watertight-door/.test(q.kind)); assert.equal(hung.length, 1, d.id); assert.deepEqual(hung[0].night, [{t: 0, drive: 'fall'}], d.id); assert.ok(Math.abs(hung[0].p[2] - d.base) < 1e-6, d.id); }
});

test('no head of a tunnel, passage or hold comes into the orlop', () => {
  // Hangers and stair rails aside, the highest point of each at every x.
  for (const id of ['machinery-tunnels-plating', 'machinery-tunnels-skin', 'machinery-firemen', 'machinery-hold-no3', 'machinery-hold-no2']) for (const t of of(i => i === id)) for (const [x, , z] of t.map(P)) assert.ok(z < deckZ('orlop', x) - .05, `${id} at x ${x.toFixed(2)}: ${z.toFixed(3)}`);
});

test('the turbine-room plates end at bulkhead L and pass round its uprights', () => {
  const xs = of(id => id === 'machinery-tr-floor').flatMap(t => t.map(P)), L = 81.382; assert.ok(Math.max(...xs.map(p => p[0])) < L - .03);
  for (const [x0, y0, x1, y1] of notches(L, FLOORS.turbineForward)) assert.ok(!of(id => id === 'machinery-tr-floor').some(t => { const c = [0, 1].map(k => t.map(P).reduce((s, p) => s + p[k], 0) / 3); return c[0] > x0 && c[0] < x1 && c[1] > y0 && c[1] < y1; }), `upright at y ${y0}`);
});

test('the shell of a boiler meets its end plates all round', () => {
  // The edge of the shell plate stands on the flange of the end plate and goes in
  // under it, with corners at the same 48 places. With 44 against 48, slits opened.
  const Y = 2.656, near = of(id => id === 'machinery-br6-shells').flatMap(t => t.map(P)).filter(q => q[0] > 194.6 && q[0] < 194.9).map(q => [Math.hypot(q[1] - Y, q[2] - 4.798), Math.atan2(q[2] - 4.798, q[1] - Y)]);
  const turns = (lo, hi) => new Set(near.filter(([r]) => r > lo && r < hi).map(([, t]) => Math.round((t + Math.PI) / (2 * Math.PI) * 480) % 480));
  const lip = turns(R - TURN / 2 - .001, R - TURN / 2 + .001), rim = turns(R - .041, R - .039); assert.equal(rim.size, 48); assert.deepEqual([...lip].sort(), [...rim].sort());
});

test('the sheet on a boiler end is neither stretched nor dragged round the rim', () => {
  // Turned by its own girth each ring took the sheet along: .7 m of slant on .1 m
  // of flange, which made wood grain of rust. Every triangle keeps its shape.
  const Y = 2.656, list = of(id => id === 'machinery-br6-shells').filter(t => t.every(i => { const p = P(i), r = Math.hypot(p[1] - Y, p[2] - 4.798); return p[0] > 194.35 && p[0] < 194.81 && r > 2.25 && r < R + .001; })); assert.ok(list.length > 400, `${list.length}`);
  const uv = i => ship.uv.slice(i * 2, i * 2 + 2); let worst = 1;
  for (const t of list) for (let k = 0; k < 3; k++) { const [a, b] = [t[k], t[(k + 1) % 3]], p = P(a), q = P(b), m = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), [u, v] = [uv(a), uv(b)], n = Math.hypot(u[0] - v[0], u[1] - v[1]); if (m > .02 /* not the bevel of the caulked edge */) worst = Math.max(worst, n / m, m / n); }
  assert.ok(worst < 1.15, `stretched ${worst.toFixed(2)} times`);
});

test('108 rivets to a row at each end of a boiler, and the ends of its butt straps', () => {
  assert.ok(Math.abs(2 * HEAD / PITCH - .57) < .01); // Fig. 45: head .57 of the pitch
  const near = ship.placed.filter(p => ship.parts[p.part].id === 'machinery-br6-shells'); assert.equal(near.filter(p => /rivets-end/.test(p.kind)).length, 4 * 2 * 12); assert.equal(near.filter(p => /strap-/.test(p.kind)).length, 4 * 4);
});

test('no boiler chair and no floor of cement reaches out of the ship, and no slit is left at the bilge', () => {
  for (const [n, [a, e]] of Object.entries(extents)) {
    for (const t of of(id => id === `machinery-br${n}-shells`)) for (const i of t) { const [x, y, z] = P(i); if (z < 3.4) assert.ok(Math.abs(y) < side(x, z) + .02, `room ${n}: ${[x, y, z].map(v => v.toFixed(2))}, side ${side(x, z).toFixed(2)}`); }
    for (const p of ship.placed.filter(p => p.kind === 'machinery/chair' && p.p[0] > a && p.p[0] < e)) assert.ok(Math.abs(p.p[1]) + 2.29 < side(p.p[0], 1.6), `room ${n}: chair at ${p.p}`);
    // The cement reaches the lining at every frame between the bulkheads.
    const low = of(id => id === `machinery-br${n}-floor`).filter(t => t.every(i => P(i)[2] < 1.95));
    for (let x = a + .4; x < e - .3; x += .7) for (const q of [-1, 1]) { const y = q * (side(x, deckZ('tankTop', x)) - .01); assert.ok(floorAt(low, x, y, 2) > 1.5, `room ${n}: slit at ${x.toFixed(2)}, ${y.toFixed(2)}`); }
  }
});

test('every firing end has two water gauges of the maker, each before its slot, and room 6 a lamp beside each', () => {
  for (const n of [1, 2, 3, 4, 5, 6]) {
    const here = ship.placed.filter(p => ship.parts[p.part].id === `machinery-br${n}-fronts`), all = here.filter(p => /^prop\/water-gauge/.test(p.kind)), dials = here.filter(p => p.kind === 'machinery/dial').length;
    assert.ok(dials > 0); assert.equal(all.length, dials * 2, `room ${n}`); assert.equal(all.filter(p => /right/.test(p.kind)).length, all.length / 2);
    for (const p of all) assert.ok(Math.abs(p.p[2] - AXIS - 1.152) < 1e-6);
    // Nothing of the smokebox lies in a slot .20 wide, from its foot to the bar over it.
    const list = of(id => id === `machinery-br${n}-fronts`); for (const p of all) {
      const c = Math.cos(p.turn), s = Math.sin(p.turn); assert.ok(!list.some(t => { const q = t.map(P), m = [0, 1, 2].map(k => (q[0][k] + q[1][k] + q[2][k]) / 3), dx = m[0] - p.p[0], dy = m[1] - p.p[1], x = dx * c + dy * s, y = -dx * s + dy * c, z = m[2] - AXIS; return x > .02 && x < .85 && Math.abs(y) < .095 && z > -.2 && z < .87; }), `room ${n}: plate in the slot at ${p.p.map(v => v.toFixed(2))}`);
    }
    if (n === 6) { const lamps = here.filter(p => p.kind === 'machinery/gauge-lamp'); assert.equal(lamps.length, all.length); for (const l of lamps) assert.ok(all.some(p => Math.hypot(p.p[1] - l.p[1]) < .4 && Math.abs(l.p[2] - .2 - p.p[2]) < .2), `lamp at ${l.p}`); }
  }
});

test('a painted or chalked stroke is one whole band without a fold', () => {
  const all = [...Object.entries(FONT).map(e => [...e, .16, 0, 3]), ...Object.entries(PAINTED).filter(([c]) => c > 0 && c < 6 /* five boilers abreast at most */).map(e => [...e, .20, .12, 4])];
  for (const [c, lines, w, brush, cuts] of all) for (const line of lines) for (const band of bands(line, cuts, w, brush)) for (let i = 1; i < band.length; i++) {
    const [a, b] = band[i - 1], [d, e] = band[i], area = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    assert.ok(area(a, d, e) > -1e-6 && area(a, e, b) > -1e-6, `${c}: folded at ${d.map(v => v.toFixed(2))}`); const l = Math.hypot(d[0] - e[0], d[1] - e[1]); assert.ok(l < w * 2.5 && l > Math.min(w, brush || w) * .9, `${c}: ${l.toFixed(3)} broad`);
  }
});

test('no lamp of a bunker face hangs in an ash hoist', () => {
  const H = ship.placed.filter(p => /^prop\/ash-hoist(@|$)/.test(p.kind)), L = ship.lamps.filter(l => /^machinery-br\d-lamps$/.test(l.part) && l.p[2] > 4.95 && l.p[2] < 5.35); assert.ok(L.length > 60, `${L.length} lamps`);
  assert.equal(H.length, 4);
  for (const h of H) for (const l of L) if (Math.abs(l.p[0] - h.p[0]) < .8) assert.ok(Math.abs(l.p[1] - h.p[1]) > .55, `lamp at ${l.p} in the hoist at ${h.p}`);
});

test('no white paint of bulkhead D shows over the sooty plate round its door', () => {
  const head = Math.max(...plan.bulkheads.filter(b => b.d === 'tankTop' && Math.abs(b.a[0] - 197.394) < .06 && b.a[1] > -2.6 && b.b[1] < 2.6).map(b => b.h0));
  const top = Math.max(...of(id => id === 'machinery-br6-bunkers').flat().map(P).filter(p => Math.abs(p[0] - 197.346) < .002).map(p => p[2]));
  assert.ok(head > 4.5 && top > head, `plate to ${top.toFixed(3)}, paint to ${head.toFixed(3)}`);
});

test('the lamps on the bunker faces are those the electrician has wired', () => {
  // runs/electrical-lamps.json: seven to a stokehold, two stokeholds to rooms 2 to 5.
  for (let n = 1; n <= 6; n++) {
    const L = ship.lamps.filter(l => l.part === `machinery-br${n}-lamps` && l.p[2] > 4.95 && l.p[2] < 5.35 /* brackets at 5.35, whoever makes them */), by = new Map(); for (const l of L) { const k = l.p[0].toFixed(1); by.set(k, [...by.get(k) ?? [], l.p[1]]); }
    assert.equal(by.size, n === 1 ? 1 : 2, `room ${n}`);
    for (const [x, ys] of by) { ys.sort((p, q) => p - q); const wide = side(+x, 5) - .9; assert.equal(ys.length, LAMPS.filter(y => Math.abs(y) < wide).length, `room ${n}, x ${x}`); for (let i = 1; i < ys.length; i++) assert.ok(ys[i] - ys[i - 1] < (n === 6 ? 5.8 : 5.1) /* one makes way for the gear of a door */, `dark from ${ys[i - 1]} to ${ys[i]} in room ${n}`); }
  }
});

test('every hanging lamp hangs from something', () => {
  const L = ship.placed.filter(p => /stokehold-hanging-lamp/.test(p.kind)), own = i => /-lamps$/.test(ship.parts[ship.vpart[i]].id), gap = L.map(() => Infinity); assert.equal(L.length, 186 /* 188 until the firemen's passage was built after its plan: two of its nine hung in what is now the shaft of the spiral stairs, where three lamps on brackets burn instead */);
  for (let i = 0; i < ship.idx.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => ship.idx[i + k] * 3), q = ship.pos, x0 = q[a], y0 = q[a + 1], ux = q[b] - x0, uy = q[b + 1] - y0, vx = q[c] - x0, vy = q[c + 1] - y0, d = ux * vy - vx * uy; if (Math.abs(d) < 1e-9 || own(ship.idx[i])) continue;
    L.forEach(({p}, k) => { const x = p[0] + .003 - x0, y = p[1] + .004 - y0, s = (x * vy - vx * y) / d, t = (ux * y - x * uy) / d; if (s >= 0 && t >= 0 && s + t <= 1) gap[k] = Math.min(gap[k], Math.abs(q[a + 2] + s * (q[b + 2] - q[a + 2]) + t * (q[c + 2] - q[a + 2]) - p[2])); });
  }
  // On a bar between two boilers, whose length is that of the gap; or against a plate.
  // The rest are under decks of the hull, which is not drawn here: there the fit check looks.
  const bars = L.filter(l => /bar=/.test(l.kind)), free = L.filter((l, k) => !/bar=/.test(l.kind) && gap[k] > .02); assert.equal(bars.length, 4 + 4 * 4 * 2 + 3 * 2, 'the gaps of room 1, of 2 to 5, of 6');
  for (const l of bars) assert.ok(Math.abs(+/bar=([\d.]+)/.exec(l.kind)[1] - .43) < .005, l.kind);
  for (const l of free) assert.ok(/-(lamps|passages)$/.test(ship.parts[l.part].id) && Math.min(...['D', 'E', 'F', 'G', 'orlop'].map(k => Math.abs(deckZ(k, l.p[0]) - .1 - l.p[2]))) < .06, `${ship.parts[l.part].id} ${l.p.map(v => v.toFixed(2))} hangs from nothing`);
});

test('barrows stand clear of racks and ejectors', () => {
  const at = re => ship.placed.filter(p => re.test(p.kind)).map(p => p.p), b = at(/^(machinery\/barrow|prop\/coal-barrow)/); assert.ok(b.length >= 6, `${b.length} barrows`);
  for (const p of b) for (const q of at(/^(machinery\/irons$|prop\/ash-ejector)/)) assert.ok(Math.abs(p[0] - q[0]) > 1.2 || Math.abs(p[1] - q[1]) > 1.2, `${p} and ${q}`);
});

test('eleven telegraphs hang on the bunker plates, clear of what else hangs there', () => {
  const kinds = /machinery\/telegraph-box|boiler-room-telegraph/, list = ship.placed.filter(p => kinds.test(p.kind)); assert.equal(list.length, 11);
  const walls = [...new Set(plan.machinery.bunkers.map(k => k.x))].concat(109.37, 102.413, 197.394), others = ship.placed.filter(p => /machinery\/(kilroy|regulator)|regulator|kilroy/.test(p.kind));
  for (const t of list) {
    const at = t.p.map(v => v.toFixed(2)).join(', '), f = Math.cos(t.turn) > 0 ? 1 : -1; assert.ok(Math.abs(t.p[2] - FLOORS.stokehold - 2.30) < .002, at);
    assert.ok(Math.min(...walls.map(x => Math.abs(x - t.p[0]))) < .05 /* the plate stands .037 before the bulkhead */, `no plate behind ${at}`);
    // Nor within the gear of a watertight door, which ends 1.36 m to port of J to E.
    for (const d of DOORS) if (d.face < 0 && Math.abs(d.x - t.p[0]) < .2 && d.id !== 'D-aft') assert.ok(t.p[1] - d.y > 1.6 || t.p[1] - d.y < -.9, `door ${d.id} beside ${at}`);
    // The bell is to its left, .45 from the middle; to the right it takes .20.
    for (const o of others) if (Math.abs(o.p[0] - t.p[0]) < .4) { const d = (o.p[1] - t.p[1]) * f; assert.ok(d > .55 || d < -.3, `${o.kind} beside ${at}: ${d.toFixed(2)}`); }
  }
});

// Andrews' notebook, the sale of Olympic in 1935 and the one from the wreck, against
// The Shipbuilder: see rooms/machinery-stoking.mjs. Heights: the makers' instructions.
test('one duplex indicator to each of eleven stokeholds, and two regulators in the engine room', () => {
  const all = ship.placed.filter(p => /kilroy/.test(p.kind)), regs = ship.placed.filter(p => /machinery\/regulator/.test(p.kind)), tel = ship.placed.filter(p => /boiler-room-telegraph|telegraph-box/.test(p.kind));
  assert.equal(all.length, 11); assert.ok(all.every(p => /kilroy-duplex-[123]$/.test(p.kind)));
  assert.equal(regs.length, 2); for (const p of regs) { assert.ok(/^machinery-er-/.test(ship.parts[p.part].id)); assert.ok(p.p[0] > 81.4 && p.p[0] < 102.4 && p.p[2] - FLOORS.engine > 1.3 && p.p[2] - FLOORS.engine < 1.7, `${p.p}`); }
  // One before every telegraph: the same eleven walls, looking the same way.
  for (const t of tel) assert.equal(all.filter(p => Math.abs(p.p[0] - t.p[0]) < .45 && Math.cos(p.turn) * Math.cos(t.turn) > 0).length, 1, `stokehold at ${t.p[0]}`);
  for (const p of all) {
    const up = (p.p[2] - FLOORS.stokehold) / .3048; assert.ok(up >= 7 && up <= 9, `${up} ft`);
    assert.ok(Math.abs(p.p[1]) < (p.p[0] > 196 ? 1.35 : .3), `${p.p} is not near the middle`);
    assert.ok(Math.abs(Math.sin(p.turn)) < .001, 'its faces look to port and starboard');
  }
  const k = ship.kinds.byId.get('kind/machinery/kilroy-duplex-1'); assert.ok(Math.abs(k.hi[0] - .397) < .003, `${k.hi[0]} out`);
});

test('both faces of each duplex indicator are seen from the stokehold', () => {
  const list = ship.placed.filter(p => /kilroy-duplex/.test(p.kind)), K = ship.kinds, near = (x, r) => list.map((p, i) => Math.abs(p.p[0] - x) < r ? i : -1).filter(i => i >= 0), tris = list.map(() => []), of = new Map();
  const add = v => { const lo = Math.min(v[0][2], v[1][2], v[2][2]), hi = Math.max(v[0][2], v[1][2], v[2][2]); if (hi > 3.6 && lo < 5.2) for (const i of near(v[0][0], 3)) tris[i].push(v); };
  const P = (m, i) => [m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]], sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  for (let i = 0; i < ship.idx.length; i += 3) add([0, 1, 2].map(k => P(ship, ship.idx[i + k])));
  for (let i = 0; i < K.idx.length; i += 3) { const id = K.parts[K.vpart[K.idx[i]]].id; if (!of.has(id)) of.set(id, []); of.get(id).push([0, 1, 2].map(k => P(K, K.idx[i + k]))); }
  for (const p of ship.placed) if (!/kilroy-duplex/.test(p.kind) && near(p.p[0], 4).length) { const c = Math.cos(p.turn), n = Math.sin(p.turn); for (const t of of.get('kind/' + p.kind) ?? []) add(t.map(v => { const [x, y, z] = v.map((w, k) => w * p.scale[k]); return [p.p[0] + x * c - y * n, p.p[1] + x * n + y * c, p.p[2] + z]; })); }
  const stops = (o, e, [a, b, c]) => { const d = sub(e, o), u = sub(b, a), v = sub(c, a), h = cr(d, v), k = dot(u, h); if (Math.abs(k) < 1e-12) return false; const w = sub(o, a), p = dot(w, h) / k; if (p < 0 || p > 1) return false; const j = cr(w, u), r = dot(d, j) / k; if (r < 0 || p + r > 1) return false; const t = dot(v, j) / k; return t > .001 && t < .999; };
  list.forEach((p, i) => { const f = Math.cos(p.turn) > 0 ? 1 : -1;
    for (const q of [-1, 1]) for (const far of [1.5, 3, 6]) {
      if (p.p[0] > 196 && q > 0 && far === 3) continue; // there the ladders from G come down between
      const o = [p.p[0] + f * .209, p.p[1] + q * .10, p.p[2] - .094], e = [p.p[0] + f * .9, p.p[1] + q * far, FLOORS.stokehold + 1.6]; assert.ok(!tris[i].some(t => stops(o, e, t)), `x ${p.p[0].toFixed(2)}: its ${q > 0 ? 'port' : 'starboard'} face is hidden at ${far} m`);
    } });
});

test('the doors of the shaft tunnels stay under the deck over them', () => {
  for (const [id, x, top] of [['O', 28.2, deckZ('orlop', 28.2) - .12], ['N', 44.95, 6.28]]) { const at = ship.placed.filter(p => /^prop\/watertight-door/.test(p.kind) && Math.abs(p.p[0] - x) < .5); assert.equal(at.length, 1, id); for (const p of at) { const k = ship.kinds.byId.get('kind/' + p.kind); assert.ok(p.p[2] + k.hi[2] * p.scale[2] < top + .001, `${id} ${p.kind}: ${p.p[2] + k.hi[2] * p.scale[2]} under ${top}`); } }
});

test('each furnace front stands on a round hole, whole within the flat of the end plate', () => {
  for (const [y, z] of FURNACES) assert.ok(Math.hypot(y, z) + HOLE < 2.26, `${y}, ${z}`);
  const [a, b] = [FURNACES[0], FURNACES[1]]; assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 2 * HOLE + .02);
  assert.equal(ship.placed.filter(p => /furnace/.test(p.kind)).length, 159);
});

test('the fires follow the call of the indicators, and those of room 1 are out', () => {
  for (let n = 1; n <= 6; n++) {
    const {all, calls} = watch(n, ...extents[n]), open = all.filter(f => f.open), fronts = ship.placed.filter(p => ship.parts[p.part].id === `machinery-br${n}-fronts` && /furnace/.test(p.kind)); assert.equal(fronts.length, all.length);
    if (n === 1) { assert.ok(all.every(f => f.fire === 'drawn' && f.damper && !f.open)); continue; }
    // One called in each stokehold, one being cleaned, and what was called before
    // is still open where that breaks no rule.
    assert.ok(open.length >= 4 && open.length <= 5, `room ${n}: ${open.length} open`); assert.equal(all.filter(f => f.fire === 'banked').length, 2);
    // No opposite doors of one boiler open together, and no two of one boiler.
    assert.equal(new Set(open.map(f => f.boiler)).size, open.length, `room ${n}`);
    for (const h of [0, 1]) assert.equal(open.filter(f => f.hold === h && f.why === 'being fired').length, 1);
    assert.deepEqual(new Set(ship.placed.filter(p => ship.parts[p.part].id === `machinery-br${n}-gear` && /kilroy/.test(p.kind)).map(p => +p.kind.at(-1))), new Set(calls.map(c => c.no)));
  }
});

// The generating sets: a mesh of one, whole, turned once by works.mjs.
test('a generating set turns once round and nothing in it strikes, in both hands', async () => {
  const was = SETTINGS.mesh; SETTINGS.mesh = true; const props = await loadProps({only: ['generating-set']});
  try {
    for (const hand of ['left', 'right']) { const got = props.make(new Ship(), 'generating-set', {with: {hand}}); assert.ifError(got.error); const bad = check(works(MOTION), {mesh: got.mesh, steps: 25}).filter(f => !f.ok).map(f => `${f.what}: ${f.says}`); assert.deepEqual(bad, [], hand); }
  } finally { SETTINGS.mesh = was; }
  for (const n of ['shaft', 'flywheel', 'armature']) { const p = MOTION.parts[n]; assert.deepEqual([p.turn, p.at[1], p.at[2]], [[1, 0, 0], 0, AXLE], `${n} lies on the axis`); }
});

test('four generating sets stand on the plan, doors to the middle line, clear of the deck', () => {
  assert.equal(SETS.length, 4);
  for (const s of SETS) {
    const [c, ...more] = ship.placed.filter(p => ship.parts[p.part].id === `machinery-el-set-${s.n}` && /^prop\/generating-set/.test(p.kind)); assert.ok(c && !more.length, `set ${s.n} stands once`);
    const door = c.kind.endsWith('left') ? 1 : -1; assert.equal(Math.sign(door * Math.cos(c.turn)), -Math.sign(s.y)); assert.ok(Math.abs(c.p[2] - 2.241) < .001);
    const top = c.p[2] + ship.kinds.byId.get('kind/' + c.kind).hi[2]; assert.ok(top < 6.06, `set ${s.n} reaches ${top}, the beams begin at 6.06`);
  }
});

test('no steam gear or fitting stands through the skin or the plates', () => {
  for (const p of ship.placed.filter(p => /^machinery\/(barrow|shovel|irons|bucket|oil-can)/.test(p.kind))) assert.ok(p.p[2] > FLOORS.stokehold - .01 && p.p[2] < FLOORS.stokehold + .8, `${p.kind} at ${p.p}`);
});
