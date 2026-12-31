// Fresh, drinking and salt water, from the pumps' delivery flanges to the taps.
//   node fresh/crew/tools/plumbing-fresh-runs.mjs           writes fresh/crew/runs/plumbing-fresh.json
//   ... --to <file>                                         writes there instead: to try it out. The list
//                                                           in runs/ has been worked on by other tools since
//   node fresh/crew/tools/plumbing-fresh-runs.mjs --drop    the same with F and G lowered (board #184); writes nothing
//
// Research. Nothing in the ship reads this. It takes fixtures and stacks from
// runs/fixtures.json, heights from the plan data, frames from runs/hull.json and
// lays pipes by rule. All routes are therefore `inferred`.
//   deckhead of E: mains fore and aft just under the beams, .47 below the deck;
//   from there every pipe runs athwart BETWEEN two beams, .205 below the deck,
//   to its stack, and up or down in a row. In rooms pipes follow the walls low down.
// Below the deck means below the walking surface of the deck above.
import {readFileSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {plan, rooms, roomOf, roomAt, deckZ as dz, deckHalf} from '../../ship/plan.mjs';

const DROP = process.argv.includes('--drop'), TO = process.argv.includes('--to') ? process.argv[process.argv.indexOf('--to') + 1] : null;
const deckZ = (d, x) => dz(d, x) - (DROP && x > 149 && x < 183.8 ? d === 'F' ? .457 : d === 'G' ? .305 : 0 : 0);
const read = f => JSON.parse(readFileSync(new URL('../runs/' + f, import.meta.url), 'utf8'));
const REG = read('fixtures.json'), HULL = read('hull.json');
const L = ['boat', 'A', 'B', 'C', 'D', 'E', 'F', 'G'], above = d => L[L.indexOf(d) - 1], ix = d => L.indexOf(d);
const r3 = v => Math.round(v * 1000) / 1000, sum = a => a.reduce((s, v) => s + v, 0);
const HI = .17, LO = .53, DIP = .43;           // [set] centre lines below the deck
const frames = Object.values(HULL.frames).sort((a, b) => a - b);

// --- sizes [set] ----------------------------------------------------------------
const OD = {19: .027, 25: .034, 32: .042, 38: .048, 51: .060, 64: .076, 76: .089, 102: .114};
const SV = {fc: {name: 'freshCold', sys: 'fresh', word: 'cold', hot: 0}, fh: {name: 'freshHot', sys: 'fresh', word: 'hot', hot: 1}, sc: {name: 'saltCold', sys: 'salt', word: 'cold', hot: 0}, sh: {name: 'saltHot', sys: 'salt', word: 'hot', hot: 1}, dw: {name: 'drinking', sys: 'fresh', word: 'drink', hot: 0}};
const KEYS = ['fc', 'fh', 'sc', 'sh', 'dw'], id = (s, rest) => `${SV[s].sys}/${SV[s].word}/${rest}`;
const LAG = {main: .040, riser: .026};           // twice the lagging, hot pipes only
const size = (s, bore, place) => OD[bore] + (SV[s].hot && LAG[place] || 0);
const boreFor = n => n <= 2 ? 19 : n <= 5 ? 25 : n <= 12 ? 32 : n <= 26 ? 38 : n <= 60 ? 51 : 64;
const UNITS = {wash: 1, bath: 3, wc: 3, urinal: 1, sink: 2, shower: 2, stall: 2, boilerPot: 2, bubbler: 1, plant: 2};
const TAP = {wash: .75, bath: .6, wc: 1, urinal: 1.2, sink: 1, shower: 1.1, stall: 1.1, boilerPot: 1, bubbler: .9, plant: .5};
const MINB = {wc: 25, bath: 25};

// --- the ship -------------------------------------------------------------------
const BULK = {P: [10.973, 10.973], O: [28.346, 28.346], N: [44.806, 44.806], M: [64.008, 65.017], L: [81.382, 81.382], K: [102.413, 102.413], J: [113.386, 113.386], H: [131.674, 131.674], G: [148.207, 149.047], F: [167.071, 166.421], E: [183.794, 183.794], D: [199.135, 200.254], C: [215.798, 215.798], B: [229.033, 231.343], A: [248.859, 248.859]};
const LISTED = {E: 'DMNOLK', F: 'LK'};           // flanged pieces the boss has listed on E and F
const bulks = (d, a, b) => ['E', 'F', 'G'].includes(d) ? Object.entries(BULK).filter(([k, [f, g]]) => { const v = d === 'G' ? g : f; return !(d === 'E' && 'JHGFEC'.includes(k)) && (a - v) * (b - v) <= 0; }).map(([k, [f, g]]) => [k, d === 'G' ? g : f]) : [];
const compartment = (d, x) => Object.values(BULK).filter(([f, g]) => (d === 'G' ? g : f) < x).length;
const HOLES = {}; const hole = (d, a, b, lo, hi, name) => (HOLES[d] ??= []).push({a, b, lo, hi, name});
for (const c of [...plan.cuts, ...plan.cargo.hatches, ...plan.wells.seats]) hole(c.d ?? c.deck, c.a, c.b, c.lo, c.hi, c.name);
for (const d of L) {
  if (d !== 'boat' && d !== 'F' && d !== 'G') hole(d, 167.8, 169.95, -3.05, 3.05, 'first-class lifts');
  hole(d, 73.3, 76.1, -3.1, 3.1, 'electrical trunk'); hole(d, 55.3, 57.1, -3.1, 3.1, 'vent stack');
}
{ const p = plan.baths.pool; hole('F', p.a, p.b, p.lo, p.hi, 'pool'); }
const BAYS = [[107.73, 108.65], [117.05, 117.97], [143.84, 144.76], [152.86, 153.78], [179.28, 180.2], [188.34, 189.26]];
const inBay = (x, y) => BAYS.some(([a, b]) => x > a && x < b && y > -3.6 && y < -1.8);
const inHole = (d, x, y, m = .05) => inBay(x, y) ? undefined : (HOLES[d] ?? []).find(h => x > h.a - m && x < h.b + m && y > h.lo - m && y < h.hi + m);
const BOARD = JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL('../board.mjs', import.meta.url)), 'read', '--kind', 'reserve', '--limit', '5000', '--json'], {encoding: 'utf8', maxBuffer: 1e8})).filter(e => e.box && !['withdrawn', 'done'].includes(e.state));
const TAKEN = BOARD.filter(e => !e.who.startsWith('plumbing') && e.who !== 'deckgear');

// --- walls as a grid of .1 m: 1 along a wall, 4 open floor, 0 forbidden --------
const G = .1, NX = 2720, NY = 300, gi = x => Math.round((x + 2) / G), gj = y => Math.round((y + 15) / G), gx = i => i * G - 2, gy = j => j * G - 15;
const GRID = {};
function grid(d) {
  if (GRID[d]) return GRID[d];
  const g = new Uint8Array(NX * NY).fill(4), stamp = (p, q, m, v, only) => { for (let i = gi(Math.min(p[0], q[0]) - m); i <= gi(Math.max(p[0], q[0]) + m); i++) for (let j = gj(Math.min(p[1], q[1]) - m); j <= gj(Math.max(p[1], q[1]) + m); j++) { if (i < 0 || j < 0 || i >= NX || j >= NY) continue; const dx = q[0] - p[0], dy = q[1] - p[1], t = Math.max(0, Math.min(1, ((gx(i) - p[0]) * dx + (gy(j) - p[1]) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(gx(i) - p[0] - t * dx, gy(j) - p[1] - t * dy) <= m) g[i * NY + j] = v; } };
  // The walls are with roomOf(), not in the list `rooms`: until 25 December 2026 this read `r.walls`,
  // which is never there, and so the pipes knew neither a wall nor a door.
  const walls = rooms.filter(r => r.d === d).flatMap(r => roomOf(r.id).walls); if (rooms.some(r => r.d === d) && !walls.length) throw Error('no walls on ' + d);
  for (const w of walls) stamp(w.p, w.q, .13, 1);
  for (const w of walls) for (const o of w.openings) if (o.type === 'door') { const e = [(w.q[0] - w.p[0]) / w.length, (w.q[1] - w.p[1]) / w.length]; stamp([w.p[0] + e[0] * o.a, w.p[1] + e[1] * o.a], [w.p[0] + e[0] * o.b, w.p[1] + e[1] * o.b], .12, 200); }
  // Nor along the ship's side: the check below counts what comes within .1 of the plating.
  if ('CDEFG'.includes(d)) for (let i = 0; i < NX; i++) { const h = deckHalf(d, gx(i)) - .15; for (let j = 0; j < NY; j++) if (Math.abs(gy(j)) > h) g[i * NY + j] = 0; }
  for (const h of HOLES[d] ?? []) for (let i = gi(h.a); i <= gi(h.b); i++) for (let j = gj(h.lo); j <= gj(h.hi); j++) if (!inBay(gx(i), gy(j))) g[i * NY + j] = 0;
  if ('EFG'.includes(d)) for (const [k, [f, q]] of Object.entries(BULK)) if (!(d === 'E' && 'JHGFEC'.includes(k))) { const i = gi(d === 'G' ? q : f); for (let j = 0; j < NY; j++) g[i * NY + j] = 0; }
  return GRID[d] = g;
}
const cell = (d, x, y) => grid(d)[gi(x) * NY + gj(y)];
// Is there a wall to stand at, clear of doors? [cost]
const STAND = new Map();
function stand(d, x, y) { const k = d + gi(x) * NY + ',' + gj(y); let v = STAND.get(k); if (v === undefined) STAND.set(k, v = stand1(d, gx(gi(x)), gy(gj(y)))); return v; }
function stand1(d, x, y) {
  if (inHole(d, x, y) || Math.abs(y) > deckHalf(d, x) - .25) return Infinity;
  let wall = 9, door = false; const g = grid(d), i = gi(x), j = gj(y);
  for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) { const v = g[(i + a) * NY + j + b]; if (v === 1 && a * a + b * b < wall * wall) wall = Math.hypot(a, b); if (v === 200 && Math.abs(a) < 3 && Math.abs(b) < 3) door = true; if (v === 200 && a * a + b * b < 16) door = door || Math.hypot(a, b) < 3; }
  const z0 = deckZ(d, x) + .1, z1 = d === 'boat' ? z0 + 2 : deckZ(above(d), x) - .5;
  if (TAKEN.some(({box: b}) => x > b[0] - .1 && x < b[3] + .1 && y > b[1] - .1 && y < b[4] + .1 && z1 > b[2] && z0 < b[5])) return 60;
  const q = roomAt(d, x, y), pub = q && /reception|dining saloon|à la carte|café|lounge|smoking|library|reading|swimming|turkish|entrance hall|sitting/i.test(q.purpose), no = q && /stair|lift|hatch|hoist|trunk/i.test(q.purpose);
  return (no ? 60 : 0) + (door ? 40 : 0) + (wall > 3 ? 6 : 0) + (pub ? 5 : 0) + (q ? 0 : 1);
}
// A doorway within .3 of the place: a row of pipes there would come out through it.
const beside = (d, x, y) => { const g = grid(d), i = gi(x), j = gj(y); for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (g[(i + a) * NY + j + b] === 200) return true; return false; };
const wallPoint =(d, x, y, R = 2.4, near = [x, y]) => { let best = null; const c = compartment(d, near[0]); for (let a = -R; a <= R; a += .2) for (let b = -R; b <= R; b += .2) { const px = x + a, py = y + b; if ('EFG'.includes(d) && compartment(d, px) !== c) continue; const s = stand(d, px, py) + Math.hypot(a, b) * 1.2; if (s < (best?.[0] ?? 1e9)) best = [s, px, py]; } return best && best[0] < 1e9 ? {x: best[1], y: best[2], cost: best[0]} : null; };

// --- entries --------------------------------------------------------------------
const out = [], ids = new Map(), problems = {}, note = (k, v) => (problems[k] ??= []).push(v);
const add = e => { if (ids.has(e.id)) throw Error('twice ' + e.id); ids.set(e.id, e); out.push(e); return e; };
const RULE = 'Laid by rule from fresh/crew/runs/fixtures.json, plan data and runs/hull.json; no drawing of these pipes is known';
const thing = (o) => add({fails: ['cut'], evidence: RULE, status: 'inferred', ...o});
function pipe(o, s, bore, place, pts) {
  // keep to the sheer: extra points on long legs, then drop repeats
  const P = []; for (const p of pts) { const q = P.at(-1); if (!q || Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > .004) P.push(p.map(r3)); }
  const d = s === 'fire' ? OD[bore] : size(s, bore, place);
  return add({id: o.id, sys: o.sys ?? (s === 'fire' ? 'salt' : SV[s].sys), what: o.what, from: o.from, ...(o.needs ? {needs: o.needs} : {}), path: P, bend: r3(d * (place === 'main' ? 1.0 : 1.0)), size: r3(d), bore: r3(bore / 1000), ...(bore >= 64 ? {flange: {d: r3(OD[bore] + .09), every: 3.66, thick: .018}} : {}), hold: place === 'tap' ? {by: 'clip', every: 1.2, dir: [0, 0, -1], reach: .45} : {by: 'hanger', every: 2.4, dir: [0, 0, 1], reach: .5}, seen: [], fails: ['cut'], evidence: o.evidence ?? RULE, status: 'inferred', ...(o.note ? {note: o.note} : {})});
}
// a line fore and aft at one depth under a deck, following it
const along = (d, x0, x1, y, depth) => { const n = Math.max(1, Math.ceil(Math.abs(x1 - x0) / 4)), o = []; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; o.push([x, y, deckZ(d, x) - depth]); } return o; };
const lineZ = (e, x) => { const p = e.path; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]]; if (Math.abs(a[0] - b[0]) > .05 && (x - a[0]) * (x - b[0]) <= 0) return a[2] + (b[2] - a[2]) * (x - a[0]) / (b[0] - a[0]); } return null; };

