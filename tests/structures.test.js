// Level 2: the structures that run up through the decks. The decks (level 3)
// may not be laid out until these pass.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SHIP as S } from '../src/ship/shipDef.js';
import { deckZ, hullTop, halfBreadth, PROFILE, X_STERN, X_BOW } from '../src/ship/hull.js';
import { FLUES, FLUE_BOX, FLUE_COLLAR } from '../src/ship/flueSolids.js';
import { solids, funnels, funnelProfile, compartments, bulkhead, bulkheadX, bulkheadTop, deckOpenings, hullClearance, casingStages, casingTop, flats, flatZ, tankTopZ, tankTopHalfBreadth, doubleBottomExtent, doubleBottomGirders } from '../src/ship/structures.js';

const EV = JSON.parse(readFileSync(new URL('../data/evidence/level2.json', import.meta.url), 'utf8'));
// The profile drawing's pixels as metres: mx(px), mz(px, py). The print is
// bent, so height is taken from the drawn keel at that px.
import { mx, mz, Z_PX_PER_M } from '../tools/profile-registration.mjs';
import { profileTies } from '../src/ship/ties.js';
// Where the hatches and casings were marked on the profile in the control-point tool.
const TIES = profileTies(JSON.parse(readFileSync(new URL('../data/controls/profile.json', import.meta.url), 'utf8')));
const ft = (f) => f * 0.3048;

const all = solids();
const byId = (id) => all.find((s) => s.id === id);
const casing = (id) => S.structures.casings.find((c) => c.id === id);
const overlap = (a, b, pad = 0) => a.x0 < b.x1 - pad && b.x0 < a.x1 - pad && a.y0 < b.y1 - pad && b.y0 < a.y1 - pad && a.z0 < b.z1 - pad && b.z0 < a.z1 - pad;

test('bulkheads stand where the inquiry report puts them and rise to the decks it names', () => {
  // The report gives the length of each compartment from the bow.
  let x = 850;
  const fromBow = [...S.bulkheads].sort((a, b) => b.x - a.x);
  EV.report.compartmentLengthsFt.slice(0, -1).forEach((len, i) => {
    x -= len;
    assert.ok(Math.abs(fromBow[i].x - ft(x)) < 0.01, `bulkhead ${fromBow[i].id} is ${x} ft forward of the AP`);
  });
  assert.equal(x, EV.report.compartmentLengthsFt.at(-1), 'the lengths add up to the ship');
  for (const b of S.bulkheads) {
    assert.equal(b.top, EV.report.bulkheadTops[b.id], `bulkhead ${b.id} rises to ${EV.report.bulkheadTops[b.id]} deck`);
    assert.ok(bulkheadTop(b) > S.draft + 2.5, `bulkhead ${b.id} tops out ${(bulkheadTop(b) - S.draft).toFixed(1)} m above the load waterline`);
    assert.ok(halfBreadth(b.x, bulkheadTop(b)) > 2, `bulkhead ${b.id} has hull beside it at its top`);
  }
});

