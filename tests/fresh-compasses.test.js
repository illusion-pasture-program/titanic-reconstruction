// Her four compasses: what the cards show, how they lag, and that the bowls keep level in the night.
// Drawing: fresh/ship/props/bridge-binnacle.mjs; page: fresh/crew/props/bridge-binnacle.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import def from '../fresh/ship/props/bridge-binnacle.mjs';
import {CARD, SHOWN, TRUE, VARIATION, deviation} from '../fresh/ship/bridge/heading.mjs';
import {turnedAt} from '../fresh/ship/berg-way.mjs';
import {Ship} from '../fresh/ship/core.mjs';
import {SETTINGS, loadProps} from '../fresh/ship/props.mjs';

const PLACES = ['wheelhouse', 'bridge', 'standard', 'docking'], RAD = Math.PI / 180, dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), apart = (a, b) => Math.acos(Math.min(1, dot(a, b) / Math.hypot(...a) / Math.hypot(...b))) / RAD;
// The record of how she lay, read here by itself and not through the tool that wrote the log: [second, trim, list].
const LAY = (() => { const at = p => new URL('../public/fresh/flood/' + p, import.meta.url), H = JSON.parse(readFileSync(at('flood.json'), 'utf8')), b = readFileSync(at('flood.bin')), [from, n] = H.at.pose, p = new Float32Array(b.buffer.slice(b.byteOffset + from, b.byteOffset + from + n)); return Array.from({length: p.length / 4}, (_, i) => [p[i * 4], p[i * 4 + 2], p[i * 4 + 3]]); })();
const pose = (where, second) => { const w = def.works({where}); return w.pose(w.turned(0, second)); };

test('the courses are those sworn to, and true = shown + variation + deviation', () => {
  assert.equal(TRUE, 180 + 86); assert.equal(SHOWN.wheelhouse, 360 - 71); assert.equal(SHOWN.standard, 360 - 73);
  for (const p of PLACES) assert.ok(Math.abs(SHOWN[p] + VARIATION + deviation(p) - TRUE) < 1e-9, p);
  assert.ok(Math.abs(deviation('wheelhouse') - 1.9) < .01 && Math.abs(deviation('standard') - 3.9) < .01 && Math.abs(deviation('docking')) < .01);
});

test('the card stands at N 71 W on her course, follows her turn a little late and comes to rest', () => {
  const most = Math.max(...CARD.map(([t, a]) => Math.abs(a - turnedAt(t)))); assert.ok(most > .2 && most < 1.5, `off by ${most} at most`);
  assert.equal(CARD[0][1], 0); assert.equal(CARD.at(-1)[1], 0); for (let i = 1; i < CARD.length; i++) assert.ok(CARD[i][0] > CARD[i - 1][0]);
});

test('the point of the card at the lubber line is the course: north lies to starboard of a ship heading west', () => {
  // The drawing puts north at SHOWN degrees to port of the bow, counted like an angle from x to y.
  for (const p of PLACES) { const a = SHOWN[p] * RAD, north = [Math.cos(a), Math.sin(a), 0]; assert.ok(north[1] < 0, 'y is to port'); assert.ok(Math.abs(((-Math.atan2(north[1], north[0]) / RAD) + SHOWN[p]) % 360) < 1e-6); }
  // She turns to port under the card, so the card goes round in her to starboard, clockwise from above.
  const t = CARD.reduce((a, b) => Math.abs(b[1]) > Math.abs(a[1]) ? b : a), P = pose('wheelhouse', t[0]), level = pose('wheelhouse', -300);
  const turn = Math.atan2(P.card.X[1], P.card.X[0]) / RAD - Math.atan2(level.card.X[1], level.card.X[0]) / RAD; assert.ok(Math.sign(turn) === -Math.sign(t[1]) && Math.abs(Math.abs(turn) - Math.abs(t[1])) < .3, `${turn} for ${t[1]}`);
});

test('in every compass the bowl is level to the true upright all through the night, and the clinometer hangs plumb', () => {
  for (const where of ['wheelhouse', 'docking']) for (let i = 0; i < LAY.length; i += 7) {
    const [t, trim, list] = LAY[i], up = [-trim, -list, 1], P = pose(where, t); assert.ok(apart(P.bowl.Z, up) < .35, `${where} at ${t} s: ${apart(P.bowl.Z, up)}`); if (where === 'wheelhouse') assert.ok(apart(P.plumb.Z, [0, -list, 1]) < .35, `clinometer at ${t} s`);
  }
});

test('rings and bowls stay within their stops, with something to spare, at the worst moment', () => {
  const most = Math.max(...LAY.map(([, a, b]) => Math.max(Math.atan(Math.abs(b)), Math.asin(Math.abs(a) / Math.hypot(a, b, 1))) / RAD)); assert.ok(most > 10 && most < 20, `${most}`);
});

test('each is drawn whole within its triangles, near and far, and has what belongs to its place', async () => {
  SETTINGS.sheets = 'own'; SETTINGS.mesh = true; const props = await loadProps({only: ['bridge-binnacle']}), make = w => { const g = props.make(new Ship(), 'bridge-binnacle', {with: w}); assert.ok(!g.error, g.error?.stack); return g; };
  for (const where of PLACES) { const near = make({where}), far = make({where, form: 'far'}); assert.ok(near.tris > 20000 && near.tris <= def.budget, `${where} ${near.tris}`); assert.ok(far.tris <= def.forms.far.budget, `${where} far ${far.tris}`); for (const i of [0, 1]) assert.ok(Math.abs(near.hi[i] - far.hi[i]) < .06 && Math.abs(near.lo[i] - far.lo[i]) < .06, where); }
  assert.ok(def.works({where: 'standard'}).parts.mirror && !def.works({where: 'bridge'}).parts.mirror); assert.ok(!def.works({where: 'docking'}).parts.plumb);
});
