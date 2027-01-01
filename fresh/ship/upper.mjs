// Everything above the hull from the bridge aft, and the working gear of the
// open decks: funnels, masts, boats, cranes, hatches, capstans, anchors.
// Walls of the deck houses are drawn with the rooms behind them (cabins.mjs).
import {place, mix, clamp, unit, sub} from './core.mjs';
import {plan, rooms, deckZ, deckHalf, inside} from './plan.mjs';
import {houses, promenades, endRail, stiffeners} from './houses.mjs';
import {roundAt} from './house-plan.mjs';
import flags from './flags.mjs';
import {funnel, opening} from './funnels.mjs';
import {mastsAft, falls} from './masts.mjs';
import {winches} from './winches.mjs';
import {NEW as WINCHES} from './winch-places.mjs';
import {deckCranes, anchors} from './cargo.mjs';
import {both, flatRoof, foreTop} from './front.mjs';
import {hangBoats} from './boats.mjs';
import {steelHatch, bitts as foreBitts} from './ground-tackle/hatch.mjs';
import {boards, cover, kinds as hatchKinds} from './hatches.mjs';
import {HEADS} from './photo-places.mjs';
import {COAMING, boatRail, platformRails, roofGear, afterRail, promenadeLamps, engineLight, loungeTop, poop, dockingBridge, roofSteps, plainLadders, seats} from './topside.mjs';
import {onWall, promenadeWindow, cap, line} from './fittings.mjs';
import {half, edgeHalf, sheet, outward} from './sheets.mjs';
import {head} from './hull.mjs';
import {onPlate, doorRing} from './structure/plates.mjs';
import {BAR, edgeOfA} from './structure/edge-a.mjs';
import {pane as rounded} from './props/side-window.mjs';
import {readings} from './readings.mjs';
import {HANG, RAIL, SWEEPS, swept, hang, lapA, WOUND_DOWN} from './side.mjs';

const NARA = 'NARA 5722336', range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n), EDGE = readings.wing.edge, W = plan.weather;
// The laid forecastle follows the photograph, a little above the plan.
const floorAt = (d, x) => d === 'B' && x > 220.8 ? foreTop(x) - .12 : deckZ(d, x);

export const views = {
  boatdeck: {name: 'Boat deck, looking aft', group: 'On deck', eye: [153, -11.2, 30.0], target: [100, -10.2, 29.2], fov: 62},
  promenade: {name: 'A deck promenade, aft', group: 'On deck', eye: [122, -12.6, 26.8], target: [70, -11.6, 26.3], fov: 62},
  secondprom: {name: 'Second-class promenade, B deck', group: 'On deck', eye: [58, -11.7, 24.3], target: [38, -10.5, 23.7], fov: 66},
  aftwell: {name: 'After well deck', group: 'On deck', eye: [27, 6.2, 25.2], target: [44, -3, 22.2], fov: 66},
  poop: {name: 'Poop and docking bridge', group: 'On deck', eye: [20.5, -6.5, 26.2], target: [-2, 2, 24], fov: 64},
  forecastle: {name: 'Forecastle', group: 'On deck', eye: [229, -5.8, 27.0], target: [252, 1, 25.2], fov: 62},
  funnels: {name: 'Funnels from the boat deck', group: 'On deck', eye: [131, -13.4, 30.1], target: [106, 2, 42], fov: 72},
};

export default function (s) {
  s.step = .6;
  s.part({id: 'upper', name: 'Upper works aft of the bridge', parent: 'hull', material: 'white', evidence: NARA, status: 'measured', region: 'out-upper'});
  kinds(s);
  sides(s);
  roofs(s);
  roofGear(s);
  for (const n of [2, 3, 4]) funnel(s, n, 'upper/roofs');
  hangBoats(s, plan.boats.filter(b => b.x < 153), 'upper/', 'deck/boat');
  masts(s);
  cargo(s);
  mooring(s);
  anchors(s);
  poop(s);
  dockingBridge(s);
  doors(s);
  ladders(s);
  loose(s);
  houses(s);
  flags(s);
  // All of it is out of doors, whatever deck it stands on.
  for (const p of s.parts) if (p.id.startsWith('upper/') && !p.region.startsWith('out')) p.region = 'out-upper';
}

