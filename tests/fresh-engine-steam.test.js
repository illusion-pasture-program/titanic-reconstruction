// The great pipes of the main engines: engine/steam.mjs, page fresh/crew/props/engine-steam.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Ship} from '../fresh/ship/core.mjs';
import {entryOf, lineOf} from '../fresh/ship/networks.mjs';
import {portsOf} from '../fresh/ship/engine/cylinders.mjs';
import {AT, PLACES, R, own} from '../fresh/ship/engine/steam.mjs';
import {ORIGIN} from '../fresh/ship/engine/cylinders.mjs';
import {CYL, hand} from '../fresh/ship/main-engines.mjs';

const SIDES = [['port', 'port'], ['starboard', 'stbd']], far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const NAMES = [['engine-stop-valve'], ['engine-throttle'], ['engine-receiver-ip'], ['engine-receiver-lp', {low: 0}], ['engine-receiver-lp', {low: 1}], ['engine-exhaust']];
const props = new Map(await Promise.all([...new Set([...NAMES.map(n => n[0]), 'engine-cylinder'])].map(async n => [n, (await import(`../fresh/ship/props/${n}.mjs`)).default])));
const draw = (name, side, form, more = {}) => { const s = new Ship(); s.part({id: 'x', name: 'x', parent: null, material: 'store/iron-cast', region: 'machinery', evidence: 'x', status: 'sister', ship: 'Olympic'}, g => props.get(name).draw(g, {with: {side, form, ...more}})); return s; };

test('every pipe begins and ends on the flange that waits for it', () => {
  for (const [side, n] of SIDES) {
    const port = Object.fromEntries(portsOf(side).map(p => [p.id, p.at])), end = (id, last) => { const l = lineOf(`steam/${id}`).line; return last ? l.at(-1) : l[0]; }, J = id => entryOf(`steam/${id}`).joints;
    for (const [what, a, b] of [
      ['main steam on the separator', end(`main-${n}-K`, 1), J(`stop-separator-${n}`).in], ['stop valve and pipe', J(`stop-separator-${n}`).out, end(`er-${n}`)], ['pipe and throttle', end(`er-${n}`, 1), J(`throttle-${n}`).in], ['throttle and HP cylinder', J(`throttle-${n}`).out, port.steam],
      ['HP and receiver', port['hp-out'], end(`receiver-${n}-ip`)], ['receiver and IP', port['ip-in'], end(`receiver-${n}-ip`, 1)], ['forward LP and exhaust', port['lp1-out'], end(`exhaust-${n}-fwd`)], ['after LP and exhaust', port['lp2-out'], end(`exhaust-${n}-lp2`)],
      ...['', '-lower'].flatMap((k, i) => { const u = ['upper', 'lower'][i]; return [[`IP ${u}`, port[`ip-out-${u}`], end(`receiver-${n}-take${k}`)], [`after LP ${u}`, port[`lp2-in-${u}`], end(`receiver-${n}-lp${k}`)], [`forward LP ${u}`, port[`lp1-in-${u}`], end(`receiver-${n}-lp${k}`, 1)]]; }),
      ...['aft', 'fwd'].map(k => [`pot ${k}`, J(`receiver-pot-${n}-${k}`).out, end(`drain-${n}-receiver-${k}`)]), ['drain of the separator', J(`stop-separator-${n}`).drain, end(`drain-${n}-separator`)]]) assert.ok(far(a, b) < .012, `${side}, ${what}: ${(far(a, b) * 1e3).toFixed(0)} mm apart`);
  }
});

test('both sides are drawn, whole, within their budgets, and near and far have the outline of the plain form', () => {
  for (const [name, more] of NAMES) for (const [side] of SIDES) {
    const d = props.get(name), box = s => { const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; for (let i = 0; i < s.pos.length; i++) { assert.ok(Number.isFinite(s.pos[i]), `${name}: a point is not a number`); lo[i % 3] = Math.min(lo[i % 3], s.pos[i]); hi[i % 3] = Math.max(hi[i % 3], s.pos[i]); } return [...lo, ...hi]; };
    const forms = Object.fromEntries(['plain', 'near', 'far'].map(f => [f, draw(name, side, f, more)])), b = Object.fromEntries(Object.entries(forms).map(([f, s]) => [f, box(s)]));
    for (const [f, s] of Object.entries(forms)) assert.ok(s.idx.length / 3 <= (d.forms[f]?.budget ?? d.budget), `${name} ${f}: ${s.idx.length / 3} triangles`);
    // Along the engine the bands of the stop valve and throttle go farther in the near form only.
    for (const f of ['near', 'far']) b.plain.forEach((v, k) => { if (!(name === 'engine-stop-valve' && k === 0)) assert.ok(Math.abs(v - b[f][k]) < .11, `${name} ${side}: ${f} differs by ${(v - b[f][k]).toFixed(2)} at side ${k}`); });
  }
});

test('the two sides are mirrored', () => {
  for (const [name, more] of NAMES) { const [a, b] = SIDES.map(([side]) => draw(name, side, 'plain', more)); assert.equal(a.pos.length, b.pos.length); let worst = 0; for (let i = 0; i < a.pos.length; i += 3) worst = Math.max(worst, Math.abs(a.pos[i] - b.pos[i]), Math.abs(a.pos[i + 1] + b.pos[i + 1]), Math.abs(a.pos[i + 2] - b.pos[i + 2])); assert.ok(worst < .012, `${name}: ${worst}`); assert.equal(hand('starboard'), -1); }
});