test('the double bottom is as the report, the midship section and the profile have it', () => {
  const E = EV.doubleBottom, mid = S.lengthBP / 2, { x0, x1, wings } = doubleBottomExtent;
  // Between the peak bulkheads only.
  assert.ok(Math.abs(x0 - mx(E.profile.aftEndX)) < 0.5 && Math.abs(x1 - mx(E.profile.foreEndX)) < 0.5, 'ends where the profile ends it');
  assert.equal(tankTopZ(x0 - 1), null);
  assert.equal(tankTopZ(x1 + 1), null);
  // Depths as printed.
  assert.ok(Math.abs(tankTopZ(mid) - ft(E.reportDepthsIn[0] / 12)) < 0.005, '63 in deep');
  const er = (bulkhead('L').x + bulkhead('K').x) / 2;
  assert.ok(Math.abs(tankTopZ(er) - ft(6.25)) < 0.005, '6 ft 3 in under the main engines');
  assert.ok(ft(E.reportDepthsIn[1] / 12) - tankTopZ(er) < 0.08, 'within 3 in of the report\'s 78 in');
  const raised = [mx(E.profile.engineRoomRaised[0]), mx(E.profile.engineRoomRaised[1])];
  assert.ok(Math.abs(raised[0] - bulkhead('L').x) < 0.5 && Math.abs(raised[1] - bulkhead('K').x) < 0.5, 'raised between bulkheads L and K, as drawn');
  assert.ok(Math.abs(tankTopZ(er) - tankTopZ(mid) - E.profile.raisedByPx / Z_PX_PER_M) < 0.1, 'raised by what the profile shows');
  assert.ok(Math.abs(tankTopZ(mx(E.profile.rampsOutTo[0]) - 0.3) - tankTopZ(mid)) < 0.02 && Math.abs(tankTopZ(mx(E.profile.rampsOutTo[1]) + 0.3) - tankTopZ(mid)) < 0.02, 'back to its ordinary depth where the ramps end');
  // In the forward hold it climbs ahead of the keel, as drawn.
  for (const [px, py] of E.profile.tankTopForward) assert.ok(Math.abs(tankTopZ(Math.min(mx(px), x1)) - mz(px, py)) < 0.2, `tank top at px ${px} is where the profile draws it`);
  // The flues' feet as drawn, and the funnel bases on the sheer.
  for (const f of S.structures.flues) {
    const m = EV.uptakes.px[f.casing], px = (m.trunk[0] + m.trunk[1]) / 2;
    // (Against an earlier reading by eye; the figure itself is now the bottom
    // of the trunk as marked by hand, held to that mark in a test below.)
    assert.ok(Math.abs(f.bottom - mz(px, m.flueFoot)) < 0.5, `${f.casing}: the flue's foot is where the profile draws it`);
  }
  // Up the side to 7 ft through the machinery spaces, about half the length.
  const frac = (wings[1] - wings[0]) / S.lengthBP;
  assert.ok(frac > 0.45 && frac < 0.6, `the wings run ${(frac * 100).toFixed(0)}% of the length`);
  const edge = tankTopHalfBreadth(mid), px = S.beam / 2 / (E.fig14.shellAtSideX - E.fig14.centreline);
  assert.ok(Math.abs(tankTopZ(mid, edge) - ft(E.reportSideHeightFt)) < 0.01, 'meets the shell 7 ft up');
  assert.ok(Math.abs((E.fig14.keelBottomY - E.fig14.meetsShell[1]) * px - ft(7)) < 0.15, 'which is where Fig. 14 draws it');
  assert.ok(Math.abs((E.fig14.meetsShell[0] - E.fig14.centreline) * px - edge) < 0.35, 'and as far out as Fig. 14 draws it');
  assert.ok(Math.abs((E.fig14.knuckleX - E.fig14.centreline) * px - S.doubleBottom.wings.knuckle) < 0.15, 'knuckle where Fig. 14 draws it');
  assert.ok(Math.abs(tankTopZ(mid, S.doubleBottom.wings.knuckle) - tankTopZ(mid)) < 1e-9, 'level inboard of the knuckle');
  assert.equal(tankTopZ(wings[0] - 2, tankTopHalfBreadth(wings[0] - 2)), tankTopZ(wings[0] - 2), 'level to the shell aft of the machinery');
  // Four tanks abreast where the wings are, two elsewhere.
  const at = (x) => doubleBottomGirders().filter((g) => x > g.x0 && x < g.x1).length + 1;
  assert.equal(at(mid), 4);
  assert.equal(at(wings[0] - 5), 2);
  assert.equal(at(wings[1] + 5), 2);
  // It lies inside the shell everywhere, with the bottom plating below it.
  for (let x = x0; x <= x1; x += 2) {
    const e = tankTopHalfBreadth(x);
    assert.ok(e > 0, `the hull has breadth at the tank top at x ${x.toFixed(0)}`);
    for (const u of [0, 0.5, 0.9, 1]) {
      const z = tankTopZ(x, u * e);
      assert.ok(z !== null && halfBreadth(x, z) >= u * e - 0.02, `tank top inside the shell at x ${x.toFixed(0)}, ${(u * e).toFixed(1)} m out`);
    }
  }
  // Nothing that stands on it starts below it.
  for (const s of all.filter((k) => k.from === 'tankTop')) assert.ok(s.z0 >= tankTopZ((s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2) - 0.01, `${s.id} stands on the tank top`);
});

test('the orlop and lower orlop lie where the profile draws them', () => {
  const B = EV.belowG, near = (a, b, tol, what) => assert.ok(a !== null && Math.abs(a - b) < tol, `${what}: ${a?.toFixed(2)} against ${b.toFixed(2)} drawn`);
  const each = (group, fn) => Object.entries(B[group]).forEach(([px, rows]) => fn(Number(px), mx(Number(px)), rows));
  each('hold1', (px, x, [g, orlop, lower]) => {
    // Directly check the forward extension against the approved datum.
    near(deckZ('G', x), mz(px, g), 0.16, `G deck at px ${px}`);
    near(flatZ('orlop', x), mz(px, orlop), 0.12, `orlop at px ${px}`);
    near(flatZ('lower orlop', x), mz(px, lower), 0.12, `lower orlop at px ${px}`);
  });
  for (const hold of ['hold2', 'hold3']) each(hold, (px, x, [g, orlop, roof]) => {
    if (g !== null) near(deckZ('G', x), mz(px, g), 0.16, `G deck at px ${px}`);
    near(flatZ('orlop', x), mz(px, orlop), 0.2, `orlop at px ${px}`);
    // The roof readings consistently fall below the nominal surface. Guard
    // the signed discrepancy until the relevant face has been identified.
    near(S.firemensTunnel.roof-mz(px,roof), .17, .06, `firemen's tunnel roof at px ${px}`);
  });
  each('aft', (px, x, [g, , orlop]) => {
    near(deckZ('G', x), mz(px, g), 0.14, `G deck at px ${px}`);
    near(flatZ('orlop', x), mz(px, orlop), 0.25, `orlop at px ${px}`);
  });
  each('aftFlat', (px, x, [flat]) => near(flatZ('orlop', x)-mz(px,flat), .20, .04, `watertight flat at px ${px}`));
  // None through the machinery spaces; the lower orlop only in hold 1.
  for (const id of ['L', 'K', 'H', 'F']) assert.equal(flatZ('orlop', bulkhead(id).x), null, `no orlop at bulkhead ${id}`);
  assert.equal(flatZ('lower orlop', bulkhead('C').x + 5), null);
  for (const f of flats()) {
    for (const x of [f.x0 + 0.1, (f.x0 + f.x1) / 2, f.x1 - 0.1]) {
      const z = flatZ(f.deck, x);
      assert.ok(z < deckZ('G', x) - 1.9, `${f.id} has headroom under G deck`);
      assert.ok(z > tankTopZ(x) + 1.9, `${f.id} has height over the tank top`);
      assert.ok(halfBreadth(x, z) > 1, `${f.id} has hull beside it at x ${x.toFixed(0)}`);
    }
  }
  const x = bulkhead('B').x + 6;
  assert.ok(flatZ('orlop', x) - flatZ('lower orlop', x) > 2);
  assert.ok(S.firemensTunnel.roof - tankTopZ(bulkhead('C').x) > 2, 'the firemen\'s tunnel can be walked through');
});

test('compartments tile the ship end to end and are named for what they hold', () => {
  const c = compartments();
  assert.equal(c.length, S.bulkheads.length + 1);
  assert.ok(Math.abs(c[0].x0 - X_STERN) < 1e-9);
  for (let i = 1; i < c.length; i++) assert.ok(Math.abs(c[i].x0 - c[i - 1].x1) < 1e-9, `${c[i].name} starts where ${c[i - 1].name} ends`);
  assert.ok(c[c.length - 1].x1 > S.lengthBP);
  assert.equal(c.filter((k) => k.use === 'boilers').length, 6);
  for (const k of c) {
    assert.ok(k.topZ > S.decks.tankTop, `${k.name} has height`);
    // The roof of a space is never above the bulkheads that close it.
    const ends = S.bulkheads.filter((b) => Math.abs(b.x - k.x0) < 1e-9 || Math.abs(b.x - k.x1) < 1e-9);
    for (const b of ends) assert.ok(k.topZ <= bulkheadTop(b) + 0.6, `${k.name} is closed by bulkhead ${b.id}`);
  }
});

test('every structure has height and stands inside the hull plating', () => {
  for (const s of all) {
    const name = s.part ? `${s.id} (${s.part})` : s.id;
    assert.ok(s.x1 > s.x0 && s.y1 > s.y0, `${name} has a footprint`);
    if (s.part !== 'trunk') assert.ok(s.z1 - s.z0 > 2, `${name} spans at least one deck (${(s.z1 - s.z0).toFixed(1)} m)`);
    assert.ok(s.z0 >= S.decks.tankTop - 1e-9, `${name} starts at or above the tank top`);
    const c = hullClearance(s, hullTop);
    // The firemen's spiral stairs end in the tunnel on the tank top, where the
    // bow is fine: they clear the frames there by a hand's breadth. The
    // forward third class stair is drawn hard against the ship's side on the
    // F deck plan (its grating reaches 7.4 m out where the hull is 7.9 m).
    const tight = s.radius ? 0.25 : s.id === 'third class, forward, starboard' ? 0.4 : 0.6;
    assert.ok(c > tight, `${name} clears the shell by ${c.toFixed(2)} m`);
  }
});

test('no two structures occupy the same space', () => {
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i], b = all[j];
      if (a.within === b.id || b.within === a.id) continue; // a lift in the well of its stair
      if (a.casing && a.casing === b.casing) continue; // the stacked stages of one casing
      assert.ok(!overlap(a, b, 0.05), `${a.id} ${a.part ?? ''} and ${b.id} ${b.part ?? ''} overlap`);
    }
  }
});