// --- mains ----------------------------------------------------------------------
// A row of pipes side by side between y = lo and hi, or x = lo and hi.
const row = (list, lo, hi) => { const w = sum(list.map(q => q[1])), g = (hi - lo - w) / (list.length - 1), o = {}; let v = lo; for (const [k, s] of list) { o[k] = r3(v + s / 2); v += s + g; } o.gap = r3(g); return o; };
const FULL = {fc: 76, fh: 64, sc: 102, sh: 76, dw: 38}, AFT = {fc: 64, fh: 51, sc: 76, sh: 64, dw: 38}, STB = {fc: 51, fh: 38, sc: 76, sh: 51, dw: 32};
const widths = B => KEYS.map(k => [k, size(k, B[k], 'main')]);
const KB = [102.413, frames.find(f => f > 102.5)], KA = [frames.filter(f => f < 102.3).at(-1), 102.413];   // the bays fore and aft of bulkhead K
const yFP = 5.80, yM1 = row(widths(FULL), 5.06, 5.70), yM2 = row(widths(AFT), 4.04, 4.62), yM3 = row(widths(FULL), 8.36, 9.0), yST = row([['fire', .114], ...widths(STB)], -7.01, -6.36), yWP = row(widths(AFT), 7.8, 8.36), yWS = row([['fire', .114], ...widths(STB)], -8.2, -7.55);
const xUp = row(widths(FULL), KB[0] + .06, KB[1] - .06), yCS = {}, yCP = {};
const JX = {fire: 105.25, fc: 105.09, fh: 104.95, sc: 104.79, sh: 104.64, dw: 104.5};   // where the starboard row steps outboard, abaft casing 3
// risers in the engine casing, reserve #268: A come down, B go up
const A = ['sh', 'sc', 'dw', 'fc', 'fh'], xA = row(A.map(k => [k, size(k, FULL[k], 'main')]), 101.60, 102.31), yA = -2.70;
const B = [['shr', .074], ['sc', .114], ['dw', .048], ['fc', .089], ['fhr', .074]], xB = row(B, 101.60, 102.31), yB = -2.97;
const zb = x => deckZ('boat', x), za = x => deckZ('A', x);
const tank = (d, room, n) => plan.houses[d].items.filter(i => i.kind === 'tank' && i.parent === room)[n];
const TK = {fc: tank('boat', 'port-tank', 1), dw: tank('boat', 'port-tank', 2), fh: tank('boat', 'port-tank', 0), sc: tank('boat', 'after-tank', 0), sh: tank('A', 'a-tank-room', 0)};
const half = i => Math.abs(Math.cos(i.angle)) > .7 ? [i.length / 2, i.breadth / 2] : [i.breadth / 2, i.length / 2];
const level = k => zb(101) + .3 + .17 * k;
{
  const face = (k, x, y, z) => { const t = TK[k], [hx, hy] = half(t); (t.j ??= {}); return [x ?? t.x + hx * Math.sign(101 - t.x || 1), y ?? t.y - hy * Math.sign(t.y), z]; };
  const names = {fc: ['washing water, cold', 'boat/port-tank/tank-2'], dw: ['drinking water', 'boat/port-tank/tank-3'], fh: ['washing water, heated by a steam coil', 'boat/port-tank/tank-1'], sc: ['sanitary salt water, cold', 'boat/after-tank/tank-1'], sh: ['salt water, heated by a steam coil', 'A/a-tank-room/tank-1']};
  const J = {}, lv = {sc: 0, dw: 1, fc: 2, fh: 3, scU: 4, dwU: 5, fcU: 6, fhr: 7};
  J.fc = {out: face('fc', TK.fc.x, null, level(lv.fc)), in: face('fc', TK.fc.x - .3, null, level(lv.fcU))};
  J.fh = {out: face('fh', TK.fh.x - .2, null, level(lv.fh)), ret: face('fh', TK.fh.x + .5, null, level(lv.fhr))};
  J.sc = {out: face('sc', TK.sc.x + .25, null, level(lv.sc)), in: face('sc', TK.sc.x - .1, null, level(lv.scU))};
  const dwx = TK.fc.x + half(TK.fc)[0] + .2, dwx2 = dwx + .2; J.dw = {out: face('dw', null, TK.dw.y - .2, level(lv.dw)), in: face('dw', null, TK.dw.y + .2, level(lv.dwU))};
  const zA0 = za(101) + .4, zA1 = za(101) + .6, zA2 = za(101) + .8; J.sh = {out: face('sh', 101.25, null, zA0), ret: face('sh', xB.shr, null, zA2), cold: face('sh', 100.95, null, zA1)};
  const yLink = Math.max(TK.fc.y - half(TK.fc)[1], TK.fh.y - half(TK.fh)[1]) + .5, zLink = level(8);
  J.fc.link = [TK.fc.x + half(TK.fc)[0], yLink, zLink]; J.fh.cold = [TK.fh.x - half(TK.fh)[0], yLink, zLink];
  const bottom = k => deckZ(k === 'sh' ? 'A' : 'boat', TK[k].x);
  for (const k of KEYS) thing({id: id(k, 'tank'), sys: SV[k].sys, what: 'tank', at: [r3(TK[k].x), r3(TK[k].y), r3(bottom(k))], joints: Object.fromEntries(Object.entries(J[k]).map(([n, p]) => [n, p.map(r3)])), from: k === 'fh' ? ['fresh/cold/tank-link'] : k === 'sh' ? ['salt/cold/tank-link'] : [id(k, 'rise')], part: names[k][1], fails: ['cut', 'wet'], note: names[k][0] + '. Tank and room are drawn; which water stood in it is not recorded.', evidence: 'NARA boat and A deck: TANK ROOM, TANK RM.; contents by rule'});
  const W = (k, b) => size(k, b, 'main');
  // down pipes from the tanks to the deckhead of F, then across to the lanes of M3
  for (const k of A) {
    const j = J[k].out, x = xA[k], top = k === 'sh' ? zA0 : j[2], zf = deckZ('E', x) - HI;
    const head = k === 'dw' ? [j, [dwx, j[1], top], [dwx, yA, top], [x, yA, top]] : [j, [j[0], yA, top], [x, yA, top]];
    pipe({id: id(k, 'down'), what: 'main', from: [id(k, 'tank')], note: 'Engine casing, reserve #268'}, k, FULL[k], 'main', [...head, [x, yA, zf], [x, yM3[k], zf], [x, yM3[k], deckZ('E', x) - LO]]);
  }
  pipe({id: 'fresh/cold/tank-link', what: 'branch', from: ['fresh/cold/tank']}, 'fc', 51, 'main', [J.fc.link, J.fh.cold]);
  pipe({id: 'salt/cold/tank-link', what: 'branch', from: ['salt/cold/down']}, 'sc', 51, 'main', [[xA.sc, yA, zA1], [100.95, yA, zA1], J.sh.cold]);
  // pumps and rises. The pumps but one are plumbing-pumps' (board #606, #670); I begin at their delivery flanges
  const PUMPS = {fc: 'fresh/pumps', sc: 'salt/sanitary-pump', fire: 'salt/fire-pump'};
  const pump = {fc: [96.8, -9.2, 5, 64, 12.6, -7.6], sc: [92.2, -9.3, 5, 102, 12.4, -7.3], dw: [95.9, -9.2, 5, 38, 12.2, -7.9]};
  const say = {fc: 'one flange for the three pumps of 5,100 gallons an hour', sc: 'sanitary pump; one of the six auxiliary pumps', dw: 'the fresh-water pump of 2,800 gallons an hour'};
  for (const k of ['fc', 'sc', 'dw']) {
    const [x, y, z, , zl, yl] = pump[k], xu = xB[k], j = J[k].in;
    if (k === 'dw') thing({id: id(k, 'pump'), sys: SV[k].sys, what: 'pump', at: [x, y, z], from: [k === 'sc' ? 'sea' : 'tank'], needs: ['ext:steam/aux'], fails: ['wet', 'cut'], evidence: 'Shipbuilder 1911 Plate VIII p0326 draws the pump, unnamed; p0255 the fresh-water pumps', note: say[k] + '. Delivery flange: hand-over with plumbing-pumps, board #453'});
    const tail = k === 'dw' ? [[xu, yB, j[2]], [dwx2, yB, j[2]], [dwx2, j[1], j[2]], j] : [[xu, yB, j[2]], [j[0], yB, j[2]], j];
    pipe({id: id(k, 'rise'), what: 'riser', from: [PUMPS[k] ?? id(k, 'pump')], note: 'Engine room, then the engine casing, reserve #268'}, k, FULL[k], 'main', [[x, y, z], [x, y, z + .4 + (k === 'fc' ? 0 : .15)], [x, yl, z + .4 + (k === 'fc' ? 0 : .15)], [x, yl, zl], [xu, yl, zl], [xu, yB, zl], ...tail]);
  }
  // mains on F and E
  const xaft = 76.6, bayA = [frames.filter(f => f < xaft).at(-1), frames.find(f => f > xaft)], xDn = row(widths(AFT), bayA[0] + .07, bayA[1] - .07), xWP = row(widths(AFT), KA[0] - .914 + .06, KA[0] - .06);
  const XE = 231.95, XA = 11.25, bayF = [frames.filter(f => f < 213.6).at(-1), frames.find(f => f > 213.6)], xF = row([['fire', .114], ...widths(STB)], bayF[0] + .055, bayF[1] - .055), xK = row(widths(STB), KB[0] + .06, KB[1] - .06), xRet = xB;
  for (const k of KEYS) {
    const yTo = SV[k].hot ? yM1[k] : yWS[k], jog = JX[k];
    pipe({id: id(k, 'm3f'), what: 'main', from: [id(k, 'down')]}, k, FULL[k], 'main', [...along('E', xA[k], xUp[k], yM3[k], LO), [xUp[k], yM3[k], deckZ('D', xUp[k]) - HI], [xUp[k], yTo, deckZ('D', xUp[k]) - HI], [xUp[k], yTo, deckZ('D', xUp[k]) - LO]]);
    const m1 = k === 'fh' || k === 'sh' ? along('D', xUp[k], XE, yM1[k], LO) : [[xUp[k], yM1[k], deckZ('D', xUp[k]) - HI], ...along('D', xUp[k], XE, yM1[k], LO)];
    pipe({id: id(k, 'm1'), what: 'main', from: [id(k, 'm3f')], note: 'Lane M1, one row under the beams, y 5.06 to 5.70'}, k, FULL[k], 'main', m1);
    pipe({id: id(k, 'm3a'), what: 'main', from: [id(k, 'down')], note: 'Lane M3'}, k, AFT[k], 'main', [...along('E', xA[k], xDn[k], yM3[k], LO), [xDn[k], yM3[k], deckZ('D', xDn[k]) - HI], [xDn[k], yM2[k], deckZ('D', xDn[k]) - HI], ...along('D', xDn[k], XA, yM2[k], LO)]);
    pipe({id: id(k, 'wing-p'), what: 'main', from: [id(k, 'm3a')], note: 'Port side of the engine casing on E'}, k, AFT[k], 'main', [[xWP[k], yM3[k], deckZ('E', xWP[k]) - LO], [xWP[k], yM3[k], deckZ('D', xWP[k]) - HI], [xWP[k], yWP[k], deckZ('D', xWP[k]) - HI], ...along('D', xWP[k], 81.9, yWP[k], LO)]);
    // forward link and starboard row; the hot rows come back this way to the tanks
    const x = xF[k], zh = deckZ('D', x) - HI;
    if (k === 'fh' || k === 'sh') pipe({id: id(k, 'main-s'), what: 'main', from: [id(k, 'm1')], note: 'Crosses forward of casing 1 and returns aft: the hot water keeps moving'}, k, STB[k], 'main', [[x, yM1[k], deckZ('D', x) - LO], [x, yM1[k], zh], [x, yST[k], zh], ...along('D', x, jog, yST[k], LO), ...along('D', jog, 81.9, yWS[k], LO)]);
    else {
      pipe({id: id(k, 'main-s'), what: 'main', from: [id(k, 'm3f'), id(k, 'link-f')], note: 'Starboard row, fed at both ends'}, k, STB[k], 'main', [...along('D', xUp[k], jog, yWS[k], LO), ...along('D', jog, x, yST[k], LO)]);
      pipe({id: id(k, 'link-f'), what: 'branch', from: [id(k, 'm1')]}, k, STB[k], 'main', [[x, yM1[k], deckZ('D', x) - LO], [x, yM1[k], zh], [x, yST[k], zh], [x, yST[k], deckZ('D', x) - LO]]);
      pipe({id: id(k, 'wing-s'), what: 'main', from: [id(k, 'm3f')], note: 'Starboard side of the engine casing on E'}, k, STB[k], 'main', along('D', xUp[k], 81.9, yWS[k], LO));
    }
  }
  // rows under B along the passages of C, fed through two boiler casings
  const RB = {fc: 51, fh: 38, sc: 51, sh: 38}, four = Object.entries(RB).map(([k, b]) => [k, size(k, b, 'main')]), xT = row(four, 117.12, 117.90), xL = row(four, 131.58, 132.36);
  Object.assign(yCS, row(four, -8.38, -7.96)); Object.assign(yCP, row(four, 7.76, 8.18));
  for (const k of Object.keys(RB)) {
    const x = xT[k], zD = deckZ('D', x), zB = deckZ('B', x), l = xL[k], zl = deckZ('B', l);
    pipe({id: id(k, 'casing-3'), what: 'riser', from: [id(k, 'main-s')], note: 'Boiler casing 3, forward bay on the starboard side, reserve #263'}, k, RB[k], 'main', [[x, yST[k], lineZ(ids.get(id(k, 'main-s')), x)], [x, yST[k], zD - HI], [x, -2.62, zD - HI], [x, -2.62, zB - HI], [x, yCS[k], zB - HI], [x, yCS[k], zB - LO]]);
    pipe({id: id(k, 'c-s'), what: 'main', from: [id(k, 'casing-3')], note: 'Starboard passage of C'}, k, RB[k], 'main', along('B', x, 157.6, yCS[k], LO));
    pipe({id: id(k, 'c-sa'), what: 'main', from: [id(k, 'casing-3')], note: 'Starboard passage of C, after part'}, k, RB[k], 'main', along('B', x, 107, yCS[k], LO));
    pipe({id: id(k, 'c-link'), what: 'branch', from: [id(k, 'c-s')]}, k, RB[k], 'main', [[l, yCS[k], deckZ('B', l) - LO], [l, yCS[k], zl - HI], [l, yCP[k], zl - HI], [l, yCP[k], deckZ('B', l) - LO]]);
    pipe({id: id(k, 'c-p'), what: 'main', from: [id(k, 'c-link')], note: 'Port passage of C'}, k, RB[k], 'main', along('B', l, 157.6, yCP[k], LO));
    pipe({id: id(k, 'c-pa'), what: 'main', from: [id(k, 'c-link')], note: 'Port passage of C, after part'}, k, RB[k], 'main', along('B', l, 107, yCP[k], LO));
  }
  for (const [k, r, t] of [['fh', 'fhr', J.fh.ret], ['sh', 'shr', J.sh.ret]]) {
    const x = xB[r], z = deckZ('D', x) - HI, tail = k === 'fh' ? [[x, yB, t[2]], [t[0], yB, t[2]], t] : [[x, yB, t[2]], t];
    pipe({id: id(k, 'return'), what: 'main', from: [id(k, 'main-s')], note: 'Circulating pipe back to the heated tank'}, k, 38, 'main', [[x, yWS[k], deckZ('D', x) - LO], [x, yWS[k], z], [x, yB, z], ...tail]);
  }
  // fire and wash-deck main
  const zf = deckZ('E', 88.4) - LO;
  pipe({id: 'salt/fire/rise', sys: 'salt', what: 'riser', from: ['salt/fire-pump']}, 'fire', 102, 'main', [[88.4, -8.95, 5], [88.4, -8.95, 5.8], [88.4, -7.75, 5.8], [88.4, -7.75, zf], [88.4, yWS.fire, zf], [88.4, yWS.fire, deckZ('D', 88.4) - LO]]);
  pipe({id: 'salt/fire/m5', sys: 'salt', what: 'main', from: ['salt/fire/rise'], note: 'Lane M5'}, 'fire', 102, 'main', along('D', 88.4, 11.3, yWS.fire, LO));
  pipe({id: 'salt/fire/m4', sys: 'salt', what: 'main', from: ['salt/fire/rise'], note: 'Lanes M5 and M4'}, 'fire', 102, 'main', [...along('D', 88.4, JX.fire, yWS.fire, LO), ...along('D', JX.fire, 214, yST.fire, LO)]);
  // port hydrants forward: the casings bar the way across, so a branch rounds them before casing 1 and runs aft beside M1
  pipe({id: 'salt/fire/port', sys: 'salt', what: 'main', from: ['salt/fire/m4'], note: 'Beside lane M1. Inferred: Mauretania had two fire mains, for Titanic none is described'}, 'fire', 64, 'main', [[214, yST.fire, deckZ('D', 214) - LO], [214, yST.fire, deckZ('D', 214) - HI], [214, yFP, deckZ('D', 214) - HI], ...along('D', 214, 103.6, yFP, LO)]);
}
const E = i => ids.get(i);
// which mains serve a point of the deckhead of E, and between which x
const MAINS = [
  {n: 'm1', a: 103.4, b: 231.9, y: yM1}, {n: 'm3a', a: 11.3, b: 76.1, y: yM2}, {n: 'wing-p', a: 82, b: 100.4, y: yWP}, {n: 'main-s', a: 105.5, b: 213.1, y: yST}, {n: 'wing-s', a: 82, b: 101.4, y: yWS},
  {n: 'c-s', d: 'B', a: 118, b: 157.5, y: yCS}, {n: 'c-sa', d: 'B', a: 107.1, b: 117, y: yCS}, {n: 'c-p', d: 'B', a: 132.5, b: 157.5, y: yCP}, {n: 'c-pa', d: 'B', a: 107.1, b: 131.5, y: yCP},
];
const mainId = (k, m) => m.n === 'wing-s' && SV[k].hot ? id(k, 'main-s') : id(k, m.n);

