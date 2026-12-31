// Everything by which she was conned, set down: navigating bridge, wheelhouse, chart room, docking
// bridge, compass platform. The objects are props/bridge-*.mjs; places bridge/places.mjs; runs
// crew/tools/runs-bridge-gear.mjs, and they are drawn here where they show above the deck.
//
// The standard since 25 December: the symbols of front.mjs and topside.mjs give way (they ask `NEW`); FRESH_BRIDGE=old brings them back.
// Lining of the wheelhouse: upright boards of varnished wood, from the photograph of Olympic's
// telephones (The Electrician, 4 August 1911, Fig. 17), carried from that wall to the other three
// by inference; that the wood is teak is inferred too. The chart room has them painted: inferred.
import '../photo-places.mjs';
import {plan, roomOf, deckZ} from '../plan.mjs';
import {lineOf} from '../networks.mjs';
import {clip} from '../bare-kit.mjs';
import {place} from '../core.mjs';
import {mitred} from '../fittings.mjs';
import {FRONT} from '../side.mjs';
import {take} from '../claims.mjs';
import * as P from '../bridge/places.mjs';
import {OUT, PLACE} from '../bridge/steer.mjs';
import {NEW} from '../bridge/switch.mjs';
import * as OPEN from '../bridge/open.mjs';

export {NEW};
const PI = Math.PI, FIG = 'The Electrician, 4 August 1911, Fig. 17 (Olympic)', SALE = 'Sale of Olympic, 1935', NARA = 'NARA 5722336, boat deck';
const TEAK = 'store/teak', PAINT = 'store/enamel-white', ROOMS = ['boat-wheelhouse', 'boat-chart'];

export function before() { if (NEW) take('bridge-gear', [...ROOMS.map(r => `cabins/boat/${r}#wall`), 'cabins/boat/way-8#wall-bridge' /* cabins.mjs took the open bridge for a passage and panelled it; its plates are front.mjs's, their inside is here */, 'cabins/boat/boat-chart#things' /* two desks and a linen rack, of no source */]); }

export const views = NEW ? {
  'bridge-wheelhouse-aft': {name: 'Wheelhouse, the wall of the telephones', group: 'Bridge', eye: [197.6, 1.7, 30.65], target: [193.9, -.5, 30.25], fov: 70},
  'bridge-wheelhouse': {name: 'Wheelhouse, looking forward', group: 'Bridge', eye: [194.2, 1.3, 30.7], target: [198, -.3, 30.1], fov: 75},
  'bridge-open': {name: 'Navigating bridge, from port', group: 'Bridge', eye: [198.6, 3.6, 30.8], target: [201.4, -1.2, 29.9], fov: 75},
  'bridge-chart': {name: 'Chart room', group: 'Bridge', eye: [193.5, 2.7, 30.6], target: [191.2, -.1, 29.8], fov: 78},
  'bridge-docking': {name: 'Docking bridge, the instruments', group: 'Bridge', eye: [2.3, 2.6, 27.3], target: [3.9, -.4, 26.5], fov: 65},
} : {};

// From p to q along a wall with the room to the left: x along, y into the room, z up from the floor.
const along = (g, p, q, z, draw) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; g.at({X: [...e, (deckZ('boat', q[0]) - deckZ('boat', p[0])) / l], Y: [-e[1], e[0], 0], Z: [0, 0, 1], o: [...p, z], flip: false}, () => draw(l)); };

