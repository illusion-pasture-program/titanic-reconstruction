// Ash hoists and ash ejectors of the boiler rooms (owner's notes 115, 117, 118): nothing in the group
// goes through anything else, every hand wheel has room for a hand, the bag has its way up, a man can
// pass. Rooms 2 to 6 have the gear; room 1 has none on Plates V and VI.
import test from 'node:test';
import assert from 'node:assert/strict';

process.env.FRESH_DRAWN = '0';
const {Ship} = await import('../fresh/ship/core.mjs'), hoist = await import('../fresh/ship/props/ash-hoist.mjs'), ejector = await import('../fresh/ship/props/ash-ejector.mjs');
const {PITS, PLATES, INLET, FOOT} = await import('../fresh/ship/rooms/machinery-ash.mjs');
const HAND = .04; // free all round the rim of a wheel, for the fingers

// --- triangles that meet
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const boxOf = t => [0, 1, 2].flatMap(k => [Math.min(t[0][k], t[1][k], t[2][k]), Math.max(t[0][k], t[1][k], t[2][k])]), apart = (a, b) => a[0] > b[1] || b[0] > a[1] || a[2] > b[3] || b[2] > a[3] || a[4] > b[5] || b[4] > a[5];
// Along which directions two triangles may lie clear of one another; a touch of less than .1 mm is none.
function meet(s, t) {
  const e = s.map((p, i) => sub(s[(i + 1) % 3], p)), f = t.map((p, i) => sub(t[(i + 1) % 3], p)), n = cross(e[0], e[1]), m = cross(f[0], f[1]);
  for (const d of [n, m, ...e.flatMap(u => f.map(v => cross(u, v))), ...e.map(u => cross(n, u)), ...f.map(v => cross(m, v))]) { const l = Math.hypot(...d); if (l < 1e-9) continue; const a = s.map(p => dot(p, d)), b = t.map(p => dot(p, d)); if (Math.min(...a) >= Math.max(...b) - 1e-4 * l || Math.min(...b) >= Math.max(...a) - 1e-4 * l) return false; }
  return true;
}
const facesOf = (s, from = 0, to = s.idx.length, move = p => p) => { const at = i => move([0, 1, 2].map(k => s.pos[3 * i + k])), out = []; for (let i = from; i < to; i += 3) { const t = [at(s.idx[i]), at(s.idx[i + 1]), at(s.idx[i + 2])]; out.push({t, b: boxOf(t)}); } return out; };
function crossing(P, Q) { const all = P.reduce((m, p) => m.map((v, i) => i % 2 ? Math.max(v, p.b[i]) : Math.min(v, p.b[i])), [9e9, -9e9, 9e9, -9e9, 9e9, -9e9]), near = Q.filter(q => !apart(q.b, all)); for (const p of P) for (const q of near) if (!apart(p.b, q.b) && meet(p.t, q.t)) return p.t[0].map(v => +v.toFixed(3)); return null; }
// A thing drawn by itself.
function made(draw, given = {}) { const s = new Ship(); s.part({id: 'one', name: 'one', parent: 'ship', material: 'machBed', evidence: 'test', status: 'inferred'}, g => { g.step = .4; draw(g, {with: given}); }); return facesOf(s); }
const partsOf = (m, given) => Object.fromEntries(Object.entries(m.PARTS).map(([k, draw]) => [k, made(draw, given)]));
const joined = (m, a, b) => m.TOUCH.some(p => p.includes(a) && p.includes(b));
const crossings = (m, parts) => { const names = Object.keys(parts), bad = []; names.forEach((a, i) => names.slice(i + 1).forEach(b => { if (joined(m, a, b)) return; const at = crossing(parts[a], parts[b]); if (at) bad.push(`${a} goes through ${b} at ${at}`); })); return bad; };
// A solid ring or post of n sides, to hold against the rest.
const post = (x, y, r, z0, z1, n = 24) => Array.from({length: n}, (_, i) => { const p = k => { const t = k / n * 2 * Math.PI; return [x + r * Math.cos(t), y + r * Math.sin(t)]; }, [a, b] = [p(i), p(i + 1)]; return [[[...a, z0], [...b, z0], [...b, z1]], [[...a, z0], [...b, z1], [...a, z1]], [[x, y, z0], [...a, z0], [...b, z0]], [[x, y, z1], [...a, z1], [...b, z1]]]; }).flat().map(t => ({t, b: boxOf(t)}));
const settings = PITS.map(p => ({lean: p.lean, jut: p.jut, hand: 1, lid: ejector.OPEN}));

