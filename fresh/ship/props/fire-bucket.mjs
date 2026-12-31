// A painted fire bucket on its hook: red outside, white in, FIRE is not lettered since no source shows
// it. Named in the sale of Olympic, 1935, at the stairs and near the steering gear. Sources:
// crew/props/hydrant-deck.md.
//
// Origin: on the wall, at the hook.
import {place} from '../core.mjs';

const H = Math.PI / 2, TOP = -.175, HIGH = .245, RT = .142, RB = .098, OUT = RT + .012; // two gallons and a half: 11 in across, 10 deep

export default {
  name: 'fire-bucket', label: 'Fire bucket on its hook',
  evidence: 'Sale of Olympic, 1935: lots 604, 1335, 1513, 2218, 3582, 3590, 3600: fire buckets, painted, in twos, threes, sixes and twelves', status: 'sister', ship: 'Olympic',
  note: 'Size of the usual bucket of two and a half gallons, red outside: inferred.',
  mount: 'wall', up: 1.50, budget: 750, wear: 2, material: 'store/red-paint', look: [OUT, 0, -.30],
  options: {form: 'plain', water: true},
  forms: {near: {with: {form: 'near'}, at: 1.2, budget: 2000}, far: {with: {form: 'far'}, at: 5, budget: 60}},
  joints: {},
  photos: [],
  draw(g, p) {
    const {form, water} = p.with, near = form === 'near', n = near ? 32 : 16;
    if (form === 'far') { g.mat('store/red-paint'); g.at(place(OUT, 0, TOP), () => g.turn([[0, -HIGH], [RB, -HIGH], [RT, 0]], 9)); g.mat('store/void'); g.at(place(OUT, 0, TOP - .03), () => g.turn([[RT - .01, 0], [0, .001]], 7)); return; }
    g.step = 1;
    g.at(place(OUT, 0, TOP), () => {
      g.mat('store/red-paint'); g.turn([[RB - .004, -HIGH + .012], [RB - .003, -HIGH], [RB + .001, -HIGH], [RB + .003, -HIGH + .014], ...near ? [[RB + (RT - RB) * .55, -HIGH * .45], [RB + (RT - RB) * .56 + .002, -HIGH * .44], [RB + (RT - RB) * .58 + .002, -HIGH * .42], [RB + (RT - RB) * .59, -HIGH * .41]] : [], [RT, -.008], [RT + .004, -.006], [RT + .0045, -.001], [RT + .002, .002], [RT - .002, .001], [RT - .003, -.004]], n);
      g.mat('store/gloss-white'); g.turn([[RT - .003, -.004], [water ? RT - .010 : RB - .003, water ? -.045 : -HIGH + .012]], n); if (water) { g.mat('store/glass-smooth'); g.turn([[RT - .010, -.045], [0, -.0445]], n); g.mat('store/gloss-white'); g.turn([[RT - .011, -.050], [0, -.0495]], n); } else g.turn([[RB - .003, -HIGH + .012], [0, -HIGH + .013]], n);
      // Ears, two rivets each, and the bail up to the hook.
      g.mat('store/galvanised'); for (const s of [-1, 1]) { g.box([-.016, s > 0 ? RT - .001 : -RT - .004, -.040], [.016, s > 0 ? RT + .004 : -RT + .001, .014], {bevel: .0015}); if (near) for (const u of [-.009, .009]) g.at(place(u, s * (RT + .004), -.028, s * H, {tilt: H}), () => g.turn([[.0035, 0], [0, .002]], 6)); }
      const k = near ? 22 : 12; g.tube(Array.from({length: k + 1}, (_, i) => { const a = Math.PI * i / k, u = -Math.cos(a); return [-(OUT - .034) * Math.sin(a) ** 2, (RT + .007) * u, .006 + (.176 - .006) * Math.sin(a)]; }), .0035, near ? 8 : 5, {caps: true});
    });
    g.mat('store/iron-japanned'); g.box([0, -.016, -.045], [.005, .016, .030], {bevel: .001}); for (const z of [-.034, .020]) g.at(place(.005, 0, z, 0, {tilt: H}), () => g.turn([[.005, 0], [0, .0025]], 7)); g.tube([[.004, 0, -.012], [.022, 0, -.012], [.034, 0, -.006], [.044, 0, .006], [.046, 0, .020]], .005, near ? 9 : 5, {caps: true});
  },
};
