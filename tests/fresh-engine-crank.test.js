// The running line of the main engines: what turns stays in the room its neighbours leave
// it, through the whole turn, and the turning engine really drives the turning wheel.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {SETTINGS, loadProps, worksOf} from '../fresh/ship/props.mjs';
import {check} from '../fresh/ship/works-check.mjs';
import {through} from '../fresh/ship/works.mjs';
import {CHEST, CYL, ROD, THROW, WHEEL, ZS, turningGear} from '../fresh/ship/main-engines.mjs';
import {COUPLINGS, COUPLING, NUT, R, SLIPPER, TURNER, WEB, turningEngine} from '../fresh/ship/engine/crank.mjs';
import {BEARING, BEARINGS, FLOOR, WALL} from '../fresh/ship/engine/bed.mjs';

SETTINGS.mesh = true;
const props = await loadProps(), SLIDE = [6.51, 9.31];
// All points of a prop, by moving part: 1 shaft, 2 and 3 as they are drawn.
function points(name, options) {
  const r = props.make(new Ship(), name, {with: options}); assert.ok(!r.error, r.error?.stack);
  const {pos, leaf} = r.mesh, V = Array.isArray(pos[0]) ? i => pos[i] : i => [pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]], out = {};
  for (let i = 0; i < leaf.length; i++) (out[leaf[i]] ??= []).push(V(i)); return out;
}

test('cranks, big ends and rods keep clear of the pit and of the bearings through the whole turn', () => {
  for (const side of ['port', 'starboard']) for (const cyl of [0, 2]) for (const form of ['near', 'plain']) {
    const w = worksOf(props.found.get('main-engine-crank').def, {side, cyl}), all = points('main-engine-crank', {side, cyl, form}), names = w.names, b = BEARINGS.find(b => b.cyl === cyl && b.q > 0);
    const room = b.u - CYL[cyl].u - BEARING.brass, long = Math.max(...all[names.indexOf('shaft') + 1].map(p => Math.abs(p[0])));
    assert.ok(long <= room - .010, `${cyl} ${form}: webs reach ${long.toFixed(3)}, the brass begins at ${room.toFixed(3)}`);
    // Big end between the webs: by the frame of the rod, whose pin is at p.
    const p0 = [0, THROW * Math.sin(CYL[cyl].turn) * (side === 'port' ? 1 : -1), THROW * Math.cos(CYL[cyl].turn)];
    const wide = Math.max(...all[names.indexOf('rod') + 1].filter(p => Math.hypot(p[1] - p0[1], p[2] - p0[2]) < .75).map(p => Math.abs(p[0])));
    assert.ok(wide <= WEB[CYL[cyl].type][0] - .005, `${cyl} ${form}: big end ${wide.toFixed(4)} to a side, web from ${WEB[CYL[cyl].type][0]}`);
    let down = 9, out = 0;
    for (let k = 0; k < 48; k++) { const v = w.at(k / 48); for (const n of ['shaft', 'rod']) { const m = w.place(v, n); for (const p of all[names.indexOf(n) + 1]) { if (n === 'rod' && Math.hypot(p[1], p[2]) > 2.6) continue; const q = through(m, p); down = Math.min(down, q[2]); if (q[2] < .2) out = Math.max(out, Math.abs(q[1])); } } }
    assert.ok(ZS + down >= FLOOR + .035, `${side} ${cyl} ${form}: lowest place ${(ZS + down).toFixed(3)}, tray of the pit to ${FLOOR + .025}`);
    assert.ok(out <= WALL - .010, `${side} ${cyl} ${form}: ${out.toFixed(3)} out from the shaft, wall of the pit at ${WALL}`);
  }
});

test('the joints of all eight cranks hold, and web, rod and crosshead never go through each other', () => {
  for (const side of ['port', 'starboard']) for (const cyl of [0, 1, 2, 3]) for (const form of ['near', 'plain']) {
    const r = props.make(new Ship(), 'main-engine-crank', {with: {side, cyl, form}}); assert.ok(!r.error, r.error?.stack);
    assert.deepEqual(check(r.rec.works, {mesh: r.mesh, steps: 25}).filter(f => !f.ok).map(f => `${side} ${cyl} ${form} ${f.what}: ${f.says}`), []);
  }
});

test('the crosshead: slippers on their slides, the nut clear of the stuffing box', () => {
  const lo = ZS + ROD - THROW, hi = ZS + ROD + THROW;
  assert.ok(lo - SLIPPER.half >= SLIDE[0], 'the slipper runs off the lower end of the slide');
  const over = hi + SLIPPER.half - SLIDE[1]; assert.ok(over > 0 && over < .05, `it passes the upper end by ${over.toFixed(3)} m`); // a little: so it wears no ridge
  assert.ok(SLIPPER.face < .595 && SLIPPER.face > .590);
  assert.ok(hi + NUT < 9.50 - .10, `nut at ${(hi + NUT).toFixed(3)}, stuffing box at 9.50`);
});

test('couplings stand between the collars of the bearings and the eccentrics', () => {
  const half = COUPLING.half + COUPLING.bolts;
  for (const u of COUPLINGS) {
    for (const b of BEARINGS) assert.ok(Math.abs(b.u - u) >= half + BEARING.brass + .010, `coupling ${u} and bearing ${b.u.toFixed(3)}`);
    for (const c of CHEST) assert.ok(Math.abs(c.u - u) >= half + .23 + .010, `coupling ${u} and eccentrics ${c.u}`);
  }
  for (const c of CYL) assert.ok(WEB[c.type][1] - WEB[c.type][0] === .51 && R.pin > R.shaft);
  const last = BEARINGS[0].u - BEARING.brass; assert.ok(WHEEL.u + .19 <= last - .010, `hub of the turning wheel to ${WHEEL.u + .19}, last bearing from ${last.toFixed(3)}`);
});

test('the turning engine drives the worm wheel, and the worm below it the great wheel', () => {
  const w = turningEngine(), bad = check(w).filter(f => !f.ok);
  assert.deepEqual(bad.map(f => `${f.what}: ${f.says}`), []);
  assert.ok(Math.abs(Math.hypot(TURNER.u - WHEEL.u) - (TURNER.teeth * TURNER.module / 2 + TURNER.worm)) < 1e-9);
  assert.equal(TURNER.w, WHEEL.stands);
  // One worm after the other: 48 times 84 turns of the engine for one of the main engine.
  const a = Math.abs(w.at(1).upright) / (2 * Math.PI), G = turningGear(), b = Math.abs(G.at(1).wheel) / (2 * Math.PI);
  assert.ok(Math.abs(a * TURNER.teeth - 1) < 1e-6 && Math.abs(b * WHEEL.teeth - 1) < 1e-6, `${a} ${b}`);
});
