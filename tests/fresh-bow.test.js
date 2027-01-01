// The owner's notes on the bow and the bridge front, each kept from coming back.
// Measured on the ship as put together: what a ray from outside meets, not what was asked for.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';
import {deckZ, plan} from '../fresh/ship/plan.mjs';
import {between} from '../fresh/ship/steel.mjs';
import {readings, hullHalf} from '../fresh/ship/readings.mjs';
import {foreEnd, half, outward} from '../fresh/ship/sheets.mjs';
import {foreTop} from '../fresh/ship/front.mjs';
import {A_SCREEN, CORNER, EAVE, FRONT, STAIR_CASE} from '../fresh/ship/side.mjs';
import {CENTRE, CRANE_TURN, HAWSE, MOORING, STEM_PIPE} from '../fresh/ship/cargo.mjs';
import {LEAN, tip} from '../fresh/ship/props/crane-anchor.mjs';
import {makeRaycaster} from '../fresh/crew/fast.mjs';

const ship = new Ship();
await assemble(ship, {only: ['hull', 'front', 'upper', 'cabins']});
const sub = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const V = i => [ship.pos[i * 3], ship.pos[i * 3 + 1], ship.pos[i * 3 + 2]], N = i => [ship.nrm[i * 3], ship.nrm[i * 3 + 1], ship.nrm[i * 3 + 2]];
function* triangles(id) { const p = ship.byId.get(id); assert.ok(p, `${id} is gone`); for (let t = p.from; t < p.to; t += 3) yield [ship.idx[t], ship.idx[t + 1], ship.idx[t + 2]]; }
const meets = (a, b, [p, q, r]) => { const d = sub(b, a), e1 = sub(q, p), e2 = sub(r, p), h = cross(d, e2), det = dot(e1, h); if (Math.abs(det) < 1e-12) return null; const s = sub(a, p), u = dot(s, h) / det; if (u < 0 || u > 1) return null; const w = cross(s, e1), v = dot(d, w) / det; if (v < 0 || u + v > 1) return null; const t = dot(e2, w) / det; return t >= 0 && t <= 1 ? t : null; };
const {first} = makeRaycaster(ship);

test('note 2: the lips of the hawse pipes look outward on both sides', () => {
  for (const side of [-1, 1]) {
    let good = 0, bad = 0;
    for (const T of triangles('upper/bower-anchors')) for (const i of T) { const p = V(i); if (p[1] * side < 0) continue; const o = outward(p[0], p[2]), n = [o[0], -side * o[1], o[2]].map((v, k) => k === 1 ? side * Math.abs(v) : v), v = (p[2] - HAWSE.z[1]) / HAWSE.rz[1], e = Math.hypot((p[0] - HAWSE.x + HAWSE.lean[1] * v) / HAWSE.rx[1], v), out = side * p[1] - half(p[0], p[2]); if (Math.abs(e - .95) > .06 || out < .02 || out > .2) continue; dot(N(i), n) > 0 ? good++ : bad++; }
    assert.ok(good > 40 && bad < good * .1, `${side < 0 ? 'starboard' : 'port'}: ${good} outward, ${bad} inward`);
  }
});

