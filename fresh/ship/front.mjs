// The bridge front back to the first funnel, and the hull that carries it.
//
// Positions come from the plan readings. Shapes come from the photographs:
//   Stuart   the departure photograph with a fitted camera
//   st0261   the bridge front from ahead
//   st0384, st0386, st0388, st0391   the wing cab and roof
//   Fig. 84  promenade deckhead and deck-house side (Olympic)
import {place, mix, clamp, unit, sub, mul, dot, cross} from './core.mjs';
import {readings, deckZ, hullHalf, hullTop} from './readings.mjs';
import {plan, ladderGates, spans, ENTRANCE, DOME, mastRing} from './plan.mjs';
import {oval, FORE_BAYS, BAY_STEPS} from './lobby.mjs';
import {sheet} from './sheets.mjs';
import {beamAt, between, sectionUnder, stopOf, pieces, FRONT_FRAMING} from './steel.mjs';
import {A_FORE, A_SCREEN, B_HALF, CORNER, EAVE, FRONT, FRONT_LAMPS, HANG, RAIL, STAIR_CASE, SWEEPS, swept, hang, hangOn, lapA, WOUND_DOWN} from './side.mjs';
import {onWall, promenadeWindow, sash, door, mitred, railing, cap, porthole, line} from './fittings.mjs';
import {lineOf} from './networks.mjs';
import {funnel, opening} from './funnels.mjs';
import {foremast} from './masts.mjs';
import {hangBoats} from './boats.mjs';
import {batten} from './fair.mjs';
import {NEW} from './bridge/switch.mjs';
import * as wings from './bridge/wings.mjs';
import {frontRoof, frontRail, ceilingLamps, aRow, rowNet, sixBars} from './topside.mjs';

const NARA = 'NARA 5722336', AFT = 150, WELL = [205.02, 220.8];
export const mirror = place(0, 0, 0, 0, {mirror: true});

const along = (list, x) => {
  let i = 1;
  while (i < list.length - 1 && x > list[i][0]) i++;
  const [a, b] = [list[i - 1], list[i]];
  return mix(a[1], b[1], (x - a[0]) / (b[0] - a[0]));
};
// Paint line in Stuart, laid on the shell with the camera of crew/look/side.mjs. Read at
// 25 stations; .1 to .36 higher than before, for the older cameras hung on lights that
// had been read in Stuart themselves (#1539, #1675). From x 42 to 150 it keeps 1.40
// above C deck, within .03. Between 16 and 42 the porch and the well hide it, and at
// 214 people lean over the side: drawn through. Aft of 6 from five photographs of the stern
// solved together (photo-stern, ROUND in plan.mjs), within .03 of each other; at 8 and 16
// they and Stuart are .05 apart and the middle stands.
const paint = [[-9.3, 22.96], [-6, 22.90], [-3, 22.80], [0, 22.65], [4, 22.45], [8, 22.23], [16, 21.93], [42, 21.38], [52, deckZ('C', 52) + 1.40], [135, deckZ('C', 135) + 1.40], [150, 21.21], [165, 21.38], [180, 21.61], [192, 21.85], [200, 22.05], [206, 22.21], [214, 22.47], [222, 22.75], [228, 22.96], [234, 23.24], [240, 23.53], [246, 23.83], [252, 24.18], [256, 24.45], [258.1, 24.60]];
// One fair curve through them, not straight pieces: joined, they showed as bends in the
// yellow line under the well (owner, 23 December).
const middle = Array.from({length: 7}, (_, i) => 60 + i * 11).map(x => [x, deckZ('C', x) + 1.40]);
export const paintStations = [...paint, ...middle];
const painted = batten(paintStations.map(([x, z]) => [x, z, x > 16 && x < 42 ? .08 : x < 6 ? .01 : .03]));
// On beyond its last reading as it runs there: held level, it lay flat for the last metre (Stuart: straight up to the stem).
export const paintLine = x => { const e = 258; return x > e ? painted(e) + (painted(e) - painted(e - 2)) / 2 * (x - e) : painted(x); };
// Head of the forecastle plating, from the same photograph. The hull reading
// is .85 m higher there because it includes the bulwark drawn at the stem.
// Forward of 235 the line was only drawn on straight, and came out too high. Read again as
// the depth of the white strake over the paint line, so that a camera a little high or low
// does no harm, in Stuart, H1712 and shell-bow (Titanic): too high by 0 at 228, .08 at 240,
// .11 at 248 and .18 at 257, each +- .05 (#2489 had .22 to .3, camera and all).
const fore = [[222, 24.34], [228.3, 24.56], [235.3, 24.85], [240, 25.03], [248, 25.38], [257, 25.73]];
export const foreTop = x => along(fore, x);
const wellZ = x => deckZ('C', 205) + (x - 205) * .027;
// How far the hollow sweep reaches from either end of the fore well. After end: 1.5 agrees with st0386 dot for
// dot. Fore end: it was 1.5 too, and Stuart has the edge upright and the round done in 14 dots of 18.7 (#3830).
export const FORE_WELL_R = [1.5, .8];
// Top of the shell plating, with the swept breaks at each end of the well.
export function shellTop(x) {
  const [sweep, fore] = FORE_WELL_R, low = Math.max(paintLine(x) + .02, x < WELL[1] ? hullTop(Math.min(WELL[1] - fore, Math.max(WELL[0] + .3, x))) : 0); // held at the foot of the forward sweep: read on into it, it climbed and the sweep jumped .44 (#2496)
  if (x < WELL[0]) return hullTop(Math.min(x, 204));
  if (x < WELL[0] + sweep) { const t = (x - WELL[0]) / sweep; return mix(hullTop(204), low, Math.sqrt(1 - (1 - t) ** 2)); }
  if (x > WELL[1]) return foreTop(x);
  if (x > WELL[1] - fore) { const t = (WELL[1] - x) / fore; return mix(foreTop(WELL[1]), low, Math.sqrt(1 - (1 - t) ** 2)); }
  return low;
}
const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);

// As part of the whole ship the shell, the long decks and the gear of the
// well are drawn for their full length elsewhere (hull.mjs and upper.mjs).
let whole = false;
export function front(s, {whole: all = false} = {}) {
  whole = all;
  s.step = .55;
  s.part({id: 'front', name: 'Bridge front to funnel 1', parent: 'ship', material: 'white', evidence: NARA, status: 'measured', region: 'front'});
  if (!whole) hull(s);
  decks(s);
  bridgeDeckFront(s);
  promenadeFront(s);
  bridge(s);
  quarters(s);
  roof(s);
  funnel(s, 1, 'front/quarters');
  boats(s);
  foreDeck(s);
}

// Draw one side, then the other from the same start.
export const MORSE = {x: .97, y: 13.55, cable: 12.8}; // from the after edge of the cab, and from the middle line; the cable comes up on the after wall, through the roof, whose inner end is at 12.60
export function both(s, draw) { const m = s.material; draw(s, -1); s.material = m; s.at(mirror, () => draw(s, 1)); s.material = m; }

function hull(s) {
  const xs = [...range(AFT, 204, 72), ...range(204.6, 207, 12), ...range(207.6, 218.8, 14), ...range(219.2, 221.4, 11), ...range(222, 259.4, 48)];
  const skin = (g, mat, lo, hi, n) => {
    g.mat(mat);
    const rows = range(0, 1, n).map(t => xs.map(x => { const z = mix(lo(x), hi(x), t); return [x, -hullHalf(x, z), z]; }));
    // Plates are laid along the ship, so map by station and height.
    g.loft(rows, {uv: (i, j) => [xs[j], rows[i][j][2]]});
  };
  s.part({id: 'front/shell-below', name: 'Shell plating, black', parent: 'front', material: 'black', evidence: 'Hull lines fitted to the body plan; paint line from Stuart', status: 'measured'},
    () => both(s, g => skin(g, 'black', () => 9, x => Math.min(paintLine(x), shellTop(x)), 14)));
  s.part({id: 'front/shell-above', name: 'Shell plating, white', parent: 'front', material: 'whitePlates', evidence: 'Hull lines fitted to the body plan; Stuart', status: 'measured'},
    () => both(s, g => { skin(g, 'whitePlates', x => Math.min(paintLine(x), shellTop(x)), shellTop, 5); }));
  s.part({id: 'front/paint-line', name: 'Yellow line', parent: 'front/shell-above', material: 'gold', evidence: 'Too fine to show in Stuart. Position follows the paint line', status: 'inferred'},
    () => both(s, g => {
      const rows = [-.05, .05].map(d => xs.map(x => { const z = Math.min(paintLine(x), shellTop(x)) + d - .02; return [x, -hullHalf(x, z) - .008, z]; }));
      g.loft(rows);
    }));
  s.part({id: 'front/shell-inside', name: 'Inner face of the bulwark', parent: 'front/shell-above', material: 'white', evidence: 'Follows the shell', status: 'inferred'},
    () => both(s, g => {
      const well = xs.filter(x => x >= WELL[0] - .2);
      const foot = x => x < WELL[1] ? wellZ(x) : foreTop(x) - .3;
      g.loft([0, .5, 1].map(t => well.map(x => { const z = mix(foot(x), shellTop(x), t); return [x, -hullHalf(x, z) + .12, z]; })), {flip: true});
      cap(g, well.map(x => [x, -hullHalf(x, shellTop(x)) + .05, shellTop(x) - .01]), {w: .2, t: .05, mat: 'white'});
    }));
  s.part({id: 'front/portholes', name: 'Side lights in the shell', parent: 'front/shell-above', material: 'brass', evidence: 'Shell elevation; forecastle row raised to where Stuart shows it', status: 'photograph',
    note: 'On the forecastle the photograph puts the row .3 to .4 m above the shell elevation. Unresolved.'},
    () => {
      for (const q of readings.ports) {
        if (q.x < AFT + 1 || q.z < 11 || q.side > 0) continue;
        const p = q; // the forecastle's are moved in side.mjs, for plan and drawing alike
        // Lie in the plating, which curves in plan and flares upward.
        const h = (x, z) => -hullHalf(x, z), X = unit([.6, h(p.x + .3, p.z) - h(p.x - .3, p.z), 0]);
        const up = [0, h(p.x, p.z + .3) - h(p.x, p.z - .3), .6], Z = unit(sub(up, mul(X, dot(up, X)))), Y = cross(Z, X);
        const lie = {X, Y, Z, o: sub([p.x, h(p.x, p.z), p.z], mul(Y, .006)), flip: false};
        both(s, g => g.at(lie, () => porthole(g, p.w / 2, {rim: p.d === 'C' ? 'white' : 'black', h: p.kind === 'oval' ? p.w * .82 : p.w / 2})));
      }
    });
}

