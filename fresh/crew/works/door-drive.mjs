// NOT AN OBJECT OF THE SHIP. The drive of a watertight door by itself, drawn
// plainly, to prove ship/works.mjs. The door's maker may begin from `drive`.
// Evidence for each figure, measured or inferred: crew/briefs/mechanisms.md.
//
//   node fresh/bench-works.mjs door-drive --dir fresh/crew/works
//
// Axes: x out of the bulkhead, y to the right as one faces it, z up from the sill.
import {works} from '../../ship/works.mjs';
import {place} from '../../ship/core.mjs';

const INCH = .0254, LIFT = 2.05;                              // clear height: board #1122
const RACK = {teeth: 12, module: 2 * INCH / Math.PI};         // 2 in pitch; 12 teeth: inferred
const WORM = {teeth: 22, module: .0585 / Math.PI, radius: .05}; // teeth counted from the housing: inferred
const BEVEL = {teeth: [16, 16], module: .006};                // one to one: inferred
const FACE = .20, PITCH = FACE + .020 + 1.157 * RACK.module, SHAFT = [PITCH + 6 * RACK.module, 0, 2.15], WHEEL = .75;
const UP = [SHAFT[0] - WORM.teeth * WORM.module / 2 - WORM.radius, WHEEL], LOW = 1.1; // the upright shaft, and where the bevels meet
const TURNS = LIFT / (12 * RACK.module * Math.PI) * WORM.teeth;
const LEVER = [SHAFT[0], .92, 2.45], PIN = [SHAFT[0], 1.17, 2.45], TRIP = 15;

export const drive = works({
  // By hand: down as well as up, the clutch holding.
  driver: {part: 'crank', reads: 'plate', unit: 'turns', from: 0, to: -TURNS, rest: 0, secs: 300, by: 'one man at the handle; the time is a guess'},
  drives: {
    // Let go: it falls by its weight against the cataract, nearly free at last.
    fall: {part: 'plate', unit: 'metres', from: 0, to: -LIFT, without: ['clutch', 'worm', 'bevels', 'rod'], law: {travel: LIFT, secs: 28, free: .53}, also: {lever: [[0, 0], [.25, TRIP], [27.5, TRIP], [28, 0]]}, by: 'its own weight, held back by the cataract: 25 to 30 s'},
    raise: {part: 'crank', reads: 'plate', unit: 'turns', from: 0, to: TURNS, after: 'fall', secs: 300, by: 'one man at the handle; the time is a guess'},
    // Water that rises under the floor plates lifts the float, and that the lever.
    float: {part: 'water', unit: 'metres', from: 0, to: .6, without: ['clutch', 'worm', 'bevels', 'teeth'], secs: 60, by: 'rising water'},
  },
  parts: {
    plate: {slide: [0, 0, 1], limits: [-LIFT, 0]},
    shaft: {turn: [0, 1, 0], at: SHAFT},
    wheel: {turn: [0, 1, 0], at: [SHAFT[0], WHEEL, SHAFT[2]]},
    worm: {turn: [0, 0, 1], at: [...UP, 1.5]},
    crank: {turn: [1, 0, 0], at: [UP[0] + .2, UP[1], LOW]},
    lever: {turn: [1, 0, 0], at: LEVER, limits: [0, TRIP]},
    pull: {slide: [0, 0, 1]},
    float: {slide: [0, 0, 1]},
    water: {slide: [0, 0, 1], hidden: true},
  },
  links: [
    {name: 'bevels', gear: ['crank', 'worm'], ...BEVEL, width: .016},
    {name: 'worm', worm: ['worm', 'wheel'], ...WORM, starts: 1, hand: 'right', width: .06},
    {name: 'clutch', clutch: ['wheel', 'shaft']},
    {name: 'teeth', rack: ['shaft', 'plate'], ...RACK, toward: [-1, 0, 0], width: .09},
    {name: 'weight', lever: ['lever', 'pull'], pin: PIN},
    {name: 'swims', float: ['water', 'float'], low: .15, high: .45},
    {name: 'rod', cam: ['float', 'pull'], law: [[0, 0], [.03, 0], [.29, .25 * Math.sin(TRIP * Math.PI / 180)], [.30, .25 * Math.sin(TRIP * Math.PI / 180)]]},
  ],
  ends: {plate: [0, -LIFT, .01]}, turns: {shaft: [3.363, .02], wheel: [3.363, .02]},
  touch: [['wheel', 'shaft', 'turns loose on it', {at: [SHAFT[0], WHEEL, SHAFT[2]], r: .12}], ['shaft', 'frame', 'its bearings'], ['worm', 'frame', 'its bearings', {at: [...UP, 1.7], r: .08}], ['lever', 'frame', 'its pin', {at: LEVER, r: .06}], ['lever', 'pull', 'the pin of the rod', {at: PIN, r: .09}], ['float', 'pull', 'the rod stands on the float']],
});

