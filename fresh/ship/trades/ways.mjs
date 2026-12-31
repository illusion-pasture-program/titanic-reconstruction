// Stairs that the plan data lacked, and goods lifts: places in ways-plan.mjs.
//
//   ways/third-dining   the broad third-class stair from E down to both dining saloons (#103)
//
// Form of the third-class stair: RMG 20508, Olympic, the stair up to the third-class entrance on
// C, for steps, handrails and the rails round the well. No picture of this stair is known.
import {place} from '../core.mjs';
import {plan, deckZ, deckOn, deckHalf, headAt, UNDER} from '../plan.mjs';
import * as lights from '../lights-inside.mjs';
import * as rails from '../ways-rails.mjs';
import {between, sectionUnder, pillarsOn} from '../steel.mjs';
import * as kit from '../bare-kit.mjs';
import {flight} from '../rooms/second-stairs.mjs';
import {stairRails, RAIL, HAND} from '../rooms/third-entrance.mjs';
import {level, rail, stair} from '../rooms/machinery-floors.mjs';
import {bracket} from '../rooms/machinery-kit.mjs';
import hatches, {kinds as hatchKinds} from '../hatches.mjs';
import {AFT, DINING as D, FORWARD, crewLobby, HATCH3, SPIRAL, spiralSteps} from '../ways-plan.mjs';
import {goodsLifts} from '../ways-lifts.mjs';
import {fidleyDoors} from './fidley-doors.mjs';

const WHITE = 'secondWhite', DARK = 'store/teak-worn', PLATES = 'The Shipbuilder 1911, Plates IV and V';
const THIRD = {evidence: `${PLATES}, for place, lanes and direction; form: RMG 20508`, status: 'sister', ship: 'Olympic'};

// Level rail over a deck from p to q, as round the well in RMG 20508: five bars through white
// stanchions, a dark rail on top. `posts` along it as fractions; its ends always have one.
export function guard(g, d, p, q, {n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.05)), skip = []} = {}) {
  const at = (t, h) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, deckZ(d, p[0] + (q[0] - p[0]) * t) + .004 + h];
  g.mat(DARK); g.mould(HAND, [at(0, RAIL.top), at(1, RAIL.top)], {step: .6});
  g.mat(WHITE); for (const h of RAIL.bars) g.tube([at(0, h), at(1, h)], RAIL.bar, 8);
  for (let i = 0; i <= n; i++) if (!skip.includes(i)) g.put('second/stanchion', ...at(i / n, 0), 0);
}

function dining(s) {
  const root = 'ways/third-dining', T = {wood: WHITE, field: WHITE, tread: 'secondTeak', third: true, soffit: WHITE, short: true}, m = (D.in + D.out) / 2, YS = [D.in + .11, m, D.out - .11];
  s.part({id: root, name: 'Third-class dining stairs', parent: 'ways', region: 'inner-ways-dining', material: WHITE, ...THIRD, note: 'From the after and forward lobbies on E down to the two dining saloons on F. Two stairs back to back over bulkhead H, each with two lanes and a rail between them: four lanes and three divisions, as drawn. 20 ft over all by the British report.'});
  for (const k of [1, -1]) {
    const side = k > 0 ? 'port' : 'starboard', from = k > 0 ? 'after' : 'forward', [foot, head] = k > 0 ? [D.a, D.b] : [D.b, D.a], F = {x0: foot, x1: head, z0: deckZ('F', foot), z1: deckZ('E', head)}, [lo, hi] = [k * D.in, k * D.out].sort((p, q) => p - q);
    s.part({id: `${root}/${side}`, name: `Stairs to the ${from} saloon`, parent: root, material: WHITE, ...THIRD, note: `Foot ${k > 0 ? 'aft' : 'forward'}, open to the ${from} saloon; head ${k > 0 ? 'forward' : 'aft'} on E. ${D.risers} risers of ${((F.z1 - F.z0) / D.risers * 1000).toFixed(0)} mm. The number is inferred from the height; the plate draws the lanes and not each step.`}, g => {
      flight(g, {...T, ...F, ya: lo + .01, yb: hi - .01, n: D.risers});
      // The rails are drawn climbing forward; the starboard half is the same turned round.
      g.at({X: [k, 0, 0], Y: [0, k, 0], Z: [0, 0, 1], o: [0, 0, 0], flip: false}, () => stairRails(g, {...F, x0: k * foot, x1: k * head}, YS));
    });
  }
  s.part({id: root + '/well', name: 'Floor, bulkhead and steel round the stairs', parent: root, material: WHITE, evidence: `${PLATES}: heavy stroke round the stair on F`, status: 'sister', ship: 'Olympic', note: 'Bulkhead H goes round the two halves, so that each saloon has its own stair and no way leads from one to the other below E. The coamings under the openings are as deep as the steel they cover: inferred.'}, g => {
    const z = (d, x) => deckZ(d, x), deep = sectionUnder('E', (D.a + D.b) / 2).deep, low = UNDER + deep;
    for (const k of [1, -1]) {
      const [x0, x1] = k > 0 ? [D.after - .03, D.fore - .03] : [D.after + .03, D.fore + .03], ys = [k * .03, k * (D.side - .03)].sort((p, q) => p - q);
      g.mat('secondThirdFloor'); g.quad([x0, ys[0], z('F', x0) + .004], [x1 - x0, 0, z('F', x1) - z('F', x0)], [0, ys[1] - ys[0], 0], {step: .4, uv: (s, t) => [ys[0] + t, x0 + s]});
      g.mat(WHITE);
      // The side of the enclosure on the saloon's side of the bulkhead, and a strip that closes the
      // slit between the bulkhead and the first string, and the end of the saloon's lining.
      const wall = k > 0 ? 129.894 : 132.524, foot = k > 0 ? D.a : D.b, tall = x => z('E', x) - UNDER - z('F', x), [sa, sb] = [wall, 131.674].sort((p, q) => p - q), sy = k * (D.side - .03);
      g.box([sa, sy - .005, z('F', sa)], [sb, sy + .005, z('F', sa) + tall(sa)], {step: .5});
      g.box([Math.min(wall - k * .078, foot), Math.min(0, k * .066), z('F', foot)], [Math.max(wall - k * .078, foot),Math.max(0, k * .066), z('F', foot) + tall(foot)], {step: .6});
      // Coamings: a plate at each side of the opening, from the deck to the foot of the beams.
      const Y = k * D.out, X = [D.a, D.b], top = x => z('E', x) - .002, bar = (a, b) => g.box([Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2])], [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2])], {step: .6});
      bar([X[0], Y, top(X[0]) - low], [X[1], Y + k * .010, top(X[0])]);
      for (const [x, e] of [[X[0], -1], [X[1], 1]]) bar([x, k * D.in, top(x) - low], [x + e * .010, Y + k * .010, top(x)]);
      for (let x = X[0] + .06; x < X[1] - .03; x += .115) kit.rivet(g, [x, Y, top(x) - UNDER - .05], [0, -k, 0], .011, 6);
      // Angle bars at foot and head of the plates of the bulkhead, with their rivets.
      const end = k > 0 ? D.fore - .03 : D.after + .03, e = -k;
      for (const [u, v] of [[0, .075], [top(end) - UNDER - z('F', end) - .075, top(end) - UNDER - z('F', end)]]) {
        const h = z('F', end); bar([end, ys[0], h + u], [end + e * .010, ys[1], h + v]); for (let y = ys[0] + .08; y < ys[1] - .04; y += .115) kit.rivet(g, [end + e * .010, y, h + (u + v) / 2], [e, 0, 0], .011, 6);
      }
    }
    // The strip of deck between the two openings stands on the bulkhead: its edge angles.
    for (const e of [-1, 1]) g.box([D.a, Math.min(e * .03, e * D.in), z('E', D.a) - UNDER - .08], [D.b, Math.max(e * .03, e * D.in), z('E', D.a) - UNDER], {step: .6});
  });
  s.part({id: root + '/posts', name: 'Posts beside the stairs', parent: root, material: WHITE, evidence: 'Shipbuilder 1911 p0213: lines and spacing of the pillars; form: RMG 20506', status: 'inferred', note: 'Those of the inner line under E that stand between the stair and the bulkhead.'}, g => {
    for (const p of pillarsOn('F', D.after, D.fore)) if (Math.abs(p.y) < D.side && Math.abs(p.y) > D.out) { const k = p.size.d / .12, z0 = deckZ('F', p.x); g.put('second/ironPost', p.x, p.y, z0, p.y < 0 ? Math.PI : 0, {scale: [k, k, (deckZ('E', p.x) - UNDER - sectionUnder('E', p.x).deep - z0) / 2.4]}); }
  });
  s.part({id: root + '/rails', name: 'Rails round the wells on E', parent: root, material: WHITE, ...THIRD, note: 'Round each opening but for the head of its stair. The plate draws the edge of the opening; the rails are inferred by likeness to those of the entrance on C.'}, g => {
    const y = D.out + .055, [a, b] = [D.a - .045, D.b + .045];
    guard(g, 'E', [a, 0], [b, 0]);
    guard(g, 'E', [a, y], [D.b, y]); guard(g, 'E', [a, 0], [a, y], {skip: [0, Math.round(y / 1.05)]});
    guard(g, 'E', [D.a, -y], [b, -y]); guard(g, 'E', [b, 0], [b, -y], {skip: [0, Math.round(y / 1.05)]});
  });
}

