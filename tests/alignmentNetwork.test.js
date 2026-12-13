import test from 'node:test';
import assert from 'node:assert/strict';
import { solve, metres, scan, mapping } from '../alignment/network.mjs';

const sheet = { plane: 'deck', x0: 0, x1: 100, yTop: 10, height: 200, pxPerM: 10, toScan: [1.1, 0.1, 10, -0.1, 1.1, 40] };
const plans = { A: sheet, B: sheet, C: sheet };
const observation = (deck, p, props = {}) => ({
  id: deck,
  deck,
  feature: 'stair',
  kind: 'point',
  weight: 1,
  tie: true,
  points: [scan(sheet, p)],
  ...props,
});

test('three sheets share a common position independent of entry order', () => {
  const list = [observation('A', [48, 1]), observation('B', [50, 2]), observation('C', [52, 3])];
  const a = solve(plans, list);
  const b = solve(plans, [...list].reverse());
  for (const o of list) {
    const at = (r) => mapping(sheet, r.fields[o.deck])(...metres(sheet, o.points[0]));
    assert.ok(Math.abs(at(a)[0] - 50) < 0.05);
    assert.ok(Math.abs(at(a)[1] - 2) < 0.05);
    assert.ok(Math.abs(at(a)[0] - at(b)[0]) < 1e-4);
  }
  assert.ok(Math.abs(a.consensus.stair.x - 50) < 0.05);
  assert.ok(Math.abs(a.consensus.stair.y - 2) < 0.05);
});

test('withheld observations measure prediction without changing the other sheets', () => {
  const list = [observation('A', [50, 0]), observation('B', [55, 0], { hold: true })];
  const r = solve(plans, list);
  assert.ok(Math.abs(r.errors.B - 5) < 1e-6);
  assert.equal(r.fields.A.every((x) => x === 0), true);
});

test('rectangles, straight lines, symmetry and centreline reduce their own residuals', () => {
  const data = [
    ['line', [[50, 1], [60, 1.5], [70, 1]], { center: true }],
    ['line', [[20, 3], [40, 5], [60, 5]], { straight: true }],
    ['line', [[50, 5], [50, -3]], { sym: true }],
    ['box', [[48, 4], [52, 3.5], [51.8, -3], [48, -3]], { rect: true }],
  ];
  for (const [kind, points, rule] of data) {
    const o = observation('A', [0, 0], { kind, points: points.map((p) => scan(sheet, p)), tie: false, ...rule });
    const fit = solve(plans, [o]);
    const raw = solve(plans, [{ ...o, hold: true }]);
    assert.ok(fit.errors.A < raw.errors.A, JSON.stringify(rule));
  }
});

test('a profile tie shares longitudinal position while preserving height', () => {
  const profile = { ...sheet, plane: 'profile' };
  const p = { A: sheet, B: profile };
  const a = observation('A', [48, -4]);
  const b = observation('B', [52, 8]);
  const fit = solve(p, [a, b]);
  const actual = mapping(profile, fit.fields.B)(52, 8);
  assert.ok(Math.abs(actual[0] - 50) < 0.05);
  assert.ok(Math.abs(actual[1] - 8) < 1e-3);
});

test('confirmed mirror circles constrain reflected centres and equal radii', () => {
  const circle = (id, c, r, pendingMirror = false) =>
    observation('A', c, {
      id,
      kind: 'circle',
      pair: 'pair',
      tie: false,
      pendingMirror,
      points: [c, [c[0] + r, c[1]]].map((p) => scan(sheet, p)),
    });
  const original = circle('port', [40, 5], 2);
  const copy = circle('starboard', [41, -6], 3, true);
  const pending = solve(plans, [original, copy]);
  assert.equal(pending.fields.A.every((v) => v === 0), true);
  copy.pendingMirror = false;
  const confirmed = solve(plans, [original, copy]);
  assert.ok(confirmed.errors.port < confirmed.before.port);
  assert.ok(Math.abs(confirmed.errors.port - confirmed.errors.starboard) < 1e-6);
  copy.hold = true;
  assert.equal(solve(plans, [original, copy]).fields.A.every((v) => v === 0), true);
});