// Upright boards with a V between them, a skirting, a rail at the head, a frame round every opening.
// `ops`: [{a, b, lo, hi}] along the wall. The bare wall is at y 0, the face of the boards at `t`.
const PITCH = .120 /* of the photograph: fifteen boards between the outer telephones */, V = .006;
export const STOP = .018;
export function lining(g, l, tall, ops, {mat = TEAK, trim = mat, t = P.BOARD, hole = null, outside = false} = {}) {
  const n = Math.max(1, Math.round(l / PITCH)), w = l / n, F = .055, lo = .11, hi = tall - .07;
  g.mat(mat);
  for (let i = 0; i < n; i++) {
    const a = i * w, b = a + w, cut = ops.filter(o => o.a - F < b - .002 && o.b + F > a + .002).sort((p, q) => p.lo - q.lo);
    // A board that an opening takes only in part is sawn: it keeps its width beside the frame.
    const lay = (u, v, z0, z1) => { if (v - u < .004 || z1 - z0 < .004) return; const e = Math.min(V, (v - u) / 3); g.loft([[u, t - V], [u + e, t], [v - e, t], [v, t - V]].map(([x, y]) => [z0, z1].map(z => [x, y, z])), {creaseRow: [1, 2], uv: (r, c) => [i * .37 + [0, .1, .9, 1][r] * (v - u), c ? z1 : z0]}); };
    let z = lo;
    for (const o of cut) { const o0 = Math.max(lo, o.lo - (o.lo > .05 ? F : 0)), o1 = Math.min(hi, o.hi + F); lay(a, b, z, o0); lay(a, Math.min(b, o.a - F), o0, o1); lay(Math.max(a, o.b + F), b, o0, o1); z = o1; }
    lay(a, b, z, hi);
  }
  g.mat(trim);
  const doors = ops.filter(o => o.lo < .05); let from = 0;
  for (const o of [...doors.sort((p, q) => p.a - q.a), {a: l + F, b: l}]) { if (o.a - F - from > .02) g.box([from, 0, 0], [o.a - F, t + .010, lo], {bevel: .004, skip: '-y-z'}); from = o.b + F; }
  g.box([0, 0, hi], [l, t + .008, tall], {bevel: .004, skip: '-y+z'});
  for (const o of ops) {
    const d = t + .008, foot = o.lo > .05;
    const s = foot ? 0 : STOP; // round a door the casing laps over its frame: daylight showed in the joint
    // Sides and head mitred; under a window they stand on the sill board, which runs past them (note 93).
    mitred(g, o.a + s, foot ? o.lo : 0, o.b - s, o.hi - s, F + s, 0, d, {b: .004, foot: true});
    if (!foot) { // stops between casing and door, 20 mm behind it, and a threshold over the joint of the two floors
      const y = -.0195; // up to the leaf: a gap of 4 mm showed the day
      for (const [a, b] of [[o.a + .001, o.a + s], [o.b - s, o.b - .001]]) g.box([a, y, 0], [b, .002, o.hi - .001], {step: .3}); g.box([o.a + s, y, o.hi - s], [o.b - s, .002, o.hi - .001], {step: .3, skip: '-x+x'});
      // Its ends lie in the casing. The leaf hangs level and the deck rises .010 under half of it: hence .030 high.
      g.box([o.a + s - .005, y, .001], [o.b - s + .005, d + .012, .030], {bevel: .004, step: .3, skip: '-z-x+x'});
      if (outside) g.box([o.a + .001, -.069, -.012], [o.b - .001, y, .0095], {step: .3, skip: '-z+y'}); // the sill, close under the leaf: day came in below it
    }
    if (foot) g.box([o.a - F, 0, o.lo - F], [o.b + F, d + .018, o.lo], {bevel: .005, skip: '-y'});
  }
  return n;
}

// What shows of a run above the deck, with clips to what is behind it. `behind(p, along)` says where that is.
// The bridge and its cabs; under the docking bridge, from the poop up; the crow's nest over its floor.
const above = p => p[0] > 191 && p[0] < 203 && (Math.abs(p[1]) < 4.1 || Math.abs(p[1]) > 11.6) && p[2] > deckZ('boat', p[0]) - .02 && p[2] < deckZ('boat', p[0]) + P.ROOF + .01 /* into the ceiling: over it nothing is drawn of a run */
  || p[0] < 5 && p[2] > deckZ('B', p[0]) - .02 || p[0] > 221.5 && p[0] < 224.6 && p[2] > 35.63;