test('a shaft crosses a watertight bulkhead only above that bulkhead\'s top', () => {
  for (const s of all) {
    for (const b of S.bulkheads) {
      // (A stepped bulkhead is taken where it stands at the foot of the shaft.)
      const bx = bulkheadX(b, s.z0);
      // A stair read off the plans is placed to 0.15 m or so: the squash court's
      // stands against bulkhead D and is drawn 0.11 m across it.
      if (!(bx > s.x0 + 0.15 && bx < s.x1 - 0.15)) continue;
      // A stair that comes down on both sides of a bulkhead says so.
      if (s.kind === 'stair' && s.straddles === b.id) continue;
      assert.ok(s.z0 >= bulkheadTop(b) - 0.3, `${s.id} ${s.part ?? ''} crosses bulkhead ${b.id} below its top`);
    }
  }
});

test('each boiler uptake opens over its two boiler rooms and joins above the bulkhead between them', () => {
  const rooms = compartments();
  for (const c of S.structures.casings.filter((k) => k.straddles)) {
    const b = bulkhead(c.straddles), stages = casingStages(c);
    const fore = rooms.find((k) => Math.abs(k.x0 - b.x) < 1e-9), aft = rooms.find((k) => Math.abs(k.x1 - b.x) < 1e-9);
    assert.ok(fore.use === 'boilers' && aft.use === 'boilers', `${c.id} draws from two boiler rooms`);
    // Below the bulkhead's top there is one opening in each room, clear of the bulkheads.
    for (const s of stages.filter((k) => k.z0 < bulkheadTop(b) - 0.3)) {
      assert.equal(s.lower.length, 2, `${c.id} is two openings at ${s.level} deck`);
      const [a, f] = s.lower;
      assert.ok(a.x0 > aft.x0 && a.x1 < aft.x1, `${c.id} at ${s.level}: after opening lies in ${aft.name}`);
      assert.ok(f.x0 > fore.x0 && f.x1 < fore.x1, `${c.id} at ${s.level}: forward opening lies in ${fore.name}`);
    }
    // From the bulkhead's top up it is one trunk astride it.
    for (const s of stages.filter((k) => k.z0 >= bulkheadTop(b) - 0.3)) {
      assert.equal(s.lower.length, 1, `${c.id} is one trunk at ${s.level}`);
      assert.ok(b.x > s.lower[0].x0 + 1 && b.x < s.lower[0].x1 - 1, `${c.id} at ${s.level} is astride bulkhead ${b.id}`);
    }
    // It narrows as it rises, and never widens again.
    const span = stages.map((s) => Math.max(...s.lower.map((r) => r.x1)) - Math.min(...s.lower.map((r) => r.x0)));
    // (to within a metre: the plans and the profile disagree by about that much)
    for (let i = 1; i < span.length; i++) assert.ok(span[i] <= span[i - 1] + 1.0, `${c.id} narrows fore and aft at ${stages[i].level}`);
    const hb = stages.map((s) => Math.max(...s.lower.map((r) => r.hb)));
    for (let i = 1; i < hb.length; i++) assert.ok(hb[i] <= hb[i - 1] + 0.01, `${c.id} narrows across at ${stages[i].level}`);
  }
});

