// The inboard half chock of a 30 ft boat, hinged at its foot: up, it carries keel
// and bilge; kicked free it falls flat, and the boat hangs in her falls.
// Evidence: crew/props/lifeboat.md, "Where they hang".
//
// Axes as the davit's: x inboard, y along the ship, z up from the deck; the
// origin on the deck under the boat's keel. It falls toward +y or, with hand -1,
// toward -y: always toward the nearer end of the boat, where her bottom rises.
import {works} from '../works.mjs';
import {BOATS, Lines, plate, evenly, mix} from './_lifeboat.mjs';

export const KEEL = .42, STATION = 2.2, REACH = .86;  // keel over the deck; place along the boat; how far in it goes: no higher than broad at the end, as in Rau
const C = .72; // where the hook stands
const B = new Lines(BOATS.lifeboat), GAP = .014 /* boats of one bank share a trim, their decks do not quite */, LAP = .062/* wood along the top, and the edge of a lap stands out */, PIN = .045, WEB = .008, PAD = .045;
// Top, against the hull: a flat for the keel, then her planks, a little clear.
// The gap is square to the planks, for at the bilge they stand steep.
const skin = w => B.floor(STATION, w), top = w => { if (w < .07) return KEEL - GAP - .032; const k = (skin(w + .01) - skin(w - .01)) / .02; return KEEL + skin(w) - (LAP + GAP) * Math.hypot(1, k); };
const crown = top(REACH), S = [[1.075, 1], [1.055, .86], [.985, .66], [.955, .48], [.985, .30], [1.045, .14], [1.075, 0]].map(([w, t]) => [w - 1.02 + REACH, t]); // the S of its inboard end: Rau

const make = hand => works({
  driver: {part: 'half', unit: 'degrees', from: 0, to: 86, rest: 0, secs: .7, by: 'its own weight, once the catch is kicked free'},
  drives: {catch: {part: 'catch', unit: 'degrees', from: 0, to: 75, rest: 0, secs: .3, by: 'a kick of the foot'}},
  parts: {half: {turn: [-hand, 0, 0], at: [0, 0, PIN]}, catch: {turn: [hand, 0, 0], at: [C, -hand * .13, .04]}},
  touch: [['half', 'frame', 'hinges on their pin', {at: [.5, 0, PIN], r: 1.2}], ['catch', 'frame', 'its pin', {at: [C, -hand * .13, .04], r: .08}], ['catch', 'half', 'holds it up', {at: [C, -hand * .05, .16], r: .16}]],
});
const both = {1: make(1), '-1': make(-1)};

