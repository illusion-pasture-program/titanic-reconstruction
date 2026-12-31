// A teak box with three accumulator cells, 6 volts, for the filaments of the valve receiver.
// Two stand on the shelf at the left of the plate; one feeds the valves while the other is
// charged. Lid with a lip, and at the front a round two-pole plug with its twisted flex.
//
// Titanic's plate gives .214 across and .24 high at the front of the shelf, and by its right
// end .19 deep. Each is good to a tenth.
import {BRASS, EBONITE, out, screw} from './_marconi.mjs';

const W = .208, D = .186, H = .236, WOOD = 'store/teak';

export default {
  name: 'marconi-battery-box', label: 'Accumulator box of the valve receiver',
  evidence: 'st0378 and its uncropped print, AWA Review 25 (2012), Figs 1 and 23; use and wood from the text there', status: 'photograph',
  note: 'Size and lid from the plate, within a tenth. Joints of the boards, handle and the inner form of the plug are inferred; the cells are not drawn.',
  mount: 'table', budget: 2200, wear: 2, material: WOOD,
  options: {}, joints: {flex: [D / 2 + .034, -.012, .186]}, look: [D / 2, 0, .12], moving: {},
  photos: [{file: 'evidence/video-every-picture/sources/st0378__commons.jpg', crop: [0, 250, 370, 500], note: 'Titanic, st0378', light: 'day'}],
  draw(g) {
    g.step = .2; const X = D / 2, Y = W / 2; g.mat(WOOD);
    g.box([-X, -Y, .004], [X, Y, H - .016], {bevel: .0015, grain: 1}); g.box([-X - .004, -Y - .004, H - .017], [X + .004, Y + .004, H], {bevel: .003, grain: 1}); g.box([-X + .01, -Y + .01, 0], [X - .01, Y - .01, .005], {skip: '+z'});
    // Combed corners: the ends of the side boards show in the front.
    g.mat('store/teak-scrubbed'); for (const s of [1, -1]) for (let i = 0; i < 5; i++) g.quad([X + .0003, s * Y - (s > 0 ? .012 : 0) + .0005 * -s, .014 + i * .042], [0, .0115, 0], [0, 0, .021]);
    // Plug: an ebonite disc on the box and the cap with its nose.
    g.mat(EBONITE); g.at(out(X, -.012, .186), () => g.turn([[.030, 0], [.030, .005], [.028, .007], [.022, .007], [.022, .018], [.020, .021], [.011, .022], [.0095, .034], [.004, .036], [0, .036]], 26)); for (const a of [-.024, .024]) screw(g, out(X + .0071, -.012 + a, .186), .0024, a * 40);
    g.mat(BRASS); for (const y of [-.05, .05]) { g.box([-X - .005, y - .010, H - .040], [-X, y + .010, H - .012], {bevel: .0006}); }
    // Drop handle of brass at the end.
    for (const s of [1, -1]) { for (const x of [-.032, .032]) g.box([x - .007, s * Y, .148], [x + .007, s * (Y + .004), .166], {bevel: .0008}); g.tube([[-.032, s * (Y + .005), .157], [-.032, s * (Y + .007), .132], [-.026, s * (Y + .008), .124], [.026, s * (Y + .008), .124], [.032, s * (Y + .007), .132], [.032, s * (Y + .005), .157]], .0026, 7, {caps: true}); }
  },
};
