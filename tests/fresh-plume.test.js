// Smoke and steam: fresh/app/smoke.ts and the list in fresh/app/steam-places.ts.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {COAL, DAY, FIRES, GAS, NIGHT, fires, firing, funnelGas, gone, line, risen, smokes, sources, steamOf, width} from '../fresh/app/smoke.ts';
import {DECK, ENGINES, LEAN, PLACES, RIMS, ROAR, STOKEHOLDS} from '../fresh/app/steam-places.ts';
import {KNOT, way} from '../fresh/app/way.ts';
import {funnelOf} from '../fresh/ship/props/_funnel.mjs';
import {PIPE} from '../fresh/ship/props/funnel-gear.mjs';
import {CHEST, CYL, frame} from '../fresh/ship/main-engines.mjs';
import {VALVE_W, Z} from '../fresh/ship/engine/cylinders.mjs';
import {lineOf} from '../fresh/ship/networks.mjs';
import {FLOORS, plan} from '../fresh/ship/plan.mjs';

const UP = [0, 0, 1], EYE = [180, -190, 14], sea = (t, ordered = 22.25) => ({t, night: false, ordered}), dark = t => ({t, night: true, ordered: 0});
const state = c => JSON.stringify(sources(c, EYE).map(s => [s.id, line(s, c, UP), [0, 1, 7, 40].map(a => s.puff(c.t - a))]));
const near = (a, b, share, what) => assert.ok(Math.abs(a / b - 1) <= share, `${what}: ${a} against ${b}`);
const at = (list, t) => { const i = list.findIndex(q => q[0] >= t); if (i < 1) return list.at(i)[1]; const [a, p] = list[i - 1], [b, q] = list[i]; return p + (q - p) * (t - a) / (b - a); };

test('the same second gives the same smoke, whatever was asked before', () => {
  for (const c of [sea(500), dark(-20), dark(600), dark(6000)]) {
    const once = state(c); for (const t of [c.t + 900, c.t - 3, 12000, 0]) state({...c, t}); assert.equal(state(c), once);
  }
});

test('nothing jumps from one picture to the next', () => {
  for (const c of [sea(500), dark(77.98), dark(1199.98), dark(2699.98)]) for (const s of smokes(c)) {
    const a = line(s, c, UP), b = line(s, {...c, t: c.t + 1 / 24}, UP);
    a.forEach((k, i) => { const d = Math.hypot(...k.at.map((v, j) => v - b[i].at[j])); assert.ok(d < 1.2 + k.age * .01, `${s.id} at ${c.t}, ${k.age} s old: ${d} m`); });
    for (let t = c.t; t < c.t + 100; t += 1 / 24) assert.ok(Math.abs(s.puff(t + 1 / 24) - s.puff(t)) < .06, `${s.id} thickness at ${t}`);
  }
});

test('the coal and the gas are hers', () => {
  near(COAL * 86400 / 1016, 620, 1e-6, 'long tons a day'); assert.equal(Object.values(FIRES).reduce((n, f) => n + f.boilers, 0), 24);
  const V = COAL * GAS * 9 / 24 / (353 / 573), A = Math.PI * 6.15 * 4.4 / 4; near(funnelGas(1).w, V / A, .01, 'speed at the mouth of funnel 1');
});

test('the smoke bends and rises as Briggs has it', () => {
  // Bent over and light: rise = (3 F x^2 / (2 b^2 U^3))^(1/3), b = .6, once clear of the mouth and before warm air holds it.
  const free = {...DAY, still: 0, stir: 0}, U = 22.25 * KNOT, g = funnelGas(1);
  for (const x of [300, 600, 1200]) near(risen(g, x / U, U, free)[1], (3 * g.F * x * x / (2 * .36 * U ** 3)) ** (1 / 3), .1, `rise ${x} m aft`);
  // In a calm: 5 F^(1/4) s^(-3/8) at last.
  const s = 9.81 / NIGHT.warm * NIGHT.still, n = funnelGas(1, .3, NIGHT); near(risen(n, 600, 0, NIGHT)[1], 5 * n.F ** .25 * s ** -.375, .15, 'final height in a calm');
  // Half its width is .6 of its rise when bent over.
  const [j, l] = risen(g, 40, U, free); near(width(g, 40, U, free, U), .6 * Math.cbrt(j ** 3 + l ** 3), .1, 'width');
});