// A deck: laid planks above, painted plate and beams below, plate edge.
function slab(s, id, name, d, ring, {beams = true, top = 'teakDeck', lift = 0, evidence = NARA, status = 'measured', depth = .09, holes = []}) {
  s.part({id, name, parent: 'front', material: top, evidence, status}, whole ? null : g => {
    g.step = .6;
    const at = dz => ([x, y]) => [x, y, deckZ(d, x) + lift + dz];
    // Planks run fore and aft.
    g.fill(ring, at(0), {uv: ([x, y]) => [y, x], holes});
    g.mat('white');
    g.fill(ring, at(-depth), {flip: true, holes});
    g.mat('white');
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i], q = ring[(i + 1) % ring.length];
      g.quad([p[0], p[1], deckZ(d, p[0]) + lift - depth], [q[0] - p[0], q[1] - p[1], deckZ(d, q[0]) - deckZ(d, p[0])], [0, 0, depth]);
    }
    if (!beams) return;
    const xs = ring.map(p => p[0]), a = Math.min(...xs), b = Math.max(...xs);
    for (const {x} of between(a, b - .2)) {
      const hits = [];
      ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; if ((p[0] > x) !== (q[0] > x)) hits.push(mix(p[1], q[1], (x - p[0]) / (q[0] - p[0]))); });
      hits.sort((m, n) => m - n);
      const z = deckZ(d, x) + lift - depth;
      const stop = stopOf(d, x) ?? 99; // at the front of A two of them end on fore-and-aft members (trades/deck-a.mjs)
      for (let i = 0; i + 1 < hits.length; i += 2) beamAt(g, x, [Math.max(-stop, hits[i] + .1), Math.min(stop, hits[i + 1] - .1)], z, sectionUnder(d), {step: 1.2});
    }
  });
}

function boatRing() {
  const {curve, edge} = readings.wing, x0 = curve[0][0];
  // The curve is dense. A tenth of its points keep the shape to 1 cm.
  const c = curve.filter((_, i) => i % 5 === 0 || i === curve.length - 1);
  return [[AFT, -edge], [x0, -edge], ...c.map(([x, y]) => [x, -y]), ...[...c].reverse(), [x0, edge], [AFT, edge]];
}

// The edge of A from x `a` round its corner to where the straight front begins.
export const aRim = a => [...(a < A_FORE.from ? [[a, A_FORE.half(a)], [A_FORE.from, A_FORE.half(A_FORE.from)]] : [[a, A_FORE.half(a)]]), ...A_FORE.round()];
function decks(s) {
  const {edge} = readings.wing;
  slab(s, 'front/boat-deck', 'Boat deck', 'boat', boatRing(), {});
  slab(s, 'front/a-deck', 'Promenade deck A', 'A', [...aRim(AFT).map(([x, y]) => [x, -y]), ...aRim(AFT).reverse()], {});
  const bx = range(AFT, 205.02, 30), hb = x => hullHalf(x, deckZ('B', x)) - .02;
  slab(s, 'front/b-deck', 'Bridge deck B', 'B', [...bx.map(x => [x, -hb(x)]), ...[...bx].reverse().map(x => [x, hb(x)])], {});
  const cx = range(195, 222, 20), hc = x => hullHalf(x, wellZ(x)) - .02;
  // Cross walls that fill the hull from side to side, following its flare.
  const across = (g, x, z0, z1, face) => {
    const rows = range(z0, z1, 6).map(z => { const w = hullHalf(x, z) - .03; return range(-w, w, 40).map(y => [x, y, z]); });
    // The well rises forward, so the heads of the doors are reckoned from its planks.
    const doors = doorsAcross('C', x).map(o => [o[0], o[1], o[2], Math.max(o[3], wellZ(x) + 2.05)]);
    if (doors.length) g.fill([...rows.map(r => [r[0][1], r[0][2]]), ...[...rows].reverse().map(r => [r.at(-1)[1], r.at(-1)[2]])].reverse(), ([y, z]) => [x, y, z], {flip: face < 0, step: .6, holes: doors});
    else g.loft(rows, {flip: face < 0, uv: (i, j) => [rows[i][j][1], rows[i][j][2]]});
  };
  s.part({id: 'front/c-front', name: 'After end of the well', parent: 'front/b-deck', material: 'white', evidence: 'Stuart: white from side to side under the B deck bulwark', status: 'photograph',
    note: 'Doors in it are hidden by people and the crane, and are not drawn.'}, g => across(g, 204.95, wellZ(205) - .02, deckZ('B', 205) - .02, 1));
  s.part({id: 'front/well-deck', name: 'Forward well deck', parent: 'front', material: 'teakDeck', evidence: NARA, status: 'measured'}, whole ? null : g => {
    g.fill([...cx.map(x => [x, -hc(x)]), ...[...cx].reverse().map(x => [x, hc(x)])], ([x, y]) => [x, y, wellZ(x)], {uv: ([x, y]) => [y, x], step: .8});
  });
  const fz = x => foreTop(x) - .12, fx = range(WELL[1], 259, 30), hf = x => Math.max(.1, hullHalf(x, fz(x)) - .02);
  s.part({id: 'front/forecastle', name: 'Forecastle deck', parent: 'front', material: 'teakDeck', evidence: NARA, status: 'measured'}, g => {
    if (s.planked) g.mat('deckUnder'); // the planks over it: trades/deck-wood.mjs
    sheet(g, [...fx.map(x => [x, -hf(x)]), ...[...fx].reverse().map(x => [x, hf(x)])], {holes: [...plan.bow.forecastle, ...plan.cuts.filter(c => c.deck === 'B' && c.kind === 'cargo' && c.a > WELL[1]).map(c => c.outline), mastRing(plan.poles.fore, fz(224.35))], lift: ([x, y]) => [x, y, fz(x) - (s.planked ? .05 : 0)], step: 1});
    g.mat('white');
    // Break of the forecastle, facing the well.
    const x = WELL[1], w = hf(x);
    across(g, x, wellZ(x) - .02, fz(x), -1);
  });
  // The same bulkhead from within: it had one face only, and from the passages of C one looked out at the sky through it (walk-2, 167).
  s.part({id: 'front/forecastle-within', name: 'Break of the forecastle, from within', parent: 'front/forecastle', region: 'cabins-C', material: 'steelWhite', evidence: NARA, status: 'measured'}, g => { g.mat('steelWhite'); g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [.012, 0, 0], flip: false}, () => across(g, WELL[1], wellZ(WELL[1]) - .02, fz(WELL[1]) - .06, 1)); });
  // Six bars, .92 high, as st0311 has them at the break. It was four, 1.05 high (note 3). In
  // Stuart the white bars stand before the dark bitts and hawser reels .16 to .17 apart: five
  // to six of them. NARA's profile draws six at the stem. Both sides meet there, round
  // the stem head, in st0188 and st0239 (Titanic, February and April 1912).
  s.part({id: 'front/forecastle-rail', name: 'Railing of the forecastle', parent: 'front/forecastle', material: 'white', evidence: 'st0311 for the form; Stuart for the spacing of the bars; st0188 and st0239 for the stem; NARA 5722336, profile', status: 'photograph'}, g => {
    const x = WELL[1], w = hf(x), side = [...fx.filter((_, i) => i % 3 === 0 && fx[i] < 258.4), 258.4], at = k => side.map(x => [x, k * (hf(x) - .12), fz(x)]);
    sixBars(g, [...at(-1), [259.12, 0, fz(259.12)], ...at(1).reverse()], {down: .016}); // into the waterway
    for (const [a, b] of spans(-w + .2, w - .2, ladderGates(x))) sixBars(g, [[x + .15, a, fz(x)], [x + .15, b, fz(x)]]);
  });
}

// Doorways of the plan in a cross wall at x, as [y0, z0, y1, z1].
export function doorsAcross(d, x, tol = .2) {
  const out = [];
  for (const w of plan.houses[d].walls) if (w.opening?.type === 'door' && Math.abs(w.p[0] - x) < tol && Math.abs(w.q[0] - x) < tol) {
    const y = [w.p[1], w.q[1]].sort((a, b) => a - b), z = deckZ(d, x);
    if (!out.some(o => Math.abs(o[0] - y[0]) < .02)) out.push([y[0], z - .3, y[1], z + (w.opening.height ?? 2.02)]);
  }
  return out;
}
// Collect the openings along one straight wall of the readings.
function openings(d, axis, k, a, b, tol = .06) {
  const i = axis === 'X' ? 0 : 1, seen = new Set(), out = [];
  for (const w of readings[d].walls) {
    const o = w.opening;
    if (!o || Math.abs(w.p[1 - i] - k) > tol || Math.abs(w.q[1 - i] - k) > tol) continue;
    if (o.start < a - 1e-3 || o.end > b + 1e-3) continue;
    const key = o.start.toFixed(2);
    if (!seen.has(key)) { seen.add(key); out.push(o); }
  }
  return out.sort((p, q) => p.start - q.start);
}

// Wall with its windows and doors. p to q with the weather on the right.
function wallWith(g, d, p, q, rise, list, {thick = .07, style = {}, inside = 'room', out = 'white', base = 0, skipFit = () => false} = {}) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), i = Math.abs(q[0] - p[0]) > Math.abs(q[1] - p[1]) ? 0 : 1, sign = Math.sign(q[i] - p[i]);
  const cuts = list.map(o => { const u = [(o.start - p[i]) * sign, (o.end - p[i]) * sign].sort((m, n) => m - n); return {a: u[0], b: u[1], lo: o.sill, hi: o.sill + o.height, o}; });
  const z = deckZ(d, p[0]) + base, ground = t => deckZ(d, mix(p[0], q[0], t / l)) - deckZ(d, p[0]);
  g.mat(out);
  g.panel(p, q, z, z + rise, {openings: cuts, thickness: thick, inside, reveal: out, ground});
  for (const c of cuts) {
    if (c.o.fitted || skipFit(c.o)) continue; // `fitted`: hung by trades/deck-windows.mjs
    g.at(onWall(p, q, (c.a + c.b) / 2, z + c.lo + ground((c.a + c.b) / 2)), () => {
      // Fitted .002 clear all round: frame and lining of the opening lay in one plane.
      if (c.lo < .05) door(g, c.b - c.a - .004, c.hi - c.lo - .002, style.door);
      else if (style.draw) style.draw(g, c.b - c.a - .004, c.hi - c.lo - .002);
      else sash(g, c.b - c.a - .004, c.hi - c.lo - .002, style.window);
    });
  }
}

