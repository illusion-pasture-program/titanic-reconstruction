// The two ends of the pneumatic tube in the enquiry office, side by side on one board. Facing it,
// on the left the tube that brings carriers down from the wireless room: a flap under it, held
// shut by the suction, opens under the weight of the carrier. On the right the tube that takes
// them up: a bell mouth with a lid. One pump draws both ways, so the air that comes down the first
// goes over to the second by the short pipe between them.
//
// No picture of this end is known. Made to fit the other end, which is in Titanic's plate, and one
// suction pump (builder's specification by P. Stephenson; 1935 sale of Olympic, lot 3650).
// Axes: wall behind, x into the room, y to the right of who faces it. z 0: end of both tubes.
import {place} from '../core.mjs';
import {OAK} from './_purser-joinery.mjs';

// The delivering end hangs lower than the bell beside it, so that flap and lid clear each other.
// The two stand as far apart as the mouths in the wireless room, .105 to .114 in st0378 (Titanic): one pattern for both ends.
export const TERMINAL = {out: .11, apart: .112, down: -.178, up: -.150, basket: -.34};
const {out: X, apart, down: D, up: U} = TERMINAL, H = apart / 2, R = .0405, AWAY = H - .045; // how far what belongs to the flap has moved out with it
// Wiped with a cloth; bright only where the hand is at it all day, the lip of the bell and its lid.
const B = 'store/brass-satin', BRIGHT = 'store/brass-polished';
// The pin of the flap runs on to the left and carries a hammer. When a carrier throws the flap open
// the hammer swings away from the gong; the spring shuts the flap, and the hammer strikes: so the
// clerk hears that something has come. Inferred: shop tubes had such a bell; that this one had is not known.
export const BELLWORK = {pin: [X - .050, D - .004], gong: [-.121 - AWAY, -.146, .0235], arm: .054};

export default {
  name: 'purser-tube-terminal', label: 'Ends of the pneumatic tube in the enquiry office',
  evidence: 'British inquiry, questions 16644 to 16647: the tube ended in the enquiry office. Its other end: st0378 (Titanic)', status: 'similar', ship: 'shop tubes ashore',
  note: 'No picture of these ends is known. Form after shop tubes worked by suction; the cross pipe follows from one pump drawing both ways.',
  mount: 'wall', up: 1.36, budget: 4200, wear: 1, material: B, options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 4, budget: 500}},
  joints: {down: [X, -H, 0], up: [X, H, 0], send: [X, H, U], drop: [X, -H, D]}, look: [X, 0, -.08], photos: [],
  draw(g, p) {
    const far = p.with.form === 'far', n = far ? 10 : 28, b = far ? 0 : .003; g.step = .5;
    g.mat(OAK); g.box([0, -.150 - AWAY, -.235], [.018, .125 + AWAY, .060], {bevel: far ? 0 : .005});
    g.mat(B);
    const ring = (y, z, r = .0385) => g.at(place(X, y, z), () => g.turn([[r, -.010], [r + .006, -.009], [r + .007, -.006], [r + .007, .006], [r + .006, .009], [r, .010]], n));
    for (const y of [-H, H]) { if (!far) for (const z of [.030, -.012]) ring(y, z); g.box([.018, y - .006, .022], [X - .037, y + .006, .036], {bevel: b / 2}); if (!far) for (const z of [.012, .046]) g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [.018, y, z], flip: false}, () => g.turn([[.0055, 0], [.005, .002], [.002, .0034], [0, .0036]], 10)); if (!far) g.box([.017, y - .013, .004], [.021, y + .013, .054], {bevel: .001}); }
    // The end that delivers: a plain barrel, thickened at its foot where the flap seats.
    g.at(place(X, -H, 0), () => { g.turn(far ? [[R, D], [R, 0]] : [[R - .003, D], [R + .004, D + .0006], [R + .0045, D + .008], [R + .001, D + .012], [R, D + .016], [R, -.004], [.038, 0]], n); if (!far) { g.mat('store/void'); g.turn([[.0372, D + .001], [.0372, 0]].reverse(), n); g.turn([[0, -.02], [.0372, -.02]], n); g.mat(B); } });
    // The end that takes: the barrel opens into a bell.
    g.at(place(X, H, 0), () => { const Q = [[.0444, U], [.0460, U + .0015], [.0458, U + .004], [.0438, U + .012], [.0418, U + .030], [R, U + .050], [R, -.004], [.038, 0]]; g.turn(far ? [Q[1], Q[4], Q[7]] : Q, n); if (!far) { g.turn([[.0444, U], [.0410, U + .012], [.0388, U + .030], [.0375, U + .050], [.0375, -.02]].reverse(), n); g.mat('store/void'); g.turn([[0, -.02], [.0375, -.02]], n); g.mat(B); } });
    // What the flap turns in: its long pin in two lugs, the coil spring that shuts it, with one leg on
    // the board, and the gong that its hammer strikes as it shuts.
    const {pin: [px, pz], gong: [gy, gz, gr]} = BELLWORK;
    g.mat('store/nickel-plate'); g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [.018, gy, gz], flip: false}, () => g.turn(far ? [[gr, .008], [.012, .030], [0, .032]] : [[.004, 0], [.004, .008], [gr - .002, .006], [gr, .0065], [gr, .010], [gr * .93, .017], [gr * .75, .0235], [gr * .5, .0275], [.0055, .0290], [.0050, .0320], [.0004, .0326]], n));
    if (!far) {
      g.mat(B); for (const y of [-.0985 - AWAY, -.0905 - AWAY]) g.box([.017, y - .002, pz - .007], [px + .0055, y + .002, pz + .007], {bevel: .0008});
      const N = 40, turns = 3.5, coil = Array.from({length: N + 1}, (_, i) => { const a = i / N * turns * 2 * Math.PI; return [px - .0062 * Math.cos(a), -.0905 - AWAY + .0040 + .0045 * turns * i / N / 1.3, pz + .0062 * Math.sin(a)]; }); g.mat('store/steel-turned'); g.tube([[.018, coil[0][1], pz + .004], [px - .010, coil[0][1], pz + .003], ...coil], .0010, 6);
    }
    g.mat(B);
    // The way over for the air.
    g.at({X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0], o: [X, 0, -.052], flip: false}, () => g.turn(far ? [[.021, -.012], [.021, .012]] : [[.027, -.0085], [.027, -.005], [.021, -.0035], [.021, .0035], [.027, .005], [.027, .0085]], n));
  },
};