// The engineers' stair at the after end of the engine casing, from a gallery on F up to one on E
// (#108, #201, #1264). Places of flight, galleries, rails and doors: plan.engineStair. Bars and
// gratings as in the engine room below it.
function engineers(s) {
  const root = 'ways/engineers', S = plan.engineStair, f = S.climb.flights[0], width = f.treads[0].polygon[1][0] - f.treads[0].polygon[0][0], how = {evidence: PLATES, status: 'sister', ship: 'Olympic'};
  s.part({id: root, name: 'Engineers’ stair, F to E', parent: 'ways', region: 'inner-ways-engineers', material: 'machPlate', ...how, note: 'Within the engine casing, against its after bulkhead: a door from the passage on F, a gallery, the flight, a gallery and a door to the passage on E.'});
  s.part({id: root + '/stair', name: 'Flight', parent: root, material: 'machPlate', ...how, note: `${f.treads.length} risers. Steps of open bars, side plates and rails inferred from the galleries of the engine room.`}, g => stair(g, [...f.start, f.lo], [...f.finish, f.hi], width - .06, f.treads.length));
  s.part({id: root + '/galleries', name: 'Galleries and rails', parent: root, material: 'machPlate', ...how, note: 'Outlines from the plates, less a slit at the plating. Brackets under them inferred.'}, g => {
    for (const q of S.flats) { const X = q.ring.map(p => p[0]), Y = q.ring.map(p => p[1]); level(g, [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)], q.z, [], {run: Math.max(...X) - Math.min(...X) > Math.max(...Y) - Math.min(...Y) ? 'x' : 'y'}); }
    // A rail stands .03 inside its gallery; none where the plating closes the side already.
    const plated = r => Math.abs(r.a[0] - r.b[0]) < .01 && Math.abs(r.a[0] - 81.51) < .02;
    for (const r of S.rails) if (!plated(r)) {
      let {a, b} = r; const across = Math.abs(a[0] - b[0]) < .01, mid = S.flats.filter(q => q.d === r.d).map(q => q.ring.reduce((m, p) => [m[0] + p[0] / q.ring.length, m[1] + p[1] / q.ring.length], [0, 0])).sort((p, q) => Math.hypot(p[0] - (a[0] + b[0]) / 2, p[1] - (a[1] + b[1]) / 2) - Math.hypot(q[0] - (a[0] + b[0]) / 2, q[1] - (a[1] + b[1]) / 2))[0], k = across ? 0 : 1, shift = Math.sign(mid[k] - a[k]) * .03;
      a = [...a]; b = [...b]; a[k] += shift; b[k] += shift; rail(g, [a, b], r.z);
    }
    g.mat('machPlate'); const F = S.flats[0], E = S.flats[1], low = F.z - .115, knee = (x, y0, y1, z) => { const e = Math.sign(y1 - y0), ring = [[y0, z], [y0, z - .6], [y1 - e * .1, z]]; for (const k of [-1, 1]) g.fill(e * k > 0 ? ring : [...ring].reverse(), ([y, h]) => [x + k * .005, y, h], {step: .5}); };
    for (const {x} of between(81.6, 86.2)) { g.box([x - .005, F.ring[0][1] + .01, low - .06], [x + .005, F.ring[2][1] - .02, low], {step: .5}); knee(x, -7.955, F.ring[2][1] - .1, low - .06); }
    for (const x of [82.72, 83.56]) knee(x, -6.895, -5.6, E.z - .115);
    // The after ends rest on angles on the bulkhead.
    for (const q of [F, E]) { const Y = q.ring.map(p => p[1]); g.box([81.40, Math.min(...Y), q.z - .16], [81.51, Math.max(...Y), q.z - .11], {step: .5}); g.box([81.40, Math.min(...Y), q.z - .11], [81.51, Math.max(...Y), q.z - .045], {step: .5}); }
    for (const y of [-4.2, -3.7]) g.box([81.40, y - .005, E.z - .20], [83.55, y + .005, E.z - .112], {step: .5});
  });
  s.part({id: root + '/doors', name: 'Doors of the engine casing on E and F', parent: root, material: 'steelWhite', ...how, note: 'Places measured. Plate doors with a raised sill and clips: inferred.'}, g => {
    for (const t of S.gates) {
      const z = deckZ(t.d, t.x), lo = z + .08, hi = z + 2.04; g.mat('steelWhite');
      for (const [a, b, p, q] of [[t.a - .06, t.a, lo - .06, hi + .06], [t.b, t.b + .06, lo - .06, hi + .06], [t.a, t.b, hi, hi + .06], [t.a, t.b, lo - .06, lo]]) g.box([a, t.y - .035, p], [b, t.y + .035, q], {step: .6});
      g.leaf([t.a, t.y, z], [t.b, t.y, z], '', () => {
        g.mat('machWhite'); g.box([t.a + .004, t.y - .030, lo + .004], [t.b - .004, t.y - .018, hi - .004], {step: .5, bevel: .002}); for (const h of [.55, 1.35]) g.box([t.a + .05, t.y - .018, z + h], [t.b - .05, t.y + .012, z + h + .04], {step: .5});
        g.mat('store/brass-dull'); for (const k of [-1, 1]) g.tube([[t.b - .10, t.y - .024 + k * .012, z + 1.02], [t.b - .10, t.y - .024 + k * .05, z + 1.02], [t.b - .21, t.y - .024 + k * .05, z + 1.02]], .010, 8, {caps: true});
      });
    }
  });
}