// --- rows of pipes between beams ------------------------------------------------
// What already lies there. Layers: hi, between the beams under deck d; dip, under
// the beams of deck d; col, upright in a room on deck d.
const used = new Map(), below = d => L[ix(d) + 1];
const put = (d, z, a, b, lo, hi, own) => { const u = {a: Math.min(a, b), b: Math.max(a, b), lo: Math.min(lo, hi), hi: Math.max(lo, hi), own}; for (let i = Math.floor(u.a / 2); i <= Math.floor(u.b / 2); i++) { const k = d + z + i; (used.get(k) ?? used.set(k, []).get(k)).push(u); } };
const free = (d, z, a, b, lo, hi) => { if (a > b) [a, b] = [b, a]; if (lo > hi) [lo, hi] = [hi, lo]; for (let i = Math.floor(a / 2); i <= Math.floor(b / 2); i++) for (const u of used.get(d + z + i) ?? []) if (a < u.b && b > u.a && lo < u.hi && hi > u.lo) return false; return true; };
const layer = (d, x, z, r) => { const h = deckZ(d, x) - z; return h > .06 && h - r < .225 ? ['hi'] : h + r > .375 && h - r < .485 ? ['dip'] : []; };
// thru: anything lying within .65 m under deck d, which an upright pipe must miss
const thru = (p, q, r) => { if (Math.abs(p[2] - q[2]) > .3) return; const x = (p[0] + q[0]) / 2, z = (p[2] + q[2]) / 2; for (const d of L) { const h = deckZ(d, x) - z; if (h > .02 && h < .65) put(d, 'thru', Math.min(p[0], q[0]) - r, Math.max(p[0], q[0]) + r, Math.min(p[1], q[1]) - r, Math.max(p[1], q[1]) + r); } };
const occupy = (P, r) => { for (let i = 1; i < P.length; i++) { const [p, q] = [P[i - 1], P[i]], m = [0, 1, 2].map(k => (p[k] + q[k]) / 2); thru(p, q, r); if (Math.abs(p[2] - q[2]) > .3 && Math.abs(p[0] - q[0]) < .05) { const lo = Math.min(p[2], q[2]), hi = Math.max(p[2], q[2]); for (const d of L) { const z = deckZ(d, m[0]); if (z > lo && z < hi) { put(d, 'hi', m[0] - r, m[0] + r, m[1] - r, m[1] + r); put(d, 'dip', m[0] - r, m[0] + r, m[1] - r, m[1] + r); } if (d !== 'boat' && hi > z + .3 && lo < deckZ(above(d), m[0]) - .5) put(d, 'col', m[0] - r, m[0] + r, m[1] - r, m[1] + r); } } else for (const d of L) { for (const k of layer(d, m[0], m[2], r)) put(d, k, Math.min(p[0], q[0]) - r, Math.max(p[0], q[0]) + r, Math.min(p[1], q[1]) - r, Math.max(p[1], q[1]) + r); } } };
for (const e of out) if (e.path) occupy(e.path, e.size / 2 + .01);
for (const e of read('electrical.json').entries) if (e.path) occupy(e.path, .04);
const drains = read('plumbing-waste.json'), lowered = DROP ? new Map(drains.droppedDecks.runs.map(e => [e.id, e])) : new Map();
const WASTE = drains.runs.map(e => lowered.get(e.id) ?? e), GAL = read('galleys.json');   // drains go first (board #301, #686)
for (const e of WASTE) occupy(e.path, e.size.d / 2 + .012);
for (const e of GAL.runs) if (e.path) occupy(e.path, (Array.isArray(e.size) ? Math.max(...e.size) : e.size) / 2);
const ENVELOPE = new Set([176, 177, 178, 179, 394, 395, 396, 398, 471]);   // boxes round a sloping line: real depth .30 or more below the plating
const REAL = TAKEN.filter(e => !ENVELOPE.has(e.id));
const crossHole = (d, a, b, lo, hi) => [...(HOLES[d] ?? []), ...(HOLES[below(d)] ?? [])].some(h => a < h.b && b > h.a && lo < h.hi && hi > h.lo && !BAYS.some(([p, q]) => a >= p - .35 && b <= q + .35 && hi < -1.75));
const boxed = (d, a, b, lo, hi, h = HI) => { const z = deckZ(d, (a + b) / 2) - h; return REAL.some(({box: t}) => a < t[3] && b > t[0] && lo < t[4] && hi > t[1] && z + .05 > t[2] && z - .05 < t[5]); };
const beam = (x, w) => frames.some(f => f > x - w / 2 - .055 && f < x + w / 2 + .055);
const span = (d, z, a, b, y0, y1) => { const lo = Math.min(y0, y1), hi = Math.max(y0, y1); return free(d, z, a, b, lo, hi) && !crossHole(d, a, b, lo, hi) && !boxed(d, a, b, lo, hi, z === 'hi' ? HI : DIP); };
const soffit = [];
const rows = [], over = {}, mark = (d, x, y, c) => { const o = over[d] ??= new Uint8Array(NX * NY), i = gi(x), j = gj(y); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (Math.hypot(gx(i + a) - x, gy(j + b) - y) < .09) o[(i + a) * NY + j + b] = c; };
for (const e of WASTE) for (let i = 1; i < e.path.length; i++) { const [p, q] = [e.path[i - 1], e.path[i]]; if (Math.abs(p[2] - q[2]) > .3) for (const d of L) { const z = deckZ(d, p[0]); if (Math.min(p[2], q[2]) < z + .4 && Math.max(p[2], q[2]) > z + .1) mark(d, p[0], p[1], 40); } }
for (const {box: b} of REAL) for (const d of L) { const z = deckZ(d, (b[0] + b[3]) / 2); if (b[2] > z + .5 || b[5] < z + .1) continue; const o = over[d] ??= new Uint8Array(NX * NY); for (let i = Math.max(0, gi(b[0])); i <= Math.min(NX - 1, gi(b[3])); i++) for (let j = Math.max(0, gj(b[1])); j <= Math.min(NY - 1, gj(b[4])); j++) o[i * NY + j] = 60; }
const LEVEL = {dw: .08, fc: .15, sc: .22, fh: .30, sh: .38};   // height of each pipe above the floor, along the wall

