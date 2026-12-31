// The transmitter of the helm indicators: a box on the deckhead abaft the rudder head, whose spindle
// is turned by a link of two equal arms, so that it shows the same angle as the rudder.
// The Shipbuilder 1911, p. 124, has the indicators worked from the rudder head; the form is inferred.
import {STOCK} from './numbers.mjs';
import {place, drum, box, slab, rodTo, ring, soft, studs, CAST, OILED, FORGED, NUT, BRASS} from './shapes.mjs';

// The link runs over the head of the stock, 1.845, and under the beam at x -.69, 1.89. The box hangs
// between that beam and the next, from the plating.
export const HEAD = 1.868, ARM = .16, BACK = .86; // the two bars it hangs by are drawn by trades/steering.mjs, up to the plating; height of the link, length of the arms, how far abaft the stock
export const BOX = {at: [STOCK - BACK, 0, 2.02], pin: [STOCK, ARM, HEAD], own: [STOCK - BACK, ARM, HEAD]};
export function drawTransmitter(g, p) {
  const far = p.with.form === 'far', n = far ? 8 : 18, x = STOCK, u = STOCK - BACK;
  const arm = r => slab(g, soft([[-r, -r], [r, -r], [.020, ARM + .020], [-.020, ARM + .020]], far ? 0 : .016, 4), 1.879, 1.891, {step: 1}), pin = () => { g.mat(NUT); if (!far) g.at(place(0, ARM, 0), () => drum(g, .009, 1.857, 1.895, 10)); };
  p.move('rudder', () => g.at(place(x, 0, 0), () => { g.mat(FORGED); drum(g, .05, 1.82, 1.880, n); arm(.045); pin(); }));
  p.move('rod', () => { g.mat(OILED); rodTo(g, [x - .018, ARM, HEAD], [u + .018, ARM, HEAD], .0065, far ? 5 : 10); if (!far) for (const q of [x, u]) g.at(place(q, ARM, 0), () => slab(g, ring(.020, 14), 1.860, 1.876, {holes: [ring(.0095, 10)]})); });
  p.move('spindle', () => g.at(place(u, 0, 0), () => { g.mat(FORGED); arm(.032); pin(); g.mat(OILED); drum(g, .014, 1.885, 1.95, n); }));
  g.at(place(u, 0, 0), () => {
    g.mat(CAST); g.turn([[.016, 1.935], [.03, 1.935], [.03, 1.95], [.085, 1.955], [.095, 1.965], [.095, 2.045], [.085, 2.055], [0, 2.06]], n + 6);
    if (!far) { g.mat(NUT); g.at(place(0, 0, 2.054), () => studs(g, .07, 6, .007, .010)); g.mat(BRASS); for (const s of [1, -1]) rodTo(g, [0, s * .088, 2.0], [0, s * .115, 2.0], .014, 10); }
  });
}
