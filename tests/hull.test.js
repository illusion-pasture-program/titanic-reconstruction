// Level 1: the hull. The ship may not move on to bulkheads, decks or rooms
// until the hull passes these.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SHIP as S, PROVENANCE } from '../src/ship/shipDef.js';
import {
  halfBreadth, outerHalfBreadth, midshipHalfBreadth, inAperture, xAft, xFwd, deckZ, hullTop, keelZ, sheer, X_STERN, X_BOW, PROFILE,
} from '../src/ship/hull.js';
import { hydrostatics, checkAgainstRecords } from '../src/ship/hydrostatics.js';
import { linePoints, lineMismatch, markPoints, markMismatch, offSection } from '../tools/outline-evidence.mjs';

const evidence = JSON.parse(readFileSync(new URL('../data/evidence/hull.json', import.meta.url), 'utf8'));
const close = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a.toFixed(3)} vs ${b.toFixed(3)} (allowed ${tol})`);

test('principal dimensions are the documented ones', () => {
  close(X_BOW - X_STERN, S.lengthOA, 1e-9, 'length overall');
  close(xFwd(S.stem.perpendicularZ), S.lengthBP, 1e-9, 'the stem crosses the forward perpendicular at E deck level');
  close(S.lengthBP - xFwd(S.draft), 0.61, 0.05, 'the load waterline meets the stem about 2 ft aft of the perpendicular');
  close(xAft(S.draft), 0, 1e-9, 'the sternpost is the aft perpendicular');
  let widest = 0;
  for (let z = 0; z <= 30; z += 0.1) widest = Math.max(widest, 2 * midshipHalfBreadth(z));
  close(widest, S.beam, 1e-9, 'beam');
  close(2 * halfBreadth(S.lengthBP / 2, S.draft), S.beam, 1e-9, 'full beam amidships at the waterline');
});

test('it agrees with Harland & Wolff\'s hydrostatic figures', () => {
  for (const r of checkAgainstRecords()) {
    const d = r.unit === 'm' ? 2 : 0;
    console.log(`  ${r.name}: ${r.model.toFixed(d)} vs ${r.record.toFixed(d)} ${r.unit}`);
    assert.ok(r.ok, `${r.name}: ${r.model.toFixed(2)} vs ${r.record.toFixed(2)} ${r.unit} (allowed ${r.allowed.toFixed(2)})`);
  }
  const h = hydrostatics();
  assert.ok(h.cb > 0.64 && h.cb < 0.70, `block coefficient ${h.cb}`);
  assert.ok(h.cm > 0.94 && h.cm < 0.99, `midship coefficient ${h.cm}`);
});

test('the surface is closed, single-valued and fair', () => {
  const ap = S.aperture;
  for (let z = 0.25; z <= 22; z += 0.25) {
    const xa = xAft(z), xf = xFwd(z);
    assert.ok(xf - xa > 200, `hull has length at z=${z}`);
    assert.equal(halfBreadth(xa, z), 0);
    assert.equal(halfBreadth(xf, z), 0);
    // At and below the waterline the tail must be drawn to a point at the
    // sternpost; above it the hull fills out into the counter, and a rounded
    // end is legitimately steep.
    const rounded = z > S.draft + 0.5;
    const holed = z > ap.z[0] && z < ap.z[1]; // this waterline passes through the propeller aperture
    // Between bulkhead P and the sternpost the underside arches up off the
    // keel line and comes back down to it at the heel of the post: a
    // waterline that low is cut in two there.
    const rise = S.stern.keelRise, arched = z < Math.max(...rise.map((r) => r[1])) + 0.05;
    let prev = null, rising = true, worstStep = 0, peak = 0, low = Infinity;
    const n = 2000;
    for (let i = 1; i < n; i++) {
      const x = xa + ((xf - xa) * i) / n;
      if (holed && x < ap.x[1] + 0.3) continue;
      if (arched && x < rise.at(-1)[0] + 0.3) continue;
      const y = halfBreadth(x, z);
      assert.ok(y >= 0 && y <= S.beam / 2 + 1e-9, `inside the beam at z=${z}`);
      if (prev !== null) {
        // One hump only: widens, then narrows. (To within 5 cm: the sections
        // marked on the body plan are added to the formula station by
        // station, and are good to a pixel of that picture, 7 cm.)
        peak = Math.max(peak, y);
        if (rising && y < peak - 0.05) rising = false;
        else if (!rising) { low = Math.min(low, y); assert.ok(y <= low + 0.05, `waterline at z=${z} narrows once only (rises ${(y - low).toFixed(3)} m at x=${x.toFixed(1)})`); }
        if (!(rounded && i < n * 0.03)) worstStep = Math.max(worstStep, Math.abs(y - prev));
      }
      prev = y;
    }
    assert.ok(worstStep < 0.3, `no step in the waterline at z=${z} (largest ${worstStep.toFixed(2)} m in ${((xf - xa) / n).toFixed(2)} m)`);
  }
});

test('decks, sheer and bulkheads sit inside the hull', () => {
  const names = Object.keys(S.decks);
  for (let i = 1; i < names.length; i++) assert.ok(S.decks[names[i]] > S.decks[names[i - 1]], `${names[i]} is above ${names[i - 1]}`);
  close(sheer(S.sheer.lowAt), 0, 1e-12, 'sheer is zero at its lowest point');
  assert.equal(S.bulkheads.length, 15);
  for (const b of S.bulkheads) {
    assert.ok(b.x > 0 && b.x < S.lengthBP, `bulkhead ${b.id} is between the perpendiculars`);
    assert.ok(halfBreadth(b.x, S.draft) > 1, `bulkhead ${b.id} has hull around it at the waterline`);
  }
  for (let x = 0; x <= S.lengthBP; x += 5) assert.ok(hullTop(x) >= deckZ('C', x), `plating reaches C deck at x=${x}`);
});

test('forecastle, bridge deck and poop are where the plans put them', () => {
  const e = evidence.profileBreaks;
  assert.ok(PROFILE.bridgeStart > PROFILE.poopEnd && PROFILE.fcStart > PROFILE.bridgeEnd, 'both well decks have length');
  close(PROFILE.poopEnd, e.poopEnd, 1.0, 'forward end of the poop');
  close(PROFILE.bridgeEnd, e.bridgeEnd, 1.0, 'forward end of the bridge deck');
  close(PROFILE.fcStart, e.forecastleStart, 1.0, 'aft end of the forecastle');
});

test('the stern profile agrees with the profile drawing', () => {
  const e = evidence.sternProfile, st = S.stern;
  close(st.postTop, e.counterStart[1], 0.7, 'height where the counter leaves the sternpost');
  close(st.knuckle[0], e.knuckle[0], 0.6, 'knuckle, fore and aft');
  close(st.knuckle[1], e.knuckle[1], 0.6, 'knuckle, height');
  close(X_STERN, e.taffrail[0], 0.6, 'taffrail');
  // The decks end where the profile says: E and D at the sternpost, C near the knuckle.
  close(xAft(deckZ('E', 0)), 0, 1e-9, 'E deck ends at the sternpost');
  close(xAft(deckZ('D', 0)), 0, 1e-9, 'D deck ends at the sternpost');
  close(xAft(deckZ('C', -6)), st.knuckle[0], 1.0, 'C deck ends near the knuckle');
});

test('the shape agrees with the hull lines on the corrected 1911 deck plans', () => {
  // Each plan draws the hull dashed at that deck's floor, and solid somewhere
  // higher in that deck's space; the lines were traced on the plans once the
  // control marks had taken the distortion out of them. How they are read is
  // in tools/outline-evidence.mjs. Compared in metres, not as shapes.
  const lines = JSON.parse(readFileSync(new URL('../data/evidence/hull-lines.json', import.meta.url), 'utf8'));
  const points = linePoints(lines), m = lineMismatch(points);
  assert.ok(points.length > 400, `${points.length} stations`);
  for (const [name, d] of Object.entries(m.per)) {
    console.log(`  ${name} deck floor: rms ${d.rms.toFixed(2)} m, mean ${d.bias.toFixed(2)} m, worst ${d.worst.toFixed(2)} m at x=${d.worstX.toFixed(0)}`);
    // The hull is neither fuller nor finer than the plans overall. G deck's
    // floor is at the waterline, where the builders' waterplane figures rule:
    // they ask for a hull about 0.4 m fuller there than the G deck plan's
    // dashed line (its only source, and the least surely traced).
    assert.ok(d.rms < (name === 'G' ? 0.6 : 0.5), `${name} deck floor rms ${d.rms.toFixed(2)} m`);
    assert.ok(Math.abs(d.bias) < (name === 'G' ? 0.45 : 0.35), `${name} deck floor is ${d.bias.toFixed(2)} m out on average`);
    // Few stations where a floor is wider than its own plan's solid line or
    // narrower than the solid line on the plan below.
    assert.ok(d.broken <= 6, `${name} deck floor passes a solid line by more than 0.3 m at ${d.broken} stations`);
  }
  // What the solid line is: the hull between this deck's floor and the next
  // one's, not at either. Station by station it lies between the two dashed
  // lines, and how far up varies widely.
  const at = (rows, x) => { const v = rows.filter((r) => Math.abs(r[0] - x) <= 1).map((r) => r[1]).sort((a, b) => a - b); return v.length > 1 ? v[Math.floor(v.length / 2)] : null; };
  const up = [];
  for (const [lower, upper] of [['G', 'F'], ['F', 'E'], ['E', 'D'], ['D', 'C']]) {
    for (const x of [10, 15, 20, 25, 30, 215, 225, 235, 245]) {
      const a = at(lines[lower].dashed, x), s = at(lines[lower].solid, x), b = at(lines[upper].dashed, x);
      if (a !== null && s !== null && b !== null && b - a > 0.3) up.push((s - a) / (b - a));
    }
  }
  up.sort((p, q) => p - q);
  assert.ok(up.length >= 20, `${up.length} stations compared`);
  assert.ok(up[Math.floor(up.length * 0.1)] > -0.1 && up[Math.floor(up.length * 0.9)] < 1.15, 'the solid line lies between one floor and the next');
  assert.ok(up[Math.floor(up.length * 0.9)] - up[Math.floor(up.length * 0.1)] > 0.3, 'and at no fixed height between them');
});

test('the hull agrees with the lines and the ends marked by hand in the control-point tool', () => {
  // data/evidence/hull-marks.json (tools/hull-marks.mjs): each deck plan's
  // dashed line as marked, and the bow and stern as marked on the NARA profile.
  const marks = JSON.parse(readFileSync(new URL('../data/evidence/hull-marks.json', import.meta.url), 'utf8'));
  const points = markPoints(marks), m = markMismatch(points);
  assert.ok(points.length > 70, `${points.length} handles`);
  for (const [name, d] of Object.entries(m.per)) {
    console.log(`  ${name} deck floor: rms ${d.rms.toFixed(2)} m, mean ${d.bias.toFixed(2)} m, worst ${d.worst.toFixed(2)} m at x=${d.worstX.toFixed(0)}`);
    assert.ok(d.rms < 0.3, `${name} deck floor rms ${d.rms.toFixed(2)} m`);
    assert.ok(Math.abs(d.bias) < 0.15, `${name} deck floor is ${d.bias.toFixed(2)} m out on average`);
  }
  // The stem, the forefoot and the keel forward; the keel, sternpost and counter aft.
  const off = ([x, z], line) => Math.min(...line.slice(1).map((b, i) => {
    const a = line[i], l2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, u = l2 ? Math.min(1, Math.max(0, ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / l2)) : 0;
    return Math.hypot(x - a[0] - (b[0] - a[0]) * u, z - a[1] - (b[1] - a[1]) * u);
  }));
  const bow = [], stern = [];
  for (let z = 27; z >= 0; z -= 0.05) bow.push([xFwd(z), z]);
  bow.push([230, 0]);
  for (let x = 11; x >= 0; x -= 0.05) stern.push([x, keelZ(x)]);
  for (let z = keelZ(0); z <= 24; z += 0.02) stern.push([xAft(z), z]);
  // The straight stem is documented (its rake, and where it crosses the
  // perpendicular), and is drawn about 0.25 m further aft than that.
  for (const p of marks.profile.bow.outline) assert.ok(off(p, bow) < 0.3, `bow outline handle at ${p} is ${off(p, bow).toFixed(2)} m from the model's`);
  // (The two handles at the heel of the sternpost are the post's own foot, which the model does not have.)
  for (const p of marks.profile.stern.outline.filter(([x, z]) => !(x < 0.2 && z < 1.5))) assert.ok(off(p, stern) < 0.2, `stern outline handle at ${p} is ${off(p, stern).toFixed(2)} m from the model's`);
  // The decks lettered at each end.
  const name = { forecastle: 'B', poop: 'B', shelter: 'C', saloon: 'D', upper: 'E', middle: 'F', lower: 'G' };
  for (const end of ['bow', 'stern']) {
    for (const [deck, pts] of Object.entries(marks.profile[end].decks)) {
      if (!name[deck]) continue;
      for (const [x, z] of pts) close(deckZ(name[deck], x), z, 0.25, `${deck} deck at the ${end}, x ${x}`);
    }
  }
});