test('under way it lies aft over the wake, at rest it stands straight up', () => {
  const s = smokes(sea(3000))[0], K = line(s, sea(3000), UP), far = K.at(-1);
  near(s.at[0] - far.at[0], s.life * 22.25 * KNOT, .02, 'trail'); near(K[1].speed, funnelGas(1).w, .15, 'speed over the mouth');
  // The wind draws it out thin at first; from then on it only widens.
  K.forEach((k, i) => { if (i > 1 && k.age < 60) assert.ok(k.at[2] >= K[i - 1].at[2] - 1e-6); if (k.age > 2) assert.ok(k.R >= K[i - 1].R, `${k.R} m at ${k.age} s`); });
  const c = dark(2000), t = smokes(c)[1], still = line(t, c, UP); for (const k of still) if (k.age < 120) assert.ok(Math.abs(k.at[0] - t.at[0]) < 6, `${k.at[0] - t.at[0]} m off, ${k.age} s old`);
});

test('no black smoke from the fourth funnel', () => {
  for (const c of [sea(100), sea(777), dark(-60), dark(300), dark(3000)]) {
    const [a, b, , d] = smokes(c), thick = (s, i) => { const k = line(s, c, UP)[i]; return k.thick * 2 * k.R * Math.max(...Array.from({length: 100}, (_, j) => s.puff(c.t - j))); };
    for (const i of [1, 6, 12]) assert.ok(thick(d, i) < .1, `${thick(d, i)} of the light is hidden`); assert.ok(d.hides < .1 * Math.min(a.hides, b.hides)); assert.ok(Math.min(...d.colour) > .6);
  }
});

test('the smoke of the working funnels is uneven, thin and never a wall', () => {
  for (const s of smokes(sea(0)).slice(0, 3)) {
    const seen = Array.from({length: 600}, (_, t) => { const k = line(s, sea(t), UP)[5]; return 1 - Math.exp(-k.thick * 2 * k.R * s.puff(t - k.age)); }), mean = seen.reduce((a, b) => a + b) / 600;
    assert.ok(mean > .08 && mean < .6, `${s.id} hides ${mean}`); assert.ok(Math.max(...seen) < .85); assert.ok(Math.max(...seen) > 1.6 * Math.min(...seen));
  }
  for (const n of [1, 2, 3]) { let sum = 0; for (let t = 0; t < 9500; t++) sum += firing(n, t); near(sum / 9500, 1, .25, 'mean of the firing at funnel ' + n); }
});

test('three funnels are seen to work over any ten seconds', () => {
  const [a, b, d] = smokes(sea(0)), thick = (s, t) => { let sum = 0; for (let i = 0; i < 10; i++) { const k = line(s, sea(t + i), UP)[5]; sum += 1 - Math.exp(-k.thick * 2 * k.R * s.puff(t + i - k.age)); } return sum / 10; };
  let least = 1; for (let t = 0; t < 2000; t += 10) least = Math.min(least, ...[a, b, d].map(s => thick(s, t))); assert.ok(least > .08, `${least}`);
});

test('the trail runs down to the horizon', () => {
  const eye = [235, -60, 70]; for (const s of smokes(sea(300)).slice(0, 3)) { const k = line(s, sea(300), UP).at(-1), far = eye[0] - k.at[0]; assert.ok(far > 20000); assert.ok((k.at[2] - eye[2]) / far < k.R / far, 'its lower side has reached the horizon'); assert.ok(1 - Math.exp(-k.thick * 2 * k.R) < .05, 'and it is thin there'); }
});

test('no steam at the pipes in steady steaming: no photograph shows any', () => assert.ok(sources(sea(100), EYE).every(s => s.kind === 0)));

test('the times of the night', () => {
  const blows = t => at(ROAR, t);
  assert.equal(blows(60), 0); assert.ok(blows(110) > .5, 'as the engines stop'); for (const t of [300, 1500, 2700]) assert.equal(blows(t), 1);
  assert.ok(blows(3000) < .6, 'abated after the first calls'); assert.ok(blows(4800) === 0, 'quiet');
  const names = t => sources(dark(t), EYE).map(s => s.id); assert.ok(!names(30).includes('roar')); assert.ok(names(1500).includes('roar')); assert.ok(!names(5200).includes('roar'));
  // Fires: forward first, and nothing smokes once its rooms are lost.
  const out = n => { let t = 0; while (fires(n, t) > 0) t += 10; return t; }; assert.ok(out(1) < out(2) && out(2) < out(3) && out(3) <= 9480);
  for (const n of [1, 2, 3]) { assert.equal(fires(n, -5), 1); for (let t = 0; t < 9600; t += 20) assert.ok(fires(n, t + 20) <= fires(n, t) + 1e-9); }
  assert.ok(!names(8500).includes('funnel-1')); assert.equal(way(1000, 1000).knots, 0);
});