test('no wall of a room shows through an open pipe in the side', () => {
  // The bow store's lamp-lit lining crossed both hawse pipes, and the skin stood before the black of the mooring pipes (#2996).
  // Each ray runs from the sea square through an opening; the part it meets first has to be iron of the outside.
  const oval = (x, z, a, b, lean = 0) => [0, .45, .8].flatMap(q => Array.from({length: q ? 12 : 1}, (_, i) => { const t = i / 12 * 2 * Math.PI; return [x + q * (a * Math.cos(t) - lean * Math.sin(t)), z + q * b * Math.sin(t)]; }));
  for (const side of [-1, 1]) for (const [name, P] of [['hawse', oval(HAWSE.x, HAWSE.z[0], HAWSE.rx[0], HAWSE.rz[0], HAWSE.lean[0])], ...MOORING.map(([x, z]) => [`mooring ${x}`, oval(x, z, .19, .19)])]) {
    const [X, Z] = P[0], box = [[X - 3, X + 3], [Math.min(0, side * 9), Math.max(0, side * 9)], [Z - 3, Z + 3]], near = [];
    for (const p of ship.parts) for (const T of triangles(p.id)) { if (Math.abs(ship.pos[T[0] * 3] - X) > 6) continue; const c = T.map(V); if (box.every(([lo, hi], k) => Math.max(c[0][k], c[1][k], c[2][k]) > lo && Math.min(c[0][k], c[1][k], c[2][k]) < hi)) near.push([p.id, c]); }
    for (const [x, z] of P) for (const [ahead, up] of [[0, 0], [.5, -.35], [-.4, -.2]]) {
      const n = outward(x, z), w = [n[0] + ahead, -n[1], n[2] + up], at = k => [x + w[0] * k, side * (half(x, z) + w[1] * k), z + w[2] * k], a = at(1.5), b = at(-2.5); let hit; for (const [id, c] of near) { const t = meets(a, b, c); if (t !== null && !(t >= hit?.t)) hit = {id, t}; }
      assert.ok(hit && /^(upper|hull\/(black|stem|white|laps|rivets))/.test(hit.id), `${name}, side ${side}, at ${x.toFixed(2)} ${z.toFixed(2)} from ${ahead}, ${up}: ${hit?.id ?? 'nothing'}`);
      // The pipe has two skins: a single one shows its lamp-lit back in the mouth by night.
      if (hit.id === 'upper/windlass') { const l = Math.hypot(...sub(b, a)), T = near.filter(([id]) => id === 'hull/hawse-pipes').map(([, c]) => meets(a, b, c)).filter(t => t !== null); assert.ok(T.some(t => (t - hit.t) * l > .012 && (t - hit.t) * l < .3), `${name}, side ${side}, at ${x.toFixed(2)} ${z.toFixed(2)}: the pipe is one sheet`); }
    }
  }
  // The two frames cut short for the pipe are the ones it meets.
  for (const [x] of plan.bow.pipe) assert.ok(between(x - .1, x + .1).length === 1, `no frame at ${x}`);
});

test('the rim of a hawse pipe, the forefoot and the mooring pipes lie where the photographs have them', () => {
  // Dots read on the bare rim, thrown on the side by the camera of each picture: out/photo-hull/hawse.mjs.
  for (const side of [-1, 1]) { const P = []; for (const T of triangles('upper/bower-anchors')) for (const i of T) { const p = V(i); if (p[1] * side > 0 && p[2] < 22.5 && Math.abs(side * p[1] - half(p[0], p[2])) < .3) P.push(p); }
    const ends = k => [Math.min(...P.map(p => p[k])), Math.max(...P.map(p => p[k]))], [z0, z1] = ends(2), [x0, x1] = ends(0), foot = P.find(p => p[2] === z0), top = P.find(p => p[2] === z1);
    for (const [is, want, name] of [[z0, 19.58, 'foot'], [z1, 22.10, 'head'], [x0, 253.52, 'after edge'], [x1, 254.92, 'fore edge']]) assert.ok(Math.abs(is - want) < .12, `${name} at ${is.toFixed(2)}, read ${want}`);
    assert.ok(foot[0] - top[0] > .5, 'its head lies abaft its foot'); }
  // 136 dots of the edge in st0061, st0139 and st0043 (Olympic) and the profile of 1911 (NARA 5722336), each
  // moved as a whole by the error of its camera, crew/tools/stem-fair.py. They miss their one curve by .016 to .044.
  // Seven dots of st0139 alone stood here before (4.6 at 256.9, 3.9 at 256.1), with that camera's error in them.
  for (const [z, x] of [[8.5, 258.26], [7.5, 258.11], [6.5, 257.85], [5.5, 257.38], [4.5, 256.55], [4, 255.89], [3.5, 254.94], [1, 245.17], [.5, 242.32]]) assert.ok(Math.abs(foreEnd(z) - x) < .06, `stem at ${z}: ${foreEnd(z).toFixed(2)}, read ${x}`);
  // One curve: its bend, by length along it, grows to one height and falls again, nowhere sharper than a round of 4 m.
  const P = []; for (let z = .3; z < 10; z += .02) P.push([foreEnd(z), z]); const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const at = s => { const i = Math.max(1, L.findIndex(v => v >= s)), t = (s - L[i - 1]) / (L[i] - L[i - 1]); return P[i].map((v, k) => P[i - 1][k] + (v - P[i - 1][k]) * t); }, K = [];
  for (let s = .5; s < L.at(-1) - .5; s += .25) { const [a, b, c] = [s - .5, s, s + .5].map(at), turn = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]); K.push(turn / .5); }
  const top = K.indexOf(Math.max(...K)); assert.ok(K[top] < .25, `a bend of ${K[top].toFixed(2)} to the metre`);
  K.forEach((k, i) => { if (i) assert.ok(i <= top ? k > K[i - 1] - .02 : k < K[i - 1] + .02, `the bend wavers ${(i * .25 + .5).toFixed(1)} m along: ${K[i - 1].toFixed(3)}, ${k.toFixed(3)}`); });
  const bar = []; for (const T of triangles('hull/stem')) for (const i of T) bar.push(V(i)[2]); assert.ok(Math.min(...bar) < .5, 'the bar runs on round the forefoot');
});

