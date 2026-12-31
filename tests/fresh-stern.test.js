// The stern below the counter: screws, rudder, post, names and side lights.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {materialIndex} from '../fresh/ship/materials.mjs';
import {plan, knuckleAt, COUNTER_LIGHTS, aftEnd, deckZ} from '../fresh/ship/plan.mjs';
import {half, outward, keelAt} from '../fresh/ship/sheets.mjs';
import {loadProps} from '../fresh/ship/props.mjs';
import {colour, shellNet} from '../fresh/ship/hull.mjs';
import {under, names, ports, thick, tail, opening, centreLine, centreScrew, AXIS, HARD_OVER, WING, CENTRE, CENTRE_FOUR, TURNS, RUDDER, SEAMS, flatOfTrunk} from '../fresh/ship/underwater.mjs';
import {sternItems, TABLE_III, TON} from '../fresh/ship/structure/stern.mjs';

const s = new Ship(); s.props = await loadProps({only: ['rudder', 'screw-starboard', 'screw-port', 'screw-centre']});
for (const [id, parent] of [['hull', 'ship'], ['hull/bottom', 'hull'], ['hull/black', 'hull']]) s.part({id, parent, material: 'black', evidence: 'test', status: 'inferred'});
under(s, {colour}); names(s, {colour}); ports(s, {colour});
const part = id => s.parts.find(p => p.id === id), corner = i => [0, 1, 2].map(k => s.pos[i * 3 + k]);
const kind = k => s.kinds.byId.get('kind/' + k), size = k => (kind(k).to - kind(k).from) / 3;
// Corners of a part: what is drawn in place, and what is set down in it, at rest.
const points = (id, mat) => {
  const p = part(id), seen = new Set(), out = []; for (let q = p.from; q < p.to; q++) if (mat === undefined || s.vmat[s.idx[q]] === mat) seen.add(s.idx[q]); for (const i of seen) out.push(corner(i));
  for (const i of s.placed) if (i.part === p.index) { const K = s.kinds, k = kind(i.kind), own = new Set(), c = Math.cos(i.turn), n = Math.sin(i.turn); for (let q = k.from; q < k.to; q++) if (mat === undefined || K.vmat[K.idx[q]] === mat) own.add(K.idx[q]); for (const v of own) { const [x, y, z] = K.pos.slice(v * 3, v * 3 + 3); out.push([i.p[0] + x * c - y * n, i.p[1] + x * n + y * c, i.p[2] + z]); } }
  return out;
};

// How far the hull reaches out from the middle at x and z, the frame and the
// boss with it; nothing where it is open.
const inOpening = (x, z) => { let odd = false; for (let i = 0, j = opening.length - 1; i < opening.length; j = i++) { const a = opening[i], b = opening[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) odd = !odd; } return odd; };

test('every screw stands on the line of its shaft', () => {
  const W = plan.appendages.wingPropellers;
  for (const [id, side] of [['hull/screw-starboard', -1], ['hull/screw-port', 1]]) {
    // The last ring of the cone stands round the axis.
    const P = points(id), aft = Math.min(...P.map(p => p[0])), tip = P.filter(p => p[0] < aft + .06 && Math.hypot(p[1] - side * WING.y, p[2] - WING.z) < .2), n = tip.length;
    assert.ok(n > 8, `${id}: no cone on the axis`);
    assert.ok(Math.abs(tip.reduce((a, p) => a + p[1], 0) / n - side * 5.944) < .01 && Math.abs(tip.reduce((a, p) => a + p[2], 0) / n - 3.76) < .01);
    const R = Math.max(...P.map(p => Math.hypot(p[1] - side * WING.y, p[2] - WING.z))); assert.ok(Math.abs(R * 2 - 7.163) < .02, `${id} is ${(R * 2).toFixed(3)} across`);
  }
  assert.ok(Math.abs(W.y - WING.y) < .08, 'the shafts of the plan have moved away from the screws');
  assert.ok(Math.abs(centreLine(CENTRE.x) - CENTRE.z) < 1e-9);
  const R = Math.max(...points('hull/screw-centre').map(p => Math.hypot(p[1], p[2] - CENTRE.z))); assert.ok(Math.abs(R * 2 - 5.182) < .02);
});

