// The eleven winches of the open decks: fresh/ship/winches.mjs, props/winch-*.mjs.
// Measured on the ship as it is put together, with the winches as they stand by default.
import test from 'node:test';
import assert from 'node:assert/strict';
delete process.env.FRESH_WINCHES;
const {Ship} = await import('../fresh/ship/core.mjs'), {assemble} = await import('../fresh/ship/modules.mjs'), {SETTINGS, loadProps} = await import('../fresh/ship/props.mjs'), {check} = await import('../fresh/ship/works-check.mjs');
const {WINCHES, ROVE, landing, inShip, half} = await import('../fresh/ship/winch-places.mjs'), {floor} = await import('../fresh/ship/winches.mjs'), {falls} = await import('../fresh/ship/masts.mjs'), {plan} = await import('../fresh/ship/plan.mjs'), {AXIS, onDrum} = await import('../fresh/ship/props/winch-steam.mjs');
const NAMES = ['winch-cargo', 'winch-boat', 'winch-steam'], TAU = 2 * Math.PI, FEET = 100 * .3048 / 60; // Shipbuilder 1911, p0314: 100 feet a minute

const ship = new Ship(); await assemble(ship, {only: ['hull', 'front', 'upper']});
const corners = (s, p) => { const out = []; for (let i = p.from; i < p.to; i++) { const v = s.idx[i] * 3; out.push([s.pos[v], s.pos[v + 1], s.pos[v + 2]]); } return out; };
const forms = new Map(), known = ship.placed.filter(o => ship.kinds.byId.get('kind/' + o.kind)), ours = known.filter(o => /^prop\/winch-/.test(o.kind)), carried = o => {
  if (!forms.has(o.kind)) forms.set(o.kind, corners(ship.kinds, ship.kinds.byId.get('kind/' + o.kind)));
  const c = Math.cos(o.turn), s = Math.sin(o.turn), e = o.scale ?? [1, 1, 1]; return forms.get(o.kind).map(([x, y, z]) => [o.p[0] + x * e[0] * c - y * e[1] * s, o.p[1] + x * e[0] * s + y * e[1] * c, o.p[2] + z * e[2]]);
};
const boxOf = p => [0, 1, 2].map(k => { let a = 1e9, b = -1e9; for (const q of p) { if (q[k] < a) a = q[k]; if (q[k] > b) b = q[k]; } return [a, b]; }), meet = (A, B, m = 0) => A.every(([a, b], k) => a - m < B[k][1] && b + m > B[k][0]);

test('four electric of 3 tons, four electric for the boats, three of steam, and no old symbol left', () => {
  for (const [n, k] of [['winch-cargo', 4], ['winch-boat', 4], ['winch-steam', 3]]) assert.equal(ours.filter(o => o.kind.startsWith('prop/' + n)).length, k, n);
  assert.deepEqual(ship.placed.filter(o => /^(winch|boatWinch)$/.test(o.kind)).map(o => o.kind), []);
  const drawn = [...plan.cargo.gear.filter(c => c.kind === 'winch'), ...plan.promDeck.items.filter(i => i.kind === 'boatWinch')]; assert.equal(drawn.length, WINCHES.length);
  for (const c of drawn) assert.ok(WINCHES.some(w => Math.hypot(w.x - c.x, w.y - c.y) < .101), `plan ${c.x} ${c.y}`);
});