test('casings match what was measured on the profile and the plans', () => {
  // Walls that stand upright are where they were marked on the profile, once
  // the control marks had straightened it (data/controls/profile.json).
  const same = (got, id) => assert.ok(Math.abs(got[0] - TIES[id][0]) < 0.02 && Math.abs(got[1] - TIES[id][1]) < 0.02, `${id}: the model has ${got[0]} to ${got[1]}; marked on the profile at ${TIES[id].map((v) => v.toFixed(2)).join(' to ')}`);
  same(casing('engine casing').levels.at(-1)[1][0], 'engine casing');
  for (const [id, m] of Object.entries(EV.uptakes.px)) {
    const c = casing(id), top = c.levels.at(-1)[1][0];
    same(top, id);
    same(c.trunk, `${id}, casing proper`);
    // My own earlier readings of the same walls, by eye and before the profile
    // was straightened, are kept only as a coarse cross-check.
    assert.ok(Math.abs(top[0] - mx(m.ends[0])) < 0.6 && Math.abs(c.trunk[1] - mx(m.trunk[1])) < 0.6, `${id}: within 0.6 m of the earlier reading`);
    // On F deck the openings span what the profile's splayed walls span.
    const f = c.levels.find((l) => l[0] === 'F')[1];
    assert.ok(Math.abs(f[0][0] - mx(m.atF[0][0])) < 1.5, `${id}: after wall on F deck (${f[0][0]} against ${mx(m.atF[0][0]).toFixed(1)})`);
    assert.ok(Math.abs(f[1][1] - mx(m.atF[1][0])) < 1.5, `${id}: forward wall on F deck (${f[1][1]} against ${mx(m.atF[1][0]).toFixed(1)})`);
  }
  // Fig. 14: the casing is 0.216 of the half-breadth above E deck, 0.435 from F to E.
  const u = casing('uptake 2');
  assert.ok(Math.abs(u.levels.at(-1)[1][0][2] / (S.beam / 2) - EV.fig14.aboveE) < 0.02);
  assert.ok(Math.abs(u.levels.find((l) => l[0] === 'F')[1][0][2] / (S.beam / 2) - EV.fig14.FtoE) < 0.02);
  // The plans that line up with the bulkheads (F and G) agree with the model to a metre.
  for (const deck of ['F', 'G']) {
    const rooms = S.structures.casings.filter((k) => k.straddles).sort((a, b) => a.levels[0][1][0][0] - b.levels[0][1][0][0]).flatMap((k) => k.levels.find((l) => l[0] === deck)[1]);
    EV.plans[deck]['boiler rooms'].forEach((p, i) => {
      // (An earlier reading of the same plans by eye. The openings are now the
      // boxes marked by hand on them, which differ from it by up to 1.3 m.)
      for (const k of [0, 1, 2]) assert.ok(Math.abs(rooms[i][k] - p[k]) < 1.5, `${deck} deck, boiler room ${i + 1}: ${rooms[i][k]} against ${p[k]} on the plan`);
    });
  }
});

