// The lamp that hangs in the boiler rooms: a round cast box overhead, half-inch
// gas barrel of any length, and the guarded jar of the ship at its foot. With
// `dish: true` a bare bulb under a flat enamelled dish, for the middle of the
// alley. Evidence and sizes: crew/props/stokehold-lamps.md.
import {BOX, CAP, DUST, FORMS, IRON, PHOTOS, PIPE, SIDES, WIRE_AT, at, box, lamp, mm} from './_stokehold-lamp.mjs';

const BAR = [75, 10], STEM = .225, foot = stem => -(BOX.deep + stem * 1000 + CAP - 12);  // the barrel goes 12 into the socket

export default {
  name: 'stokehold-hanging-lamp', label: 'Stokehold lamp',
  evidence: 'Harland & Wolff H1528, Olympic, May 1911: jar and guard; T. M. Johnson, Ship Wiring and Fitting, 1911, p. 51 and Fig. 27, 1: hung on half-inch gas barrel of any length; Aquitania, stokehold, two plates in E. G. Diggle, 1930: such lamps in place, and the round box',
  status: 'similar', ship: 'Aquitania',
  note: 'No picture of a lamp in a boiler room of Titanic or Olympic is known. Jar and guard are those of Olympic’s working spaces.',
  mount: 'ceiling', budget: 2000, wear: 5, material: IRON,
  options: {form: 'plain', stem: STEM, dish: false, bar: 0, bulb: 'tantalum'},   // stem in metres; bar: length of a flat bar along y to hang it from, between two boilers; bulb: carbon near the engines
  forms: FORMS, photos: PHOTOS,
  joints: {wire: mm([0, -BOX.boss, -22])},
  look: mm([0, 0, foot(STEM) - 60]),
  as: ['machinery/lamp'],

  draw(g, p) {
    const n = SIDES[p.with.form], {stem, dish, bulb, bar} = p.with, z = foot(stem);
    // The box hangs head down: turned over about x, so its boss points to -y.
    g.at({X: [1, 0, 0], Y: [0, -1, 0], Z: [0, 0, -1], o: [0, 0, 0]}, () => box(g, n, 90));
    g.mat(IRON); if (bar) {
      // A flat bar from one side of a gap to the other, its ends turned up, dust on top.
      const w = bar / 2, [a, b] = BAR.map(v => v / 1000);
      g.box([-a / 2, -w, 0], [a / 2, w, b], {bevel: n.small ? .001 : 0, step: .4});
      for (const s of [-1, 1]) g.box([-a / 2, s > 0 ? w - b : -w, b], [a / 2, s > 0 ? w : -w + b, .07], {bevel: n.small ? .001 : 0});
      g.mat(DUST); g.quad([-a / 2 + .006, -w + b, b + .0012], [a - .012, 0, 0], [0, bar - 2 * b, 0], {step: .4}); g.mat(IRON);
    }
    const top = -BOX.deep - 4, low = z + CAP - 2, k = Math.max(1, Math.round((top - low) / 400));
    g.tube(Array.from({length: k + 1}, (_, i) => mm([0, 0, top + (low - top) * i / k])), mm(PIPE), n.pipe);
    at(g, 0, 0, z, () => lamp(g, n, {bulb, dish}));
    g.lamp(mm([0, 0, z - WIRE_AT * (dish ? 1.5 : 1)]), bulb === 'carbon' ? [1, .66, .34] : [1, .72, .42], dish ? 2.4 : 1.6, .015, {joint: mm([0, -BOX.boss, -22])});
  },
};