test('note 1: a mooring pipe stands before and abaft the name on each side, on the plating', () => {
  for (const [x, z] of MOORING) for (const side of [-1, 1]) {
    let near = 0; for (const T of triangles('upper/mooring-pipes')) { const p = V(T[0]); if (p[1] * side > 0 && Math.hypot(p[0] - x, p[2] - z) < 1) { near++; assert.ok(Math.abs(Math.abs(p[1]) - half(p[0], p[2])) < .18, `at ${p}`); } }
    assert.ok(near > 200, `${x}, side ${side}: ${near}`);
  }
});

test('the pipe in the stem has a slim rim, closed back to the plating', () => {
  let far = 0, wide = 0; for (const T of triangles('upper/stem-hawse')) for (const i of T) { const p = V(i); far = Math.max(far, p[0] - foreEnd(p[2])); wide = Math.max(wide, Math.abs(p[1]) - half(Math.min(p[0], foreEnd(p[2])), p[2])); } // out from the plating, which its lips run into 1.1 abaft
  // .12 until note 2 was taken again: in Stuart the outline swells 9 dots out of the stem, 44 to the metre, .20.
  assert.ok(far < .22, `it stands ${far} before the stem`); assert.ok(wide < .27, `${wide} out from the plate`);
  assert.ok(first([foreEnd(STEM_PIPE.z) + 2, 0, STEM_PIPE.z + .1], [foreEnd(STEM_PIPE.z) - .3, 0, STEM_PIPE.z + .1], /^upper\/stem-hawse/), 'its face is closed');
});

test('the dark disc of a mooring pipe and the face of the stem pipe have one side, and it looks outward', () => {
  const mid = (a, b, id, out) => { const met = []; for (const T of triangles(id)) { const t = meets(a, b, T.map(V)); if (t !== null) met.push([t, dot(cross(sub(V(T[1]), V(T[0])), sub(V(T[2]), V(T[0]))), out), dot(N(T[0]), out)]); } met.sort((p, q) => p[0] - q[0]); assert.ok(met.length && met[0][1] > 0 && met[0][2] > 0, `${id}: ${JSON.stringify(met)}`); assert.ok(met.length < 2 || (met[1][0] - met[0][0]) * Math.hypot(...sub(b, a)) > .01, `${id}: two faces in one place`); };
  for (const [x, z] of MOORING) for (const k of [-1, 1]) mid([x + .03, k * (half(x, z) + 1), z + .04], [x + .03, k * (half(x, z) - .5), z + .04], 'upper/mooring-pipes', [0, k, 0]);
  for (const y of [-.1, .1]) mid([foreEnd(STEM_PIPE.z) + 1, y, STEM_PIPE.z - .2], [foreEnd(STEM_PIPE.z) - .5, y, STEM_PIPE.z - .2], 'upper/stem-hawse', [1, 0, 0]);
});

test('note 3: six bars run to the stem, and none stands higher than .95', () => {
  const at = new Set(); let head = 0, x1 = 0;
  for (const T of triangles('front/forecastle-rail')) for (const i of T) { const p = V(i); x1 = Math.max(x1, p[0]); head = Math.max(head, p[2] - foreTop(p[0])); }
  assert.ok(x1 > 259, `it ends at ${x1}`); assert.ok(head < 1.0, `${head} high`);
  const x = 240.37, y = half(x, foreTop(x)) - .12; for (let h = .05; h < 1; h += .004) if (first([x, -y - .15, foreTop(x) + h], [x, -y + .15, foreTop(x) + h], /^front\/forecastle-rail/)) at.add(Math.round(h * 8));
  assert.ok(at.size >= 6, `${[...at]}`);
});