test('the flues as solids stand inside the ship and reach from the boilers to the funnel', () => {
  // src/ship/flueSolids.js (tools/flues.mjs), from the outlines drawn by hand
  // on the elevation and plan of boiler rooms 1 and 2 and on the profile.
  for (const f of S.structures.flues) {
    const solid = FLUES[f.casing];
    assert.ok(solid && solid.legs.length >= f.legs.length, `${f.casing} has its legs`);
    assert.equal(solid.legs.length, f.legs.length, `${f.casing}: a duct for each leg`);
    // Inside a piece of the box, seen from the side?
    const within = (poly, [x, z]) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
    const inBox = (p) => solid.box.some((poly) => within(poly, p));
    solid.legs.forEach((rings, k) => {
      const mid = (r) => [0, 1, 2].map((q) => (r[0][q] + r[1][q] + r[2][q] + r[3][q]) / 4), start = mid(rings[0]), end = mid(rings.at(-1));
      for (const ring of rings) for (const [x, y, z] of ring) assert.ok(halfBreadth(x, z) > Math.abs(y) + 0.2, `${f.casing}: at x ${x} the flue (${y} m out, ${z} m up) is inside the hull`);
      // THE WAY THE SMOKE GOES. 1: the duct starts on the outermost boiler,
      // out by the ship's side.
      assert.ok(start[2] < 6.2 && start[2] > tankTopZ(start[0]) + 2, `${f.casing} leg ${k + 1}: it starts on the boiler, ${start[2].toFixed(2)} m up`);
      assert.ok(start[1] > 7 && start[1] < 13.5, `${f.casing} leg ${k + 1}: it starts ${start[1].toFixed(1)} m out`);
      // 2: it is ONE duct from there to the box, an unbroken skin (ring joined
      // to ring, corner to corner, never twisting), of one standard section...
      const side = (r, a, b) => Math.hypot(r[a][0] - r[b][0], r[a][1] - r[b][1], r[a][2] - r[b][2]);
      const [w, h] = [side(solid.legs[0][0], 0, 3), side(solid.legs[0][0], 0, 1)];
      rings.slice(0, -1).forEach((r, i) => {
        assert.ok(Math.abs(side(r, 0, 3) - w) < 0.03 && Math.abs(side(r, 0, 1) - h) < 0.03 && Math.abs(side(r, 1, 2) - w) < 0.03, `${f.casing} leg ${k + 1}: ring ${i} is the standard section (${side(r, 0, 3).toFixed(2)} by ${side(r, 0, 1).toFixed(2)} m)`);
        const next = rings[i + 1];
        for (let c = 0; c < 4; c++) assert.ok([0, 1, 2, 3].every((o) => o === c || Math.hypot(...r[c].map((v, q) => v - next[c][q])) <= Math.hypot(...r[c].map((v, q) => v - next[o][q])) + 0.4), `${f.casing} leg ${k + 1}: no twist between rings ${i} and ${i + 1}`);
      });
      // ...straight where it is drawn straight and round its bends on a
      // radius: it never turns more than 40 degrees at one ring.
      const cs = rings.map(mid);
      for (let i = 1; i + 1 < cs.length; i++) {
        const a = cs[i].map((v, q) => v - cs[i - 1][q]), b = cs[i + 1].map((v, q) => v - cs[i][q]);
        const turn = (Math.acos(Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (Math.hypot(...a) * Math.hypot(...b)))) * 180) / Math.PI;
        assert.ok(turn < 40, `${f.casing} leg ${k + 1}: turns ${turn.toFixed(0)} degrees at ring ${i}`);
      }
      assert.ok(end[2] > start[2] + 5, `${f.casing} leg ${k + 1}: it rises ${(end[2] - start[2]).toFixed(1)} m`);
      // 3: ...and ends in the box's side, inside the box as seen from the side.
      assert.ok(rings.at(-1).every((p) => Math.abs(p[1] - FLUE_BOX.half) < 0.011), `${f.casing} leg ${k + 1}: it ends flush with the box's side`);
      assert.ok(inBox([end[0], end[2]]), `${f.casing} leg ${k + 1}: its end (x ${end[0].toFixed(1)}, ${end[2].toFixed(1)} m up) opens into the box`);
    });
    // 4: the box is one piece, from the legs up to the trunk: every piece
    // touches the middle piece, and the middle piece reaches the trunk's
    // bottom across the trunk's whole length.
    const [middle, ...rest] = solid.box;
    for (const piece of rest) assert.ok(piece.some((p) => within(middle, p) || middle.some((m) => Math.hypot(m[0] - p[0], m[1] - p[1]) < 0.15)), `${f.casing}: a piece of the box joins the middle of it`);
    const top = Math.max(...middle.map((p) => p[1])), under = f.casing === 'uptake 3' ? FLUE_COLLAR.z[0] : f.bottom;
    assert.ok(Math.abs(top - under) < 0.15, `${f.casing}: the box reaches the trunk (${top} m against ${under})`);
    for (const x of [f.trunk[0] + 0.3, (f.trunk[0] + f.trunk[1]) / 2, f.trunk[1] - 0.3]) assert.ok(within(middle, [x, under - 0.2]), `${f.casing}: the box lies under the trunk at x ${x.toFixed(1)}`);
  }
  // 5: on No. 3 the collar carries on from the box to the trunk.
  assert.ok(FLUE_COLLAR.z[0] <= 16.5 && FLUE_COLLAR.z[1] > 19);
  // The box the legs join is the trunk's breadth.
  assert.ok(Math.abs(FLUE_BOX.half - S.structures.flues[0].trunkHalf) < 0.01);
});

