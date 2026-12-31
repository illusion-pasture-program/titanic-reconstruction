// The bed of B-58: white enamelled metal ends of square rods with dark mounts,
// dark mahogany boards at the sides that lift off, a lath bottom.
// H1728 shows it; the sale list of Olympic names the same bed in the same suite
// (lot 626). crew/props/bed-iron-b58.md has sizes, sources and what is open.
//
// Axes: +x to the foot, the head at -x, +y the side of the room when it stands
// as in H1728, z up. Origin on the carpet under the middle.
import {place} from '../core.mjs';
import {end, board, facing, POST, Z, HEAD} from './_bed-b58.mjs';

export const LONG = 1.964, WIDE = 1.2085;            // between the middles of the posts
const X = LONG / 2, Y = WIDE / 2, WOOD = 'store/mahogany-dark', INLAY = 'store/boxwood', IRON = 'store/galvanised', T = .018;
const OUT = Y + .005;                                 // middle of a board's thickness: just inside the outer face of the posts
// The board on the open side, from the head to a sweep and a short toe. Read at 13 points: [x, z].
const TOE = -.026, sweep = [[-.249, .765], [-.222, .7625], [-.197, .7535], [-.178, .7400], [-.168, .7240], [-.160, .6960], [-.150, .6590], [-.140, .6390], [-.129, .6220], [-.115, .6050], [-.099, .5920], [-.079, .5830], [-.058, .5790], [TOE, .5790]];
const L = X - POST / 2 - .003;                        // the boards end just short of the posts
const FRONT = [[-L, .470], [TOE, .470], ...[...sweep].reverse(), [-L, .765]], WALL = [[-L, .475], [L, .475], [L, .799], [-L, .799]];
const SHEER = .0085;                                  // of the model's deck at B-58; in H1728 the bed leans by .011 to .016 the same way
const lean = p => { const c = Math.cos(SHEER), s = Math.sin(SHEER); return [p[0] * c - p[2] * s, p[1], p[0] * s + p[2] * c]; };
// A point named from the foot post on the room side: along toward the head, across, up; and where it is in H1728.
const seen = (u, v, z, px, py) => [...lean([X - u, Y - v, z]), px, py], q = POST / 2;

export default {
  name: 'bed-iron-b58', label: 'White enamelled bedstead with mahogany side boards',
  evidence: 'Harland & Wolff H1728 (Titanic, B-58, 1912); 1935 sale list of Olympic, lot 626, the like suite: "A 4 ft. white painted and decorated bedstead, with inlaid mahogany side panels and wire lath mattress"; maker’s page of Hoskins & Sewell, 1911, for how such a cot is put together', status: 'photograph',
  note: 'Outline, rods and boards measured from the photograph. Inferred: that the metal is iron, that the dark mounts are browned brass, the drawing of the pierced panels, lath bottom and straps.',
  mount: 'floor', budget: 14000, wear: 1, solid: false,
  material: 'store/enamel-white',
  // slope: how the deck rises toward the foot, so that all four feet stand on it.
  options: {form: 'plain', slope: SHEER},
  holds: [{prop: 'bedding-b58', at: [0, 0, 0]}],
  forms: {near: {with: {form: 'near'}, at: 1.2, budget: 42000}, far: {with: {form: 'far'}, at: 9, budget: 2800}},
  look: [X, .2, .80],
  // The boards stand on the side irons by pinned straps and lift off: "detachable mahogany sides", lot 233.
  moving: {
    'board-front': {how: 'slide', axis: [0, 0, 1], from: 0, to: .045, rest: 0},
    'board-wall': {how: 'slide', axis: [0, 0, 1], from: 0, to: .045, rest: 0},
  },
  photos: [
    {file: 'harland-wolff/H1728.jpg', crop: [290, 430, 770, 835], note: 'B-58, 1912', light: 'day', shift: true, points: [
      seen(-q, -q, Z.post, 384.2, 540.3), seen(0, 0, Z.post + .088, 388.4, 514.5), seen(0, WIDE, Z.post + .088, 313.7, 481.3), seen(-.0357, -.0357, 0, 377.8, 823.2), seen(.0357, -.0357, 0, 397.6, 818.8), seen(-.0357, .0357, 0, 371.2, 813.8),
      seen(LONG, WIDE, Z.post + HEAD + .088, 651.6, 439), seen(LONG, WIDE, Z.post + HEAD, 651.6, 454.5), seen(X - TOE, -.014, .470, 626.5, 639), seen(X - TOE, -.014, .579, 626.5, 614), seen(X + .222, -.014, .7625, 670, 565)]},
    {file: 'harland-wolff/H1728.jpg', crop: [300, 470, 410, 610], note: 'Head of the foot end', light: 'day'},
    {file: 'found/bed-iron-b58/Im1911SB-Hoskins2.jpg', crop: [80, 545, 680, 960], note: 'The maker’s cot for Olympic’s Empire rooms: boards on hooks, wire bottom', light: 'day'},
    {file: 'harland-wolff/H1726.jpg', crop: [0, 420, 520, 912], note: 'B-60 has another bed: polished wood', light: 'day'}],
  // Place read from H1728: 137.967, 9.554, turned -.022. The older kind stands at 137.955, 9.515.
  as: {'first/bed': {at: [.012, .039, 0], turn: -.0217}},

  draw(g, p) {
    const {form, slope} = p.with, far = form === 'far';
    g.step = 9;
    g.at(place(0, 0, 0, 0, {tilt: -slope}), () => {
      g.at(place(X, 0, 0), () => end(g, {half: Y, form}));
      g.at(place(-X, 0, 0), () => end(g, {half: Y, rise: HEAD, head: true, form}));
      bottom(g, form);
      p.move('board-front', () => { board(g, WOOD, OUT, T, FRONT, form); inlay(g); if (!far) hooks(g, 1, [-X + .10, TOE - .30]); });
      p.move('board-wall', () => { board(g, WOOD, -OUT, T, WALL, form); if (!far) hooks(g, -1, [-X + .10, X - .10]); });    });
  },
};