test('no blade meets hull, web, post or rudder in a full turn', () => {
  // A blade that turns sweeps a ring for each of its points: the ring itself is tried.
  const ring = Array.from({length: 180}, (_, i) => i * Math.PI / 90);
  const web = points('hull/bossings');
  for (const [id, side] of [['hull/screw-starboard', -1], ['hull/screw-port', 1]]) {
    const P = points(id), reach = []; for (const p of P) { const r = Math.hypot(p[1] - side * WING.y, p[2] - WING.z); if (r < 1) continue; const k = Math.round(r * 10); reach[k] = [Math.min(reach[k]?.[0] ?? 99, p[0]), Math.max(reach[k]?.[1] ?? -99, p[0])]; }
    let least = 99;
    for (const p of P) { const r = Math.hypot(p[1] - side * WING.y, p[2] - WING.z); if (r > 1) for (const q of ring) { const y = side * WING.y + r * Math.cos(q), z = WING.z + r * Math.sin(q); if (z > 0) least = Math.min(least, Math.abs(y) - half(p[0], z)); } }
    assert.ok(least > .3, `${id}: ${least.toFixed(2)} m from the plating`);
    for (const p of web) if (Math.sign(p[1]) === side) { const r = Math.hypot(p[1] - side * WING.y, p[2] - WING.z), k = Math.round(r * 10), b = reach[k]; if (b && r < WING.diameter / 2) assert.ok(p[0] > b[1] + .05 || p[0] < b[0] - .05, `${id} meets the web at x ${p[0].toFixed(2)}, ${r.toFixed(2)} m from the shaft`); }
  }
  for (const D of [CENTRE, CENTRE_FOUR]) {
    const t = new Ship(); t.part({id: 'screw', parent: 'ship', material: 'black', evidence: 'test', status: 'inferred'}, g => centreScrew(g, D.blades));
    for (let i = 0; i < t.pos.length; i += 3) { const r = Math.hypot(t.pos[i + 1], t.pos[i + 2]); if (r < .65) continue; const x = CENTRE.x + t.pos[i]; for (const k of [-1, 1]) assert.ok(inOpening(x, CENTRE.z + k * r), `${D.blades} blades: x ${x.toFixed(2)}, ${r.toFixed(2)} m from the shaft is not in the opening`); }
  }
});

test('the rudder swings clear from hard over to hard over', () => {
  const R = points('hull/rudder'), a = HARD_OVER * Math.PI / 180;
  for (let i = -8; i <= 8; i++) {
    const c = Math.cos(i / 8 * a), n = Math.sin(i / 8 * a);
    for (const p of R) {
      // Lugs, bolts and cheeks turn about the pintle inside their own ring.
      if (Math.hypot(p[0] - AXIS, p[1]) < .36) continue;
      const x = AXIS + (p[0] - AXIS) * c - p[1] * n, y = (p[0] - AXIS) * n + p[1] * c;
      if (x > 0 && p[2] > .1 && p[2] < 17.4) assert.ok(Math.abs(y) > thick(x, p[2]), `helm ${(i / 8 * HARD_OVER).toFixed(0)}: rudder in the post at x ${x.toFixed(2)}, z ${p[2].toFixed(2)}`);
    }
  }
  assert.ok(tail(4) < AXIS - 3);
});

test('screws and rudder turn in the page, each about its axis and the right way', () => {
  for (const T of TURNS) {
    const set = s.placed.filter(i => i.part === part(T.part).index); assert.ok(set.length, T.part);
    for (const i of set) {
      const W = kind(i.kind).works, name = W.names[0]; assert.ok(Math.hypot(i.p[0] - T.at[0], i.p[1] - T.at[1], T.axis[2] ? 0 : i.p[2] - T.at[2]) < 1e-9 && !i.turn, `${T.part} does not stand on its axis`);
      if (T.limit) { // 40 degrees below nought is starboard helm of 1912: the blade to port
        const m = W.place(W.at(-T.limit), name); assert.ok(Math.abs(-m.X[1] - Math.sin(T.limit * Math.PI / 180)) < 1e-6); assert.ok(W.drives.main.log?.length > 1); continue;
      }
      assert.ok(W.drives.main.runs > 0); // seen from astern the top of a right-handed screw goes to starboard
      assert.ok(Math.sign(W.place(W.at(.1), name).Z[1]) === -T.hand, T.part);
    }
  }
});

