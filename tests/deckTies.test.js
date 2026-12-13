// The decks are lined up with each other on the features marked on all of
// them: a hatch or casing whose place was marked on the profile has its walls
// at that place on every deck's plan, and each plan is centred on the hatches
// and casings marked on it (planSolve.js, "Ties between the decks").
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tiedTargets } from '../src/ship/ties.js';
import { controlTargets } from '../src/ship/controls.js';
import { solvePlan, boxIn, cornersOf } from '../src/ship/planSolve.js';
import { SHIP } from '../src/ship/shipDef.js';
import { trunkBreadths } from '../tools/trunk-breadths.mjs';

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const profile = read('../data/controls/profile.json');
const DECKS = ['boat', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'orlop', 'lowerOrlop', 'tankTop'];
// (A box is read from its four corners, where they were placed by hand.)
const walls = (fit, m) => { const b = boxIn(fit, m); return [b.x0, b.x1]; };
const middle = (fit, m) => { const b = boxIn(fit, m); return (b.y0 + b.y1) / 2; };

test('only a whole deck plan is tied to the other decks', () => {
  for (const d of DECKS) assert.equal(controlTargets(d).tie, true, d);
  for (const d of ['profile', 'profileIII', 'section', 'bodyPlan', 'boilerPlan', 'boilerElev']) assert.ok(!controlTargets(d).tie, d);
});

test('every deck plan has each hatch and casing marked on the profile at the same place along the ship', () => {
  const seen = {};
  for (const d of DECKS) {
    const marks = read(`../data/controls/${d}.json`), targets = tiedTargets(d, profile), fit = solvePlan(targets, marks);
    assert.ok(fit.ties.on, d);
    for (const t of targets) {
      const m = marks[t.id];
      if (!t.tied || t.soft || !m || m.absent) continue;
      const w = walls(fit, m);
      // Left out of place on purpose: more than a metre out before it was tied.
      if (Math.max(Math.abs(w[0] - t.x[0]), Math.abs(w[1] - t.x[1])) > 0.9) continue;
      for (const k of [0, 1]) assert.ok(Math.abs(w[k] - t.x[k]) < 0.1, `${d}, ${t.id}: wall at ${w[k].toFixed(2)}, the profile has ${t.x[k].toFixed(2)}`);
      (seen[t.id] ??= []).push(w);
    }
  }
  const shared = Object.entries(seen).filter(([, on]) => on.length > 1);
  assert.ok(shared.length >= 8, `${shared.length} features are tied on more than one deck`);
  for (const [id, on] of shared) {
    for (const k of [0, 1]) {
      const xs = on.map((w) => w[k]);
      assert.ok(Math.max(...xs) - Math.min(...xs) < 0.12, `${id}: the decks have a wall ${(Math.max(...xs) - Math.min(...xs)).toFixed(2)} m apart`);
    }
  }
});

test('every deck plan is centred on the hatches and casings marked on it', () => {
  for (const d of DECKS) {
    const marks = read(`../data/controls/${d}.json`), targets = tiedTargets(d, profile), fit = solvePlan(targets, marks);
    for (const t of targets) {
      const m = marks[t.id];
      if (t.type !== 'rect' || t.measure || !m || m.absent || m.symmetric === false) continue;
      const mid = middle(fit, m);
      if (Math.abs(mid) > 0.5) continue; // one left out as drawn out of place
      assert.ok(Math.abs(mid) < 0.1, `${d}, ${t.id}: its middle is ${mid.toFixed(2)} m off the centre line`);
    }
  }
});

test('every point marked on a plan\'s centre line lands on the ship\'s centre line', () => {
  let n = 0;
  for (const d of DECKS) {
    const marks = read(`../data/controls/${d}.json`), cl = marks['centre line'];
    if (!cl?.img) continue;
    const fit = solvePlan(tiedTargets(d, profile), marks);
    for (const [x, y] of cl.img) { const [X, Y] = fit.map(x, y); assert.ok(Math.abs(Y) < 0.01, `${d}: the centre line point at ${X.toFixed(0)} m lands ${Y.toFixed(2)} m off centre`); n++; }
  }
  assert.ok(n > 40, `${n} centre line points checked`);
});

