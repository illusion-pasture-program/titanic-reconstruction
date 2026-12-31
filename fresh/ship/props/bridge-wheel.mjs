// The steering wheel outside, before the wheelhouse, on its brass standard, and the brass shaft
// with bevel wheels that joins it to the wheel inside. Turn one and the other turns with it.
// Train, sources and what is inferred: ship/bridge/steer.mjs. Page: crew/props/bridge-wheel.md.
//
// It has the origin of the inside wheel (props/bridge-telemotor.mjs), 4.09 abaft of its own:
// so the teeth of the two meet. The shaft goes down inside the standard and aft below the deck:
// on the planks stands the standard and nothing else, as in cBridge.jpg.
import {place} from '../core.mjs';
import {A, B, HANGERS, LONG, MITRE, OUT, PLATE, SHAFT, UNDER, WHEEL, dirOf, floorAt as floor, rM, train} from '../bridge/steer.mjs';
import {handWheel} from '../bridge/hand-wheel.mjs';
import {BRASS, GUN, PI, add, bush, lathe, mul, nut, ringOf, rod, sub} from '../bridge/shapes.mjs';

const UP = [0, 0, 1], DOWN = [0, 0, -1], AFT = [1, 0, 0], own = ['outer', 'leanB', 'long'], L = Math.hypot(...sub(B.foot, A.foot)), zh = OUT.hub[2], px = OUT.take, along = q => add(A.foot, mul(LONG, q));
export default {
  name: 'bridge-wheel', label: 'Steering wheel on the open bridge, and its shaft',
  evidence: 'Sale of Olympic, 1935: outside wheel 3 ft 9, teak lined with brass, brass standard, brass shaft with bevel wheels to the inside wheel; Commons, Navigation Bridge of the Olympic',
  status: 'sister', ship: 'Olympic', note: 'Way of the shaft below the deck, its hangers, the head of the standard and the teeth inferred', mount: 'floor', budget: 46000, wear: 2, material: BRASS,
  options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 6, budget: 3200}}, look: [OUT.x, 0, zh], photos: [],
  works: () => train(own),
  draw(g, p) {
    const far = p.with.form === 'far', W = p.works, n = v => far ? Math.max(6, Math.round(v * .4)) : v, lq = B.top[2] - B.foot[2], z0 = floor(px); g.step = .5;
    // --- standard: a turned pillar, hollow for the shaft, and on it a round head with the bevel wheels in it -------
    // Its flared foot is painted white on Olympic, like those of the telegraphs, with four bolts and a dark ring under it.
    g.at(place(px, 0, z0), () => {
      g.mat('store/black-paint'); g.turn([[.198, 0], [.198, .016], [.192, .020], [.150, .020]], n(36)); g.mat('store/gloss-white-cast'); g.turn([[.176, .020], [.178, .028], [.172, .036], [.138, .050], [.112, .080], [.095, .125], [.082, .20], [.073, .32], [.066, .48], [.060, .62], [.056, .690], [.060, .698], [.052, .700]], n(36));
      g.mat(BRASS); g.turn([[.052, .698], [.062, .700], [.062, .715], [.050, .725], [.044, .745], [.044, zh - z0 - .048]], n(36)); if (!far) for (const [x, y] of ringOf(4, .157, PI / 4)) nut(g, [x, y, .040], UP, .009, .010);
    });
    { const R = .066, ball = Array.from({length: far ? 7 : 15}, (_, i) => { const t = PI * i / (far ? 7.6 : 17.6); return [R * Math.sin(t), -R * Math.cos(t)]; });
      g.mat(BRASS); lathe(g, [px, 0, zh], AFT, [...ball, [.034, .078], [.029, .110], [.027, .195], [.033, .202], [.033, .244], [.028, .249], [SHAFT + .0015, .249]], n(36)); bush(g, B.top, DOWN, .0125, .022, .072, .098, n(18));
      if (!far) { lathe(g, [px + .223, 0, zh + .031], UP, [[.006, 0], [.006, .006], [.011, .008], [.011, .022], [.0125, .022], [.0125, .027], [0, .028]], 12); for (const [y, z] of ringOf(4, .0225, PI / 4)) nut(g, [px + .249, y, zh + z], AFT, .0032, .004); } }
    // --- below the deck: at either end a hanger from the plating round the bevel wheels, under each beam a bearing ---
    if (!far) {
      for (const [o, s] of [[A.foot, -1], [B.foot, 1]]) { // s: where the long shaft goes from here
        const top = floor(o[0]) - PLATE, zb = o[2] + .062, q = o === A.foot ? .075 : L - .075, c = along(q); g.mat(GUN);
        bush(g, [o[0], 0, 0], UP, .0125, .024, zb, top - .010, 24); bush(g, [o[0], 0, 0], UP, .024, .070, top - .012, top, 28); for (const [x, y] of ringOf(4, .052, PI / 4)) nut(g, [o[0] + x, y, top - .012], DOWN, .0065, .008);
        for (const e of [-1, 1]) { g.box([Math.min(o[0], c[0]) - .012, e > 0 ? .046 : -.052, c[2] - .012], [Math.max(o[0], c[0]) + .012, e > 0 ? .052 : -.046, zb + .016], {bevel: .0015}); g.box([o[0] - .012, e > 0 ? .020 : -.047, zb + .002], [o[0] + .012, e > 0 ? .047 : -.020, zb + .016], {bevel: .0015}); g.box([c[0] - .010, e > 0 ? .020 : -.047, c[2] - .009], [c[0] + .010, e > 0 ? .047 : -.020, c[2] + .009], {bevel: .0015}); }
        bush(g, c, LONG, SHAFT + .0005, .024, -.012, .012, 22); void s;
      }
      // A bearing under a beam: its cap is let up against the flange, two bolts go through both.
      for (const q of HANGERS) { const o = along(q), f = floor(o[0]) - UNDER + .0230; g.mat(GUN); bush(g, o, LONG, SHAFT + .0005, .0215, -.020, .020, 24); for (const e of [-1, 1]) { g.box([o[0] - .014, e > 0 ? .019 : -.050, o[2] - .007], [o[0] + .014, e > 0 ? .050 : -.019, f - .001], {bevel: .0015}); nut(g, [o[0], e * .038, o[2] - .007], DOWN, .0060, .007); } }
    }
    if (far) { p.move('outer', () => { g.mat(BRASS); rod(g, [0, 0, zh], AFT, SHAFT, px + .24, OUT.x, 6); handWheel(g, [OUT.x, 0, zh], WHEEL.outside, {far, lined: true}); }); p.move('leanB', () => { g.mat(BRASS); rod(g, B.top, DOWN, .012, .05, lq - .02, 6); }); p.move('long', () => { g.mat(BRASS); rod(g, A.foot, LONG, SHAFT, .02, L - .02, 6); }); return; }
    // === what turns ====================================================================================================
    p.move('outer', () => {
      g.mat(BRASS); rod(g, [0, 0, zh], AFT, SHAFT, px + rM - .004, OUT.x + .030, n(18)); handWheel(g, [OUT.x, 0, zh], WHEEL.outside, {far, lined: true});
      g.mat(BRASS); W.teeth(g, 'outer', {link: 'mitre at the outside wheel', far, rim: .014}); bush(g, B.top, AFT, SHAFT - .0002, .024, rM + .0002, rM + .010, n(20));
    });
    p.move('leanB', () => { g.mat(BRASS); rod(g, B.top, DOWN, .012, rM - .004, lq - rM + .004, n(16)); for (const l of ['mitre at the outside wheel', 'mitre at the outside foot']) W.teeth(g, 'leanB', {link: l, far, rim: .014}); bush(g, B.top, DOWN, .0118, .024, rM + .0002, rM + .010, n(18)); bush(g, B.top, DOWN, .0118, .024, lq - rM - .012, lq - rM - .0002, n(18)); });
    p.move('long', () => {
      g.mat(BRASS); rod(g, A.foot, LONG, SHAFT, rM - .004, L - rM + .004, n(16)); for (const l of ['mitre at the inside foot', 'mitre at the outside foot']) W.teeth(g, 'long', {link: l, far, rim: .012});
      bush(g, A.foot, LONG, SHAFT - .0002, .024, rM + .0002, rM + .012, n(18)); bush(g, A.foot, LONG, SHAFT - .0002, .024, L - rM - .012, L - rM - .0002, n(18));
      const q = (HANGERS[2] + HANGERS[3]) / 2; for (const e of [-1, 1]) bush(g, A.foot, LONG, SHAFT - .0002, .032, q + (e > 0 ? .0005 : -.010), q + (e > 0 ? .010 : -.0005), 22); for (const [x, y] of ringOf(4, .023, .4)) nut(g, add(along(q - .010), [0, x, y]), mul(LONG, -1), .004, .005); // flanges where its two lengths meet
    });
    void [MITRE, dirOf];
  },
};
