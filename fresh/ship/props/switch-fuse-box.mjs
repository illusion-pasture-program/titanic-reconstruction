// An iron-clad switch and fuse box: a cast case on a wooden board, stood off the wall on iron brackets; for each
// way a door with its fuses behind it and the lever of its switch beside; a gland for every cable.
//
// The Shipbuilder 1911, p. 0304 and Fig. 127: switch and fuse boxes, fed from the master boxes. The case is .95
// by .11 by .80, as the lists of electrical have it and as trades/hold-lamps.mjs and purser-tube.mjs draw theirs.
// Doors, levers, plates and glands are inferred: no picture of a box for a lift is known.
//
// Axes: x out of the wall, y along it, z up. The origin lies on the face of the wall, at the height where the
// list has the joints of the box; the head of the case is .04 over it, so that every cable ends inside.
// `ways`: 3 or 1. `off`: from the wall to the middle of the case. Where the cables come in: LEADS.
import {place} from '../core.mjs';
import {words} from '../houses.mjs';

const IRON = 'store/black-paint-cast', PLAIN = 'store/iron-japanned', BRASS = 'store/brass-satin', TEAK = 'store/teak-worn', H = Math.PI / 2;
export const CASE = {w: .95, d: .11, h: .80, head: .04};
// `leads`, one word for each cable, the feeder first: y in mm, up or back, radius in tenths of a mm. hoist/feeds.mjs
// takes them from the list, and `first`, which lift has the door on the left; tests/fresh-lift-feeds-drawn.test.js holds them together.
export const LEADS = {3: '-350up221_-100up158_125up158_350up158', 1: '0up158_-200up158'};
export const leadsIn = (t, ways) => (t || LEADS[ways]).split('_').map(l => { const [, y, way, r] = l.match(/^(-?\d+)(up|back)(\d+)$/); return [y / 1000, way, r / 1e4]; });
const DOORS = {3: [['PORT', -1], ['CENTRE', 0], ['STARBOARD', 1]], 1: [['LIFT', -.5], ['', .5]]}, doorsOf = (ways, first) => ways === 3 && first === 'starboard' ? [['STARBOARD', -1], ['CENTRE', 0], ['PORT', 1]] : DOORS[ways];
// A gland about `o`, its nut toward `d`: 'up' or 'back'.
export function gland(g, r, n = 12) { g.turn([[r + .016, 0], [r + .016, .006], [r + .010, .008], [r + .010, .024], [r + .013, .026], [r + .013, .040], [r + .009, .044], [r + .001, .045], [r - .001, .041], [0, .041] /* packed tight round the leads */], n); }