test('the hull agrees with the sections traced from Harland & Wolff\'s body plan', () => {
  // data/evidence/body-plan.json (tools/body-plan.mjs): the sections marked on
  // the body plan in the control-point tool, station by station from the keel
  // to the deck. This is the builders' own drawing of the shape, and the hull
  // is made to pass through it: the formula is fitted to it first
  // (tools/fit-hull.mjs) and what the formula leaves over is added back
  // (tools/fit-sections.mjs). A handle's miss is its distance from the
  // hull's section at that station.
  const plan = JSON.parse(readFileSync(new URL('../data/evidence/body-plan.json', import.meta.url), 'utf8'));
  const names = Object.keys(plan.stations);
  assert.ok(names.length >= 27, `${names.length} stations`);
  let n = 0, sum = 0;
  for (const name of names) {
    const { x, rows } = plan.stations[name], d = rows.map((r) => offSection(x, r));
    const rms = Math.sqrt(d.reduce((s, v) => s + v * v, 0) / d.length);
    assert.ok(rows.length >= 5, `station ${name} has ${rows.length} handles`);
    assert.ok(rms < 0.12, `station ${name} (x ${x} m): rms ${rms.toFixed(2)} m`);
    n += d.length; sum += d.reduce((s, v) => s + v * v, 0);
  }
  console.log(`  ${n} handles at ${names.length} stations: rms ${Math.sqrt(sum / n).toFixed(3)} m`);
  assert.ok(Math.sqrt(sum / n) < 0.07, `overall rms ${Math.sqrt(sum / n).toFixed(3)} m`);
  // The middle body has the midship coefficient the builders' block and
  // prismatic coefficients imply.
  const cm = hydrostatics().cm;
  assert.ok(Math.abs(cm - 0.970) < 0.004, `midship coefficient ${cm.toFixed(4)}`);
});