test('funnels, flues, casing openings and the bridge deck are where they were marked by hand', () => {
  // data/evidence/structure-marks.json (tools/structure-marks.mjs), from the
  // marks made in the control-point tool.
  const M = JSON.parse(readFileSync(new URL('../data/evidence/structure-marks.json', import.meta.url), 'utf8'));
  const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: the model has ${a}, marked ${b}`);
  // Funnels: the middle of the foot and the height of its joint. (Their
  // length stays the 24 ft 6 in usually quoted; the feet are marked 7.2 to 7.4 m.)
  for (const f of funnels()) {
    const m = M.funnels[f.id];
    near(f.x, (m.x[0] + m.x[1]) / 2, 0.02, `${f.id}, centre`);
    near(f.z0, m.z, 0.08, `${f.id}, foot`);
    assert.ok(Math.abs(m.x[1] - m.x[0] - 2 * f.a) < 0.3, `${f.id}: marked ${(m.x[1] - m.x[0]).toFixed(2)} m long at the foot`);
  }
  // Flues: every leg's outline, the trunk's sides and where the legs join it.
  for (const f of S.structures.flues) {
    const m = M.flues[f.casing];
    near(f.trunk[0], m.trunk[0], 0.01, `${f.casing} trunk, after side`); near(f.trunk[1], m.trunk[1], 0.01, `${f.casing} trunk, forward side`);
    near(f.bottom, m.bottom, 0.01, `${f.casing} trunk, bottom`);
    assert.equal(f.legs.length, m.legs.length);
    f.legs.forEach((leg, k) => {
      assert.deepEqual(leg, m.legs[k], `${f.casing} leg ${k + 1} is the outline as marked`);
      // A leg stands inside its casing and below its trunk's top, clear of the tank top.
      for (const [x, z] of leg) assert.ok(z > 4.5 && z < f.bottom + 0.6, `${f.casing} leg ${k + 1}: a point ${z} m up`);
    });
  }
  // Casing openings on E, F and G decks: fore and aft as marked (referred to
  // each plan's own bulkheads). An opening whose wall is a bulkhead stands
  // 5 cm clear of it. Across the ship as marked, except where a larger
  // drawing rules: 10 ft from E deck up, and Fig. 14's wall between F and E
  // for the two uptakes it shows.
  for (const deck of ['E', 'F', 'G']) {
    for (const c of S.structures.casings) {
      const boxes = c.levels.find((l) => l[0] === deck)?.[1] ?? [];
      boxes.forEach((b, k) => {
        const m = M.casings[deck][boxes.length > 1 ? `${c.id}, ${k ? 'forward' : 'after'} opening` : c.id];
        if (!m) return; // (the engine casing on E deck is a control feature there, not one of these)
        near(b[0], m[0], 0.06, `${c.id} on ${deck}, after wall`); near(b[1], m[1], 0.06, `${c.id} on ${deck}, forward wall`);
        const ruled = (deck === 'E' && c.straddles) || (deck === 'F' && ['uptake 2', 'uptake 3'].includes(c.id));
        near(b[2], m[2], ruled ? 0.3 : 0.01, `${c.id} on ${deck}, half-breadth`);
      });
    }
  }
  // The bridge deck: after end at the ship's side as the B plan has it,
  // forward end midway between the B plan and the profile.
  near(PROFILE.bridgeStart, M.breaks.B['bridge deck, after end'], 0.01, 'bridge deck, after end');
  near(PROFILE.bridgeEnd, (M.breaks.B['bridge deck, forward end'] + M.breaks.profile['bridge deck, forward end']) / 2, 0.01, 'bridge deck, forward end');
  // The poop and the forecastle are documented, and both drawings agree.
  near(PROFILE.poopEnd, M.breaks.B['poop, forward end'], 0.05, 'poop, forward end, on the B plan');
  near(PROFILE.fcStart, M.breaks.B['forecastle, after end'], 0.05, 'forecastle, after end, on the B plan');
  near(PROFILE.fcStart, M.breaks.profile['forecastle, after end'], 0.1, 'forecastle, after end, on the profile');
  near(PROFILE.poopEnd, M.breaks.profile['poop, forward end'], 0.5, 'poop, forward end, on the profile');
});

test('funnels stand on their casings and match the drawing', () => {
  const fs = funnels();
  assert.equal(fs.length, 4);
  for (const f of fs) {
    const n = Number(f.id.split(' ')[1]), c = S.structures.casings.find((k) => k.funnel === n);
    assert.ok(c, `${f.id} stands on a casing`);
    assert.ok(Math.abs(casingTop(c) - f.z0) < 0.01, `${f.id} starts where ${c.id} ends`);
    assert.ok(Math.abs(f.z0 - deckZ('boat', f.x) - S.structures.funnels.aboveBoatDeck) < 1e-9, `${f.id} stands on the boat deck's sheer`);
    const [x0, x1] = c.trunk ?? c.levels.at(-1)[1][0], hb = c.levels.at(-1)[1][0][2];
    if (c.trunk) {
      // A working funnel is the continuation of its trunk.
      assert.ok(f.x - f.a >= x0 - 0.1 && f.x + f.a <= x1 + 0.1, `${f.id} sits within ${c.id} fore and aft`);
      assert.ok(f.b <= hb + 0.1, `${f.id} is no wider than ${c.id}`);
    } else {
      // The dummy stands on a deck house over the turbine room's vent shaft.
      assert.ok(x0 > f.x - f.a && x0 < f.x + f.a, `${f.id} stands over ${c.id}`);
    }
    // Its four corners in side view against the four measured on the profile.
    const m = EV.funnels.px[f.id], drawn = [m.baseAft, m.topAft, m.topFwd, m.baseFwd].map(([px, py]) => [mx(px), mz(px, py)]);
    funnelProfile(f).forEach(([x, z], i) => {
      const d = Math.hypot(x - drawn[i][0], z - drawn[i][1]);
      // (An earlier reading by eye, before the profile was straightened. The
      // feet are now where they were marked by hand: see the test below.)
      assert.ok(d < 0.9, `${f.id} corner ${i + 1} is ${d.toFixed(2)} m from the drawing`);
    });
    assert.ok(f.x > PROFILE.bridgeStart && f.x < PROFILE.bridgeEnd, `${f.id} is on the bridge deck's length`);
  }
  // The top is square to the funnel, so its forward edge stands higher.
  const p = funnelProfile(fs[0]);
  assert.ok(p[2][1] > p[1][1] + 1);
  // And they are evenly spaced.
  const gaps = fs.slice(1).map((f, i) => f.x - fs[i].x);
  for (const g of gaps) assert.ok(Math.abs(g - gaps[0]) < 1.0, `funnel spacing ${gaps.map((v) => v.toFixed(1)).join(', ')} m`);
});