// The rounded forward corner of a house on starboard: the wall from aft ends CORNER short
// of (X, -y), the one across begins CORNER inboard of it, and this joins the two.
function rounded(g, d, X, y, rise) {
  const r = CORNER, z = deckZ(d, X - r), arc = range(0, Math.PI / 2, 8).map(t => [X - r + r * Math.sin(t), -y + r - r * Math.cos(t), z]);
  g.mat('white'); g.curved(arc, rise + deckZ(d, X) - z, {thickness: .03, inside: 'room'});
}

// Thin wall of the first-class entrance with round-headed windows, dark in a
// light wall and without a border, over a plinth .33 high. st0397 shows the five
// to port, on Titanic herself: with its camera fitted to them and to the eave of
// the officers' quarters the sills lie .73 over the deck and the heads 2.34, and
// without the eave .63 and 2.02, so the plan's .684 and 2.266 stand. It shows
// two uprights, cross bars at .38 and .76 and at the spring of the arch, a
// stout rail at .63, and handrails .98 over the deck between some of the windows.
// Side by side: fresh/out/stage3/architect-st0397-pair.png.
// The pane is dark from outside yet lets the daylight into the hall.
export const arch = (w, h, r = w / 2, n = 16) => range(0, Math.PI, n).map(t => [r * Math.cos(t), h - w / 2 + r * Math.sin(t)]);
function archedWall(g, p, q, rise, list, thick = .03) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], out = [e[1], -e[0]], z = x => deckZ('boat', x);
  const at = off => ([u, v]) => { const x = p[0] + e[0] * u; return [x + out[0] * off, p[1] + e[1] * u + out[1] * off, z(x) + v]; };
  const cuts = list.map(o => o.sill < .05 ? {...o, type: 'door'} : o).map(o => { const w = o.end - o.start, c = Math.abs((o.start + o.end) / 2 - p[0]); return o.type === 'door' ? {c, w, o, ring: [[c - w / 2, 0], [c + w / 2, 0], [c + w / 2, o.height], [c - w / 2, o.height]]} : {c, w, o, ring: [[c - w / 2, o.sill], [c + w / 2, o.sill], ...arch(w, o.height).map(([u, v]) => [c + u, o.sill + v])]}; });
  const wall = [[0, 0], [l, 0], [l, rise], [0, rise]], holes = cuts.map(c => c.ring), uv = ([u, v]) => [u, v], breaksY = [.33, rise - .16];
  g.mat('white'); sheet(g, wall, {holes, lift: at(0), normal: () => [...out, 0], uv, step: .6, breaksY});
  g.mat('room'); sheet(g, wall, {holes, lift: at(-thick), normal: () => [-out[0], -out[1], 0], uv, step: .6, breaksY, flip: true});
  g.mat('white'); for (const c of cuts) for (let i = c.o.type === 'door' ? 1 : 0; i < c.ring.length; i++) { const a = c.ring[i], b = c.ring[(i + 1) % c.ring.length]; g.loft([[at(0)(a), at(0)(b)], [at(-thick)(a), at(-thick)(b)]], {both: true}); }
  for (const [a, b] of spans(0, l, cuts.filter(c => c.o.type === 'door').map(c => [c.c - c.w / 2 - .06, c.c + c.w / 2 + .06]))) g.mould([[0, 0], [.008, 0], [.008, .012], [0, .016]], [at(0)([a, .33]), at(0)([b, .33])]);
  for (const c of cuts) g.at(onWall(p, q, c.c, z(p[0] + e[0] * c.c) + c.o.sill), () => {
    // The hall hangs the leaf that opens; one drawn here stood shut before it.
    const {w, o: {height: h, type}} = c; if (type === 'door') return;
    const f = .045, r = w / 2, big = [[r, 0], ...arch(w, h), [-r, 0]], small = [[r - f, f], ...arch(w, h, r - f), [f - r, f]], ring = (a, y) => a.map(([u, v]) => [u, y, v]);
    g.mat('teakTrim'); g.loft([ring(big, .004), ring(small, .008), ring(small, .024)], {both: true}); g.box([-r, .002, 0], [r, .024, f], {});
    const at = (v, k = r - f) => v > h - r ? Math.sqrt(Math.max(0, k * k - (v - h + r) ** 2)) : k;
    for (const u of [-r / 3, r / 3]) g.box([u - .011, .004, f], [u + .011, .015, h - r + at(h - r + Math.abs(u))], {});
    for (const [v, t] of [[.38, .009], [.63, .028], [.76, .009], [h - r, .011]]) g.box([-at(v), .003, v - t], [at(v), .0155, v + t], {});
    g.mat('paneOutside'); g.fill(small, ([u, v]) => [u, .016, v], {step: .3, uv: ([u, v]) => [u / w + .5, v / h]});
  });
  // Handrails: from the after corner to the first window, and from the second
  // to the third and the third to the fourth, as the photograph has them.
  const wins = cuts.filter(c => c.o.type !== 'door').sort((s, t) => s.c - t.c), pt = (u, off) => at(off)([u, .98]);
  if (wins.length === 5) for (const [u, v] of [[wins[0].c - wins[0].w / 2 - .9, wins[0].c - wins[0].w / 2], [wins[1].c + wins[1].w / 2, wins[2].c - wins[2].w / 2], [wins[2].c + wins[2].w / 2, wins[3].c - wins[3].w / 2]]) {
    const a = Math.max(u + .04, .04), b = v - .04; if (b - a < .2) continue;
    g.mat('white'); g.tube([pt(a, .055), pt(b, .055)], .016, 8);
    for (const t of [a + .05, b - .05]) g.tube([pt(t, -.002), pt(t, .055)], .011, 6);
  }
}

function bridgeDeckFront(s) {
  const rise = deckZ('A', 200) - deckZ('B', 200) - .1, y = 9.702, X = 202.165;
  s.part({id: 'front/b-house', name: 'B deck house, forward end', parent: 'front/b-deck', material: 'white', evidence: NARA + '; Stuart', status: 'measured'}, g => {
    // No border round them: in Stuart and st0261 a window is dark to its edge, and white begins.
    const win = {window: {frame: .05, transom: .66, wood: 'teakTrim'}}, r = CORNER;
    wallWith(g, 'B', [X, r - y], [X, y - r], rise, openings('B', 'Y', X, -y, y), {style: win});
    both(s, (h, side) => { wallWith(h, 'B', [195.03, -y], [X - r, -y], rise, openings('B', 'X', side * y, 195.03, X), {style: win}); rounded(h, 'B', X, y, rise); });
  });
  s.part({id: 'front/b-side', name: 'B deck side plating', parent: 'front/b-deck', material: 'whitePlates', evidence: NARA + '; Stuart', status: 'measured'}, g => both(s, (h, side) => {
    const Y = 13.564, x1 = 195.03, {whole} = SWEEPS.bFore, out = x => Math.min(B_HALF, hullHalf(x, deckZ('B', x)));
    // Aft of x 155.57 cabins.mjs draws the side, along the private promenades. Begun
    // at AFT, this plate stood blank before four of their windows: H1731 shows
    // windows all along. The plating stands out to the shell and follows it as it
    // draws in; the linings of the rooms keep to the plan's 13.564.
    const from = Math.min(...readings.B.walls.filter(w => [w.p, w.q].every(p => Math.abs(Math.abs(p[1]) - Y) < .02)).flatMap(w => [w.p[0], w.q[0]]).filter(x => x > AFT));
    const list = openings('B', 'X', side * Y, from, x1);
    // Straight lengths of plate from pier to pier.
    // They end at every partition as well: the inner sheet ran on across it, and a
    // point of it before the window next door lit the wall of a room without one (#2065).
    const piers = list.slice(1).map((o, i) => (list[i].end + o.start) / 2), parts = readings.B.walls.filter(w => Math.abs(w.p[0] - w.q[0]) < .02 && Math.max(w.p[1] * side, w.q[1] * side) > Y - .1).map(w => w.p[0]);
    const cuts = [from, ...[...piers.filter((x, i) => i % 2), ...parts].filter(x => x > from + .2 && x < whole - .2 && !list.some(o => x > o.start - .03 && x < o.end + .03)).sort((p, q) => p - q).filter((x, i, l) => !i || x - l[i - 1] > .05), whole];
    for (let i = 1; i < cuts.length; i++) { const [a, b] = [cuts[i - 1], cuts[i]]; wallWith(h, 'B', [a, -out(a)], [b, -out(b)], deckZ('A', 172) - deckZ('B', 172), list.filter(o => o.start > a && o.end < b), {out: 'white' /* its laps and heads as read: structure/white-side.mjs. `whitePlates` has painted ones, in places of its own */, thick: Math.min(out(a), out(b)) - Y + .06, style: {window: {frame: .05, mullions: 0, transom: .62, wood: 'teakTrim'}}}); }
    // Swept foot of the plating where the open promenade begins, and the plate
    // under the edge of A before it.
    const zB = x => deckZ('B', x), zA = x => deckZ('A', x), z = zB(196);
    swept(h, SWEEPS.bFore, out, x => zB(x) - .1, x => zB(x) + 1.031, x => zA(x) - .02);
    // After end of the open space (notes 6 and 7). cabins/B/way-8 takes this space for a
    // passage and lays panelling, dado and cornice on the wall, out to x 195.162: dark wood in
    // the weather, and the plate at 195.03 was hidden behind it. So it stands before that.
    // It reaches out to the plating; at the plan's 13.564 it left a slit of daylight.
    const x2 = x1 + .15, W = out(x2) - .012;
    h.mat('white');
    h.panel([x2, -W], [x2, -y], z, z + rise, {step: .5, thickness: .035, reveal: 'white', openings: doorsAcross('B', x1, .05).filter(o => o[0] * side > 0).map(o => { const e = [Math.abs(o[0]), Math.abs(o[2])].sort((p, q) => p - q); return {a: W - e[1], b: W - e[0], lo: 0, hi: 2.02}; }).filter(o => o.b < W - y)});
  }));
  s.part({id: 'front/a-edge', name: 'Plate under the edge of A', parent: 'front/a-deck', material: 'whitePlates', evidence: 'Stuart and st0386', status: 'photograph'}, () => both(s, h => hang(h, AFT, A_FORE.turn, x => A_FORE.half(x) + .004, x => deckZ('A', x) + .005, HANG.A)));
  // The small dark oblong low in the plating of A and of B by the swept corner is a
  // scupper: SCUPPERS in houses.mjs. It was drawn here a second time.
  s.part({id: 'front/edges', name: 'Plates under the front edges of A and the boat deck', parent: 'front/a-deck', material: 'whitePlates', evidence: 'Stuart', status: 'photograph'}, g => {
    const {curve, edge} = readings.wing, c = curve.filter((_, i) => i % 5 === 0 || i === curve.length - 1), x0 = c[0][0];
    const R = A_FORE.round(), Y = A_FORE.flat; hangOn(g, [...R.slice(0, -1).map(([x, y]) => [x, -y]), ...range(-Y, Y, 22).map(y => [A_FORE.front, y]), ...R.slice(0, -1).reverse()], x => deckZ('A', x) + .005, HANG.A);
    // Across under the wing, and across under the bridge. Along the curve between them the
    // plating of the wing itself comes down farther than this (FRONT.foot): a second plate a
    // hair before it, on other points of the curve, showed as an open joint. st0339 has none.
    for (const path of [[[x0, -edge], [x0, -c[0][1]]], [[c.at(-1)[0], -c.at(-1)[1]], c.at(-1)], [[x0, c[0][1]], [x0, edge]]]) hangOn(g, path, x => deckZ('boat', x) + .005, HANG.boat);
  });
  bulwark(s, 'front/b-bulwark', 'Bulwark, B deck', 'front/b-deck', 'B', 1.031,
    [...range(SWEEPS.bFore.open, 205.02, 7).map(x => [x, hullHalf(x, deckZ('B', x)) + .01])]);
  posts(s, 'front/b-posts', 'front/b-deck', 'B', 'A', [], g => {
    // st0391 (Titanic, starboard, close from below): flat bars, .17 broad across the ship and .04
    // thick, not turned; the front one has a knee inboard. It stands at x 201.9, under the
    // edge of A, which came .25 aft (A_FORE); it stood at 202.55. Knee on that one only.
    g.mat('white'); for (const [x, y] of B_FRONT_POSTS) for (const k of [-1, 1]) {
      const z = deckZ('B', x) - .017 /* in the waterway */, h = deckZ('A', x) - .09; g.box([x - .02, k * y - .085, z], [x + .02, k * y + .085, h], {step: .8, bevel: .004});
      if (x > 201) { const n = 6, r = .16, ring = [[0, 0], ...range(0, Math.PI / 2, n).map(t => [r - r * Math.sin(t), -r + r * Math.cos(t)]).reverse()]; for (const flip of [false, true]) g.fill(ring, ([u, v]) => [x + (flip ? -.006 : .006), k * (y - .085 - u), h + v], {flip: flip === k > 0, step: 1}); }
    }
  });
}