test('the stern flares into the counter as the body plan shows', () => {
  // Station 1 (the aft perpendicular) as marked by hand on the body plan: no
  // breadth at all up the sternpost, then opening out fast under the counter.
  // (An earlier reading by eye, evidence.sternSection, gave the post 1.4 to
  // 2.5 m of half-breadth below the counter: it had been taken off the line
  // of station 1 1/2, 5 m further forward, and is no longer used.)
  const plan = JSON.parse(readFileSync(new URL('../data/evidence/body-plan.json', import.meta.url), 'utf8'));
  for (const [z, y] of plan.stations['1'].rows) {
    const model = halfBreadth(0.01, z);
    console.log(`  at the sternpost, ${z} m up: ${model.toFixed(1)} m vs ${y} m`);
    if (z > S.stern.postTop + 0.3) close(model, y, 0.5, `half-breadth at the sternpost, ${z} m up`);
  }
  // And it is still a blade, not a wall, where the rudder hangs.
  assert.ok(halfBreadth(0.3, S.draft) < 0.6, 'the hull is fine at the sternpost on the waterline');
});

test('the decks meet the stern at the heights the profile shows', () => {
  for (const [name, z] of Object.entries(evidence.sternDecks)) close(deckZ(name, 2), z, 0.45, `${name} deck at the stern`);
});