test('115: no part of the hoist goes through another, and every wheel has room for a hand', () => {
  const parts = partsOf(hoist, {deep: .093}); assert.deepEqual(crossings(hoist, parts), []);
  const own = ['steam', 'exhaust', 'drain'];
  hoist.WHEELS.forEach(({at: [x, y, z], R}, i) => { const free = post(x, y, R + HAND, z - .009 - .02, z + .009 + HAND); for (const [name, faces] of Object.entries(parts)) if (name !== own[i]) assert.equal(crossing(free, faces), null, `${name} is in the way of the hand at the ${own[i]} wheel`); });
});
test('115: the lever swings free, and the bag goes up past everything to its pulley', () => {
  const parts = partsOf(hoist, {deep: .093});
  for (let d = -hoist.LEVER.swing; d <= hoist.LEVER.swing; d += 2) { const lever = made((g, p) => hoist.PARTS.lever(g, p, d / 180 * Math.PI)); for (const [name, faces] of Object.entries(parts)) if (!['lever', 'spindle'].includes(name)) assert.equal(crossing(lever, faces), null, `lever at ${d}: ${name}`); }
  const {x, y, r, top} = hoist.COLUMN, way = post(x, y, r, .01, top); for (const [name, faces] of Object.entries(parts)) if (!['bag', 'rope'].includes(name)) assert.equal(crossing(way, faces), null, `the bag strikes the ${name}`);
});
test('the measure itself finds what was wrong: wheels where they stood before', () => {
  const parts = partsOf(hoist, {deep: .093}), old = post(.315, .100, .061, 1.290, 1.308); assert.ok(crossing(old, parts.cylinder), 'the red wheel stood in the flange of the cylinder');
});
test('118: no part of an ejector goes through another, open or shut, and the lid is clear all the way', () => {
  for (const given of settings) {
    const parts = partsOf(ejector, given); assert.deepEqual(crossings(ejector, parts), [], JSON.stringify(given));
    for (let d = 0; d <= ejector.OPEN; d += 4) { const lid = made(ejector.PARTS.lid, {...given, lid: d}); for (const [name, faces] of Object.entries(parts)) if (name !== 'lid') assert.equal(crossing(lid, faces), null, `lid at ${d}: ${name}`); }
    assert.deepEqual(crossings(ejector, partsOf(ejector, {...given, lid: 0})), [], 'shut, its bolts swung up into the forks');
    const {STOP} = ejector, z = FOOT.z + .055 * (2 + STOP.stem), free = post(-given.jut, STOP.y, STOP.least + .009 + HAND, z - .03, z + .05); for (const [name, faces] of Object.entries(parts)) if (name !== 'stop') assert.equal(crossing(free, faces), null, `${name} is in the way of the hand at the stop valve`);
  }
});
test('118: the lid is one casting with a raised edge, two hinge arms and a handle', () => {
  const lid = made(ejector.PARTS.lid, {lean: .36, jut: 0, hand: 1, lid: 0}), z = lid.flatMap(f => f.t).filter(p => Math.hypot(p[0] / .255, p[1] / .285) > .97 && Math.hypot(p[0] / .255, p[1] / .285) < 1.03).map(p => p[2]);
  assert.ok(Math.max(...z) - Math.min(...z) > .035, 'its edge is stiffened'); assert.ok(lid.some(f => f.t.some(p => p[0] > .32)), 'a handle at the front'); assert.ok(lid.some(f => f.t.some(p => p[0] < ejector.HINGE[0] - .015)), 'arms round the hinge');
});
test('every ejector stands in the recess that Plate V prints, its lid and valve clear of the walls', () => {
  assert.equal(PITS.length, 10);
  for (const p of PITS) {
    assert.ok(p.deep - p.back > .405, `${p.id}: the lid goes back ${(p.deep - p.back).toFixed(2)}`); assert.ok(Math.abs(p.y) + INLET.bend - .125 > p.near, `${p.id}: the water pipe comes up beside the inboard wall`);
    assert.ok(p.head > 1.9, `${p.id}: head ${p.head}`); assert.ok(p.wall || Math.abs(p.out[1]) + .16 < p.far, `${p.id}: the pipe leaves through the head beside the wall`);
  }
  // On G the plan prints a trunk .87 long at y 10.2 over the ejectors of room 5: the line passes through it.
  for (const q of [1, -1]) assert.ok(Math.abs(Math.abs(PITS.find(p => p.room === 5 && p.q === q).along(9.6)) - 10.2) < .15);
});

