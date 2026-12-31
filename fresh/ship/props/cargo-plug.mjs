// Plug box for a portable cargo lamp: watertight iron case with a switch, a cut-out behind a
// screwed cover and a socket below. It stands out from its wall along x; origin on the wall.
//
// What is told: Urquhart, Electric Ship Lighting, 1892, pp. 155 and 229: the plug for the cable of
// a cargo lantern has two contacts well apart, with a switch and a cut-out at the box. Which boxes
// Titanic had is not known: The Shipbuilder was searched for them and says nothing. Form and place
// inferred. The lever really works: the page throws it (app/main.ts) and the lamp burns.
import {works} from '../works.mjs';
import {BRASS, INK, PI, SATIN, lathe, rod} from '../bridge/shapes.mjs';
import {screw} from '../bridge/instruments.mjs';
import {line} from './_engine-letters.mjs';

const OUT = [1, 0, 0], X = .088, C = [X, -.050, .050], RAD = PI / 180, HALF = 40;
export const SOCKET = [.050, -.050, -.190], FEED = [.040, .050, .150];
export default {
  name: 'cargo-plug', label: 'Plug box for a cargo lamp, with its switch', evidence: 'Urquhart, Electric Ship Lighting, 1892, pp. 155 and 229', status: 'inferred', note: 'That a box had switch, cut-out and plug is told; form and place inferred', mount: 'wall', up: 1.4, budget: 9000, wear: 1, material: 'store/iron-japanned',
  options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 4, budget: 900}}, joints: {cable: FEED, lamp: SOCKET}, look: [X, 0, 0],
  works: works({
    driver: {part: 'lever', unit: 'degrees', from: 0, to: 2 * HALF, rest: 0, secs: .3, by: 'whoever works the hold'},
    parts: {lever: {turn: [-1, 0, 0], at: C}}, links: [], touch: [['lever', 'frame', 'the spindle in its gland, and the lever against its stops', {at: C, r: .09}]]}),
  draw(g, p) {
    const far = p.with?.form === 'far', n = v => far ? Math.max(6, Math.round(v * .3)) : v; g.step = .3; const [, y, z] = C;
    // Case with a back flange and four bolts; its lid.
    g.mat('store/iron-japanned'); g.box([0, -.125, -.150], [.012, .125, .150], {bevel: far ? 0 : .003}); g.box([.012, -.105, -.130], [.070, .105, .130], {bevel: far ? 0 : .008}); g.box([.070, -.112, -.137], [.078, .112, .137], {bevel: far ? 0 : .003});
    if (!far) for (const a of [-1, 1]) for (const b of [-1, 1]) screw(g, .012, a * .115, b * .140, .0055, 30 * a + 70 * b, SATIN);
    if (!far) for (const a of [-1, 1]) for (const b of [-1, 0, 1]) screw(g, .078, a * .102, b * .126, .0040, 20 * a + 50 * b, SATIN);
    // Gland of the switch, two stops.
    g.mat(BRASS); lathe(g, [.078, y, z], OUT, far ? [[.022, 0], [.012, .010]] : [[.0240, 0], [.0240, .003], [.0190, .005], [.0190, .009], [.0120, .010]], n(24));
    if (!far) for (const s of [-1, 1]) { const a = s * (HALF + 11) * RAD; rod(g, [.078, y + .050 * Math.sin(a), z + .050 * Math.cos(a)], OUT, .0035, 0, .020, 12); }
    if (!far) { g.mat(BRASS); g.box([.078, y - .040, z - .058], [.0795, y + .040, z - .036], {bevel: .0004, step: .2}); g.mat(INK); line(g, 'OFF    ON', y, z - .0515, .0085, .0797, {weight: .18, gap: .4}); }
    // Screwed cover of the cut-out.
    g.mat(BRASS); lathe(g, [.078, .050, z], OUT, far ? [[.032, 0], [.030, .016], [0, .018]] : [[.0330, 0], [.0330, .010], [.0300, .0140], [.0160, .0160], [.0060, .0160], [.0060, .0210], [0, .0210]], n(32));
    // Socket below, with its plug in and the lead held by a gland.
    g.mat(BRASS); lathe(g, [SOCKET[0], y, -.128], [0, 0, -1], far ? [[.026, 0], [.024, .040], [.008, .062]] : [[.0280, 0], [.0280, .006], [.0240, .008], [.0240, .022], [.0270, .023], [.0270, .040], [.0230, .043], [.0140, .052], [.0140, .060], [.0070, .062]], n(28));
    lathe(g, [FEED[0], FEED[1], .128], [0, 0, 1], [[.0160, 0], [.0160, .010], [.0125, .012], [.0125, .020], [.0080, .022]], n(20)); // the ship's cable comes in on top
    p.move('lever', () => { // drawn at OFF
      const a = -HALF * RAD, d = [0, Math.sin(a), Math.cos(a)], at = (s, x) => [x, y + d[1] * s, z + d[2] * s];
      g.mat(BRASS); rod(g, [.080, y, z], OUT, .0070, 0, .018, n(16)); lathe(g, [.092, y, z], OUT, [[.0070, 0], [.0125, .0005], [.0130, .0080], [.0060, .0100], [0, .0105]], n(20));
      lathe(g, at(.004, .0965), d, [[0, 0], [.0050, .001], [.0042, .034], [.0042, .040]], n(12)); g.mat('store/ebonised'); lathe(g, at(.040, .0965), d, [[.0042, 0], [.0075, .003], [.0095, .020], [.0080, .034], [0, .038]], n(16)); });
  },
};
