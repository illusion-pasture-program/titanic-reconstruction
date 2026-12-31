// The register of photographs and what the examiners wrote: no picture may fall
// out of it, and no finding may stand without a place, a team and a measure.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {TEAMS, every, faults, fileOf, levelOf, register} from '../fresh/crew/photos.mjs';

test('each picture is in the register once, exists, and has a team', () => {
  const seen = new Map();
  for (const r of register()) {
    assert.ok(['Titanic', 'Olympic', 'saved or raised'].includes(r.ship), r.set);
    for (const t of r.teams) assert.ok(TEAMS[t], `${r.set}: team ${t}`);
    for (const p of r.pictures) {
      assert.ok(!seen.has(p), `${p} is in ${seen.get(p)} and in ${r.set}`); seen.set(p, r.set);
      assert.ok(existsSync(fileOf(p)), `${r.set}: ${p} is not on the disk`);
    }
  }
});

test('the check refuses a thin report', () => {
  const r = register()[0], p = {set: r.set, dots: [100, 100], outcome: 'checked', summary: 'x', tiles: {}, findings: [{n: 1, thing: 'a post', photo: 'none here', ours: 'one post', team: 'decks', kind: 'extra', sure: 'certain', box: [90, 0, 20, 10]}]};
  const f = faults(p, r).join('\n');
  for (const w of [/without a camera/, /tile 9/, /box is not in/, /neither at/]) assert.match(f, w);
});

test('the water stands where the set says, and is gone for a ship on the slip', () => {
  assert.equal(levelOf({}), 10.35); assert.equal(levelOf({sea: 6}), 6); assert.ok(levelOf({sea: null}) < 0);
  const r = register()[0]; assert.match(faults({set: r.set, sea: 'low', outcome: 'open', findings: []}, r).join('\n'), /sea is neither/);
  // The level is changed on its way to the card: the page and the script that takes the pictures must still say it so.
  // The dry level and the middle stand in motion.ts; a photograph's camera is `still`, so no swell is added to them.
  const page = readFileSync(new URL('../fresh/app/renderer.ts', import.meta.url), 'utf8'), motion = readFileSync(new URL('../fresh/app/motion.ts', import.meta.url), 'utf8');
  assert.match(motion, /export const DRY: Pose = \{level: 10\.35, trim: 0, list: 0\}, MID = 129\.54;/); assert.match(motion, /seaFrom = \(base: Pose, r: Ride\): Pose => r === STILL \? base :/);
  assert.match(page, /seaFrom\(this\.flooding && this\.flood \? this\.flood\.pose : DRY, this\.rideFor\(cam\)\)/); assert.match(page, /at = this\.seaFor\(view\); f\.set\(\[at\.level, at\.trim, at\.list, MID\], 108\)/);
  assert.ok(readFileSync(new URL('../fresh/shots.mjs', import.meta.url), 'utf8').includes('w.stir(); return; }'));
});

test('every finished report is whole', () => {
  for (const p of every()) if (p.outcome !== 'open') assert.deepEqual(faults(p), [], p.set);
});