export const object = hand => ({
  name: hand > 0 ? 'lifeboat-chock' : 'lifeboat-chock-left', label: 'Half chock of a lifeboat, hinged',
  evidence: 'Inquiries 1912: Poingdestre 3290, "resting on half a chock, on the inboard chock"; Scarrott 374, a kick of the foot clears it; Boxhall, dropped down by patent levers. Form: Rau, Olympic, June 1911',
  status: 'sister', ship: 'Olympic',
  note: 'That it was half a chock, inboard, and fell at a kick is testimony on Titanic. The white plate with its S-shaped end and broad edge is Olympic’s in Rau. Its profile under the hull follows our boat. Hinge, hook and thickness are inferred.',
  mount: 'floor', budget: 700, wear: 2, material: 'store/gloss-white',
  options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 20, budget: 170}},
  look: [1.9, -1.5, 1.1], works: both[hand], joints: {keel: [0, 0, KEEL]},
  photos: [{file: 'found/stairs/rau-olympic-boat-deck.jpg', crop: [3540, 2280, 3925, 2660], note: 'Olympic, June 1911', light: 'day'}, {file: 'found/stairs/rau-olympic-boat-deck.jpg', crop: [3120, 2220, 3380, 2400], note: 'The same, the next boat', light: 'day'}],
  draw(g, p) {
    const far = p.with.form === 'far', n = far ? 5 : 12, ws = [-.07, .068, ...evenly(.09, REACH, n)], line = ws.map(w => [w, top(w)]);
    const end = (far ? [S[0], S[3], S[6]] : S).map(([w, t]) => [w, mix(PIN - .02, crown - .004, t)]);
    p.move('half', () => {
      // The web, then wood along its top and a flat along its end.
      const ring = [[-.07, PIN - .02], ...[...end].reverse(), ...[...line].reverse()]; // against the clock from starboard
      g.mat('store/gloss-white'); plate(g, ring, -WEB / 2, WEB / 2);
      const strip = (q, half, up) => { // a flat along a line, its outer face `up` off it
        const nor = q.map((c, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
        const row = (y, h) => q.map(([w, z], i) => [w + nor[i][0] * h, y, z + nor[i][1] * h]);
        for (const [a, b] of [[row(half, up), row(-half, up)], [row(-half, 0), row(half, 0)], [row(half, 0), row(half, up)], [row(-half, up), row(-half, 0)]]) g.loft([a, b], {flip: true});
        for (const [i, e] of [[0, 1], [q.length - 1, 0]]) g.loft([[row(-half, 0)[i], row(half, 0)[i]], [row(-half, up)[i], row(half, up)[i]]], {flip: !e});
      };
      strip(line, PAD, .024); strip([...end].map(([w, z]) => [w, z]), .034, .008);
      if (far) return;
      // Knuckles, and a stiffener down the web as on Olympic's.
      g.mat('store/galvanised'); for (const w of [.10, .48, .82]) g.tube([[w - .05, 0, PIN], [w + .05, 0, PIN]], .016, 8, {caps: true});
      { const y = -hand * (WEB / 2 + .011); g.tube([[C - .012, -hand * WEB / 2, .205], [C - .012, y - hand * .008, .205], [C + .012, y - hand * .008, .205], [C + .012, -hand * WEB / 2, .205]], .004, 5); } // the eye for the hook
      g.mat('store/gloss-white'); for (const s of [1, -1]) g.box([.40, s > 0 ? WEB / 2 : -WEB / 2 - .03, PIN + .03], [.408, s > 0 ? WEB / 2 + .03 : -WEB / 2, top(.40) - .01], {step: 2});
    });
    // On the deck: the bed with its lugs, and the pin through all of it.
    g.mat('store/gloss-white'); g.box([-.10, -.085, 0], [REACH + .08, .085, .012], {step: 2, skip: '-z', ...(far ? {} : {bevel: .003})});
    if (far) { p.move('catch', () => { g.mat('store/galvanised'); g.tube([[C, -hand * .13, .04], [C, -hand * .014, .22]], .009, 3); }); return; }
    g.mat('store/galvanised'); g.tube([[-.08, 0, PIN], [REACH + .06, 0, PIN]], .009, 8, {caps: true});
    for (const w of [-.06, .20, .37, .59, .76, REACH + .03]) g.box([w - .008, -.022, .010], [w + .008, .022, PIN + .018], {step: 2, skip: '-z'});
    g.box([C - .025, -hand * .13 - .02, .010], [C - .015, -hand * .13 + .02, .06], {step: 2}); g.box([C + .015, -hand * .13 - .02, .010], [C + .025, -hand * .13 + .02, .06], {step: 2});
    p.move('catch', () => { // a hook from the deck into an eye of the web: it holds the half up until a foot knocks it out
      g.mat('store/galvanised'); const y0 = -hand * .13, y1 = -hand * (WEB / 2 + .009);
      g.tube([[C, y0, .04], [C, y0 * .72, .10], [C, y1 - hand * .022, .212], [C, y1 - hand * .012, .222], [C, y1 - hand * .002, .214], [C, y1 - hand * .002, .196]], .006, 7, {caps: true}); g.tube([[C - .02, y0, .04], [C + .02, y0, .04]], .006, 6, {caps: true});
    });
  },
});
export default object(1);