export function shown(id) {
  const {line, sec} = lineOf(id), out = []; let now = null;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], A = above(a), B = above(b);
    if (!A && !B) { now = null; continue; }
    // Where it passes the edge, by halving.
    const mid = () => { let u = 0, v = 1; for (let n = 0; n < 24; n++) { const t = (u + v) / 2, p = a.map((c, k) => c + (b[k] - c) * t); if (above(p) === A) u = t; else v = t; } return a.map((c, k) => c + (b[k] - c) * v); };
    if (!now) { now = [A ? a : mid()]; out.push(now); }
    now.push(B ? b : mid()); if (!B) now = null;
  }
  return {pieces: out, r: sec.d / 2};
}
const CASING = FRONT.cab.out - FRONT.cab.lamp.deep; // of the side lights: their leads come up on it
const FACES = [[1, CASING, [0, 1, 0]], [1, -CASING, [0, -1, 0]],[0, P.AFTER, [-1, 0, 0]], [0, P.FORE, [1, 0, 0]], [0, P.FORE_OUT, [-1, 0, 0]], [0, P.CHART, [-1, 0, 0]], [0, P.CHART_FORE, [1, 0, 0]], [0, 201.95, [1, 0, 0]]];
function behind(p) {
  let best = {reach: .13}; for (const [k, v, out] of FACES) { const d = Math.abs(p[k] - v); if (d < best.reach && (p[k] - v) * out[k] <= .001) best = {out, reach: d}; }
  // In a wing cab the Morse lead goes up the after wall; its place inside is also that of the key.
  if (Math.abs(p[1]) > P.MORSE_KEY[1] - .5 && p[2] > deckZ('boat', p[0])) { const d = p[0] - P.MORSE_KEY[0]; if (d > 0 && d < best.reach) best = {out: [-1, 0, 0], reach: d}; }
  const up = deckZ('boat', p[0]) + P.ROOF - p[2]; return up > 0 && up < best.reach ? {out: [0, 0, 1], reach: up} : best;
}
const ZONE = {bridge: x => x > 100 && x < 210, poop: x => x < 100, nest: x => x > 210};
// In Fig. 17 the saddles of the leads are as pale as the leads: of lead, or painted with them. None shines as brass.
const SADDLE = mat => mat === 'store/lead' ? mat : 'store/brass-dull';
export function wire(g, id, mat = 'store/lead', zone = 'bridge') {
  const {pieces, r} = shown(id);
  for (const L of pieces) {
    if (!ZONE[zone](L[0][0])) continue;
    g.mat(mat); g.tube(L, r, 8); let d = .10;
    for (let i = 1; i < L.length; i++) {
      const a = L[i - 1], b = L[i], l = Math.hypot(...a.map((v, k) => b[k] - v)); let u = d;
      // Fore and aft under the beams of the open bridge: held at each beam, and nowhere else.
      if (Math.min(a[0], b[0]) > P.FORE_OUT && Math.abs(a[1] - b[1]) < .01 && Math.abs(a[2] - P.HEAD_OPEN(a[0])) < .03 && l > .5) {
        for (const x of OPEN.BEAMS) { const t = (x - a[0]) / (b[0] - a[0]); if (t > 0 && t < 1) { g.mat(SADDLE(mat)); clip(g, {at: a.map((v, k) => v + (b[k] - v) * t), r, along: b.map((v, k) => v - a[k]), out: [0, 0, 1], reach: Math.max(.014, r)}); } } d = .1; continue;
      }
      for (; u < l; u += .45) { const at = a.map((v, k) => v + (b[k] - v) * u / l), o = behind(at); if (o.out) { const dir = b.map((v, k) => v - a[k]); g.mat(SADDLE(mat)); clip(g, {at, r, along: dir, out: o.out, reach: Math.max(o.reach, r)}); } }
      d = u - l;
    }
  }
  return pieces.length;
}
export const WIRES = ['el/feeder/cable/bridge', 'el/em/cable/bridge', 'el/bridge/cable/navigation-lights', 'el/bridge/cable/bridge-phones', 'el/bridge/cable/whistle-switch', 'el/bridge/cable/course-board', 'el/bridge/cable/binnacle-wheelhouse', 'el/bridge/cable/binnacle-bridge', 'signal/doors/cable/bridge', 'signal/doors/cable/switch', 'signal/phone/forecastle', 'signal/phone/nest', 'signal/phone/poop', 'signal/phone/engine-room', 'signal/phone/battery', 'signal/helm-indicator', 'signal/submarine/port', 'signal/submarine/starboard', 'signal/whistle/1', 'signal/whistle/2',
  'signal/clock/wheelhouse', 'signal/clock/second-master', 'signal/morse/port', 'signal/morse/starboard', 'signal/morse-lead/port', 'signal/morse-lead/starboard', 'el/masthead-light', 'el/side-light/port', 'el/side-light/starboard'];
