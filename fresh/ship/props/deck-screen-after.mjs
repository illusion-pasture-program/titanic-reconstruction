// Pair of screens high in the after wall of A, in one white frame: st0374 and st0401
// (Titanic). Dark openings .60 to 1.33 and 1.42 to 2.14 from the middle line, 1.96 to 2.58
// over the deck; a post .09 broad between them and a border of about .08. In st0374 fine
// upright strands cross the dark at about .037; woven wire or thin blades, it does not say.
//
// x 0 is the face of the plate and +x the open air, y 0 the middle of the pair.
const WHITE = 'store/gloss-white~1', DARK = 'store/iron-japanned~2', VOID = 'store/void';
export const SIZE = {mid: 1.37, open: .732, post: .088, border: .08, foot: 1.96, h: .615, pitch: .037};

export default {
  name: 'deck-screen-after', label: 'Pair of screens, after end of A', evidence: 'st0374 (Titanic) by its solved camera; st0401 for the frame', status: 'photograph',
  note: 'Upright rods inferred from the strands one sees. What lay behind is not known: a fan room by the plan.', mount: 'wall', up: 1.9, budget: 900, wear: 1, material: WHITE, look: [0, 0, .3],
  options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 10, budget: 260}},
  draw(g, p) {
    const S = SIZE, W = S.post / 2 + S.open, o = W + S.border, far = p.with.form === 'far', b = far ? {} : {bevel: .003};
    g.mat(WHITE); for (const s of [-1, 1]) g.box([-.046, s > 0 ? W : -o, -S.border], [.016, s > 0 ? o : -W, S.h + S.border], b);
    g.box([-.046, -S.post / 2, 0], [.016, S.post / 2, S.h], b); for (const [u, v] of [[-S.border, 0], [S.h, S.h + S.border]]) g.box([-.046, -W, u], [.016, W, v], b);
    for (const s of [-1, 1]) {
      const y0 = s > 0 ? S.post / 2 : -W; g.mat(VOID); for (const back of [false, true]) g.quad([-.040, y0, 0], [0, S.open, 0], [0, 0, S.h], {step: 1, back});
      const n = Math.round(S.open / S.pitch); g.mat(DARK); for (let i = 1; i < n; i++) { const y = y0 + S.open * i / n; far ? g.quad([-.012, y - .005, 0], [0, .010, 0], [0, 0, S.h], {step: 1}) : g.tube([[-.014, y, 0], [-.014, y, S.h]], .0055, 5); }
    }
  },
};
