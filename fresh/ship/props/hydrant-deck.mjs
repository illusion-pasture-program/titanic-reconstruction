// The hydrant of the weather decks, "high-pressure water valve": a globe body on a square flange,
// a branch turned up by 15 degrees with a lugged cap, and a cross bar on the spindle. The same body
// stands on the pipe in the boxes of the first and second class. Sources and measures:
// crew/props/hydrant-deck.md. Every measure is read from the drawing on page b084 of the Modelmaker's
// Manual, in dots of its picture, with the pipe 111 dots across as .076.
//
// Origin: the middle of the end of the pipe, where the flange sits; x: the way of the branch.
import {place} from '../core.mjs';

const K = .076 / 111, mm = v => v * K; // metres to a dot
const PIPE = mm(111) / 2, BODY = mm(107), NECK = mm(43), SPINDLE = mm(15), Z = dots => mm(937 - dots); // the foot of the flange lies at dot 937
const TILT = 14.5 * Math.PI / 180;
export const HEIGHT = Z(573);

export default {
  name: 'hydrant-deck', label: 'Hydrant: high-pressure water valve on the fire and wash-deck main',
  evidence: 'Titanic, A Modelmaker\'s Manual, 2005, p. b084, drawing 1:8 after the plans of Harland & Wolff; st0312 and st0399 (Titanic) and P3616 (Olympic): dark valves on pipes at the bulwark of A', status: 'measured',
  note: 'Red: p. b118 of the same book. Size from the pipe, taken as .076 across. The chain of the cap and the marks of the casting are inferred.',
  mount: 'floor', budget: 1300, wear: 2, material: 'store/red-paint', look: [.03, 0, .15],
  options: {form: 'plain', cap: true},
  forms: {near: {with: {form: 'near'}, at: 1.2, budget: 3600}, far: {with: {form: 'far'}, at: 6, budget: 60}},
  joints: {pipe: [0, 0, 0], hose: [mm(262), 0, Z(775)]},
  moving: {spindle: {how: 'turn', at: [0, 0, 0], axis: [0, 0, 1], from: 0, to: 720, rest: 0}},
  photos: [{file: 'found/steel/olympic-promenade-deck-3616.jpg', crop: [600, 1050, 800, 1250], note: 'Olympic, A deck: two of them on their pipes at the bulwark', light: 'day'}],
  draw(g, p) {
    const {form, cap} = p.with, near = form === 'near', n = near ? 28 : 16;
    if (form === 'far') {
      g.mat('store/red-paint'); g.turn([[BODY * .8, 0], [BODY, Z(800)], [NECK, Z(681)]], 6); g.at(place(mm(70), 0, Z(795), 0, {tilt: Math.PI / 2 - TILT}), () => g.turn([[mm(66), 0], [mm(72), mm(200)], [.001, mm(204)]], 5)); p.move('spindle', () => g.box([-mm(107), -mm(12), Z(618)], [mm(107), mm(12), Z(594)], {step: 1})); return;
    }
    g.step = 1; g.mat('store/red-paint');
    // Two flanges, one of the pipe and one of the body, with a joint between; four bolts through both.
    const f = mm(107); for (const [a, b] of [[937, 920.5], [919, 903]]) g.box([-f, -f, Z(a)], [f, f, Z(b)], {bevel: near ? .003 : .002});
    for (const i of [-1, 1]) for (const j of [-1, 1]) { const u = mm(80) * i, v = mm(80) * j; g.at(place(u, v, Z(903), .3 * i), () => g.turn([[mm(21), 0], [mm(21), mm(17)], [mm(18), mm(20)], [0, mm(20)]], 6, {crease: 20})); if (near) g.at(place(u, v, Z(937)), () => g.turn([[mm(12), -mm(5)], [mm(13), 0]], 8)); }
    // The body: neck, globe, shoulder and stuffing box, one casting.
    const body = near ? [[55, 903], [55, 885], [60, 873], [75, 865], [94, 859], [104, 848], [108, 832], [108, 765], [104, 749], [92, 739], [76, 731], [60, 714], [47, 696], [43, 681], [36, 680], [17, 680]] : [[55, 903], [57, 878], [92, 860], [108, 832], [108, 765], [92, 739], [60, 714], [43, 681], [17, 680]];
    g.turn(body.map(([r, z]) => [mm(r), Z(z)]), n);
    // The branch, its ring, and the cap with four lugs.
    g.at(place(0, 0, Z(800), 0, {tilt: Math.PI / 2 - TILT}), () => {
      g.turn([[mm(62), mm(60)], [mm(60), mm(118)], [mm(66), mm(126)], [mm(68), mm(140)]], n);
      g.turn([[mm(50), mm(140)], [mm(70), mm(140)], [mm(71), mm(142)], [mm(71), mm(172)], [mm(60), mm(174)]], n);
      if (!cap) { g.mat('store/brass-dull'); g.turn([[mm(58), mm(172)], [mm(58), mm(212)], [mm(48), mm(214)], [mm(46), mm(172)]], n); g.mat('store/void'); g.at(place(0, 0, mm(178)), () => g.turn([[mm(46), 0], [0, .001]], 10)); return; }
      g.turn([[mm(66), mm(174)], [mm(73), mm(175)], [mm(75), mm(178)], [mm(75), mm(268)], [mm(68), mm(276)], [mm(36), mm(284)], [0, mm(287)]], n);
      for (let i = 0; i < 4; i++) g.at(place(0, 0, 0, i * Math.PI / 2), () => g.box([mm(72), -mm(14), mm(196)], [mm(90), mm(14), mm(262)], {bevel: near ? .003 : .0015}));
    });
    // Chain from the cap to a lug on the neck.
    if (cap && near) { g.mat('store/galvanised'); const a = [mm(255), mm(80), Z(745)], b = [mm(40), mm(75), Z(890)]; const P = Array.from({length: 13}, (_, i) => { const t = i / 12; return a.map((v, k) => v + (b[k] - v) * t - (k === 2 ? .035 * Math.sin(Math.PI * t) : 0)); }); g.tube(P, .0016, 5); }
    p.move('spindle', () => {
      g.mat('store/brass-dull'); g.turn([[SPINDLE, Z(690)], [SPINDLE, Z(618)]], near ? 14 : 8);
      g.mat('store/red-paint'); if (near) g.turn([[mm(16), Z(620)], [mm(40), Z(618)], [mm(41), Z(596)], [mm(26), Z(593)]], n);
      for (const s of [-1, 1]) g.box([s > 0 ? mm(22) : -mm(107), -mm(13), Z(618)], [s > 0 ? mm(107) : -mm(22), mm(13), Z(594)], {bevel: near ? .0025 : .0012}); if (!near) g.turn([[mm(40), Z(618)], [mm(40), Z(594)], [0, Z(594)]], 10);
      g.mat('store/brass-dull'); g.at(place(0, 0, Z(594)), () => g.turn([[mm(27), 0], [mm(27), mm(19)], [mm(24), mm(21)], [0, mm(21)]], 6, {crease: 20}));
    });
  },
};