test('steam vanishes, sooner by day and sooner still in a warm room', () => {
  assert.ok(gone(NIGHT) > 2 * gone(DAY)); const life = (id, c) => steamOf([...DECK, ...PLACES].find(p => p.id === id), c).life;
  assert.ok(life('wisp-2', sea(100)) < 12); 
  // The roar: its last drop is gone before its line ends, so it is never cut off.
  const c = dark(1500), r = steamOf(PLACES.find(p => p.id === 'roar'), c), k = line(r, c, UP).at(-1); assert.ok(353 / NIGHT.warm * Math.PI * k.R ** 2 * k.speed / 3.5 > 1.1 * gone(NIGHT));
  for (const p of ENGINES) assert.ok(life(p.id, sea(100)) < 6, `${p.id} ${life(p.id, sea(100))}`);
});

test('the places are where the ship has them', () => {
  for (const n of [1, 2, 3, 4]) { const F = funnelOf(n); F.rim.forEach((v, i) => assert.ok(Math.abs(v - RIMS[n][i]) < .02, `rim ${n}: ${F.rim} against ${RIMS[n]}`)); assert.ok(Math.abs(Math.tan(F.tilt) + LEAN[0] / -LEAN[2] * -1) < .01 || Math.abs(F.rake - 1 / 6) < .002); }
  const p = funnelOf(1).local(PLACES.find(q => q.id === 'roar').at); assert.ok(p[0] < 0, 'the after pipe'); assert.ok(Math.abs(p[2] + PIPE.head) < .1);
  assert.equal(new Set(PLACES.map(q => q.id)).size, PLACES.length);
  for (const q of PLACES) { assert.ok(q.source && q.status, q.id); assert.ok(q.night.every((v, i) => !i || v[0] > q.night[i - 1][0]), q.id); }
  for (const q of ENGINES) assert.ok(q.at[0] > 40 && q.at[0] < 115 && q.at[2] < 14, q.id); for (const q of STOKEHOLDS) assert.ok(q.at[0] > 115 && q.at[0] < 215, q.id);
});

// Two wisps rose beside the shaft couplings, where nothing has steam.
test('steam in the engine room comes only from what holds it', () => {
  const list = {}; for (const [side, k] of [['port', 1], ['starboard', -1]]) {
    const F = frame(k), to = (u, w, z) => [0, 1, 2].map(i => F.o[i] + F.X[i] * u + F.Y[i] * w + F.Z[i] * z), s = k > 0 ? '-p' : '-s', n = k > 0 ? 'port' : 'stbd';
    ['gland-lp-aft', 'gland-ip', 'gland-hp', 'gland-lp-fore'].forEach((id, i) => { list[id + s] = to(CYL[i].u, 0, Z.gland); });
    list['spindle-hp' + s] = to(CHEST[2].u, VALVE_W.HP[0], 9.66);    for (const c of ['hp', 'ip']) list[`drain-${c}${s}`] = lineOf(`steam/drain-${n}-${c}`).line[0];
    [/hotwell pump 1/, /feed pump 2/, /feed pump 3/].forEach((re, i) => { const q = plan.machinery.drive.gear.find(q => re.test(q.id) && Math.sign(q.y) === k); list[`pump-${i + 1}${s}`] = [q.x - .27, q.y - k * .16, Math.max(q.base, FLOORS.engine) + 1.72 * .97]; });
  }
  assert.deepEqual(ENGINES.map(q => q.id).sort(), Object.keys(list).sort());
  for (const q of ENGINES) { const d = Math.hypot(...q.at.map((v, i) => v - list[q.id][i])); assert.ok(d < .17, `${q.id} is ${d.toFixed(2)} m from what holds its steam`); } // .15 m: the rod's own radius
});

test('the ship looks up her shade where the smoke put it', () => {
  const read = f => readFileSync(new URL('../fresh/app/' + f, import.meta.url), 'utf8'), a = read('plume-work.wgsl').match(/uv\.x \* ([\d.]+) - ([\d.]+), uv\.y \* ([\d.]+) - ([\d.]+), ([\d.]+)\)/), b = read('scene.wgsl').match(/fn smokeShade[\s\S]*?\(([\d.]+) - p\.z\)[\s\S]*?\(q\.x \+ ([\d.]+)\) \/ ([\d.]+), \(q\.y \+ ([\d.]+)\) \/ ([\d.]+)\)/);
  assert.deepEqual(a.slice(1).map(Number), [b[3], b[2], b[5], b[4], b[1]].map(Number));
});