// --- the gear where it stands: all the machinery drawn, and what goes through what
const {assemble} = await import('../fresh/ship/modules.mjs'), {LOG} = await import('../fresh/ship/rooms/machinery-joints.mjs');
LOG.on = true; const ship = new Ship(); ship.kinds = new Ship(); await assemble(ship, {only: ['machinery']}); LOG.on = false; const log = LOG.list.slice();
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), far = (a, b) => Math.hypot(...sub(a, b));
const toLine = (p, a, b) => { const d = sub(b, a), t = Math.max(0, Math.min(1, dot(sub(p, a), d) / (dot(d, d) || 1))); return far(p, add(a, d, t)); };
const spot = set => { const c = Math.cos(set.turn), s = Math.sin(set.turn), k = [set.scale].flat(); return p => { const [x, y, z] = p.map((v, i) => v * (k[i] ?? k[0])); return [set.p[0] + x * c - y * s, set.p[1] + x * s + y * c, set.p[2] + z]; }; };
const ofKind = new Map(); const kindFaces = kind => { if (!ofKind.has(kind)) { const s = ship.kinds, n = s.parts.findIndex(p => p.id === 'kind/' + kind), out = []; for (let i = 0; i < s.idx.length; i += 3) if (s.vpart[s.idx[i]] === n) out.push([0, 1, 2].map(k => [0, 1, 2].map(v => s.pos[3 * s.idx[i + k] + v]))); ofKind.set(kind, out); } return ofKind.get(kind); };
const roomFaces = facesOf(ship).map((f, i) => ({...f, what: ship.parts[ship.vpart[ship.idx[3 * i]]].id}));
// All that stands or hangs within a box, room and objects, but for the object `but`.
function around(box, but = []) {
  const out = roomFaces.filter(f => !apart(f.b, box));
  for (const set of ship.placed) { if (but.includes(set) || Math.abs(set.p[0] - (box[0] + box[1]) / 2) > 4 || Math.abs(set.p[1] - (box[2] + box[3]) / 2) > 4) continue; const at = spot(set); for (const t of kindFaces(set.kind)) { const w = t.map(at), b = boxOf(w); if (!apart(b, box)) out.push({t: w, b, what: set.kind}); } }
  return out;
}
const strikes = (P, Q) => { const all = P.reduce((m, p) => m.map((v, i) => i % 2 ? Math.max(v, p.b[i]) : Math.min(v, p.b[i])), [9e9, -9e9, 9e9, -9e9, 9e9, -9e9]), bad = new Map(); for (const q of Q) if (!apart(q.b, all)) for (const p of P) if (!apart(p.b, q.b) && meet(p.t, q.t)) { bad.set(q.what, `${p.t[0].map(v => +v.toFixed(3))}, its box ${q.b.map(v => +v.toFixed(3))}`); break; } return [...bad].map(([w, at]) => `${w} at ${at}`); };
const tube = (a, b, r, n = 12) => { const d = sub(b, a), l = Math.hypot(...d), u = d.map(v => v / l), s = Math.abs(u[2]) < .9 ? [0, 0, 1] : [1, 0, 0], e = cross(u, s), k = Math.hypot(...e), E = e.map(v => v / k), F = cross(u, E), at = (o, i) => add(add(o, E, r * Math.cos(i / n * 2 * Math.PI)), F, r * Math.sin(i / n * 2 * Math.PI)); return Array.from({length: n}, (_, i) => [[at(a, i), at(a, i + 1), at(b, i + 1)], [at(a, i), at(b, i + 1), at(b, i)]]).flat().map(t => ({t, b: boxOf(t)})); };
const gear = ship.placed.filter(p => /^prop\/ash-(hoist|ejector)/.test(p.kind)), named = p => /hoist/.test(p.kind) ? hoist : ejector, roomOf = p => PITS.reduce((m, q) => Math.abs(q.x - p.p[0]) < Math.abs(m.x - p.p[0]) ? q : m).room;
const pitAt = p => PITS.find(q => Math.abs(q.x - p.p[0]) < .01 && Math.abs(q.y - p.p[1]) < .01), givenOf = p => { const q = pitAt(p); return q ? {lean: q.lean, jut: q.jut, hand: q.f * q.q, lid: ejector.OPEN} : hoist.default.options; };
const mineOf = p => { const at = spot(p), given = givenOf(p), h = given.hand ?? 1; return Object.entries(named(p).PARTS).flatMap(([name, draw]) => made(draw, given).map(({t}) => { const w = t.map(([x, y, z]) => at([x, h * y, z])); return {t: w, b: boxOf(w), name}; })); };
const jointsAt = p => { const at = spot(p), given = givenOf(p); return Object.values(pitAt(p) ? ejector.jointsOf(given) : hoist.default.joints).map(at); },boxFor = F => F.reduce((m, p) => m.map((v, i) => i % 2 ? Math.max(v, p.b[i]) : Math.min(v, p.b[i])), [9e9, -9e9, 9e9, -9e9, 9e9, -9e9]);

