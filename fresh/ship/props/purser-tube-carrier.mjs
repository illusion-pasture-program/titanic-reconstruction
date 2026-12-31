// A carrier of the pneumatic tube between the enquiry office and the wireless room: a brass shell
// with a felt ring at each end and a lid that swings aside on one rivet. The message lies rolled
// in it. Upright, foot at z 0; it travels lid last.
//
// No carrier of these ships is known. Form after the carriers of shop tubes of the time (Lamson,
// Reid), measured to our tube: bore .070 and bends of .60, which a stiff body .15 long passes with
// .004 to spare (tests/fresh-purser-tube.test.js).
import {place} from '../core.mjs';

export const CARRIER = {long: .150, body: .0265, felt: .0338};
const {long: L, body: R, felt: F} = CARRIER, B = 'store/brass-lacquered';

export default {
  name: 'purser-tube-carrier', label: 'Carrier of the pneumatic tube',
  evidence: 'Carriers of shop tubes of about 1910; the tubes themselves: st0378 (Titanic), 1935 Olympic sale, lot 3650', status: 'similar', ship: 'shop tubes ashore',
  note: 'That messages went in carriers follows from the tubes. The form is that of shop tubes of the time.',
  mount: 'table', budget: 1800, wear: 1, material: B, options: {form: 'plain', paper: true}, forms: {far: {with: {form: 'far'}, at: 3, budget: 240}},
  joints: {paper: [0, 0, L - .004]}, look: [0, 0, L / 2], photos: [],
  moving: {lid: {how: 'turn', at: [0, .0205, L], axis: [0, 0, 1], from: 0, to: 150, rest: 0}},
  draw(g, p) {
    const far = p.with.form === 'far', n = far ? 8 : 24; g.step = .5;
    const felt = (z0, z1) => { g.mat('store/baize-green'); g.turn([[R - .002, z0], [F - .001, z0 + .0006], [F, z0 + .003], [F, z1 - .003], [F - .001, z1 - .0006], [R - .002, z1]], n); };
    g.mat(B); g.turn(far ? [[0, .002], [R, .002], [R, L - .002]] : [[0, 0], [R - .004, 0], [R - .001, .0012], [R, .004], [R, .010]], n);
    if (!far) { g.turn([[R, .030], [R, L - .034]], n); for (const z of [.031, L - .038]) g.turn([[R, z], [R + .0012, z + .001], [R + .0012, z + .003], [R, z + .004]], n); g.turn([[R, L - .012], [R + .0008, L - .010], [R + .0008, L - .001], [R - .0008, L - .0005], [R - .0010, L - .060]], n); g.mat('store/void'); g.turn([[R - .0010, .012], [0, .012]].reverse(), 12); }
    felt(.010, .030); felt(L - .034, L - .012);
    if (p.with.paper && !far) { g.mat('store/paper-cream'); const rows = [], turns = 2.4; for (let i = 0; i <= 40; i++) { const a = i / 40 * turns * 2 * Math.PI, r = .017 + .0045 * i / 40, q = [r * Math.cos(a), r * Math.sin(a)]; rows.push([[...q, .013], [...q, L - .006]]); } g.loft(rows, {both: true, uv: (i, j) => [i * .003, j * .13]}); }
    p.move('lid', () => { g.mat(B); g.turn(far ? [[R, L - .002], [R, L], [0, L]] : [[0, L + .0002], [R - .0005, L + .0002], [R + .0005, L + .0008], [R + .0005, L + .0018], [R - .001, L + .0024], [0, L + .0026]], n); if (far) return; g.at(place(0, .0205, L + .0024), () => g.turn([[.0034, 0], [.0030, .0012], [.0016, .0019], [0, .0021]], 10)); g.at(place(0, -.0205, L + .0024), () => g.turn([[.0028, 0], [.0018, .003], [.0030, .006], [.0022, .0085], [0, .009]], 10)); });
  },
};