function kinds(s) {
  const K = (id, label, evidence, status, material, draw, more = {}) => s.kind(id, {label, evidence, status, material, ...more}, draw);
  K('bitts', 'Bitts', 'Rau, forecastle of Olympic, 1911 (LOC): four posts read through the fitted camera', 'photograph', 'iron', foreBitts);
  // On the poop plain cylinders with a small knob, in the after well broad flat heads: st0402.
  K('bitts-poop', 'Bitts of the poop', 'st0402, port after rail', 'photograph', 'iron', g => {
    g.box([-.98, -.3, 0], [.98, .3, .09], {bevel: .03});
    for (const x of [-.55, .55]) g.at(place(x, 0, .08), () => g.turn([[.2, 0], [.175, .05], [.17, .10], [.17, .60], [.155, .635], [.06, .645], [.05, .665], [.062, .69], [.05, .72], [.001, .73]], 18));
  });
  K('bitts-well', 'Bitts of the after well', 'st0402, starboard: heads .5 to .57 across, one pale', 'photograph', 'iron', g => {
    g.box([-.98, -.3, 0], [.98, .3, .09], {bevel: .03});
    for (const x of [-.56, .56]) g.at(place(x, 0, .08), () => g.turn([[.2, 0], [.17, .06], [.165, .50], [.18, .55], [.265, .60], [.27, .645], [.255, .67], [.001, .69]], 18));
  });
  // Capstans: props/capstan.mjs, placed by trades/ground-tackle.mjs.
  if (WINCHES) return; // what follows is made only for a comparison, with FRESH_WINCHES=old
  K('winch', 'Cargo winch', 'Plan symbols; form of the period', 'inferred', 'iron', g => {
    // Along local x: barrel across, frames either end. One metre long.
    g.box([-.5, -.3, 0], [.5, .3, .06], {bevel: .01});
    for (const x of [-.36, .36]) g.fill([[-.28, .05], [.28, .05], [.16, .5], [-.16, .5]], ([y, z]) => [x, y, z], {step: .3}), g.fill([[-.28, .05], [.28, .05], [.16, .5], [-.16, .5]], ([y, z]) => [x + .03, y, z], {step: .3, flip: true});
    const drum = (a, b, r) => g.tube([[a, 0, .36], [b, 0, .36]], r, 16, {caps: true});
    drum(-.34, .34, .15); drum(-.36, -.31, .22); drum(.31, .36, .22); drum(-.5, -.38, .11); drum(.38, .5, .11);
    g.box([-.2, -.3, .06], [.2, -.14, .3], {bevel: .02});
  });
  K('boatWinch', 'Electric boat winch', NARA + '; photographs of the boat deck', 'photograph', 'steelGrey', g => {
    g.box([-.55, -.4, 0], [.55, .4, .1], {bevel: .02});
    g.mat('iron'); g.tube([[0, -.85, .62], [0, .85, .62]], .06, 12, {caps: true});
    for (const y of [-.8, .6]) g.tube([[0, y, .62], [0, y + .2, .62]], .2, 16, {caps: true});
    g.mat('steelGrey'); g.box([-.32, -.36, .1], [.32, .36, .86], {bevel: .06}); g.box([-.5, -.22, .1], [-.3, .22, .55], {bevel: .04});
  });
}

