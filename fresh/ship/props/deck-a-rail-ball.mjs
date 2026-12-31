// Bracket of the hand rails on the houses of A: a narrow upright oval plate on the wall, a
// short neck and a small knuckle through which the rod passes. st0339 (Titanic, front of
// A): plates .104 high and .035 to .04 broad, knuckles hardly thicker than the rail, all
// one dark grey. st0312 and st0399 (Titanic): dark knuckles at the ends and in the middle.
// H1519 (Olympic) had been followed before: a round flange and a big ball.
//
// Origin on the wall behind the middle of the knuckle, x out of the wall. The rod runs
// along y at x = OUT and is drawn by the trade that hangs the rail.
import {place} from '../core.mjs';
export const OUT = .068, BALL = .0215, PLATE = [.020, .052], TILT = {tilt: Math.PI / 2};

export default {
  name: 'deck-a-rail-ball', label: 'Bracket of a hand rail',
  evidence: 'st0339, st0312 and st0399 (Titanic)', status: 'photograph',
  note: 'Plate from st0339. Neck, and how far it stands off the wall, by proportion.',
  mount: 'wall', up: .9, budget: 600, wear: 1, material: 'store/iron-japanned~2',
  options: {far: false}, forms: {far: {with: {far: true}, at: 10, budget: 150}}, look: [.04, 0, 0],
  photos: [{file: 'harland-wolff/H1519.jpg', crop: [440, 590, 700, 660], note: 'Olympic, under a bay of the lounge', light: 'day'}],

  draw(g, p) {
    const far = p.with.far, n = far ? 8 : 20, a = far ? 3 : 8, [w, h] = PLATE;
    const oval = (x, k) => Array.from({length: n + 1}, (_, i) => { const t = i / n * 2 * Math.PI; return [x, (w - k) * Math.cos(t), (h - k) * Math.sin(t)]; });
    g.loft([oval(0, 0), oval(.004, 0), oval(.007, .003)], {both: far}); g.fill(oval(.007, .003).slice(0, -1).map(q => [q[1], q[2]]), ([y, z]) => [.007, y, z], {step: 1});
    // The profile stands up from the wall and is laid over to point out of it.
    const m = far ? 6 : 14, ball = Array.from({length: a + 1}, (_, i) => { const t = -1.05 + (Math.PI / 2 + 1.05) * i / a; return [Math.max(.0004, BALL * Math.cos(t)), OUT + BALL * Math.sin(t)]; });
    g.at(place(0, 0, 0, 0, TILT), () => g.turn([[.014, .006], [.011, .016], [.0105, .036], ...ball], m));
    if (!far) for (const k of [-1, 1]) g.at(place(.007, 0, k * .036, 0, TILT), () => g.turn([[.0055, 0], [.004, .0025], [.0004, .003]], 7));
  },
};
