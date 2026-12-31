// An aerial plug-socket (P1, P2 of the makers' diagram): a cone-shaped wooden pillar on a
// round flange, with a brass socket at its point. A sprung lead coils round the cone and the
// plug on it is put into one socket or the other: coil for sending, receiver for listening.
//
// Flange .150 across, from the plate; cone, grooves and socket after the sister room,
// AWA Review 25, Fig. 3. Two hang over the coil in Titanic's uncropped plate.
import {BRASS, out, screw, TAU} from './_marconi.mjs';

const L = .105;
export default {
  name: 'marconi-socket', label: 'Aerial plug-socket on its wooden pillar',
  evidence: 'st0378 uncropped, AWA Review 25 (2012), Fig. 1, and Fig. 3 for its side view', status: 'photograph',
  note: 'Diameter from the plate, length (.105) and the turns of the lead from the sister room within a fifth.',
  mount: 'wall', up: 1.22, budget: 2600, wear: 1, material: 'store/mahogany-dark',
  options: {lead: true}, joints: {plug: [L + .035, 0, 0], back: [0, 0, 0]}, look: [.06, 0, 0], moving: {},
  photos: [{file: 'evidence/video-every-picture/sources/st0378__commons.jpg', crop: [860, 460, 1060, 640], note: 'Titanic, st0378', light: 'day'}],
  draw(g, p) {
    g.step = .1; g.mat('store/mahogany-dark'); g.at(out(0, 0, 0), () => g.turn([[.075, 0], [.075, .010], [.072, .014], [.052, .016], [.050, .020], [.030, L - .006], [.027, L], [0, L]], 36));
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; screw(g, out(.0136, .063 * Math.sin(a), .063 * Math.cos(a)), .0045, a); }
    g.mat(BRASS); g.at(out(L - .001, 0, 0), () => g.turn([[.016, 0], [.016, .004], [.0105, .006], [.0105, .024], [.008, .026], [.0065, .034], [.0045, .035], [.0045, .010]], 18));
    if (!p.with.lead) return;
    const n = 78, line = Array.from({length: n + 1}, (_, i) => { const t = i / n, x = .024 + t * (L - .034), r = .0535 - (.0535 - .0325) * (x - .02) / (L - .026); return [x, r * Math.sin(t * 6 * TAU), r * Math.cos(t * 6 * TAU)]; });
    g.mat('store/rubber-black'); g.tube(line, .0032, 5, {caps: true});
  },
};
