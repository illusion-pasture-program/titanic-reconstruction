// The machines of the gymnasium: their gearing, that nothing meets anything on the way, that
// nothing hangs free, and that the room has them and not the symbols that stood for them.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {SETTINGS, loadProps, worksOf} from '../fresh/ship/props.mjs';
import {works} from '../fresh/ship/works.mjs';
import {check} from '../fresh/ship/works-check.mjs';
import {gymnasium} from '../fresh/ship/rooms/baths-gym.mjs';
import {pace, RIDES} from '../fresh/ship/props/gym-rides.mjs';
import {LAP, TRAIN} from '../fresh/ship/props/gym-cycles.mjs';
import {SPEED as RUBS} from '../fresh/ship/props/gym-friction.mjs';
import {SPEED as CIRCLES, LEAN} from '../fresh/ship/props/gym-circler.mjs';

SETTINGS.mesh = true;
const NAMES = ['gym-rides', 'gym-cycles', 'gym-weights', 'gym-friction', 'gym-circler', 'gym-rower', 'gym-oar', 'gym-ball'];
const props = await loadProps({only: NAMES}), near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} for ${b}`);

test('a belt keeps the ratio of its pulleys, a chain that of its teeth, and crossed it turns the other way', () => {
  const y = [0, 1, 0], W = (link, axis = y) => works({parts: {a: {turn: y, at: [0, 0, 0]}, b: {turn: axis, at: [1, 0, 0]}}, links: [{name: 'l', belt: ['a', 'b'], ...link}], driver: {part: 'a', unit: 'turns', from: 0, to: 6, rest: 0, secs: 1}}), turns = w => { const v = w.at(6); return v.b / v.a; };
  near(turns(W({radii: [.05, .2]})), .25); near(turns(W({sprockets: [48, 16]})), 3); near(turns(W({radii: [.05, .2], crossed: true})), -.25); near(turns(W({radii: [.05, .2]}, [0, -1, 0])), -.25);
  assert.throws(() => W({radii: [.05, .2]}, [0, 0, 1]), /side by side/); assert.throws(() => W({}), /radii/);
});

test('a crank pin that a screw moves along its slot takes rod, lever and saddle with it while the wheel stands', () => {
  const W = worksOf(props.found.get('gym-rides').def, {});
  for (const k of ['horse', 'camel']) { const d = W.drives[k + 'Force'], a = W.at(d.from, {drive: d.name}), b = W.at(d.to, {drive: d.name}); near(a[k + 'Shaft'], b[k + 'Shaft']); assert.ok(Math.abs(a[k + 'Lever'] - b[k + 'Lever']) > .02, `${k}: the lever follows the pin`); assert.ok(Math.abs(a[k + 'Saddle'] - b[k + 'Saddle']) > .02, `${k}: and so does the saddle`); }
});

test('the horse makes the 180 movements a minute of Zander, the camel fewer and larger ones', () => {
  near(pace('horse'), 180, 1); assert.ok(pace('camel') < pace('horse') * .75 && pace('camel') > 90);
  const W = worksOf(props.found.get('gym-rides').def, {}), d = W.drives.main, way = k => { const r = Array.from({length: 400}, (_, i) => W.at(d.from + i * .05)[k + 'Saddle']); return Math.max(...r) - Math.min(...r); };
  assert.ok(way('camel') > way('horse') * 1.2, `camel ${way('camel')}, horse ${way('horse')}`); assert.notDeepEqual(RIDES.horse.at, RIDES.camel.at);
});

test('seventy turns of the pedals take a hand once round the dial of 440 yards', () => { near(LAP, 70); near(TRAIN.ring / TRAIN.small, 3); });
test('rollers and curved seat go at the pace of a hand', () => { assert.ok(RUBS > 30 && RUBS < 45, `${RUBS}`); assert.ok(CIRCLES > 35 && CIRCLES < 55, `${CIRCLES}`); assert.ok(LEAN > 3 && LEAN < 8); });

test('the curved seat leans to every side in turn and is back where it began', () => {
  const W = worksOf(props.found.get('gym-circler').def, {}), d = W.drives.main, one = d.to / 6, P = Array.from({length: 9}, (_, i) => W.at(one * i / 8)), u = P.map(v => [v.ring, v.seat]);
  near(u[0][0], u[8][0], 1e-6); near(u[0][1], u[8][1], 1e-6); assert.ok(u[2][0] * u[6][0] < 0, 'to both sides'); assert.ok(Math.abs(u[4][1] - u[0][1]) > .15, 'fore and aft');
});

for (const name of NAMES) test(`${name}: every check of its works holds, near, plain and far`, () => {
  const e = props.found.get(name); if (e.error) throw e.error; const {forms, ...def} = e.def, was = e.def, count = {};
  for (const form of ['near', 'plain', 'far']) {
    e.def = {...def, budget: 1e6}; const got = props.make(new Ship(), name, {with: {form}}); e.def = was; if (got.error) throw got.error; const W = worksOf(def, {form});
    const bad = check(W, {mesh: got.mesh}).filter(f => !f.ok); assert.deepEqual(bad.map(f => `${form}: ${f.what}: ${f.says}`), []); count[form] = got.mesh.idx.length / 3;
  }
  assert.ok(count.near <= forms.near.budget && count.plain <= def.budget && count.far <= forms.far.budget, `${name}: ${JSON.stringify(count)}`); assert.ok(count.far < count.plain * .45);
});

test('the room sets down every machine once, two rowing frames and four oars, and no symbol beside them', () => {
  const put = [], ship = new Ship(); ship.props = props; ship.part({id: 'baths', name: 'Baths', parent: 'ship', material: 'white', evidence: 'test', status: 'inferred'});
  const was = ship.put; ship.put = function (kind, ...a) { put.push([kind, ...a]); return was.call(this, kind, ...a); }; gymnasium(ship);
  const n = k => put.filter(([q]) => q === 'prop/' + k).length;
  for (const k of NAMES) assert.equal(n(k), {'gym-rower': 2, 'gym-oar': 4}[k] ?? 1, k);
});

test('where a machine takes current its pipe comes down to the deck', () => { for (const k of ['gym-rides', 'gym-friction', 'gym-circler']) { const j = props.found.get(k).def.joints.el; assert.equal(j.length, 3); near(j[2], 0); } });
