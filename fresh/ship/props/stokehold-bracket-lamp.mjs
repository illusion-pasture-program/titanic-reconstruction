// The lamp on the bunker faces and casings of the boiler rooms: a round cast
// box on the plate, half-inch gas barrel straight out, an elbow, and the guarded
// jar of the ship under it. Evidence and sizes: crew/props/stokehold-lamps.md.
import {BOX, CAP, FORMS, IRON, PHOTOS, PIPE, SIDES, WIRE_AT, at, box, dusty, lamp, mm, outward, range} from './_stokehold-lamp.mjs';

const OUT = .20, BEND = 27, FOOT = -(BEND + CAP - 2);                 // foot of the collar below the barrel

export default {
  name: 'stokehold-bracket-lamp', label: 'Stokehold lamp on a bracket',
  evidence: 'Harland & Wolff H1528, Olympic, May 1911: jar and guard; T. M. Johnson, Ship Wiring and Fitting, 1911, p. 51: brackets of half-inch gas barrel for any projection or drop; Aquitania, stokehold, plate in E. G. Diggle, 1930: conduit from above, round box',
  status: 'similar', ship: 'Aquitania',
  note: 'No picture of a lamp in a boiler room of Titanic or Olympic is known. Jar and guard are those of Olympic’s working spaces.',
  mount: 'wall', up: 2.6, budget: 2500, wear: 5, material: IRON,
  options: {form: 'plain', out: OUT, bulb: 'tantalum'},                // out: from the plate to the axis of the lamp, metres
  forms: FORMS, photos: PHOTOS,
  joints: {wire: mm([22, 0, BOX.boss])},
  look: mm([OUT * 1000, 0, FOOT - 60]),
  as: ['machinery/bracket'],

  draw(g, p) {
    const n = SIDES[p.with.form], x = p.with.out * 1000, {bulb} = p.with;
    outward(g, () => box(g, n, 90));
    // Barrel, and the cast elbow with a bead at each mouth.
    g.mat(IRON); g.tube([[BOX.deep + 4, 0, 0], [x - BEND + 2, 0, 0]].map(mm), mm(PIPE), n.pipe);
    const arc = range(0, 90, n.elbow).map(q => { const t = q / 180 * Math.PI; return [x - BEND + BEND * Math.sin(t), 0, -BEND + BEND * Math.cos(t)]; });
    g.tube(arc.map(mm), mm(14.2), n.pipe);
    if (n.small) {
      outward(g, () => g.turn(mm([[PIPE, x - BEND - 7], [16.5, x - BEND - 6.5], [16.5, x - BEND + 1], [13, x - BEND + 2]]), n.pipe));
      at(g, x, 0, -BEND, () => g.turn(mm([[PIPE, -7], [16.5, -6.5], [16.5, 1], [13, 2]]), n.pipe));
    }
    g.tube([[x, 0, -BEND + 2], [x, 0, FOOT + CAP - 4]].map(mm), mm(PIPE), n.pipe);
    dusty(g, n, PIPE, BOX.deep + 9, x - BEND - 7); dusty(g, n, BOX.r, 2, BOX.deep - 12, 40);
    at(g, x, 0, FOOT, () => lamp(g, n, {bulb}));
    g.lamp(mm([x, 0, FOOT - WIRE_AT]), bulb === 'carbon' ? [1, .66, .34] : [1, .72, .42], 1.6, .015, {joint: mm([22, 0, BOX.boss])});
  },
};
