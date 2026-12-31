// What worked the steam whistles from the wheelhouse: an electric hand switch, an automatic timer for
// fog, and the lanyard. It hangs from the ceiling; its face looks along x.
//
// Told: the whistles were "electrically actuated on the Willett Bruce system", with automatic control
// (British report); the two on funnels 1 and 2 sounded. The switch and timer that Chadburns made for the
// same system are in the Science Museum (co55664, co55665: a round brass switch with a ball-ended lever,
// OFF and ON, 180 by 110 by 190 mm; an iron timing box with START, STOP and FOG SIGNAL), but of 1954.
// So the kind is documented and the form inferred. A lanyard beside the electric gear was the custom;
// none is told of here. How the timer goes, inferred: a disc turns once in two minutes and a finger that
// rides on it closes the contact while a raised part of the rim goes by, some seven seconds, as the
// rule of the road asked of a steamer in fog. That night there was none, and it stood.
// Page: crew/props/bridge-instruments.md.
import {works} from '../works.mjs';
import {BRASS, DIAL, GUN, INK, IRON, PI, SATIN, STEEL, lathe, rod} from '../bridge/shapes.mjs';
import {LEAD, screw} from '../bridge/instruments.mjs';
import {ahead} from '../steering/shapes.mjs';
import {place} from '../core.mjs';
import {line, plate, round, tick} from './_engine-letters.mjs';