test('names stand on bow and stern, letter by letter', () => {
  const P = points('hull/names');
  for (const side of [-1, 1]) {
    const bow = P.filter(p => p[0] > 200 && Math.sign(p[1]) === side); assert.ok(bow.length > 0);
    const lo = Math.min(...bow.map(p => p[0])), hi = Math.max(...bow.map(p => p[0]));
    // Outer edges of the first T and of the C in Stuart, by the camera of readings.mjs.
    assert.ok(Math.abs(lo - 242.75) < .1 && Math.abs(hi - 247.33) < .1, `bow name from ${lo.toFixed(2)} to ${hi.toFixed(2)}`);
    // Clear gaps between seven letters.
    // Measured by the reach of each triangle, not by corners alone: a diagonal has none in its middle.
    const N = part('hull/names'), reach = []; for (let q = N.from; q < N.to; q += 3) { const t = [0, 1, 2].map(k => corner(s.idx[q + k])); if (t[0][0] > 200 && Math.sign(t[0][1]) === side) reach.push([Math.min(...t.map(p => p[0])), Math.max(...t.map(p => p[0]))]); }
    reach.sort((a, b) => a[0] - b[0]); let letters = 1, end = reach[0][1]; for (const [a, b] of reach) { if (a - end > .15) letters++; end = Math.max(end, b); } assert.equal(letters, 7);
    for (const p of bow) { const d = colour(p[0]) - p[2]; assert.ok(d > .42 && d < .97 /* a plate's thickness out, down the flare */, `a letter ${d.toFixed(2)} m under the white`); /* on the plates, two thick where one laps the next */ const off = Math.abs(p[1]) - half(p[0], p[2]); assert.ok(off > 0 && off < .075, `a letter ${off.toFixed(3)} off the shell`); }
  }
  const stern = P.filter(p => p[0] < 10); assert.ok(stern.some(p => p[1] > .5) && stern.some(p => p[1] < -.5));
  const middle = stern.reduce((a, p) => [Math.min(a[0], p[1]), Math.max(a[1], p[1])], [9, -9]); assert.ok(Math.abs(middle[0] + middle[1]) < .2, 'the name does not stand in the middle of the counter');
});

test('the black climbs to the counter, under the C lights and behind the name', () => {
  // Stuart, read with the camera of crew/look/side.mjs. An earlier one, held by the windows
  // of the second-class promenade, had the line .1 to .3 lower.
  for (const [x, z] of [[-9, 22.96], [-6, 22.90], [-3, 22.80], [0, 22.65], [4, 22.45], [8, 22.23], [16, 21.93], [42, 21.38], [62, 21.18], [90, 21.00], [120, 21.03], [150, 21.21], [180, 21.61], [206, 22.21]]) assert.ok(Math.abs(colour(x) - z) < .16, `x ${x}: ${colour(x).toFixed(2)}, in the photograph ${z}`);
  // The rows of C are called `C ends` here; asked for as `C` this never met one, and all of them lay on the line.
  const row = plan.ports.filter(p => p.d === 'C' && p.x < 23); assert.ok(row.filter(p => p.side > 0).length === 16 && row.filter(p => p.side < 0).length >= 16);
  // Four prints of Titanic on one shell: .52 at the end, .59 at x 20.
  for (const p of row) assert.ok(Math.abs(p.z - colour(p.x) - (.54 + .0025 * p.x)) < .05, `the light at x ${p.x.toFixed(1)} stands ${(p.z - colour(p.x)).toFixed(2)} over the paint`);
  for (const y of COUNTER_LIGHTS.y) for (const k of [-1, 1]) assert.ok(row.some(p => p.x < -5 && Math.abs(p.y - k * y) < .02), `no light at ${k * y} across the end`);
  for (let x = -9; x < 192; x += .5) assert.ok(Math.abs(colour(x + .5) - colour(x)) < .04, `a step in the paint line at x ${x}`);
  for (const p of points('hull/names')) if (p[0] < 10) assert.ok(p[2] < colour(p[0]) - .05, 'a letter of the stern in the white');
});