// Flap and lid move with the carrier, so they belong to its machine: purser-tube-way.mjs draws them
// here. `at`: their hinges, `to`: how far they open.
export const flap = {at: [X - .050, -H, D - .004], to: 86, draw(g, far) {
    const n = far ? 10 : 28; g.mat(B); g.at(place(X, -H, D), () => g.turn([[0, -.0065], [.030, -.0065], [.041, -.0045], [.0435, -.0025], [.0435, -.0016], [0, -.0014]], n)); if (far) return; g.mat('store/leather-green'); { const ring = Array.from({length: n}, (_, i) => { const a = i / n * 2 * Math.PI; return [X + .042 * Math.cos(a), -H + .042 * Math.sin(a)]; }); g.fill(ring, ([x, y]) => [x, y, D - .0004]); } g.mat(B); g.box([X - .051, -H - .010, D - .006], [X - .026, -H + .010, D - .0025], {bevel: .001}); g.at({X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0], o: [X - .050, -H, D - .004], flip: false}, () => g.turn([[0, -.082], [.0030, -.082], [.0030, .015], [0, .015]], 10));
    // The moving leg of the spring under the flap, and the hammer on the end of the pin.
    const {pin: [px, pz], gong: [gy], arm} = BELLWORK, y = -.0730 - AWAY; g.mat('store/steel-turned'); g.tube([[px, y, pz - .0062], [px + .010, y + .002, pz - .0052], [px + .030, y + .012, pz - .0048]], .0010, 6);
    g.mat(B); g.at({X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0], o: [px, gy, pz], flip: false}, () => g.turn([[0, -.005], [.0055, -.005], [.0055, .005], [0, .005]], 12)); g.tube([[px, gy, pz + .004], [px - .003, gy, pz + arm * .6], [px - .010, gy, pz + arm]], .0016, 8);
    g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [1, 0, 0], o: [px - .010, gy, pz + arm], flip: false}, () => g.turn([[0, -.0075], [.0045, -.0070], [.0065, -.0045], [.0065, .0045], [.0045, .0070], [0, .0075]], 12));
}};
export const lid = {at: [X - .050, H, U - .003], to: 88, draw(g, far) {
    const n = far ? 10 : 28; g.mat(BRIGHT); g.at(place(X, H, U), () => g.turn([[0, -.0085], [.020, -.0082], [.036, -.0060], [.0446, -.0030], [.0446, -.0012], [0, -.0010]], n)); if (far) return; g.at(place(X + .030, H, U - .0080), () => g.turn([[0, -.020], [.005, -.0190], [.0075, -.0150], [.0060, -.0110], [.0032, -.0070], [.0040, .001]], 12)); g.box([X - .051, H - .011, U - .006], [X - .028, H + .011, U - .0025], {bevel: .001}); g.at({X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0], o: [X - .050, H, U - .003], flip: false}, () => g.turn([[0, -.016], [.0036, -.016], [.0036, .016], [0, .016]], 10));
}};