test('the sheer agrees with the deck lines on the 1911 plates', () => {
  // Each line is compared as rise above its own lowest point. (The deck's own
  // rise: D deck and those below it rise more than the sheer alone.)
  for (const [deck, pts] of Object.entries(evidence.deckLines)) {
    const low = Math.min(...pts.map((p) => p[1])), name = deck === 'boat' ? deck : deck.toUpperCase();
    let worst = 0;
    for (const [x, z] of pts) worst = Math.max(worst, Math.abs(deckZ(name, x) - S.decks[name] - (z - low)));
    assert.ok(worst < 0.45, `${deck} deck sheer off by ${worst.toFixed(2)} m`);
  }
});

test('rudder, propellers and bossings fit the hull they hang on', () => {
  const A = S.appendages, ap = S.aperture;
  // Rudder: behind the sternpost, under the counter, clear of the keel line.
  for (const [x, z] of A.rudder.outline) {
    assert.ok(x < 0 && x > X_STERN, `rudder point x=${x} is aft of the sternpost`);
    assert.ok(z > 0 && z < S.stern.postTop, `rudder point z=${z} is under the counter`);
  }
  // Centre propeller turns inside the aperture.
  const c = A.centrePropeller, cr = c.diameter / 2;
  assert.ok(c.x > ap.x[0] && c.x < ap.x[1], 'centre propeller is in the aperture, fore and aft');
  for (let k = 0; k < 24; k++) {
    const z = c.z + cr * Math.sin((k / 24) * 2 * Math.PI);
    assert.ok(inAperture(c.x, z), `centre propeller tip at z=${z.toFixed(2)} is inside the aperture`);
  }
  // Wing propellers: clear of the hull plating and of the keel line.
  const w = A.wingPropellers, wr = w.diameter / 2;
  assert.ok(w.z - wr > 0, 'wing propeller tips are above the keel line');
  for (let k = 0; k < 48; k++) {
    const t = (k / 48) * 2 * Math.PI;
    const y = w.y + wr * Math.cos(t), z = w.z + wr * Math.sin(t);
    assert.ok(y > halfBreadth(w.x, z) + 0.15, `wing propeller tip (y=${y.toFixed(2)}, z=${z.toFixed(2)}) clears the plating`);
  }
  // Bossings: they stand proud of the plating at the propeller end, vanish into it forward.
  const b = A.bossing;
  assert.ok(outerHalfBreadth(b.to + 0.5, w.z) > halfBreadth(b.to + 0.5, w.z) + 1, 'bossing stands out at its after end');
  close(outerHalfBreadth(b.from, w.z), halfBreadth(b.from, w.z), 1e-9, 'bossing has faded into the hull at its forward end');
  assert.ok(halfBreadth(b.from - 9, w.z) > w.y, 'the hull is wider than the shaft offset where the bossing begins');
});

test('every number in the ship definition says where it came from', () => {
  const covered = (path) => PROVENANCE[path] || PROVENANCE[path.split('.')[0]] || PROVENANCE[path.replace(/\.[^.]+$/, '.*')];
  const walk = (obj, prefix) => {
    for (const [k, v] of Object.entries(obj)) {
      const path = prefix ? `${prefix}.${k}` : k;
      if (['name', 'seawater'].includes(path)) continue;
      if (v && typeof v === 'object' && !Array.isArray(v) && !covered(path)) walk(v, path);
      else assert.ok(covered(path), `no provenance for ${path}`);
    }
  };
  walk(S, '');
  for (const [, [tier]] of Object.entries(PROVENANCE)) assert.ok(['documented', 'inferred', 'invented'].includes(tier));
});
