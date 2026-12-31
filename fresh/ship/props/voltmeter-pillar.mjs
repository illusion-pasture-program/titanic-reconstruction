// The stand of voltmeters between the pairs of dynamo pillars. After fig. 619a of The
// Electrician, 28 July 1911, and the text of The Shipbuilder 1911, p0302.
//
// x toward the man at the levers, y to his right, z up, the middle of the foot is the origin.
// Two pairs of edgewise instruments turn on pivots so that they can be read from either side:
// lighting bars, power bars, and two that a plug sets to any dynamo.
import {mix} from '../core.mjs';
import {works} from '../works.mjs';
import {M, FORM, DEG, range, outX, pin} from './_switch-kit.mjs';

export const FULL = 120, DAY = 100;                   // volts: 100 was the pressure of the ship
const NAMES = ['light', 'power', 'dynamo-a', 'dynamo-b'], POST = [-.125, .125], Z = 1.295, R = .26, X0 = -.16, HALF = .056, WIN = [-.165, -.055, .055, .165], ROW = [.635, .735, .845, .945], at = i => ({post: i < 2 ? 0 : 1, side: i % 2 ? 1 : -1});
const LOW = 60, A = v => mix(-42, 42, (v - LOW) / (FULL - LOW)), up = z => ({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [0, 0, z], flip: false}), on = (x, y, z) => ({...up(0), o: [x, y, z]});

const parts = {plug: {slide: [0, 1, 0]}}, drives = {}, touch = [['plug', 'frame', 'the plug slides in its groove', {at: [.065, 0, .735], r: .1}]];
POST.forEach((y, k) => { parts[`head-${k}`] = {turn: [0, 0, 1], at: [0, y, 1.06]}; drives[`head-${k}`] = {part: `head-${k}`, unit: 'degrees', from: -20, to: 20, rest: 0, secs: 2, by: 'by hand, toward whoever reads it'}; touch.push([`head-${k}`, 'frame', 'its spindle in the socket', {at: [0, y, 1.06], r: .05}]); });
NAMES.forEach((n, i) => { const {post, side} = at(i); parts[`volts-${n}`] = {turn: [0, 1, 0], at: [X0, POST[post] + side * HALF, Z], on: `head-${post}`, zero: A(DAY)}; drives[n] = {part: `volts-${n}`, unit: 'degrees', from: -42, to: 42, rest: A(DAY), secs: 1.5, by: 'the pressure on its wires'}; });
const W = works({parts, links: [], driver: {part: 'plug', unit: 'metres', from: -.05, to: .05, rest: -.03, secs: 1, by: 'by hand, to one of the four dynamos'}, drives, touch});