const mid = (p, q, t) => [mix(p[0], q[0], t), mix(p[1], q[1], t)];
// Bulwark that follows a line of [x, half-width] and crosses the ship.
export function bulwark(s, id, name, parent, d, h, side, {wood = {w: .13, t: .04}, brackets = true} = {}) {
  s.part({id, name, parent, material: 'whitePlates', evidence: 'Readings of st0261 and Stuart', status: 'photograph'}, g => {
    const path = [...side.map(([x, y]) => [x, -y]), ...[...side].reverse()];
    // Across the ship the plate stands .006 before the edge of the deck it is on; it was in its plane.
    const front = Math.max(...path.map(p => p[0])), out = p => p[0] > front - .001 ? [p[0] + .006, p[1]] : p;
    let foot = 0;
    for (let i = 1; i < path.length; i++) {
      const [p, q] = [path[i - 1], path[i]], z = deckZ(d, (p[0] + q[0]) / 2);
      const z0 = deckZ(d, p[0]), l = Math.hypot(q[0] - p[0], q[1] - p[1]), gates = d === 'B' && Math.abs(p[0] - q[0]) < .01 ? ladderGates(p[0]).map(([a, b]) => q[1] > p[1] ? [a - p[1], b - p[1]] : [p[1] - b, p[1] - a]) : [];
      g.mat('whitePlates');
      for (const [a, b] of gates.length ? spans(0, l, gates) : [[0, l]]) g.panel(out(a ? mid(p, q, a / l) : p), out(b < l ? mid(p, q, b / l) : q), z0 - .12, z0 + h, {thickness: .03, inside: 'white', reveal: 'white', foot: foot + a, ground: t => deckZ(d, mix(p[0], q[0], (a + t) / l)) - z0});
      foot += Math.hypot(q[0] - p[0], q[1] - p[1]);
      // Brackets inside.
      const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.4));
      g.mat('white');
      if (brackets) for (let k = 0; k < n; k++) if (!gates.some(([a, b]) => l * (k + .5) / n > a - .05 && l * (k + .5) / n < b + .05)) g.at(onWall(p, q, l * (k + .5) / n, z), () => {
        g.box([-.006, .03, 0], [.006, .16, h * .55], {skip: '-y'});
        g.box([-.03, .03, 0], [.03, .035, h - .03]);
      });
    }
    // The cap runs on round the corners and stops at the gates.
    const lines = [[path[0]]];
    for (let i = 1; i < path.length; i++) {
      const [p, q] = [path[i - 1], path[i]];
      if (d === 'B' && Math.abs(p[0] - q[0]) < .01) for (const [a, b] of ladderGates(p[0])) { lines.at(-1).push([p[0], a]); lines.push([[p[0], b]]); }
      lines.at(-1).push(q);
    }
    for (const one of lines) cap(g, one.map(([x, y]) => [x, y, deckZ(d, x) + h]), wood);
  });
}

// Beside the forward stairs. St0386, from abeam, has three uprights, each at one x from the
// rail to the deckhead: 199.25, 197.55 and, greyer, 194.85. The last two stand three frames
// apart like all posts of the open promenade, on the frames 72 and 75 forward of 1A. They
// stood at 198.2 and 195.45, read in Stuart.
// The outer two stand .226 inside the edge of A, wherever that runs.
export const A_SIDE_POSTS = [[199.205, 13.5], ...[197.511, 194.768].map(x => [x, A_FORE.half(x) - .226])];
export const B_FRONT_POSTS = [[197.6, 13.28], [199.5, 13.26], [201.9, 13.22]];
export function posts(s, id, parent, d, above, list, more = () => {}) {
  s.part({id, name: 'Deck posts', parent, material: 'white', evidence: 'Stuart and st0261', status: 'photograph'}, g => {
    for (const [x, y] of list) for (const k of y ? [-1, 1] : [1]) {
      const z = deckZ(d, x), h = deckZ(above, x) - z - .09;
      g.at(place(x, k * y, z), () => g.turn([[0, 0], [.14, 0], [.14, .025], [.09, .03], [.09, h - .16], [.11, h - .12], [.15, h - .02], [.15, h]], 16));
    }
    more(g);
  });
}