test('note 4: a window of the front of A or B has no border outside its dark frame', () => {
  for (const [d, id] of [['A', 'front/a-house'], ['B', 'front/b-house']]) {
    const m = FRONT[d], z = deckZ(d, m.x) + m.head - .3, wood = new Set();
    for (const T of triangles(id)) for (const i of T) { const p = V(i); if (p[0] > m.x + .012 && Math.abs(p[2] - z) < .5) for (const y of m.y) { const o = Math.abs(Math.abs(p[1]) - y) - (m.frame ?? m).w / 2; if (o > .012 && o < .08) wood.add(`${p.map(v => v.toFixed(2))}`); } }
    assert.deepEqual([...wood].slice(0, 5), [], d);
  }
});

test('notes 6, 7 and 9: nothing but white plate is seen through the forward end of A', () => {
  const z = deckZ('A', A_SCREEN.x) + 1.4;
  for (const k of [-1, 1]) for (const y of [9.6, 10.2, 10.7, 10.95, 12.0, 12.4, 13.7]) { // 13.7 lies between two posts; 13.9 did until A drew in (#2583)
 const h = first([201, k * y, z], [190.5, k * y, z], /^front\//); assert.ok(h && /^front\/a-(end-screen|stair-casing)/.test(h.id), `y ${k * y}: ${h?.id}`); }
  // The doors in them stay open to walk through.
  for (const k of [-1, 1]) { const [a, b] = A_SCREEN.door, y = k * (a + b) / 2; assert.equal(first([A_SCREEN.x + .6, y, z], [A_SCREEN.x - .6, y, z]), null, 'the door of the screen'); const x = (STAIR_CASE.door[0] + STAIR_CASE.door[1]) / 2; assert.equal(first([x, k * (STAIR_CASE.y + .3), z], [x, k * (STAIR_CASE.y - .15), z]), null, 'the door of the casing'); }
});

test('notes 6 and 7: the after end of the open space on B is plated to the side and stands clear of the cabin wall', () => {
  const z = deckZ('B', 195) + 1.4;
  for (const k of [-1, 1]) for (const y of [9.9, 11.6, 13.0, 13.4, hullHalf(195.18, deckZ('B', 195.18)) - .02]) { const h = first([196.5, k * y, z], [194, k * y, z], /^(front|cabins)\//); assert.equal(h?.id, 'front/b-side', `y ${k * y}`); }
  // No finish of a room lies on the weather side of the houses at the front of A and B.
  for (const [d, y, xs, id] of [['B', 9.702, [195.6, 197.4, 199.3, 201.4], 'front/b-house'], ['A', 9.362, [195.0, 197.4, 199.0], 'front/a-house']]) for (const k of [-1, 1]) for (const x of xs) for (const h of [.1, 1.4, 2.35]) { const q = deckZ(d, x) + h, m = first([x, k * (y + .3), q], [x, k * (y - .4), q], /^(front|cabins)\//); if (m) assert.ok(m.id === id || Math.abs(.3 - .7 * m.t) < .1 && /^front\//.test(m.id), `${d}, x ${x}, side ${k}, ${h} up: ${m.id}`); }
});

test('note 8: the forward corners of the houses are round', () => {
  for (const [d, X, y, id] of [['A', FRONT.A.x, 9.362, /^front\/a-house/], ['B', FRONT.B.x, 9.702, /^front\/b-house/], ['boat', 194.931, 6.79, /^front\/quarters$/]]) for (const k of [-1, 1]) {
    const z = deckZ(d, X) + 1.5, h = first([X + .5, k * (y + .5), z], [X - 1, k * (y - 1), z], id), p = .5 - 1.5 * h.t, want = -(CORNER - CORNER / Math.SQRT2);
    assert.ok(Math.abs(p - want) < .03, `${d}: the corner is cut at ${p.toFixed(3)}, not ${want.toFixed(3)}`);
  }
});

test('note 10: officers’ house, wheelhouse and bridge have one roof line', () => {
  const nav = readings.boat.rooms.find(r => r.id === 'navigation-bridge'), y = nav.hi + .1, over = x => { const h = first([x, y, deckZ('boat', x) + 5], [x, y, deckZ('boat', x) + 1], /^front\/(quarters|bridge)-roof/); return deckZ('boat', x) + 5 - 4 * h.t - deckZ('boat', x); };
  const at = [194.2, 195.0, 195.6, 197, 199, 201, 202].map(over); assert.ok(Math.max(...at) - Math.min(...at) < .09, at.map(v => v.toFixed(3)).join(' '));
  assert.equal(first([197, 0, deckZ('boat', 197) + 3.4], [197, 0, deckZ('boat', 197) + 2.65], /^(front|cabins)\//), null, 'the old, higher roof is gone');
});

test('the pale band under the bridge roof follows it from end to end', () => {
  const nav = readings.boat.rooms.find(r => r.id === 'navigation-bridge'), y = nav.hi + EAVE.out; // it goes on the edge of the officers' roof, .12 to .14 out in all, .17 to .19 high (st0403)
  assert.ok(EAVE.out + EAVE.lip > .12 && EAVE.out + EAVE.lip < .145 && EAVE.hi - EAVE.lo > .17 && EAVE.hi - EAVE.lo < .19);
  for (const k of [-1, 1]) for (const x of [195.4, 197.5, 199.5, 201.9]) { const z = deckZ('boat', x) + nav.rise - .06; assert.ok(first([x, k * (y + .3), z], [x, k * (y - .01), z], /^front\/bridge-roof/), `at ${x}, side ${k}`); assert.equal(first([x, k * (y + .3), z - .12], [x, k * (y - .03), z - .12], /^front\/bridge-roof/), null, `nothing hangs below it at ${x}`); }
});

test('the edge of the boat deck nowhere comes through the plating of the wing (st0339: no line in it)', () => {
  const C = readings.wing.curve; for (const k of [-1, 1]) for (let i = 2; i < C.length - 3; i++) for (const t of [.25, .75]) {
    const p = C[i].map((v, j) => v + (C[i + 1][j] - v) * t), l = Math.hypot(C[i + 1][0] - C[i][0], C[i + 1][1] - C[i][1]), n = [(C[i + 1][1] - C[i][1]) / l, -(C[i + 1][0] - C[i][0]) / l], e = Math.sign(n[0] * (p[0] - 190) + n[1] * p[1]);
    const at = d => [p[0] + n[0] * e * d, k * (p[1] + n[1] * e * d), deckZ('boat', p[0]) - .04], h = first(at(.4), at(-.2)); assert.match(String(h?.id ?? h?.part?.id ?? h?.part), /^front\/wings/, `at ${at(0).map(v => v.toFixed(2))}`);
  }
});

test('the small opening low in B by the swept corner is drawn once', () => {
  assert.ok(ship.byId.has('upper/scuppers')); assert.ok(!ship.byId.has('front/small-openings'));
});

test('the white strake of the forecastle is as broad at its lights as three photographs have it, and turns nowhere sharply', () => {
  // Forward, st0043 (white-bow#1): nearly plumb over the paint line.
  for (const [x, z, y] of [[252.07, 24.69, 3.62], [249.63, 24.56, 4.68], [247.80, 24.47, 5.41], [245.36, 24.35, 6.27], [242.66, 24.22, 7.18], [240.60, 24.12, 7.80]]) assert.ok(Math.abs(half(x, z) - y) < .08, `${x}: ${half(x, z).toFixed(2)}, not ${y}`);
  // From 222 to 232, st0139 and st0332: .1 to .2 further out than a plumb strake would be.
  for (const [x, z, y] of [[231.69, 23.71, 10.18], [227.12, 23.51, 11.01], [222.09, 23.29, 11.74]]) assert.ok(half(x, z) > y - .06, `${x}: ${half(x, z).toFixed(2)}, narrower than ${y}`);
  for (let x = 224; x < 254; x += .5) { const bend = half(x + 1, 24) - 2 * half(x, 24) + half(x - 1, 24); assert.ok(Math.abs(bend) < .03, `turns by ${bend.toFixed(3)} at ${x}`); }
});

test('note 0216: the breakwater slopes from the hatch down almost to the deck at the side', () => {
  // Rau's plate and st0311. A ray along the ship just under the rail meets it, one well over it does not.
  for (const l of plan.moorings.lines.filter(t => t.kind === 'screen')) {
    const [a, b] = Math.abs(l.p[1]) < Math.abs(l.q[1]) ? [l.p, l.q] : [l.q, l.p], high = [.03, .25, .5, .75, .97].map(t => {
      const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; let top = 0;
      for (let h = .04; h < 1.3; h += .01) if (first([x + .25, y, foreTop(x) - .12 + h], [x - .12, y, foreTop(x) - .12 + h], /^upper\/windlass/)) top = h; return top; });
    high.forEach((h, i) => { if (i) assert.ok(h < high[i - 1] - .01, `it does not fall: ${high.map(v => v.toFixed(2))}`); });
    assert.ok(high[0] > .72 && high[0] < .86 && high[4] < .22, `${high.map(v => v.toFixed(2))}`);
  }
});

test('no pair of bitts comes through the side of the ship', () => {
  // The bed is .96 by .32 by .17; laid straight, its corner stood out of the white plating over the name.
  const P = ship.placed.filter(o => /^kind\/bitts(-poop)?$|^bitts(-poop)?$/.test(o.kind)); assert.ok(P.length >= 14, `${P.length} pairs`);
  for (const o of P) for (const a of [-.98, .98]) for (const b of [-.32, .32]) for (const h of [0, .17]) { const [c, s] = [Math.cos(o.turn), Math.sin(o.turn)], q = [o.p[0] + a * c - b * s, o.p[1] + a * s + b * c]; assert.ok(half(q[0], o.p[2] + h) - Math.abs(q[1]) > .15, `at ${q.map(v => v.toFixed(2))}: ${(half(q[0], o.p[2] + h) - Math.abs(q[1])).toFixed(2)} inside the plating`); }
});

test('the letters of the name are cut clean: one height, no piece over another, all of them clear of the plating', () => {
  for (const side of [-1, 1]) {
    const T = [...triangles('hull/names')].map(t => t.map(V)).filter(t => t[0][0] > 200 && t[0][1] * side > 0), area = T.map(([a, b, c]) => Math.abs((b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0])) / 2);
    // Every dot of a fine net is covered once: loose strokes laid over each other were what looked ragged.
    let twice = 0, once = 0; for (let x = 242.6; x < 247.4; x += .0131) for (let z = 22; z < 24; z += .0137) { let n = 0; for (const [a, b, c] of T) { if (Math.max(a[0], b[0], c[0]) < x || Math.min(a[0], b[0], c[0]) > x || Math.max(a[2], b[2], c[2]) < z || Math.min(a[2], b[2], c[2]) > z) continue; const s = (p, q) => (q[0] - p[0]) * (z - p[2]) - (q[2] - p[2]) * (x - p[0]), k = [s(a, b), s(b, c), s(c, a)]; if (k.every(v => v > 1e-6) || k.every(v => v < -1e-6)) n++; } if (n) once++; if (n > 1) twice++; }
    assert.ok(once > 1500 && twice === 0, `side ${side}: ${once} dots, ${twice} covered twice`); assert.ok(area.reduce((s, v) => s + v, 0) > .3);
    for (const t of T) { const m = [0, 1, 2].map(k => (t[0][k] + t[1][k] + t[2][k]) / 3), n = outward(m[0], m[2]), at = k => [m[0] + n[0] * k, m[1] - side * n[1] * k, m[2] + n[2] * k]; assert.equal(first(at(.3), at(.003), /^hull\/(black|laps|rivets)/), null, `plating before a letter at ${m.map(v => v.toFixed(2))}`); }
  }
});

test('note 17: the anchor crane is stowed as photographed, without hook, its head where two photographs meet', () => {
  const k = ship.placed.filter(o => /^prop\/crane-anchor/.test(o.kind)); assert.deepEqual(k.map(o => o.kind), ['prop/crane-anchor-stuart']);
  const [far, high] = tip(LEAN.stuart), a = CRANE_TURN * Math.PI / 180, head = [CENTRE.crane + far * Math.cos(a), far * Math.sin(a), k[0].p[2] + high];
  assert.ok(Math.hypot(...sub(head, [248.20, -.51, 31.7])) < .3, head.map(v => v.toFixed(2)).join(' '));
});