test('a feature said not to be symmetrical is not centred on', () => {
  const marks = read('../data/controls/E.json'), targets = tiedTargets('E', profile);
  // No. 6 hatch drawn 0.6 m further to port than it is, and said to be off centre.
  const [[x0, y0], [x1, y1]] = marks['No. 6 hatch'].img;
  const moved = { ...marks, 'No. 6 hatch': { ...marks['No. 6 hatch'], img: [[x0, y0 + 0.6], [x1, y1 + 0.6]], corners: undefined, symmetric: false } };
  const fit = solvePlan(targets, moved);
  assert.ok(middle(fit, moved['No. 6 hatch']) > 0.4, 'it stays off centre');
  assert.ok(Math.abs(middle(fit, marks['No. 5 hatch'])) < 0.1, 'and No. 5 hatch beside it stays centred');
  // Taken as symmetrical instead, the plan is centred on it there.
  const centred = { ...moved, 'No. 6 hatch': { ...moved['No. 6 hatch'], symmetric: undefined } };
  assert.ok(Math.abs(middle(solvePlan(targets, centred), centred['No. 6 hatch'])) < 0.1);
});

test('every deck plan has each hatch and upright casing at the model\'s place and size: every corner', () => {
  for (const d of DECKS) {
    const marks = read(`../data/controls/${d}.json`), targets = tiedTargets(d, profile), fit = solvePlan(targets, marks);
    for (const t of targets) {
      const m = marks[t.id];
      if (!t.sized || !t.tied || !m || m.absent) continue;
      const c = cornersOf(m).map((p) => fit.map(...p)), port = [c[0], c[1]], stbd = [c[2], c[3]]; // after port, forward port, after starboard, forward starboard
      // Every corner of the hatch as drawn, against the same corner of the model's box.
      for (const [X, Y] of port) assert.ok(Math.abs(Y - t.y) < 0.06, `${d}, ${t.id}: port wall at ${Y.toFixed(2)}, the model has ${t.y}`);
      for (const [X, Y] of stbd) assert.ok(Math.abs(Y + t.y) < 0.06, `${d}, ${t.id}: starboard wall at ${Y.toFixed(2)}, the model has ${-t.y}`);
      for (const [X] of c) assert.ok(Math.min(Math.abs(X - t.x[0]), Math.abs(X - t.x[1])) < 0.1, `${d}, ${t.id}: a corner at ${X.toFixed(2)} along, the model has ${t.x.join(' and ')}`);
    }
  }
});

// A box's corners put on the drawn ones one by one: [after port, forward port, after starboard, forward starboard].
const skewed = (m, by) => { const [[x0, y0], [x1, y1]] = m.img; return { ...m, corners: [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y], i) => [x + by[i][0], y + by[i][1]]) }; };
const BY = [[0.12, 0.1], [-0.08, -0.06], [-0.1, 0.07], [0.09, 0.14]];

test('a hatch whose four corners are marked where the paper has them comes out as the model\'s rectangle', () => {
  const marks = read('../data/controls/E.json'), targets = tiedTargets('E', profile), t = targets.find((q) => q.id === 'No. 6 hatch');
  const bent = { ...marks, 'No. 6 hatch': skewed(marks['No. 6 hatch'], BY) }, fit = solvePlan(targets, bent);
  const [aP, fP, aS, fS] = bent['No. 6 hatch'].corners.map((p) => fit.map(...p));
  for (const [name, [X, Y], wantX, wantY] of [['after port', aP, t.x[0], t.y], ['forward port', fP, t.x[1], t.y], ['after starboard', aS, t.x[0], -t.y], ['forward starboard', fS, t.x[1], -t.y]]) {
    assert.ok(Math.abs(X - wantX) < 0.03 && Math.abs(Y - wantY) < 0.03, `${name} corner at ${X.toFixed(2)}, ${Y.toFixed(2)}; the model has ${wantX}, ${wantY}`);
  }
  // And the hatch beside it, marked as before, is where it was.
  const [X, Y] = fit.map(...marks['No. 5 hatch'].img[0]), [X0, Y0] = solvePlan(targets, marks).map(...marks['No. 5 hatch'].img[0]);
  assert.ok(Math.abs(X - X0) < 0.03 && Math.abs(Y - Y0) < 0.03, 'No. 5 hatch has not moved');
});