export default {
  name: 'voltmeter-pillar', label: 'Pillar of the main voltmeters',
  evidence: 'The Electrician, 28 July 1911, p. 619, main voltmeter pillar; The Shipbuilder 1911, p0302: four revolving voltmeters on a stand between the dynamo pillars', status: 'sister', ship: 'Olympic',
  note: 'Form from the picture, sizes by its height against the pillars. Inferred: the scale from 60 to 120 volts, that the pointer turns about a level axis behind the curved scale, and which instrument reads what.',
  mount: 'floor', budget: 9000, wear: 1, material: M.cast,
  options: {form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 3}, far: {with: {form: 'far'}, at: 12}},
  joints: {el: [0, 0, 0]}, look: [.1, 0, 1.2], works: W,
  photos: [{file: 'found/machinery/619a-MainVoltmeterPillar.jpg', crop: null, note: 'Olympic, 1911', light: 'room'}],
  draw(g, p) {
    const F = FORM[p.with.form] ?? FORM.plain, seg = F.small;
    g.mat(M.cast); g.turn(F.far ? [[.235, 0], [.12, .15], [.075, .56]] : [[.235, 0], [.237, .030], [.225, .050], [.185, .070], [.150, .100], [.122, .150], [.104, .22], [.090, .32], [.080, .45], [.076, .55], [.100, .556], [.100, .570]], F.round * 1.5 | 0);
    if (F.bolts) { g.mat(M.forged); for (let i = 0; i < 4; i++) { const a = (45 + i * 90) * DEG; g.at(on(.208 * Math.cos(a), .208 * Math.sin(a), .058),() => g.turn([[.012, 0], [.012, .010], [.0003, .012]], 6)); } }
    // The box with its lit windows; before it the groove of the plug with four peep holes.
    g.box([-.060, -.24, .565], [.055, .24, 1.03], {bevel: F.bevel && .012});
    // The face, .008 thick, stands round the windows: twelve about the edge, as in the picture.
    g.mat(M.grey); for (const y of WIN) for (const z of ROW) if (Math.abs(y) > .1 || z < .7 || z > .9) g.box([.055, y - .032, z - .032], [.057, y + .032, z + .032]);
    g.mat(M.cast); const gap = (list, h, end0, end1) => [end0, ...list.flatMap(v => [v - h, v + h]), end1]; if (!F.far) { const Y = gap(WIN, .032, -.232, .232), V = gap(ROW, .032, .575, 1.02); for (let i = 0; i < V.length - 1; i += 2) g.box([.055, Y[0], V[i]], [.063, Y.at(-1), V[i + 1]], {bevel: F.bevel && .0015}); for (let j = 1; j < V.length - 1; j += 2) { const mid = j === 3 || j === 5; for (let i = 0; i < Y.length - 1; i += 2) if (!mid || i !== 4) g.box([.055, Y[i], V[j]], [.063, Y[i + 1], V[j + 1]]); if (mid) g.box([.055, WIN[1] - .032, V[j]], [.063, WIN[2] + .032, V[j + 1]]); }
      g.mat(M.ink); for (const y of [-.034, .034]) for (const z of [.828, .866]) g.box([.063, y - .026, z - .013], [.0635, y + .026, z + .013]); g.mat(M.bright); for (const z of [.722, .744]) g.box([.063, -.075, z], [.068, .075, z + .005]); }
    p.move('plug', () => { g.mat(M.rubber); g.at(outX(.063, -.03, .7355), () => g.turn([[.0055, 0], [.0055, .012], [.016, .013], [.018, .024], [.014, .036], [.0003, .040]], F.round)); });
    POST.forEach((y, k) => {
      g.mat(M.bright); g.at(on(0, y, 1.03), () => g.turn([[.040, 0], [.040, .008], [.030, .012], [.030, .040], [.0125, .040]], F.round));
      p.move(`head-${k}`, () => {
        g.mat(M.steel); g.at(on(0, y, 1.04), () => g.turn([[.0003, 0], [.012, 0], [.012, .05], [.0003, .05]], seg)); g.mat(M.iron); g.box([-.055, y - .100, 1.080], [.040, y + .100, 1.098], {bevel: F.bevel});
        for (const s of [-1, 1]) {
          const c = y + s * HALF, w = .046, n = F.near ? 12 : F.far ? 3 : 6, arc = (r, a, b) => range(a, b, n).map(q => [X0 + r * Math.cos(q * DEG), Z + r * Math.sin(q * DEG)]);
          // A case with a curved front: cheeks, back, and the scale standing in the curve.
          const cheek = [...arc(R, -50, 50), [-.055, Z + .199], [-.055, Z - .199]];
          for (const q of [-1, 1]) for (const f of [0, 1]) g.fill(cheek, ([x, z]) => [x, c + q * (w - f * .003), z], {step: 1, flip: (q > 0) !== (f > 0)});
          g.box([-.055, c - w, Z - .199], [-.050, c + w, Z + .199]); for (const [a, b] of [[arc(R, 46, 50), 1], [arc(R, -50, -46), -1]]) { void b; g.loft([-w, w].map(q => a.map(([x, z]) => [x, c + q, z])), {both: true}); }
          for (const [z, e] of [[Z + .1965, 50], [Z - .1965, -50]]) { const x = X0 + R * Math.cos(e * DEG); g.box([-.055, c - w, Math.min(z, z + Math.sign(e) * .003)], [x, c + w, Math.max(z, z + Math.sign(e) * .003)]); }
          g.mat(M.paper); g.loft([-w + .004, w - .030].map(q => arc(R - .012, -45, 45).map(([x, z]) => [x, c + q, z])), {both: true});
          if (!F.far) { g.mat(M.ink); for (let i = 0; i <= 24; i++) { if (!F.near && i % 2) continue; const a = A(LOW + i * 2.5) * DEG, r = R - .0114, wide = i % 4 ? .010 : .018, t = .0007; g.quad([X0 + r * Math.cos(a) + t * Math.sin(a), c + w - .030 - wide, Z + r * Math.sin(-a) * -1 - t * Math.cos(a)], [0, wide, 0], [-2 * t * Math.sin(a), 0, 2 * t * Math.cos(a)], {step: 1}); } }
          g.mat(M.iron);
        }
      });
    });
    // The pointer turns about the level pin; its flag stands beside the scale.
    NAMES.forEach((n, i) => { const {post, side} = at(i), c = POST[post] + side * HALF, a = A(DAY) * DEG; p.move(`volts-${n}`, () => { g.mat(M.ink); /* the movement in the back of the case is not seen: only its pointer is drawn */ const q = (r, w) => [X0 + r * Math.cos(a) - w * Math.sin(a), Z - r * Math.sin(a) - w * Math.cos(a)]; const [k, l] = [q(.168, -.0012), q(R - .010, -.0012)], [m, o] = [q(.168, .0012), q(R - .010, .0012)]; g.loft([[[k[0], c + .024, k[1]], [m[0], c + .024, m[1]]], [[l[0], c + .024, l[1]], [o[0], c + .024, o[1]]]], {both: true}); }); });
    // The wires go down inside the column.
  },
};
