// A conical chemical extinguisher on its bracket: the "Fire Queen" of Dick, green, as sold off
// Olympic in 1935. A cone of steel plate with its point down, carried by a loop handle on the side
// and one on the head, struck on a knob to set it off. Sources: crew/props/hydrant-deck.md.
//
// Origin: on the wall, behind the middle of the cone at half its height.
import {place} from '../core.mjs';

const H = Math.PI / 2, AXIS = .118, TOP = .31, FOOT = -.31, R = .102, POINT = .030;
const at = z => POINT + (R - POINT) * (z - FOOT) / (TOP - FOOT);

export default {
  name: 'extinguisher-cone', label: 'Conical fire extinguisher on its bracket',
  evidence: 'Sale of Olympic, 1935: lots 216, 3582, 3590, 3600, 3616, 3619: conical extinguishers, green, Dick\'s "Fire Queen", on brackets at the stairs', status: 'sister', ship: 'Olympic',
  note: 'Whether the ships had them in 1912 is not proved: extinguishers in the steerage are named in the British inquiry, q22795. Size and fittings after the usual two-gallon cone: inferred. No lettering.',
  mount: 'wall', up: 1.30, budget: 1000, wear: 2, material: 'store/green-paint', look: [AXIS, 0, 0],
  options: {form: 'plain', bracket: 'oak'},
  forms: {near: {with: {form: 'near'}, at: 1.2, budget: 2600}, far: {with: {form: 'far'}, at: 5, budget: 60}},
  joints: {},
  photos: [],
  draw(g, p) {
    const {form, bracket} = p.with, near = form === 'near', n = near ? 32 : 16, wood = bracket === 'oak' ? 'store/oak-plain' : 'store/enamel-white';
    if (form === 'far') { g.mat('store/green-paint'); g.at(place(AXIS, 0, 0), () => g.turn([[POINT, FOOT], [R, TOP], [0, TOP + .02]], 8)); g.mat(wood); g.box([0, -.07, -.36], [.018, .07, .26], {step: 1, skip: ['-x']}); return; }
    g.step = 1; g.mat(wood); g.box([0, -.070, -.375], [.018, .070, .270], {bevel: near ? .004 : .002});
    // A foot with a hole for the point, and an iron band that clasps the cone.
    g.box([.018, -.055, -.345], [AXIS + .055, .055, -.325], {bevel: near ? .003 : .0015}); g.box([.018, -.012, -.372], [.075, .012, -.345], {bevel: .001});
    g.mat('store/iron-japanned'); { const z = .10, r = at(z) + .0025, k = near ? 24 : 12, P = Array.from({length: k + 1}, (_, i) => { const a = -2.45 + 4.9 * i / k; return [AXIS + r * Math.cos(a), r * Math.sin(a)]; }); const e = P[0], f = P.at(-1), Q = [[.019, e[1] - .0], ...P, [.019, f[1]]]; g.loft([Q.map(([x, y]) => [x, y, z - .012]), Q.map(([x, y]) => [x, y, z + .012])], {both: true}); for (const s of [-1, 1]) g.at(place(.018, s * (Math.abs(e[1]) + .010), z, 0, {tilt: H}), () => g.turn([[.006, 0], [.005, .003], [0, .004]], 7)); }
    g.at(place(AXIS, 0, 0), () => {
      g.mat('store/green-paint'); const seam = near ? [[at(-.298) + .003, -.300], [at(-.29) + .003, -.290], [at(-.286), -.286]] : [];
      g.turn([[0, FOOT - .008], [POINT - .006, FOOT - .008], [POINT, FOOT], ...seam, [at(.285), .285], [R + .003, .289], [R + .004, .304], [R, TOP], [R - .010, TOP + .006], [.055, TOP + .016], [.030, TOP + .020]], n);
      // Head: brass collar, striking knob, and a guard.
      g.mat('store/brass-satin'); g.turn([[.034, TOP + .018], [.034, TOP + .024], [.030, TOP + .026], [.030, TOP + .040], [.026, TOP + .044], [.010, TOP + .046], [.009, TOP + .066], [.018, TOP + .069], [.019, TOP + .076], [.012, TOP + .082], [0, TOP + .083]], near ? 22 : 12);
      // The jet: a short nozzle at the shoulder of the cone, to the side.
      g.at(place(0, .092, .262, H, {tilt: H}), () => g.turn([[.012, 0], [.012, .010], [.007, .013], [.0055, .034], [.0035, .036], [0, .036]], near ? 14 : 8));
      // Two handles of round iron, one along the front of the cone and one over the head.
      g.mat('store/iron-japanned'); const f = z => at(z); g.tube([[f(-.13), 0, -.13], [f(-.13) + .030, 0, -.118], [f(-.05) + .040, 0, -.060], [f(.03) + .034, 0, .012], [f(.03), 0, .030]], .0055, near ? 9 : 5, {caps: true});
      const k = near ? 14 : 8; g.tube(Array.from({length: k + 1}, (_, i) => { const a = Math.PI * i / k; return [.075 * Math.cos(a), .012, TOP + .008 + .105 * Math.sin(a) ** .8]; }), .005, near ? 9 : 5, {caps: true});
    });
  },
};
