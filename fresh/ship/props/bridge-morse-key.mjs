// Tapper of an electric Morse lamp, in its watertight case, inside each cab of the bridge wings.
//
// Sale of Olympic 1935, lot 4086: two electric Morse lamps over the bridge cabs and two tappers in
// watertight cases. H1634 (Olympic, March 1912) shows a dark box at the left in the cab. Boxhall worked
// the lamp that night. The form is inferred: a cast box with a lid on a hinge, and in it a key like a
// telegraphist's, its lever on two trunnions, a contact at each end, a spring and an ebonite knob.
// The gap of the contacts, 1 mm, times the arms of the lever gives the throw of the knob.
// Page: crew/props/bridge-instruments.md.
import {works} from '../works.mjs';
import {BRASS, PI, SATIN, lathe, rod} from '../bridge/shapes.mjs';
import {screw} from '../bridge/instruments.mjs';
import {plate} from './_engine-letters.mjs';

const OUT = [1, 0, 0], RIGHT = [0, 1, 0], UP = [0, 0, 1], B = .075, H = .070, D = .070; // half breadth, half height, depth of the box
const PIVOT = [.040, 0, .012], KNOB = -.044, CONTACT = -.026, THROW = 2.2; // the lever stands upright in the box, knob below; degrees
const HINGE = [D + .002, 0, H + .004];
export default {
  name: 'bridge-morse-key', label: 'Morse tapper in its case', evidence: 'Sale of Olympic 1935, lot 4086; H1634 (Olympic, cab)', status: 'inferred', ship: 'Olympic', note: 'Kind documented, form inferred', mount: 'wall', up: 1.25, budget: 5500, wear: 2, material: 'store/brass-cast',
  options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 4, budget: 500}}, joints: {cable: [.035, 0, H + .030]}, look: [D, 0, 0],
  works: works({driver: {part: 'lid', unit: 'degrees', from: 0, to: 118, rest: 118, secs: .8, by: 'the officer who signals'}, parts: {lid: {turn: [0, -1, 0], at: HINGE}, key: {turn: [0, 1, 0], at: PIVOT}},
    drives: {tap: {part: 'key', unit: 'degrees', from: 0, to: THROW, rest: 0, secs: .08, by: 'his hand'}}, links: [], ends: {},
    touch: [['lid', 'frame', 'its hinge, and the rim it shuts on', {at: HINGE, r: .18}], ['key', 'frame', 'trunnions, spring and contacts', {at: PIVOT, r: .07}]]}),
  draw(g, p) {
    const far = p.with.form === 'far', n = v => far ? Math.max(6, Math.round(v * .35)) : v; g.step = .3; const body = 'store/brass-cast';
    g.mat(body); g.box([0, -B, -H], [.008, B, H], {bevel: far ? 0 : .002}); for (const s of [-1, 1]) { g.box([.006, s > 0 ? B - .006 : -B, -H], [D, s > 0 ? B : -B + .006, H], {bevel: far ? 0 : .0015}); g.box([.006, -B + .005, s > 0 ? H - .006 : -H], [D, B - .005, s > 0 ? H : -H + .006], {bevel: far ? 0 : .0015}); }
    if (!far) for (const [y, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { g.mat(body); lathe(g, [0, y * (B + .010), z * (H - .014)], OUT, [[.0120, 0], [.0120, .006], [.0105, .0075], [0, .0075]], 22); screw(g, .0075, y * (B + .010), z * (H - .014), .0055, 30 * y + 20 * z, SATIN); }
    // Within: an ebonite slab, two trunnion posts, the contacts and the spring.
    g.mat('store/ebonised'); g.box([.008, -B + .010, -H + .010], [.016, B - .010, H - .010], {bevel: far ? 0 : .001}); if (!far) {
      g.mat(BRASS); for (const s of [-1, 1]) { g.box([.016, s * .015 - .003, PIVOT[2] - .008], [.046, s * .015 + .003, PIVOT[2] + .008], {bevel: .001}); lathe(g, [PIVOT[0], s * .018, PIVOT[2]], [0, s, 0], [[.0045, 0], [.0045, .004], [.0035, .005], [0, .005]], 14); }
      lathe(g, [.016, 0, CONTACT], OUT, [[.0080, 0], [.0080, .003], [.0040, .005], [.0040, .0165], [0, .0165]], 18); lathe(g, [.016, 0, PIVOT[2] + .030], OUT, [[.0080, 0], [.0080, .003], [.0040, .005], [.0040, .0175], [0, .0175]], 18); g.mat('store/steel-turned'); g.tube(Array.from({length: 49}, (_, i) => { const t = i / 48; return [.017 + .017 * t, .0045 * Math.cos(t * 12 * PI), -.006 + .0045 * Math.sin(t * 12 * PI)]; }), .0006, 5);
      for (const s of [-1, 1]) for (const z of [-.036, .036]) { g.mat(BRASS); lathe(g, [.016, s * .050, z], OUT, [[.0065, 0], [.0065, .002], [.0030, .003], [.0030, .009], [.0060, .010], [.0060, .016], [.0045, .018], [0, .0182]], 16); } }
    p.move('key', () => { g.mat(BRASS); g.box([PIVOT[0] - .0045, -.0055, -.052], [PIVOT[0] + .0045, .0055, PIVOT[2] + .038], {bevel: far ? 0 : .0012}); rod(g, [PIVOT[0], 0, PIVOT[2]], RIGHT, .0030, -.021, .021, n(12)); if (!far) { lathe(g, [PIVOT[0], 0, CONTACT], [-1, 0, 0], [[.0030, .0035], [.0030, .0063], [0, .0063]], 12); lathe(g, [PIVOT[0], 0, PIVOT[2] + .030], [-1, 0, 0], [[.0030, .0035], [.0030, .0063], [0, .0063]], 12); } g.mat('store/ebonised'); lathe(g, [PIVOT[0] + .0045, 0, KNOB], OUT, far ? [[.014, 0], [.014, .012], [0, .015]] : [[.0060, 0], [.0060, .0030], [.0150, .0050], [.0160, .0070], [.0155, .0110], [.0130, .0140], [0, .0150]], n(28)); });
    // Lid, drawn as it stands open: hinged at the top.
    p.move('lid', () => { const a = 118 * PI / 180; g.at(frameOf(HINGE, a), () => { g.mat(body); g.box([-.002, -B - .003, -2 * H - .008], [.005, B + .003, -.001], {bevel: far ? 0 : .0015}); if (far) return; g.mat('store/rubber-black'); for (const s of [-1, 1]) g.box([-.0035, s > 0 ? B - .006 : -B, -2 * H - .004], [-.0018, s > 0 ? B : -B + .006, -.004], {step: 1}); g.mat(body); for (const s of [-1, 1]) lathe(g, [0, s * .040 - .012, 0], RIGHT, [[0, 0], [.0055, 0], [.0055, .024], [0, .024]], 16); plate(g, 'MORSE LAMP', 0, -H, .0105, .005); g.mat(BRASS); lathe(g, [.005, 0, -2 * H + .006], OUT, [[.0085, 0], [.0085, .003], [.0060, .005], [.0060, .010], [.0090, .012], [.0090, .017], [0, .019]], 18); }); });
    if (!far) { g.mat(body); for (const y of [-.010, .010]) lathe(g, [HINGE[0], y - .008, HINGE[2]], RIGHT, [[0, 0], [.0055, 0], [.0055, .016], [0, .016]], 16); g.box([D - .010, -.018, H - .001], [D + .002, .018, H + .004], {step: 1}); }
    g.mat(BRASS); lathe(g, [.035, 0, H], UP, [[.0150, -.002], [.0150, .008], [.0125, .010], [.0090, .014]], far ? 6 : 6 * 4); g.mat('store/lead'); g.tube([[.035, 0, H + .008], [.035, 0, H + .030]], .0080, far ? 4 : 10);  },
};
// The lid's own frame, turned open by `a` about the hinge: its lower edge comes out and up.
function frameOf(o, a) { const c = Math.cos(a), s = Math.sin(a); return {X: [c, 0, s], Y: [0, 1, 0], Z: [-s, 0, c], o, flip: false}; }