function promenadeFront(s) {
  const rise = deckZ('boat', 200) - deckZ('A', 200) - .09, y = 9.362, X = 199.313, {edge} = readings.wing;
  s.part({id: 'front/a-house', name: 'A deck house, forward end', parent: 'front/a-deck', material: 'white', evidence: NARA + '; Stuart', status: 'measured'}, g => {
    // Two leaves with two small lights over them, dark to the edge, without a border (note 4):
    // st0261 shows one plainly, and Stuart the two small lights in each.
    const style = {window: {frame: .05, transom: .76, mullions: 1, wood: 'teakTrim'}}, r = CORNER;
    wallWith(g, 'A', [X, r - y], [X, y - r], rise, openings('A', 'Y', X, -y, y), {style});
    // It begins where the plan has it, at the cabins forward of the entrance. Run
    // on aft to AFT, this wall stood blank before the windows of that hall, and
    // no daylight came in. cabins.mjs draws the hall's own side and the return.
    const from = Math.min(...readings.A.walls.filter(w => [w.p, w.q].every(p => Math.abs(Math.abs(p[1]) - y) < .02)).flatMap(w => [w.p[0], w.q[0]]).filter(x => x > AFT));
    both(s, (h, side) => { wallWith(h, 'A', [from, -y], [X - r, -y], rise, openings('A', 'X', side * y, from, X), {style}); rounded(h, 'A', X, y, rise); });
  });
  // The two things that close this space off from ahead (notes 6, 7 and 9), with their
  // evidence in side.mjs.
  s.part({id: 'front/a-end-screen', name: 'Screen at the forward end of the glazed promenade', parent: 'front/a-deck', material: 'white', evidence: NARA + ' for place and door; Stuart and st0261 for door and window', status: 'photograph', note: 'The door stood open or was dark: it is drawn open, hooked back. Foot of the window hidden by the rail, inferred.'}, g => both(s, h => {
    const S = A_SCREEN, zA = deckZ('A', S.x), up = deckZ('boat', S.x) - .09 - zA, inner = edge - .05, [d0, d1] = S.door, wall = {thickness: .03, inside: 'white', reveal: 'white', step: .5}, w = S.window;
    h.mat('white'); h.panel([S.x, -S.knee], [S.x, -y], zA, zA + up, {...wall, openings: [{a: S.knee - d1, b: S.knee - d0, lo: 0, hi: S.head}]});
    const p = [S.side, -inner], q = [S.x, -S.knee], l = Math.hypot(q[0] - p[0], q[1] - p[1]), b = l - w.from, a = b - w.w;
    h.panel(p, q, zA, zA + up, {...wall, openings: [{a, b, lo: w.sill, hi: w.head}]});
    h.at(onWall(p, q, (a + b) / 2, zA + w.sill), () => sash(h, w.w, w.head - w.sill, {frame: .05, depth: .035, set: .004, wood: 'teakTrim'}));
    // Frame of the door, and the leaf turned back against the screen inside.
    h.mat('teakTrim'); h.at(onWall([S.x, -d1], [S.x, -d0], 0, zA), () => mitred(h, -.002, 0, d1 - d0 + .002, S.head, .05, -.015, .045, {b: .005, foot: true}));
    h.at(onWall([S.x - .05, -d0 + .02 - (d1 - d0)], [S.x - .05, -d0 + .02], 0, zA), () => { const W = d1 - d0; h.at(place(W * 1.5 + .04, .02, 0), () => { h.mat('teakTrim'); h.box([-W / 2, .01, .01], [W / 2, .05, S.head - .01], {bevel: .006}); for (const [m, n] of [[.18, .78], [.98, 1.86]]) h.box([-W / 2 + .11, .002, m], [W / 2 - .11, .058, n], {bevel: .01}); }); });
  }));
  s.part({id: 'front/a-stair-casing', name: 'Casing of the forward stairs on A', parent: 'front/a-deck', material: 'white', evidence: 'Stuart and st0261, one plate from two sides; ' + NARA + ' for the stairs in it', status: 'photograph', note: 'Seen are its front, its outer side and the doorway. That it reaches aft to the screen, and that port was alike, is inferred. On B no casing can be made out in the dark.'}, g => both(s, h => {
    const C = STAIR_CASE, x0 = A_SCREEN.x, zA = x => deckZ('A', x), up = deckZ('boat', x0) - .09 - zA(x0), wall = {thickness: .03, inside: 'white', reveal: 'white', step: .5}, r = .06;
    h.mat('white'); h.panel([x0, -C.y], [C.x - r, -C.y], zA(x0), zA(x0) + up, {...wall, openings: [{a: C.door[0] - x0, b: C.door[1] - x0, lo: 0, hi: C.head}], ground: t => zA(x0 + t) - zA(x0)});
    h.curved(range(0, Math.PI / 2, 5).map(t => [C.x - r + r * Math.sin(t), -C.y + r - r * Math.cos(t), zA(C.x)]), up, {thickness: .03, inside: 'white'});
    h.panel([C.x, -C.y + r], [C.x, -y], zA(C.x), zA(C.x) + up, wall);
  }));
  s.part({id: 'front/a-screen', name: 'Promenade windows', parent: 'front/a-deck', material: 'whitePlates', evidence: 'Stuart, window by window', status: 'photograph', note: 'Wound down to starboard, as Stuart shows them (WOUND_DOWN in side.mjs).'}, g => both(s, (h, side) => {
    const end = SWEEPS.aFore.whole, zA = x => deckZ('A', x), zT = x => deckZ('boat', x), list = readings.weather.windows.filter(w => w.x - w.w / 2 > AFT + .1).map(w => ({start: w.x - w.w / 2, end: w.x + w.w / 2, sill: w.sill, height: w.h}));
    // Its head goes .003 into the boat deck. By .03 more it lay in the plane of that deck's edge.
    wallWith(h, 'A', [AFT, -edge], [end, -edge], rise - .007, list, {out: 'whitePlates', inside: 'white', thick: .05, style: {draw: (k, w, tall) => promenadeWindow(k, w, tall, WOUND_DOWN[side < 0 ? 'starboard' : 'port'])}});
    lapA(h, AFT, end, () => edge, zA);
    // The plating ends in a sweep from the head down to the rail, and a plate hangs
    // under the boat deck over the open part.
    swept(h, SWEEPS.aFore, A_FORE.half, x => zA(x) - .1, x => zA(x) + RAIL.top - RAIL.cap, x => zT(x) - .09);
    const line = readings.wing.curve[0][0]; hang(h, end, Math.min(202.52, line), () => edge + .004, x => zT(x) + .005, HANG.boat);
  }));
  bulwark(s, 'front/a-bulwark', 'Bulwark, A deck', 'front/a-deck', 'A', RAIL.top - RAIL.cap, aRim(SWEEPS.aFore.open), {wood: {w: RAIL.wide, t: RAIL.cap, mat: RAIL.wood}, brackets: false}); // frames and stays: trades/deck-a.mjs
  // Front posts, 2.93 m apart in Stuart and 3.3 windows of the bridge in both
  // photographs. The side ones are at the breaks of the plating.
  // The three before the house are tees of the structure's list, flat to the side and .13
  // broad from ahead: st0339, st0261. They were round. So were those beside the forward
  // stairs: st0339 has the port one square, .125 broad, from x 199.14 to 199.27, with no
  // spread head; the two abaft it, and starboard, follow it (inferred).
  posts(s, 'front/a-posts', 'front/a-deck', 'A', 'boat', [], g => {
    g.mat('white'); for (const [x, y] of A_SIDE_POSTS) for (const k of [-1, 1]) g.box([x - .0625, k * y - .0625, deckZ('A', x)], [x + .0625, k * y + .0625, deckZ('boat', x) - .09], {step: .8, bevel: .004});
    const t = FRONT_FRAMING.post.thick;
    for (const {path: [p, q], size: [w, b]} of pieces('stanchion')) { const x = p[0], y = p[1], top = deckZ('boat', x) - .09; g.box([x + w / 2 - t, y - b / 2, p[2]], [x + w / 2, y + b / 2, top], {step: .8}); g.box([x - w / 2, y - t / 2, p[2]], [x + w / 2 - t, y + t / 2, top], {step: .8}); void q; }
  });
  s.part({id: 'front/a-lamps', name: 'Deckhead lamps, A deck', parent: 'front/boat-deck', material: 'white', evidence: 'Fig. 84', status: 'sister', ship: 'Olympic', net: [...FRONT_LAMPS.y.map(([s]) => `el/decks/${s}/front-lamp/lead`), ...rowNet(169, 200)]}, g => {
    // Across the front three, near the wall, and the forward end of the row along each side.
    ceilingLamps(g, [...FRONT_LAMPS.y.map(([, y]) => [FRONT_LAMPS.x, y, deckZ('boat', FRONT_LAMPS.x) - .09, 1.6]), ...aRow(169, 200)]);
  });
}

export function deckLamp(g, x, y, z, power) {
  g.at(place(x, y, z), () => {
    g.mat('iron');
    g.turn([[.0, .17], [.16, .17], [.17, .12], [.145, .03], [.13, .0]].reverse(), 14);
    g.mat('bulkhead');
    g.turn([[0, -.075], [.07, -.062], [.115, -.03], [.128, .004]], 14);
    g.lamp([0, 0, -.12], [1, .72, .42], power, .08);
  });
}