// The round stair between the galleys: ways-plan.mjs, SPIRAL.
function round(s) {
  const root = 'ways/round', S = SPIRAL, steps = spiralSteps(deckZ), RAD = Math.PI / 180, how = {evidence: 'The Shipbuilder 1911, Plate IV, for D; NARA 5722336 for C, B, A and the boat deck', status: 'measured'};
  const at = (a, r, z) => [S.x + r * Math.cos(a * RAD), S.y + r * Math.sin(a * RAD), z], base = deckZ('D', S.x), top = steps.at(-1).z, exits = steps.filter(t => t.level).map(t => t.i), open = i => i < 3 || exits.some(e => i > e - 2 && i <= e);
  s.part({id: root, name: 'Round stair from the main galley to the boat deck', parent: 'ways', region: 'inner-ways-round', material: 'machPlate', ...how, note: `Up to the à la carte galley on B and the boat deck; closed off on C and A. ${steps.length} steps of ${(steps[0].rise * 1000).toFixed(0)} and ${(steps.at(-1).rise * 1000).toFixed(0)} mm, 13.5 and 15.6 to a turn, to port as one climbs. The number of steps and the way it turns are inferred from the openings and doors.`});
  s.part({id: root + '/steps', name: 'Post, steps and rail', parent: root, material: 'machPlate', ...how, note: 'Cast steps on an iron post, a stanchion to each: form inferred from stairs of the date.'}, g => {
    g.mat('machPlate'); g.at(place(S.x, S.y, 0), () => { g.turn([[S.post * 2.1, base], [S.post * 2.1, base + .02], [S.post * 1.2, base + .05], [S.post * .82, base + .06]], 18); g.turn([[S.post * .82, base + .05], [S.post * .82, top + 1.02], [S.post * 1.3, top + 1.03], [S.post * 1.1, top + 1.10], [0, top + 1.13]], 14); });
    for (const t of steps) g.at(place(S.x, S.y, t.z, t.turn * RAD), () => {
      const n = 5, half = t.by / 2, arc = r => Array.from({length: n + 1}, (_, k) => { const a = (-half - 1.5 + (2 * half + 1.5) * k / n) * RAD; return [r * Math.cos(a), r * Math.sin(a)]; }), I = arc(S.post * .9), O = arc(S.r), ring = [...O, ...I.reverse()], T = .026;
      g.mat('machCheck'); g.fill(ring, ([x, y]) => [x, y, 0], {step: .4});
      g.mat('machPlate'); g.fill(ring, ([x, y]) => [x, y, -T], {step: .4, flip: true}); g.loft([ring.map(p => [...p, -T]), ring.map(p => [...p, 0])], {closeU: true, creaseCol: ring.map((_, k) => k)});
      // Hub on the post, a rib under the middle and one along the fore edge.
      g.turn([[S.post, -t.rise + .004], [S.post * 1.15, -t.rise + .02], [S.post * 1.15, -.012], [S.post, .002]], 14);
      for (const a of [0, (-half + 2) * RAD]) { const c = Math.cos(a), q = Math.sin(a), k = .005, P = (r, o, z) => [r * c - o * q, r * q + o * c, z]; for (const e of [-1, 1]) { const w = [P(S.post, e * k, -T), P(S.r - .04, e * k, -T), P(S.r - .04, e * k, -T - .02), P(S.post, e * k, -T - .07)]; g.quad(w[e > 0 ? 0 : 1], w[e > 0 ? 1 : 0].map((v, j) => v - w[e > 0 ? 0 : 1][j]), [0, 0, -.045], {back: true}); } }
      if (!open(t.i)) { g.mat('machSteel'); g.tube([[S.r - .025, 0, -.02], [S.r - .025, 0, .90]], .008, 6); }
    });
    // Hand rail, in lengths between the ways on and off, and across the open side at the head.
    g.mat('machSteel'); const runs = []; for (const t of steps) { if (open(t.i)) { if (runs.at(-1)?.length) runs.push([]); } else { if (!runs.length) runs.push([]); runs.at(-1).push(t); } }
    for (const r of runs) if (r.length > 1) g.tube(r.flatMap((t, k) => k + 1 < r.length ? [0, .25, .5, .75].map(u => at(t.turn + u * r[k + 1].by, S.r - .025, t.z + (r[k + 1].z - t.z) * u + .90)) : [at(t.turn, S.r - .025, t.z + .90)]), .015, 9, {caps: true});
    const end = steps.at(-1).turn + steps.at(-1).by / 2 + 2; for (const h of [.5, .95]) g.tube([at(end, S.post * .8, top + h), at(end, S.r - .02, top + h)], .012, 8, {caps: true}); g.tube([at(end, S.r - .02, top - .02), at(end, S.r - .02, top + .955)], .012, 8, {caps: true});
  });
  s.part({id: root + '/walls', name: 'Walls of the round stair', parent: root, material: 'machWhite', ...how, note: 'The corner of the turbine casing that the stair stands in, plated off from it. On the boat deck this wall is needed too; higher up nothing is drawn on the plans.'}, g => {
    const D = ['D', 'C', 'B', 'A', 'boat']; g.mat('machWhite');
    for (const [i, d] of D.entries()) {
      const c = plan.cuts.find(c => c.deck === d && c.name === 'Turbine').corner, z0 = deckZ(d, S.x) + .002, z1 = i < 4 ? deckZ(D[i + 1], S.x) - UNDER : z0 + 2.76, y1 = d === 'boat' ? 2.99 : d === 'B' ? 2.88 : 3.05, x1 = 81.33, h = z1 - z0, a = c.x + .015, v = c.y + .015;
      // A wall has one face to the stair and, where one can see its other side, one .012 behind that. Its points lie .05
      // in from the corners: right in them there is no light.
      const wall = (p, q, out) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [-e[1], e[0]], S = [0, .05, ...Array.from({length: Math.ceil((l - .1) / .5) - 1}, (_, i) => .05 + (l - .1) * (i + 1) / Math.ceil((l - .1) / .5)), l - .05, l], Z = [0, .05, ...Array.from({length: Math.ceil(h / .5) - 1}, (_, i) => h * (i + 1) / Math.ceil(h / .5)), h - .05, h];
        for (const [o, flip] of out ? [[0, true], [-.012, false]] : [[0, true]]) g.loft(Z.map(z => S.map(s => [p[0] + e[0] * s + n[0] * o, p[1] + e[1] * s + n[1] * o, z0 + z])), {flip, uv: (i, j) => [S[j], Z[i]]}); };
      g.mat('machWhite'); wall([a, y1], [a, v], d === 'boat'); wall([a, v], [x1, v], d === 'boat');
      // Forward and to port, where no door is: B has its door to port, D stands open forward.
      if ('CBA'.includes(d)) wall([x1, v], [x1, y1], true); if ('DCA'.includes(d)) wall([x1, y1], [a, y1], true);
      if (d === 'D') for (const y of S.door.D) g.box([x1, y - .012, z0], [81.40, y + .012, z0 + 2.02], {step: .5});
      // Floor of chequered plate round the opening, on each deck it passes; on the boat deck at the height of the raised roof.
      if (!i) continue; const f = d === 'boat' ? top : deckZ(d, S.x) + .008, R = .685, Y = d === 'boat' ? 3.10 : y1 + (d === 'B' ? .06 : 0), n = 64, dir = Array.from({length: n}, (_, k) => [Math.cos(k / n * 2 * Math.PI), Math.sin(k / n * 2 * Math.PI)]);
      const reach = ([x, y]) => Math.min(x > 1e-9 ? (x1 + .01 - S.x) / x : x < -1e-9 ? (a - S.x) / x : 9, y > 1e-9 ? (Y - S.y) / y : y < -1e-9 ? (v - S.y) / y : 9), ring = r => dir.map(q => { const l = r ?? Math.max(R + .001, reach(q)); return [S.x + q[0] * l, S.y + q[1] * l, f]; });
      g.mat('machCheck'); g.loft([ring(R), ring(null)], {closeU: true, both: true}); g.mat('machPlate'); g.loft([ring(R).map(p => [p[0], p[1], f - .11]), ring(R)], {closeU: true, both: true});
    }
  });
  s.part({id: root + '/lamps', name: 'Lamps of the round stair', parent: root, material: 'machPlate', evidence: 'No picture known', status: 'inferred', note: 'One by each way on and off.'}, g => { for (const d of ['D', 'B', 'boat']) { const c = plan.cuts.find(c => c.deck === d && c.name === 'Turbine').corner; bracket(g, c.x + .017, 2.45, d === 'boat' ? top + 1.72 : deckZ(d, S.x) + (d === 'D' ? 3.45 : 2.95), 0, 6); } }); // over the head of whoever climbs past under it
}

