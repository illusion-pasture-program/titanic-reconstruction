// The column left of the washstand in E 89: three white china fittings and a dark bell push, one
// over the other on a narrow casing, and across its foot a plate with two sockets.
// crew/props/switches-second.md. Axes: x out of the wall, y to the right, z up; origin on the
// wall at the middle of its height.
import {box} from '../trades/lower-kit.mjs';
import {E89, block, buttonWay, leverWay, plate, press, rounded, screw, sides, socket, tumbler} from './_cabin-electric.mjs';

const T = .016, AT = [.190, .105, .020], PUSH = -.070, FOOT = -.180;
export default {
  name: 'switches-second', label: 'Column of switches, push and sockets',
  evidence: `${E89}. In E 89 all of it is seen; in E 90 the dark push`, status: 'sister', ship: 'Olympic',
  note: 'Seen: three white rounds, a dark one with a white middle, the plate with two sockets, the narrow casing. That the three are tumbler switches (two lamps and the fan or a plug), china and the sizes: inferred.',
  mount: 'wall', up: 1.22, budget: 1500, wear: 0, solid: false, material: 'store/china',
  options: {form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 1, budget: 4600}, far: {with: {form: 'far'}, at: 3.5, budget: 60}},
  moving: {...Object.fromEntries(AT.map((z, i) => ['lever-' + (i + 1), leverWay({x: T + .008, y: 0, z, r: .023})])), button: buttonWay},
  look: [.02, 0, 0], photos: [],
  draw(g, p) {
    const {form} = p.with, far = form === 'far'; g.step = 9; g.mat('store/gloss-white'); box(g, 0, -.030, -.245, T, .030, .245, far ? 0 : .003);
    const none = () => {};
    AT.forEach((z, i) => { if (far) { g.mat('store/china'); g.box([T, -.024, z - .024], [T + .016, .024, z + .024], {bevel: 0, skip: '-x'}); p.move('lever-' + (i + 1), none); return; }
      block(g, 'store/china', T, 0, z, .030, .008, sides(form, 22, 11, 5)); tumbler(g, {cover: 'store/china', lever: 'store/brass-polished', x: T + .008, y: 0, z, r: .023, form, move: (n, f) => p.move(n, f), name: 'lever-' + (i + 1), down: i !== 1}); });
    if (far) { g.mat('store/iron-japanned'); g.box([T, -.022, PUSH - .022], [T + .009, .022, PUSH + .022], {bevel: 0, skip: '-x'}); p.move('button', none); g.mat('store/china'); g.box([T, -.062, FOOT - .025], [T + .01, .062, FOOT + .025], {bevel: 0, skip: '-x'}); return; }
    press(g, {ring: 'store/iron-japanned', button: 'store/china', x: T, y: 0, z: PUSH, r: .026, form, move: (n, f) => p.move(n, f)});
    plate(g, 'store/mahogany', rounded(.130, .054, .008).map(([y, z]) => [y, z + FOOT]), T, .008);
    for (const k of [-1, 1]) socket(g, {face: 'store/china', x: T + .008, y: k * .032, z: FOOT, r: .019, form});
    if (form === 'near') { for (const k of [-1, 1]) screw(g, 'store/brass-polished', T + .008, k * .059, FOOT, .0026, 8, k); for (const z of [.232, -.232]) screw(g, 'store/brass-polished', T, 0, z, .0030, 8, z); }
  },
};
