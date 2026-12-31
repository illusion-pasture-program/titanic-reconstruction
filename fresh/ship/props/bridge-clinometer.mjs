// Dial that shows how far she lies over, on the front wall of the wheelhouse before the compass.
//
// Hichens: before the compass, "like a clock", and it stood at 5 degrees to starboard soon after the blow
// (British inquiry; he calls it a commutator). Olympic's sale of 1935, lot 4095: a mercurial wall
// clinometer by Sharman D. Neill of Belfast, 10 in across. So: a round brass instrument of 10 in with a
// weighted hand; its scale, words and works are inferred, for no picture of it is known. The hand hangs
// plumb and points at the foot of the dial to the side that lies lower. It follows the record of how she
// lay that night (bridge/level-log.mjs, below 0 = to starboard). Page: crew/props/bridge-instruments.md.
import {works} from '../works.mjs';
import {RING} from '../bridge/level-log.mjs';
import {blade, glass, ring, roundCase} from '../bridge/clocks.mjs';
import {screw} from '../bridge/instruments.mjs';
import {BRASS, DIAL, INK, IRON, lathe} from '../bridge/shapes.mjs';
import {face, line, tick, word} from './_engine-letters.mjs';

const R = .106, X = .040, OUT = [1, 0, 0], RAD = Math.PI / 180, MOST = 40;
export default {
  name: 'bridge-clinometer', label: 'Clinometer of the wheelhouse', evidence: 'R. Hichens, British inquiry, on the dial before the compass; sale of Olympic 1935, lot 4095', status: 'inferred', ship: 'Olympic', note: 'Maker and size from the sale list; face and works inferred', mount: 'wall', up: 2.24, budget: 5500, wear: 1, material: BRASS,
  options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 5, budget: 600}}, look: [X, 0, -.02],
  works: works({driver: {part: 'hand', unit: 'degrees', from: -MOST, to: MOST, rest: 0, secs: 4, log: RING.map(([t, a]) => [t, a]), by: 'the weight of the hand, held back by mercury'}, parts: {hand: {turn: [-1, 0, 0], at: [X, 0, 0], limits: [-MOST, MOST]}}, links: [], touch: [['hand', 'frame', 'the pin in the dial', {at: [X, 0, 0], r: .02}]]}),
  draw(g, p) {
    const far = p.with.form === 'far'; g.step = .3; g.mat(BRASS); roundCase(g, far ? [[.127, 0], [.127, .010], [.114, .016], [.114, .050], [R, .050], [R, X]] : [[.1255, 0], [.1270, .002], [.1270, .008], [.1250, .0105], [.1160, .0115], [.1140, .0140], [.1140, .0420], [.1165, .0440], [.1165, .0500], [.1140, .0525], [.1090, .0530], [R + .0005, .0500], [R + .0005, X - .001]], far ? 16 : 56);
    g.mat(DIAL); face(g, R, X, {n: far ? 14 : 48, rings: far ? 1 : 4}); const x = X + .0005;
    if (!far) {
      for (let i = 0; i < 4; i++) { const a = (i + .5) * Math.PI / 2; screw(g, .0105, .1210 * Math.sin(a), .1210 * Math.cos(a), .0044, 25 + 50 * i); } g.mat(INK);
      for (let i = -MOST; i <= MOST; i++) { const ten = i % 10 === 0, five = i % 5 === 0; tick(g, 180 + i, R * (ten ? .80 : five ? .84 : .88), R * .93, ten ? .0014 : five ? .0010 : .0005, x); }
      const arc = [], N = 40; for (let i = 0; i <= N; i++) arc.push((180 - MOST + 2 * MOST * i / N) * RAD); g.loft([R * .93, R * .938].map(r => arc.map(a => [x, r * Math.sin(a), r * Math.cos(a)])), {both: true});
      for (let i = -40; i <= 40; i += 10) { const a = (180 + i) * RAD, r = R * .725; line(g, String(Math.abs(i)), r * Math.sin(a), r * Math.cos(a) - .0034, .0068, x, {weight: .18}); }
      for (const [t, a] of [['STARBOARD', 116], ['PORT', -122]]) { const k = a * RAD; word(g, t, .0070, x, (u, v) => { const r = R * .90 - v, q = k - u / (R * .87); return [r * Math.sin(q), r * Math.cos(q)]; }, {weight: .17, gap: .35}); }
      line(g, 'CLINOMETER', 0, .048, .0092, x, {weight: .16, gap: .4}); line(g, 'SHARMAN D NEILL', 0, .036, .0056, x, {weight: .16}); line(g, 'BELFAST', 0, .027, .0050, x, {weight: .16, gap: .4}); ring(g, R * .97, .0008, x);
    } else { g.mat(INK); for (let i = -40; i <= 40; i += 10) tick(g, 180 + i, R * .76, R * .93, .003, x); }
    p.move('hand', () => { blade(g, .5, [[.0044, -.017], [.0030, -.010], [.0026, .022], [.0060, .031], [.0082, .038], [.0060, .045], [.0026, .053], [.0016, .072], [0, R * .87]], x + .0030, IRON); g.mat(BRASS); lathe(g, [x, 0, 0], OUT, far ? [[.007, .003], [0, .007]] : [[.0030, -.001], [.0030, .0030], [.0080, .0038], [.0080, .0058], [.0060, .0070], [0, .0076]], far ? 6 : 20); });
    glass(g, R + .001, .0500, .0025, far);
  },
};