// The boards of hatch 3 on the orlop, on which one stands before baggage, mails and specie. Without them one stood on
// the ceiling of the hold, .4 below the sills (#3689). Flat, at the height of the deck in the middle, where the water's
// lid lies too. The fore-and-after under them is left out: the head of the firemen's passage lies .12 below.
function hatchBoards(s) {
  const h = plan.cargo.hatches.find(h => h.path === HATCH3), z = deckZ('orlop', (h.a + h.b) / 2) + h.head, {a, b, lo, hi} = h, E = .075, T = .064;
  s.part({id: 'ways/hatch-3', name: 'Boards of hatch No. 3 on the orlop', parent: 'ways', region: 'inner-ways-hatch', material: 'store/deal-weathered', evidence: 'The Shipbuilder 1911, Plate V: size, and the doors that open over it', status: 'sister', ship: 'Olympic', note: 'Lies level with the deck because the leaves pass over it. Breadth and thickness of the boards inferred, as at the hatches on deck. They lift out for coal and cargo; the trunk above is open.'}, g => {
    g.mat('machPlate'); for (const [x0, y0, x1, y1] of [[a, lo, a + E, hi], [b - E, lo, b, hi], [a + E, lo, b - E, lo + E], [a + E, hi - E, b - E, hi]]) g.box([x0, y0, z - T], [x1, y1, z], {step: .6});
    const n = Math.round((b - a - 2 * E) / .29), w = (b - a - 2 * E) / n, m = (lo + hi) / 2;
    // Close together, a groove at each joint: through an open one the lamps of the hold shone up.
    // Rough softwood gone grey, no two boards quite of one tone: the wear goes from board to board.
    for (let i = 0; i < n; i++) for (const [k, [p, q]] of [[lo + E, m], [m, hi - E]].entries()) { g.mat('store/deal-weathered~' + (1 + (i * 7 + k * 3) % 5)); g.box([a + E + i * w, p, z - T], [a + E + (i + 1) * w, q, z], {bevel: .009, step: .6}); }
  });
}

