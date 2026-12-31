// The switchboard gallery on the orlop, over the two forward sets: the feeder board of 25
// panels, the control pillars of the four dynamos, the stand of voltmeters, the bars behind
// the board and every cable of the gallery in its clamps.
//
// H1535 (Olympic) for what is seen from the aisle, Fig. 122 for the places. Figures and
// readings: ship/switchboard.mjs. Courses of the cables: crew/runs/electrical.json, laid by
// crew/tools/switchboard-runs.mjs; none is typed here.
import {deckZ} from '../plan.mjs';
import {take} from '../claims.mjs';
import {entryOf, lineOf, listOf, named} from '../networks.mjs';
import {BOARD, DYNAMO, EMERGENCY, FLOOR, PANELS, PILLARS, RESERVE, STAND, TIMES, panelY, total, volts, ways} from '../switchboard.mjs';
import {WIDE, MOST} from '../props/feeder-panel.mjs';
import {FULL as AMPERES, REACH} from '../props/dynamo-pillar.mjs';
import {FULL as VOLTS} from '../props/voltmeter-pillar.mjs';
import {reads} from '../props/_switch-kit.mjs';
import {mix} from '../core.mjs';

const TEXT = 'The Shipbuilder 1911, p0301 to p0304', PHOTO = 'H1535 (Olympic)', R = .0179, PI = Math.PI, z = v => FLOOR + v;
const CUP = 'store/copper-dull', IRON = 'store/iron-japanned', WHITE = 'store/enamelled-iron', CHINA = 'store/porcelain', RUBBER = 'store/rubber-black', STEEL = 'store/steel-forged';
// The cables of the gallery are in the list only once its maker has had his turn there.
export const laid = () => listOf('electrical').has('el/board/foot-p');
const FEEDS = /^el\/board\/cable\//, BELOW = /^el\/pillar\/cable\//, UP = /^el\/dynamo\/cable\//;

export function before() { if (laid()) take('switchboard', 'cabins/orlop/orlop-switchboard#things'); }

export const views = {
  // The place of the camera of H1535: its joint 0 is our fifth from the port end.
  'switchboard-h1535': {name: 'Switchboard gallery, looking to starboard (H1535)', group: 'Machinery and holds', eye: [BOARD.face - 1.619, panelY(PANELS) + WIDE / 2 - 4 * WIDE + 1.504, z(1.529)], target: [BOARD.face - 1.619 + 3.2153, panelY(PANELS) + WIDE / 2 - 4 * WIDE + 1.504 - 9.469, z(1.508)], fov: 54.6},
  'switchboard-pillars': {name: 'Control pillars of the dynamos', group: 'Machinery and holds', eye: [63.35, -.35, z(1.62)], target: [61.6, 2.2, z(1.0)], fov: 70},
  'switchboard-emergency': {name: 'Switchboard of the emergency sets', group: 'Machinery and holds', eye: [73.35, .75, EMERGENCY.z + 1.6], target: [75.5, -.05, EMERGENCY.z + 1.1], fov: 62},
  'switchboard-starboard': {name: 'Switchboard gallery, from the starboard end', group: 'Machinery and holds', eye: [62.75, -6.9, z(1.62)], target: [63.5, .5, z(1.45)], fov: 66},
};

// What the needles of a panel do in the night, and the pose of one that serves nothing.
function panel(m, on) {
  const have = on.filter(w => w.panel === m), night = [], idle = ['a', 'b'].filter(k => !have.some(w => w.way === k));
  if (idle.length === 2) return {with: {change: m % 3 === 0}, pose: {main: 1, /* the driver: cut-out-a */'cut-out-b': 1, 'amps-a': 0, 'amps-b': 0}};
  for (const k of idle) night.push({t: -600, drive: k === 'a' ? 'main' : 'cut-out-b', to: 80}, {t: -590, drive: `amps-${k}`, to: -45});
  have.forEach((w, i) => TIMES.forEach(t => night.push({t: t + i * 1.2, drive: `amps-${w.way}`, to: reads(w.amps(t), MOST)})));
  return {with: {change: m % 3 === 0}, night};
}