// Promenade sides on A and B.
function sides(s) {
  const rise = x => deckZ('boat', x) - deckZ('A', x) - .1, end = 150, zA = x => deckZ('A', x);
  s.part({id: 'upper/a-screen', name: 'Promenade windows', parent: 'deck/A', material: 'whitePlates', evidence: 'Stuart, window by window', status: 'photograph', note: 'Wound down to starboard, as Stuart shows them (WOUND_DOWN in side.mjs).'}, g => both(s, (h, side) => {
    const p = [W.a, -EDGE], q = [end, -EDGE], z = zA(W.a), ground = t => zA(W.a + t) - z, list = W.windows.filter(w => w.x < end - .3).map(w => ({a: w.x - w.w / 2 - W.a, b: w.x + w.w / 2 - W.a, lo: w.sill, hi: w.sill + w.h}));
    h.mat('whitePlates'); // Up to the under side of the boat deck and .004 on: with .03 its head and the edge of the
    // deck lay in one plane along the whole promenade, and flickered from the sea.
    h.panel(p, q, z, z + rise(142) + .004, {openings: list, thickness: .05, inside: 'white', reveal: 'white', ground});
    for (const c of list) h.at(onWall(p, q, (c.a + c.b) / 2, z + c.lo + ground(c.a)), () => promenadeWindow(h, c.b - c.a - .004, c.hi - c.lo - .002, WOUND_DOWN[side < 0 ? 'starboard' : 'port']));
    lapA(h, W.a, end, () => EDGE, zA);
    // Aft the plate sweeps from its head down to the rail, and a plate hangs under the boat deck.
    const zT = x => deckZ('boat', x); swept(h, SWEEPS.aAft, () => EDGE, x => zA(x) - .12, x => zA(x) + RAIL.top - RAIL.cap, x => zT(x) - .09);
    hang(h, W.boat.a, W.a, x => edgeHalf(x) + .004, x => zT(x) + .005, HANG.boat);
  }));
  s.part({id: 'upper/a-edge', name: 'Plate under the edge of A', parent: 'deck/A', material: 'whitePlates', evidence: 'Stuart and st0386', status: 'photograph'}, () => both(s, h => hang(h, W.A.a, end, x => edgeHalf(x) + .004, x => zA(x) + .005, HANG.A)));
  for (const [end, from, to] of [['', 128, 999], ['-aft', -99, 128]]) s.part({id: 'upper/a-edge-bar' + end, name: 'Beam ends and channel under the edge of A', parent: 'deck/A', material: 'white', evidence: BAR.evidence, status: BAR.status, region: 'out-decks'}, () => both(s, h => edgeOfA(h, from, to)));
  // Solid bulwark along the open part, with posts and an iron gutter above.
  const a0 = W.A.a, rail = SWEEPS.aAft.open, pathA = range(a0, rail, 58).map(x => [x, -edgeHalf(x)]);
  s.part({id: 'upper/a-bulwark', name: 'Bulwark of the open promenade', parent: 'deck/A', material: 'whitePlates', evidence: 'Photographs from the quay and from tenders', status: 'photograph'}, () => both(s, h => {
    h.mat('whitePlates');
    for (const [k, m, f] of [[0, 'whitePlates', false], [.03, 'white', true]]) { h.mat(m); h.loft([-.12, .4, RAIL.top - RAIL.cap].map(t => pathA.map(([x, y]) => [x, y + k, zA(x) + t])), {flip: f, uv: (i, j) => [pathA[j][0], i * .6]}); }
    stiffeners(h, a0 + .2, SWEEPS.aAft.whole - .3); // on under the sweep, as the wood does (trades/deck-a.mjs): st0399
    cap(h, pathA.map(([x, y]) => [x, y + RAIL.wide / 2 - .03, zA(x) + RAIL.top - RAIL.cap]), {w: RAIL.wide, t: RAIL.cap});
  }));
  afterRail(s);
  // Second-class promenade on B: bulwark and, across its after end, an open rail.
  const e = W.ends[0], zB = x => deckZ('B', x), yB = x => half(x, zB(x) + .5) - .02;
  s.part({id: 'upper/b-bulwark', name: 'Bulwark of the second-class promenade', parent: 'deck/B', material: 'whitePlates', evidence: 'Photographs of the after decks; plan for the gates', status: 'photograph'}, g => {
    both(s, (h, way) => {
      const {whole, open} = SWEEPS.bAft, xs = range(e.edge + .02, open, 24);
      for (const [k, m, f] of [[0, 'whitePlates', false], [.03, 'white', true]]) { h.mat(m); h.loft([-.1, .5, 1].map(t => xs.map(x => [x, -yB(x) + k, zB(x) + (t < 0 ? t : e.h * t)])), {flip: f}); }
      // The end of the house stands a little further out than the bulwark.
      // To starboard a curve; to port the plate ends upright on a square foot (SWEEPS in side.mjs).
      swept(h, {...SWEEPS.bAft, square: way === SWEEPS.bAft.square}, x => mix(yB(x), 13.83, clamp((x - open) / (whole - open))), x => zB(x) - .1, x => zB(x) + e.h, x => zA(x) - .02);
      cap(h, xs.map(x => [x, -yB(x) + .015, zB(x) + e.h]), {w: .12, t: .04});
    });
    void g;
  });
  endRail(s);
  promenades(s);
  boatRail(s);
  promenadeLamps(s);
}

