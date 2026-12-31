// What the rooms take from the skeleton (steel.mjs). A plan is read to about
// .2 m, a pillar stands on a frame: so the plan says which pillar there is and
// on which line, and the frame says where it stands. plan.mjs keeps what was read.
import {itemsIn, roomOf, inside} from '../plan.mjs';
import {between, nearest, pillarsOn} from '../steel.mjs';

export const onFrame = x => nearest(x).x;
// Pillars of a room, each on its frame. `read` is the station of the plan.
export const standing = (id, kinds = /^(pier|ironPost)$/) => itemsIn(id).filter(i => kinds.test(i.kind)).map(i => ({...i, x: onFrame(i.x), read: i.x}));
// The ship's own pillars inside a room, where the skeleton has them there. Then the
// items of the plan data are not asked: those of the second and third class were
// guesses at the seating, on no frame and over nothing (#2244).
export const pillarsIn = id => { const r = roomOf(id); return pillarsOn(r.d, r.box[0], r.box[2]).filter(p => inside(r.ring, p.x, p.y)); };
export const PILLARS = 'Pillars and girders of the ship, asked of steel.mjs';
// Bays of a ceiling from a to b between beams that stand on `xs`.
export const baysOf = (a, b, xs) => [a, ...xs, b].slice(1).map((x, i) => [i ? xs[i - 1] : a, x]);
export const beamsIn = (a, b, clear = .1) => between(a + clear, b - clear).map(f => f.x);
export const STANDS = 'Each stands on the frame nearest to the place read from the plan, under its beam';
