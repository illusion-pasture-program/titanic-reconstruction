// Hydrant valve on a pipe that comes down the wall: an angle valve in gunmetal, its wheel to the
// front, its mouth turned down and out so that a hose hangs from it without a kink. Third class,
// crew and working passages, where the valves stood open without a box. Sources and what is
// inferred: crew/props/hydrant-deck.md.
//
// Origin: on the wall, behind the seat of the valve. The pipe stands AXIS out of the wall and ends
// at IN over the origin.
import {place} from '../core.mjs';

export const AXIS = .075, IN = .100;
export const mouth = foot => foot ? [AXIS + .15 * Math.sin(2) * Math.cos(.9), .15 * Math.sin(2) * Math.sin(.9), .004 + .15 * Math.cos(2)] : [AXIS + .15 * Math.sin(.53), 0, -.012 - .15 * Math.cos(.53)]; // the end of the coupling, without cap
const H = Math.PI / 2;

export default {
  name: 'hydrant-valve', label: 'Hydrant valve on the salt water fire main',
  evidence: 'Shipbuilder 1907, Mauretania: valves of the third class exposed, without boxes; lots 2704 to 2710 of the sale of Olympic, 1935: brass unions and screw connexions, red painted fitments. The body after the hydrant of the weather decks, Titanic, A Modelmaker\'s Manual, p. b084', status: 'similar', ship: 'Mauretania',
  note: 'No picture of one indoors is known. Angle pattern, wheel and brackets inferred.',
  mount: 'wall', up: 1.15, budget: 1700, wear: 2, material: 'store/brass-cast', look: [AXIS, 0, 0],
  options: {form: 'plain', pipe: .038, cap: true, foot: false}, // foot: the pipe comes up from below, the mouth turns to the right
  forms: {near: {with: {form: 'near'}, at: 1.2, budget: 4200}, far: {with: {form: 'far'}, at: 6, budget: 60}},
  joints: {pipe: [AXIS, 0, IN], hose: [AXIS + .062, 0, -.121]},
  moving: {wheel: {how: 'turn', at: [AXIS, 0, 0], axis: [1, 0, 0], from: 0, to: 1080, rest: 0}},
  photos: [],
  draw(g, p) {
    const {form, pipe, cap, foot} = p.with, near = form === 'near', n = near ? 24 : 14, R = pipe + .003, up = foot ? {tilt: Math.PI} : {};
    if (form === 'far') { g.mat('store/brass-cast'); g.at(place(AXIS, 0, 0, 0, up), () => g.turn([[pipe, IN], [.048, 0], [.034, -.045]], 4)); g.tube([[AXIS, 0, -.03], foot ? [AXIS + .07, .09, -.05] : [AXIS + .06, 0, -.12]], .036, 4, {caps: true}); p.move('wheel', () => { g.mat('store/red-paint'); g.at(place(AXIS + .125, 0, 0, 0, {tilt: H}), () => g.turn([[.062, 0], [.062, .012], [0, .012]], 6)); }); return; }
    g.step = 1; g.mat('store/brass-cast');
    // Flange to the pipe with six bolts, neck, globe.
    g.at(place(AXIS, 0, 0, 0, up), () => {
      g.turn([[pipe * .9, IN], [R + .026, IN], [R + .027, IN - .002], [R + .027, IN - .015], [R + .025, IN - .017], [R + .004, IN - .019], [.036, .062], [.041, .045], [.048, .024], [.050, 0], [.048, -.022], [.041, -.040], [.030, -.050], [0, -.053]], n);
      for (let i = 0; i < 6; i++) { const a = (i + .5) * Math.PI / 3, r = R + .017; g.at(place(r * Math.cos(a), r * Math.sin(a), IN - .017, a), () => g.turn([[.0065, -.008], [.0075, -.007], [.0075, 0]], 6, {crease: 20})); }
    });
    // Bonnet to the front with its gland.
    g.at(place(AXIS, 0, 0, 0, {tilt: H}), () => g.turn([[.040, .020], [.040, .046], [.044, .048], [.044, .058], [.030, .061], [.022, .070], [.022, .080], [.018, .083], [.018, .092], [.008, .094]], near ? 24 : 12));
    // The mouth: down and out by 30 degrees, coupling ring, and its cap on a chain.
    g.at(foot ? place(AXIS, 0, .004, .9, {tilt: 2.0}) : place(AXIS, 0, -.012, 0, {tilt: Math.PI - .53}), () => {
      g.turn([[.036, .020], [.036, .072], [.041, .076], [.043, .080], [.043, .098], [.040, .101]], n);
      if (cap) { g.mat('store/brass-satin'); g.turn([[.038, .100], [.047, .101], [.048, .104], [.048, .134], [.043, .139], [.020, .144], [0, .145]], n); for (let i = 0; i < 3; i++) g.at(place(0, 0, 0, i * 2 * Math.PI / 3), () => g.box([.046, -.008, .108], [.058, .008, .130], {bevel: near ? .002 : .001})); }
      else { g.mat('store/brass-satin'); g.turn([[.036, .099], [.048, .101], [.049, .104], [.049, .130], [.041, .134], [.037, .150]], n); for (let i = 0; i < 3; i++) g.at(place(0, 0, 0, i * 2 * Math.PI / 3), () => g.box([.047, -.008, .106], [.059, .008, .127], {bevel: near ? .002 : .001})); }
    });
    // Saddle on the wall under the globe: the pipe does not carry the pull of the hose.
    g.mat('store/iron-japanned'); g.box([0, -.050, -.032], [.007, .050, -.004], {bevel: .0015}); g.box([.006, -.016, -.030], [AXIS - .040, .016, -.006], {bevel: .0015}); for (const s of [-1, 1]) g.at(place(.007, s * .038, -.018, 0, {tilt: H}), () => g.turn([[.007, 0], [.006, .0025], [0, .0032]], 8));
    if (near && cap) { g.mat('store/brass-dull'); const a = foot ? [AXIS + .08, .115, -.012] : [AXIS + .075, .046, -.105], b = [AXIS + .02, .050, .010], P = Array.from({length: 13}, (_, i) => { const t = i / 12; return a.map((v, k) => v + (b[k] - v) * t - (k === 2 ? .045 * Math.sin(Math.PI * t) : 0)); }); g.tube(P, .0016, 5); }
    p.move('wheel', () => {
      g.mat('store/brass-dull'); g.at(place(AXIS, 0, 0, 0, {tilt: H}), () => g.turn([[.0075, .090], [.0075, .134], [.0055, .138], [0, .138]], near ? 12 : 7));
      g.mat('store/red-paint'); const X = AXIS + .124, r = .062, k = near ? 32 : 18; g.tube(Array.from({length: k + 1}, (_, i) => [X, r * Math.cos(2 * Math.PI * i / k), r * Math.sin(2 * Math.PI * i / k)]), .0075, near ? 9 : 5);
      g.at(place(X - .008, 0, 0, 0, {tilt: H}), () => g.turn([[.007, 0], [.015, .001], [.015, .015], [.007, .016]], near ? 14 : 8)); for (let i = 0; i < 4; i++) { const a = i * H + .4; g.tube([[X, .013 * Math.cos(a), .013 * Math.sin(a)], [X - .004, .036 * Math.cos(a), .036 * Math.sin(a)], [X, (r - .003) * Math.cos(a), (r - .003) * Math.sin(a)]], .0052, near ? 7 : 4); }
    });
  },
};
