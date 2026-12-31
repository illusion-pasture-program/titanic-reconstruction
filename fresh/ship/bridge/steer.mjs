// How the two wheels of the bridge steer her. One train for both: props/bridge-telemotor.mjs
// draws the inside wheel and all of the telemotor, props/bridge-wheel.mjs the outside wheel,
// its standard and the shaft between the two. Both are set down at one place, so their teeth meet.
//
// Known. Brown's telemotor: hand wheel, pinion G, spur wheel F, pinion D, rack C with the
//   piston on it, all in one column full of liquid; indicator R worked from the wheel shaft by
//   an inclined rod with a worm. Sketch 66 of Sothern, Verbal Notes and Sketches, facing
//   p. 352, has a scale: 498.7 px to the metre in the copy that was measured. Practical marine
//   engineering, pp. 980-981, Figs 487 to 490, shows the same machine in section, from the
//   front and photographed. Its cylinder has the bore of the one aft; so its stroke is that one's.
//   Sale of Olympic, 1935: inside wheel 3 ft 6 of teak on Brown's telemotor; outside wheel
//   3 ft 9 lined with brass, on a brass standard, with a brass shaft and bevel wheels to the inside one.
// Inferred. The numbers of teeth: 14 and 62 fill the measured distance of the shafts, .152,
//   and give 6.5 turns from hard over to hard over (Sothern: six to ten). The way of the shaft:
//   down inside the outside standard, below the planks and under the beams aft, and up inside a brass
//   standard of its own close before the telemotor, whose column is full of liquid. Nothing of it lies on
//   the deck: cBridge.jpg (Olympic) has clean planks and the grating where a casing would have been.
//   That the pointer goes to the side to which the helm, not the rudder, is put.
import {works} from '../works.mjs';
import {ORDER, HARD_OVER} from '../helm-log.mjs';
import {STROKE} from '../steering/numbers.mjs';
import {add, sub, mul, unit, len, PI} from './shapes.mjs';

export const PLACE = {inside: 196.17, outside: 200.258}; // ship's x of the column, and of the plane of the outside wheel
export const SPUR = {module: .004, teeth: [14, 62], x: .182, width: .026}, RACK = {teeth: 12, module: .00434, width: .046};
export const Z = {hub: .728, top: 1.077, belt: .826, scale: 1.059}, X = {wheel: .470 /* the drawing breaks this shaft off */, dial: .134, rod: .122, take: .356};
export const rD = RACK.teeth * RACK.module / 2, E = (() => { const y = .034, d = (SPUR.teeth[0] + SPUR.teeth[1]) * SPUR.module / 2; return [0, y, Z.hub - Math.sqrt(d * d - y * y)]; })();
export const TURNS = STROKE / (2 * PI * rD) * SPUR.teeth[1] / SPUR.teeth[0]; // of the wheel, hard over to hard over
export const WHEEL = {inside: 1.067 / 2, outside: 1.143 / 2};
// Indicator: rod from the wheel shaft up to a worm beside a wheel of 16.
export const WORM = {teeth: 16, module: .0045, radius: .0095}, DIALC = [X.rod, 0, Z.scale];
const lean = Math.asin((WORM.teeth * WORM.module / 2 + WORM.radius) / (Z.scale - Z.hub));
export const ROD = {from: [X.rod, 0, Z.hub], dir: [0, Math.sin(lean), Math.cos(lean)], worm: (Z.scale - Z.hub) * Math.cos(lean)};
export const SWING = TURNS / 2 / WORM.teeth * 360; // the pointer, each way
// Mitre wheels. `outside`: where that wheel stands, the deck rising forward.
export const SMALL = {teeth: [24, 24], module: .0021, width: .009}, MITRE = {teeth: [24, 24], module: .003, width: .015}, rM = 24 * MITRE.module / 2, rS = 24 * SMALL.module / 2;
export const RISE = .098, OUT = {hub: [0, 0, RISE + .86], x: -(PLACE.outside - PLACE.inside), take: -(PLACE.outside - PLACE.inside) - .335 /* over the middle of the standard */};
// UNDER: the long shaft's middle below the planks. The beams of the deck end .253 below them, so it goes
// .009 clear under 74F to 78F and the carling, over the lead of the front lamp (x 196.9) and .1 over the
// casings of the telegraphs. PLATE: underside of the deck's plating.
export const floorAt = x => RISE * x / OUT.x, UNDER = .276, PLATE = .102, SHAFT = .014;
export const A = {top: [X.take, 0, Z.hub], foot: [X.take, 0, floorAt(X.take) - UNDER]}, B = {top: [OUT.take, 0, OUT.hub[2]], foot: [OUT.take, 0, floorAt(OUT.take) - UNDER]};
// Hangers of the long shaft, one bolted to the lower flange of each beam it passes: ship's x of the flanges' middles, 74F to 78F.
export const HANGERS = [196.644, 197.558, 198.472, 199.387, 200.301].map(x => (A.foot[0] - (PLACE.inside - x)) / Math.cos(Math.atan2(RISE, -OUT.x)));
export const dirOf = s => unit(sub(s.foot, s.top)), LONG = unit(sub(B.foot, A.foot));