// Lay pipes for a set of services from a main under deck `hd` through `stops`, up or down.
function lay(name, serv, load, stops, up, hd) {
  const bores = serv.map(k => Math.max(boreFor(load[k].n), load[k].min)), w0 = serv.map((k, i) => size(k, bores[i], 'riser')), w = sum(w0) + .03 * (serv.length - 1), offs = [];
  { let v = -w / 2; for (const s of w0) { offs.push(v + s / 2); v += s + .03; } }
  const half = Math.max(...w0) / 2 + .012, W = w / 2 + .012, colFree = (d, x, y, diag) => { const h = diag ? W : half; return free(d, 'col', x - W, x + W, y - h, y + h) && free(up ? d : above(d), 'thru', x - W, x + W, y - h, y + h); };
  // places to stand near the wish, best first
  const spots = (q, R = 1.1) => { const o = []; for (let a = -R; a <= R + .01; a += .1) for (let b = -R; b <= R + .01; b += .1) { const x = q.x + a, y = q.y + b; if (beam(x, w)) continue; if ('EFG'.includes(q.d) && (compartment(q.d, x - W) !== compartment(q.d, q.x) || compartment(q.d, x + W) !== compartment(q.d, q.x))) continue; const s = stand(q.d, x, y); if (s === Infinity || !colFree(q.d, x, y)) continue; o.push({d: q.d, x, y, c: s + 1.5 * Math.hypot(a, b)}); } return o.sort((p, r) => p.c - r.c); };
  const t = stops[0]; let pick = null;
  for (const wide of [0, 1]) { if (pick) break;
    for (const s of spots(t, wide ? 2 : 1.1).slice(0, wide ? 400 : 160)) for (const m of MAINS) {
      if ((m.d ?? 'D') !== hd || pick && s.c >= pick.c) continue; const y0s = serv.map(k => m.y[k]); if (y0s.some(v => v == null)) continue;
      const lo = Math.min(...y0s) - .07, hi = Math.max(...y0s) + .07; if (s.y > lo - .22 && s.y < hi + .22) continue; const far = s.y > hi ? lo : hi, near = s.y > hi ? hi : lo;
      const test = (x, y) => { const a = Math.min(far, y), b = Math.max(far, y); return !beam(x, w) && x - W > m.a && x + W < m.b && free(hd, 'hi', x - W, x + W, a, b) && !crossHole(hd, x - W, x + W, a, b) && !boxed(hd, x - W, x + W, a, b); };
      if (test(s.x, s.y)) { const c = s.c + Math.abs(s.y - near) * .35; if (!pick || c < pick.c) pick = {c, m, x: s.x, s}; continue; }
      if (!wide && s.c > 12) continue;
      if (Math.abs(s.y - near) < .5) continue;
      for (let g = w + .35; g < (wide ? 9 : 3); g += .1) for (const q of [1, -1]) { const x = s.x + q * g, c = s.c + Math.abs(s.y - near) * .35 + 3 + g * 1.2; if (pick && c >= pick.c) continue; if (hd === 'D' && bulks('E', x, s.x).length) continue; if (test(x, s.y) && span(hd, 'dip', Math.min(x, s.x) - W, Math.max(x, s.x) + W, s.y - W, s.y + W) && colFree(t.d, s.x, s.y, true)) pick = {c, m, x, s, dip: true}; }
    }
  }
  if (!pick) {
    if (process.env.DBG) for (const m of MAINS) {
      if ((m.d ?? 'D') !== hd || t.x < m.a - 2 || t.x > m.b + 2) continue; const y0s = serv.map(k => m.y[k]); if (y0s.some(v => v == null)) { console.log('DBG', name, m.n, 'no service'); continue; }
      const lo = Math.min(...y0s) - .07, hi = Math.max(...y0s) + .07, far = t.y > hi ? lo : hi, a = Math.min(far, t.y), b = Math.max(far, t.y), n = {beam: 0, ends: 0, busy: 0, hole: 0, box: 0, ok: 0};
      for (let g = -3; g <= 3; g += .1) { const x = t.x + g; if (beam(x, w)) n.beam++; else if (x - W < m.a || x + W > m.b) n.ends++; else if (crossHole(hd, x - W, x + W, a, b)) n.hole++; else if (boxed(hd, x - W, x + W, a, b)) n.box++; else if (!free(hd, 'hi', x - W, x + W, a, b)) n.busy++; else n.ok++; }
      console.log('DBG', name, serv.join('+'), hd, m.n, t.d, r3(t.x), r3(t.y), 'w', r3(w), 'spots', spots(t).length, JSON.stringify(n));
    }
    note('no way from the mains', name); return null;
  }
  const m = pick.m; let st = {x: pick.x, ys: serv.map(k => m.y[k]), y: sum(serv.map(k => m.y[k])) / serv.length};
  const pts = serv.map((k, i) => [[st.x + offs[i], st.ys[i], lineZ(E(mainId(k, m)), st.x + offs[i])]]), at = {};
  const move = (d, x1, y1) => {             // athwart between the beams; fore and aft below them
    const P = (i, x, y, h) => pts[i].push([x, y, deckZ(d, x) - h]);
    if (Math.abs(x1 - st.x) < .001) { put(d, 'hi', st.x - W, st.x + W, Math.min(...st.ys, y1), Math.max(...st.ys, y1)); offs.forEach((o, i) => { P(i, st.x + o, st.ys[i], HI); P(i, st.x + o, y1, HI); }); st = {x: st.x, y: y1, ys: offs.map(() => y1)}; return; }
    const sg = Math.sign(x1 - st.x) * Math.sign(y1 - st.y), ys = offs.map(o => y1 - sg * o);
    put(d, 'hi', st.x - W, st.x + W, Math.min(...st.ys, y1), Math.max(...st.ys, y1)); put(d, 'dip', Math.min(st.x, x1) - W, Math.max(st.x, x1) + W, y1 - W, y1 + W); soffit.push({d: below(d), m: Math.abs(x1 - st.x), w});
    offs.forEach((o, i) => { P(i, st.x + o, st.ys[i], HI); P(i, st.x + o, ys[i], HI); P(i, st.x + o, ys[i], DIP); P(i, x1 + o, ys[i], DIP); }); st = {x: x1, y: y1, ys};
  };
  move(hd, pick.s.x, pick.s.y);
  stops.forEach((q, n) => {
    if (n) {                                 // on to the next room: straight on if that will do
      const d = up ? q.d : above(q.d), diag = Math.max(...st.ys) - Math.min(...st.ys) > .02; let best = null; const see = (x, y, c) => { if (!best || c < best.c) best = {x, y, c}; };
      { const s = stand(q.d, st.x, st.y), ok = free(q.d, 'col', st.x - W, st.x + W, Math.min(...st.ys) - half, Math.max(...st.ys) + half) && free(d, 'thru', st.x - W, st.x + W, Math.min(...st.ys) - half, Math.max(...st.ys) + half); if (ok && s < Infinity) see(st.x, st.y, s + 1.2 * Math.hypot(q.x - st.x, q.y - st.y)); }
      for (let y = q.y - 1.6; y <= q.y + 1.6; y += .1) { if (Math.abs(y - st.y) < .3 + (diag ? w : 0)) continue; const s = stand(q.d, st.x, y); if (s < Infinity && colFree(q.d, st.x, y) && span(d, 'hi', st.x - W, st.x + W, y + Math.sign(st.y - y) * .0, st.y + Math.sign(y - st.y) * (half + .1 + (diag ? w / 2 : 0)))) see(st.x, y, s + .8 + 1.2 * Math.hypot(q.x - st.x, q.y - y)); }
      for (const s of spots(q)) { const c = s.c + 3; if (best && c >= best.c) break; if (Math.abs(s.x - st.x) < w + .35 || Math.abs(s.y - st.y) < .45 + (diag ? w : 0)) continue; if ('EFG'.includes(below(d)) && bulks(below(d), st.x, s.x).length) continue; if (colFree(q.d, s.x, s.y, true) && span(d, 'hi', st.x - W, st.x + W, s.y, st.y + Math.sign(s.y - st.y) * (half + .1 + (diag ? w / 2 : 0))) && span(d, 'dip', Math.min(st.x, s.x) - W, Math.max(st.x, s.x) + W, s.y - W, s.y + W)) see(s.x, s.y, c); }
      if (!best) { best = {x: st.x, y: st.y, c: 99}; note('column could not take its place', name + ' ' + q.d); }
      if (best.x !== st.x || best.y !== st.y) move(d, best.x, best.y);
    }
    const c = stand(q.d, st.x, st.y); at[q.d] = {x: st.x, y: st.y, ys: st.ys, cost: c};
    const ya = Math.min(...st.ys) - half, yb = Math.max(...st.ys) + half; put(q.d, 'col', st.x - W, st.x + W, ya, yb); for (const v of ['hi', 'dip']) { put(up ? above(q.d) ?? 'boat' : q.d, v, st.x - W, st.x + W, ya, yb); }
    if (c >= 40) note('column in a doorway, stair or reserve', `${name} ${q.d} ${r3(st.x)},${r3(st.y)}`); else if (c >= 6 && !inBay(st.x, st.y)) note('column in the open or against a public room wall', `${name} ${q.d} ${r3(st.x)},${r3(st.y)}`);
    if (n === stops.length - 1) serv.forEach((k, i) => pts[i].push([st.x + offs[i], st.ys[i], deckZ(q.d, st.x + offs[i]) + LEVEL[k]]));
  });
  const run = {}; serv.forEach((k, i) => {   // end each pipe at its last use
    const last = [...stops].reverse().find(q => load[k].decks.has(q.d)), P = pts[i];
    if (last !== stops.at(-1)) { const z = deckZ(last.d, at[last.d].x + offs[i]) + LEVEL[k]; let c = P.length; for (let n = 2; n < P.length; n++) if (up ? P[n][2] > z + .01 && P[n - 1][2] <= z + .01 : P[n][2] < z - .01 && P[n - 1][2] >= z - .01) { c = n; break; } P.length = c; P.push([at[last.d].x + offs[i], at[last.d].ys[i], z]); }
    run[k] = pipe({id: id(k, name), what: 'riser', from: [mainId(k, m)]}, k, bores[i], 'riser', P);
  });
  for (const [i, k] of serv.entries()) { const P = run[k].path; for (let n = 1; n < P.length; n++) thru(P[n - 1], P[n], w0[i] / 2 + .01); }
  for (const [d, a] of Object.entries(at)) for (const [i, o] of offs.entries()) mark(d, a.x + o, a.ys[i], 40);
  const laid = {name, at, run, serv, offs, main: m.n, trees: {}}; rows.push(laid); return laid;
}