export default {
  name: 'switch-fuse-box', label: 'Iron-clad switch and fuse box', evidence: 'The Shipbuilder 1911, p. 0304 and Fig. 127: switch and fuse boxes fed from the master boxes', status: 'inferred', ship: 'Titanic',
  note: 'That such boxes stood between master box and motor is printed. Size after the lists of electrical; doors, levers, plates and glands inferred. The inside is not drawn.',
  mount: 'wall', budget: 5000, material: IRON, options: {ways: 3, off: .15, leads: '', first: 'starboard', form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 5, budget: 400}}, look: [.2, 0, -.35], moving: {},
  draw(g, p) {
    const {ways, off} = p.with, far = p.with.form === 'far', {w, d, h, head} = CASE, x0 = off - d / 2, x1 = off + d / 2, top = head, foot = head - h, leads = leadsIn(p.with.leads, ways), doors = doorsOf(ways, p.with.first); g.step = .4;
    // Close to the wall there is no room for a board: the case is screwed to it by four ears.
    const flat = x0 < .028; if (flat) { g.mat(IRON); for (const y of [-.43, .43]) for (const [a, b, z] of [[top - .004, top + .038, top + .020], [foot - .038, foot + .004, foot - .020]]) { g.box([0, y - .02, a], [x0 + .006, y + .02, b], {bevel: far ? 0 : .002}); if (!far) g.at(place(x0 + .006, y, z, 0, {tilt: H}), () => g.turn([[.008, 0], [.007, .003], [0, .005]], 8)); } }
    // Board and brackets: two flat irons down the wall, turned out at head and foot.
    else { g.mat(TEAK); g.box([x0 - .022, -w / 2 - .02, foot - .02], [x0, w / 2 + .02, top - .10], {bevel: far ? 0 : .003});
    g.mat(PLAIN); for (const y of [-.36, .36]) { g.box([0, y - .02, foot - .02], [.006, y + .02, top - .10]); for (const z of [foot + .04, top - .17]) { g.box([.005, y - .02, z - .004], [x0 - .021, y + .02, z + .004]); if (!far) for (const f of [-.05, .05]) g.at(place(.006, y, z + f, 0, {tilt: H}), () => g.turn([[.008, 0], [.007, .003], [0, .005]], 8)); } } }
    g.mat(IRON); g.box([x0, -w / 2, foot], [x1 - .016, w / 2, top], {bevel: far ? 0 : .008});
    if (far) { g.box([x1 - .016, -w / 2 + .02, foot + .03], [x1, w / 2 - .02, top - .03]); return; }
    // The doors, hung at their left; beside each, on the first `ways` of them, the lever of its switch.
    const wide = (w - .04) / doors.length;
    for (const [i, [name, k]] of doors.entries()) {
      const y = k * wide, a = y - wide / 2 + .008, b = y + wide / 2 - .008, z0 = foot + .03, z1 = top - .03, lever = i < ways;
      g.mat(IRON); g.box([x1 - .017, a, z0], [x1 - .004, b, z1], {bevel: .003}); g.box([x1 - .005, a + .03, z0 + .03], [x1, b - .03, z1 - .03], {bevel: .002});
      g.mat(PLAIN); for (const z of [z0 + .10, z1 - .10]) g.tube([[x1 - .004, a - .002, z - .025], [x1 - .004, a - .002, z + .025]], .006, 8, {caps: true});
      // Wing nut that holds the door shut.
      g.mat(BRASS); g.at(place(x1 - .004, b - .014, z0 + .16, 0, {tilt: H}), () => g.turn([[.010, 0], [.010, .004], [.006, .007], [.006, .016], [0, .018]], 10)); g.box([x1 + .004, b - .017, z0 + .142], [x1 + .010, b - .011, z0 + .178], {bevel: .001});
      if (name) g.box([x1 - .001, y - .095, z1 - .135], [x1 + .002, y + .095, z1 - .095], {bevel: .0006}); g.mat('black'); if (name) words(g, name, (u, v) => [[x1 + .0024, y + u, z1 - .123 + v], [1, 0, 0]], .016);
      if (!lever) continue;
      // Quick-break switch: a boss through the door, a lever on it, a knob of wood, and the words of its two places.
      const c = z0 + .38; g.mat(BRASS); g.at(place(x1 - .001, y, c, 0, {tilt: H}), () => g.turn([[.034, 0], [.034, .004], [.018, .008], [.018, .022], [.012, .026], [0, .027]], 18)); g.box([x1 + .014, y - .007, c - .004], [x1 + .021, y + .007, c + .095], {bevel: .001});
      g.mat(TEAK); g.at(place(x1 + .020, y, c + .083, 0, {tilt: H}), () => g.turn([[.006, 0], [.008, .010], [.013, .026], [.012, .040], [0, .047]], 12));
      g.mat('white'); for (const [t, z] of [['ON', c + .125], ['OFF', c - .075]]) words(g, t, (u, v) => [[x1 + .0004, y + u, z + v], [1, 0, 0]], .015);
    }
    g.mat(PLAIN); for (const y of [-w / 2 + .03, 0, w / 2 - .03]) for (const z of [top - .014, foot + .014]) g.at(place(x1 - .017, y, z, 0, {tilt: H}), () => g.turn([[.007, 0], [.006, .003], [0, .004]], 6));
    g.mat(BRASS); for (const [y, way, r] of leads) g.at(way === 'up' ? place(off, y, top - .001) : place(x0 + .001, y, 0, 0, {tilt: -H}), () => gland(g, r));
  },
};
