// The counter of a main engine: a flat iron box with a glazed slot, six white
// figures on black drums behind it. A lever, rocked once at every turn of the
// engine, moves the last drum on by one; a drum that goes from 9 to 0 takes the
// next one along. Such a counter box stands on the starting platform of
// Aquitania, 1914. Its form is inferred.
//
// What it shows at any moment is reckoned in ship/engine-state.mjs, and the page
// turns the drums by it (app/gauges.ts). Drawn at nought.
//
// Origin on the board behind the middle.
import {line, facing, plate} from './_engine-letters.mjs';
import {works} from '../works.mjs';

const W = .115, H = .058, FACE = .0025, OUT = .0795, SLOT = [.094, .0097] /* half its size. The figures stand 19.5 mm apart: it was so high that those over and under the reading showed. The drums run close behind a thin front, so that a man looking down at it by 28 degrees still sees the whole figure and no other */, TALL = .0135, z0 = .012, N = 6, WIDE = 2 * SLOT[0] / N, R = .034, CX = OUT - FACE - .0015 - (R - .003), LEVER = [.045, W + .028, -.02];
const yOf = i => SLOT[0] - (i + .5) * WIDE; // drum 0 is the last figure, on the right of the reader
const DRUMS = Array.from({length: N}, (_, i) => 'drum' + i);
export default {
  name: 'engine-counter', label: 'Revolution counter', evidence: 'Counter box on the starting platform of Aquitania, 1914', status: 'similar', ship: 'Aquitania',
  note: 'Form inferred. The figure shown is reckoned, about 73 turns a minute since Queenstown, not recorded', mount: 'wall', up: 1.6, budget: 7000, wear: 1, material: 'store/iron-japanned',
  works: ({of}) => works({
    driver: {part: 'lever', unit: 'degrees', from: -14, to: 14, rest: 0, secs: .4, by: 'the main engine, once at each turn'},
    drives: Object.fromEntries(DRUMS.map((n, i) => [n, {part: n, unit: 'turns', from: 0, to: 1, rest: 0, secs: 10 ** (i + 1) * .8, by: i ? 'the drum beside it, as that goes from 9 to 0' : 'the pawl of the lever'}])),
    parts: {lever: {turn: [0, 1, 0], at: LEVER}, ...Object.fromEntries(DRUMS.map((n, i) => [n, {turn: [0, 1, 0], at: [CX, yOf(i), z0]}]))},
    links: [], counter: {of}, touch: [['frame', 'lever', 'the spindle in the side of the box', {at: [LEVER[0], W, LEVER[2]], r: .03}]],
  }),
  options: {form: 'plain', of: 'starboard', says: 'REVOLUTIONS'}, forms: {far: {with: {form: 'far'}, at: 5, budget: 1400}}, joints: {rod: [.045, W + .035, -.075]}, look: [OUT, 0, 0], photos: [],
  draw(g, p) {
    const {says, form} = p.with, far = form === 'far', s = SLOT; g.step = .2; g.mat('store/iron-japanned');
    g.box([0, -W - .016, -H - .016], [.008, W + .016, H + .016], {bevel: .002}); g.box([.008, -W, -H], [CX - R - .0005, W, H], {bevel: .0005}); // back plate, and the back of the box behind the drums
    for (const q of [-1, 1]) { g.box([.008, q > 0 ? W - .010 : -W, -H], [OUT - FACE + .0005, q > 0 ? W : -W + .010, H], {bevel: .002}); g.box([.008, -W, q > 0 ? H - .008 : -H], [OUT - FACE + .0005, W, q > 0 ? H : -H + .008], {bevel: .002}); }
    // The front is a frame round the slot.
    const at = (y0, y1, a, b) => g.box([OUT - FACE, y0, a], [OUT, y1, b], {bevel: .0006});
    at(-W, W, z0 + s[1], H); at(-W, W, -H, z0 - s[1]); at(-W, -s[0], z0 - s[1], z0 + s[1]); at(s[0], W, z0 - s[1], z0 + s[1]);
    for (const y of [-1, 1]) for (const z of [-1, 1]) g.at(facing([OUT, y * (W - .011), z * (H - .011)]), () => { g.mat('store/brass-satin'); g.turn([[.005, 0], [.0045, .002], [0, .003]], far ? 5 : 8); });
    plate(g, says, 0, -.034, .0085, OUT + .0002);
    // Ten figures round each drum, nought in the slot. As it turns forward about y the next one comes from above.
    for (let i = 0; i < N; i++) p.move(DRUMS[i], () => {
      const y = yOf(i), r = R - .003; g.mat('store/black-paint'); g.at({X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0], o: [CX, y, z0], flip: false}, () => g.turn([[r - .004, -WIDE / 2 + .0008], [r, -WIDE / 2 + .0016], [r, WIDE / 2 - .0016], [r - .004, WIDE / 2 - .0008]], far ? 12 : 22));
      g.mat('store/gloss-white'); for (let k = 0; k < 10; k++) { const t = -k * Math.PI / 5, c = Math.cos(t), n = Math.sin(t); g.at({X: [c, 0, -n], Y: [0, 1, 0], Z: [n, 0, c], o: [CX, 0, z0], flip: false}, () => line(g, String(k), y, -TALL / 2, TALL, r + .0005, {weight: .17})); }
    });
    // The lever that the engine rocks, on the end of its spindle.
    p.move('lever', () => { g.mat('store/brass-polished'); g.tube([[LEVER[0], W - .006, LEVER[2]], [LEVER[0], W + .034, LEVER[2]]], .006, 8, {caps: true}); g.tube([LEVER, [LEVER[0], LEVER[1], -.078]], .0048, 8, {caps: true}); g.at({X: [1, 0, 0], Y: [0, 0, -1], Z: [0, 1, 0], o: [LEVER[0], LEVER[1], -.075], flip: false}, () => g.turn([[0, -.008], [.009, -.007], [.009, .007], [0, .008]], 10)); });
  },
};