test('a box of no known place or size, with its four corners marked, is squared up where it lies', () => {
  const id = 'uptake 2, after opening', marks = read('../data/controls/F.json'), targets = tiedTargets('F', profile);
  assert.ok(targets.find((q) => q.id === id).measure, 'only measured on this plan');
  const bent = { ...marks, [id]: skewed(marks[id], BY) }, fit = solvePlan(targets, bent);
  const [aP, fP, aS, fS] = bent[id].corners.map((p) => fit.map(...p));
  assert.ok(Math.abs(aP[0] - aS[0]) < 0.02 && Math.abs(fP[0] - fS[0]) < 0.02, `walls square to the centre line: ${(aP[0] - aS[0]).toFixed(3)}, ${(fP[0] - fS[0]).toFixed(3)}`);
  assert.ok(Math.abs(aP[1] - fP[1]) < 0.02 && Math.abs(aS[1] - fS[1]) < 0.02, `sides parallel to it: ${(aP[1] - fP[1]).toFixed(3)}, ${(aS[1] - fS[1]).toFixed(3)}`);
  assert.ok(Math.abs(aP[1] + aS[1]) < 0.08, `centred: ${(aP[1] + aS[1]).toFixed(3)}`);
  // It stays about where and as big as it was drawn: nothing says otherwise.
  const before = solvePlan(targets, marks), [[x0, y0], [x1]] = marks[id].img, was = [before.map(x0, y0), before.map(x1, y0)];
  assert.ok(Math.abs(aP[0] - was[0][0]) < 0.25 && Math.abs(fP[0] - was[1][0]) < 0.25 && Math.abs(aP[1] - was[0][1]) < 0.25, 'about where it was');
});

test('a point added along a box\'s edge is brought onto the straight edge, and nothing else about the box moves', () => {
  // (The opening with its corners as marked, and whatever points are on its edges already left off, so each is tried alone.)
  const id = 'engine casing', all = read('../data/controls/G.json'), marks = { ...all, [id]: { ...all[id], edges: undefined } }, targets = tiedTargets('G', profile), m = marks[id];
  const [aP, fP, aS, fS] = cornersOf(m), mid = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  // The port side drawn bowed 0.3 m outwards a third of the way along, and the
  // after wall torn 0.25 m aft halfway across: a point on each.
  const onSide = mid(aP, fP, 0.35), onWall = mid(aP, aS, 0.5);
  const bent = { ...marks, [id]: { ...m, edges: { ...(m.edges ?? {}), port: [...(m.edges?.port ?? []), [onSide[0], onSide[1] + 0.3]], after: [...(m.edges?.after ?? []), [onWall[0] - 0.25, onWall[1]]] } } };
  const fit = solvePlan(targets, bent), c = cornersOf(bent[id]).map((p) => fit.map(...p));
  const side = fit.map(...bent[id].edges.port.at(-1)), wall = fit.map(...bent[id].edges.after.at(-1));
  const u = (side[0] - c[0][0]) / (c[1][0] - c[0][0]);
  assert.ok(Math.abs(side[1] - (c[0][1] + (c[1][1] - c[0][1]) * u)) < 0.02, `the point on the port side is ${(side[1] - (c[0][1] + (c[1][1] - c[0][1]) * u)).toFixed(3)} m off the straight side`);
  const v = (wall[1] - c[0][1]) / (c[2][1] - c[0][1]);
  assert.ok(Math.abs(wall[0] - (c[0][0] + (c[2][0] - c[0][0]) * v)) < 0.02, `the point on the after wall is ${(wall[0] - (c[0][0] + (c[2][0] - c[0][0]) * v)).toFixed(3)} m off the straight wall`);
  // A tear can be more than a metre: the point is taken at its word however far out it is.
  for (const far of [1.05, -1.4]) {
    const torn = { ...marks, [id]: { ...m, edges: { starboard: [[mid(aS, fS, 0.1)[0], mid(aS, fS, 0.1)[1] + far]] } } };
    const f2 = solvePlan(targets, torn), k = cornersOf(torn[id]).map((p) => f2.map(...p)), p = f2.map(...torn[id].edges.starboard[0]);
    const w = (p[0] - k[2][0]) / (k[3][0] - k[2][0]), off = p[1] - (k[2][1] + (k[3][1] - k[2][1]) * w);
    assert.ok(Math.abs(off) < 0.02, `a point drawn ${far} m off the starboard side is left ${off.toFixed(3)} m off it`);
  }
  // Only square to the edge: moved along the side instead, the point changes nothing.
  const slid = { ...marks, [id]: { ...m, edges: { ...(m.edges ?? {}), port: [...(m.edges?.port ?? []), mid(aP, fP, 0.6)] } } };
  const plain = solvePlan(targets, marks), same = solvePlan(targets, slid);
  for (const p of [[90, 5], [95, -6], [100, 9]]) { const [a, b] = [plain.map(...p), same.map(...p)]; assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.03, `a point already on the straight side moves nothing (${Math.hypot(a[0] - b[0], a[1] - b[1]).toFixed(3)} m at ${p})`); }
  // The opening has no known place, so it settles wherever bends the plan least
  // with the new points on its edges: never further than those points were out.
  const was = cornersOf(m).map((p) => plain.map(...p));
  c.forEach((q, i) => assert.ok(Math.hypot(q[0] - was[i][0], q[1] - was[i][1]) < 0.3, `corner ${i} moved ${Math.hypot(q[0] - was[i][0], q[1] - was[i][1]).toFixed(3)} m`));
});