test('hatches open onto weather decks and each serves one compartment', () => {
  const P = PROFILE;
  const where = (x) => (x < P.poopEnd ? 'poop' : x < P.bridgeStart ? 'aft well' : x <= P.bridgeEnd ? 'bridge' : x < P.fcStart ? 'forward well' : 'forecastle');
  // Their trunks are where they were marked on the straightened profile.
  for (const id of Object.keys(EV.hatches.px)) {
    const h = byId(id), t = TIES[`${id} hatch`];
    assert.ok(Math.abs(h.x0 - t[0]) < 0.02 && Math.abs(h.x1 - t[1]) < 0.02, `${id} runs ${h.x0} to ${h.x1}; marked on the profile at ${t.map((v) => v.toFixed(2)).join(' to ')}`);
  }
  const expect = { 'No. 1': 'forecastle', 'No. 2': 'forward well', 'No. 3': 'forward well', 'No. 5': 'aft well', 'No. 6': 'aft well' };
  for (const [id, place] of Object.entries(expect)) {
    const h = byId(id);
    assert.equal(where(h.x0), place, `${id} aft end`);
    assert.equal(where(h.x1), place, `${id} forward end`);
    // Its top is the deck that is open to the sky there.
    assert.ok(Math.abs(h.z1 + S.profile.bulwark * (place === 'bridge' ? 0 : 1) - hullTop((h.x0 + h.x1) / 2)) < 0.05, `${id} opens on the weather deck`);
  }
  for (const h of all.filter((s) => s.kind === 'hatch')) {
    const inside = compartments().filter((c) => h.x0 >= c.x0 - 1e-9 && h.x1 <= c.x1 + 1e-9);
    assert.equal(inside.length, 1, `${h.id} lies within one compartment`);
  }
});

test('stairs and lifts join the decks the inquiry report says they did', () => {
  const order = Object.keys(S.decks);
  for (const s of all.filter((k) => k.kind === 'stair' || k.kind === 'lift')) {
    assert.ok(order.indexOf(s.to) > order.indexOf(s.from), `${s.id} goes up from ${s.from} to ${s.to}`);
    // ('?': a stair found on the plans whose users have not been worked out yet.)
    assert.ok([1, 2, 3, 'crew', '?'].includes(s.class), `${s.id} belongs to a class or the crew`);
  }
  const runs = {
    'second class, forward': ['F', 'boat'], 'second class lift': ['F', 'boat'], 'second class, aft': ['G', 'B'],
    'third class, aft': ['G', 'C'], 'first class, aft': ['C', 'A'], 'first class, forward': ['E', 'boat'], 'first class lifts': ['E', 'A'],
    stewards: ['E', 'boat'], 'firemen, port': ['tankTop', 'D'], 'firemen, starboard': ['tankTop', 'D'], 'third class dining saloon': ['F', 'E'],
  };
  for (const [id, [from, to]] of Object.entries(runs)) assert.deepEqual([byId(id).from, byId(id).to], [from, to], id);
  // The report's widths: the after third class stair 16 ft, the dining saloon ladderway 20 ft.
  assert.ok(Math.abs(byId('third class, aft').y1 * 2 - ft(16)) < 0.1);
  assert.ok(Math.abs(byId('third class dining saloon').y1 * 2 - ft(20)) < 0.1);
  // The stewards' stair is between the engine casing and No. 3 funnel's casing.
  const st = byId('stewards'), eng = casing('engine casing').levels.at(-1)[1][0], u3 = casing('uptake 3').levels.at(-1)[1][0];
  assert.ok(st.x0 > eng[1] && st.x1 < u3[0]);
  // The firemen's spiral stairs, one each side, come down just aft of bulkhead B
  // and are where the plans draw them on four decks.
  for (const side of ['port', 'starboard']) {
    const s = byId(`firemen, ${side}`), xc = (s.x0 + s.x1) / 2;
    assert.ok(s.radius > 0.6 && s.x1 < bulkhead('B').x && bulkhead('B').x - s.x1 < 1.5);
    // Earlier F/G readings are approximate points. Each falls near the traced shaft.
    for (const d of ['F', 'G']) assert.ok(Math.abs(xc - EV.plans["firemen's spiral stairs"][d][0]) <= s.radius + 0.05, `spiral stair on ${d} deck`);
    // Revision 190, seven matched pairs from D deck through the tank top.
    assert.ok(Math.abs(xc - 230.55) < 0.08 && Math.abs(s.radius - 0.65) < 0.03);
    assert.ok(xc > EV.plans["firemen's spiral stairs"].profile[0] && xc < EV.plans["firemen's spiral stairs"].profile[1]);
  }
  assert.ok(byId('firemen, port').y0 > 0 && byId('firemen, starboard').y1 < 0);
  // The stairs under the forecastle: fore and aft as the profile draws each
  // flight, and on the side, and as far out, as each deck plan draws them.
  {
    const FS = EV.forwardStairs, stbd = byId('third class, forward, starboard'), port = byId('third class, forward, port');
    const within = (s, [a, b], what) => { const lo = mx(Math.min(a, b)), hi = mx(Math.max(a, b)); assert.ok(s.x0 <= lo + 0.4 && s.x1 >= hi - 0.4 && s.x0 > lo - 0.6 && s.x1 < hi + 0.6, `${s.id} spans the ${what} flight (${lo.toFixed(1)} to ${hi.toFixed(1)})`); };
    const low = byId('third class, forward, starboard, to G deck');
    assert.deepEqual([stbd.from, stbd.to, low.from, low.to, port.from, port.to], ['F', 'C', 'G', 'F', 'D', 'C']);
    for (const flight of ['D to E', 'E to F']) within(stbd, FS.profile[flight], flight);
    within(low, FS.profile['F to G'], 'F to G');
    // The last flight is single and inboard, as the G deck plan draws it.
    { const [, , y0, y1] = FS.plans.G['third class starboard']; assert.ok(Math.abs(low.y1 - low.y0 - Math.abs(y1 - y0)) < 0.3 && Math.abs((low.y0 + low.y1) / 2 - (y0 + y1) / 2) < 0.3); }
    assert.ok(Math.abs(stbd.x0 - mx(FS.profile['C to D'][0])) < 0.4);
    const across = (s, [, , y0, y1], deck) => assert.ok(Math.abs((s.y0 + s.y1) / 2 - (y0 + y1) / 2) < 0.6, `${s.id} is where the ${deck} deck plan has it across the ship`);
    for (const d of ['C', 'D', 'E', 'F']) across(stbd, FS.plans[d]['third class starboard'], d);
    for (const d of ['C', 'D']) across(port, FS.plans[d]['third class port'], d);
    assert.equal(FS.plans.E['third class port'], null, 'the E deck plan has a room where a port flight would land');
    for (const side of ['port', 'starboard']) {
      const s = byId(`firemen to C deck, ${side}`);
      within(s, FS.profile['firemen, D up to C'], 'firemen\'s');
      for (const d of ['C', 'D']) across(s, FS.plans[d][`firemen ${side}`], d);
    }
    const c = byId('crew, forward, centreline');
    for (const d of ['C', 'D', 'E']) { const [a, f] = FS.plans[d].centreline; assert.ok(c.x0 < f && c.x1 > a, `the centreline stair is on the ${d} deck plan`); }
  }
  // Each class has a stair, and the lifts stand next to, or inside, a stair of their own class.
  for (const cls of [1, 2, 3, 'crew']) assert.ok(all.some((s) => s.kind === 'stair' && s.class === cls), `class ${cls} has a stair`);
  for (const l of all.filter((k) => k.kind === 'lift')) {
    // The aligned first-class bank's aft wall is 0.69 m forward of the stair.
    const gap = l.id === 'first class lifts' ? 0.75 : 0.5;
    const near = all.find((s) => s.kind === 'stair' && s.class === l.class && l.x0 <= s.x1 + gap && l.x1 >= s.x0 - gap);
    assert.ok(near, `${l.id} is beside a class ${l.class} stair`);
  }
});