test('the counter runs smooth: one bend, the knuckle, and the bar lies on it', () => {
  // The net as it is drawn. Before, a fold of 32 degrees stood along the ship each side of the stock.
  const xs = shellNet.xs.filter(x => x < 24), P = xs.map(x => shellNet.rows(x).map(z => shellNet.at(x, z))), sub = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const N = P.slice(1).map((c, j) => c.slice(1).map((p, i) => { const n = cross(sub(p, P[j][i]), sub(P[j][i + 1], c[i])), l = Math.hypot(...n); return l < 1e-3 ? null : n.map(v => v / l); }));
  const angle = (a, b) => Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])) * 180 / Math.PI, K = P[xs.findIndex(x => x > 5)].findIndex(p => Math.abs(p[2] - knuckleAt(p[0])) < .001), bend = i => i === K - 1; // the row that is the knuckle
  assert.ok(K > 0);
  N.forEach((c, j) => c.forEach((n, i) => {
    const p = P[j + 1][i + 1]; if (!n || Math.hypot(p[0] - AXIS, p[1]) < .7) return; // under the hole for the stock
    const along = N[j + 1]?.[i], up = c[i + 1], at = p.map(v => v.toFixed(2)).join(', ');
    if (along) assert.ok(angle(n, along) < 20, `a fold of ${angle(n, along).toFixed(0)} degrees along the ship at ${at}`);
    // By the post the side does turn sharply into the flat under side (st0039).
    if (up && !bend(i)) assert.ok(angle(n, up) < (p[0] < 2 && p[2] < 18.6 ? 34 : 31), `a fold of ${angle(n, up).toFixed(0)} degrees at ${at}`);
  }));
  for (let j = 1; j < P.length - 1; j++) if (xs[j] < 12) assert.ok(angle(N[j][K - 1], N[j][K]) > 15 || xs[j] < -9, `no knuckle at x ${xs[j]}`);
  xs.forEach((x, j) => { if (x <= 20) assert.ok(Math.abs(P[j][K][2] - knuckleAt(x)) < .001); });
  const bar = points('hull/knuckle-bar'); for (const [j, q] of P.map(c => c[K]).entries()) if (xs[j] < 20.4) assert.ok(bar.some(b => Math.hypot(b[0] - q[0], Math.abs(b[1]) - Math.abs(q[1]), b[2] - q[2]) < .06), `the bar leaves the knuckle at x ${xs[j]}`);
});

test('side lights: one for each on the plan, the glass behind its hole', () => {
  // The plates are cut now, so the glass lies within them; on the counter it still lies on the skin.
  const deep = p => Math.abs(p[1]) - half(p[0], p[2]), glass = points('hull/ports', materialIndex('portOutside')), out = glass.filter(p => deep(p) > .005).length;
  assert.ok(glass.length > 1000 && out === 0, `${out} of ${glass.length} corners of the glass stand out of the plating`);
  const drawn = points('hull/ports', materialIndex('portDrawn')), lost = drawn.filter(p => p[0] > -8 && deep(p) < -.012).length; assert.ok(drawn.length > 100 && lost / drawn.length < .05, `${lost} of ${drawn.length} corners on the counter lie in the skin`);
  const mine = s.placed.filter(i => i.part === part('hull/ports').index); assert.equal(mine.length, plan.ports.filter(p => half(p.x, p.z) >= .3).length);
  // 26, not 12, from 15 m on: with six or eight corners the panes looked cut with straight edges
  // beside H1502, and a coaling lid has its joint, round corners and eye (26; a light 21 at most).
  // The sums for the whole stern, below, stay as they were.
  for (const i of mine) { const f = kind(i.kind).forms; assert.ok(size(i.kind) <= 26 && size(f.far.kind) <= 4 && size(f.near.kind) > 24, i.kind); }
});

