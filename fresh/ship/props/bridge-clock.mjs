// Clock of the wheelhouse, a dial of the Magneta set: a broad turned ring, dark, with six screws, round a
// white dial with Roman figures, a spade for the hour and a plain bar for the minute.
//
// The Electrician, 4 August 1911, Fig. 17, shows it on Olympic over the telephones; .35 over all by the
// telephones beside it. Hichens speaks of two clocks in Titanic's wheelhouse (British inquiry q944); the
// second is taken to be a fellow. It goes by the record of the night (bridge/clocks.mjs): 23:40 at the
// blow, and it stops with the master clocks when the sea is in the chart room. Depth inferred.
// Page: crew/props/bridge-instruments.md.
import {works} from '../works.mjs';
import {STRUCK, clockHands, clockwork, glass, romanDial, roundCase} from '../bridge/clocks.mjs';
import {screw} from '../bridge/instruments.mjs';
import {BRASS} from '../bridge/shapes.mjs';

const R = .121, X = .050;
export default {
  name: 'bridge-clock', label: 'Clock of the wheelhouse, Magneta', evidence: 'The Electrician, 4 August 1911, Fig. 17 (Olympic, wheelhouse); R. Hichens, British inquiry q944', status: 'sister', ship: 'Olympic', note: 'Depth inferred', mount: 'wall', up: 2.13, budget: 5500, wear: 1, material: 'store/ebonised',
  options: {form: 'plain', hour: STRUCK}, forms: {far: {with: {form: 'far'}, at: 5, budget: 700}}, joints: {cable: [.012, 0, -.168]}, look: [X, 0, 0], works: works(clockwork([X, 0, 0])),
  photos: [{file: 'found/bridge-instruments/el-661a-WheelHouseTelephones.jpg', crop: [1023, 145, 1263, 395], note: 'Olympic, Fig. 17', light: 'day', eye: [3, 0, 0], target: [0, 0, 0], fov: 7.6}],
  draw(g, p) {
    const far = p.with.form === 'far'; g.step = .3; g.mat('store/ebonised');
    roundCase(g, far ? [[.175, 0], [.175, .020], [.150, .044], [.128, .056], [.122, .056], [.122, X]] : [[.172, 0], [.1755, .003], [.1755, .016], [.1720, .021], [.1660, .0225], [.1640, .0260], [.1580, .0340], [.1480, .0405], [.1400, .0425], [.1380, .0465], [.1355, .0535], [.1330, .0575], [.1270, .0590], [.1245, .0582]], far ? 18 : 56);
    // Within the dark ring only a thin bright edge; screws at the quarters, and two at the foot (the picture shows six).
    if (!far) { g.mat(BRASS); roundCase(g, [[.1247, .0580], [.1240, .0586], [.1222, .0570], [.1215, .0540], [.1215, X - .001]], 56); for (const [i, d] of [0, 90, 180, 270, 135, 225].entries()) { const a = d * Math.PI / 180, r = i < 4 ? .1525 : .1500; screw(g, .0375, r * Math.sin(a), r * Math.cos(a), i < 4 ? .0052 : .0040, 30 + 50 * i); } }
    romanDial(g, R, X, {far, h: R * .19}); clockHands(g, p, R, X + .0008, p.with.hour, {far, bar: true}); glass(g, R + .001, .0560, .002, far);
  },
};