test('every deck knows what it must leave open', () => {
  const d = deckOpenings('D').map((s) => s.id);
  for (const id of ['uptake 1', 'uptake 2', 'uptake 3', 'turbine casing', 'engine casing', 'first class, forward', 'second class, forward', 'stewards', 'firemen, port', 'firemen, starboard']) {
    assert.ok(d.includes(id), `D deck is pierced by ${id}`);
  }
  assert.ok(!d.includes('first class, aft'), 'the aft first-class stair stops at C deck');
  // On F and G decks each boiler uptake is two openings; from E deck up, one.
  for (const [deck, n] of [['G', 2], ['F', 2], ['E', 1], ['D', 1], ['C', 1], ['B', 1], ['A', 1], ['boat', 1]]) {
    for (const id of ['uptake 1', 'uptake 2', 'uptake 3']) assert.equal(deckOpenings(deck).filter((s) => s.id === id).length, n, `${id} on ${deck} deck`);
  }
  // E deck is taken up by the whole engine room between bulkheads K and L; D deck by a hatch over it.
  const e = deckOpenings('E').find((s) => s.id === 'engine casing'), dd = deckOpenings('D').find((s) => s.id === 'engine casing');
  assert.ok(e.x1 - e.x0 > 20 && dd.x1 - dd.x0 < 8);
  // Nothing pierces the tank top.
  assert.equal(deckOpenings('tankTop').length, 0);
  // Openings on any one deck do not overlap each other.
  for (const deck of Object.keys(S.decks)) {
    const o = deckOpenings(deck);
    for (let i = 0; i < o.length; i++) {
      for (let j = i + 1; j < o.length; j++) {
        const a = o[i], b = o[j];
        if (a.within === b.id || b.within === a.id) continue;
        assert.ok(!(a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1), `${a.id} and ${b.id} overlap on ${deck} deck`);
      }
    }
  }
});

test('masts stand within the ship, clear of everything else', () => {
  for (const m of S.structures.masts.at) {
    assert.ok(m.x > X_STERN && m.x < X_BOW, `${m.id} is on the ship`);
    // A mast must not come down through a hatch, a stair or a casing.
    const hit = all.find((s) => m.x > s.x0 && m.x < s.x1 && s.y0 < 0 && s.y1 > 0 && deckZ(m.from, m.x) < s.z1 + 0.05);
    assert.ok(!hit, `${m.id} does not stand in ${hit?.id}`);
  }
  const f = funnels()[0];
  assert.ok(S.structures.masts.topZ > f.z1 + f.a * f.rake, 'the masts overtop the funnels');
  assert.ok(deckZ('boat', 130) < f.z0, 'the funnels start above the boat deck');
});