export default function ways(s) {
  s.part({id: 'ways', name: 'Stairs and lifts added from the plates', parent: 'ship', region: 'inner-ways', material: WHITE, evidence: PLATES, status: 'sister', ship: 'Olympic'});
  rails.posts(s); s.part({id: 'ways/crew-rails', name: 'Rails round the openings of the crew’s stairs', parent: 'ways', region: 'inner-ways-crew', material: 'steelWhite', ...rails.HOW});
  for (const r of plan.runs.filter(r => rails.steel(r) && rails.pieces(r).length)) s.part({id: 'ways/crew-rails/' + r.id, name: 'Rail round the opening: ' + r.title, parent: 'ways/crew-rails', region: 'inner-ways-crew-' + r.group.toLowerCase().replace(' ', '-'), material: 'steelWhite', ...rails.HOW}, g => rails.wells(g, [r]));
  // The rails round the firemen's spiral stairs belong to those stairs: rooms/firemen-spirals.mjs.
  fidleyDoors(s); dining(s); engineers(s); round(s); forward(s); aft(s); goodsLifts(s); hoistSpace(s); hatchBoards(s); hatchKinds(s); hatches(s);
}

// The space round the stores lift on D, port, between bulkhead M and the ship's side: H1528, Olympic, looking
// aft. Read with the camera of the picture (crew/briefs/ways.md): the bulkhead stands bare, with stiffeners .84
// apart, one flange riveted to the plate and a plate at each head; the ship's side shows its frames.
// The winding machine there is the hoist maker's, the lamp the electricians'.
function hoistSpace(s) {
  const how = {evidence: 'Harland & Wolff H1528, Olympic', status: 'sister', ship: 'Olympic'}, root = 'ways/hoist-space', X = 64.796;
  s.part({id: root, name: 'Space round the stores lift on D', parent: 'ways', region: 'inner-ways-hoist-space', material: 'steelWhite', ...how, note: 'That the picture shows this place follows from the side light, the frames and the slope of the stair, which fall on ours.'});
  s.part({id: root + '/bulkhead', name: 'Stiffeners of the bulkhead', parent: root, material: 'steelWhite', ...how, note: 'Places +-.1 m; three are seen, the fourth behind the lift follows from their pitch. Depth .13 and flange .075 by eye.'}, g => {
    const z0 = deckZ('D', X) + .004, z1 = deckZ('C', X) - UNDER - .004, deep = .13, wide = .075, t = .010; g.mat('steelWhite'); g.step = .6;
    for (const y of [10.56, 11.40, 12.24, 13.08]) {
      g.box([X, y, z0], [X + t, y + wide, z1]); g.box([X + t, y, z0], [X + deep, y + t, z1]); g.box([X + deep - t, y + t, z0], [X + deep, y + wide * .8, z1]);
      for (let z = z0 + .08; z < z1 - .05; z += .12) kit.rivet(g, [X + t, y + wide * .62, z], [1, 0, 0], .012, 7);
      // Head: a plate across the beam's side, its lower corner cut away.
      const P = [[.004, z1], [.30, z1], [.30, z1 - .06], [deep, z1 - .30], [.004, z1 - .30]]; for (const [v, flip] of [[y - .001, false], [y - .011, true]]) g.fill(P, ([u, z]) => [X + u, v, z], {step: 1, flip}); g.box([X + .004, y - .011, z1 - .302], [X + deep, y - .001, z1 - .300]);
      for (const [u, h] of [[.05, .05], [.13, .05], [.05, .17], [.05, .25], [.21, .05]]) kit.rivet(g, [X + u, y - .011, z1 - h], [0, -1, 0], .012, 7);
    }
  });
  s.part({id: root + '/side', name: 'Ship’s side at the stores lift', parent: root, material: 'steelWhite', ...how, note: 'Frames, laps and light as in the rooms with bare plating.'}, g => {
    const [a, b] = [64.83, 67.98]; lights.bare(g, {d: 'D', side: 1, a, b, foot: x => deckOn('D', x, (a + b) / 2), head: x => headAt('D', x) + .02, lights: lights.lightsOf('D', 1, a, b), ends: [false, false], ring: x => deckHalf('D', x) - .1, knees: true});
  });
}