test('sound and light enough', () => {
  for (const v of s.pos) if (!Number.isFinite(v)) assert.fail('a corner that is no number');
  const fixed = s.idx.length / 3, lights = part('hull/ports').index, sum = form => fixed + s.placed.filter(i => i.part !== lights || i.p[0] < 60).reduce((a, i) => a + size(kind(i.kind).forms?.[form]?.kind ?? i.kind), 0);
  // 98,000: lights of `photo-hull` on every frame that has one, and the plates, bar, openings and
  // bossings of the counter (5,000), which are part of the hull and drawn from any distance.
  assert.ok(sum('near') < 104000, `${sum('near')} triangles with every light aft of x 60 in its near form`); assert.ok(sum('far') < 20000, `${sum('far')} from afar`);
});

// What five prints of Titanic say together (crew/runs/photo-stern.json); half breadths and heights.
test('the counter has the form the photographs give it, end, round and knuckle', () => {
  assert.ok(Math.abs(aftEnd(24) + 9.249) < .001, 'length over all'); assert.ok(Math.abs(aftEnd(20.7) + 6.8) < .15, `the knuckle ends at ${aftEnd(20.7)}`);
  for (const [x, paint, bar] of [[-8, 4.55, 0], [-6, 6.76, 4.07], [-4, 7.92, 6.51], [-2, 8.67, 7.62], [0, 9.25, 8.37], [2, 9.79, 9.09], [4, 10.38, 9.92]]) { const p = half(x, colour(x)), b = half(x, knuckleAt(x)); assert.ok(Math.abs(p - paint) < .12, `at the paint line, x ${x}: ${p.toFixed(2)}, in the prints ${paint}`); if (bar) assert.ok(Math.abs(b - bar) < .12, `at the knuckle, x ${x}: ${b.toFixed(2)}, in the prints ${bar}`); }
  for (const [x, z] of [[-6, 20.77], [-2, 20.70], [2, 20.48], [8, 20.12], [16, 19.88], [20, 19.77]]) assert.ok(Math.abs(knuckleAt(x) - z) < .03, `knuckle at x ${x}`);
  for (let x = -9; x < 4; x++) assert.ok(deckZ('B', x) > deckZ('B', x + 1), `the poop stops rising at x ${x}`); assert.ok(Math.abs(deckZ('B', -9) - 23.93) < .04);
  // The under side is straight in profile from the knuckle to the rudder: no hollow over .1.
  const at = z => aftEnd(z), z0 = 18.75, z1 = 20.45; for (let z = z0; z < z1; z += .1) assert.ok(Math.abs(at(z) - (at(z0) + (at(z1) - at(z0)) * (z - z0) / (z1 - z0))) < .12, `the under side is hollow at z ${z.toFixed(1)}`);
});

test('two round openings a side in the counter, on the shell and as wide as a light', () => {
  const P = points('hull/counter-openings'); for (const [x, z] of [[1.66, 21.85], [-5.13, 21.61]]) for (const k of [-1, 1]) { const Q = P.filter(p => Math.hypot(p[0] - x, p[2] - z) < .4 && Math.sign(p[1]) === k); assert.ok(Q.length > 20, `none at x ${x}`); for (const p of Q) assert.ok(Math.abs(Math.abs(p[1]) - half(p[0], p[2])) < .08, 'an opening off the shell'); }
});

test('the plating of the counter shows its laps, each on the shell', () => {
  const P = points('hull/counter-laps'); assert.ok(P.length > 800); for (const p of P) if (p[0] > -4 && p[2] > 18.6) { /* square to the shell, which lies nearly level here */ const off = (Math.abs(p[1]) - half(p[0], p[2])) * Math.abs(outward(p[0], p[2])[1]); assert.ok(Math.abs(off) < .08, `${off.toFixed(3)} off at ${p.map(v => v.toFixed(2))}`); }
  for (const s of SEAMS) for (const [a, b] of s.at.slice(1).map((p, i) => [s.at[i], p])) assert.ok(b[1] >= a[1] && b[0] < a[0], `seam ${s.id} does not rise aft`);
});