const all = {};
export function train(own) {
  const key = own.join(); if (all[key]) return all[key];
  const hide = Object.fromEntries(['wheel', 'spur', 'rack', 'rod', 'pointer', 'leanA', 'long', 'leanB', 'outer'].map(n => [n, own.includes(n) ? {} : {hidden: true}]));
  const near = (p, d, r) => add(p, mul(d, r)); // a point of the shaft on the side where its wheel sits
  return all[key] = works({
    driver: {part: own.includes('wheel') ? 'wheel' : 'outer', unit: 'turns', from: -TURNS / 2, to: TURNS / 2, rest: 0, secs: 7, log: ORDER.map(([t, o]) => [t, +(o / HARD_OVER * TURNS / 2).toFixed(5)]), by: 'the quartermaster at the wheel'},
    parts: {
      wheel: {turn: [-1, 0, 0], at: [SPUR.x, 0, Z.hub] /* here the pinion sits */, ...hide.wheel}, spur: {turn: [1, 0, 0], at: E, ...hide.spur}, rack: {slide: [0, 0, 1], limits: [-STROKE / 2 - .004, STROKE / 2 + .004], ...hide.rack},
      rod: {turn: ROD.dir, at: near(ROD.from, ROD.dir, rS), ...hide.rod}, pointer: {turn: [-1, 0, 0], at: DIALC, limits: [-85, 85], ...hide.pointer},
      leanA: {turn: dirOf(A), at: near(A.top, dirOf(A), .3), ...hide.leanA}, long: {turn: LONG, at: near(A.foot, LONG, 1), ...hide.long}, leanB: {turn: dirOf(B), at: near(B.top, dirOf(B), .3), ...hide.leanB},
      outer: {turn: [-1, 0, 0], at: [OUT.take + rM, 0, OUT.hub[2]], ...hide.outer},
    },
    links: [
      {gear: ['wheel', 'spur'], ...SPUR, name: 'pinion and spur wheel'}, {rack: ['spur', 'rack'], ...RACK, toward: [0, -1, 0], name: 'pinion and rack'},
      {gear: ['wheel', 'rod'], type: 'bevel', ...SMALL, name: 'mitre of the indicator'}, {worm: ['rod', 'pointer'], ...WORM, width: .012, hand: 'right', name: 'worm of the indicator'},
      {gear: ['wheel', 'leanA'], type: 'bevel', ...MITRE, name: 'mitre at the inside wheel'}, {gear: ['leanA', 'long'], type: 'bevel', ...MITRE, name: 'mitre at the inside foot'},
      {gear: ['long', 'leanB'], type: 'bevel', ...MITRE, name: 'mitre at the outside foot'}, {gear: ['leanB', 'outer'], type: 'bevel', ...MITRE, name: 'mitre at the outside wheel'},
    ],
    touch: touches.filter(([a, b]) => [a, b].every(n => n === 'frame' || own.includes(n))),
  });
}
// Bearings: where a shaft runs in what stands still.
const run = (part, why, p, r = .05) => [part, 'frame', why, {at: p, r}];
const touches = [
  run('wheel', 'shaft in the outer bearing', [.295, 0, Z.hub]), run('wheel', 'shaft in the bearing of the column', [.07, 0, Z.hub]),
  run('spur', 'shaft in the blind bearing', [.25, E[1], E[2]]), run('spur', 'shaft in its stuffing box', [.09, E[1], E[2]]), run('spur', 'end of the shaft in the cover', [-.07, E[1], E[2]]),
  run('rack', 'cup leathers in the barrel', [0, 0, .85], .22), run('rack', 'rack in its guide', [0, 0, .55], .24),
  run('rod', 'rod in the neck of the gear case', add(ROD.from, mul(ROD.dir, .055)), .03), run('rod', 'rod in the bracket under the scale', add(ROD.from, mul(ROD.dir, ROD.worm)), .05), run('pointer', 'spindle in its boss', DIALC, .05),
  run('leanA', 'shaft in its upper bearing', add(A.top, mul(dirOf(A), .085)), .05), run('leanA', 'shaft in the hanger under the deck', add(A.foot, mul(dirOf(A), -.10)), .06),
  run('leanB', 'shaft in its upper bearing', add(B.top, mul(dirOf(B), .085)), .05), run('leanB', 'shaft in the hanger under the deck', add(B.foot, mul(dirOf(B), -.10)), .06),
  ...[.075, ...HANGERS, len(sub(B.foot, A.foot)) - .075].map(q => run('long', 'shaft in its bearing', add(A.foot, mul(LONG, q)), .06)),
  run('outer', 'shaft in the head of the standard', [OUT.take + .23, 0, OUT.hub[2]], .06), run('outer', 'shaft in the neck of the standard', [OUT.take + .09, 0, OUT.hub[2]], .06),
];
