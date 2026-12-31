// The handling gear of one main engine: from left to right the lever of the
// reversing engine on its notched quadrant, the wheel of the regulator (main
// throttle), and the three levers of the cylinder drains.
//
// The starting platform lay between the engines (The Shipbuilder 1911, Plates
// VII and VIII). A stand of levers with name plates and big spoked wheels is
// seen on that of Aquitania, 1914. Which lever stood where, and the form of the
// stand on Olympic and Titanic, is not known: all of it is inferred, but every
// handle is one that such an engine must have.
//
// Origin on the floor under the middle; the man stands before it, at +x.
import {place} from '../core.mjs';
import {facing, plate} from './_engine-letters.mjs';

const PI = Math.PI, IRON = 'store/iron-oily', BRIGHT = 'store/steel-turned', BRASS = 'store/brass-polished';
const PIN = [.10, -.38, .62], ARC = .40, WHEEL = [.24, .10, 1.02], TAPS = [.36, .47, .58], TAP = [.10, 0, .72];
const lever = (at, rest, from, to) => ({how: 'turn', at, axis: [0, 1, 0], from, to, rest});

// The two stands are handed, as the engines are: `side` is PORT or STARBOARD, and the
// starboard one is the port one seen in a mirror, all but its lettering.
const MIRROR = {X: [1, 0, 0], Y: [0, -1, 0], Z: [0, 0, 1], o: [0, 0, 0], flip: true};
export const handling = (name, side) => { const hand = side === 'PORT' ? 1 : -1, over = ([x, y, z]) => [x, hand * y, z]; return {
  name, label: `Handling gear of the ${side.toLowerCase()} engine`, evidence: 'The Shipbuilder 1911, Plates VII and VIII, for its place between the engines; starting platform of Aquitania, 1914, for levers, wheels and name plates', status: 'similar', ship: 'Aquitania',
  note: 'Arrangement and form inferred', mount: 'floor', budget: 11000, wear: 2, material: IRON,
  options: {form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 8, budget: 3600}}, look: [.15, 0, .95], photos: [],
  moving: {
    reverse: lever(over(PIN), 24, -28, 28), throttle: {how: 'turn', at: over(WHEEL), axis: [1, 0, 0], from: 0, to: 1080, rest: 900},
    high: lever(over([TAP[0], TAPS[0], TAP[2]]), 0, 0, 50), middle: lever(over([TAP[0], TAPS[1], TAP[2]]), 0, 0, 50), low: lever(over([TAP[0], TAPS[2], TAP[2]]), 0, 0, 50),
  },
  draw(g, p) {
    const far = p.with.form === 'far', n = far ? 12 : 22, handed = draw => hand > 0 ? draw() : g.at(MIRROR, draw), move = (key, draw) => p.move(key, () => handed(draw)), [px, py, pz] = PIN; g.step = .35;
    handed(() => { g.mat(IRON);
    // Bed plate and two cast standards tied by a shelf.
    g.box([-.16, -.70, 0], [.22, .70, .045], {bevel: .008}); if (!far) for (const y of [-.63, -.2, .2, .63]) for (const x of [-.12, .18]) g.at(place(x, y, .045), () => g.turn([[.018, 0], [.018, .012], [.010, .013], [.010, .022], [0, .023]], 6));
    const leg = (y, top, wide) => g.loft([[.045, .15], [.12, .11], [.40, .075], [top - .10, .07], [top, .095]].map(([z, a]) => [[-a + .03, y - wide], [a + .03, y - wide], [a + .03, y + wide], [-a + .03, y + wide]].map(([x, v]) => [x, v, z])), {closeU: true, creaseCol: [0, 1, 2, 3, 4]});
    leg(-.52, .80, .035); leg(-.235, .80, .035); leg(WHEEL[1], .90, .05); leg(.66, .80, .03); leg(.28, .80, .03);
    // Shelves. The left one is slotted for the swing of the reversing lever.
    for (const [a, b] of [[-.56, -.405], [-.355, -.20]]) { g.box([-.07, a, .795], [.13, b, .82], {bevel: .004}); g.box([.112, a, .745], [.130, b, .797], {bevel: .003}); } g.box([-.07, -.41, .795], [-.03, -.35, .82], {});
    g.box([-.07, .25, .795], [.066, .69, .82], {bevel: .004}); g.box([-.03, -.55, .30], [.05, .68, .335], {bevel: .004});
    // Boards for the names, screwed to the standards.
    g.box([.075, -.555, .44], [.100, -.20, .515], {bevel: .004}); g.box([.075, .25, .50], [.100, .69, .695], {bevel: .004}); g.box([.05, WHEEL[1] - .075, .84], [.126, WHEEL[1] + .075, .882], {bevel: .003});
    // Quadrant: two notched plates with the lever between them.
    const q = a => [Math.sin(a), Math.cos(a)];
    for (const s of [-1, 1]) {
      const y = py + s * .030, a = Array.from({length: 13}, (_, i) => (-36 + 6 * i) * PI / 180), ring = [...a.map(t => [px + (ARC + .022) * q(t)[0], pz + (ARC + .022) * q(t)[1]]), ...a.toReversed().map(t => [px + (ARC - .022) * q(t)[0], pz + (ARC - .022) * q(t)[1]])];
      g.mat(BRIGHT); for (const [k, flip] of [[y + .005, true], [y - .005, false]]) g.fill(ring, ([x, z]) => [x, k, z], {step: 9, flip}); g.loft([y - .005, y + .005].map(k => [...ring, ring[0]].map(([x, z]) => [x, k, z])), {both: true});
      g.mat(IRON); for (const e of [-.55, .55]) { const [u, v] = q(e); g.tube([[px + u * (ARC - .01), y, pz + v * (ARC - .01)], [px + u * .22, y, .81]], .010, 6, {caps: true}); }
      if (!far) for (const t of [-28, -14, 0, 14, 28]) { const [u, v] = q(t * PI / 180); g.mat('store/ink-black'); g.box([px + u * (ARC + .023) - .004, y - .0056, pz + v * (ARC + .023) - .012], [px + u * (ARC + .023) + .004, y + .0056, pz + v * (ARC + .023) + .001], {}); }
    }
    g.mat(BRIGHT); g.tube([[px, py - .06, pz], [px, py + .06, pz]], .020, n, {caps: true});
    // Wheel of the regulator, on a spindle through its own bracket.
    const [wx, wy, wz] = WHEEL; void wx; g.mat(IRON); g.at(facing([-.05, wy, wz]), () => g.turn([[0, 0], [.07, 0], [.075, .008], [.055, .03], [.045, .11], [.06, .125], [.06, .15], [.03, .155]], n)); g.box([-.04, wy - .05, .88], [.05, wy + .05, wz - .03], {bevel: .008});
    // Drain cocks: three short levers, down for shut.
    for (const y of TAPS) { g.mat(BRIGHT); g.tube([[TAP[0] - .06, y, TAP[2]], [TAP[0] - .06, y, .795]], .008, 6); g.tube([[TAP[0], y - .03, TAP[2]], [TAP[0], y + .03, TAP[2]]], .010, 8, {caps: true}); g.mat(IRON); g.box([TAP[0] - .075, y - .022, TAP[2] - .02], [TAP[0] - .012, y + .022, TAP[2] + .02], {bevel: .003}); }
    });
    move('reverse', () => {
      g.mat(BRIGHT); g.loft([[-.03, .024], [.05, .022], [.42, .015], [.60, .013]].map(([z, a]) => [[-a, -.009], [a, -.009], [a, .009], [-a, .009]].map(([x, y]) => [px + x, py + y, pz + z])), {closeU: true, creaseCol: [0, 1, 2, 3, 4]});
      g.at(place(px, py, pz + .60), () => g.turn([[.012, -.01], [.016, .004], [.018, .05], [.016, .11], [.011, .135], [0, .14]], n)); // grip, and the trigger that lifts the catch
      g.tube([[px + .036, py, pz + .60], [px + .040, py, pz + .66], [px + .030, py, pz + .72]], .005, 6, {caps: true}); g.tube([[px + .030, py, pz + .60], [px + .026, py, pz + ARC - .03]], .0045, 6, {caps: true}); g.box([px + .012, py - .012, pz + ARC - .034], [px + .040, py + .012, pz + ARC - .012], {bevel: .002});
    });
    move('throttle', () => g.at(facing(WHEEL), () => {
      g.mat(BRIGHT); g.turn([[.017, -.17], [.017, -.02], [.040, -.018], [.044, 0], [.036, .022], [.016, .026], [.014, .040], [0, .041]], n);
      const parts = far ? 18 : 36, rim = Array.from({length: parts + 1}, (_, i) => { const t = i / parts * 2 * PI; return [.25 * Math.cos(t), .25 * Math.sin(t), 0]; }); g.tube(rim, .0135, far ? 6 : 10); g.mat('store/red-paint'); for (let i = 0; i < 6; i++) { const t = i / 6 * 2 * PI; g.tube([[.035 * Math.cos(t), .035 * Math.sin(t), 0], [.244 * Math.cos(t), .244 * Math.sin(t), 0]], .0085, 6); }
      g.mat(BRASS); g.at(place(.25, 0, 0), () => g.turn([[.010, .010], [.013, .02], [.015, .05], [.012, .08], [0, .086]], far ? 8 : 12));
    }));
    ['high', 'middle', 'low'].forEach((k, i) => { const y = TAPS[i];
      move(k,() => { g.mat(BRIGHT); g.tube([[TAP[0], y, TAP[2]], [TAP[0] + .03, y, TAP[2] + .12], [TAP[0] + .05, y, TAP[2] + .30]], .0085, 8); g.mat(BRASS); g.at(place(TAP[0] + .05, y, TAP[2] + .31), () => g.turn([[0, -.022], [.014, -.016], [.019, 0], [.014, .016], [0, .022]], far ? 8 : 14)); }); });
    if (far) return;
    // Names, each on its own board or on the front of a shelf.
    const named = (t, y, z, h, x) => plate(g, t, hand * y, z, h, x);
    named(`${side} ENGINE`, .47, .560, .0195, .1002);
    named('REVERSING', -.378, .478, .018, .1002); named('REGULATOR', .10, .861, .011, .1262);
    ['H.P.', 'I.P.', 'L.P.'].forEach((t, i) => named(t, TAPS[i], .670, .012, .1002)); named('DRAINS', .47, .626, .012, .1002);
  },
}; };