const rod = (g, p, axis, r, a, b, n = 12) => g.at(place(...p), () => { const at = (t, h) => axis === 'z' ? [r * Math.cos(t), r * Math.sin(t), h] : axis === 'y' ? [r * Math.sin(t), h, r * Math.cos(t)] : [h, r * Math.cos(t), r * Math.sin(t)]; g.tube([at(0, a), at(0, b)].map(q => axis === 'z' ? [0, 0, q[2]] : axis === 'y' ? [0, q[1], 0] : [q[0], 0, 0]), r, n, {caps: true}); });
const PAINT = 'store/gloss-white', IRON = 'store/iron-oily', STEEL = 'store/steel-forged';

export default {
  name: 'door-drive', label: 'TEST: drive of a watertight door', mount: 'floor', budget: 30000, wear: 1, material: PAINT, works: drive,
  evidence: 'Shipbuilder 1911, Fig. 21; photograph H1487; US patent 1,101,676; Wilding q20435 to 20456', status: 'inferred', note: 'A plain model to prove the works, not the door of the ship.',
  options: {form: 'near'},
  draw(g, p) {
    g.mat(PAINT);
    // The frame: sides with guides, a head, three bearings.
    for (const s of [-1, 1]) { g.box([.10, s * .60 - .04, 0], [.15, s * .60 + .04, 4.26]); g.box([.212, s * .60 - .04, 0], [.24, s * .60 + .04, 2.02]); g.box([.15, s * .60 + (s > 0 ? -.015 : -.04), 0], [.212, s * .60 + (s > 0 ? .04 : .015), 4.26]); }
    for (const y of [-.62, .60]) g.box([.24, y - .02, 2.02], [SHAFT[0] + .06, y + .02, 2.22]);
    g.box([.02, WHEEL - .05, 1.68], [UP[0] + .05, WHEEL + .05, 1.73]); g.box([LEVER[0] - .03, LEVER[1] - .03, 2.30], [LEVER[0] + .03, LEVER[1] + .03, 2.44]);
    g.mat(STEEL); for (const s of [-1, 1]) rod(g, [.25, s * .35, 0], 'z', .015, 2.125, 4.28); // rods of the cataract, hung from above
    p.move('plate', () => {
      g.mat(PAINT); g.box([.16, -.57, LIFT], [FACE, .57, LIFT + 2.19], {step: .5});
      for (const s of [-1, 1]) g.at(place(.25, s * .35, 0), () => { g.turn([[.034, 2.10], [.034, 4.20], [.022, 4.20], [.022, 2.10], [.034, 2.10]], 14, {crease: 20}); }); // its cylinders
      g.mat(STEEL); drive.teeth(g, 'plate', {link: 'teeth', from: -(2.15 - LIFT) + .03, to: 2.09, rim: .019});
    });
    p.move('shaft', () => { g.mat(STEEL); rod(g, SHAFT, 'y', .04, -.68, .98); const {inner} = drive.teeth(g, 'shaft', {link: 'teeth', rim: .012}); rod(g, SHAFT, 'y', inner + .0005, -.045, .045, 24); g.mat(IRON); rod(g, SHAFT, 'y', .13, .81, .86, 28); });
    p.move('wheel', () => { g.mat(IRON); const {inner} = drive.teeth(g, 'wheel', {rim: .02}); const c = [SHAFT[0], WHEEL, SHAFT[2]]; rod(g, c, 'y', inner + .0005, -.012, .012, 32); rod(g, c, 'y', .075, -.04, .04, 20); });
    p.move('worm', () => { g.mat(STEEL); drive.thread(g, 'worm', {link: 'worm', from: -.13, to: .13, segments: 20}); rod(g, [...UP, 0], 'z', .022, LOW + .05, 4.2); const {inner} = drive.teeth(g, 'worm', {link: 'bevels', rim: .008}); void inner; });
    p.move('crank', () => { g.mat(STEEL); drive.teeth(g, 'crank', {link: 'bevels', rim: .008}); rod(g, [0, WHEEL, LOW], 'x', .016, UP[0] + .04, .46); g.box([.44, WHEEL - .015, LOW - .02], [.46, WHEEL + .015, LOW + .26]); rod(g, [0, WHEEL, LOW + .24], 'x', .014, .46, .58); });
    p.move('lever', () => { g.mat(PAINT); g.box([LEVER[0] - .012, LEVER[1] - .02, LEVER[2] - .02], [LEVER[0] + .012, 1.45, LEVER[2] + .02]); g.mat(IRON); rod(g, [LEVER[0], 1.45, LEVER[2]], 'x', .09, -.05, .05, 24); });
    p.move('pull', () => { g.mat(STEEL); rod(g, [PIN[0] + .035, PIN[1], 0], 'z', .010, .27, PIN[2] + .03); rod(g, PIN, 'x', .008, -.02, .045); });
    p.move('float', () => { g.mat(IRON); rod(g, [PIN[0] + .035, PIN[1], 0], 'z', .115, -.05, .25, 24); });
  },
};
