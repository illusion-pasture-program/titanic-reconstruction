// Table telephone of the purser's offices: the "candlestick" of the time, with the receiver on a
// hook at its left. An officer holds one in the photograph of Olympic's second-class office (E deck,
// 1920s, found/purser/olympic_second_office_E.jpg). That the enquiry office had a line to the ship's
// exchange is reported; that it was this pattern is inferred. crew/props/purser.md.
//
// How it works: lifting the receiver lets the hook spring up; that calls the exchange.
// Axes: x toward the speaker, y to his right, z up; origin under the middle of the foot.
import {place} from '../core.mjs';
import {works} from '../works.mjs';

const BLACK = 'store/black-paint-cast', NICKEL = 'store/nickel-plate', H = .268, HOOK = [0, 0, .214], HANG = -.070, LIFT = .070;
const lying = (o, d = [1, 0, 0]) => ({X: [0, 1, 0], Y: d[0] ? [0, 0, 1] : [1, 0, 0], Z: d, o, flip: false});

export default {
  name: 'purser-telephone', label: 'Table telephone',
  evidence: 'olympic_second_office_E.jpg: an officer with a candlestick telephone', status: 'sister', ship: 'Olympic',
  note: 'The photograph is of the 1920s and of the second-class office. Sizes by eye from telephones of the kind.',
  mount: 'table', budget: 2600, wear: 1, material: BLACK, options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 3, budget: 600}},
  joints: {line: [-.066, 0, .008]}, look: [0, 0, .14], photos: [],
  works: works({
    parts: {receiver: {slide: [0, 0, 1]}, hook: {turn: [1, 0, 0], at: HOOK}},
    links: [{name: 'the spring under the hook', cam: ['receiver', 'hook'], law: [[-1, 0], [0, 0], [.008, -7], [1, -7]]}],
    touch: [['hook', 'frame', 'its pin in the stem', {at: HOOK, r: .024}], ['receiver', 'hook', 'it hangs in the fork', {at: [0, HANG, .216], r: .024}], ['receiver', 'frame', 'its cord', {at: [0, HANG, .115], r: .020}]],
    driver: {part: 'receiver', unit: 'metres', from: 0, to: LIFT, rest: 0, secs: .5, by: 'lifted by hand'},
  }),
  draw(g, p) {
    const far = p.with.form === 'far', n = far ? 10 : 26, few = far ? 6 : 14; g.step = .5;
    g.mat(BLACK); g.turn(far ? [[.066, 0], [.064, .016], [.020, .034], [.011, .05], [.011, H - .03], [0, H - .03]] : [[.066, 0], [.0675, .003], [.0670, .012], [.0600, .018], [.0420, .023], [.0240, .031], [.0150, .044], [.0115, .062], [.0110, .150], [.0125, .186], [.0160, .196], [.0160, .232], [.0125, .238], [.0110, H - .030], [0, H - .028]], n);
    // The speaking piece: a round case, tilted up a little, with a horn of hard rubber.
    g.mat(far ? BLACK : NICKEL); g.at(place(0, 0, H, 0, {tilt: 0}), () => g.at(lying([.004, 0, 0]), () => { g.turn([[0, -.030], [.024, -.030], [.031, -.022], [.033, -.012], [.033, .004], [.029, .008], [.012, .009]], n); g.mat(BLACK); g.turn([[.010, .008], [.012, .016], [.018, .028], [.027, .038], [.029, .041], [.0275, .042], [.017, .030], [.009, .014], [0, .012]], n); }));
    if (!far) { g.mat(NICKEL); g.box([-.006, -.013, H - .040], [.006, .013, H - .024], {bevel: .002}); g.mat('store/baize-green'); g.fill(Array.from({length: n}, (_, i) => [.064 * Math.cos(i / n * 2 * Math.PI), .064 * Math.sin(i / n * 2 * Math.PI)]), ([x, y]) => [x, y, .0004], {flip: true}); }
    // The cord from the receiver to the foot, covered with green silk; the line goes down behind.
    g.mat('store/baize-green'); g.tube([[.004, HANG, .122], [.012, HANG - .012, .085], [.020, HANG - .024, .045], [.012, HANG - .018, .022], [0, -.058, .012]], .0024, far ? 3 : 6);
    p.move('hook', () => { g.mat(NICKEL); g.tube([[0, -.012, HOOK[2]], [0, HANG + .020, HOOK[2]]], .0036, few / 2 | 0 || 3, {caps: true}); for (const s of [-1, 1]) g.tube([[0, HANG + .021, HOOK[2]], [s * .013, HANG + .014, HOOK[2]], [s * .014, HANG - .008, HOOK[2] + .002]], .0028, far ? 3 : 6, {caps: true}); });
    p.move('receiver', () => { g.mat(BLACK); g.at(place(0, HANG, 0), () => { g.turn(far ? [[0, .118], [.012, .120], [.011, .200], [.029, .240], [.029, .252], [0, .252]] : [[0, .116], [.009, .117], [.0125, .121], [.0120, .150], [.0105, .200], [.0130, .212], [.0165, .220], [.0260, .232], [.0290, .238], [.0295, .250], [.0270, .254], [.0060, .249], [0, .249]], n); if (!far) { g.mat(NICKEL); g.turn([[.0110, .200], [.0120, .201], [.0120, .208], [.0125, .209]], n); } }); });
  },
};