// Where the feeders cross a plane, in groups of those that lie side by side.
function crossing(ids, axis, at, between = [-1e9, 1e9]) {
  const o = 1 - axis, hits = [];
  for (const id of ids) { const {line} = lineOf(id); for (let i = 1; i < line.length; i++) { const p = line[i - 1], q = line[i]; if ((p[axis] - at) * (q[axis] - at) >= 0 && p[axis] !== at) continue; const t = (at - p[axis]) / (q[axis] - p[axis] || 1); hits.push([mix(p[o], q[o], t), mix(p[2], q[2], t)]); } }
  hits.sort((a, b) => a[0] - b[0]); const groups = [];
  for (const h of hits) { if (h[0] < between[0] || h[0] > between[1]) continue; const g = groups.at(-1); if (g && h[0] - g.at(-1)[0] < .075) g.push(h); else groups.push([h]); }
  return groups;
}
// A clamp: a white block under the iron `top`, two flats with the cables between, a bolt at each end.
function clamp(g, axis, at, group, top) {
  const lo = group[0][0] - .040, hi = group.at(-1)[0] + .040, high = Math.max(...group.map(h => h[1])) + R, low = Math.min(...group.map(h => h[1])) - R;
  const box = (a, b, z0, z1, half) => axis ? g.box([a, at - half, z0], [b, at + half, z1]) : g.box([at - half, a, z0], [at + half, b, z1]);
  g.mat(IRON); box(lo, hi, high, high + .006, .015); box(lo, hi, low - .006, low, .015);
  g.mat(WHITE); if (top - high > .008) box((lo + hi) / 2 - .030, (lo + hi) / 2 + .030, high + .006, top, .022);
  g.mat(STEEL); for (const v of [lo + .012, hi - .012]) { const p = axis ? [v, at] : [at, v]; g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [...p, low - .016], flip: false}, () => g.turn([[.0003, 0], [.009, 0], [.009, .010], [.0045, .010], [.0045, high - low + .024], [.0003, high - low + .024]], 6)); }
}
const lug = (g, p, up, r) => { g.mat(CUP); g.at({X: [1, 0, 0], Y: [0, up, 0], Z: [0, 0, up], o: p, flip: false}, () => g.turn([[r + .0005, -.045], [r + .0025, -.045], [r + .0025, 0], [.0003, 0]], 10)); };

