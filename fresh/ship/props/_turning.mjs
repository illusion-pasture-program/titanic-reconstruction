// What the three screws and the rudder have in common: each is one part on one
// axis. Drawing and sizes are in ship/underwater.mjs, evidence in
// crew/briefs/stern.md. The axis goes through the origin of the object.
//
// Turns a minute: 75 for the wing screws, as told of that evening; 165 for the
// centre one is the turbine's rate at full speed by the Shipbuilder, taken for
// that evening too: inferred.
import {works} from '../works.mjs';
import {MAIN, TURBINE} from '../engine-log.mjs';
import {RUDDER, SECS} from '../helm-log.mjs';
import {TURNS, HARD_OVER, drawTurning} from '../underwater.mjs';

const BOOK = 'Engineering notebook of Harland and Wolff, given by M. Chirnside and S. Halpern 2021 and 2022: blades, diameter, pitch and area. Form: H1513, Olympic in dock, April 1911';
export function screw(name, label, turns, budget, note) {
  const T = TURNS.find(t => t.part === 'hull/' + name);
  return {
    name, label, mount: 'floor', budget, evidence: BOOK, status: 'sister', ship: 'Olympic', note, material: 'store/bronze-propeller',
    options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 40, budget: 450}},
    works: works({parts: {screw: {turn: T.axis.map(v => v * T.hand), at: [0, 0, 0]}}, driver: {part: 'screw', unit: 'turns', from: 0, to: 1, rest: 0, secs: 60 / turns, runs: turns, log: name === 'screw-centre' ? TURBINE : MAIN /* the same as its engine and shaft */, by: 'the main engines or the turbine'}}),
    draw: (g, p) => p.move('screw', () => drawTurning[name](g, p.with.form === 'far')),
  };
}
export const helm = () => works({parts: {rudder: {turn: [0, 0, 1], at: [0, 0, 0]}}, driver: {part: 'rudder', unit: 'degrees', from: -HARD_OVER, to: HARD_OVER, rest: 0, secs: SECS, log: RUDDER /* the same as the quadrant on its head: ship/helm-log.mjs */, by: 'the steering engine; the time is inferred'}});
