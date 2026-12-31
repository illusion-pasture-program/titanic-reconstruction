// The upright plate by the doors of the suites: metal, pointed at both ends, with three switches
// and a bell push one over the other. crew/props/switch-plate-first.md.
// Axes: x out of the wall, y to the right, z up; origin on the wall at the middle of its height.
import {buttonWay, leverWay, plate, press, screw, tumbler} from './_cabin-electric.mjs';

const T = .0045, AT = [.078, .026, -.026], PUSH = -.078;
// Half of the outline from foot to head: straight sides, shoulders, a point with an ogee.
const HALF = [[.0008, -.163], [.006, -.152], [.014, -.142], [.026, -.136], [.031, -.128], [.031, .128], [.026, .136], [.014, .142], [.006, .152], [.0008, .163]];
export default {
  name: 'switch-plate-first', label: 'Switch and bell plate of the suites',
  evidence: 'st0229 and H1729, Titanic: an upright metal plate with pointed ends and four fittings beside the door of a suite, its middle 1.52 over the deck', status: 'photograph', ship: 'Titanic',
  note: 'Seen: outline, four fittings, bright metal, place. That the lowest is the push, and the sizes: inferred.',
  mount: 'wall', up: 1.52, budget: 1100, wear: 0, solid: false, material: 'store/nickel-plate',
  options: {form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 1, budget: 3600}, far: {with: {form: 'far'}, at: 3.5, budget: 60}},
  moving: {...Object.fromEntries(AT.map((z, i) => ['lever-' + (i + 1), leverWay({x: T, y: 0, z, r: .019})])), button: buttonWay},
  look: [.01, 0, 0], photos: [],
  draw(g, p) {
    const {form} = p.with, far = form === 'far', none = () => {}; g.step = 9; const half = far ? [[.029, -.150], [.029, .150]] : HALF;
    plate(g, 'store/nickel-plate', [...half, ...half.slice().reverse().map(([y, z]) => [-y, z])], 0, T);
    if (far) { for (const z of [...AT, PUSH]) g.box([T, -.016, z - .016], [T + .012, .016, z + .016], {bevel: 0, skip: '-x'}); AT.forEach((_, i) => p.move('lever-' + (i + 1), none)); p.move('button', none); return; }
    AT.forEach((z, i) => tumbler(g, {cover: 'store/nickel-plate', x: T, y: 0, z, r: .019, form, move: (n, f) => p.move(n, f), name: 'lever-' + (i + 1), down: i !== 2}));
    press(g, {ring: 'store/nickel-plate', button: 'store/china', x: T, y: 0, z: PUSH, r: .019, form, move: (n, f) => p.move(n, f)});
    if (form === 'near') for (const z of [.128, -.128]) screw(g, 'store/nickel-plate', T, 0, z, .0028, 8, z * 9);
  },
};
