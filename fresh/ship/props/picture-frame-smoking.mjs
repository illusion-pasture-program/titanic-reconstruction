// Frame of the picture over the fire of the first-class smoking room.
//
// H1548 straightened by its camera: a plain moulding .12 broad in the dark wood of the wall, and a narrow light slip at
// the picture. The carving round it is on the wall: smoking-carving.mjs. crew/props/picture-frame-smoking.md.

// Out from the edge of the picture, and out of the wall. The picture lies .030 out.
const WOOD = [[.120, 0], [.120, .020], [.113, .026], [.104, .028], [.094, .040], [.076, .054], [.056, .058], [.040, .052], [.031, .042], [.027, .040], [.018, .040], [.018, .034]];
const SLIP = [[.018, .038], [.014, .041], [.008, .040], [.002, .035], [-.004, .034], [-.004, .024]];

export default {
  name: 'picture-frame-smoking', label: 'Frame over the fire of the smoking room',
  evidence: 'H&W H1548; sale of 1935, lot 3512', status: 'sister', ship: 'Olympic',
  note: 'Breadths from H1548, good to .01. Section, and that the light slip is gilt, inferred.',
  mount: 'wall', up: 2.1, budget: 400, wear: 1, material: 'store/mahogany-dark',
  options: {width: 1.727, height: .787},
  look: [.03, .8, .3],
  photos: [{file: 'harland-wolff/H1548.jpg', crop: [545, 385, 690, 490], note: 'In its place, Olympic', light: 'lamp'}],

  draw(g, p) {
    const {width: w, height: h} = p.with, a = w / 2, b = h / 2, rect = o => [[-a - o, -b - o], [a + o, -b - o], [a + o, b + o], [-a - o, b + o]];
    const side = (k, t, [o, d]) => { const [p0, q0] = rect(o)[k], [p1, q1] = rect(o)[(k + 1) % 4]; return [d, p0 + (p1 - p0) * t, q0 + (q1 - q0) * t]; };
    const strip = (line, crease) => { for (let k = 0; k < 4; k++) g.loft([0, 1].map(t => line.map(q => side(k, t, q))), {creaseCol: crease, flip: true}); };
    g.mat('store/mahogany-dark'); strip(WOOD, [1, 2, 3, 8, 9, 10]);
    g.mat('store/gilt-old'); strip(SLIP, [1, 4]);
  },
};
