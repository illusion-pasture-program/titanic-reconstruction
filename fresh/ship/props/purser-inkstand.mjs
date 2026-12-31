// The dark inkstands on the writing stands before the enquiry office. In the one photograph two
// show as dense black shapes about .15 broad and .19 high, ragged, with a shoulder to one side and
// something like two feet. No rocker blotter (too low), call bell (too low), calendar stand (square)
// or lamp (taller, a stem) fits that outline, and nothing in the plate says what it is: UNKNOWN.
// What stands here is therefore the plainest thing that belongs on a stand made for writing: a
// japanned tray on four feet, one square glass well with a hinged brass lid, a rest with a pen.
// Lower than the shape in the plate. Two forms before this one are gone: a tray with two wells, and
// a tilting "snail" well that explained the outline but was a guess that drew the eye.
// Axes: x toward the writer, y across, z up. crew/props/purser.md.
import {place} from '../core.mjs';

const IRON = 'store/iron-japanned', BRASS = 'store/brass-satin', W = .027, X = -.014, Z0 = .020, Z1 = .062, HINGE = [X - W - .003, 0, Z1 + .006];

export default {
  name: 'purser-inkstand', label: 'Inkstand of the enquiry office',
  evidence: 'Olympic, enquiry office, photograph of the 1920s (found/purser/olympic_first_office_C.jpg): a dark object on two of the stands, not to be made out', status: 'inferred',
  note: 'What the dark object of the photograph is, is unknown. A plain inkstand of the time stands in its place, because these are stands for writing; it does not claim the outline of the plate.',
  mount: 'table', budget: 2600, wear: 1, solid: true /* light on its own faces: the office's day was on all six sides */, material: IRON, options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 3, budget: 500}},
  joints: {pen: [.040, 0, .036]}, look: [0, 0, .04],
  moving: {lid: {how: 'turn', at: HINGE, axis: [0, 1, 0], from: -105, to: 0, rest: 0}},
  photos: [{file: 'found/purser/olympic_first_office_C.jpg', crop: [640, 370, 710, 430], note: 'The dark object on a stand, Olympic', light: 'lamp'}],
  draw(g, p) {
    const far = p.with.form === 'far', n = far ? 8 : 18, b = far ? 0 : .002; g.step = .3; g.mat(IRON);
    // The tray: a plate with a raised rim, on four turned feet.
    g.box([-.056, -.086, .007], [.056, .086, .0155], {bevel: b});
    for (const [p0, p1] of [[[-.056, -.086], [-.051, .086]], [[.051, -.086], [.056, .086]], [[-.051, -.086], [.051, -.081]], [[-.051, .081], [.051, .086]]]) g.box([...p0, .0155], [...p1, .0205], {bevel: far ? 0 : .001, skip: '-z'});
    if (!far) for (const x of [-.044, .044]) for (const y of [-.074, .074]) g.at(place(x, y, 0), () => g.turn([[.0004, 0], [.006, 0], [.008, .003], [.006, .0075]], 10));
    // The seat that holds the well, and the well: thick glass, the ink a dark body in it.
    g.box([X - W - .004, -W - .004, .0155], [X + W + .004, W + .004, Z0 + .004], {bevel: b, skip: '-z'});
    if (far) { g.mat('store/ink-black'); g.box([X - W, -W, Z0 + .004], [X + W, W, Z1], {skip: '-z'}); } else {
      g.mat('store/ink-black'); g.box([X - W + .006, -W + .006, Z0 + .009], [X + W - .006, W - .006, Z0 + .029], {});
      g.mat('store/glass-clear'); g.box([X - W, -W, Z0 + .004], [X + W, W, Z1 - .004], {bevel: .003, skip: '+z'}); g.quad([X - W + .003, -W + .003, Z1 - .004], [2 * W - .006, 0, 0], [0, 2 * W - .006, 0], {step: .3});
    }
    // The brass collar with its half of the hinge.
    g.mat(BRASS); g.at(place(X, 0, 0), () => g.turn([[.022, Z1 - .004], [.022, Z1 + .002], [.019, Z1 + .003]], n));
    if (!far) { g.box([HINGE[0] - .002, -.004, Z1 - .002], [X - .020, .004, Z1 + .002], {bevel: .0005}); g.mat('store/ink-black'); g.at(place(X, 0, 0), () => g.turn([[.019, Z1 + .001], [.0004, Z1 + .001]], n)); }
    // The rest, two notched arms, and a pen of the company lying in it: wooden holder, steel nib.
    g.mat(IRON);
    for (const y of [-.052, .052]) { g.box([.030, y - .0025, .0155], [.050, y + .0025, .030], {bevel: far ? 0 : .001, skip: '-z'}); if (!far) for (const x of [.0315, .0485]) g.box([x - .0015, y - .0025, .030], [x + .0015, y + .0025, .037], {bevel: .0005, skip: '-z'}); }
    g.mat('store/mahogany-dark'); g.tube([[.040, -.078, .0345], [.040, -.02, .0345], [.040, .062, .0345]], t => .0028 + .0014 * t, far ? 5 : 8, {caps: true});
    if (!far) { g.mat('store/steel-worn'); g.tube([[.040, .061, .0345], [.040, .076, .0345], [.040, .092, .0340]], t => [.0036, .0028, .0006][Math.round(t * 2)], 7, {caps: true}); }
    p.move('lid', () => { g.mat(BRASS); g.at(place(X, 0, Z1 + .004), () => g.turn([[.0004, 0], [.0235, 0], [.0245, .002], [.0235, .005], [.014, .010], [.005, .012], [.0035, .016], [.005, .019], [.0004, .021]], n)); if (!far) g.box([HINGE[0] - .002, -.0075, Z1 + .0042], [X - .021, .0075, Z1 + .0075], {bevel: .0005}); });
  },
};