test('smooth warp recovers global shift, scale and rotation without folding', () => {
  const p2 = { A: sheet, B: sheet };
  const anchors = [
    [10, 4],
    [10, -4],
    [50, 4],
    [50, -4],
    [90, 4],
    [90, -4],
  ];
  const obs = [];
  anchors.forEach(([x, y], i) => {
    obs.push(observation('A', [x, y], { id: `A${i}`, feature: `pt${i}`, anchor: { axis: 0, value: x } }));
    // Sheet B is shifted +2m in x, -1m in y, scaled 1.03x in x, rotated ~1.1 deg
    const bx = x * 1.03 + 0.02 * y + 2.0;
    const by = y - 0.02 * x - 1.0;
    obs.push(observation('B', [bx, by], { id: `B${i}`, feature: `pt${i}` }));
  });
  const fit = solve(p2, obs);
  assert.ok(fit.diagnostics.perSheet.B.rmsAfter < 0.05);
  assert.ok(fit.diagnostics.perSheet.B.minDetJ > 0.8);
  assert.equal(fit.diagnostics.summary.foldWarnings.length, 0);
});

test('robust IRLS isolates an original drawing error without corrupting the smooth warp or consensus', () => {
  const p4 = { A: sheet, B: sheet, C: sheet, D: sheet };
  const obs = [];
  // Three consistent stations across all 4 sheets
  for (const [f, x] of [['f1', 20], ['f2', 50], ['f3', 80]]) {
    for (const d of ['A', 'B', 'C', 'D']) {
      // Sheet D has a localized draughtsman error of +2.0m ONLY on f2
      const err = d === 'D' && f === 'f2' ? 2.0 : 0;
      obs.push(observation(d, [x + err, 0], { id: `${d}_${f}`, feature: f, anchor: d === 'A' ? { axis: 0, value: x } : undefined }));
    }
  }
  const fit = solve(p4, obs);
  // Consensus for f2 should stay close to true 50m (not pulled strongly toward 52m)
  assert.ok(Math.abs(fit.consensus.f2.x - 50) < 0.25, `consensus f2.x=${fit.consensus.f2.x}`);
  // Sheet D's bad observation must be flagged as an outlier
  assert.ok(fit.diagnostics.outliers.some((o) => o.id === 'D_f2' && o.residual > 1.0));
  // Sheet D stays smooth and fold-free
  assert.ok(fit.diagnostics.perSheet.D.minDetJ > 0.8);
});

test('tied boxes across decks and profile produce 3D consensus footprints', () => {
  const profile = { ...sheet, plane: 'profile' };
  const p3 = { A: sheet, B: sheet, P: profile };
  const boxA = [[40, 3], [46, 3], [46, -3], [40, -3]];
  const boxB = [[40.4, 3.1], [46.4, 3.1], [46.4, -2.9], [40.4, -2.9]];
  const boxP = [[40.2, 8], [46.2, 8], [46.2, 2], [40.2, 2]];
  const marks = [
    { id: 'A', deck: 'A', feature: 'No. 1 hatch', kind: 'box', tie: true, sym: true, weight: 1, points: boxA.map((p) => scan(sheet, p)) },
    { id: 'B', deck: 'B', feature: 'No. 1 hatch', kind: 'box', tie: true, sym: true, weight: 1, points: boxB.map((p) => scan(sheet, p)) },
    { id: 'P', deck: 'P', feature: 'No. 1 hatch', kind: 'box', tie: true, tieAxis: 'x', weight: 1, points: boxP.map((p) => scan(profile, p)) },
  ];
  const fit = solve(p3, marks);
  const c = fit.consensus['No. 1 hatch'];
  assert.ok(c);
  assert.ok(Math.abs(c.x[0] - 40.2) < 0.1);
  assert.ok(Math.abs(c.x[1] - 46.2) < 0.1);
  assert.ok(Math.abs(c.halfBreadth - 3.0) < 0.1);
  assert.equal(c.yCenter, 0);
  assert.equal(c.decks.length, 3);
});