export const PIPES = ['signal/telemotor-pipe/a', 'signal/telemotor-pipe/b'];

export default function bridgeGear(s) {
  if (!NEW) return;
  const E = {parent: 'front/bridge', status: 'inferred', ship: 'Titanic'}, Z = x => deckZ('boat', x);
  s.part({id: 'bridge', name: 'Instruments and fittings of the bridge', ...E, material: 'store/brass-polished', evidence: `${NARA}; Shipbuilder 1911 p0301, p0328 to p0331; ${FIG}`});
  const part = (id, name, o, draw) => s.part({id: 'bridge/' + id, name, material: 'store/brass-polished', ...E, parent: 'bridge', ...o, ship: o.ship ?? (o.status === 'sister' ? 'Olympic' : o.status === 'similar' ? 'Aquitania' : E.ship)}, draw);

  for (const id of ROOMS) {
    const wheel = id === ROOMS[0], r = roomOf(id);
    part(wheel ? 'lining' : 'chart-lining', wheel ? 'Lining of the wheelhouse' : 'Lining of the chart room', {material: wheel ? TEAK : PAINT, evidence: `${NARA} for walls and openings; ${FIG} for the boards`, status: wheel ? 'sister' : 'inferred', note: 'One wall is on the photograph; the others and the wood follow it by inference'}, g => {
      const bare = {x0: wheel ? P.AFTER - P.BOARD : P.CHART - P.BOARD, x1: wheel ? P.FORE + P.BOARD : P.CHART_FORE + P.BOARD}, y0 = r.ring[0][1] + (wheel ? .070 : .045), y1 = r.ring[2][1] - (wheel ? .070 : 0); // partitions lie to port of the plan's line
      const ring = [[bare.x0, y0], [bare.x1, y0], [bare.x1, y1], [bare.x0, y1]];
      r.walls.forEach((w, i) => { const p = ring[i], q = ring[(i + 1) % 4], e = [(q[0] - p[0]) / Math.hypot(q[0] - p[0], q[1] - p[1]), (q[1] - p[1]) / Math.hypot(q[0] - p[0], q[1] - p[1])], lead = (p[0] - w.p[0]) * e[0] + (p[1] - w.p[1]) * e[1]; along(g, p, q, Z(p[0]), l => lining(g, l, r.height, w.openings.map(o => ({a: o.a - lead, b: o.b - lead, lo: o.lo, hi: o.hi})), {mat: wheel ? TEAK : PAINT, trim: TEAK, outside: wheel && (p[0] + q[0]) / 2 > P.AFTER + .1})); });
    });
    // The floors of cabins.mjs run on under the walls; the dark there was drawn into the corners of the room. This one ends in the skirting.
    part(wheel ? 'floor' : 'chart-floor', wheel ? 'Linoleum of the wheelhouse' : 'Linoleum of the chart room', {material: 'store/lino-brown', evidence: 'No picture shows the floor of either room; linoleum as in the other cabins', status: 'inferred'}, g => {
      const x0 = (wheel ? P.AFTER : P.CHART) + .004, x1 = (wheel ? P.FORE : P.CHART_FORE) - .004, y0 = r.ring[0][1] + (wheel ? .070 : .045) + P.BOARD + .004, y1 = r.ring[2][1] - (wheel ? .070 : 0) - P.BOARD - .004;
      const rows = (a, b) => { const n = Math.ceil((b - a - .24) / .45); return [a, ...Array.from({length: n + 1}, (_, i) => a + .12 + (b - a - .24) * i / n), b]; }, X = rows(x0, x1), Y = rows(y0, y1);
      g.loft(X.map(x => Y.map(y => [x, y, Z(x) + .009])), {flip: true, uv: (i, j) => [X[i], Y[j]]});
    });
  }

  { const O = {status: 'sister', evidence: 'Olympic, Navigation Bridge (cBridge.jpg), measured; H1633, March 1912'};
    part('front-wall', 'Front wall of the bridge, inside', {...O, material: 'store/enamel-white', note: 'What the pale discs are is not known'}, OPEN.front);
    part('screens', 'End screens of the bridge, inside', {...O, material: 'store/enamel-white'}, g => OPEN.screens(g, lining));
    part('ceiling', 'Ceiling of the bridge: boards and beams', {...O, material: 'store/enamel-white', note: 'Depth of the beams inferred, and that they lie at the frames'}, OPEN.ceiling);
    part('pillars', 'Pillars of the bridge', {...O, material: 'store/black-paint', note: 'One is in the picture; the second is inferred'}, g => OPEN.pillars(g));
    part('table', 'Folding table', {...O, material: 'store/mahogany', note: 'To starboard as in H1633; the picture of the whole bridge shows one to port'}, OPEN.table); }

  // The makers' objects. One place, one list: bridge/places.mjs. The wall of the telephones is one object.
  const NAMES = {'bridge-telemotor': 'Steering wheel and telemotor', 'bridge-wheel': 'Steering wheel on the open bridge', 'bridge-telegraph': 'Telegraph', 'bridge-binnacle': 'Binnacle', 'bridge-helm-indicator': 'Helm indicator', 'bridge-submarine': 'Submarine signal receiver', 'bridge-dock-wheel': 'Steering wheel of the docking bridge', 'bridge-telephone-pillar': 'Telephone on its pillar', 'bridge-telephone': 'Telephone in the crow\u2019s nest',
    'bridge-telephone-wall': 'Telephones of the wheelhouse', 'bridge-clock': 'Clock of the wheelhouse', 'bridge-clinometer': 'Clinometer', 'bridge-course-board': 'Course board', 'bridge-door-switch': 'Switch of the watertight doors', 'bridge-lights-board': 'Board of the navigation lights',
    'bridge-whistle': 'Whistle control', 'bridge-fuse-box': 'Switch and fuse box of the bridge', 'bridge-phone-battery': 'Motor generator and battery of the telephones', 'bridge-master-clock': 'Master clock', 'bridge-barometer': 'Barometer', 'bridge-morse-key': 'Morse key'}, count = {};
  for (const [name, at, turn, w, status] of P.PLACES) {
    if (!s.props?.found.has(name)) continue;
    const n = count[name] = (count[name] ?? 0) + 1;
    part(`${name.slice(7)}/${n}`, NAMES[name], {status, evidence: status === 'measured' ? `${NARA} for its place` : 'bridge/places.mjs'}, g => g.put('prop/' + name, ...at, turn, {with: w}));
  }
  part('gratings', 'Gratings at the wheels', {material: 'store/teak-scrubbed', status: 'similar', evidence: 'Wheelhouse of Aquitania, 1914; Commons, Navigation Bridge of the Olympic'}, g => {
    for (const [x, size] of Object.values(P.GRATINGS)) g.put('prop/bridge-grating', x, 0, Z(x), 0, {with: size});
  });
  part('chart-room', 'Furniture of the chart room', {material: 'store/mahogany', status: 'sister', evidence: `${SALE}, lots 22 to 27; order in the room inferred`}, g => {
    const z = Z(192.5), put = (x, y, turn, w) => g.put('prop/bridge-joinery', x, y, z, turn, {with: w});
    put(P.CHART, .19, 0, {kind: 'table'}); put(192.85, -.82, PI / 2, {kind: 'settee'}); put(192.9, 2.99, -PI / 2, {kind: 'chronometers'});
  });

  part('cables', 'Cables of the bridge', {material: 'store/lead', evidence: 'crew/tools/runs-bridge-gear.mjs; lead on clips: ' + FIG, net: WIRES}, g => { for (const id of WIRES) wire(g, id); });
  for (const [zone, id, name] of [['poop', 'signal/phone/poop', 'Cable of the telephone, up to the docking bridge'], ['nest', 'signal/phone/nest', 'Cable of the telephone in the crow\u2019s nest']]) part('cable-' + zone, name, {material: 'store/lead', evidence: 'crew/tools/runs-bridge-gear.mjs', net: [id]}, g => { wire(g, id, 'store/lead', zone); });
  part('telemotor-pipes', 'Pipes of the telemotor', {material: 'store/copper-dull', evidence: 'Shipbuilder 1911 p0329', net: PIPES, note: 'Way inferred'}, g => { for (const id of PIPES) wire(g, id, 'store/copper-dull'); });
  void [plan, place, OUT];
}
