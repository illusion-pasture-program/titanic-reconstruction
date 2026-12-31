// The screen across C between the passages round No. 1 hatch and the windlass space: SCREEN of
// ship/crew-fore-plan.mjs. The sheet has a dotted line with a door in it and no word; steel lattice
// is inferred, in the manner of the lattice gates of the lifts (H1528, ways-lifts.mjs): flat uprights
// in an angle frame, crossed bars riveted where they meet, all white.
import {deckZ, headAt} from '../plan.mjs';
import {SCREEN} from '../crew-fore-plan.mjs';
import {bar} from '../rooms/machinery-kit.mjs';
import {rivet} from '../bare-kit.mjs';

const WHITE = 'steelWhite', BRASS = 'store/brass-dull', PITCH = .16, R = .006;

// Crossed bars that fill y0..y1, z0..z1 in the plane x: one way before the other, as they are riveted.
function crossed(g, x, y0, y1, z0, z1) {
  const W = y1 - y0, H = z1 - z0; g.mat(WHITE);
  for (const way of [1, -1]) for (let c = -H + PITCH / 2; c < W; c += PITCH) {
    const a = Math.max(0, -c), b = Math.min(H, W - c); if (b - a < .03) continue;
    const y = t => way > 0 ? y0 + c + t : y1 - c - t, X = x + way * R * .9; g.tube([[X, y(a), z0 + a], [X, y(b), z0 + b]], R, 4, {caps: false});
  }
}
// Angle bars round a field: a flange in the plane and one that stands out abaft.
function frame(g, x, y0, y1, z0, z1, wide = .045, foot = true) {
  g.mat(WHITE); const T = .008, out = x - .045;
  for (const [y, k] of [[y0, 1], [y1, -1]]) { g.box([x - T / 2, Math.min(y, y + k * wide), z0], [x + T / 2, Math.max(y, y + k * wide), z1], {step: .5}); g.box([out, Math.min(y, y + k * T), z0], [x - T / 2, Math.max(y, y + k * T), z1], {step: .5}); }
  for (const [z, k] of foot ? [[z0, 1], [z1, -1]] : [[z1, -1]]) { g.box([x - T / 2, y0 + wide, Math.min(z, z + k * wide)], [x + T / 2, y1 - wide, Math.max(z, z + k * wide)], {step: .5}); g.box([out, y0 + T, Math.min(z, z + k * T)], [x - T / 2, y1 - T, Math.max(z, z + k * T)], {step: .5}); }
  for (let y = y0 + .1; y < y1 - .05; y += .32) for (const z of foot ? [z0 + wide / 2, z1 - wide / 2] : [z1 - wide / 2]) rivet(g, [x + T / 2, y, z], [1, 0, 0], .009, 6);
}

export function screen(g) {
  const {x, from, to, high, door} = SCREEN, z = deckZ('C', x), top = headAt('C', x), G = .006, face = .03; // half the thickness of the walls it stands against
  for (const [a, b] of [[from + face, door.from - .03], [door.to + .03, to - face]]) {
    // Fields about 1.1 broad between uprights.
    const n = Math.round((b - a) / 1.1), w = (b - a) / n;
    for (let i = 0; i < n; i++) { const p = a + i * w, q = p + w; frame(g, x, p, q, z + .001, z + high); crossed(g, x, p + .02, q - .02, z + .02, z + high - .02); }
  }
  // The posts of the door run up to the deck over it and hold the whole; a lintel ties them.
  g.mat(WHITE); for (const y of [door.from - .03, door.to]) { g.box([x - .025, y, z + .001], [x + .025, y + .03, z + top - z], {step: .5}); g.box([x - .06, y - .035, z + .001], [x + .06, y + .065, z + .011], {step: 1}); g.box([x - .06, y - .035, top - .010], [x + .06, y + .065, top], {step: 1}); }
  g.box([x - .02, door.from, z + door.high + G], [x + .02, door.to, z + high], {step: .5});
  // The leaf, hung to port. `leaf` wants the edges on the floor; 'b' holds the hinges.
  const a = door.from + G, b = door.to - G, lo = z + .02, hi = z + door.high, mid = lo + (hi - lo) * .5;
  g.leaf([x, a, z], [x, b, z], 'b', () => {
    frame(g, x, a, b, lo, hi, .04); g.mat(WHITE); g.box([x - .005, a + .04, mid - .02], [x + .005, b - .04, mid + .02], {step: .5});
    for (const [p, q] of [[lo, mid - .02], [mid + .02, hi]]) crossed(g, x, a + .02, b - .02, p + .02, q - .02);
    g.mat(BRASS); g.box([x - .03, a + .008, mid - .06], [x + .022, a + .036, mid + .06], {bevel: .004, step: 1}); for (const k of [-1, 1]) bar(g, [x + k * .02, a + .055, mid + .02], [x + k * .055, a + .055, mid + .02], .008, 8), bar(g, [x + k * .055, a + .045, mid + .02], [x + k * .055, a + .15, mid + .02], .008, 8);
    g.mat('store/iron-japanned'); for (const h of [lo + .22, hi - .22]) bar(g, [x, b + .001, h - .05], [x, b + .001, h + .05], .010, 8);
  });
}