for (const name of NAMES) test(`${name}: what is drawn moves by its own teeth and rods, touches where it should and nowhere else`, async () => {
  SETTINGS.mesh = true; const props = await loadProps({only: [name]}), sets = name === 'winch-steam' ? [{rope: 1, leave: 100}, {rope: -1, leave: 100}] : [{hand: 1}, {hand: -1}];
  for (const w of sets) {
    const got = props.make(new Ship(), name, {with: {form: 'near', ...w}}); assert.ok(!got.error, got.error?.stack); const def = props.found.get(name).def, W = typeof def.works === 'function' && !def.works.pose ? def.works({form: 'near', ...w}) : def.works, facts = check(W, {mesh: got.mesh});
    assert.ok(facts.length > 20); assert.deepEqual(facts.filter(f => !f.ok).map(f => `${JSON.stringify(w)} ${f.what}: ${f.says}`), []);
    // The rope comes in as fast as the drum turns under it, 100 feet a minute at full speed.
    const {main} = W.drives, a = W.at(main.from), b = W.at(main.to), drum = name === 'winch-steam' ? 'main' : 'drums', waist = name === 'winch-steam' ? .22 : name === 'winch-boat' ? .205 : .29, turned = Math.abs(b[drum] - a[drum]), came = Math.abs(b.load - a.load);
    assert.ok(Math.abs(came - turned * waist) < 1e-3, `${came.toFixed(3)} m of rope for ${(turned * waist).toFixed(3)} m round the drum`); assert.ok(Math.abs(came / main.secs - FEET) < .01, `${(came / main.secs).toFixed(3)} m/s`);
  }
  SETTINGS.mesh = false;
});

test('near up to 60,000 triangles, plain under 17,500, far about 1,500; the steam winch, with two wheels and two engines, 2,500', async () => {
  const props = await loadProps({only: NAMES}); for (const n of NAMES) { const count = form => { const got = props.make(new Ship(), n, {with: {form}}); assert.ok(!got.error, got.error?.stack); return got.triangles ?? got.mesh?.idx.length / 3; }; SETTINGS.mesh = true; const [a, b, c] = ['near', 'plain', 'far'].map(count); SETTINGS.mesh = false; console.log(`${n}: near ${a}, plain ${b}, far ${c}`); assert.ok(a <= 60000 && a > 40000, `near ${a}`); assert.ok(b < 17500, `plain ${b}`); assert.ok(c <= (n === 'winch-steam' ? 2500 : 1600), `far ${c}`); }
});

test('each stands on its deck, not over it and not sunk in it', () => {
  for (const w of WINCHES) {
    // It stands level on the higher end of its bed; under the lower end lies a seating.
    const o = ours.find(o => Math.hypot(o.p[0] - w.x, o.p[1] - w.y) < .01), z = boxOf(carried(o))[2][0], e = [-1, 1].map(s => w.z ?? floor(w.d, w.x + s * half(w))); assert.ok(Math.abs(z - Math.max(...e)) < .012, `${w.id}: ${(z - Math.max(...e)).toFixed(3)}`); assert.ok(z - Math.min(...e) < .15, `${w.id}: seating ${(z - Math.min(...e)).toFixed(3)} high`);
  }
});