function bridge(s) {
  const {wing} = readings, room = id => readings.boat.rooms.find(r => r.id === id);
  const nav = room('navigation-bridge'), cab = room('starboard-cab'), h = wing.cap, t = .04;
  const zb = x => deckZ('boat', x);
  // The very points of the edge of the deck (boatRing): on others the deck came through the plating in slits.
  const curve = wing.curve.filter((_, i) => i % 5 === 0 || i === wing.curve.length - 1);
  s.part({id: 'front/bridge', name: 'Navigating bridge', parent: 'front/boat-deck', material: 'whitePlates', evidence: NARA + '; st0261; Stuart', status: 'photograph'}, g => {
    g.step = .4;
    // Nine windows across the front.
    const front = openings('boat', 'Y', nav.b, nav.lo, nav.hi).map(o => ({a: o.start - nav.lo, b: o.end - nav.lo, lo: o.sill + FRONT.foot, hi: o.sill + o.height + FRONT.foot})); // over the foot of the plate
    const z = zb(nav.b) - FRONT.foot;
    g.panel([nav.b, nav.lo], [nav.b, nav.hi], z, z + nav.rise + FRONT.foot, {openings: front, thickness: t, inside: 'white', reveal: 'white'});
    for (const c of front) g.at(onWall([nav.b, nav.lo], [nav.b, nav.hi], (c.a + c.b) / 2, z + c.lo), () => sash(g, c.b - c.a, c.hi - c.lo, {frame: .03, depth: .03, set: .008, wood: 'white'}));
    both(s, (k, side) => {
      // Return with one window; open further aft.
      const o = openings('boat', 'X', side * nav.hi, 200, nav.b)[0], p = [200, nav.lo], q = [nav.b, nav.lo];
      const c = [{a: o.start - 200, b: o.end - 200, lo: o.sill, hi: o.sill + o.height}];
      k.mat('white');
      k.panel(p, q, zb(201), zb(201) + nav.rise, {openings: c, thickness: t, inside: 'white', reveal: 'white'});
      k.at(onWall(p, q, (c[0].a + c[0].b) / 2, zb(201) + c[0].lo), () => sash(k, c[0].b - c[0].a, c[0].hi - c[0].lo, {frame: .03, depth: .03, set: .008, wood: 'white'}));
    });
  });
  s.part({id: 'front/wings', name: 'Bridge wing plating', parent: 'front/boat-deck', material: 'whitePlates', evidence: 'Plate III, NARA, st0261 and Stuart as one unbroken line', status: 'photograph',
    note: 'The two ends stand where Stuart and st0386 have them, the sweep between is NARA’s.'}, g => both(s, k => {
    k.step = .4;
    const path = [[wing.curve[0][0], cab.hi], ...curve.map(([x, y]) => [x, -y])];
    // The plate stands .012 outside the edge of the deck, but meets cab and front at its ends.
    const edge = path.filter((p, i) => !i || Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]) > 1e-3), run = edge.map((p, i) => { if (!i || i === edge.length - 1) return p; const [a, b] = [edge[i - 1], edge[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l], e = .012 * Math.sign(n[0] * (p[0] - 190) + n[1] * p[1]); return [p[0] + n[0] * e, p[1] + n[1] * e]; });
    k.mat('whitePlates');
    k.curved(run.map(([x, y]) => [x, y, zb(x)]), h, {thickness: t, inside: 'white', below: FRONT.foot});
    // The lower edge is stiffened by a half-round: st0339 has it full and smooth, no open edge.
    k.mould(range(0, Math.PI, 6).map(a => [-t / 2 + (t / 2 + .006) * Math.cos(a), -(t / 2 + .006) * Math.sin(a)]).reverse(), run.map(([x, y]) => [x, y, zb(x) - FRONT.foot]));
    // Inside: angles, straps, the dark band .15 deep of st0403 and st0404, and the rail over both.
    wings.wing(k, run, h, zb);
  }));
  s.part({id: 'front/cabs', name: 'Wing cabs', parent: 'front/wings', material: 'white', evidence: NARA + '; st0261; st0384; st0386; st0388; st0391; Stuart', status: 'photograph',
    note: 'The windows in the after wall and the whole port cab are mirrored from what the photographs show. Rivets, angles, window frames, header and hatch as in H1633 (Olympic).'}, g => both(s, (k, way) => {
    k.step = .35;
    const {a, b, lo, hi, rise} = cab, {foot, cab: {sill, head: top, side: [s0, s1], lamp: L}} = FRONT, z = zb(199.4), light = {lo: sill + foot, hi: top + foot}, W = hi - lo;
    // The roof is 1.87 broad on the near cab in Stuart and 1.94 on the far one, from the outer
    // corner, which agrees; the wall drops from its inner end in a sweep of about .5. It ended
    // at y 12.96, a figure of the plan, and was 1.55 broad. The sweep stops short of the end of
    // the wall, or its cap has a face of no size (#2456).
    const inner = hi - .60, sweep = .56;
    const glaze = (p, q, c) => k.at(onWall(p, q, (c.a + c.b) / 2, z - foot + c.lo), () => sash(k, c.b - c.a, c.hi - c.lo, {frame: .03, depth: .03, set: .008, wood: 'white'}));
    // Outer side, with the lamp box cut low at its after corner.
    const box = {a: 0, b: L.b, lo: L.lo + foot, hi: L.hi + foot}, side = {a: s0 - a, b: s1 - a, ...light};
    k.mat('whitePlates');
    k.panel([a, lo], [b, lo], z - foot, z + rise, {openings: [box, side], thickness: t, inside: 'white', reveal: 'white'});
    glaze([a, lo], [b, lo], side);
    // Front and after walls: full height under the roof, then swept down.
    for (const [x, fore] of [[b, true], [a, false]]) {
      const head = Array.from({length: 13}, (_, i) => { const u = i / 12; return [inner + sweep * (1 - Math.cos(u * Math.PI / 2)), rise - (rise - h) * (1 - (1 - Math.sin(u * Math.PI / 2)))]; });
      const ring = [[lo, -foot], [hi, -foot], [hi, h], ...[...head].reverse(), [lo, rise]];
      const wa = lo + .625, hole = [[wa, sill, wa + .75, top]];
      if (!fore) hole.push([lo, L.lo, lo + L.deep, L.hi]);
      k.mat('whitePlates');
      k.fill(ring, ([y, v]) => [x, y, z + v], {step: .3, holes: hole, flip: !fore});
      k.mat('white');
      k.fill(ring, ([y, v]) => [x + (fore ? -t : t), y, z + v], {step: .3, holes: hole, flip: fore});
      const p = fore ? [x, lo] : [x, hi], q = fore ? [x, hi] : [x, lo], mid = fore ? .625 + .375 : W - 1;
      glaze(p, q, {a: mid - .375, b: mid + .375, ...light});
      // Bare plate with a flange: no wood runs up the sweep (note 95; H1633, st0386).
      const X = x + (fore ? -t / 2 : t / 2); wings.edge(k, [[X, hi, z + h], ...[...head].reverse().map(([y, v]) => [X, y, z + v])], [1, 0, 0]);
      const u0 = mid - .375, u1 = mid + .375;
      k.at(onWall(p, q, 0, z), () => wings.cabWall(k, W, rise, {a: u0, b: u1, lo: sill, hi: top}, fore ? {laps: [[0, u0 - .062]], head: [0, inner - lo - .05]} : {low: {1: L.hi + .012}, laps: [[u1 + .062, W]], head: [hi - inner + .05, W]})); // .05: the header hangs there
    }
    k.at(onWall([a, lo], [b, lo], 0, z), () => wings.cabWall(k, b - a, rise, {a: side.a, b: side.b, lo: sill, hi: top}, {low: {0: L.hi + .012}}));
    k.at(onWall([a + t, inner - .03], [b - t, inner - .03], 0, z), () => wings.header(k, b - a - 2 * t, rise)); // between the walls, a little behind their bare edge
    // Angle along the deck, round the walls as far as the casing of the side light.
    const casing = {x0: a + L.a, x1: a + L.b, out: lo, deep: L.deep, floor: zb, z, lo: L.lo, hi: L.hi, wall: a + t}, foots = list => list.map(([x, y]) => [x, y, zb(x)]);
    k.mat('white'); wings.along(k, foots([[a, hi], [a, lo + L.deep + .01]])); wings.along(k, foots([[a + L.b + .01, lo], [b, lo], [b, hi]]));
    // Roof over the outer part only.
    k.mat('canvas');
    k.box([a - .07, lo - .06, z + rise], [b + .07, inner + .03, z + rise + .02]);
    k.mat('brownTrim');
    k.mould([[0, -.03], [.02, -.03], [.02, .035], [0, .035]], [[a - .06, inner + .03, z + rise], [a - .06, lo - .05, z + rise], [b + .06, lo - .05, z + rise], [b + .06, inner + .03, z + rise]]);
    k.mat('winePaint');
    k.quad([a, lo, z + rise - .012], [0, inner - lo, 0], [b - a, 0, 0]);
    // Side light in its recess: closed toward the cab, with a hatch (note 92).
    wings.sideLight(k, casing, way);
    // Brackets beneath the overhang. Stuart shows none below the plate that hangs
    // under the boat deck, so they end with it. That there were any is inferred.
    k.mat('white');
    for (const x of [b - .5, a + .4]) k.fill([[-14.33, -foot], [lo, -foot], [lo, -foot - .02], [-14.33, -foot - .06]], ([y, v]) => [x, y, z + v]);
    k.quad([a, lo, z - foot], [0, -14.33 - lo, 0], [b - a, 0, 0]);
  }));
  // Stuart has a small dark thing over both cabs, the rigging plan calls it a Morse lamp. The two
  // sights together, each counted from the corner of its own roof, put it in the middle of the
  // roof's breadth and 1.09 abaft its front edge; .22 broad at the foot, .12 above, its foot .2
  // clear of the roof and its head .45 over it. st0386, four times coarser, has it 4 dots broad
  // and .4 further aft. The cable comes up by the inner end of the roof and crosses it. Stem,
  // bowl and glass are inferred from the outline.
  s.part({id: 'front/morse-lamps', name: 'Morse lamps on the cabs of the wings', parent: 'front/cabs', material: 'store/iron-japanned~2', evidence: 'Stuart (both cabs), st0386; Titanic rigging plan for what it is', status: 'photograph', note: 'Seen as an outline only.', net: ['signal/morse/port', 'signal/morse/starboard']}, g => both(s, k => {
    const x = cab.a + MORSE.x, y = -MORSE.y, h = zb(199.4) + cab.rise + .02;
    const lead = lineOf('signal/morse/starboard').line, up = lead.findIndex((p, i) => i && lead[i - 1][2] < h && p[2] >= h), bore = lead[up];
    k.mat('store/iron-japanned~2'); k.tube([[bore[0], bore[1], h - .06], ...lead.slice(up)], .010, 6); // as the run lies, from just under the roof
    // Where it comes through the roof: a brass gland bolted down over it, and a collar under the ceiling.
    k.at(place(bore[0], bore[1], h), () => {
      k.mat('store/brass-dull'); k.turn([[.042, 0], [.042, .006], [.024, .010], [.021, .030], [.026, .032], [.026, .046], [.018, .052], [.010, .053]], 14);
      for (const t of [0, 1, 2]) k.at(place(.033 * Math.cos(t * 2.0944 + .5), .033 * Math.sin(t * 2.0944 + .5), .006), () => k.turn([[.005, 0], [.005, .004], [0, .005]], 6));
      k.turn([[.010, -.040], [.034, -.040], [.036, -.036], [.036, -.031]], 14);
    });
    k.at(place(x, y, h), () => {
      k.turn([[.06, 0], [.06, .012], [.016, .022], [.016, .19], [.07, .20], [.11, .222], [.11, .248], [.092, .256]], 18);
      k.mat('glass'); k.turn([[.088, .256], [.078, .33], [.062, .395], [.05, .40]], 18);
      k.mat('store/iron-japanned~2'); k.turn([[.06, .398], [.055, .415], [.02, .43], [.012, .45], [0, .452]], 12);
    });
  }));
  // One roof over wheelhouse and bridge, as wide as the bridge all the way aft to the edge
  // of the officers' house, whose height it has (note 10). In Stuart its dark edge runs in
  // one line from the front corner (202.2, z 31.62) aft to x 194.4 to 195.2, z 31.36, and
  // NARA's profile draws one level line. There were three roofs at three heights. Its edge
  // is that of the officers' house, which st0403 shows from near by running on into it: a
  // flat pale band with a black line under it. The under side is pale too: in Stuart it is
  // lighter than the wall it shades.
  s.part({id: 'front/bridge-roof', name: 'Roof of the bridge and the wheelhouse', parent: 'front/bridge', material: 'canvas', evidence: 'Stuart, st0261; ' + NARA + ', profile: one roof', status: 'photograph'}, g => {
    const e = EAVE.out, H = nav.hi + e, a = QUARTERS.x1 + e, b = nav.b + .25 - EAVE.lip, z = x => zb(x) + nav.rise, ring = [[a, -H], [b, -H], [b, H], [a, H]], path = ring.map(([x, y]) => [x, y, z(x)]);
    const up = d => ([x, y]) => [x, y, z(x) + d], o = {step: .6, uv: p => p};
    g.mat('canvas'); sheet(g, ring, {...o, lift: up(.06)});
    g.mat('white'); sheet(g, ring, {...o, lift: up(0), flip: true, normal: () => [0, 0, -1]});
    const {band, line} = eaveEdge(); g.mould(band, path); g.mat('store/black-paint'); g.mould(line, path);
  });
  s.part({id: 'front/screens', name: 'Windbreaks behind the wings', parent: 'front/boat-deck', material: 'white', evidence: NARA, status: 'measured'}, g => both(s, k => {
    // NARA draws it in one line with the after wall of the cab. Boards, and a rail that meets the cab
    // where its sweep ends: H1633. It was a bare plate 1.06 high, which no picture gives.
    const x = cab.a + t / 2; wings.windbreak(k, [[x, cab.hi + .004], [x, -6.79], [x - 1.28, -6.79]], h, zb);
  }));
  if (!NEW) s.part({id: 'front/bridge-gear', name: 'Wheels, telegraphs and binnacles', parent: 'front/bridge', material: 'brass', evidence: NARA + ' symbols; shapes inferred', status: 'inferred'}, g => {
    const half = nav.hi, z = zb(201);
    for (const [r, x] of [[400, .665], [438, .826], [483, .826], [595, .826], [631, .826]]) telegraph(g, nav.b - x, half * (513 - r) / (r < 513 ? 131 : 139), z);
    for (const x of [nav.b - .82, 197.0]) binnacle(g, x, 0, zb(x));
    for (const x of [nav.b - 1.742, 196.26]) wheel(g, x, 0, zb(x));
  });
}