// --- branches in a room: one tree of pipes for all fixtures of a stack on a deck --
const dist = new Float32Array(NX * NY), stampv = new Int32Array(NX * NY), prev = new Int32Array(NX * NY); let tick = 0;
function walk(d, x0, y0, tree, target, max = 90) {   // cheapest way low along the walls
  const g = grid(d), ov = over[d]; tick++; const heap = [], push = (c, k) => { let i = heap.push([c, k]) - 1; while (i) { const p = i - 1 >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t; };
  const s = gi(x0) * NY + gj(y0), e = [gi(target[0]), gj(target[1])], base = new Map(), set = (k, c, p) => { if (tree.block.has(k)) return; if (stampv[k] !== tick || c < dist[k]) { stampv[k] = tick; dist[k] = c; prev[k] = p; push(c, k); } };
  for (const [k, seg] of tree.cells) { base.set(k, {seg, c: .2}); set(k, .2, -1); }
  // The pipes leave the column side by side: a doorway beside its middle line bars that way as well.
  const barred = sy => [-2, -1, 0, 1, 2].some(a => [0, 1, 2, 3].some(b => g[s + a * NY + b * sy] === 200)), both = barred(-1) && barred(1);
  for (const sy of [-1, 1]) if (!tree.used.has(sy) && (both || !barred(sy))) for (const sx of [-1, 1]) { const k = s + 3 * sy + 3 * sx * NY, q = s + 3 * sy; if (!g[k] || !g[q] || g[q] === 200 || base.has(k)) continue; const c = .6 + .3 * ((g[k] === 1 ? 1 : 4) + (g[q] === 1 ? 1 : 4)); base.set(k, {sx, sy, c}); set(k, c, -1); }
  while (heap.length) {
    const [c, k] = pop(); if (c > dist[k] + 1e-6) continue; if (c > max) return null; const i = k / NY | 0, j = k % NY, b0 = prev[k] === -1 ? base.get(k) : null;
    if (Math.abs(i - e[0]) <= 2 && Math.abs(j - e[1]) <= 2 && !(b0?.seg)) { const P = [k]; let q = k; while (prev[q] !== -1) { q = prev[q]; P.push(q); } const root = base.get(q); if (P.length > 3) return {P: P.reverse(), root, c}; }
    const dir = b0 ? 0 : k - prev[k];
    for (const m of [1, -1, NY, -NY]) { const n = k + m, v = g[n]; if (!v || v === 200 /* a doorway is no way for a pipe */ ||Math.abs(gx(n / NY | 0) - x0) > 14 || m === -dir || b0 && !b0.seg && m === -b0.sx * NY) continue; set(n, c + G * (v + (ov?.[n] ?? 0)) + (!dir || m === dir ? 0 : .35), n === k ? -1 : k); }
  }
  return null;
}
const openRun = {}, doorRun = []; let taps = 0, found = 0;
function serveAll(laid, d, list, rescue) {
  const col = laid.at[d], tree = laid.trees[d] ??= {cells: new Map(), used: new Set(), block: new Set(), segs: []}, segs = tree.segs;
  for (const f of [...list].sort((a, b) => Math.hypot(a.at[0] - col.x, a.at[1] - col.y) - Math.hypot(b.at[0] - col.x, b.at[1] - col.y))) {
    const ks = laid.serv.filter(k => need(f).includes(k)); if (!ks.length) continue; taps++;
    const way = rescue ? walk(d, col.x, col.y, tree, f.at, 60) : walk(d, col.x, col.y, tree, f.at) ?? walk(d, col.x, col.y, tree, f.at, 220); if (rescue && !way) return false; if (!way) { note('no way in the room', f.id); continue; }
    found++; done.add(f.id); const seg = {f, ks: new Set(ks), own: new Set(ks), kids: [], ...way}; segs.push(seg);
    if (way.root.seg) { const p = way.root.seg; seg.parent = p; seg.cell = way.P[0]; p.kids.push(seg); for (let q = p, c = seg; q; c = q, q = q.parent) for (const k of ks) q.ks.add(k); } else tree.used.add(way.root.sy);
    way.P.forEach((k, i) => { if (i >= Math.max(1, way.P.length - 4) || tree.cells.has(k)) { if (!tree.cells.has(k)) tree.block.add(k); } else if (i || !way.root.seg) tree.cells.set(k, seg); });
    let open = 0, door = 0; for (const k of way.P) { const v = grid(d)[k]; if (v === 4) open += G; if (v === 200) door += G; }
    if (open > .8) (openRun[d] ??= []).push([f.id, r3(open)]); if (door > .15) doorRun.push(f.id);
  }
  { const o = over[d] ??= new Uint8Array(NX * NY); for (const k of [...tree.cells.keys(), ...tree.block]) o[k] = Math.max(o[k], 8); }   // others keep off this wall if they can
  return true;
}
function draw(laid, d) {
  const col = laid.at[d], segs = laid.trees[d].segs, XY = k => [gx(k / NY | 0), gy(k % NY)];
  for (const seg of segs) {
    const f = seg.f, own = [...seg.own].sort((a, b) => LEVEL[a] - LEVEL[b]), all = seg.P.map(XY), joints = {}, from = [];
    for (const k of [...seg.ks]) {
      const i = laid.serv.indexOf(k), z = x => deckZ(d, x) + LEVEL[k], mine = seg.own.has(k), kids = seg.kids.filter(q => q.ks.has(k));
      let cells = all; if (!mine) { const n = Math.max(...kids.map(q => seg.P.indexOf(q.cell))); cells = all.slice(0, n + 1); }
      let C = cells.filter((p, n, a) => !n || n === a.length - 1 || Math.abs((p[0] - a[n - 1][0]) * (a[n + 1][1] - p[1]) - (p[1] - a[n - 1][1]) * (a[n + 1][0] - p[0])) > 1e-6).map(p => [...p]);
      if (!seg.parent) { const x = col.x + laid.offs[i], y = col.ys[i], c = C[0]; const y1 = c[1]; const A = [[x, y], [x, y1]]; if (C.length > 1 && Math.abs(C[1][1] - c[1]) < .01) C = [...A, ...C.slice(1)]; else C = [...A, ...C]; }
      if (mine && C.length > 1) { const a = C.at(-2), b = C.at(-1), l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = own.indexOf(k), N = own.length, sh = l > .06 * N + .16 ? -n * .06 : (N - 1 - n) * .06; b[0] += Math.sign(r3(b[0] - a[0])) * sh; b[1] += Math.sign(r3(b[1] - a[1])) * sh; }
      const P = C.map(([x, y]) => [x, y, z(x)]); if (mine) { const b = C.at(-1); P.push([b[0], b[1], deckZ(d, b[0]) + TAP[f.kind]]); joints[k] = P.at(-1).map(r3); }
      const src = seg.parent ? id(k, 'to/' + seg.parent.f.id) : laid.run[k].id, units = (q => { const s = v => (v.own.has(k) ? UNITS[v.f.kind] : 0) + sum(v.kids.map(s)); return s(q); })(seg);
      const r = pipe({id: id(k, 'to/' + f.id), what: 'branch', from: [src]}, k, Math.max(mine ? MINB[f.kind] ?? 19 : 19, boreFor(units)), 'tap', P); if (mine) from.push(r.id);
    }
    thing({id: 'fresh/tap/' + f.id, sys: 'fresh', what: f.kind === 'wc' || f.kind === 'urinal' ? 'valve' : 'tap', at: Object.values(joints)[0], joints, from, part: f.model === 'missing' ? undefined : f.id, fails: ['cut'], evidence: f.evidence, note: f.kind + ', ' + f.class + ' class; the fixture has the status ' + f.status});
  }
}
// The plant list of `galleys` (board #583) takes the place of the plain sinks and pots of its rooms.
const FOOD = new Set(['sink', 'boilerPot', 'bubbler', 'plant']), galleyRooms = new Set(GAL.plant.map(p => p.room)), WORD = {freshCold: 'freshCold', freshHot: 'freshHot', salt: 'saltCold'};
const plant = GAL.plant.filter(p => p.needs.some(k => WORD[k])).map(p => ({id: p.id, kind: 'plant', deck: p.deck, room: p.room, class: 'service', at: p.at, needs: p.needs.map(k => WORD[k]).filter(Boolean), status: p.status, evidence: p.evidence, model: 'missing'}));
const FX = [...REG.fixtures.filter(f => !(galleyRooms.has(f.room) && ['sink', 'boilerPot', 'wash'].includes(f.kind))), ...plant].filter(f => !['tank', 'hydrant', 'ashEjector', 'scupper'].includes(f.kind));
const need = f => KEYS.filter(k => k === 'dw' ? FOOD.has(f.kind) && f.needs.includes('freshCold') : k === 'fc' && FOOD.has(f.kind) ? false : f.needs.includes(SV[k].name));
const byId = new Map(FX.map(f => [f.id, f])), done = new Set();
const mid = l => [sum(l.map(f => f.at[0])) / l.length, sum(l.map(f => f.at[1])) / l.length];
const loads = (list, serv) => Object.fromEntries(serv.map(k => { const u = list.filter(f => need(f).includes(k)); return [k, {n: sum(u.map(f => UNITS[f.kind])), min: Math.max(19, ...u.map(f => MINB[f.kind] ?? 19)), decks: new Set(u.map(f => f.deck))}]; }));
function group(name, list, drops) {
  const serv = ['dw', 'fc', 'sc', 'fh', 'sh'].filter(k => list.some(f => need(f).includes(k))); if (!serv.length) return;
  // stacks that reach B and C through boiler casing 2 or 3 take water from the rows under B
  const viaB = drops?.some(v => v.deck === 'D' && v.x > 116 && v.x < 156 && inBay(v.x, v.y)) && !serv.includes('dw');
  const decks = L.filter(d => list.some(f => f.deck === d)), go = (tag, ds, up, hd) => {
    if (!ds.length) return; const mine = list.filter(f => ds.includes(f.deck)), last = up ? ds[0] : ds.at(-1), stops = []; let p = null;
    for (let d = up ? hd : below(hd); ; d = up ? above(d) : below(d)) {
      const here = mine.filter(f => f.deck === d), c = here.length ? mid(here) : p ? [p.x, p.y] : mid(mine.filter(f => f.deck === (up ? ds.at(-1) : ds[0]))), w = up && !viaB ? drops?.find(v => v.deck === d) : null;
      let q; const reach = p && here.length ? Math.max(...here.map(f => Math.hypot(f.at[0] - p.x, f.at[1] - p.y))) : 0;
      if (p && stand(d, p.x, p.y) < 6 && reach < 3.6) q = {x: p.x, y: p.y};
      else if (w && d !== last && !(here.length && beside(d, w.x, w.y))) q = {x: w.x, y: w.y};
      else q = wallPoint(d, ...(p && reach < 6 ? [(c[0] + p.x) / 2, (c[1] + p.y) / 2] : c), 2.4, c) ?? {x: c[0], y: c[1]};
      if (hd === 'D' && !stops.length && q.x < 11.3) q.x = 11.45;
      p = {d, ...q}; stops.push(p); if (d === last) break;
    }
    const laid = lay(name + tag, serv.filter(k => mine.some(f => need(f).includes(k))), loads(mine, serv), stops, up, hd); if (!laid) return;
    for (const d of ds) serveAll(laid, d, mine.filter(f => f.deck === d));
  };
  const hd = viaB ? 'B' : 'D';
  go('', decks.filter(d => ix(d) <= ix(hd)), true, hd);
  if (viaB) go('/c', decks.filter(d => d === 'C' || d === 'D'), false, 'B');
  go('/low', decks.filter(d => ix(d) > ix('D')), false, 'D');
}
const order = [...REG.stacks].sort((a, b) => b.count - a.count);
for (const s of order) group((s.kind === 'soil' ? 'soil-' : 'wash-') + s.id, s.members.map(m => byId.get(m)).filter(f => f && need(f).length), s.way.drops);
{ // galley plant, and whatever belongs to no stack: by room, not more than 5 m across
  const open = FX.filter(f => need(f).length && f.kind !== 'pool' && (f.kind === 'plant' || !f.stack)); let n = 0;
  while (open.length) { const g = [open.shift()]; for (let i = open.length - 1; i >= 0; i--) if (open[i].room === g[0].room && Math.hypot(open[i].at[0] - g[0].at[0], open[i].at[1] - g[0].at[1]) < 5) g.push(...open.splice(i, 1)); group('galley-' + ++n, g, null); }
}
const joined = []; // what found no way of its own joins the nearest column that has all it needs
for (const f of FX) {
  const ks = need(f); if (!ks.length || done.has(f.id) || f.kind === 'pool') continue; const far = l => Math.hypot(l.at[f.deck].x - f.at[0], l.at[f.deck].y - f.at[1]);
  const has = (l, k) => { const z = deckZ(f.deck, l.at[f.deck].x) + LEVEL[k], P = l.run[k]?.path; return P && Math.min(...P.map(p => p[2])) < z + .01 && Math.max(...P.map(p => p[2])) > z - .01; };
  for (const l of rows.filter(l => l.at[f.deck] && ks.every(k => has(l, k)) && far(l) < 16).sort((a, b) => far(a) - far(b)).slice(0, 9)) if (serveAll(l, f.deck, [f], true)) { joined.push(f.id + ' to ' + l.name); break; }
}
for (const l of rows) for (const d of Object.keys(l.trees)) draw(l, d);
// Ways set by hand where the rule finds none past a doorway: [run, which corner, where it must
// be, the corners before it]. If the rule comes to lay the run otherwise, this list stops the
// tool: look at the run again. tests/fresh-plumbing-rule.test.js counts what goes through doors.
const BY_HAND = [
  // The hot riser comes up at the very jamb of the door between B-15 and B-17; it goes aft first, over the end of the cold one.
  ['fresh/hot/to/B/cabin-b-15/wash-2', 1, [194.23, -9.5], [[194.1, -9.8], [194.1, -9.5]]],
];
for (const [run, i, [x, y], by] of BY_HAND) {
  const e = ids.get(run), p = e?.path[i]; if (!p || Math.hypot(p[0] - x, p[1] - y) > .02) throw Error(`by hand: ${run} no longer has its corner ${i} at ${x}, ${y}`);
  e.path.splice(i, 1, ...by.map(q => [...q, p[2]])); e.note = 'Led by hand past a doorway';
}

// --- fixtures of their own: hydrants, pool, officers' tank ----------------------
// The hydrants and their pipes are laid by fire-gear-runs.mjs since 25 December 2026: this rule set them in
// cabins. Its entries (`laid: 'fire'`) are kept when this list is written. `--old-hydrants` lays the old ones.
const stations = {}; if (process.argv.includes('--old-hydrants')) for (const f of REG.fixtures) if (f.kind === 'hydrant') (stations[f.id.match(/-(\d+[ps])$/)[1]] ??= []).push(f);
let hyd = 0; const hydNo = [];
for (const [key, list] of Object.entries(stations)) {
  const side = key.endsWith('p') ? 1 : -1, x0 = +key.slice(0, -1), decks = L.filter(d => list.some(f => f.deck === d)), top = decks[0]; let best = null;
  const port = side > 0 && x0 > 103, main = port ? 'salt/fire/port' : x0 < 88 ? 'salt/fire/m5' : 'salt/fire/m4', ymOf = x => port ? yFP : x < JX.fire ? yWS.fire : yST.fire;
  if (x0 < 12 || x0 > 214) { for (const f of list) hydNo.push(f.id); note('hydrant beyond the ends of the fire main', key); continue; }
  for (let x = x0 - 3; x <= x0 + 3; x += .1) { if (frames.some(f => Math.abs(f - x) < .12) || x < 11.6 || x > 213.2 || port && x < 103.8 || Math.abs(x - 88.4) < .5 || Math.abs(x - JX.fire) < .3) continue; const ym = ymOf(x), colOk = (d, x, y) => free(d, 'col', x - .06, x + .06, y - .06, y + .06);
    for (let y = 2; y < 13.6; y += .1) { const Y = side * y; if (Math.abs(Y - ym) < .35 || !['D', 'E'].some(d => colOk(d, x, Y)) || boxed('D', x - .06, x + .06, Math.min(Y, ym), Math.max(Y, ym)) || !free('D', 'hi', x - .06, x + .06, Math.min(Y, ym), Math.max(Y, ym)) || crossHole('D', x - .06, x + .06, Math.min(Y, ym), Math.max(Y, ym))) continue;
      let n = 0, c = Math.abs(x - x0) * .3 + Math.abs(y - 6) * .2; for (const d of ['D', 'C', 'B', 'A']) { if (ix(d) < ix(top)) break; const s = stand(d, x, Y); if (s >= 40 || !colOk(d, x, Y)) break; c += s; n++; } let m = 0; for (const d of ['E', 'F']) { if (!decks.includes(d)) break; const s = stand(d, x, Y); if (s >= 40 || !colOk(d, x, Y)) break; c += s; m++; }
      const v = -(n + m) * 30 + c; if (!best || v < best.v) best = {v, x, y: Y, n, m}; } }
  if (!best || !(best.n + best.m)) { for (const f of list) hydNo.push(f.id); note('no place for a fire riser', key); continue; }
  const {x, y} = best, ym = ymOf(x), zt = deckZ('D', x) - HI, zm = lineZ(E(main), x);
  const got = [...['D', 'C', 'B', 'A'].slice(0, best.n), ...['E', 'F'].slice(0, best.m)].filter(d => decks.includes(d)), ups = got.filter(d => ix(d) <= ix('D')).sort((a, b) => ix(a) - ix(b)), dn = got.filter(d => ix(d) > ix('D')).sort((a, b) => ix(b) - ix(a));
  const head = [[x, ym, zm], [x, ym, zt], [x, y, zt]]; let a, b;
  if (ups.length) a = pipe({id: 'salt/fire/up-' + key, sys: 'salt', what: 'riser', from: [main]}, 'fire', 64, 'riser', [...head, [x, y, deckZ(ups[0], x) + 1.1]]);
  if (dn.length) b = pipe({id: 'salt/fire/low-' + key, sys: 'salt', what: 'riser', from: [a ? a.id : main]}, 'fire', 64, 'riser', a ? [[x, y - side * .3 * Math.sign(side * (y - ym) || 1), zt], [x, y - side * .3 * Math.sign(side * (y - ym) || 1), deckZ(dn[0], x) + 1.1]] : [...head, [x, y, deckZ(dn[0], x) + 1.1]]);
  for (const e of [a, b]) if (e) occupy(e.path, .05);
  for (const d of got) { const e = ix(d) <= ix('D') ? a : b, f = list.find(q => q.deck === d), p = e.path.at(-1); thing({id: 'salt/hydrant/' + f.id, sys: 'salt', what: 'valve', at: [p[0], p[1], r3(deckZ(d, x) + 1.1)], from: [e.id], evidence: 'US report, Smith: a hydrant on the deck; no list. Pattern: Shipbuilder 1907, Mauretania', note: 'Number and place by rule. Reducing bore to the valve 64 mm'}); hyd++; }
  for (const f of list) if (!got.includes(f.deck)) hydNo.push(f.id);
}
{ // the swimming bath: cold salt from the starboard row, steam coil on its wall
  const p = plan.baths.pool, x = 171.75, y = -8.3, z = deckZ('D', x) - HI, zF = deckZ('E', x) - LO, k = 'sc', bay = frames.filter(f => f < x).at(-1) + .35;
  pipe({id: 'salt/cold/pool', what: 'branch', from: ['salt/cold/main-s'], note: 'Down in the wall abaft the bath, over its after end'}, k, 76, 'main', [[bay, yST.sc, lineZ(E('salt/cold/main-s'), bay)], [bay, yST.sc, z], [bay, y, z], [bay, y, zF], [bay, -10.7, zF], [bay, -10.7, 11.75], [p.a + .1, -10.7, 11.75]]);
  thing({id: 'salt/cold/pool-inlet', sys: 'salt', what: 'outlet', at: [r3(p.a + .1), -10.7, 11.75], from: ['salt/cold/pool'], needs: ['ext:steam/pool-coil'], evidence: 'Lome 1911-12 (Olympic): filtered salt water, by pumps and gravity, constant flow, steam coil', note: 'Size .076 fills 62 m3 in about 2 h at 2 m/s. Place of the inlet inferred'}); done.add('add/F/pool-41');
}
{ // officers' tank on the roof abaft funnel 1
  const f1 = plan.funnels.stack.find(f => f.id === 'funnel 1'), x = 179.85, y = -2.6, zt = f1.z0 + .35, m = E('fresh/cold/main-s');
  pipe({id: 'fresh/cold/officers-rise', what: 'riser', from: ['fresh/cold/main-s'], note: 'Casing 1, reserve #266. Works only while the pump runs: the tank stands above those aft'}, 'fc', 38, 'riser', [[x, yST.fc, lineZ(m, x)], [x, yST.fc, deckZ('D', x) - HI], [x, y, deckZ('D', x) - HI], [x, y, zt], [x, -2.35, zt]]);
  thing({id: 'fresh/cold/officers-tank', sys: 'fresh', what: 'tank', at: [r3(f1.x - 4.49), -1.4, r3(zt + .35)], joints: {in: [x, -2.35, r3(zt)]}, from: ['fresh/cold/officers-rise'], evidence: 'Titanic: the ship magnificent, pages b126 and b146: drawings with scale', note: 'Horizontal cylinder athwart, 1.0 by 1.9 m, about 1.4 m3. Not in the model. Place measured on a drawing, form drawn after Titanic by its authors'});
}

// --- checks ---------------------------------------------------------------------
const runs = out.filter(e => e.path), segs = [];
const pd = (p, a, b) => { const v = [0, 1, 2].map(i => b[i] - a[i]), t = Math.max(0, Math.min(1, sum(v.map((q, i) => q * (p[i] - a[i]))) / (sum(v.map(q => q * q)) || 1))); return Math.hypot(...v.map((q, i) => a[i] + t * q - p[i])); };
let shortLegs = 0, badLinks = 0; const cross = {}, shell = [];
for (const e of runs) {
  const P = e.path, turn = i => { if (i < 1 || i > P.length - 2) return 0; const a = [0, 1, 2].map(k => P[i][k] - P[i - 1][k]), b = [0, 1, 2].map(k => P[i + 1][k] - P[i][k]); return Math.acos(Math.max(-1, Math.min(1, sum(a.map((v, k) => v * b[k])) / Math.hypot(...a) / Math.hypot(...b)))); }, tan = i => { const t = turn(i); return t < .053 ? 0 : t > 3 ? 9 : e.bend * Math.tan(t / 2); };
  let bad = false; e.through = [];
  for (let i = 1; i < P.length; i++) {
    const [a, b] = [P[i - 1], P[i]], len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (tan(i - 1) + tan(i) > len + .002) bad = true; segs.push({e, a, b, r: e.size / 2});
    if (Math.abs(a[2] - b[2]) > .4 && Math.abs(a[0] - b[0]) < .01) for (const d of L) { const z = deckZ(d, a[0]) - .05; if ((a[2] - z) * (b[2] - z) < 0 && z > 6.5) e.through.push({what: 'deck ' + d, at: [a[0], a[1], r3(z)], by: 'deck piece', d: r3(e.size + .06)}); }
    if (Math.abs(a[0] - b[0]) > .02) { const m = (a[2] + b[2]) / 2, x = (a[0] + b[0]) / 2, d = L.find(q => q !== 'boat' && m > deckZ(q, x) && m < deckZ(above(q), x)); if (d) for (const [k, v] of bulks(d, a[0], b[0])) if (Math.abs(a[0] - v) > .001) { e.through.push({what: 'bulkhead ' + k, at: [v, r3(a[1]), r3(a[2] + (b[2] - a[2]) * (v - a[0]) / (b[0] - a[0]))], by: 'flanged piece', d: r3(e.size + .1)}); (cross[k + ' on ' + d] ??= new Set()).add(e.id); } }
    for (const p of [a, b]) if (p[2] < deckZ('B', p[0]) && p[2] > 7 && Math.abs(p[1]) > deckHalf(L.find(d => p[2] > deckZ(d, p[0])) ?? 'G', p[0]) - .1) shell.push(e.id);
  }
  if (bad) { shortLegs++; e.note = (e.note ? e.note + '. ' : '') + 'A leg is too short for its bends: needs a tee or special casting'; }
  if (!e.through.length) delete e.through;
}
const EXT = /^(sea|tank|ext:|fresh\/pumps$|salt\/(sanitary|fire)-pump$)/, joint = (t, p, tol = .011) => t.path ? t.path.some((q, i) => i && pd(p, t.path[i - 1], q) < tol) : Object.values(t.joints ?? {at: t.at}).some(q => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < tol);
const missed = []; for (const e of out) for (const f of e.from ?? []) { if (EXT.test(f)) continue; const s = ids.get(f); if (!s) { missed.push(e.id + ' < ' + f + ' none'); continue; } const pts = e.path ? [e.path[0], e.path.at(-1)] : Object.values(e.joints ?? {at: e.at}); const ok = e.path ? pts.some(p => joint(s, p)) : s.path ? pts.some(p => joint(s, p)) : false; if (!ok) { badLinks++; missed.push(e.id + ' < ' + f); } }
const alive = new Set(out.filter(e => e.from.some(f => EXT.test(f))).map(e => e.id)); for (let n = -1; n !== alive.size;) { n = alive.size; for (const e of out) if (!alive.has(e.id) && e.from.some(f => alive.has(f))) alive.add(e.id); }
// my pipes against each other and against the reserves
const key = (x, y) => Math.floor(x) + ',' + Math.floor(y), bins = new Map(), linked = (a, b) => a.from?.includes(b.id) || b.from?.includes(a.id) || a.from?.some(f => b.from?.includes(f) && a.what === 'main');
const sd = (p1, q1, p2, q2) => { let m = 9; for (const [p, a, b] of [[p1, p2, q2], [q1, p2, q2], [p2, p1, q1], [q2, p1, q1]]) m = Math.min(m, pd(p, a, b)); const u = q1.map((v, i) => v - p1[i]), v = q2.map((w, i) => w - p2[i]), w = p1.map((t, i) => t - p2[i]), A = sum(u.map(t => t * t)), B2 = sum(u.map((t, i) => t * v[i])), C = sum(v.map(t => t * t)), D = sum(u.map((t, i) => t * w[i])), F = sum(v.map((t, i) => t * w[i])), q = A * C - B2 * B2; if (q > 1e-9) { const s = (B2 * F - C * D) / q, t = (A * F - B2 * D) / q; if (s >= 0 && s <= 1 && t >= 0 && t <= 1) m = Math.min(m, Math.hypot(...w.map((r, i) => r + s * u[i] - t * v[i]))); } return m; };
const self = new Map(); let seen = new Set();
for (const s of segs) { const c = new Set(); const n = Math.ceil(Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) / .5) || 1; for (let i = 0; i <= n; i++) { const x = s.a[0] + (s.b[0] - s.a[0]) * i / n, y = s.a[1] + (s.b[1] - s.a[1]) * i / n; for (const [p, q] of [[.15, .15], [-.15, .15], [.15, -.15], [-.15, -.15]]) c.add(key(x + p, y + q)); } s.c = c; for (const k of c) { for (const t of bins.get(k) ?? []) { if (t.e === s.e || linked(s.e, t.e) || Math.min(s.a[2], s.b[2]) - .2 > Math.max(t.a[2], t.b[2]) || Math.max(s.a[2], s.b[2]) + .2 < Math.min(t.a[2], t.b[2])) continue; const m = sd(s.a, s.b, t.a, t.b); if (m < s.r + t.r - .004) self.set([s.e.id, t.e.id].sort().join(' x '), r3(s.r + t.r - m)); } (bins.get(k) ?? bins.set(k, []).get(k)).push(s); } }
const boxes = {}; const stackHits = new Set();
for (const s of segs) for (const {id: n, who, box: b} of TAKEN) { let hit = false; const k = Math.max(1, Math.ceil(Math.hypot(...s.a.map((v, i) => s.b[i] - v)) / .1)); for (let i = 0; i <= k && !hit; i++) { const p = s.a.map((v, j) => v + (s.b[j] - v) * i / k); hit = p[0] + s.r > b[0] && p[0] - s.r < b[3] && p[1] + s.r > b[1] && p[1] - s.r < b[4] && p[2] + s.r > b[2] && p[2] - s.r < b[5]; } if (hit) (boxes['#' + n + ' ' + who] ??= new Set()).add(s.e.id); }
// the drains as plumbing-waste laid them, by centre line
for (const st of WASTE) { const P = st.path, r = st.size.d / 2; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .5) || 1, c = new Set(); for (let q = 0; q <= n; q++) c.add(key(a[0] + (b[0] - a[0]) * q / n, a[1] + (b[1] - a[1]) * q / n)); for (const k of c) for (const t of bins.get(k) ?? []) if (sd(a, b, t.a, t.b) < r + t.r - .004) stackHits.add(st.id + ' x ' + t.e.id); } }
// in sight: the rule of plumbing-waste. Bare overhead (runs/ceilings.json) in crew, third-class and working rooms
const LOOK = new Map(read('ceilings.json').rooms.map(r => [r.id, r])), WHERE = new Map(), sight = {runs: 0, metres: 0};
const bare = (d, x, y) => { const k = d + Math.round(x * 4) + ',' + Math.round(y * 4); let v = WHERE.get(k); if (v === undefined) { const R = roomAt(d, x, y), o = R && LOOK.get(R.id); WHERE.set(k, v = !!o && o.type === 'bare' && (/crew|third-class|convertible|machinery/.test(o.kind) || /baths, closets/.test(o.kind) && /crew|third|firem|seam|steward|cook|waiter|greaser|engineer/i.test(R.id + R.name + R.purpose))); } return v; };
for (const e of runs) {
  const s = []; let m = 0, on = null; for (let i = 1; i < e.path.length; i++) { const [a, b] = [e.path[i - 1], e.path[i]], n = Math.hypot(...a.map((v, k) => b[k] - v)); for (let t = 0; t < n; t += .25) { const [x, y, z] = a.map((v, k) => v + (b[k] - v) * t / n), d = L.find(q => q !== 'boat' && deckZ(q, x) < z), v = !!d && z < deckZ(above(d), x) && bare(d, x, y); if (v) on ??= m + t; else if (on !== null) { s.push([r3(on), r3(m + t)]); on = null; } } m += n; }
  if (on !== null) s.push([r3(on), r3(m)]); e.seen = s.filter(v => v[1] - v[0] > .3); if (e.seen.length) { sight.runs++; sight.metres += sum(e.seen.map(v => v[1] - v[0])); }
}
// static head: tap against the surface in its tank
const surf = {}; for (const k of KEYS) surf[k] = r3(deckZ(k === 'sh' ? 'A' : 'boat', TK[k].x) + 1.8); surf.sh = surf.sc;
const head = {}, low = []; for (const e of out) if (e.id.startsWith('fresh/tap/')) for (const [k, p] of Object.entries(e.joints)) { const h = surf[k] - p[2], d = e.id.split('/')[2]; const q = (head[d] ??= {})[k] ??= {min: 99, n: 0, under1: 0}; q.n++; q.min = r3(Math.min(q.min, h)); if (h < 1) { q.under1++; low.push([k, e.id.slice(10), r3(h)]); } }
const missing = FX.filter(f => need(f).length && !done.has(f.id)).map(f => f.id);
const pieces = {}; for (const e of runs) pieces[e.what] = (pieces[e.what] ?? 0) + 1; for (const e of out) if (!e.path) pieces[e.what] = (pieces[e.what] ?? 0) + 1;
const length = {}; for (const e of runs) { const l = sum(e.path.slice(1).map((p, i) => Math.hypot(p[0] - e.path[i][0], p[1] - e.path[i][1], p[2] - e.path[i][2]))); const k = e.sys + ' ' + e.what; length[k] = r3((length[k] ?? 0) + l); }
const report = {
  entries: out.length, runs: runs.length, points: sum(runs.map(e => e.path.length)), pieces, length,
  taps: {wanted: FX.filter(f => need(f).length).length, laid: found + 1, notLaid: missing.length, joinedToNeighbour: joined.length},
  hydrants: {wanted: REG.fixtures.filter(f => f.kind === 'hydrant').length, laid: hyd}, unreached: out.filter(e => !alive.has(e.id)).length, badLinks, shortLegs, outsideShell: new Set(shell).size,
  bulkheads: Object.fromEntries(Object.entries(cross).map(([k, v]) => [k + (LISTED[k.at(-1)]?.includes(k[0]) ? '' : ' (not listed)'), v.size])),
  ownClashes: self.size, reserves: Object.fromEntries(Object.entries(boxes).map(([k, v]) => [k, v.size])), drainClashes: stackHits.size,
  problems: Object.fromEntries(Object.entries(problems).map(([k, v]) => [k, v.length])), openFloor: Object.fromEntries(Object.entries(openRun).map(([d, l]) => [d, l.length])), acrossDoors: doorRun.length,
  soffits: {number: soffit.length, metres: r3(sum(soffit.map(s => s.m)))}, seen: {runs: sight.runs, metres: Math.round(sight.metres)}, surf, head,
};
console.log(JSON.stringify(report, null, 1));
if (process.argv.includes('--list')) console.log(JSON.stringify({problems, missed: missed.slice(0, 30), missing, self: [...self].slice(0, 80), boxes: Object.fromEntries(Object.entries(boxes).map(([k, v]) => [k, [...v].slice(0, 12)])), hydNo, low: low.slice(0, 60), cross: Object.fromEntries(Object.entries(cross).map(([k, v]) => [k, [...v]]))}, null, 1));
if (!DROP) {
  const file = {who: 'plumbing-fresh', note: 'Fresh, drinking and salt water from the delivery flange of the pumps to the taps, made by fresh/crew/tools/plumbing-fresh-runs.mjs. Shape: RULES.md section 5. Laid by rule: every route is inferred. Checked for links, bends, decks, bulkheads and against the register of drains and the reserves on the board, not against built geometry.', external: ['tank', 'fresh/pumps', 'salt/sanitary-pump', 'salt/fire-pump', 'ext:steam/aux', 'ext:steam/pool-coil'], report, open: {problems, hydrantsNotLaid: hydNo, lowHead: low, acrossDoors: doorRun, openFloor: openRun, ownClashes: [...self], drainClashes: [...stackHits], reserves: Object.fromEntries(Object.entries(boxes).map(([k, v]) => [k, [...v]]))}};
  writeFileSync(TO ?? new URL('../runs/plumbing-fresh.json', import.meta.url),'{\n' + Object.entries(file).map(([k, v]) => JSON.stringify(k) + ': ' + JSON.stringify(v)).join(',\n') + ',\n"entries": [\n' + [...out, ...JSON.parse(readFileSync(new URL('../runs/plumbing-fresh.json', import.meta.url), 'utf8')).entries.filter(e => e.laid === 'fire')].map(e => JSON.stringify(e)).join(',\n') + '\n]}\n');
}