export function switchboard(s) {
  if (!laid()) return;
  const part = (key, name, material, evidence, status, note, draw, net) => s.part({id: `switchboard-${key}`, name, parent: 'machinery', region: 'machinery', material, evidence, status, note, ...net?.length && {net}, ...status === 'sister' && {ship: 'Olympic'}}, draw);
  const feeds = named('electrical', FEEDS), outs = feeds.filter(id => id.endsWith('-out')), backs = feeds.filter(id => id.endsWith('-back')), below = named('electrical', BELOW), up = named('electrical', UP), on = ways();
  const deck = x => deckZ('G', x) - .012, end = [panelY(1) - WIDE / 2, panelY(PANELS) + WIDE / 2];

  part('board', 'Feeder switchboard, 25 panels', 'store/slate-black', `${PHOTO}; ${TEXT}, Figs. 122 and 126`, 'sister', 'Dorman & Smith, Salford. 48 of the 50 ways were used. Which way serves which box is inferred, and so is the current of each: a share of the lamps, fans and heaters behind it, falling with the pressure in the night. A way without a circuit in our list stands open.', g => {
    for (let m = 1; m <= PANELS; m++) g.put('prop/feeder-panel', BOARD.face, panelY(m), FLOOR, PI, panel(m, on));
  }, ['el/board']);

  part('pillars', 'Control pillars of the four dynamos', 'store/iron-scale', `${PHOTO}; ${TEXT}, Figs. 122 and 125`, 'sister', 'They stand in pairs with the voltmeters between them. That three sets ran and shared the load evenly, and that No. 4 stood by, is inferred.', g => {
    for (const [n, {x, y}] of Object.entries(PILLARS)) {
      const d = DYNAMO[n], share = t => total(t) / 3, how = d === RESERVE ? {pose: {main: 1, /* the lever of the positive pole */ negative: 1, breaker: 1, equaliser: 1, 'equaliser-b': 1, amps: 0}} : {night: TIMES.map(t => ({t: t + d * .5, drive: 'amps', to: mix(-55, 55, Math.min(1.02, share(t) / AMPERES))}))};
      const foot = lineOf(`el/dynamo/cable/${d}-out-a`).line.at(-1); // where its leads come up decides how the foot of the pillar is made
      g.put('prop/dynamo-pillar', x, y, FLOOR, 0, {with: {reach: REACH, head: +(deck(x) - FLOOR).toFixed(3), out: Math.sign(foot[1] - y), from: foot[0] - x < -.2 ? 'aft' : 'fore'}, ...how, net: `el/pillar-${n}`});
    }
    // Volts of the two bars, and of two dynamos by the plugs.
    g.put('prop/voltmeter-pillar', STAND.x, STAND.y, FLOOR, 0, {night: ['light', 'power', 'dynamo-a', 'dynamo-b'].flatMap((drive, i) => TIMES.map(t => ({t: t + i * .3, drive, to: mix(-42, 42, Math.max(-.03, (volts(t) * 100 - 60) / (VOLTS - 60)))})))});
  });

  part('bars', 'Bars behind the feeder board', CUP, `${TEXT}: bars for light and for power that may be joined, returns carried back to the board; Fig. 122 for their height`, 'sister', 'Sections and supports are inferred, and the bar of the returns with its place. Pillars 1 and 2 on the bar for light, 3 and 4 on that for power: inferred. The two are joined by the level links on the face of every third panel.', g => {
    const [lx, lz] = BOARD.light, [px, pz] = BOARD.power, [rx, rz] = BOARD.ret, [y0, y1] = end, flatBar = (x, h, a = y0 + .03, b = y1 - .03) => g.box([x - .006, a, z(h) - .05], [x + .006, b, z(h) + .05]);
    g.mat(CUP); for (const k of [0, .018]) { flatBar(lx + k, lz); flatBar(px + k, pz); } g.box([rx - BOARD.ret[2], y0 + .03, z(rz) - .012], [rx + BOARD.ret[2], y1 - .03, z(rz)]);
    // Irons that carry them, each bar in china.
    for (let m = 2; m <= PANELS; m += 4) { const y = panelY(m) - WIDE / 2 + .02;
      g.mat(IRON); g.box([64.12, y - .025, FLOOR], [64.128, y + .025, z(1.12)]); g.box([64.10, y - .04, FLOOR], [64.20, y + .04, z(.010)]);
      for (const [x, h] of [[lx, lz], [px, pz]]) { g.mat(IRON); g.box([BOARD.face + .09, y - .02, z(h) + .088], [64.12, y + .02, z(h) + .096]); g.mat(CHINA); g.box([x - .020, y - .025, z(h) + .050], [x + .038, y + .025, z(h) + .088]); }
      g.mat(CHINA); for (const x of [rx - .05, rx + .05]) g.box([x - .025, y - .025, FLOOR], [x + .025, y + .025, z(rz) - .012]); }
    // From the lugs of the dynamos: a plate, and a strap to its bar.
    g.mat(CUP); const [r0, r1] = BOARD.rise;
    for (const [n, {y}] of Object.entries(PILLARS)) {
      g.box([r0 - .022, y - .095, z(.46)], [r1 + .024, y + .022, z(.472)]);
      if (n < 3) { g.box([r0 - .022, y - .06, z(.472)], [r0 - .010, y + .02, z(lz) - .062]); g.box([r0 - .022, y - .06, z(lz) - .062], [lx + .024, y + .02, z(lz) - .050]); } else g.box([px - .006, y - .06, z(.472)], [px + .024, y + .02, z(pz) - .050]);
      g.box([r0 - .022, y - .022, z(.225)], [rx + .06, y + .095, z(rz) - .012]);
    }
  }, ['el/board']);

  part('cables', 'Cables of the switchboard gallery', RUBBER, `${PHOTO}; ${TEXT}`, 'inferred', 'One lead from the head of each way, in clamps on white blocks over the aisle, as in the photograph. On Olympic a bundle turns aft over the pillars; ours go to the two trunkways, which our plans have forward of the board.', g => {
    g.mat(RUBBER); for (const id of [...outs, ...backs]) g.tube(lineOf(id).line, R, 8, {caps: true});
    for (const id of below) g.tube(lineOf(id).line, .0285, 8, {caps: true});
    // What comes up from the dynamos, over the under side of the deck; below it the engine room draws it.
    for (const id of up) { const p = lineOf(id).line.at(-1); g.mat(RUBBER); g.tube([[p[0], p[1], FLOOR - .02], p], .0285, 8); g.mat(STEEL); g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [p[0], p[1], FLOOR - .03], flip: false}, () => g.turn([[.0287, 0], [.0318, 0], [.0318, .055], [.0287, .055]], 12)); }
    for (const id of below) for (const e of [0, -1]) { const p = lineOf(id).line.at(e); if (e) lug(g, p, 1, .0285); const q = [p[0], p[1], FLOOR - .03]; g.mat(STEEL); g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: q, flip: false}, () => g.turn([[.0287, 0], [.0318, 0], [.0318, .055], [.0287, .055]], 12)); }
    for (const id of backs) { const p = lineOf(id).line[0]; g.mat(CUP); g.box([p[0] - .02, p[1] - .02, z(BOARD.ret[1])], [p[0] + .02, p[1] + .02, z(BOARD.ret[1]) + .006]); g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [p[0], p[1], z(BOARD.ret[1])], flip: false}, () => g.turn([[.012, 0], [.012, .030], [R + .003, .036], [R + .003, .085], [R + .0004, .085]], 10)); }
  }, [...feeds, ...below, ...up]);

  // White irons across under the beams, and the clamps on them. H1535.
  part('clamps', 'Clamps and irons over the aisle', IRON, PHOTO, 'sister', 'Two flats bolted over the cables, on white blocks under white irons. Spacing by the panels; the irons under the trays below the deck are inferred.', g => {
    const under = 2.171, low = 2.112; // over the leads on the board; and in the bay of the lanes, from the beam at 62.18 to that at 63.09
    for (let m = 2; m < PANELS; m += 2) { const y = panelY(m), groups = crossing(outs, 1, y, [62.2, 63.06]); if (!groups.length) continue; g.mat(WHITE); g.box([62.224, y - .022, z(low) - .008], [63.049, y + .022, z(low)]); for (const q of groups) clamp(g, 1, y, q, z(low) - .008); }
    // Along the board: an iron over the leads, a clamp to each.
    g.mat(WHITE); g.box([63.49, end[0], z(under) - .008], [63.53, end[1], z(under)]); for (const q of crossing(outs, 0, 63.51)) clamp(g, 0, 63.51, q, z(under) - .008);
    // Under the gallery: a flat under each tray of leads, hung from the beams.
    for (const {x, y} of Object.values(PILLARS)) for (const X of [x + .75, x + 1.45]) { const deckAt = z(-.014); g.mat(IRON); g.box([X - .02, y - .125, z(-.519)], [X + .02, y + .125, z(-.513)]); for (const q of [-1, 1]) g.box([X - .02, y + q * .125 - .003, z(-.519)], [X + .02, y + q * .125 + .003, deckAt]); }
    // The returns, on an iron behind the board.
    for (const side of ['p', 's']) { const mine = backs.filter(id => id.includes(`-${side}-`)); if (!mine.length) continue; const P = mine.map(id => lineOf(id).line[0]), Y = P.map(p => p[1]), a = Math.min(...Y) - .05, b = Math.max(...Y) + .05, X = P[0][0]; for (const h of [.75, 1.4]) { const back = Math.max(...P.map(p => p[0])) + R, fore = Math.min(...P.map(p => p[0])) - R; g.mat(WHITE); g.box([back + .006, a, z(h) - .02], [back + .014, b, z(h) + .02]); g.mat(IRON); g.box([back, a, z(h) - .015], [back + .006, b, z(h) + .015]); g.box([fore - .006, a, z(h) - .015], [fore, b, z(h) + .015]); void X; } g.mat(IRON); const back = Math.max(...P.map(p => p[0])) + R; for (const y of [a, b]) g.box([back + .014, y - .025, FLOOR], [back + .022, y + .025, entryOf(`el/board/foot-${side}`).at[2]]); }
  });

  // The sets themselves, their steam and the leads as far as the board belong to other makers' rooms.
  const mine = ['el/cable/emergency-dynamo-p', 'el/cable/emergency-dynamo-s', 'el/em/cable/rise-p', 'el/em/cable/rise-s'];
  part('emergency', 'Switchboard of the emergency sets, and its leads', 'store/slate-black', 'The Shipbuilder 1911, p0301; British report: change-over switches', 'inferred', 'No picture is known. Whether the sets were run that night is not recorded for us, so its needles rest.', g => {
    g.put('prop/emergency-switchboard', EMERGENCY.x, EMERGENCY.y, EMERGENCY.z, EMERGENCY.turn, {net: 'el/emergency-board'});
    // Lead and return side by side, cut to what is over the floor.
    for (const id of mine) { const {line, entry} = lineOf(id), r = (entry.strand ?? entry.size / 2) / 2, k = id.includes('rise') ? line.findIndex(p => p[2] < EMERGENCY.z) : -1, a = k < 0 ? [...line] : [...line.slice(0, k), [line[k - 1][0], line[k - 1][1], EMERGENCY.z - .06]];
      // Up into its lugs, and through the deck in a steel tube.
      if (k >= 0) { const lugs = [a[0][0], a[0][1], a[0][2] + .020]; a.unshift(lugs); g.mat(STEEL); g.at({X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1], o: [lugs[0], lugs[1], EMERGENCY.z - .05], flip: false}, () => g.turn([[.0003, 0], [.036, 0], [.036, .075], [.0003, .078]], 14)); } g.mat(RUBBER);
      for (const s of [-1, 1]) g.tube(a.map((p, i) => { const q = a[Math.max(0, i - 1)], n = a[Math.min(a.length - 1, i + 1)], d = [n[0] - q[0], n[1] - q[1]], l = Math.hypot(...d); return l < 1e-6 ? [p[0], p[1] + s * .016, p[2]] : [p[0] - d[1] / l * s * .016 * (Math.abs(d[1]) > Math.abs(d[0]) ? 0 : 1), p[1], p[2] + (Math.abs(d[1]) > Math.abs(d[0]) ? s * .016 : 0)]; }), Math.min(r, .0145), 7, {caps: true}); }
  }, mine);

  part('trunk-feet', 'Cases at the foot of the two trunkways', IRON, `${TEXT}: the cables go up in two steel trunkways`, 'inferred', 'The leads from over the aisle and the returns from below come together here. How they lie inside is not known and not drawn.', g => {
    for (const side of ['p', 's']) {
      const e = entryOf(`el/board/foot-${side}`), {at: [x, y, zc], size: [a, b, h]} = e, X = x - a / 2, Z = zc - h / 2, T = Z + h; // the list gives its middle
      g.mat(IRON); g.box([X, y - b / 2, Z], [X + a, y + b / 2, T], {bevel: .004});
      // Cover on the after side, over the glands, with its bolts; the angles that hang it from the deck.
      g.box([X - .006, y - b / 2 + .03, Z + .03], [X, y + b / 2 - .03, T - .03]);
      g.mat(STEEL); for (const v of [Z + .045, T - .045]) for (let i = 0; i <= 5; i++) g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [-1, 0, 0], o: [X - .006, y + mix(-b / 2 + .05, b / 2 - .05, i / 5), v], flip: true}, () => g.turn([[.010, 0], [.010, .007], [.0003, .009]], 6));
      g.mat(IRON); for (const q of [-1, 1]) for (const u of [.06, a - .06]) g.box([X + u - .02, y + q * (b / 2) - .004, T - .10], [X + u + .02, y + q * (b / 2) + .004, deck(X + u)]);
      g.mat('store/brass-satin'); for (const id of outs.filter(k => k.includes(`-${side}-`))) { const p = lineOf(id).line.at(-1); g.at({X: [0, 1, 0], Y: [0, 0, 1], Z: [-1, 0, 0], o: [X - .006, p[1], p[2]], flip: true}, () => g.turn([[R + .007, 0], [R + .007, .010], [R + .0005, .014]], 10)); }
    }
  }, ['el/board/foot-p', 'el/board/foot-s']);
}