export function flatRoof(g, [x0, y0, x1, y1], z, t = .06) {
  g.mat('canvas');
  g.quad([x0, y0, z + t], [x1 - x0, 0, 0], [0, y1 - y0, 0], {step: .6});
  g.mat('winePaint');
  g.quad([x0, y0, z], [0, y1 - y0, 0], [x1 - x0, 0, 0], {step: .6});
  g.mat('white');
  const ring = [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
  g.mould([[0, 0], [.012, 0], [.012, t - .025], [0, t - .025]], ring, {closed: true});
  g.mat('brownTrim');
  g.mould([[0, t - .03], [.022, t - .03], [.026, t], [.012, t + .012], [-.03, t + .012]], ring, {closed: true});
}

export function telegraph(g, x, y, z) {
  g.at(place(x, y, z), () => {
    g.mat('brass');
    g.turn([[0, 0], [.15, 0], [.15, .03], [.075, .07], [.055, .16], [.05, .7], [.07, .78], [.05, .84]], 14);
    g.at(place(0, 0, .98), () => {
      const N = 20, ring = (r, o) => Array.from({length: N}, (_, j) => { const t = j / N * 6.283185; return [o, r * Math.cos(t), r * Math.sin(t)]; });
      g.loft([ring(.001, -.07), ring(.15, -.07), ring(.17, -.05), ring(.17, .05), ring(.15, .07), ring(.001, .07)], {closeU: true, creaseRow: [1, 2, 3, 4]});
      g.mat('china');
      for (const o of [-.0705, .0705]) g.loft([ring(.001, o), ring(.13, o)], {closeU: true, flip: o > 0});
      g.mat('black');
      for (const o of [-.072, .072]) for (let i = 0; i < 9; i++) { const t = i * .4 - .06; g.tube([[o, .07 * Math.cos(t), .07 * Math.sin(t)], [o, .125 * Math.cos(t), .125 * Math.sin(t)]], .0025, 4); }
      g.mat('brass');
      g.tube([[0, .19, -.05], [0, .19, .24]], .012, 6);
      g.tube([[0, -.19, -.05], [0, -.19, .24]], .012, 6);
    });
  });
}
export function binnacle(g, x, y, z) {
  g.at(place(x, y, z), () => {
    g.mat('mahogany');
    g.turn([[0, 0], [.27, 0], [.27, .06], [.19, .1], [.17, .85], [.21, .92], [.21, .96]], 8, {crease: 20});
    g.mat('brass');
    g.turn([[.2, .96], [.215, 1.0], [.2, 1.12], [.13, 1.26], [.05, 1.32], [.03, 1.4], [0, 1.42]], 18);
    g.mat('iron');
    for (const k of [-1, 1]) g.at(place(0, k * .3, .92), () => g.turn([[0, -.1], [.06, -.08], [.1, 0], [.06, .08], [0, .1]], 12));
  });
}
export function wheel(g, x, y, z) {
  g.at(place(x, y, z + 1.02), () => {
    g.mat('mahogany');
    const at = (r, t, o = 0) => [o, r * Math.cos(t), r * Math.sin(t)];
    g.tube(Array.from({length: 33}, (_, i) => at(.5, i / 32 * 6.283185)), .03, 8);
    for (let i = 0; i < 8; i++) g.tube([at(.08, i * .7854), at(.35, i * .7854), at(.55, i * .7854), at(.68, i * .7854)], t => t > .7 ? .019 : .014, 7);
    g.mat('brass');
    g.tube([[-.05, 0, 0], [.05, 0, 0]], .09, 14, {caps: true});
    g.mat('iron');
    g.box([.05, -.09, -1.02], [.3, .09, .14], {bevel: .02});
  });
}

const QUARTERS = {y: 6.79, x0: 165.959, x1: 194.931, rise: 2.476};
function quarters(s) {
  const {y, x0, x1, rise} = QUARTERS, r = CORNER, top = readings.boat.rooms.find(r => r.id === 'boat-wheelhouse').rise;
  s.part({id: 'front/quarters', name: 'Officers’ quarters', parent: 'front/boat-deck', material: 'white', evidence: NARA + '; British report p. 16 for the wireless rooms', status: 'measured'}, g => {
    g.step = .45;
    const style = {window: {frame: .045, architrave: .03, wood: 'teakTrim', transom: 0}, door: {wood: 'teakTrim', light: true}};
    both(s, (k, side) => {
      wallWith(k, 'boat', [x0, -y], [x1 - r, -y], rise, openings('boat', 'X', side * y, x0, x1), {style});
      rounded(k, 'boat', x1, y, rise);
      k.mat('white');
      k.panel([x1, r - y], [x1, -3.033], deckZ('boat', x1), deckZ('boat', x1) + rise, {thickness: .07, inside: 'room'});
      wallWith(k, 'boat', [x1, -3.033], [198.079, -3.033], top, openings('boat', 'X', side * 3.033, x1 - .6, 198.079).filter(o => o.start > x1), {style});
    });
    wallWith(g, 'boat', [198.079, -3.033], [198.079, 3.033], top, openings('boat', 'Y', 198.079, -3.033, 3.033), {style});
  });
  s.part({id: 'front/quarters-partitions', name: 'Partitions between the cabins', parent: 'front/quarters', material: 'room', evidence: NARA, status: 'measured'}, g => {
    g.step = .8;
    // Join the short lengths of the readings into whole walls.
    const lines = new Map();
    for (const w of readings.boat.walls) {
      if (Math.min(w.p[0], w.q[0]) < x0 - .05 || Math.max(w.p[0], w.q[0]) > 194 || Math.max(Math.abs(w.p[1]), Math.abs(w.q[1])) > y + .01) continue;
      const i = Math.abs(w.p[0] - w.q[0]) > .01 ? 0 : 1, k = w.p[1 - i];
      if (i === 0 && Math.abs(Math.abs(k) - y) < .02) continue;
      const key = i + '/' + k.toFixed(2);
      if (!lines.has(key)) lines.set(key, []);
      lines.get(key).push({a: Math.min(w.p[i], w.q[i]), b: Math.max(w.p[i], w.q[i]), o: w.opening, i, k});
    }
    for (const list of lines.values()) {
      list.sort((p, q) => p.a - q.a);
      const runs = [];
      for (const w of list) {
        const last = runs.at(-1);
        if (last && w.a - last.b < .02) { last.b = Math.max(last.b, w.b); if (w.o) last.o.push(w.o); } else runs.push({a: w.a, b: w.b, i: w.i, k: w.k, o: w.o ? [w.o] : []});
      }
      for (const r of runs) {
        const at = t => r.i ? [r.k, t] : [t, r.k];
        wallWith(g, 'boat', at(r.a), at(r.b), rise, [...new Map(r.o.map(o => [o.start, o])).values()].filter(o => o.start > r.a - .01 && o.end < r.b + .01), {thick: .045, out: 'room', style: {door: {wood: 'mahogany'}}, skipFit: o => r.i === 1 && Math.abs(r.k - x0) < .05 && Math.max(Math.abs(o.start), Math.abs(o.end)) < 8.38}); // that is the fore wall of the entrance hall, which hangs its own doors (#2589)
      }
    }
  });
  s.part({id: 'front/entrance-house', name: 'Forward first-class entrance, outside', parent: 'front/boat-deck', material: 'white', evidence: NARA, status: 'measured'}, g => both(s, (k, side) => {
    const Y = 8.382, a = 155.571;
    // The after end, open to the deck on the port side; to starboard stands the
    // gymnasium. The hall hangs the door in it.
    if (side < 0) wallWith(k, 'boat', [a - .02, Y + .02], [a - .02, 3.033], ENTRANCE, openings('boat', 'Y', a, 3.033, Y), {thick: .02, skipFit: () => true});
    // The plating stands a little outside the line of the plan, where the
    // panelling of the hall has its back; else ends of mouldings show through.
    // It is thin, with its windows in it: the hall has its own lining .06 inside
    // that line and its own arched windows, and nothing white may stand before them.
    const O = Y + .02;
    archedWall(k, [a, -O], [x0, -O], ENTRANCE, openings('boat', 'X', side * Y, a, x0));
    k.mat('white');
    k.panel([x0, -O], [x0, -y], deckZ('boat', x0), deckZ('boat', x0) + ENTRANCE, {thickness: .03, inside: 'room'});
    // It stands higher than the officers' house: see ENTRANCE in plan.mjs.
    k.panel([x0 + .07, -y - .25], [x0 + .07, 0], deckZ('boat', x0) + rise + .05, deckZ('boat', x0) + ENTRANCE, {});
  }));
}

// Section of the eave of st0403 about the edge of the roof: EAVE in side.mjs.
const eaveEdge = () => { const {lip, lo, hi} = EAVE; return {band: [[-.038, lo + .004], [-.034, lo], [lip - .005, lo], [lip, lo + .005], [lip, hi - .012], [lip - .008, hi], [-.10, .063]], line: [[-.036, lo - .010], [.012, lo - .010], [.012, lo + .001]]}; };

// Canvas roof of a deck house with its painted underside and its eave, over any
// outline, open over `hole`. z(x) is the ceiling.
function house(g, ring, z, hole, eave, box, flat = false) {
  // `box`: foot of the skylight round the opening. The sheet is parted there: one
  // triangle under its wall would carry the lamps' light out on the dark roof.
  // Where a higher room stands in the roof, `eave` is the open line of its edge.
  const up = d => ([x, v]) => [x, v, z(x) + d], holes = hole ? [hole] : [], path = (eave ?? ring).map(up(0)), closed = !eave;
  for (const [r, h] of box ? [[ring, [box]], [box, holes]] : [[ring, holes]]) {
    g.mat('canvas'); sheet(g, r, {lift: up(.06), holes: h, step: .6, uv: p => p});
    g.mat('winePaint'); sheet(g, r, {lift: up(0), holes: h, step: .6, uv: p => p, flip: true, normal: () => [0, 0, -1]});
  }
  g.mat('white');
  // The edge of the opening, seen from under the glass.
  if (hole) g.loft([0, .06].map(d => hole.map(up(d))), {closeU: true, both: true});
  // Along the officers' house a tall flat band whose upper edge the canvas comes down to
  // (EAVE, st0403); the hollow under it is trades/deck-walls.mjs. Over the entrance the
  // older low round edge, which no photograph shows from near by.
  if (flat) g.mould(eaveEdge().band, path, {closed});
  else g.mould([[-.03, -.003], [.018, -.008], [.032, .004], [.036, .040], [.034, .078], [.024, .102], [.004, .113], [-.028, .112], [-.036, .058]], path, {closed});
}

function roof(s) {
  const rise = 2.476, z = deckZ('boat', 180) + rise, e = EAVE.out, x0 = 165.959, x1 = 194.931, y = 6.79;
  const base = x => deckZ('boat', x) + rise;
  s.part({id: 'front/quarters-roof', name: 'Roof of the officers’ quarters', parent: 'front/quarters', material: 'canvas', evidence: NARA + '; eave from st0403', status: 'photograph'}, g => {
    g.step = .6;
    // It ends against the wall of the first-class entrance, which is higher.
    // It covers the after end of the wheelhouse too: from its fore edge the roof of the
    // wheelhouse and bridge runs on at the same height (front/bridge-roof).
    const [a, b, W] = [x0 + .07, x1 + e, FRONT.bridge.half + e];
    house(g, [[a, -y - e], [b, -y - e], [b, y + e], [a, y + e]], base, opening(1), [[b, W], [b, y + e], [a, y + e], [a, -y - e], [b, -y - e], [b, -W]], undefined, true);
  });
  s.part({id: 'front/entrance-roof', name: 'Roof of the forward first-class entrance', parent: 'front/entrance-house', material: 'canvas', evidence: NARA + ', profile: 2.67 to 2.75 over the boat deck, against 2.50 to 2.53 for the officers’ quarters', status: 'measured'}, g => {
    g.step = .6;
    // Open over the dome of the grand staircase. Its cover is in upper.mjs.
    const dome = oval(DOME.x, DOME.rx + .07, DOME.ry + .07, FORE_BAYS * BAY_STEPS);
    // Aft of it to starboard stands the gymnasium, which is higher: there the
    // roof, with its eave .026 wide, ends against that wall and not in it.
    const aft = 155.571 + .047 + .028;
    house(g, [[aft, -8.382 - .12], [x0 + .12, -8.382 - .12], [x0 + .12, 8.382 + .12], [155.5, 8.382 + .12], [155.5, -3.0], [aft, -3.0]], x => deckZ('boat', x) + ENTRANCE, dome, undefined,
      // Middle of the plates of upper/grand-dome-light, two skins .04 apart.
      [[157.49, -3.13], [165.58, -3.13], [165.58, 3.13], [157.49, 3.13]]);
    // The wall of the gymnasium over this roof. The panelling of the hall stood up there before (#2065).
    const gym = plan.houses.boat.roofs.find(r => r.id === 'gymnasium'), zg = deckZ('boat', gym.b);
    g.mat('white'); g.panel([gym.b + .05, gym.lo - .05], [gym.b + .05, gym.hi + .05], zg + ENTRANCE - .02, zg + gym.rise + .02, {thickness: .03, inside: 'white'});
  });
  // Rail, trunks, fans, gratings and small skylights are in topside.mjs.
  frontRoof(s);
  void z;
}

// A plain clinker hull about its own middle, keel at z = 0: only the collapsibles
// A to D still use it. The wooden boats and their davits are in boats.mjs.
export function lifeboat(g, L, B, D, {canvasOn = true} = {}) {
  const st = range(-1, 1, 36), strakes = 9;
  const shape = (u, t) => {
    const full = Math.pow(Math.max(0, 1 - Math.abs(u) ** 2.6), .62), sheer = D * .34 * u * u, keel = D * .20 * Math.abs(u) ** 6;
    const w = B / 2 * full * Math.pow(Math.sin(Math.min(1, t * 1.02 + .02) * Math.PI / 2), .62 + .5 * Math.abs(u) ** 2);
    return [u * L / 2 * (1 - .035 * (1 - t) * Math.abs(u) ** 6), w, keel + (D + sheer - keel) * Math.pow(t, 1.25)];
  };
  g.mat('boatWhite');
  for (const k of [-1, 1]) for (let i = 0; i < strakes; i++) {
    const a = i / strakes, b = (i + 1) / strakes, lap = .011;
    const row = (t, o) => st.map(u => { const p = shape(u, t); return [p[0], k * (p[1] + o * (1 - u ** 8)), p[2]]; });
    g.loft([row(a, lap), row((a + b) / 2, lap * .6), row(b, 0)], {flip: k > 0});
    if (i) g.loft([row(a, 0), row(a, lap)], {flip: k > 0});
  }
  g.mat('teakTrim');
  for (const k of [-1, 1]) g.tube(st.map(u => { const p = shape(u, 1); return [p[0], k * (p[1] + .015), p[2] - .03]; }), .035, 6);
  g.tube(st.map(u => { const p = shape(u, 0); return [p[0], 0, p[2] - .03]; }), .035, 6);
  if (canvasOn) {
    // Cover over a ridge, a little slack between the ties.
    g.mat('canvas');
    const rows = range(-1, 1, 12).map(v => st.map(u => {
      const p = shape(u, 1), ridge = D * (.30 * (1 - .4 * u * u));
      return [p[0], v * (p[1] + .06), p[2] + ridge * (1 - Math.abs(v) ** 1.25) - .02 * Math.cos(u * 24) * (1 - Math.abs(v)) + .02];
    }));
    g.loft(rows);
    for (const k of [-1, 1]) g.loft([1, 0].map(t => st.map(u => { const p = shape(u, 1); return [p[0], k * (p[1] + .06 + .02 * t), p[2] + .02 - t * (.13 + .012 * Math.cos(u * 34))]; })), {flip: k > 0});
  }
}


function boats(s) {
  hangBoats(s, readings.boats.filter(b => b.x >= AFT + 3), 'front/', 'front/boat-deck');
  frontRail(s);
}

function foreDeck(s) {
  const wz = x => deckZ('C', 205) + (x - 205) * .027;
  foremast(s);
  if (whole) return;
  s.part({id: 'front/hatch', name: 'No. 3 and No. 2 hatches', parent: 'front/well-deck', material: 'white', evidence: NARA + ' for place; coaming inferred', status: 'inferred'}, g => {
    for (const [a, b, w] of [[207.6, 212.2, 2.9], [215.6, 219.2, 2.6]]) {
      g.mat('white');
      g.box([a, -w, wz(a)], [b, w, wz(b) + .75], {bevel: .03});
      g.mat('canvas');
      g.box([a - .03, -w - .03, wz(b) + .6], [b + .03, w + .03, wz(b) + .83], {bevel: .04});
    }
  });
  s.part({id: 'front/cranes', name: 'Forward electric cranes', parent: 'front/well-deck', material: 'white', evidence: 'Stuart; Fig. 129', status: 'sister', ship: 'Olympic', note: 'The pillars and jibs are simplified.'}, g => both(s, k => {
    const x = 206.9, y = -6.6, z = wz(x);
    k.at(place(x, y, z), () => {
      k.turn([[0, 0], [.62, 0], [.62, .12], [.42, .2], [.38, 1.3], [.46, 1.36]], 18);
      k.box([-.5, -.42, 1.36], [.62, .42, 2.5], {bevel: .06});
      const seat = Array.from({length: 13}, (_, i) => { const t = i / 12 * Math.PI; return [.36 * Math.cos(t), 3.7 + .36 * Math.sin(t)]; });
      const ring = [[-.36, 2.5], [.36, 2.5], ...seat];
      for (const e of [-.3, .3]) k.fill(ring, ([u, v]) => [e, u, v], {step: .4, flip: e < 0});
      k.loft([-.3, .3].map(e => [...seat, [-.36, 2.5]].map(([u, v]) => [e, u, v])), {flip: false});
    });
    // Jib topped up across the front (Stuart).
    // Both heads read separately from Stuart fall on mirrored points within .25 m.
    const foot = [x + .25, y + .3, z + 2.6], head = [209.05, 1.72, 29.9];
    k.mat('white');
    // Lattice girder of four angles, deepest a third of the way out.
    const J = [0, 1, 2].map(i => head[i] - foot[i]), jl = Math.hypot(...J), dir = J.map(v => v / jl), wide = [dir[1], -dir[0], 0].map(v => v / Math.hypot(dir[0], dir[1]));
    const deep = [wide[1] * dir[2], -wide[0] * dir[2], wide[0] * dir[1] - wide[1] * dir[0]];
    const at = (t, a, b) => { const w = .07 + .15 * Math.sin(Math.min(1, t * 1.5 + .1) * Math.PI / 2) * (1 - .7 * t); return [0, 1, 2].map(i => foot[i] + J[i] * t + wide[i] * a * w + deep[i] * b * w); };
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.tube(range(0, 1, 6).map(t => at(t, a, b)), .035, 5);
    for (let n = 0; n < 15; n++) for (const [p, q] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) k.tube([at(n / 15, ...p), at((n + 1) / 15, ...q)], .014, 4);
    line(k, head, [x, y, z + 4.1], .012);
    line(k, head, [head[0], head[1], head[2] - 2.1], .01);
    k.mat('iron');
    k.box([head[0] - .1, head[1] - .1, head[2] - 2.5], [head[0] + .1, head[1] + .1, head[2] - 2.1], {bevel: .04});
  }));
}
