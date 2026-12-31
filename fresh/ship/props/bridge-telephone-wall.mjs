// The four loud-speaking telephones on the after wall of the wheelhouse, as one piece: instruments,
// lamps, plates, iron boxes, the upper box from which their current comes, a push, two small cases and
// the lead-covered cables between them with their clips.
//
// The Electrician, 4 August 1911, Fig. 17: Olympic's wheelhouse (found/bridge-instruments/el-661a).
// `at` turns a pixel of it into a place on the wall as bridge/places.mjs does (.0018 m to a pixel, its
// left is starboard), so the piece stands at (193.885, -.12, floor), turn 0. The wall itself is
// inferred, the order on it is not. Our copy was sharpened by a program: where cables cross behind each
// other they are drawn so that each has two ends. Four short ends between the pairs, which go
// nobody knows where, are left out. The round clock is bridge-clock, the round light is cut in the
// wall, and the large case at the left is the switch box of the bridge. Which instrument speaks to
// which place, and what the two small cases are, is inferred or unknown.
// Page: crew/props/bridge-instruments.md.
import {BRASS, SATIN, lathe} from '../bridge/shapes.mjs';
import {FOOT, ironBox, lead, phoneMoves, wallPhone} from '../bridge/instruments.mjs';
import {place} from '../core.mjs';

