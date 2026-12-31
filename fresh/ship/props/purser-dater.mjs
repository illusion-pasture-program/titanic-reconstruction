// Edmondson's ticket dater: a card pushed through the slot is stamped with the day (sale of
// Olympic, November 1935, lots of the purser's offices). A cast-iron body with a rocking arm
// that the ticket itself trips. Axes: x toward the clerk, y across, z up; origin on the counter.
import {place} from '../core.mjs';

const BODY = 'store/black-paint-cast', LINE = 'store/line-gold', PIN = [-.052, 0, .148];

export default {
  name: 'purser-dater', label: 'Edmondson ticket dater',
  evidence: 'Sale of Olympic, Knight, Frank & Rutley, November 1935, lots of the purser’s offices: an Edmondson ticket dating press', status: 'sister', ship: 'Olympic',
  note: 'Which model it was is not said. Drawn after the common railway pattern: cast body, rocking arm, slot from side to side. Sizes inferred.',
  mount: 'table', budget: 2200, wear: 2, solid: true /* light on its own faces: the office's day was on all six sides */, material: BODY, options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 3, budget: 600}},
  joints: {slot: [.030, 0, .092]}, look: [0, 0, .1], photos: [],
  moving: {arm: {how: 'turn', at: PIN, axis: [0, 1, 0], from: 0, to: 6.4 /* the wheels lie on the ticket */, rest: 0}},
  draw(g, p) {
    const far = p.with.form === 'far', n = far ? 8 : 18, b = far ? 0 : .004, across = (x, y, z, o) => g.at({X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0], o: [x, y, z], flip: false}, () => g.turn(o, n)); g.step = .3; g.mat(BODY);
    g.box([-.085, -.062, 0], [.085, .062, .014], {bevel: b}); g.box([-.072, -.048, .014], [.070, .048, .024], {bevel: b});
    // Two cheeks, cut in to a waist, with the bed for the ticket between them.
    for (const s of [-1, 1]) { const y0 = s > 0 ? .026 : -.038, ring = [[-.068, .022], [.062, .022], [.050, .050], [.046, .084], [-.022, .086], [-.030, .120], [-.036, .160], [-.066, .162], [-.072, .110], [-.060, .060]]; for (const [y, f] of [[y0, true], [y0 + .012, false]]) g.fill(ring, ([x, z]) => [x, y, z], {flip: !f, step: .3}); g.loft([y0, y0 + .012].map(y => ring.map(([x, z]) => [x, y, z])), {closeU: true, both: true, creaseCol: ring.map((_, i) => i)}); }
    g.box([-.020, -.026, .070], [.046, .026, .086], {bevel: b / 2}); g.mat('store/steel-worn'); g.box([-.012, -.040, .086], [.042, .040, .090], {bevel: .001}); g.box([-.012, -.040, .0935], [-.004, .040, .100], {bevel: 0});
    g.mat('store/steel-turned'); across(PIN[0], -.043, PIN[2], [[.0004, 0], [.006, 0], [.006, .086], [.0004, .086]]);
    p.move('arm', () => {
      g.mat(BODY); g.box([-.062, -.018, .136], [.052, .018, .160], {bevel: far ? 0 : .006}); g.box([.012, -.020, .112], [.040, .020, .138], {bevel: b / 2}); g.at(place(.026, 0, .158), () => g.turn([[.016, 0], [.015, .010], [.008, .018], [.007, .030], [.016, .040], [.018, .050], [.012, .058], [.0004, .061]], n));
      // The wheels of day, month and year, and the head that carries them.
      g.mat('store/brass-satin'); for (let i = 0; i < 4; i++) across(.026, -.0165 + i * .0085, .110, [[.0004, 0], [.0105, 0], [.0105, .0072], [.0004, .0072]]);
      if (!far) { g.mat(LINE); for (const s of [-1, 1]) g.quad([-.050, s * .0184, .146], s > 0 ? [.092, 0, 0] : [.092, 0, 0], [0, 0, .002], {back: true}); }
    });
    if (!far) { g.mat(LINE); for (const s of [-1, 1]) g.quad([-.076, s * .0622, .006], [.152, 0, 0], [0, 0, .002], {back: true}); }
  },
};