const v = (name, eye, target, fov = 70, group = 'Stairs and lifts') => ({name, group, eye, target, fov});
// The two stairs forward (FORWARD in ways-plan.mjs). Their flights are drawn with all plain stairs in
// cabins.mjs; here are the rails round the wells, the bulkhead's foot of the bay and the lobby on D.
function forward(s) {
  const root = 'ways/forward', {third: T, crew: {lobby: B}} = FORWARD;
  s.part({id: root, name: 'Stairs forward: third class F to E, and behind bulkhead B from E to C', parent: 'ways', region: 'inner-ways-forward', material: WHITE, evidence: PLATES, status: 'sister', ship: 'Olympic', note: 'Bulkhead D goes round the third-class stair on F, so its foot lies in the compartment abaft. The letters T.R.S. by the lobby on D are not explained on the plate.'});
  s.part({id: root + '/rails', name: 'Rails round the wells', parent: root, material: WHITE, ...THIRD, note: 'The plates draw the edges of the openings; the rails are inferred by likeness to those of the third-class entrance on C.'}, g => {
    for (const y of [T.lo - .055, T.hi + .055]) guard(g, 'E', [T.a - .045, y], [T.b, y]); guard(g, 'E', [T.a - .045, T.lo - .055], [T.a - .045, T.hi + .055], {skip: [0, 2]});
  });
  s.part({id: root + '/lobby', name: 'Lobby of the stair on D', parent: root, material: WHITE, evidence: 'The Shipbuilder 1911, Plate IV, D', status: 'sister', ship: 'Olympic', note: 'Walls and the place of the door from the plate; plain sheet and a plate door inferred.'}, g => {
    const z = x => deckZ('D', x) + .002, top = x => deckZ('C', x) - UNDER - z(x), [d0, d1] = B.door, t = .03;
    g.mat(WHITE); g.panel([B.a, B.hi], [B.a, B.lo], z(B.a), z(B.a) + top(B.a), {openings: [{a: B.hi - d1, b: B.hi - d0, lo: 0, hi: 2.02}], thickness: t, inside: WHITE, step: .6});
    // To starboard it draws only what lies abaft the W.C.: from there on the wall of that is the wall of the lobby.
    const [port, , starboard] = crewLobby(plan);
    for (const [p, q] of [starboard, [port[1], port[0]]]) g.panel(p, q, z(B.a), z(B.a) + top(B.b), {thickness: t, inside: WHITE, step: .6});
    // Door in the after wall, to starboard, hung at its starboard side.
    const x = B.a + t / 2, z0 = z(B.a); for (const [p, q, lo, hi] of [[d0 - .06, d0, 0, 2.08], [d1, d1 + .06, 0, 2.08], [d0, d1, 2.02, 2.08]]) g.box([x - .035, p, z0 + lo], [x + .035, q, z0 + hi], {step: .6});
    g.leaf([x, d0, z0], [x, d1, z0], '', () => { g.mat(WHITE); g.box([x - .015, d0 + .004, z0 + .02], [x + .015, d1 - .004, z0 + 2.014], {step: .6, bevel: .002}); g.mat('store/brass-dull'); for (const k of [-1, 1]) g.tube([[x + k * .015, d1 - .08, z0 + 1.02], [x + k * .05, d1 - .08, z0 + 1.02], [x + k * .05, d1 - .19, z0 + 1.02]], .010, 8, {caps: true}); });
  });
}

// A plain partition from deck to deck between two points of one x or one y, with its doors: `a` to `b` along it, hung
// at the end `hung` (1: b), handles on both sides. Without `hung` the opening has no leaf.
function partition(g, d, p, q, doors = []) {
  const k = Math.abs(q[0] - p[0]) < .001 ? 1 : 0, t = .03, z0 = deckZ(d, (p[0] + q[0]) / 2), over = {E: 'D', D: 'C', C: 'B'}[d], at = (s, o, h) => { const x = k ? p[0] + o : s; return [x, k ? s : p[1] + o, deckZ(d, k ? p[0] : s) + .002 + h]; };
  g.mat(WHITE); g.panel(p, q, z0 + .002, deckZ(over, (p[0] + q[0]) / 2) - UNDER, {openings: doors.map(o => ({a: o.a - p[k], b: o.b - p[k], lo: 0, hi: 2.02})), thickness: t, inside: WHITE, step: .5});
  for (const {a, b, hung} of doors) {
    const box = (s0, s1, o, lo, hi, more = {}) => { const u = at(s0, -o, lo), v = at(s1, o, hi); v[2] = u[2] + hi - lo; g.box(u, v, {step: .6, ...more}); };
    g.mat(WHITE); if (a - .06 > p[k]) box(a - .06, a, .035, 0, 2.08); if (b + .06 < q[k]) box(b, b + .06, .035, 0, 2.08); box(a, b, .035, 2.02, 2.08);
    if (!hung) continue;
    const [h, f] = hung > 0 ? [b, a] : [a, b], e = Math.sign(h - f);
    g.leaf(at(h, 0, 0), at(f, 0, 0), 'a', () => { g.mat(WHITE); box(a + .004, b - .004, .015, .02, 2.014, {bevel: .002}); g.mat('store/brass-dull'); for (const c of [-1, 1]) g.tube([at(f + e * .08, c * .015, 1.02), at(f + e * .08, c * .05, 1.02), at(f + e * .19, c * .05, 1.02)], .010, 8, {caps: true}); });
  }
}

