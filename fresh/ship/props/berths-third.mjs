// A pair of third-class berths with their bedding: shallow boxes with a dark board in front
// and a white plate at each end, checked pillow, sheet turned down, dark figured cover.
// After Byron's picture of Olympic; crew/props/berths-third.md says what is read and guessed.
//
// Axes: x out of the wall, y to the RIGHT of whoever faces the berths, z up. Origin on the
// floor at the wall, under the middle of the length. `hand` 1: pillows at the right, -1: left.
import {place} from '../core.mjs';
import {range, both, box, slab, turned} from '../trades/lower-kit.mjs';
import {board} from './_lower.mjs';
import {bedFar, covers, pillow} from './_linen-third.mjs';

export const LONG = 1.83, DEEP = .61;
// Foot of each board over the floor; the boards are HIGH: 1.192 to 1.434 and up to .668 by the
// camera refitted to BL24990/053 (4 dots of 1,200 in the mean).
const WOOD = 'store/mahogany-dark-oiled', WHITE = 'store/gloss-white', LINEN = 'store/linen-white', WIRE = 'store/galvanised', BRASS = 'store/brass-polished', TIERS = [[.427, 0], [1.192, 1]], HIGH = .242, GRIP = 1.192 + HIGH / 2;

export default {
  name: 'berths-third', label: 'Two berths of a third-class cabin',
  evidence: 'Byron, third-class cabin of Olympic (Historic England BL24990/053 shows the same): dark matt boards, white end plates, checked pillows, figured covers; one hand hold on the upper board: White Star booklet of Olympic and Titanic, third-class two-berth cabin, and H1359 (Laurentic, 1909); sixty brass bunk handles, sale list 1935, lot 2873', status: 'sister', ship: 'Olympic',
  note: '6 ft by 2 ft. Heights by the camera fitted to the picture. The hand hold stands in the middle of the board, which Byron’s picture does not reach. Spring bottoms: The Shipbuilder 1911, p0293. The uprights at the foot stand outside the picture and are inferred, the hue of pillow and cover also.',
  mount: 'floor', budget: 3200, wear: 2, solid: true, material: WOOD, foot: [0, -LONG / 2, DEEP, LONG / 2],
  // free: the head stands clear of a wall too, so it has an upright of its own.
  options: {form: 'plain', hand: 1, free: false},
  forms: {near: {with: {form: 'near'}, at: 1.3, budget: 9600}, far: {with: {form: 'far'}, at: 6, budget: 300}},
  look: [DEEP, 0, .9],
  photos: [
    {file: 'other/gaps-quarters/img/c3cabin.jpg', note: 'Byron, Olympic, third class', light: 'day'},
    {file: 'other/gaps-quarters/img/sp2.jpg', note: 'White Star booklet, Olympic and Titanic, two-berth cabin', light: 'day'}],
  draw(g, p) {
    const {form, hand, free} = p.with, draw = form === 'far' ? far : berths;
    // Drawn along x from the head, back at y = 0.
    g.at(hand > 0 ? place(0, LONG / 2, 0, -Math.PI / 2) : place(0, -LONG / 2, 0, Math.PI / 2, {mirror: true}), () => draw(g, form === 'near', free, hand));
  },
};

function berths(g, near, free, hand) {
  const L = LONG, Y = DEEP, H = HIGH; g.step = 9;
  for (const [z, up] of TIERS) {
    // The board in front, its upper edge rounded off at both ends.
    const r = (x, k) => near ? range(0, 1, 4).map(t => [x + k * .018 * (1 - Math.cos(t * Math.PI / 2)), z + H - .018 + .018 * Math.sin(t * Math.PI / 2)]) : [[x, z + H - .015], [x + k * .018, z + H]];
    g.mat(WOOD); board(g,[[.012, z], [L - .012, z], ...r(L - .012, -1), ...r(.012, 1).reverse()], [0, Y - .022, 0], [1, 0, 0], [0, 0, 1], [0, .022, 0]);
    // End plates, from .056 under the board to .046 over it, and hooked round its foot.
    g.mat(WHITE); for (const x of [0, L - .014]) slab(g, [[0, z - .056], [Y + .012, z - .056], [Y + .012, z + .012], [Y - .004, z + .03], [Y - .004, z + H], [Y - .03, z + H + .046], [0, z + H + .046]], [x, 0, 0], [0, 1, 0], [0, 0, 1], [.014, 0, 0]);
    // Angle irons that carry the bottom, and the bottom: links of wire with ticking on it.
    g.mat(WIRE); for (const y of [0, Y - .052]) box(g, .014, y, z + .010, L - .014, y + .030, z + .016, 0);
    if (near) { for (const y of range(.07, Y - .09, 8)) g.tube([[.02, y, z + .012], [L / 2, y, z - .004], [L - .02, y, z + .012]], .0022, 3); for (const x of range(.09, L - .09, 20)) g.tube([[x, .02, z + .012], [x, Y / 2, z - .003], [x, Y - .04, z + .012]], .0018, 3); }
    g.mat('store/sacking'); g.quad([.014, .004, z + .018], [0, Y - .03, 0], [L - .028, 0, 0], {step: 9});
    g.mat(WHITE); box(g, .014, 0, z + .02, L - .014, .014, z + H + .040, 0, '-y');
    // The mattress; pillow, sheet and cover over it are in _linen-third.mjs.
    g.mat(LINEN); box(g, .02, .018, z + .032, L - .02, Y - .032, z + .170, near ? .03 : .02, '-z');
    covers(g, z, L, Y, up, hand, near); pillow(g, z, up, near);
  }
  // A hand hold on the upper board, in its middle.
  const x = L / 2; g.mat(BRASS); g.tube([[x - .055, Y, GRIP], [x - .055, Y + .028, GRIP], [x + .055, Y + .028, GRIP], [x + .055, Y, GRIP]], .006, near ? 8 : 4); if (near) both(k => g.at(place(x + k * .055, Y, GRIP, Math.PI / 2), () => turned(g, 0, 0, 0, [[.016, 0], [.014, .003], [.007, .005]], 10)));
  g.mat(WHITE); posts(g, free, near ? 10 : 6, near);
}
function posts(g, free, n, near) {
  const [low, high] = TIERS.map(t => t[0]);
  for (const x of free ? [.045, LONG - .045] : [LONG - .045]) { g.tube([[x, DEEP - .035, 0], [x, DEEP - .035, high]], .013, n); if (near) g.at(place(x, DEEP - .035, 0), () => g.turn([[.034, 0], [.032, .006], [.014, .012]], 12)); }
  if (!free) g.tube([[.045, DEEP - .035, 0], [.045, DEEP - .035, low]], .013, n);
}

function far(g, near, free, hand) {
  const L = LONG, Y = DEEP; g.step = 9;
  for (const [z, up] of TIERS) {
    g.mat(WOOD); box(g, .012, Y - .022, z, L - .012, Y, z + HIGH, 0);
    g.mat(WHITE); for (const x of [0, L - .014]) box(g, x, 0, z - .056, x + .014, Y - .004, z + HIGH + .040, 0);
    g.mat('store/sacking'); g.quad([.014, .004, z + .018], [0, Y - .03, 0], [L - .028, 0, 0], {step: 9});
    // Cover and pillow keep their drawn cloth, laid on in as few faces as the cloth allows.
    bedFar(g, z, L, Y, up, hand);
  }
  g.mat(WHITE); posts(g, free, 3, false);
}