test('sizes and places measured on the drawings of The Shipbuilder', () => {
  for (const [side, n] of SIDES) {
    const er = lineOf(`steam/er-${n}`).line, ex = lineOf(`steam/exhaust-${n}-fwd`).line, lp = lineOf(`steam/receiver-${n}-lp`).line;
    assert.ok(er.every(p => Math.abs(p[2] - 10.50) < .03), 'main steam lies level at z 10.50'); assert.ok(Math.abs(er.at(-1)[0] - 93.55) < .03, 'flange before the throttle x 93.55');
    assert.ok(ex.every(p => Math.abs(p[2] - 11.46) < .03), 'exhaust z 11.46'); const w = Math.max(...lp.map(p => own(side, p)[1])); assert.ok(Math.abs(w - 2.15) < .02, `receiver ${w.toFixed(2)} outboard`);
    const aft = lineOf(`steam/exhaust-${n}-aft`).line, i = aft.findIndex(p => p[0] < AT.slant), t = (aft[i - 1][0] - AT.slant) / (aft[i - 1][0] - aft[i][0]), z = aft[i - 1][2] + (aft[i][2] - aft[i - 1][2]) * t; assert.ok(Math.abs(z - 11.03) < .08, `slanting flange z ${z.toFixed(2)}, drawn 11.03`);
    assert.ok(PLACES['engine-stop-valve'](side)[2] === 7.56);
  }
  // The text has the discs about 2 ft 6 in larger than the pipe, .38 on each side; the gallery above leaves room for .30.
  assert.ok(R.disc - R.ex > .30 && R.disc2 - R.wide > .35, 'discs');
});

// ship/systems.mjs lets an elbow turn tighter than its width if it is a casting: then it has a
// flange at either end, as drawn, not only by name.
test('every cast elbow has a flange at both its ends', () => {
  for (const [side, n] of SIDES) for (const [run, name, more] of [[`receiver-${n}-lp`, 'engine-receiver-lp', {low: 0}], [`receiver-${n}-lp-lower`, 'engine-receiver-lp', {low: 1}], [`exhaust-${n}-fwd`, 'engine-exhaust', {}]]) {
    const e = entryOf(`steam/${run}`), {line, along} = lineOf(`steam/${run}`), s = draw(name, side, 'near', more), o = PLACES[name](side, more.low), h = hand(side), V = [], put = (m, [x, y, z]) => { for (let i = 0; i < m.pos.length; i += 3) V.push([m.pos[i] + x, h * m.pos[i + 1] + y, m.pos[i + 2] + z]); };
    // Where a pipe meets a cylinder the maker of the cylinder draws both flanges, engine/cylinders.mjs `port`.
    put(s, o); for (const cyl of [0, 3]) put(draw('engine-cylinder', side, 'near', {cyl}), [CYL[cyl].u, 0, ORIGIN]);
    // The rim of a flange: points 40 mm and more outside the pipe all round it, in one plane across the pipe.
    const flange = q => { const i = Math.max(1, along.findIndex(v => v >= q - 1e-6)), t = (q - along[i - 1]) / (along[i] - along[i - 1]), a = own(side, line[i - 1]), b = own(side, line[i]), l = far(a, b), d = b.map((v, k) => (v - a[k]) / l), p = a.map((v, k) => v + (b[k] - v) * t), on = new Set(); for (const v of V) { const w = v.map((c, k) => c - p[k]), z = w.reduce((m, c, k) => m + c * d[k], 0), r = Math.sqrt(Math.max(0, w.reduce((m, c) => m + c * c, 0) - z * z)); if (Math.abs(z) < .07 && r > e.size / 2 + .04 && r < e.size / 2 + .3) on.add(Math.floor((Math.atan2(w[2], w[0] * d[1] - w[1] * d[0]) + Math.PI) / (Math.PI / 4))); } return on.size >= 8; };
    for (const {corner} of e.cast) { // the arc of this corner, and the straight sleeve of up to .30 that is cast with it
      const near = along.filter((_, i) => far(line[i], e.path[corner]) < e.bend * 1.02), a = near[0], b = near.at(-1), look = (from, way) => Array.from({length: 40}, (_, k) => from + way * k * .02).filter(q => q >= 0 && q <= along.at(-1)).some(flange);
      assert.ok(look(a, -1), `${run}, corner ${corner}: no flange before it`); assert.ok(look(b, 1), `${run}, corner ${corner}: no flange behind it`); assert.ok(!flange((a + b) / 2), `${run}, corner ${corner}: the eye of this test sees a flange in the middle of the elbow`);
    }
  }
});

test('what the drawing leaves to a guess is said', () => {
  for (const d of props.values()) { assert.match(d.note, /inferred/); assert.equal(d.status, 'sister'); assert.equal(d.ship, 'Olympic'); } assert.match(readFileSync(new URL('../fresh/crew/props/engine-steam.md', import.meta.url), 'utf8'), /[Ii]nferred/);
});