// The hospital stairs and those of the second-class pantry (AFT in ways-plan.mjs). Their flights too are
// drawn in cabins.mjs; here are the walls that no room of the plan has, a door and a rail.
function aft(s) {
  const root = 'ways/aft', {hospital: H, pantry: P} = AFT, L = H.lobby, t = .03;
  s.part({id: root, name: 'Stairs by the second-class hall: hospital D to C, pantry E to D', parent: 'ways', region: 'inner-ways-aft', material: WHITE, evidence: 'The Shipbuilder 1911, Plate IV; plan in the Baebler collection', status: 'sister', ship: 'Olympic', note: 'Both plans draw both stairs. Numbers of steps inferred.'});
  s.part({id: root + '/walls', name: 'Walls beside the stairs', parent: root, material: WHITE, evidence: 'The Shipbuilder 1911, Plate IV', status: 'sister', ship: 'Olympic', note: 'On C the wall between the lobby of the hospital stairs and the passage; its door is inferred. On D the partition between the pantry\'s passage and its stairs, open at the port end.'}, g => {
    const wall = (d, p, q, openings = []) => { const z = deckZ(d, p[0]) + .002; g.mat(WHITE); g.panel(p, q, z, z + deckZ(d === 'C' ? 'B' : 'C', p[0]) - UNDER - z, {openings, thickness: t, inside: WHITE, step: .5}); };
    const [d0, d1] = L.door; wall('C', [L.a, L.hi], [L.b, L.hi], [{a: d0 - L.a, b: d1 - L.a, lo: 0, hi: 2.02}]);
    const y = L.hi + t / 2, z = deckZ('C', d0) + .002; for (const [p, q, lo, hi] of [[d0 - .06, d0, 0, 2.08], [d1, d1 + .06, 0, 2.08], [d0, d1, 2.02, 2.08]]) g.box([p, y - .035, z + lo], [q, y + .035, z + hi], {step: .6});
    g.leaf([d0, y, z], [d1, y, z], '', () => { g.mat(WHITE); g.box([d0 + .004, y - .015, z + .02], [d1 - .004, y + .015, z + 2.014], {step: .6, bevel: .002}); g.mat('store/brass-dull'); for (const k of [-1, 1]) g.tube([[d1 - .08, y + k * .015, z + 1.02], [d1 - .08, y + k * .05, z + 1.02], [d1 - .19, y + k * .05, z + 1.02]], .010, 8, {caps: true}); });
    wall('D', [P.line, 0], [P.line, -3.153]);
  });
  // The hospital on D is a ward by itself: a wall without a door divides it from the pantry's passage, and one with
  // two doors stands across, over the stairs. On E a wall divides the pantry stairs from the lobby of the baths.
  // Each sheet is laid on the walls next to it: D .50 forward and .15 to port of the plate, E .25 forward.
  s.part({id: root + '/ward', name: 'Walls of the hospital lobby on D', parent: root, material: WHITE, evidence: 'The Shipbuilder 1911, Plate IV, D', status: 'sister', ship: 'Olympic', note: 'Places +-.1 m. Which side the doors hang on is read from their arcs; plain sheet and plain doors inferred. The space beside the stairs, abaft the last door, is closed by the plate too.'}, g => {
    const Y = -7.28, X = 68.55, F = 70.64, H1 = H.lo - .03, H2 = H.hi + .03;
    partition(g, 'D', [66.98, Y], [80.50, Y]);
    partition(g, 'D', [X, Y], [X, -5.85], [{a: -6.93, b: -6.25, hung: 1, k: -1}]); partition(g, 'D', [X, H2], [X, Y], [{a: -8.28, b: -7.62, hung: 1, k: 1}]);
    partition(g, 'D', [X, -10.66], [X, H1]); partition(g, 'D', [F, -10.66], [F, H1], [{a: -10.50, b: -9.84, hung: 1, k: 1}]);
    // Under the flight the wall goes up to its strings.
    const r = plan.runs.find(r => r.id === 'hospital-DC').c.flights[0], z = deckZ('D', X) + .002, up = r.lo + (r.hi - r.lo) * (r.start[0] - X) / (r.start[0] - r.finish[0]) - .24 - z;
    g.mat(WHITE); g.panel([X, H1], [X, H2], z, z + up, {thickness: .03, inside: WHITE, step: .5});
  });
  s.part({id: root + '/pantry-lobby', name: 'Walls beside the pantry stairs on E', parent: root, material: WHITE, evidence: 'The Shipbuilder 1911, Plate IV, E', status: 'sister', ship: 'Olympic', note: 'Places +-.1 m. The plate closes the starboard end, where the foot of the stairs is by the plate of D: an opening is left there, inferred.'}, g => {
    partition(g, 'E', [65.10, -3.17], [65.10, 3.17], [{a: 1.38, b: 2.02, hung: 1, k: 1}]);
    partition(g, 'E', [64.04, 3.17], [66.75, 3.17], [{a: 64.20, b: 64.86, hung: 1, k: 1}]);
    partition(g, 'E', [64.04, -3.17], [65.10, -3.17], [{a: 64.06, b: 64.76}]);
    // The steward's wall ends .06 short of it.
    const z = deckZ('E', 64.04) + .002; g.mat(WHITE); g.box([64.0, -3.25, z], [64.075, -3.155, deckZ('D', 64.04) - UNDER], {});
  });
  s.part({id: root + '/rails', name: 'Rail round the hospital stairs', parent: root, material: WHITE, ...THIRD, note: 'Inferred, as those of the third-class entrance on C.'}, g => guard(g, 'C', [H.a, H.hi + .055], [H.b, H.hi + .055]));
}