// Whether the head of a flight of steps lies on the edge from a to b.
const onEdge = (a, b, {at, j}) => Math.abs(a[1 - j] - at[1 - j]) < .02 && Math.abs(b[1 - j] - at[1 - j]) < .02 && at[j] > Math.min(a[j], b[j]) && at[j] < Math.max(a[j], b[j]);
// A closed outline cut open at the heads that lie on it: one line, or one between each two.
export function open(R, heads) {
  if (!heads.length) return [Object.assign([...R], {closed: true})];
  const out = [[]]; R.forEach((a, i) => {
    const b = R[(i + 1) % R.length]; out.at(-1).push(a);
    const on = heads.filter(h => onEdge(a, b, h)).sort((p, q) => Math.abs(p.at[p.j] - a[p.j]) - Math.abs(q.at[q.j] - a[q.j]));
    for (const h of on) { const k = Math.sign(b[h.j] - a[h.j]), p = v => { const o = [...h.at]; o[h.j] += v * k * h.half; return o; }; out.at(-1).push(p(-1)); out.push([p(1)]); }
  });
  const first = out.shift(); out.at(-1).push(...first); return out;
}
// Raised roofs over the lounge and smoking room, and the flat house roofs.
function roofs(s) {
  const b = plan.houses.boat, z = x => deckZ('boat', x);
  s.part({id: 'upper/roofs', name: 'Roofs of the deck houses', parent: 'deck/boat', material: 'canvas', evidence: NARA + ', boat deck and profile', status: 'measured'}, g => {
    // The casings keep their holes; stairs and gymnasium draw their own light.
    const keep = r => !['uptake-1', 'grand-entrance', 'officers', 'boat-wheelhouse', 'navigation-bridge', 'starboard-cab', 'port-cab'].includes(r.id);
    const funnels = [2, 3, 4].map(opening), eave = r => /uptake/.test(r.id) ? .04 : .12, laid = [];
    for (const r of b.roofs.filter(keep)) {
      // Houses that stand wall to wall have one height, and the edge of each roof runs over the
      // next: there the canvas of the later one laps .003 over the earlier. It lay in its plane.
      const lap = .003 * laid.filter(q => Math.abs(q.rise - r.rise) < .02 && q.a - eave(q) < r.b + eave(r) && q.b + eave(q) > r.a - eave(r) && q.lo - eave(q) < r.hi + eave(r) && q.hi + eave(q) > r.lo - eave(r)).reduce((m, q) => Math.max(m, q.lap + 1), 0); laid.push({...r, lap: Math.round(lap / .003)});
      const [x0, y0, x1, y1] = [r.a, r.lo, r.b, r.hi], e = eave(r), top = x => z(x) + r.rise + lap, ring = r.ring;
      const holes = r.id === 'engine-top' ? [[[x0 + .7, -2.3], [x1 - .7, -2.3], [x1 - .7, 2.3], [x0 + .7, 2.3]]] : [], through = funnels.filter(h => h.some(([x, y]) => x > x0 - e && x < x1 + e && y > y0 - e && y < y1 + e));
      // Round where the house under it is: ROUNDED in house-plan.mjs.
      const out = ring.flatMap(p => {
        const X = Math.sign(p[0] - (x0 + x1) / 2), Y = Math.sign(p[1] - (y0 + y1) / 2), q = roundAt('boat', p); if (!q) return [[p[0] + X * e, p[1] + Y * e]];
        const arc = Array.from({length: 9}, (_, i) => { const t = i / 8 * Math.PI / 2; return [p[0] - X * q + X * (q + e) * Math.sin(t), p[1] - Y * q + Y * (q + e) * Math.cos(t)]; }), i = ring.indexOf(p), before = ring[(i + ring.length - 1) % ring.length];
        return Math.abs(before[1] - p[1]) < .01 ? arc : arc.reverse();
      });
      g.mat('canvas'); sheet(g, out, {holes: [...holes, ...through], lift: ([x, y]) => [x, y, top(x) + .06], uv: p => p});
      g.mat('white'); sheet(g, out, {holes: [...holes, ...through], lift: ([x, y]) => [x, y, top(x)], normal: () => [0, 0, -1], flip: true, uv: p => p});
      const area = out.reduce((s, p, i) => { const q = out[(i + 1) % out.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), path = (area < 0 ? [...out].reverse() : out).map(([x, y]) => [x, y, top(x)]);
      // An eave stops where a funnel stands in it: funnel 4 is longer than its casing.
      const bar = through.map(h => { const c = h.reduce((s, p) => [s[0] + p[0] / h.length, s[1] + p[1] / h.length], [0, 0]); return h.map(p => [p[0] + Math.sign(p[0] - c[0]) * .1, p[1] + Math.sign(p[1] - c[1]) * .1]); }), free = ([x, y]) => !bar.some(h => inside(h, x, y)), parts = [];
      let cut = false; path.forEach((p, i) => { const q = path[(i + 1) % path.length]; let run = null; for (let k = 0; k <= 60; k++) { const o = p.map((v, j) => mix(v, q[j], k / 60)); if (free(o)) (run ??= []).push(o); else { cut = true; if (run?.length > 1) parts.push([run[0], run.at(-1)]); run = null; } } if (run?.length > 1) parts.push([run[0], run.at(-1)]); });
      for (const line of cut ? parts : [path]) {
        // A thin flat band, .08 deep, with the canvas turned up behind it: st0394, .08 and a
        // dark line under it. It was a half round of .13. The gymnasium's eave is another:
        // trades/deck-walls.mjs (st0400).
        if (r.id === 'gymnasium') continue;
        g.mat('white'); g.mould([[0, -.022], [.045, -.022], [.045, .050], [.036, .060], [-.05, .068]], line, {closed: !cut});
        // The dark line itself, .02 deep, as on the officers' house (front.mjs, eaveEdge).
        g.mat('store/black-paint'); g.mould([[-.05, -.040], [.018, -.040], [.018, -.0215]], line, {closed: !cut});
      }
      if (holes.length) for (let i = 0; i < 4; i++) { const p = holes[0][i], q = holes[0][(i + 1) % 4], a = [...p, top(p[0]) - .15], c = [...q, top(q[0]) - .15]; g.mat('white'); g.quad(a, sub(c, a), [0, 0, .5], {}); g.quad(a, sub(c, a), [0, 0, .5], {back: true}); }
    }
  });
  // Not over the turbine casing: funnel 4 stands on that and takes its air.
  engineLight(s);
  s.part({id: 'upper/platforms', name: 'Raised roofs of the lounge and smoking room', parent: 'deck/boat', material: 'white', evidence: NARA + ', boat deck', status: 'measured'}, g => {
    // The compass platform is an open box on legs, drawn in topside.mjs.
    for (const p of b.platforms.filter(t => !t.interior && t.id !== 'compass-platform')) {
      const ring = p.ring, area = ring.reduce((s, a, i) => { const q = ring[(i + 1) % ring.length]; return s + a[0] * q[1] - q[0] * a[1]; }, 0), R = area < 0 ? [...ring].reverse() : ring, top = x => z(x) + p.rise;
      // What stands on a raised roof starts there, not at the deck below it.
      const foot = b.platforms.filter(t => t !== p && t.a < p.a && t.b > p.b && t.rise < p.rise).reduce((m, t) => Math.max(m, t.rise), 0);
      const holes = [...plan.cuts.filter(c => c.deck === 'boat' && c.kind !== 'pool').map(c => c.outline), ...(b.dome && inside(ring, b.dome.x, b.dome.y) ? [b.dome.ring] : [])];
      const planked = s.planked && /raised-roof/.test(p.id); // the planks over it: trades/deck-wood.mjs
      g.mat(planked ? 'deckUnder' : 'teakDeck'); sheet(g, R, {holes, lift: ([x, y]) => [x, y, top(x) - (planked ? .05 : 0)]});
      // The plating ends where the coaming begins: the two were in one plane for the .17 of its foot.
      R.forEach((a, i) => { const q = R[(i + 1) % R.length], l = Math.hypot(q[0] - a[0], q[1] - a[1]); if (l < .02) return; g.mat('white'); g.panel(a, q, z(a[0]) + foot - .02, top(a[0]) - (p.id !== 'lounge-crown' ? COAMING.down : 0), {ground: t => z(mix(a[0], q[0], t / l)) - z(a[0])}); });
      // A nosing, and over it an upright coaming within which the rail stands: Rau, near;
      // st0393 and st0394. It is cut square at the head of every flight of steps, where a
      // wooden sill lies in the gap. It was one fat roll that ran on across the steps.
      const big = p.id !== 'lounge-crown', edge = R.map(([x, y]) => [x, y, top(x)]), {up, down, thick} = COAMING;
      g.mat('white'); g.mould(big ? [[0, -down - .09], [.030, -down - .086], [.050, -down - .06], [.052, -down - .03], [.040, -down], [0, -down]] : [[0, -.09], [.03, -.09], [.04, 0], [0, .015]], edge, {closed: true});
      if (big) {
        const lengths = open(R, HEADS.filter(h => R.some((a, i) => onEdge(a, R[(i + 1) % R.length], h))));
        for (const line of lengths) g.mould([[-thick, -down], [0, -down], [0, up], [-thick, up], [-thick, -down]], line.map(([x, y]) => [x, y, top(x)]), {closed: line.closed});
        for (const h of HEADS) if (R.some((a, i) => onEdge(a, R[(i + 1) % R.length], h))) {
          const [x, y] = h.at, c = [(p.a + p.b) / 2, (p.lo + p.hi) / 2], j = h.j, k = Math.sign(h.at[1 - j] - c[1 - j]), a = [x, y], b = [x, y]; a[j] -= h.half - .005; b[j] += h.half - .005; a[1 - j] -= k * .10; b[1 - j] += k * .045;
          const [q, r] = [0, 1].map(i => [Math.min(a[i], b[i]), Math.max(a[i], b[i])]);
          g.mat('store/teak-scrubbed'); g.box([q[0], r[0], top(x) - down], [q[1], r[1], top(x) + .012], {bevel: .006}); g.mat('white');
        }
      }
      for (const h of plan.cuts.filter(c => c.deck === 'boat' && c.kind !== 'pool').map(c => c.outline)) if (h.every(([x, y]) => inside(ring, x, y) || true) && inside(ring, (h[0][0] + h[2][0]) / 2, (h[0][1] + h[2][1]) / 2)) h.forEach((a, i) => { const q = h[(i + 1) % h.length], l = Math.hypot(q[0] - a[0], q[1] - a[1]); if (l > .02) for (const [u, v] of [[a, q], [q, a]]) g.panel(u, v, z(u[0]) + foot - .05, top(u[0]), {ground: t => z(mix(u[0], v[0], t / l)) - z(u[0])}); });
    }
    // Side windows of the raised lounge ceiling look out between the decks.
  });
  platformRails(s);
  loungeTop(s);
}

function masts(s) {
  const m = plan.poles.main, at = z => [m.base - (z - m.z0) * m.rake, 0, z];
  mastsAft(s);
  s.part({id: 'upper/mast-casing', name: 'Casing round the mainmast', parent: 'deck/C', material: 'oakPanel', evidence: 'The mast passes through the after second-class entrance; the casing is a guess', status: 'inferred', region: 'c-second-aft'}, g => {
    const z0 = deckZ('C', m.base), z1 = deckZ('B', m.base) - .1, ring = z => Array.from({length: 8}, (_, i) => { const p = at(z), t = (i + .5) / 8 * 2 * Math.PI; return [p[0] + .52 * Math.cos(t), .52 * Math.sin(t), z]; });
    for (let i = 0; i < 8; i++) { const a = ring(z0)[i], b = ring(z0)[(i + 1) % 8], c = ring(z1)[i]; g.quad(a, sub(b, a), sub(c, a), {step: .4, uv: (u, v) => [v, u]}); }
    for (const [z, h] of [[z0, .16], [z1 - .16, .16]]) { const p = at(z); g.mat('oakPanel'); g.tube([[p[0], 0, z], [p[0], 0, z + h]], .585, 8, {caps: true}); }
  });
}

// A hatch whose side lies on the wall of a house, or nearly so: that side is drawn
// back by half the wall (.05), the battens (.075) and .02 of air. `short` names
// such sides; no stays stand there.
export function besideWalls(h) {
  const out = {...h, short: []}, room = .05 + .075 + .02;
  for (const [side, k, way, lo, hi] of [['a', 0, 1, h.lo, h.hi], ['b', 0, -1, h.lo, h.hi], ['lo', 1, 1, h.a, h.b], ['hi', 1, -1, h.a, h.b]]) for (const r of rooms) if (r.d === h.d) r.ring.forEach((p, i) => {
    const q = r.ring[(i + 1) % r.ring.length], m = 1 - k;
    if (Math.abs(p[k] - q[k]) > .01 || Math.abs(p[k] - h[side]) > .35 || Math.min(p[m], q[m]) > hi - .05 || Math.max(p[m], q[m]) < lo + .05) return;
    const to = p[k] + way * room; if ((to - out[side]) * way > 0) { out[side] = to; if (!out.short.includes(side)) out.short.push(side); }
  });
  return out;
}

function cargo(s) {
  hatchKinds(s);
  s.part({id: 'upper/cargo', name: 'Cargo gear', parent: 'hull', material: 'white', evidence: NARA, status: 'measured'});
  for (const h of plan.cargo.hatches.filter(t => t.upper).map(besideWalls)) s.part({id: 'upper/hatch-' + h.name.replace(/\W+/g, '-'), name: h.name, parent: 'upper/cargo', material: 'white', evidence: NARA + ' for size and height of coaming' + (h.short.length ? '; the plan draws a side of the coaming and the wall of the house on one line' : ''), status: 'measured', ...h.short.length && {note: 'Where the house stands against the hatch the coaming stops short of the plan, so that cover and battens clear the wall by .02.'}}, g => {
    for (const one of [h]) {
      void one; if (h.material === 'steel') { steelHatch(g, h, x => floorAt(h.d, x)); continue; } const z = x => floorAt(h.d, x), [x0, x1, y0, y1] = [h.a, h.b, h.lo, h.hi], H = h.head, zz = Math.max(z(x0), z(x1)) + H;
      g.mat('white');
      const R = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
      R.forEach((p, i) => { const q = R[(i + 1) % 4]; g.panel(p, q, z(p[0]) - .1, zz, {}); });
      for (let x = x0 + .7; x < x1 - .2; x += .9) for (const k of [-1, 1]) if (!h.short.includes(k > 0 ? 'hi' : 'lo')) g.box([x - .02, k > 0 ? y1 : y0 - .16, z(x)], [x + .02, k > 0 ? y1 + .16 : y0, zz - .30]);
      // Tarpaulin, battens, cleats and wedges: hatches.mjs, one maker for every hatch of the ship.
      cover(g, h, zz, {under: false});
    }
  });
  // Seen from the hold and from the third-class space on D: without it the sky stood in them.
  // One part for each end of the ship: together they are longer than a part may be.
  for (const [end, here] of [['', x => x > 120], ['-aft', x => x <= 120]]) s.part({id: 'upper/hatches-within' + end, name: 'Hatches from below', parent: 'upper/cargo', material: 'white', evidence: NARA + ' for size and height of coaming', status: 'inferred', note: 'Inside of the coaming, and the boards under the tarpaulin. Their width and the fore-and-after they rest on are inferred.'}, g => {
    for (const h of plan.cargo.hatches.filter(t => t.upper && t.material !== 'steel' && here(t.a)).map(besideWalls)) {
      const z = x => floorAt(h.d, x), {a, b, lo, hi} = h, zz = Math.max(z(a), z(b)) + h.head, R = [[a, lo], [b, lo], [b, hi], [a, hi]];
      g.mat('white'); R.forEach((p, i) => { const q = R[(i + 1) % 4], m = v => [v[0] + Math.sign((a + b) / 2 - v[0]) * .012, v[1] + Math.sign((lo + hi) / 2 - v[1]) * .012]; g.panel(m(q), m(p), Math.min(z(p[0]), z(q[0])) - .12, zz, {step: .8}); });
      boards(g, h, zz);
      g.mat('canvas'); g.quad([a, lo, zz - .003], [b - a, 0, 0], [0, hi - lo, 0], {back: true, step: 2});
    }
  });
  deckCranes(s);
  if (WINCHES) winches(s, falls());
  s.part({id: WINCHES ? 'upper/mooring-wells' : 'upper/winches', name: WINCHES ? 'Bitts of the wells' : 'Winches and bitts', parent: 'hull', material: 'iron', evidence: NARA + ' for place', status: 'measured'}, () => {
    for (const c of plan.cargo.gear) {
      const z = floorAt(c.d, c.x);
      if (c.kind === 'winch' && !WINCHES) s.put('winch', c.x, c.y, z, Math.PI / 2, {scale: [c.h, c.w * .75, 1.5]});
      if (c.kind === 'bitts') s.put(c.x < 60 ? 'bitts-well' : 'bitts', c.x, c.y, z, Math.PI / 2);
    }
  });
}

function mooring(s) {
  const M = plan.moorings;
  s.part({id: 'upper/mooring', name: 'Bitts and ventilators', parent: 'hull', material: 'iron', evidence: NARA + ' for place; photographs', status: 'measured'}, () => {
    for (const i of M.items) {
      const z = floorAt('B', i.x);
      // Forward, the pairs by the side lie along it: in Rau's plate the two posts of the outer pair stand .51
      // athwart in 1.0 along, those of the inner pair in one line fore and aft. Straight, a corner of the bed
      // of the outer ones came through the plating over the name.
      const edge = half(i.x + .5, z) - half(i.x - .5, z), along = i.x > 220 && half(i.x, z) - Math.abs(i.y) < 1.5 ? Math.sign(i.y) * Math.atan(edge) : 0;
      if (i.kind === 'bitts') s.put(i.x < 60 ? 'bitts-poop' : 'bitts', i.x, i.y, z, along);
      // Cowls, skylights and covers of the poop are in topside.mjs.
    }
  });
}

// Open ladder: treads between strings, hand rails on both sides.
function steps(g, a, b, w, n, {mat = 'teakTrim', rail = true} = {}) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.atan2(b[1] - a[1], b[0] - a[0]), H = b[2] - a[2];
  g.at(place(...a, t), () => {
    g.mat(mat); for (let i = 1; i < n; i++) g.box([l * (i - .5) / n, -w, H * i / n - .035], [l * (i + .75) / n, w, H * i / n], {bevel: .008});
    g.mat('white'); const e = Math.atan2(H, l), k = .13;
    for (const y of [-w - .02, w + .02]) for (const [q, f] of [[y - .012, false], [y + .012, true]]) g.fill([[-k * Math.sin(e), 0], [k, 0], [l + k * .5, H - .02], [l - k * Math.sin(e), H]], ([u, v]) => [u, q, v], {step: .6, flip: f});
    if (rail) for (const y of [-w - .02, w + .02]) { g.mat('brass'); g.tube([[0, y, .86], [l, y, H + .86], [l + .2, y, H + .9]], .019, 6); g.mat('white'); for (const u of [.04, .5, .96]) g.tube([[l * u, y, H * u], [l * u, y, H * u + .88]], .015, 5); }
  });
}

function ladders(s) {
  s.part({id: 'upper/ladders', name: 'Ladders between the open decks', parent: 'hull', material: 'teakTrim', evidence: NARA + ' for place and rise', status: 'measured'});
  for (const r of plan.runs) if (['Well decks', 'Forward bridge', 'No. 3 funnel'].includes(r.group) && r.c && !r.drawn) s.part({id: 'upper/ladder-' + r.id, name: r.title, parent: 'upper/ladders', material: 'teakTrim', evidence: NARA + ' for place and rise', status: 'measured'}, g => {
      for (const f of r.c.flights) { const n = Math.max(3, f.treads?.length ? f.treads.length + 1 : r.count); steps(g, [...f.start, f.lo], [...f.finish, f.hi], r.width / 2 - .04, n); }
  });
  roofSteps(s); plainLadders(s);
}

function doors(s) {
  s.part({id: 'upper/gangways', name: 'Gangway doors in the side', parent: 'hull/black', material: 'black', evidence: 'st0406; White Star sheet 6; Plates III and IV', status: 'measured'});
  for (const one of plan.gangways.doors) s.part({id: 'upper/gangway-' + one.id, name: one.name, parent: 'upper/gangways', material: 'black', evidence: one.source.replaceAll(' · ', '; '), ...(/^Plate/.test(one.source) ? {status: 'sister', ship: 'Olympic'} : {status: 'measured'})}, g => {
    for (const d of [one]) {
      const P = (u, v, w) => { const x = d.x + u, z = d.z + v, [X, Y, Z] = onPlate(x, z, d.side, w); return [X, -d.side * Y, Z]; }, a = d.w / 2, h = d.h / 2;
      const ring = k => doorRing(d, k).map(([x, z]) => [x - d.x, z - d.z]);
      g.mat(d.z > 21 ? 'white' : 'black');
      // The leaf stands a finger behind the face of the skin; `leaf` measures from there.
      const leaf = (u, v, w) => { const x = d.x + u, z = d.z + v, n = outward(x, z), k = w - .012; return [x + n[0] * k, d.side * (half(x, z) - n[1] * k), z + n[2] * k]; };
      // No roll round any door, and no dogs: st0406 has a line round those of D, the door from the
      // wreck a bare edge, and those of E lie so flush that st0249 and H1713 hardly show them.
      g.loft([...[[.012, -.002], [.010, .003], [-.004, .003]].map(([k, w]) => ring(k).map(([u, v]) => P(u, v, w))), ring(-.012).map(([u, v]) => leaf(u, v, -.004))], {closeU: true, creaseRow: [2], both: true});
      // The doors of D: two upright windows and two straps of the hinge on one edge, as on
      // the door raised from Titanic in 1998 (titanic-references/side-lights/gangway-door-
      // window-*.jpg), .367 x .56 there with the door's width by the plan; heights by st0406.
      const windows = d.panes ? [-.235, .235].map(u => [u, .385]) : [];
      for (const [u, v] of windows) {
        const row = (e, w) => rounded(.367 + 2 * e, .58 + 2 * e, .05 + e, 3).map(([p, q]) => leaf(u + p, v + q, w));
        // Frame painted with the door, and a pane that is the blackest thing on it: st0406 at sea,
        // and neither Stuart nor st0139 can tell one from the door. Taken as a shut cover, black.
        g.mat('black'); g.loft([row(0, -.004), row(0, .010), row(-.008, .014), row(-.034, .002), row(-.034, -.016)], {closeU: true, both: true});
        // Before the white lining of the side, which lies .035 in: behind it the pane was not seen
        // at all, and what shone white in the door was the lining.
        g.mat('hullGap'); g.fill(rounded(.307, .52, .02, 1), ([p, q]) => leaf(u + p, v + q, -.012), {step: 1, flip: d.side > 0});
      }
      // Each hinge is a pair of blades, one .12 over the other, .45 long and thinning out both ways
      // from the edge of the door; and a lug .35 long stands at each lower corner, level with the
      // sill, for what holds the gangway (both st0406; what the lugs are for is inferred).
      const bar = (u0, u1, v, t0, t1, out) => { const end = (u, t, k) => [[-t, out], [t, out], [t, -.01], [-t, -.01]].map(([q, w]) => P(u, v + q * k, w * k)); g.mat('black'); g.loft([end(u0, t0, .01), end(u0, t0, 1), end((u0 + u1) / 2, Math.max(t0, t1) * 1.15, 1), end(u1, t1, 1), end(u1, t1, .01)], {closeU: true, creaseRow: [1, 3], creaseCol: [0, 1, 2, 3], both: true}); };
      if (d.panes) for (const v of [.50, -.60]) for (const e of [-.06, .06]) bar(d.hinge * (a - .22), d.hinge * (a + .23), v + e, .022, .012, .04);
      if (d.panes) bar(a - .09, a + .26, -h + .05, .035, .035, .05);
      // At the after corner a round boss instead, and over the middle of the door a dark lump, an eye
      // or a sheave, with the edge of the doorway dark beside it (st0406, both doors; what for: not known).
      if (d.panes) { const boss = (u, v, r, out) => { const n = 10, ring = (q, w) => Array.from({length: n}, (_, i) => { const t = i / n * 2 * Math.PI; return P(u + q * Math.cos(t), v + q * Math.sin(t), w); }); g.mat('black'); g.loft([ring(r, -.005), ring(r, out * .7), ring(r * .6, out), ring(.004, out)], {closeU: true, both: true}); };
        boss(-(a + .23), -h + .02, .075, .06); boss(-.03, h + .13, .075, .04);
        g.mat('hullGap'); g.loft([h + .012, h + .042].map(v => [-a + .08, 0, a - .08].map(u => P(u, v, .004))), {both: true}); }
      // The leaf: the plating is cut here (structure/plates.mjs), and the door fills the
      // hole, a finger behind the face of the plates.
      g.mat(d.z > 21 ? 'white' : 'black'); g.fill(doorRing(d).map(([x, z]) => [x - d.x, z - d.z]), ([u, v]) => leaf(u, v, 0), {holes: windows.map(([u, v]) => [u - .165, v - .27, u + .165, v + .27]), step: .5, flip: d.side > 0});
    }
  });
}

function loose(s) {
  s.part({id: 'upper/deck-gear', name: 'Seats, folded chairs and fans', parent: 'deck/boat', material: 'teakTrim', evidence: 'Plan symbols where marked; the rest placed from photographs', status: 'inferred'}, () => seats(s));
}
void deckHalf; void flatRoof; void head;