test('rooms 2 to 6 have two ejectors each, rooms 2 to 5 a hoist, room 1 neither', () => {
  for (const n of [1, 2, 3, 4, 5, 6]) { const own = gear.filter(p => roomOf(p) === n && (n > 1 || p.p[0] < 113)); assert.deepEqual([own.filter(p => /ejector/.test(p.kind)).length, own.filter(p => /hoist/.test(p.kind)).length], [[0, 0], [2, 1], [2, 1], [2, 1], [2, 1], [2, 0]][n - 1], `room ${n}`); }
});
test('in every room: nothing goes through a hoist or an ejector', () => {
  const bad = []; for (const p of gear) {
    const F = mineOf(p), J = jointsAt(p), gauge = ship.placed.filter(q => /engine-gauge/.test(q.kind) && far(q.p, p.p) < 1.4 && pitAt(p)); // it is screwed to the bracket
    // Left out: what it stands on; and, for the piece that ends in a joint, the pipe and the flange that are
    // bolted to it there. Every other piece is held against that pipe too.
    const ends = /^(elbow|water|stop|steam|exhaust|drain)$/, atJoint = q => J.some(j => Math.hypot(...[0, 1, 2].map(k => Math.max(q.b[2 * k] - j[k], j[k] - q.b[2 * k + 1], 0))) < .13);
    const Q = around(boxFor(F), [p, ...gauge]).filter(q => !q.t.every(v => v[2] < PLATES + .012)), G = F.filter(f => !f.t.every(v => v[2] < PLATES + .012));
    bad.push(...[...strikes(G.filter(f => !ends.test(f.name)), Q), ...strikes(G.filter(f => ends.test(f.name)), Q.filter(q => !atJoint(q)))].map(w => `${p.kind.slice(5)} of room ${roomOf(p)}: ${w}`));
  } assert.deepEqual(bad, []);
});
test('in every room: the pipes of the gear run free from flange to plate', () => {
  const bad = []; for (const p of gear) {
    const J = jointsAt(p), pit = pitAt(p), runs = log.filter(l => (l.what === 'pipe' || l.what === 'course') && [l.at[0], l.at.at(-1)].some(e => J.some(j => far(e, j) < .02))); assert.ok(runs.length >= (pit ? 2 : 2), `${p.kind} at ${p.p}: ${runs.length} pipes`);
    for (const {at, r} of runs) for (let i = 1; i < at.length; i++) {
      const [a, b] = [at[i - 1], at[i]]; if (far(a, b) < .05) continue; const F = tube(a, b, r + .002);
      // Its own skin, flanges and holders lie about its line. It passes a plate where a shoe or a gland is
      // drawn on it, and nowhere else; it begins in the saddle on its main.
      const toBox = (o, q) => Math.hypot(...[0, 1, 2].map(k => Math.max(q.b[2 * k] - o[k], o[k] - q.b[2 * k + 1], 0))), glands = log.filter(l => l.what === 'gland' && toLine(l.at[0], a, b) < .02).map(l => l.at[0]);
      const Q = around(boxFor(F)).filter(q => !q.t.every(v => at.slice(1).some((w, k) => toLine(v, at[k], w) < r * 1.6 + .05)) && !q.t.some(v => J.some(j => far(v, j) < .10)) && !(/bunkers/.test(q.what) && glands.some(o => toBox(o, q) < .02 + (pit ? r / Math.abs(dot(pit.dir, pit.normal)) : 0) /* as long as the slant cuts the plate */)) && !(/steam-pipe/.test(q.what) && toBox(at[0], q) < .12) && !q.t.every(v => v[2] < PLATES + .03) && !/^prop\/ash-/.test(q.what));
      bad.push(...strikes(F, Q).map(w => `pipe of ${p.kind.slice(5)}, room ${roomOf(p)}: ${w}`));
    }
  } assert.deepEqual(bad, []);
});
test('in every room: a hand goes round each wheel, and the bag goes up', () => {
  const bad = []; for (const p of gear) {
    const at = spot(p), put = F => F.map(({t}) => { const w = t.map(at); return {t: w, b: boxOf(w)}; }), pit = pitAt(p), z = pit && FOOT.z + .055 * (2 + ejector.STOP.stem);
    const free = pit ? [['stop valve', post(-pit.jut, (pit.f * pit.q) * ejector.STOP.y, ejector.STOP.least + .009 + HAND, z - .03, z + .05)]] : [...hoist.WHEELS.map(({at: [x, y, z], R}, i) => [`wheel ${i}`, post(x, y, R + HAND, z - .029, z + .009 + HAND)]), ['way of the bag', post(hoist.COLUMN.x, hoist.COLUMN.y, hoist.COLUMN.r, .03, hoist.COLUMN.top)]];
    for (const [name, F] of free) { const G = put(F); bad.push(...strikes(G, around(boxFor(G), [p])).map(w => `${name}, room ${roomOf(p)}: ${w}`)); }
  } assert.deepEqual(bad, []);
});
test('in every room: a man passes before the gear, .60 broad and 1.90 high', () => {
  for (const p of gear) {
    // A man is a round post of .60. He may step round a barrow: his way is looked for on a net of 5 cm, from
    // 1.3 m on one side of the gear to 1.3 m on the other, between the bunker and the boilers.
    // At the hoist of room 5 the plans leave .46 between it and the nearest gauge glass: there he turns sideways.
    const M = roomOf(p) === 5 && !pitAt(p) ? .22 : .30, f = pitAt(p)?.f ?? 1, S = M < .3 ? .025 : .05, W = Math.round(3.3 / S), L = Math.round(2.6 / S) + 1, x0 = p.p[0], y0 = p.p[1] - 1.3, box = [...[x0, x0 + f * 3.3].sort((a, b) => a - b), y0 - .3, y0 + 2.9, PLATES + .35 /* he treads on the foot of a heap of coal */, PLATES + 1.9], shut = new Uint8Array(W * L);
    for (const {b} of around(box)) { const u = f > 0 ? [b[0] - x0, b[1] - x0] : [x0 - b[1], x0 - b[0]]; for (let i = Math.max(0, Math.floor((u[0] - M) / S)); i <= Math.min(W - 1, Math.ceil((u[1] + M) / S)); i++) for (let j = Math.max(0, Math.floor((b[2] - y0 - M) / S)); j <= Math.min(L - 1, Math.ceil((b[3] - y0 + M) / S)); j++) if (Math.hypot(Math.max(u[0] - i * S, i * S - u[1], 0), Math.max(b[2] - y0 - j * S, y0 + j * S - b[3], 0)) < M) shut[j * W + i] = 1; }
    const seen = shut.slice(), go = []; for (let i = 0; i < W; i++) if (!seen[i]) { seen[i] = 1; go.push(i); } let over = false;
    while (go.length && !over) { const k = go.pop(), i = k % W, j = (k - i) / W; if (j === L - 1) over = true; for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) if (a >= 0 && a < W && b >= 0 && b < L && !seen[b * W + a]) { seen[b * W + a] = 1; go.push(b * W + a); } }
    assert.ok(over, `${p.kind} of room ${roomOf(p)}: no way past; bunker to the left, x marks where he does not fit; y ${y0.toFixed(2)} on\n${Array.from({length: L}, (_, j) => Array.from({length: W}, (_, i) => shut[j * W + i] ? 'x' : '.').join('')).join('\n')}`);
  }
});
export {facesOf, crossing, post, HAND, PLATES};