test('bands of the rudder are flat, stand out of its after edge, and the edge leaves the trunk at once', () => {
  for (const z of RUDDER.ribs) { const R = points('hull/rudder').filter(p => Math.abs(p[2] - z) < .13), end = Math.min(...R.map(p => p[0])); assert.ok(Math.abs(end - (tail(z) - .06)) < .02, `the block at z ${z} ends at ${end.toFixed(2)}`); }
  for (const [z, x] of [[17.4, -.74], [16.3, -1.10], [15.7, -1.35], [15, -1.72], [13.36, -2.58]]) assert.ok(Math.abs(tail(z) - x) < .02, `after edge at z ${z}`);
});

test('opening and sole: a round head, and a sole .4 to .5 deep', () => {
  const top = Math.max(...opening.map(p => p[1])), low = Math.min(...opening.map(p => p[1])); assert.ok(Math.abs(top - 7.4) < .02 && Math.abs(low - 1) < .02); const S = points('hull/stern-frame').filter(p => p[0] > 1.2 && p[0] < 3.3 && p[2] < 1); const foot = Math.min(...S.map(p => p[2])); assert.ok(low - foot > .38 && low - foot < .5, `sole ${(low - foot).toFixed(2)} deep`);
});

test('a bossing ends in a blunt tip that lies in the shell', () => {
  const P = points('hull/bossings').filter(p => p[1] < 0), tip = P.filter(p => p[2] > 6 && p[0] < 11), x = Math.min(...tip.map(p => p[0])); assert.ok(Math.abs(x - 10.6) < .2, `tip at x ${x.toFixed(2)}`);
  // Both roots, over and under the web, are sunk in the shell: no gap to look through.
  for (const [what, up] of [['upper', true], ['lower', false]]) assert.ok(P.some(p => p[0] < 11.4 && (up ? p[2] > 6.3 : p[2] < 6.05) && -p[1] < half(p[0], p[2]) - .05), `the ${what} root stands off the shell`);
});

// st0395 and white-stern drawn on 23 December showed the sky through her beside the trunk, a
// wedge of plating under the sole, and TITANIC cut through at half its height.
test('no hole beside the trunk, no plating under the sole, no letter under the plates', () => {
  const {low, up} = flatOfTrunk(), end = shellNet.xs[0], C = shellNet.rows(end).map(z => shellNet.at(end, z)).filter(p => p[2] > low[2] + .01); for (const p of C) assert.ok(Math.abs(p[1]) < 1e-6, `the net is open at the end, z ${p[2].toFixed(2)}`); assert.ok(up[0] < -.05 && low[1] < 0);
  // The trunk is seen up to z 18.33 to 18.38 in four prints (#2537): over its middle the under side is no lower than 18.18.
  const R = shellNet.rows(end).map(z => shellNet.at(end, z)).filter(p => p[0] < -.02), i = R.findIndex(p => p[0] < AXIS), over = R[i - 1][2] + (R[i][2] - R[i - 1][2]) * (R[i - 1][0] - AXIS) / (R[i - 1][0] - R[i][0]); assert.ok(over > 18.18 && over < 18.4, `under side at ${over.toFixed(2)} over the stock`);
  const F = points('hull/stern-frame'), has = p => F.some(q => Math.hypot(...q.map((v, k) => v - p[k])) < 1e-3); assert.ok(has(low) && has([low[0], -low[1], low[2]]) && has(up) && has([0, 0, low[2]]), 'nothing closes the flat by the trunk');
  for (let x = .1; x < 5; x += .1) { const under = Math.min(...F.filter(p => Math.abs(p[0] - x) < .7).map(p => p[2])); assert.ok(keelAt(x) > under - .005, `plating at ${keelAt(x).toFixed(2)} under the sole at ${under.toFixed(2)}, x ${x.toFixed(1)}`); }
  const N = part('hull/names'), xs = shellNet.xs.filter(x => x < 0), faces = []; for (let i = 1; i < shellNet.rows(0).length; i++) for (let j = 1; j < xs.length; j++) { const P = (a, b) => shellNet.at(xs[b], shellNet.rows(xs[b])[a]), a = P(i - 1, j - 1), b = P(i - 1, j), c = P(i, j), d = P(i, j - 1); faces.push([a, b, c], [a, c, d]); }
  const outer = (y, z) => { for (const [a, b, c] of faces) { const D = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]); if (Math.abs(D) < 1e-12) continue; const p = ((y - a[1]) * (c[2] - a[2]) - (z - a[2]) * (c[1] - a[1])) / D, q = ((b[1] - a[1]) * (z - a[2]) - (b[2] - a[2]) * (y - a[1])) / D; if (p > -1e-6 && q > -1e-6 && p + q < 1 + 1e-6) return a[0] + (b[0] - a[0]) * p + (c[0] - a[0]) * q; } return null; };
  let seen = 0; for (let q = N.from; q < N.to; q += 3) { const T = [0, 1, 2].map(k => corner(s.idx[q + k])); if (T[0][0] > 0) continue; const m = [0, 1, 2].map(k => (T[0][k] + T[1][k] + T[2][k]) / 3), x = outer(-Math.abs(m[1]), m[2]); if (x === null) continue; seen++; assert.ok(m[0] < x - .002, `a stroke lies ${(m[0] - x).toFixed(3)} inside at ${m.map(v => v.toFixed(2))}`); } assert.ok(seen > 200, `${seen} pieces seen`);
});