test('nothing stands in a winch', () => {
  // Every edge of what stands near against every face of the winch, and the other way round.
  const through = (a, b, [p, q, r]) => { const d = [0, 1, 2].map(k => b[k] - a[k]), e1 = [0, 1, 2].map(k => q[k] - p[k]), e2 = [0, 1, 2].map(k => r[k] - p[k]), x = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], h = x(d, e2), det = dot(e1, h); if (Math.abs(det) < 1e-12) return false; const s = [0, 1, 2].map(k => a[k] - p[k]), u = dot(s, h) / det; if (u < 0 || u > 1) return false; const w = x(s, e1), v = dot(d, w) / det; if (v < 0 || u + v > 1) return false; const t = dot(e2, w) / det; return t > .001 && t < .999; };
  const tris = p => { const out = []; for (let i = 0; i < p.length; i += 3) { const t = [p[i], p[i + 1], p[i + 2]]; out.push({t, b: boxOf(t)}); } return out; }, bad = new Set();
  // Only triangles within reach of a winch are taken out: the ship has millions.
  const close = (x, y) => WINCHES.some(w => Math.abs(w.x - x) < 2.5 && Math.abs(w.y - y) < 2.5), some = p => { const out = [], P = ship.pos, I = ship.idx; for (let i = p.from; i < p.to; i += 3) { const v = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], x0 = Math.min(P[v[0]], P[v[1]], P[v[2]]), x1 = Math.max(P[v[0]], P[v[1]], P[v[2]]), y0 = Math.min(P[v[0] + 1], P[v[1] + 1], P[v[2] + 1]), y1 = Math.max(P[v[0] + 1], P[v[1] + 1], P[v[2] + 1]); if (x1 - x0 > 5 || y1 - y0 > 5 || close(x0, y0) || close(x1, y1)) for (const k of v) out.push([P[k], P[k + 1], P[k + 2]]); } return out; };
  const parts = ship.parts.filter(p => p.to > p.from).map(p => ({id: p.id, get: () => some(p)})).concat(known.filter(o => WINCHES.some(w => Math.hypot(w.x - o.p[0], w.y - o.p[1]) < 14)).map(o => ({id: `${o.kind} at ${o.p.map(v => v.toFixed(2)).join(' ')}`, o, get: () => carried(o)})));
  const own = ours.map(o => { const p = carried(o), b = boxOf(p); return {o, b: [b[0], b[1], [b[2][0] + .03, b[2][1]]], t: tris(p)}; });
  for (const q of parts) { const p = q.get(); for (const w of own) { if (q.o === w.o) continue; const near = tris(p).filter(t => meet(t.b, w.b)); if (!near.length) continue; const mine = w.t.filter(m => m.b[2][1] > w.b[2][0]);
    for (const n of near) for (const m of mine) { if (!meet(n.b, m.b)) continue; for (let i = 0; i < 3; i++) if (through(n.t[i], n.t[(i + 1) % 3], m.t) || through(m.t[i], m.t[(i + 1) % 3], n.t)) { const at = n.t[i]; if (at[2] < w.b[2][0] && n.b[2][1] < w.b[2][0] + .02) continue; bad.add(`${q.id} through ${w.o.kind} at ${w.o.p.map(v => v.toFixed(1)).join(' ')}`); } } } }
  // The two derrick wires come on to their drums, and their ends lie beside the bed.
  assert.deepEqual([...bad].filter(t => !/^upper\/(fore-rigging|winches|derrick)/.test(t)), []);
});

test('the wires of the stowed derrick meet their drums at the rim, square to the radius', () => {
  const from = falls(); for (const [id, r] of Object.entries(ROVE)) {
    const w = WINCHES.find(w => w.id === id), l = landing(id, from[r.what], floor), d = onDrum(r.side, 0), mid = inShip(w, [AXIS[0], d.y, AXIS[1]], floor), arm = l.at.map((v, k) => v - mid[k]), run = from[r.what].map((v, k) => v - l.at[k]), c = Math.cos(w.turn), s = Math.sin(w.turn), flat = v => [v[0] * c + v[1] * s, v[2]], [a, b] = [flat(arm), flat(run)];
    assert.ok(Math.abs(Math.hypot(...a) - d.r) < 1e-6); assert.ok(Math.abs(a[0] * b[0] + a[1] * b[1]) / Math.hypot(...a) / Math.hypot(...b) < 1e-6, `${id}: not a tangent`);
    // Fleet: how far the wire stands aside of a line square to the shaft.
    const aside = Math.abs(-run[0] * s + run[1] * c) / Math.hypot(...run); console.log(`${id}: ${(Math.asin(aside) * 360 / TAU).toFixed(1)} degrees aside`);
    // The wire itself is there: a point of the rigging within 2 cm of the landing.
    let best = 9; for (const p of ship.parts.filter(p => /rigging|derrick|mast/.test(p.id) && p.to > p.from)) for (const q of corners(ship, p)) best = Math.min(best, Math.hypot(...q.map((v, k) => v - l.at[k]))); assert.ok(best < .02, `${id}: nearest wire ${best.toFixed(3)}`);
  }
});