test('each hatch trunk is as wide as the median of what the deck plans draw', () => {
  const drawn = trunkBreadths();
  for (const id of ['No. 1', 'No. 2', 'No. 3', 'No. 5', 'No. 6']) {
    const h = SHIP.structures.hatches.find((q) => q.id === id), d = drawn[id];
    assert.ok(Object.keys(d.on).length >= 3, `${id} is marked on ${Object.keys(d.on).length} plans`);
    assert.ok(Math.abs(h.halfBreadth - d.median) < 0.011, `${id}: ${h.halfBreadth} in the model, median ${d.median.toFixed(3)} on the plans`);
  }
});

test('each casing, where it stands upright, is as wide as the median of what the deck plans draw', () => {
  const drawn = trunkBreadths();
  for (const [id, decks] of [['uptake 1', ['E', 'D', 'C']], ['uptake 2', ['E', 'D', 'C']], ['uptake 3', ['E', 'D', 'C']], ['engine casing', ['D']]]) {
    const c = SHIP.structures.casings.find((q) => q.id === id), d = drawn[id];
    assert.ok(Object.keys(d.on).length >= 4, `${id} is marked on ${Object.keys(d.on).length} plans`);
    for (const deck of decks) {
      const [[, , half]] = c.levels.find(([l]) => l === deck)[1];
      assert.ok(Math.abs(half - d.median) < 0.011, `${id} at ${deck} deck: ${half} in the model, median ${d.median.toFixed(3)} on the plans`);
    }
  }
});

test('every deck plan has each upright casing centred and at the model\'s breadth', () => {
  let n = 0;
  for (const d of DECKS) {
    const marks = read(`../data/controls/${d}.json`), targets = tiedTargets(d, profile), fit = solvePlan(targets, marks);
    for (const t of targets) {
      const m = marks[t.id];
      if (!t.sized || t.group === 'Hatches' || !m || m.absent) continue;
      const [[x0, y0], [x1, y1]] = m.img, side = (y) => (fit.map(x0, y)[1] + fit.map(x1, y)[1]) / 2;
      const p = Math.max(side(y0), side(y1)), s = Math.min(side(y0), side(y1));
      assert.ok(Math.abs(p - t.y) < 0.06 && Math.abs(s + t.y) < 0.06, `${d}, ${t.id}: sides at ${p.toFixed(2)} and ${s.toFixed(2)}, the model has ${t.y} either side`);
      n++;
    }
  }
  assert.ok(n >= 20, `${n} casings checked`);
});

test('a feature whose place is only the model\'s is not a tie along the ship', () => {
  // With nothing marked on the profile, no hatch or casing has a confirmed place: only bulkheads tie.
  const marks = read('../data/controls/E.json'), plain = controlTargets('E'), tied = tiedTargets('E', profile);
  const bulkheads = plain.filter((t) => t.type === 'line' && marks[t.id]?.img).length;
  assert.equal(solvePlan(plain, marks).ties.walls, bulkheads);
  assert.ok(solvePlan(tied, marks).ties.walls > bulkheads);
});