test('castings weigh what The Shipbuilder prints, and the counter is plated and framed', () => {
  const L = sternItems(), body = m => m.mesh(), vol = ({pos, idx}) => idx.reduce((s, [a, b, c]) => { const [p, q, r] = [pos[a], pos[b], pos[c]]; return s + (p[0] * (q[1] * r[2] - q[2] * r[1]) + p[1] * (q[2] * r[0] - q[0] * r[2]) + p[2] * (q[0] * r[1] - q[1] * r[0])) / 6; }, 0);
  for (const [what, tons] of Object.entries(TABLE_III)) { const t = L.filter(m => m.what === what).reduce((s, m) => s + vol(body(m)) * 7.85, 0) / TON; assert.ok(Math.abs(t / tons - 1) < .07, `${what}: ${t.toFixed(1)} tons, printed ${tons}`); }
  const bracket = L.filter(m => /-boss$/.test(m.id) && /after/.test(m.id)); for (const m of bracket) { const Y = body(m).pos.map(p => Math.abs(p[1])); assert.ok(Math.abs((Math.max(...Y) + Math.min(...Y)) / 2 - 39 * .3048 / 2) < .06, 'shafts 39 ft apart'); assert.ok(Math.abs(Math.max(...Y) - Math.min(...Y) - 58 * .0254) < .01, 'boss 4 ft 10 in'); }
  // The forward bracket is an arch with horn and foot, not the after one again (Fig. 17), and its outer edge lies on her frame.
  for (const m of L.filter(m => /^stern\/forward-(port|starboard)$/.test(m.id))) { const P = body(m).pos, z = P.map(p => p[2]), horn = P.filter(p => p[2] > Math.max(...z) - .01), out = Math.max(...horn.map(p => Math.abs(p[1]))); assert.ok(Math.abs(Math.max(...z) - Math.min(...z) - 3.04) < .05, 'horn to foot'); assert.ok(Math.abs(half(m.x, Math.max(...z)) - out) < .12, `the horn ends ${(half(m.x, Math.max(...z)) - out).toFixed(2)} inside her side`); }
  const F = body(L.find(m => m.id === 'stern/frame')).pos, span = k => Math.max(...F.map(p => p[k])) - Math.min(...F.map(p => p[k])); assert.ok(Math.abs(span(2) - 20.8) < .1 && Math.abs(span(0) - 11.38) < .02, 'stern frame 68 ft 3 in by 37 ft 4 in');
  for (const m of L.filter(m => m.what === 'counter plate')) for (const [x, y, z] of body(m).pos) if (x > -3) assert.ok(Math.abs(y) < half(x, z) + .02, `${m.id} comes through`);
  assert.equal(L.filter(m => m.what === 'counter plate').length, 60); assert.ok(L.filter(m => m.what === 'counter frame').length >= 20);
});