// One faint pale line stands in the board where the sweep begins; H1728 shows no
// other. Taken for the inlay of lot 626; a joint in the wood would look the same.
function inlay(g) { g.mat(INLAY); g.quad([-.1970, OUT + T / 2 + .0002, .4735], [-.0010, 0, 0], [0, 0, .276]); }

// `hooks`: straps on the inner face of a board. Each has a tongue that rests on the side
// iron, and a pin under it that drops 19 mm through a hole there: lift the board
// 45 mm and it is free. The maker's cot of 1911 has hooks on its posts instead,
// but H1728 shows the posts of this bed plain. Inferred.
function hooks(g, s, xs) {
  const y = s * (OUT - T / 2); g.mat('store/steel-worn');
  for (const x of xs) {
    g.box([x - .016, y - s * .0032, .4531], [x + .016, y, .560], {bevel: .0008});
    g.box([x - .016, y - s * .030, .4531], [x + .016, y - s * .0030, .4563], {}); g.tube([[x, y - s * .021, .4540], [x, y - s * .021, .4340]], .0032, 6, {caps: true});
    for (const z of [.500, .540]) facing(g, 'y', -s, [x, y - s * .0032, z], () => g.turn([[.0042, 0], [.0034, .0012], [.0001, .0018]], 6));
  }
}

// An angle iron along each side, sockets at the posts, and steel laths: "wire
// lath mattress". All of it is under the bedding; form inferred.
function bottom(g, form) {
  const far = form === 'far', near = form === 'near', a = Y - .011, z = .4530, L = X - POST / 2; g.mat('store/enamel-white');
  for (const s of [-1, 1]) {
    g.box([-L, s * a - .0025, z - .038], [L, s * a + .0025, z], {bevel: near ? .0008 : 0, skip: '-x+x'});
    g.box([-L, s * (a - .0025) - s * .034, z - .0050], [L, s * (a - .0025), z], {skip: '-x+x'});
    if (!far) for (const e of [-1, 1]) g.box([e * L - e * .030, s * a - .0085, z - .046], [e * L, s * a + .0060, z - .0055], {bevel: near ? .0015 : 0});
  }
  for (const e of [-1, 1]) g.box([e * (L - .030) - .015, -a + .036, z - .012], [e * (L - .030) + .015, a - .036, z - .006], {skip: '-y+y'});
  if (far) return;
  g.mat(IRON); const n = near ? 15 : 11, m = near ? 9 : 5, w = a - .055;
  for (let i = 0; i < n; i++) { const y = -w + 2 * w * i / (n - 1); for (const back of [false, true]) g.quad([-L + .03, y - .011, z - (back ? .0055 : .0045)], [2 * L - .06, 0, 0], [0, .022, 0], {back}); }
  for (let i = 0; i < m; i++) { const x = -L + .20 + (2 * L - .40) * i / (m - 1); g.quad([x - .011, -a + .036, z - .0062], [.022, 0, 0], [0, 2 * a - .072, 0], {back: true}); }
}