const OUT = [1, 0, 0], UP = [0, 0, 1], RAD = PI / 180, X = .070, ZB = -.440; // face of the timer's box; middle of its height
const DISC = [X - .022, -.060, ZB + .020], R0 = .046, R1 = .051, WARD = 21; // seven seconds of 120 are 21 degrees
const FINGER = [DISC[0], DISC[1], DISC[2] + R0 + .0035], HAND = [X + .026, .160, ZB + .010], START = [X, .058, ZB - .072], PULL = -.62;
const law = [[0, 0], [360 - WARD - 6, 0], [360 - WARD, R1 - R0], [357, R1 - R0], [360, 0]];
export default {
  name: 'bridge-whistle', label: 'Whistle switch and fog timer', evidence: 'British report on the Willett Bruce system and its automatic control; Science Museum co55664 and co55665 (Chadburns, 1954) for the kind', status: 'inferred', ship: 'Titanic', note: 'That there was such a control is documented, its form is not', mount: 'ceiling', budget: 12000, wear: 1, material: IRON,
  options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 5, budget: 1300}}, joints: {'whistle-1': [0, -.050, -.002], 'whistle-2': [0, -.020, -.002], supply: [.045, -.085, ZB + .135], lanyard: [.020, .275, -.002]}, look: [X, 0, ZB],
  works: works({
    driver: {part: 'hand', unit: 'degrees', from: 0, to: 60, rest: 0, secs: .3, by: 'whoever has the watch'},
    parts: {hand: {turn: [-1, 0, 0], at: HAND}, disc: {turn: [-1, 0, 0], at: DISC}, finger: {slide: UP}, start: {turn: [-1, 0, 0], at: START}, lanyard: {slide: [0, 0, -1]}},
    drives: {fog: {part: 'disc', unit: 'degrees', from: 0, to: 360, rest: 0, secs: 120, by: 'its clockwork, one turn in two minutes'}, start: {part: 'start', unit: 'degrees', from: 0, to: 70, rest: 0, secs: .4, by: 'by hand: STOP or START'}, pull: {part: 'lanyard', unit: 'metres', from: 0, to: .08, rest: 0, secs: .4, by: 'by hand, when the current fails'}},
    links: [{cam: ['disc', 'finger'], law, name: 'finger on the rim of the disc'}],
    touch: [['hand', 'frame', 'its spindle', {at: HAND, r: .04}], ['disc', 'frame', 'its arbor', {at: DISC, r: .02}], ['finger', 'frame', 'its guide and contact', {at: [DISC[0], DISC[1], ZB + .095], r: .04}], ['disc', 'finger', 'it rides on the rim', {at: FINGER, r: .012}], ['start', 'frame', 'its spindle', {at: START, r: .03}], ['lanyard', 'frame', 'it runs through a bush', {at: [.020, .275, -.05], r: .06}]]}),
  draw(g, p) {
    const far = p.with.form === 'far', n = v => far ? Math.max(6, Math.round(v * .3)) : v; g.step = .3;
    // A flat iron frame from the ceiling, with the box, the switch and the bush of the lanyard on it.
    g.mat(IRON); g.box([-.040, -.215, -.008], [.060, .300, 0], {bevel: far ? 0 : .002}); for (const y of [-.150, .100]) { g.box([-.006, y - .018, ZB + .130], [.002, y + .018, -.006], {bevel: far ? 0 : .001}); if (!far) for (const x of [-.024, .040]) { g.at(place(x, y, -.008), () => g.turn([[0, -.0035], [.0040, -.0030], [.0060, 0]], 12)); } }
    const y0 = -.175, y1 = .115, z0 = ZB - .135, z1 = ZB + .135; g.box([-.060, y0, z0], [X - .040, y1, z1], {bevel: far ? 0 : .002});
    for (const [a, b] of [[[y0, z0], [y0 + .008, z1]], [[y1 - .008, z0], [y1, z1]], [[y0 + .008, z0], [y1 - .008, z0 + .008]], [[y0 + .008, z1 - .008], [y1 - .008, z1]]]) g.box([X - .041, ...a], [X - .007, ...b], {bevel: 0}); // open before the disc: a rim that the door shuts on
    // Its door with a round window before the disc.
    const o = [DISC[1], DISC[2] + .008], RW = .066, hole = Array.from({length: far ? 10 : 40}, (_, i) => { const t = -i / (far ? 10 : 40) * 2 * PI; return [o[0] + RW * Math.cos(t), o[1] + RW * Math.sin(t)]; }); g.mat(IRON); ahead(g, [[y0 - .004, z0 - .004], [y1 + .004, z0 - .004], [y1 + .004, z1 + .004], [y0 - .004, z1 + .004]], X - .008, X, {holes: [hole]});
    if (!far) { for (const q of [ZB - .085, ZB + .085]) { g.at(place(X - .004, y0 - .008, q), () => g.turn([[0, -.018], [.0055, -.0175], [.0055, .0175], [0, .018]], 14)); } for (const [y, z] of [[y1 - .006, z0 + .010], [y1 - .006, z1 - .010], [y0 + .010, z0 + .010], [y0 + .010, z1 - .010]]) screw(g, X, y, z, .0046, 900 * y); }
    g.mat(BRASS); g.at(place(X, ...o), () => lathe(g, [0, 0, 0], OUT, far ? [[RW + .012, 0], [RW + .008, .008], [RW - .002, .008], [RW - .002, -.006]] : [[RW + .0130, 0], [RW + .0130, .0030], [RW + .0100, .0065], [RW + .0030, .0080], [RW - .0010, .0070], [RW - .0010, -.0070]], n(48))); g.mat('store/glass-clear'); lathe(g, [X + .003, ...o], OUT, [[RW, 0], [0, .0012]], n(36));
    g.mat(DIAL); lathe(g, [X - .036, ...o], OUT, [[RW, 0], [0, .0001]], n(36));
    if (!far) { g.mat(INK); for (let i = 0; i < 24; i++) g.at(place(0, DISC[1], DISC[2]), () => tick(g, i * 15, .0535, i % 6 ? .0560 : .0580, .0007, X - .0354)); }
    p.move('disc', () => { // its raised ward stands just before the finger at rest
      const at = r => a => [r * Math.sin(a * RAD), r * Math.cos(a * RAD)], ring = []; const N = far ? 12 : 60; for (let i = 0; i < N; i++) { const a = i * 360 / N; ring.push(at(a > 3 && a < 3 + WARD ? R1 : R0)(a)); } g.mat(GUN); g.at(place(DISC[0], DISC[1], DISC[2]), () => { ahead(g, ring.toReversed(), -.003, .003, {}); g.mat(BRASS); lathe(g, [0, 0, 0], OUT, [[.0110, .003], [.0110, .006], [.0050, .0075], [0, .0078]], n(20)); if (!far) { g.mat(INK); for (const a of [90, 180, 270]) tick(g, a, .016, .038, .0016, .0034); rod(g, [0, 0, 0], OUT, .0030, -.030, -.003, 10); } }); });
    p.move('finger', () => { const [x, y, z] = FINGER; g.mat(STEEL); if (far) { g.box([x - .002, y - .002, z], [x + .002, y + .002, z + .035], {step: 1}); return; } lathe(g, [x - .003, y, z], OUT, [[0, 0], [.0035, 0], [.0035, .006], [0, .006]], 16); g.box([x - .0014, y - .0022, z + .001], [x + .0014, y + .0022, z + .030], {bevel: .0004}); g.mat('store/copper-polished'); g.box([x - .004, y - .008, z + .028], [x + .004, y + .008, z + .031], {bevel: .0004}); });
    if (!far) { const [x, y, z] = FINGER; g.mat(BRASS); for (const s of [-1, 1]) { g.box([x - .024, y + s * .004 - .0012, z + .012], [x + .004, y + s * .004 + .0012, z + .021], {bevel: .0003}); } g.mat('store/copper-polished'); for (const s of [-1, 1]) g.box([x - .020, y + s * .0075 - .003, z + .0345], [x + .004, y + s * .0075 + .003, z + .0365], {bevel: .0003}); }
    // Words of the box, and the small handle that starts and stops it.
    g.mat(BRASS); if (!far) plate(g, 'FOG SIGNAL', .058, ZB + .088, .0095, X, {lines: ['FOG', 'SIGNAL'], wide: .076}); lathe(g, START, OUT, [[.0240, 0], [.0240, .003], [.0220, .0045], [.0100, .0045]], n(28)); if (!far) { g.mat(SATIN); g.box([X, .018, ZB - .036], [X + .0015, .098, ZB - .020], {skip: '-x', step: 1}); g.mat(INK); line(g, 'STOP', .036, ZB - .0320, .0075, X + .0020, {weight: .18}); line(g, 'START', .079, ZB - .0320, .0075, X + .0020, {weight: .18}); }
    p.move('start', () => { g.mat(BRASS); const a = -35 * RAD, d = [0, Math.sin(a), Math.cos(a)]; rod(g, START, OUT, .0085, .002, .020, n(20)); lathe(g, [X + .0145, START[1], START[2]], d, far ? [[.004, .006], [.007, .028], [0, .036]] : [[.0038, .006], [.0034, .020], [.0050, .026], [.0062, .033], [.0050, .0395], [0, .042]], n(16)); });
    // Hand switch: a round brass case with a ball-ended lever, OFF and ON.
    { const [, y, z] = HAND; g.mat(IRON); g.box([-.006, y - .055, z - .024], [.002, y + .062, z + .024], {bevel: far ? 0 : .001}); g.box([-.006, y - .018, z], [.002, y + .018, -.006], {bevel: far ? 0 : .001}); g.mat(BRASS); lathe(g, [.002, y, z], OUT, far ? [[.050, 0], [.050, .066], [.034, .086], [0, .088]] : [[.0520, 0], [.0545, .002], [.0545, .010], [.0505, .013], [.0490, .018], [.0490, .056], [.0520, .058], [.0520, .066], [.0500, .068], [.0440, .076], [.0360, .0815], [.0190, .0845], [.0190, .0870], [.0110, .0880]], n(48)); g.mat(INK); if (!far) for (const [t, a] of [['OFF', -30], ['ON', 30]]) g.at(place(0, y, z), () => round(g, t, a, .0225, .0085, .0868, {weight: .2, low: false})); }
    p.move('hand', () => { const [x, y, z] = HAND, a = -30 * RAD, d = [.28, Math.sin(a), Math.cos(a)]; g.mat(BRASS); rod(g, [.086, y, z], OUT, .0100, 0, .016, n(20)); lathe(g, [x, y, z], d, far ? [[.0045, 0], [.0040, .070], [.0110, .078], [0, .098]] : [[.0055, .004], [.0045, .030], [.0040, .066], [.0060, .070], [.0092, .0745], [.0115, .0820], [.0115, .0860], [.0092, .0930], [.0050, .0970], [0, .0980]], n(22)); });
    // Lanyard: a cord through a bush in the frame, with a turned toggle.
    g.mat(BRASS); g.at(place(.020, .275, 0), () => g.turn([[.0065, -.026], [.0110, -.024], [.0120, -.012], [.0180, -.010], [.0180, -.0075], [.0065, -.0075], [.0065, -.026]], n(24)));
    p.move('lanyard', () => { g.mat('store/rope-manila'); g.tube([[.020, .275, .004], [.020, .275, PULL / 2], [.020, .275, PULL + .012]], .0035, far ? 4 : 8); g.mat('store/ash'); lathe(g, [.020, .275 - .052, PULL], [0, 1, 0], far ? [[.008, 0], [.012, .052], [.008, .104], [0, .104]] : [[0, 0], [.0060, .001], [.0085, .005], [.0090, .012], [.0105, .030], [.0120, .052], [.0105, .074], [.0090, .092], [.0085, .099], [.0060, .103], [0, .104]], n(22)); if (!far) { g.mat('store/rope-manila'); lathe(g, [.020, .275, PULL + .010], UP, [[0, 0], [.0065, .002], [.0070, .008], [.0045, .014], [0, .015]], 10); } });
    // Cables from box and switch up through the ceiling to the two whistles.
    g.mat(LEAD); for (const [a, b] of [[-.050, ZB + .134], [-.020, ZB + .134]]) g.tube([[-.030, a, b], [-.030, a, -.050], [-.012, a, -.022], [0, a, -.002]], .0070, far ? 4 : 9); g.tube([[-.030, .040, ZB + .134], [-.030, .040, ZB + .170], [-.026, .070, ZB + .190], [-.014, .145, ZB + .190], [-.012, .160, ZB + .165], [-.012, .160, ZB + .050]], .0065, far ? 4 : 9);
    if (!far) { g.mat(BRASS); lathe(g, [.045, -.085, z1], UP, [[.0150, -.002], [.0150, .007], [.0130, .009], [.0100, .012]], 6); for (const a of [-.050, -.020, .040]) lathe(g, [-.030, a, z1], UP, [[.0120, -.002], [.0120, .007], [.0100, .009], [.0072, .012]], 6); }
  },
};