const PX = .0018, at = (u, v) => [(u - 750) * PX, 1.50 + (620 - v) * PX], HEAD = at(0, 600)[1], OUT = [1, 0, 0];
// [name of its moves, words, pixel of its middle, lamp to the side]
const FOUR = [['a-', 'FORECASTLE', 160, -98 * PX], ['b-', 'CROWS NEST', 350, 157 * PX], ['c-', 'POOP', 930, -158 * PX], ['d-', 'ENGINE ROOM', 1190, 180 * PX]], Y = u => at(u, 0)[0];
export default {
  name: 'bridge-telephone-wall', label: 'Telephones of the wheelhouse, Graham', evidence: 'The Electrician, 4 August 1911, Fig. 17 (Olympic); The Shipbuilder 1911, Fig. 135 and p. 311', status: 'sister', ship: 'Olympic', note: 'Which speaks to which place, flags and names inferred', mount: 'wall', up: 0, budget: 90000, wear: 2, material: BRASS,
  options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 4, budget: 8500}}, look: [.15, Y(930), HEAD],
  joints: {...Object.fromEntries(FOUR.map(([, says, u]) => [says.toLowerCase().replace(' ', '-').replace('crows-', ''), [.030, Y(u), HEAD + FOOT]])), current: [.060, Y(475), at(0, 1140)[1]], 'switch-box': [.060, Y(267), at(0, 322)[1]]},
  photos: [{file: 'found/bridge-instruments/el-661a-WheelHouseTelephones.jpg', note: 'Olympic, The Electrician 1911, Fig. 17', light: 'day', eye: [6, 0, at(0, 593)[1]], target: [0, 0, at(0, 593)[1]], fov: 20.2}],
  moving: Object.assign({}, ...FOUR.map(([pre, , u]) => phoneMoves(pre, [0, Y(u), HEAD]))),
  draw(g, p) {
    const far = p.with.form === 'far', r = .0070, x = .009, q = (u, v) => at(u, v), T = HEAD + FOOT + .206; g.step = .3;
    const lane = [[[423, 382], [423, 938], [300, 938], [217, 938], [217, 998]], [[433, 382], [433, 949], [402, 949], [402, 998]], [[443, 382], [443, 949], [900, 949], [970, 949], [970, 998]], [[453, 382], [453, 938], [900, 938], [1228, 938], [1228, 998]]];
    // The cables down the wall at the height of a lamp's pipe: those that lie between it and its telephone it crosses, so it is told of them.
    // The current goes up beside them, flat on the wall like them: it stood out over the pipe while the pipe went over the
    // other four, so the pipe slipped through a gap (owner's note 100). In Fig. 17 it goes in front of the whole bundle.
    const down = [...lane, [[465, 860], [465, 420]]].flatMap(l => l.slice(1).flatMap((b, i) => { const a = l[i]; return a[0] === b[0] && Math.max(q(...a)[1], q(...b)[1]) > HEAD + .08 && Math.min(q(...a)[1], q(...b)[1]) < HEAD + .04 ? [q(...a)[0]] : []; }));
    for (const [pre, says, u, lamp] of FOUR) { const off = down.map(y => (y - Y(u)) * Math.sign(lamp)).filter(v => v > 0 && v < Math.abs(lamp)), over = off.length ? [Math.min(...off) - r, Math.max(...off) + r, x + r + .0012] : null; g.at(place(0, Y(u), HEAD), () => wallPhone(g, p, {far, says, lamp, pre, k: .62, over})); }
    // Upper box, the two small cases, the push at the right.
    const [y0, z1] = q(327, 120), [y1, z0] = q(458, 366); ironBox(g, y0, z0, y1, z1, .11, far); { const [a, d] = q(812, 162), [b, c] = q(890, 301); ironBox(g, a, c, b, d, .055, far); if (!far) g.box([.055, a + .022, c + .030], [.058, b - .022, d - .030], {bevel: .001}); } { const [a, d] = q(1403, 146), [b, c] = q(1498, 285); ironBox(g, a, c, b, d, .070, far); }
    { const o = [0, ...q(1443, 700)]; g.mat(SATIN); lathe(g, o, OUT, far ? [[.036, 0], [.030, .018], [0, .024]] : [[.0370, 0], [.0370, .004], [.0350, .0065], [.0300, .0140], [.0220, .0200], [.0150, .0215], [.0130, .0195]], far ? 9 : 30); if (!far) { g.mat('store/ebonised'); lathe(g, o, OUT, [[.0125, .017], [.0125, .0235], [.0100, .0255], [0, .0262]], 22); } }
    // From the upper box to every iron box its current, side by side down the wall and along over the boxes.
    const cable = (pts, clips, foot) => lead(g, pts.map(([u, v]) => q(u, v)), r, far, {x, ends: [[[.040, q(pts[0][0], 0)[0], z0 + .010]], [[.030, q(foot, 0)[0], T + .012], [.030, q(foot, 0)[0], T - .004]]], clips: far ? [] : clips.map(([u, v, up]) => [...q(u, v), up])});
    cable(lane[0], [[423, 455, true], [423, 795, true], [300, 938]], 217); cable(lane[1], [[433, 455, true], [433, 795, true]], 402); cable(lane[2], [[443, 455, true], [443, 795, true], [560, 949], [768, 949], [868, 949]], 970); cable(lane[3], [[453, 455, true], [453, 795, true], [560, 938], [768, 938], [868, 938], [1100, 938]], 1228);
    // The current itself: up from the deck between the pairs into the upper box, and across to the switch box.
    { const [a, za] = q(475, 1140), [b] = q(465, 0), up = z0 - .020; g.mat('store/lead'); lathe(g, [.060, a, za], [0, 0, 1], [[0, -.024], [.0110, -.024], [.0150, -.010], [.0150, .010], [.0085, .024], [0, .024]], far ? 6 : 16); /* the plumber's wiped joint to the lead from below: inferred */ /* out over the two that run along to the right, then in to the wall; out again only under the box, before the last of the four */ lead(g, [[b, q(0, 885)[1]], [b, q(0, 425)[1]]], r, far, {x, ends: [[[.060, a, za], [.025, a, za + .020], [.025, a, q(0, 990)[1]], [.025, b, q(0, 962)[1]], [.025, b, q(0, 915)[1]]], [[.026, b, up - .012], [.060, q(446, 0)[0], z0 + .010]]], clips: far ? [] : [455, 795].map(v => [b, q(0, v)[1], true])}); lead(g, [q(272, 322), q(290, 330), q(290, 438), q(365, 438), q(365, 382)], r, far, {x, ends: [[[.060, ...q(267, 322)]], [[.040, ...q(365, 360)]]], clips: far ? [] : [[...q(290, 385), true], q(330, 438)]}); }
  },
};