export const views = {
  'ways-h1528': v('Stores lift on D, from the place of H1528', [68.55, 8.49, 18.08], [64.31, 11.19, 18.12], 54.6),
  'ways-hoist-side': v('Stores lift on D, from the ship’s side', [67.7, 13.1, 18.2], [65.6, 10.2, 17.2], 84),
  'ways-stores-e': v('Stores stairs, head on E', [60.0, 8.9, 15.5], [62.4, 10.2, 13.6], 84),
  'ways-stewards-c': v('Stewards’ stairs on C', [103.6, .4, 21.2], [105.4, -.4, 19.6], 88),
  'ways-mail-f': v('Stairs of the mail room, head on F', [203.1, -3.5, 13.0], [205.4, -3.8, 11.0], 84),
  'ways-hospital-foot': v('Hospital stairs, foot on D', [71.1, -8.7, 18.2], [68.2, -9.15, 17.9], 84),
  'ways-hospital-head': v('Hospital stairs, head on C', [65.9, -8.75, 21.35], [68.4, -9.2, 19.3], 88),
  'ways-pantry-foot': v('Stairs of the second-class pantry, foot on E', [64.6, -4.6, 15.45], [64.4, -1.6, 14.9], 80),
  'ways-pantry-head': v('Stairs of the second-class pantry, head on D', [65.9, 1.7, 18.2], [64.4, -.8, 17.0], 84),
  'ways-hall-forward': v('Second-class hall on D, forward wall', [60.6, 2.4, 18.2], [64.6, -.4, 18.0], 90),
  'ways-third-forward': v('Third-class stairs forward, foot on F', [199.75, 6.7, 13.85], [203.6, 6.7, 13.4], 80),
  'ways-third-forward-head': v('Third-class stairs forward, head on E', [206.6, 7.6, 16.45], [203.2, 6.5, 14.6], 74),
  'ways-door-fd': v('Bulkhead D on F from abaft: hand door in the port passage, bay of the stair to port of it', [198.15, 6.3, 13.85], [200.3, 4.5, 13.25], 92),
  'ways-door-fd-fore': v('Hand door F-D from forward, in the passage beside the squash court', [204.0, 3.7, 13.9], [200.25, 3.7, 13.25], 70),
  'ways-door-64': v('Passage outside bulkhead D, to the door of cabin 64', [206.4, 8.17, 13.95], [203.0, 8.2, 13.3], 74),
  'ways-crew-forward': v('Stair behind bulkhead B, foot on E', [228.5, 2.7, 17.25], [228.6, -.4, 16.7], 80),
  'ways-crew-lobby': v('Stair behind bulkhead B, the lobby on D', [226.95, -2.5, 20.0], [228.4, .2, 18.9], 90),
  'ways-crew-head': v('Stair behind bulkhead B, head on C', [227.2, 2.9, 23.0], [227.3, -.4, 21.2], 80),
  'ways-dining-aft': v('Third-class dining stairs from the after saloon', [127.6, 2.6, 12.75], [131.6, 1.2, 12.55], 74),
  'ways-dining-fore': v('Third-class dining stairs from the forward saloon', [134.45, -3.0, 12.75], [130.6, -1.2, 12.6], 80),
  'ways-ash-1-head': v('Step ladder of the forward ash place, head on E', [187.0, 9.3, 16.0], [185.2, 11.4, 14.3], 84),
  'ways-ash-1-foot': v('Step ladder of the forward ash place, foot on F', [184.3, 9.1, 13.4], [185.3, 11.4, 13.0], 84),
  'ways-ash-2-head': v('Step ladder of the port ash place amidships, head on E', [134.8, 9.2, 15.3], [133.1, 11.5, 13.6], 84),
  'ways-ash-2-foot': v('Step ladder of the port ash place amidships, foot on F', [134.2, 10.0, 12.7], [133.1, 11.5, 12.2], 88),
  'ways-ash-3-head': v('Step ladder of the starboard ash place amidships, head on E', [116.6, -9.3, 15.2], [114.8, -11.5, 13.5], 84),
  'ways-ash-3-foot': v('Step ladder of the starboard ash place amidships, foot on F', [115.8, -10.1, 12.6], [114.7, -11.6, 12.2], 88),
  'ways-ash-4-head': v('Step ladder from the Turkish-bath closet, head on E', [162.2, -13.5, 15.65], [164.0, -11.4, 14.0], 84),
  'ways-ash-4-foot': v('Step ladder in the closet of the Turkish bath, foot on F', [162.9, -13.6, 12.6], [164.0, -11.4, 12.0], 88),
  'ways-ward': v('Hospital on D, lobby at the foot of the stairs', [70.2, -7.6, 18.1], [67.4, -8.4, 17.5], 92),
  'ways-baggage-door': v('Doors of the first-class baggage on the orlop, under the beams of G', [212.6, 5.6, 9.2], [211.1, 3.1, 8.75], 74),
  'ways-hatch-3': v('Hatch No. 3 on the orlop, from its boards through the door of the baggage', [212.4, -1.9, 9.3], [210.9, 3.6, 8.35], 74),
  'ways-pantry-sink': v('Wash-up sink of the starboard third-class pantry on F, beside the ash place', [116.5, -10.5, 12.65], [117.35, -13.0, 12.1], 80),
  'ways-pantry-lobby': v('Partition beside the pantry stairs on E', [66.5, .6, 15.45], [64.6, -1.6, 14.9], 88),
  'ways-c142-shaft': v('Restaurant lift, up the shaft from under C', [84.18, 6.2, 18.9], [84.19, 6.21, 22.0], 60),
  'ways-dining-head': v('Third-class dining stairs, head of the port half on E', [133.9, 2.7, 15.35], [130.4, .4, 13.2], 78),
  'ways-dining-head-aft': v('Third-class dining stairs, head of the starboard half on E', [128.3, -2.6, 15.35], [132.0, -.4, 13.2], 78),
  'ways-dining-on': v('Third-class dining stairs, going down to the after saloon', [132.2, .8, 15.3], [129.2, 1.1, 12.3], 78),
  'ways-engineers': v('Engineers’ stair, from the gallery on F', [85.0, -7.3, 12.7], [81.9, -5.4, 12.6], 78),
  'ways-engineers-head': v('Engineers’ stair, from the gallery on E', [83.2, -3.75, 15.3], [81.9, -6.3, 12.2], 78),
  'ways-round-foot': v('Round stair, from the main galley', [83.1, 2.9, 18.0], [80.7, 2.2, 17.5], 76),
  'ways-round-up': v('Round stair, on the steps to B', [80.88, 2.84, 23.95], [80.5, 1.9, 22.8], 92),
  'ways-round-head': v('Round stair, at the boat deck', [81.0, 2.9, 30.45], [80.4, 1.8, 28.9], 92),
  'ways-stores': v('Stores lift on D, as in H1528', [67.85, 8.95, 18.2], [65.9, 9.4, 17.75], 92),
  'ways-stores-gear': v('Stores lift, winding gear', [67.2, 9.3, 18.25], [66.1, 11.9, 17.2], 72),
  'ways-stores-g': v('Stores lift on G, from the stores', [62.9, 9.35, 10.35], [65.4, 9.1, 9.8], 66),
  'ways-restaurant-lift': v('Restaurant lift, à la carte galley', [82.2, 5.3, 23.95], [84.1, 6.3, 23.35], 62),
  'ways-engineers-lift': v('Lift to the engineers’ pantry, on D', [85.5, 13.1, 18.1], [84.6, 11.4, 17.5], 66),
  'ways-officers-lift': v('Officers’ pantry lift, boat deck', [109.3, -4.6, 29.55], [108.0, -3.1, 29.0], 66),
  'ways-mail-lift': v('Mail lift, mail room', [203.6, -6.3, 9.0], [201.3, -5.2, 8.4], 62),
  'ways-reception': v('Stairs from E up to the reception room, the door', [167.2, 3.9, 18.5], [168.5, 6.0, 17.9], 70),
  'ways-reception-head': v('Stairs from E up to the reception room, at the head', [168.55, 6.7, 18.5], [166.2, 6.3, 16.2], 84),
};