test('by night the steam has starlight and the lamps under the open sky, no more', () => {
  const text = f => readFileSync(new URL('../fresh/app/' + f, import.meta.url), 'utf8'), draw = text('plume-draw.wgsl'), open = new RegExp(text('plume.ts').match(/export const OPEN = \/(.+)\/;/)[1]);
  const dim = +draw.match(/let moonless = mix\(1\.0, ([\d.]+), /)[1]; assert.ok(dim > .2 && dim < .5, `${dim}`);
  assert.ok(open.test('front/wall-lamps') && open.test('upper/funnel-2-light') && !open.test('stateroom/ceiling-light'));
  assert.ok(+text('stars.ts').match(/export const BRIGHTEST = ([\d.]+)/)[1] <= 1.2); // Jupiter is a point, not a disc
});

// Without this every depth and every side gave back the same light, and the roar was one flat grey.
test('the light of the lamps weakens on its way into the steam', () => {
  const draw = readFileSync(new URL('../fresh/app/plume-draw.wgsl', import.meta.url), 'utf8'), into = Function('deepSun', 'const {exp} = Math; return ' + draw.match(/if \(lit\) \{ lampIn = (.+?); \}/)[1]);
  assert.ok(into(0) > .9 && into(0) < 1.3 && into(1) < into(0) && into(8) < into(0) / 3, [0, 1, 8].map(into).join());
  assert.match(draw, /g\.lamp \* lampE \* lampIn/);
});

const wgsl = f => readFileSync(new URL('../fresh/app/' + f, import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');

// The smoke was cut off at the depth of every wire, though a wire covers but a share of its picture
// point: the aerial stood in the plume as black and white dashes.
test('a wire in the smoke hides none of the smoke behind it', () => {
  const wire = wgsl('plume-wire.wgsl'), renderer = readFileSync(new URL('../fresh/app/renderer.ts', import.meta.url), 'utf8');
  assert.match(wire, /fn fsWireOut\([\s\S]*?if \(smoky\(f\.clip\)\) \{ discard; \}/); // not in the scene where smoke is, so not in the depth the smoke is cut by
  assert.match(wire, /fn fsWireIn\([\s\S]*?if \(!smoky\(f\.clip\)\) \{ discard; \}[\s\S]*?overAt\(f\.clip\.xy, 1\.0 \/ f\.clip\.w\)/); // in smoke, dimmed as far as the wire and no farther
  const scene = renderer.search(/this\.draw\(enc, \{colorAttachments: \[\{view: t\.ms/), late = renderer.indexOf('plume!.draw(enc, t, this.bind0, bind, this.wiresIn)'); assert.ok(scene > 0 && late > scene);
  const plume = readFileSync(new URL('../fresh/app/plume.ts', import.meta.url), 'utf8'), order = ["pass('half'", "pass('over'", 'this.last = true; this.bindWires(p); wires(p)',"pass('on'"].map(s => plume.indexOf(s)); assert.ok(order[0] > 0 && order.every((v, i) => !i || v > order[i - 1]), `${order}`);
});

test('what stands in the smoke has the smoke before it, no more, and without a step', () => {
  // The shader's own lines, read as JavaScript.
  const [, body] = wgsl('plume-draw.wgsl').match(/fn before\(c: vec4f, at: vec4f, z: f32\) -> vec4f \{([\s\S]*?)\n\}/), js = body.replaceAll('vec4f(0.0)', '0').replace(/vec4f\(c\.rgb \* a \/ c\.a, a\)/, 'a').replaceAll('return c;', 'return c.a;');
  const before = Function('c', 'at', 'z', 'const {max, pow} = Math, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), select = (no, yes, q) => q ? yes : no;' + js);
  for (const a of [.05, .5, .95, .999]) for (const mid of [52, 60, 78]) {
    const at = {x: 6e4, y: 50, z: mid, w: 80}, of = z => before({a}, at, z); assert.equal(of(40), 0); assert.equal(of(80), a); assert.equal(of(6e4), a);
    near(Math.log(1 - of(mid)), Math.log(1 - a) / 2, .02, 'half of it at its middle');
    for (let z = 49, was = 0; z <= 81; z += .02) { const v = of(z); assert.ok(v >= was - 1e-9 && v - was < .08, `${a} ${mid} at ${z}: ${was} to ${v}`); was = v; }
  }
});

test('no shader calls an entry point: the page goes black', () => {
  const list = ['scene', 'glass', 'plume', 'plume-work', 'plume-draw', 'plume-wire'].map(f => [f, wgsl(f + '.wgsl')]), names = list.flatMap(([, text]) => [...text.matchAll(/@(?:fragment|vertex|compute(?:\s*@workgroup_size\([^)]*\))?)\s*fn (\w+)/g)].map(m => m[1]));
  assert.ok(names.includes('fsWire')); for (const [f, text] of list) for (const name of names) assert.ok(!new RegExp(`(?<!fn )\\b${name}\\(`).test(text), `${f}.wgsl calls ${name}`);
});

test('it is off unless asked for, and costs no more than eight sources', () => {
  assert.match(readFileSync(new URL('../fresh/app/renderer.ts', import.meta.url), 'utf8'), /\bsmoke = false\b/);
  for (let t = -60; t < 9600; t += 60) for (const [eye, inside] of [[EYE, false], [[101, 0, 6], true], [[196, 0, 4], true]]) assert.ok(sources(dark(t), eye, {inside, whistle: [[t - 1, 5]]}).length <= 8);
});
