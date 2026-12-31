// The water closet of the first class: a pan like a column, with a moulded foot bolted down over a
// square metal plate, a thick rolled rim, a mahogany seat with an arched front, and a flushing valve
// on the wall. After a picture of a first-class closet on Olympic (1912). crew/props/wc-first.md.
import {closet, lever, seat, joints, moving, SOIL as S0} from './_closet.mjs';

// The front of the board: straight sides, then an ogee up to the middle.
const ogee = Array.from({length: 17}, (_, i) => { const t = -1 + i / 8; return [.512 + .128 * (1 + Math.cos(Math.PI * t)) / 2, .198 * t]; });
const S = {
  metal: 'store/gunmetal', rim: [.428, .222, .184, 2.1, 2.3, .042], hole: [.440, .150, .118, 2.05],
  ware: [[S0, .160, .160, .007], [S0, .163, .163, .020], [S0, .158, .158, .034], [S0, .146, .146, .040], [S0, .146, .146, .050], [S0, .138, .138, .057], [S0 + .002, .104, .104, .068], [S0 + .006, .090, .090, .095], [S0 + .012, .088, .086, .160], [S0 + .024, .106, .098, .215], [S0 + .050, .158, .136, .285], [S0 + .066, .184, .154, .322], [S0 + .072, .190, .160, .334], [S0 + .078, .204, .170, .340], [S0 + .080, .206, .172, .354], [S0 + .082, .200, .166, .364]],
  far: [0, 2, 6, 9, 12, 15], sharp: [3, 12, 14], bolts: [45, 135, 225, 315].map(a => [.124 * Math.cos(a * Math.PI / 180), .124 * Math.sin(a * Math.PI / 180), .058]),
  seat: {wood: 'store/mahogany', thick: .024, hole: [.425, .145, .115, .108], line: [[.190, -.203], ...ogee, [.190, .203]], corners: [[.190, -.203], [.512, -.198], [.512, .198], [.190, .203]], buffers: [[.535, .085], [.400, .158]]},
};
export default {
  name: 'wc-first', label: 'Water closet, first class', status: 'sister', ship: 'Olympic', mount: 'floor',
  evidence: 'Olympic, first-class water closet, 1912 (titanic-references/other/gaps-wash/ms-12, a copy redrawn by computer: taken for the form only); The Shipbuilder 1911 on the sanitary main and the flushing valves',
  note: 'Seen: pan like a column, moulded foot with bolts, square plate, rolled rim, seat with straight sides, arched front and strap hinge, white valve with a hanging lever at the left, no cistern. Inferred: sizes, by the height of a seat; the trap inside the foot. In the picture the pipe comes from overhead; here the sanitary main reaches the valve along the wall from below.',
  budget: 3900, wear: 0, solid: true, material: 'store/porcelain', options: {form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 1.2, budget: 11000}, far: {with: {form: 'far'}, at: 6, budget: 780}},
  joints, moving, look: [.35, 0, .36],
  photos: [{file: 'other/gaps-wash/ms-12-RMSOlympic-FirstClassWaterCloset-1912.jpg', crop: [100, 900, 700, 1924], note: 'Olympic, 1912; redrawn by computer', light: 'day'}],
  draw(g, p) {
    const {form} = p.with, r = .172, far = form === 'far'; g.mat('store/gunmetal'); g.box([S0 - r, -r, 0], [S0 + r, r, .007], {bevel: far ? 0 : .0015, skip: '-z'});
    if (!far) for (const x of [-1, 1]) for (const y of [-1, 1]) g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [S0 + x * .150, y * .150, .007], flip: false}, () => g.turn([[.011, 0], [.010, .004], [.006, .007], [.0005, .008]], form === 'near' ? 10 : 5));
    closet(g, form, S); lever(g, p, form, S); seat(g, p, form, S);
  },
};
