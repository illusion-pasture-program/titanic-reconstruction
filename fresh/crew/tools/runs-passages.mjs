// Lays what ran in sight along the finished first-class passages of B where nobody sees it. Only on a copy:
//
//   FRESH_PASSAGE=B FRESH_RUNS=<folder with a copy> node fresh/crew/tools/runs-passages.mjs
//
// Both long passages of B, from the restaurant's reception to the first-class entrance (x 95.3 to 155.5). Then runs-passages-ease.mjs, then runs-passages-bends.mjs.
// Every course is INFERRED, as it was before; no plan of these runs is known to us. What is known is the cove
// that could be taken off to reach wires and pipes behind it (ship/frieze.mjs). The rules:
//   feeders      fore and aft behind the cove of either wall, under the feet of the beams: no steel is cut. They leave the
//                tray in the reception and take it up again in the entrance, on the far side of the end walls
//   fuse boxes   let into the partition beside which they stood, so that their cables end in it
//   cabin cables athwart over the panel of the ceiling, between two beams; fore and aft in the hollow of the wall
//   air          athwart in flat ducts over the panel, between two beams, .058 deep; the mains lie over the
//                wardrobes outboard of the inner cabins, where they cross no passage
// The lamps keep their places. A list that was laid anew in another way stops the tool.
// Starboard is laid like port: its runs are turned over the centre line, laid, and turned back. So y is counted outboard here.
import {readFileSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs'; // refuses the live lists
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {RUNS_AT} from '../../ship/networks.mjs';
import {deckZ} from '../../ship/plan.mjs';
import {footOver} from '../../ship/overhead.mjs';
import {baysOf} from '../../ship/passage-lamps.mjs';

const dir = fileURLToPath(RUNS_AT); if (resolve(dir) === resolve(fileURLToPath(new URL('../runs/', import.meta.url)))) { console.error('Prepare it on a copy: FRESH_RUNS=<folder>'); process.exit(1); }
const D = 'B', IN = 3.169, OUT = 4.461, LINE = [3.12, 4.51], TOP = 2.608, FOOT = 2.465, X0 = 95.3, X1 = 155.55;
const r4 = v => +v.toFixed(4), at = (x, y, h) => [r4(x), r4(y), r4(deckZ(D, x) + footOver(D, x) - FOOT + h)], high = p => p[2] - deckZ(D, p[0]) - footOver(D, p[0]) + FOOT;
const B = baysOf(D), bay = x => B.reduce((p, q) => Math.abs(q - x) < Math.abs(p - x) ? q : p), L = v => [v].flat().filter(Boolean);
const read = n => JSON.parse(readFileSync(resolve(dir, n + '.json'), 'utf8')), need = (l, id) => { const e = l.find(q => q.id === id); if (!e) throw Error(`${id} is not in its list any more: laid anew? Look at it before this is used again`); return e; };
const cut = (P, x) => { const i = P.findIndex((p, k) => k && (P[k - 1][0] - x) * (p[0] - x) <= 0 && Math.abs(p[0] - P[k - 1][0]) > 1e-6); if (i < 0) throw Error(`no point at x ${x}`); const [a, b] = [P[i - 1], P[i]], t = (x - a[0]) / (b[0] - a[0]); return {i, p: a.map((v, k) => r4(v + (b[k] - v) * t))}; };
// No corner twice, and none from which a run would only turn back on itself.
const tidy = P => { let Q = P.filter((p, i) => !i || Math.hypot(...p.map((v, k) => v - P[i - 1][k])) > .004); for (let i = 1; i < Q.length - 1; i++) { const u = Q[i].map((v, k) => v - Q[i - 1][k]), w = Q[i + 1].map((v, k) => v - Q[i][k]); if (u.reduce((s, v, k) => s + v * w[k], 0) < -.995 * Math.hypot(...u) * Math.hypot(...w)) { Q.splice(i, 1); i = Math.max(0, i - 2); } } return Q; };
// A bend for each corner, no wider than its legs allow.
const bends = (P, r) => P.slice(1, -1).map((p, i) => { const a = P[i], b = P[i + 2], u = p.map((v, k) => v - a[k]), v = b.map((q, k) => q - p[k]), m = Math.hypot(...u), n = Math.hypot(...v), c = Math.max(-1, Math.min(1, u.reduce((s, q, k) => s + q * v[k], 0) / m / n)), t = Math.tan(Math.acos(c) / 2); return t < .02 ? 0 : r4(Math.min(r, .47 * Math.min(m, n) / t)); });
// `open`: the metres along a cable that hang free and get a casing. Counted anew: only what stayed where it was open before.
const nearTo = (p, P, d) => P.some((b, i) => { if (!i) return false; const a = P[i - 1], u = b.map((v, k) => v - a[k]), t = Math.max(0, Math.min(1, u.reduce((s, v, k) => s + v * (p[k] - a[k]), 0) / (u.reduce((s, v) => s + v * v, 0) || 1))); return Math.hypot(...p.map((v, k) => v - a[k] - u[k] * t)) < d; });
const between = (P, a, b) => { const out = []; let s = 0; for (let i = 1; i < P.length; i++) { const l = Math.hypot(...P[i].map((v, k) => v - P[i - 1][k])), t0 = Math.max(0, (a - s) / l), t1 = Math.min(1, (b - s) / l); if (t1 > t0) for (const t of [t0, t1]) out.push(P[i - 1].map((v, k) => v + (P[i][k] - v) * t)); s += l; } return out; };
const reopen = (open, was, P) => { const O = open.map(([a, b]) => between(was, a, b)).filter(q => q.length > 1), out = []; let s = 0; for (let i = 1; i < P.length; i++) { const l = Math.hypot(...P[i].map((v, k) => v - P[i - 1][k])), n = Math.max(1, Math.ceil(l / .05)); for (let j = 0; j < n; j++) { const p = P[i - 1].map((v, k) => v + (P[i][k] - v) * (j + .5) / n), a = s + l * j / n, b = s + l * (j + 1) / n; if (!O.some(q => nearTo(p, q, .015))) continue; const last = out.at(-1); if (last && a - last[1] < 1e-6) last[1] = b; else out.push([a, b]); } s += l; } return out.map(q => q.map(v => +v.toFixed(3))); };
const lay = (e, P) => { const r = Math.max(...L(e.bend), .02), was = e.path; e.path = tidy(P); if (e.open) e.open = reopen(e.open, was, e.path); if (e.bend !== undefined) { const one = typeof e.bend === 'number', B = bends(e.path, r); e.bend = one && L(B).every(b => !b || b > .95 * r) ? r : B; } };

const el = read('electrical'), E = el.entries, cab = read('electrical-cabins'), C = cab.entries ?? cab.runs, signs = read('signs-wires'), G = signs.entries;
const air = read('ventilation'), fresh = read('plumbing-fresh'), W = fresh.entries ?? fresh.runs, waste = read('plumbing-waste'), WASTE = waste.runs, vents = new Set(), WAS = new Map(C.map(e => [e.id, e.path?.map(p => [...p])])); let ducked = 0;
const V = air.groups.find(g => g.entries.some(e => e.id === 'air/duct/B-fresh-1349')).entries, ducts = () => air.groups.flatMap(g => g.entries);
// Over the centre line and back. Two runs that meet may share a point: it is turned once only.
const turn = () => { const done = new Set(), f = p => { if (done.has(p)) return; done.add(p); p[1] = p[1] ? -p[1] : 0; }; for (const l of [E, C, G, W, WASTE, ducts(), waste.ventEnds]) for (const e of l) { e.path?.forEach(f); if (e.at) f(e.at); if (e.joints) Object.values(e.joints).forEach(j => Array.isArray(j) && typeof j[0] === 'number' && f(j)); for (const t of [e.through, e.fitting].flat()) if (Array.isArray(t?.at)) f(t.at); } };

// ---- what differs between the sides -------------------------------------------------------------
// slots: [cove, from the face of its wall, over the floor], found so that no two touch behind the cove, on the way there from the
//   tray, or where one leaves past the others.
// ways: [x where it leaves the cove, its way on from there at the height h it has, how many corners of its old way are dropped]
// boxes: where each fuse box stands now. x or y: the line of the partition; dx, dy: along it
// own: feeders that lie beside the tray and not in it: [id, slot, where its old way is left and met again, how it goes over the others to the cove, where it leaves its slot, and back]
const SIDES = {
  p: {
    slots: {
      'A-D-C-p': ['out', .1388, 2.3961], 'A-E-D-p': ['in', .1505, 2.4162], 'boat-E-D-p': ['in', .0951, 2.4264], 'B-E-D-p': ['in', .1219, 2.4325], 'roof-fans-1': ['in', .0437, 2.3403], 'A-F-E-p': ['in', .1653, 2.4485], 'B-F-E-p': ['out', .1460, 2.4400],
      wireless: ['out', .1815, 2.4460], 'A-G-F-p': ['in', .1800, 2.4216], 'boat-G-F-p': ['in', .2000, 2.4495], 'B-G-F-p': ['out', .1101, 2.4380], 'boat-H-G-p': ['in', .0183, 2.4083], 'A-H-G-p': ['in', .0188, 2.4395], 'roof-fans-2': ['out', .0730, 2.3730],
      'B-H-G-p': ['out', .0801, 2.4226], 'A-J-H-p': ['out', .0229, 2.3175], 'B-J-H-p': ['out', .0525, 2.4387], 'A-K-J-p': ['out', .0200, 2.4171], 'B-K-J-p': ['out', .0200, 2.3806],
    }, em: ['in', .0542, 2.4424], heat: [['el/feeder/cable/heat-A-s-2', ['in', .1181, 2.3839]]], own: [],
    ways: {
      'boat-L-K-p': [null, () => [[93.7, 3.6, 2.235], [94.0, 2.75, 2.2], [95.5, 2.75, 2.2], [95.5, .36, 2.223]], 2], 'B-L-K-p': [null, () => [[94.4, 4.512, 2.2], [96.5, 4.512, 2.2], [96.5, 4.512, 1.84]], 99],
      'B-K-J-p': [107.05, h => [[107.05, 4.53, h], [107.006, 4.8, h - .1], [107.006, 4.8, 1.84]], 99], 'A-K-J-p': [110.80, h => [[110.80, 4.56, h], [110.80, 4.75, h], [110.80, 4.75, TOP], [111.30, 4.75, TOP], [111.30, 4.75, 4.633]] /* between two beams to its box on A */, 99],
      'B-J-H-p': [122.625, h => [[122.625, 4.538, h], [122.625, 4.538, 2.3], [122.625, 5.06, 2.3], [122.601, 5.06, 1.84]], 99], 'A-J-H-p': [123.60, h => [[123.60, 4.51, h], [123.60, 4.51, 2.27], [123.60, 7.2, 2.27], [123.60, 7.3, 2.22], [123.60, 7.878, 2.22], [123.60, 7.878, 4.23]], 4],
      'B-H-G-p': [140.56, h => [[140.56, 4.51, h], [140.56, 5.06, h - .08], [140.559, 5.06, 1.84]], 99], 'roof-fans-2': [139.71, h => [[139.71, 4.475, h], [139.71, 4.7, 2.385], [139.71, 6.55, 2.385]], 3],
      'A-H-G-p': [141.20, h => [[141.2, 1.06, h]], 5], 'boat-H-G-p': [144.30, h => [[144.3, 2.66, h]], 2], 'B-G-F-p': [154.6, h => [[154.6, 4.512, h], [154.6, 4.512, 1.84]], 99],
    },
    boxes: {'B-L-K-p': {y: 4.512, dx: .4}, 'B-K-J-p': {x: 107.006, dy: .24}, 'B-J-H-p': {x: 122.601, dy: .5}, 'B-H-G-p': {x: 140.559}, 'B-G-F-p': {y: 4.512}},
    // From the emergency main up between two beams and over the panel: [x, way, corners dropped]
    tees: {'B-J-H-p': [122.385, [[122.385, 4.51, TOP], [122.385, 4.538, 2.42], [122.575, 4.538, 2.42], [122.575, 4.66, 2.42], [122.601, 4.66, 1.84]], 99], 'A-J-H-p': [123.29, [[123.29, 7.96, TOP]], 4], 'B-H-G-p': [140.47, [[140.47, 4.66, TOP], [140.559, 4.66, 2.5], [140.559, 4.66, 1.84]], 99], 'A-H-G-p': [141.30, [[141.30, 1.46, TOP]], 2], 'boats-aft': [100.4, [[100.4, -3.34, TOP]], 7]},
    // [x, half breadth] over the panel that belong to others
    taken: [[100.4, .0201], [122.385, .0106], [123.29, .0106], [140.47, .0106], [141.30, .0106], [121.387, .034]],
    vents: ['B.b-aft-gentlemen-lavatory-observed-wc-2.wc-1'],
    room: n => n, block: 'port', suite: 1,
    gone: {fresh: ['1240', '1241', '1242', '1243', '1244', '1245', '1246', '1247', '1248', '1249', '1250', '1266', '1267', '1268', '1269', '1274', '1275', '1276', '1277', '1350', '1351', '1352', '1353', '1354', '1355', '1356', '1357', '1357-44', '1357-45', '1357-46', '1358', '1359', '1360', '1361', '1362', '1363', '1364', '1364-219', '1365', '1365-224', '1366', '1367', '1368', '1369', '1370', '1371', '1372', '1373', '1374', '1375', '1376', '1377', '1378', '1379'],
      foul: ['1850', '1851', '1852', '1853', '1854', '1855', '1856', '1857', '1885', '1886', '1887', '1888', '1892']},
  },
  s: {
    slots: {
      'B-D-C-s': ['in', .1653, 2.4451], bridge: ['out', .1109, 2.4332], 'A-E-D-s': ['in', .1037, 2.3784], 'B-E-D-s': ['out', .0939, 2.3800], 'master-clocks': ['in', .1298, 2.4269], 'boat-F-E-s': ['in', .2000, 2.4479], 'A-F-E-s': ['in', .1227, 2.4003], 'B-F-E-s': ['out', .0653, 2.3260],
      'A-G-F-s': ['in', .1645, 2.4103], 'boat-G-F-s': ['out', .1351, 2.3914], 'B-G-F-s': ['out', .0629, 2.4159], 'B-H-G-s': ['out', .0639, 2.3733], 'B-J-H-s': ['out', .0286, 2.3127], 'A-J-H-s': ['out', .0338, 2.4457], 'roof-fans-3-2': ['in', .0649, 2.3519],
      'roof-fans-3': ['in', .0528, 2.4198], 'boat-J-H-s': ['out', .0252, 2.3746], 'boat-K-J-s': ['in', .0173, 2.4496], 'B-K-J-s': ['out', .0195, 2.3453],
    }, em: ['out', .1925, 2.4425], heat: [['el/feeder/cable/heat-B-s-4', ['out', .1676, 2.4198]], ['el/feeder/cable/heat-B-s-10', ['out', .0804, 2.4478], 120.4, [[120.4, 4.512, 2.4478], [119.66, 4.512, 2.4478], [119.66, 4.512, 1.845]]]],
    own: [['el/feeder/cable/boats-fore', ['in', .0981, 2.4435], 93.4, 156.8, [[93.6, 4.04, 2.493], [93.75, 4.04, 2.493], [93.75, 3.33, 2.493], [94.1, 3.267, 2.4435]],
      151.0, [[151.8, 3.192, 2.4435], [153, 3.192, 2.325], [156.75, 3.192, 2.325] /* under the girder of A */, [156.75, 3.94, 2.335] /* over the tray */]]],
    ways: {
      'B-L-K-s': [null, () => [[94.4, 4.512, 2.2], [96.5, 4.512, 2.2], [96.5, 4.512, 1.84]], 99], 'roof-fans-4': [null, () => [[94.6, 2.84, 2.2], [100.8, 2.84, 2.2]], 3],
      'B-K-J-s': [107.833, h => [[107.833, 4.512, h], [107.833, 4.94, h - .08], [107.833, 4.94, 1.84]], 99], 'boat-K-J-s': [109.4, h => [[109.4, 2.94, h]], 3], 'roof-fans-3': [114.6, h => [[114.6, 2.94, h]], 3], 'roof-fans-3-2': [114.7, h => [[114.7, 2.94, h]], 3],
      'boat-J-H-s': [114.6, h => [[114.6, 5.34, h]], 2], 'A-J-H-s': [113.4, h => [[113.4, 4.512, h], [113.4, 4.512, 2.22], [113.4, 7.878, 2.22], [113.4, 7.878, 4.23]], 8], 'B-J-H-s': [122.601, h => [[122.601, 4.512, h], [122.601, 4.94, h - .05], [122.601, 4.94, 1.84]], 99],
      'B-H-G-s': [140.559, h => [[140.559, 4.512, h], [140.559, 5.44, h - .1], [140.559, 5.44, 1.84]], 99], 'B-G-F-s': [154.6, h => [[154.6, 4.512, h], [154.6, 4.512, 1.84]], 99],
    },
    boxes: {'B-L-K-s': {y: 4.512, dx: .4}, 'B-K-J-s': {x: 107.833}, 'B-J-H-s': {x: 122.601}, 'B-H-G-s': {x: 140.559}, 'B-G-F-s': {y: 4.512}},
    tees: {'B-L-K-s': [96.06, [[96.06, 4.512, TOP], [96.06, 4.512, 1.95], [96.1, 4.512, 1.84]], 99], 'boat-L-K-p': [95.6, [[95.6, 2.94, TOP]], 3], 'A-J-H-s': [113.0, [[113.0, 7.96, TOP]], 2], 'boat-J-H-s': [115.069, [[115.069, 5.64, TOP]], 4], 'B-J-H-s': [122.385, [[122.385, 4.51, TOP], [122.385, 4.538, 2.42], [122.575, 4.538, 2.42], [122.575, 5.14, 2.42], [122.601, 5.14, 1.84]], 99],
      'boat-H-G-p': [142.585, [[142.585, 3.055, TOP], [142.585, 3.055, 7.52]], 4], 'B-G-F-s': [154.8, [[154.8, 4.512, TOP], [154.8, 4.512, 1.84]], 99]},
    taken: [[100.4, .0201], [96.06, .0106], [96.8, .007], [95.6, .0106], [113, .0106], [115.069, .0106], [122.385, .0106], [142.585, .0106], [154.8, .0106], [144.247, .034]],
    vents: ['B.b-middle-ladies-lavatory-observed-wc-3.wc-1'],
    room: n => ({78: 77, 76: 75, 72: 71, 70: 69, 66: 65, 64: 63, 60: 59, 58: 57, 80: 79, 74: 73, 68: 67, 62: 61, 56: 55, 54: 53, 52: 51, 84: 83, 82: 81, 88: 87, 90: 89, 92: 91, 94: 93, 86: 85})[n], block: 'starboard', suite: 2,
    gone: {fresh: ['1236', '1237', '1238', '1239', '1252', '1252-55', '1252-56', '1252-57', '1253', '1254', '1254-110', '1254-111', '1254-112', '1258', '1259', '1260', '1261', '1262', '1263', '1264', '1265', '1337', '1338', '1339', '1340', '1341', '1342', '1343', '1344', '1345', '1346', '1347', '1348', '1380-420', '1381', '1381-87', '1381-88', '1381-89', '1382', '1383', '1384', '1385', '1386', '1387', '1387-195', '1387-196', '1387-197', '1388', '1389', '1390', '1391', '1392', '1393', '1394', '1395', '1396', '1397', '1398', '1399'],
      foul: ['1859', '1860', '1861', '1884', '1889', '1890', '1891', '1893', '1894', '1895', '1896', '1897', '1899', '1901', '1902', '1903', '1904', '1905']},
  },
};
if (E.some(e => e.id === 'el/tray/cable/B-p-fore-2')) { console.error('laid already'); process.exit(1); }

// ---- one side ----------------------------------------------------------------------------------------
const A0 = 93.6, A1 = 95.2, Z0 = 155.5 /* a girder of A begins at 155.62 */, Z1 = 156.4, HOLD = {by: 'cleat', every: .45, dir: [0, 0, 1], reach: .3};
// Along the casing of the forward uptake the inner wall stands .032 further in, from the head over the mouth at x 140.97 on, and the cove with it.
const STEP = [140.3, 140.95, .032], inner = x => IN - STEP[2] * Math.max(0, Math.min(1, (x - STEP[0]) / (STEP[1] - STEP[0])));
const yOf = ([w, u], x) => w === 'out' ? OUT - u : inner(x) + u, cove = (s, x0, x1) => { const at_ = x => at(x, yOf(s, x), s[2]), X = [x0, ...STEP.slice(0, 2).filter(x => s[0] === 'in' && x > x0 + .1 && x < x1 - .1), x1], out = [at_(x0)]; for (let k = 1; k < X.length; k++) { const l = X[k] - X[k - 1], n = Math.max(1, Math.ceil(l / 2)); for (let i = 1; i <= n; i++) out.push(at_(X[k - 1] + l * i / n)); } return out; };
const pts = l => l.map(p => p[2] > 3 ? [p[0], p[1], r4(deckZ(D, p[0]) + p[2])] : at(...p));
function electric(side) {
  const S = SIDES[side], TRAY = `el/tray/cable/B-${side}-fore`, tray = need(E, TRAY), second = {...structuredClone(tray), id: TRAY + '-2', from: [TRAY], side: [0, 1, 0]}, whole = tray.path; let moved = 0;
  { const a = cut(whole, A0), b = cut(whole, Z1); lay(tray, [...whole.slice(0, a.i), a.p]); lay(second, [b.p, ...whole.slice(b.i)]);
    // The two end plates of the tray, one before the passage and one behind it: what the second piece hangs on.
    const gap = {id: TRAY + '/ends', sys: 'el', what: 'cap', at: [...a.p], joints: {aft: [...a.p], fore: [...b.p]}, from: [TRAY], fails: [], status: 'inferred', evidence: tray.evidence, note: 'The tray stops here and begins again on the far side of the passage; between, its cables lie in cleats behind the cove. Inferred.', under: tray.under}; second.from = [gap.id]; E.splice(E.indexOf(tray) + 1, 0, gap, second);
    const cap = E.find(e => e.id === `el/cap/cable/B-${side}-fore`); if (cap) cap.from = [second.id]; }
  // The boxes first: what is fed from one begins at its new place.
  for (const [name, m] of Object.entries(S.boxes)) { const to = p => [m.x ?? r4(p[0] + (m.dx ?? 0)), m.y ?? r4(p[1] + (m.dy ?? 0)), p[2]]; for (const id of ['el/box/', 'el/em/box/'].map(k => k + name)) { const b = E.find(e => e.id === id); if (!b) continue; for (const e of [...E, ...C, ...G]) if (L(e.from).includes(id) && e.path) lay(e, [to(e.path[0]), ...e.path.slice(1)]); b.at = to(b.at); if (b.joints) for (const k of Object.keys(b.joints)) b.joints[k] = to(b.joints[k]); b.note = (b.note ? b.note + ' ' : '') + 'Let into the partition. Inferred.'; } }
  for (const e of E.filter(q => q.inside === TRAY)) {
    const name = e.id.split('/').at(-1), s = S.slots[name], P = e.path, end = P.at(-1)[0]; if (end < A0) continue; const way = S.ways[name]; if (!s && !way) throw Error(`${name} has no place behind the cove`);
    const a = cut(P, A0), aft = {...structuredClone(e), id: e.id + '/aft'}; lay(aft, [...P.slice(0, a.i), a.p]); moved++;
    // It climbs out of the tray at the tray's end, and lies on its edge there.
    const out = (t, end) => ({with: t.id, at: [...end], what: 'end of the tray'});
    if (!way) { const b = cut(P, Z1), on = {...structuredClone(e), id: e.id + '/cove', from: [aft.id], hold: HOLD, fitting: [out(tray, tray.path.at(-1)), out(second, second.path[0])]}; delete on.inside; if (on.side) on.side = [0, 1, 0] /* across its way: it runs along the ship here */; lay(on, [a.p, ...cove(s, A1, Z0), b.p]); E.splice(E.indexOf(e), 0, aft, on); e.from = [on.id]; e.inside = second.id; if (e.side) e.side = [0, 1, 0]; lay(e, [b.p, ...P.slice(b.i)]); continue; }
    const [x, go, drop] = way, f = need(E, 'el/feeder/cable/' + name), on = pts(go(s?.[2])); E.splice(E.indexOf(e), 0, aft); e.from = [aft.id]; delete e.inside; if (e.side) e.side = [0, 1, 0]; e.hold = HOLD; e.fitting = [out(tray, tray.path.at(-1))];
    // Those that leave before the passage begins have no piece behind the cove: the first corner of their way is its end.
    if (x === null) { lay(e, [a.p, on[0]]); lay(f, [...on, ...f.path.slice(drop)]); } else { const here = at(x, yOf(s, x), s[2]); lay(e, [a.p, ...cove(s, A1, x)]); lay(f, [here, ...on, ...f.path.slice(drop)]); }
  }
  const em = need(E, `el/em/cable/B-${side}-fore`); { const P = em.path, a = cut(P, A0), b = cut(P, Z1); lay(em, [...P.slice(0, a.i), a.p, ...cove(S.em, A1, Z0), b.p, ...P.slice(b.i)]); }
  for (const [name, [x, rest, drop]] of Object.entries(S.tees)) { const e = need(E, 'el/em/cable/' + name); const y = yOf(S.em, x); lay(e, [at(x, y, S.em[2]), at(x, y, TOP), ...pts(rest), ...e.path.slice(drop)]); }
  for (const [id, s, x0, x1, go, end, back] of S.own) { const e = need(E, id), P = e.path, a = cut(P, x0), b = cut(P, x1); lay(e, [...P.slice(0, a.i), a.p, ...pts(go), ...cove(s, A1, end), ...pts(back), b.p, ...P.slice(b.i)]); moved++; }
  for (const [id, s, x, rest] of S.heat) { const e = need(C, id), P = e.path, a = cut(P, A0); if (x) lay(e, [...P.slice(0, a.i), a.p, ...cove(s, A1, x), ...pts(rest)]); else { const b = cut(P, Z1); lay(e, [...P.slice(0, a.i), a.p, ...cove(s, A1, Z0), b.p, ...P.slice(b.i)]); } }
  return moved;
}

// ---- the cables of the cabins --------------------------------------------------------------------
// Side ways, [their two walls]; a little different on the two sides, so the nearest wall is asked for.
const ALLEYS = [[98.743, 99.53], [102.32, 103.11], [107.006, 107.833], [110.78, 111.55], [114.42, 115.24], [118.21, 119.03], [121.821, 122.601], [125.25, 125.98], [128.72, 129.54], [132.43, 133.22], [136.04, 136.84], [139.71, 140.56]], END = 6.2353;
let hops = 0, across = 0, pipes = 0;
function cabins(side) {
  const S = SIDES[side], taken = S.taken.map(([x, r]) => ({x, r})), heat = new Set(S.heat.map(h => h[0])), lane = p => p[0] > 95.95 && p[0] < X1 && high(p) > .25 && high(p) < 2.66;
  // Athwart over the panel. The middle of a bay is kept for the flat ducts and the lamp: a cable goes beside them.
  const beside = (x, r) => { const near = B.filter(b => Math.abs(b - x) < 1.4).flatMap(b => [-.355, .355, -.38, .38].map(o => b + o)).sort((p, q) => Math.abs(p - x) - Math.abs(q - x)); const x1 = near.find(v => !taken.some(t => Math.abs(t.x - v) < t.r + r + .003)) ?? near[0]; taken.push({x: x1, r}); return x1; };
  for (const e of C) if (e.path && !e.inside && !heat.has(e.id)) {
    const P = e.path.map((p, i, l) => { if (!i || i === l.length - 1 || p[0] < 96.2 || p[0] > 155.4 || high(p) < 2.1 || high(p) > 2.66 || p[1] < 0) return p;
      // They used to swing outboard round the mouth of each alley; now the head over the mouth hides them on the straight way.
      if (Math.abs(p[1] - 4.762) < .004 && high(p) > 2.2) return [p[0], 4.512, p[2]];
      // At its inner end an alley was crossed a hand before the wall: into the wall, over the door in it.
      let q = Math.abs(p[1] - 5.9903) < .01 ? [p[0], END, p[2]] : p;
      // Along an alley: in one of its walls.
      const A = q[1] > 4.56 && q[1] < END + .01 && ALLEYS.find(([a, b]) => q[0] > a + .06 && q[0] < b - .06); if (A) q = [q[0] - A[0] < A[1] - q[0] ? A[0] : A[1], q[1], q[2]]; return q; });
    if (P.some((p, i) => p !== e.path[i])) { // square again where one end of a leg was put aside and the other not
      const Q = [P[0]]; for (let i = 1; i < P.length; i++) { const a = Q.at(-1), b = P[i], was = e.path[i].map((v, k) => Math.abs(v - e.path[i - 1][k]) > .004), now = b.map((v, k) => Math.abs(v - a[k]) > .004); if (now[0] && now[1] && !(was[0] && was[1])) { // the leg athwart lies in a wall of the alley, wherever one of the two ends does
          const IN_WALL = x => ALLEYS.flat().some(w => Math.abs(w - x) < .012), first = IN_WALL(a[0]) !== IN_WALL(b[0]) ? IN_WALL(a[0]) : was[0]; Q.push(first ? [a[0], b[1], a[2]] : [b[0], a[1], a[2]]); } Q.push(b); } lay(e, Q); }
  }
  const hop = e => {
    let P = [e.path[0]]; for (let i = 1; i < e.path.length; i++) { const a = e.path[i - 1], b = e.path[i], T = LINE.map(y => (y - a[1]) / (b[1] - a[1])).filter(t => Number.isFinite(t) && t > .001 && t < .999).sort((p, q) => p - q); P.push(...T.map(t => a.map((v, k) => r4(v + (b[k] - v) * t))), b); }
    const wall = p => LINE.find(y => Math.abs(p[1] - y) < .031), inner = p => p[1] > LINE[0] + .031 && p[1] < LINE[1] - .031, r = (L(e.size)[0] ?? .02) / 2, out = []; let n = 0;
    for (let i = 0; i < P.length; i++) {
      out.push(P[i]); if (!lane(P[i]) || wall(P[i]) === undefined || i + 1 >= P.length) continue;
      let j = i + 1; while (j < P.length && inner(P[j]) && lane(P[j])) j++; if (j >= P.length || !lane(P[j]) || wall(P[j]) === undefined || j === i + 1 && wall(P[i]) === wall(P[j])) continue;
      const a = P[i], b = P[j], ya = wall(a), yb = wall(b); n++;
      if (ya !== yb) { const x = beside((a[0] + b[0]) / 2, r); out.push(at(x, ya, high(a)), at(x, ya, TOP), at(x, yb, TOP), at(x, yb, high(b))); }
      i = j - 1;
    }
    if (n) { lay(e, out); hops += n; }
  };
  // Across the new mains over the wardrobes, in a partition: over them, close under the beams; under them where a flat duct comes down there.
  const FALLS = [[118.4, .35], [119.3, .35], [121.1, .23], [122.9, .32], [106.5, .31], [107.4, .3], ...[98.25, 105.57, 113.8, 120.2, 127.5, 132.2, 134, 139.5].map(x => [x, .22]), ...[100.95, 109.2, 117.4, 125.7, 130.4, 135.8, 138.6].map(x => [x, .24])].map(([x, r]) => [bay(x), r]), pass = x => FALLS.some(([b, r]) => Math.abs(b - x) < r) ? 2.208 : 2.4475;
  for (const e of C) { if (!e.path || e.inside || heat.has(e.id)) continue; const Q = [e.path[0]]; let n = 0; for (let i = 1; i < e.path.length; i++) { const a = e.path[i - 1], b = e.path[i], h = high(a), [y0, y1] = [7.36, 8.52]; if (Math.abs(a[0] - b[0]) < .02 && a[0] > 95.4 && a[0] < 140.7 && h > 2.212 && h < 2.447 && Math.abs(high(b) - h) < .02 && Math.min(a[1], b[1]) < 8.4 && Math.max(a[1], b[1]) > 7.5) { const s = a[1] < b[1] ? 1 : -1, c = y => Math.max(Math.min(a[1], b[1]), Math.min(Math.max(a[1], b[1]), y)), [p, q] = s > 0 ? [c(y0), c(y1)] : [c(y1), c(y0)]; Q.push(at(a[0], p, h), at(a[0], p, pass(a[0])), at(b[0], q, pass(a[0])), at(b[0], q, h)); n++; } Q.push(b); } if (n) lay(e, Q); }
  const were = new Map(C.map(e => [e.id, e.path])); for (const e of C) if (e.path && !e.inside && !heat.has(e.id)) hop(e);
  // What branched off one of them half way across the passage begins in the wall now, where the other still comes by.
  for (const e of C) { const from = L(e.from).find(i => were.get(i)); if (!from || !e.path || e.path[0][1] < 0) continue; const main = C.find(q => q.id === from); if (main.path === were.get(from) || !nearTo(e.path[0], were.get(from), .011) || nearTo(e.path[0], main.path, .011)) continue;
    const s = e.path[0], h = s[2]; if (s[1] > LINE[0] + .031 && s[1] < LINE[1] - .031) { const i = e.path.findIndex(p => nearTo([p[0], p[1], h], main.path, .02)); if (i < 0) throw Error(`${e.id} has lost ${from}`); lay(e, [[e.path[i][0], e.path[i][1], h], ...e.path.slice(i)]); continue; }
    // In the wall: a piece more, from where the other lies now.
    let best = null; for (let i = 1; i < main.path.length; i++) { const a = main.path[i - 1], u = main.path[i].map((v, k) => v - a[k]), t = Math.max(0, Math.min(1, u.reduce((q, v, k) => q + v * (s[k] - a[k]), 0) / (u.reduce((q, v) => q + v * v, 0) || 1))), p = a.map((v, k) => r4(v + u[k] * t)), d = Math.hypot(...p.map((v, k) => v - s[k])); if (d < (best?.d ?? .5)) best = {d, p}; } if (!best) throw Error(`${e.id} has lost ${from}`); lay(e, [best.p, ...e.path]); }
  // Fore and aft across a cross passage: in the head over its mouth, not a hand under the beams in its middle.
  let k = 0; for (const e of C) { if (!e.path || e.inside) continue; const P = [e.path[0]]; let n = 0; for (let i = 1; i < e.path.length; i++) { const a = e.path[i - 1], b = e.path[i]; for (const [x0, x1] of [[124.19, 125.15], [130.35, 131.33], [136.84, 137.89]]) if (Math.abs(a[1] - b[1]) < .02 && a[1] > (side === 'p' ? -.01 : .01) && a[1] < 3.07 && high(a) > 2 && high(a) < 2.6 && Math.abs(Math.min(a[0], b[0]) - x0) < .03 && Math.abs(Math.max(a[0], b[0]) - x1) < .03) { const h = 2.14 + .03 * (k + n); P.push(at(a[0], a[1], h), at(a[0], 3.12, h), at(b[0], 3.12, h), at(b[0], b[1], h)); n++; } P.push(b); } if (n) { lay(e, P); k += n; } } across += k;
}

// ---- the air ---------------------------------------------------------------------------------------
const FLAT = .058, X = [1, 0, 0], Y = [0, 1, 0];
function ventilate(side) {
  const S = SIDES[side], P = side === 'p', all = ducts(), find = id => { const e = all.find(q => q.id === id) ?? V.find(q => q.id === id); if (!e) throw Error(`${id} is not in the list any more`); return e; }, fr = n => 'air/duct/B-fresh-' + n, fo = n => 'air/duct/B-foul-' + n, f = n => fr(`${side}-${n}`), o = n => fo(`${side}-${n}`), trunk = n => `air/duct/v-${n}/${side}`;
  for (const [n, k] of [...S.gone.fresh.map(n => [n, fr]), ...S.gone.foul.map(n => [n, fo])]) { const g = air.groups.find(g => g.entries.some(e => e.id === k(n))); if (!g) throw Error(`${k(n)} is not in the list any more`); g.entries.splice(g.entries.findIndex(e => e.id === k(n)), 1); }
  const lv = n => 'air/louvre/cabin-b-' + S.room(n), bath = n => `air/grating/b-aft-${S.block}-suite-cabin-block-observed-bath-${n}`, stack = n => `air/grating/b-central-bath-stacks-observed-bath-${n}`, suite = `air/grating/b-private-promenade-suites-observed-bath-${S.suite}`, airOf = (...ids) => ids.reduce((s, id) => s + find(id).air, 0), cabs = (...n) => airOf(...n.map(lv));
  const tee = (id, p) => ({with: id, at: p, what: 'tee'}); // it leaves the wide shaft off its middle, so the joint is told
  const duct = (id, from, size, along, path, load, extra = {}) => { V.push({id, what: extra.main ? 'main' : 'branch', path: tidy(path.map(p => at(...p))), size, mitre: true, from: L(from), ...extra.to && {to: L(extra.to)}, air: r4(load), side: along, under: .1, ...from.startsWith?.('air/duct/v-') && {fitting: [tee(from, at(...path[0]))]}}); return id; };
  const mouth = (id, from, x, y, h) => { const e = find(id); e.from = [from]; e.at = at(x, y, h); };
  // The mains over the wardrobes: supply outboard, foul inboard of it.
  // The supply so far inboard that the lamp of each wardrobe room finds its place between it and the outer wall.
  const M = {y: 8.112, h: 2.33}, F = {y: 7.68, h: 2.33}, X1 = bay(118.4), X2 = bay(119.3), X3 = bay(121.1), XF = bay(122.9);
  const over = (name, from, x, y, mouths, kind, w = .4) => { const src = kind === 'foul' ? F : M, id = kind === 'foul' ? o(name) : f(name); duct(id, from, [w, FLAT], X, [[x, src.y, src.h], [x, src.y, TOP], [x, y, TOP]], airOf(...mouths.map(q => q[0]))); for (const [r, v] of mouths) mouth(r, id, x, v, TOP); };

  // Amidships. Supply: three flat ducts over the passage from the shaft.
  const main = cabs(72, 70, 66, 64, 60, 58, 74, 68, 62) + (P ? airOf('air/louvre/cabin-b-100', 'air/louvre/cabin-b-99', 'air/louvre/cabin-b-102', 'air/louvre/cabin-b-101', 'air/louvre/b-stewards-dressing-room-middle-service-core') : 0), aft = cabs(78, 80), each = (main + aft + cabs(76)) / 3;
  // A branch begins on the middle line of its shaft, as all the others of the ship do.
  const AXIS = {'3aft': 106.93, '3fore': 119.11, '2aft': 142.69}, YS = 2.39, foot = (n, x, h = TOP) => [[AXIS[n], YS, h], [x, YS, h]];
  const old = find(fr(P ? '1349' : '1380')); old.path = [[old.path[0][0], YS, old.path[0][2]], at(120.3, 2.46, 2.34), at(X3, 2.46, 2.34)]; old.size = [.5, .15]; old.fitting = [tee(trunk('3fore'), [...old.path[0]])]; old.air = r4(each + (P ? 0 : .019)); if (!P) { const e = find(fr('1400')); e.path = [at(120.55, 2.46, 2.34), at(120.55, 2.75, 2.34)]; find('air/louvre/b-aft-service-room').at = at(120.55, 2.75, 2.34); }
  duct(f(1), trunk('3fore'), [.66, FLAT], Y, [...foot('3fore', X1), [X1, M.y, TOP], [X1, M.y, M.h]], each, {main: true});
  duct(f('main'), f(1), [.44, .205], Y, [[X1, M.y, M.h], [122.3, M.y, M.h], [126, M.y, M.h], [130, M.y, M.h], [134, M.y, M.h], [137.5, M.y, M.h], [140.14, M.y, M.h]], main + cabs(76), {main: true});
  duct(f('aft'), f(1), [.3, .15], Y, [[X1, M.y, M.h], [114.9, M.y, M.h]], aft, {main: true});
  duct(f(2), trunk('3fore'), [.66, FLAT], Y, [...foot('3fore', X2), [X2, M.y, TOP], [X2, M.y, M.h]], each, {main: true, to: f('main')});
  duct(f(3), old.id, [.42, FLAT], X, [[X3, 2.46, 2.34], [X3, 2.46, TOP], [X3, M.y, TOP], [X3, M.y, M.h]], each, {main: true, to: f('main')});
  // The outer cabins, each from the main where it crosses their entry; the inner ones through their ceilings. Two of them leave it just clear of where a flat duct comes in.
  const entry = (n, x, from, w = .26) => { duct(f(n), from, [w, .15], X, [[x, M.y, M.h], [x, 8.66, M.h]], cabs(n)); mouth(lv(n), f(n), x, 8.66, M.h); };
  entry(78, 114.9, f('aft')); entry(76, (X1 + X2) / 2, f('main'), .22); for (const [n, x] of [[72, 122.3], [70, 125.62], [66, 129.13], [64, 132.83], [60, 136.44], [58, 140.14]]) entry(n, x, f('main'));
  for (const [n, x] of [[74, 120.2], [62, 134.0], ...P ? [] : [[68, 127.5]]]) over(String(n), f('main'), bay(x), 7.1, [[lv(n), 7.1]], 'fresh');
  if (P) { over('68-100-99', f('main'), bay(127.5), -1.05, [[lv(68), 7.1], ['air/louvre/cabin-b-100', 2.4], ['air/louvre/cabin-b-99', -1.05]], 'fresh', .6); over('102-101', f('main'), bay(132.2), -1.05, [['air/louvre/cabin-b-102', 2.05], ['air/louvre/cabin-b-101', -1.05]], 'fresh', .6); over('dressing', f('main'), bay(139.5), 2.7, [['air/louvre/b-stewards-dressing-room-middle-service-core', 2.7]], 'fresh'); }
  { const x = bay(113.8); duct(f('aft-2'), f('aft'), [.3, .15], Y, [[114.9, M.y, M.h], [x, M.y, M.h]], cabs(80)); duct(f(80), f('aft-2'), [.4, FLAT], X, [[x, M.y, M.h], [x, M.y, TOP], [x, 7.1, TOP]], cabs(80)); mouth(lv(80), f(80), x, 7.1, TOP); }
  // The suites further forward from the next shaft: along inside the boiler casing, then each straight across.
  duct(f(56), trunk('2aft'), [.4, FLAT], Y, [...foot('2aft', bay(142.4)), [bay(142.4), 4.8, TOP]], cabs(56)); mouth(lv(56), f(56), bay(142.4), 4.8, TOP);
  const yc = P ? 2.88 : 2.94; duct(f('casing'), trunk('2aft'), P ? [.35, .15] : [.2, .25] /* past an air pipe */, Y, [[AXIS['2aft'], YS, 2.3], [143.4, yc, 2.3], [bay(149.1), yc, 2.3], [bay(151.5), yc, 2.3]], cabs(54, 52), {main: true});
  for (const [n, x] of [[54, 149.1], [52, 151.5]]) { duct(f(n), f('casing'), [.45, FLAT], X, [[bay(x), yc, 2.3], [bay(x), yc, TOP], [bay(x), 4.8, TOP]], cabs(n)); mouth(lv(n), f(n), bay(x), 4.8, TOP); }
  // Foul: one flat duct over the passage to the shaft. To starboard it takes the ladies' lavatory too, whose duct crossed the way before the casing.
  const LAV = 'air/grating/b-ladies-lavatory-middle-service-core', fore = P ? [bath(5), bath(6), stack(1), stack(4)] : [bath(5), bath(6), LAV, stack(2), stack(3), stack(5), stack(6)], foul = airOf(bath(3), bath(4), ...fore), from = P ? fo('1883') : fo('1900'); let y, h;
  if (P) { const b3 = find(fo('1883')), b2 = find(fo('1882')); [y, h] = [1.85, 2.15]; b3.path = [...b3.path.slice(0, 3), at(121.2, y, h), at(XF, y, h)]; b3.size = b2.size = [.35, .15]; b2.air = b3.air = .384; const g = find('air/grating/b-gentlemen-s-lavatory-aft-service-core'); g.at = at(g.at[0], y, h); }
  else { const a = find(fo('1898')), b = find(fo('1900')); [y, h] = [2.35, 2.13]; b.path = [b.path[0], at(XF, y, h)]; b.size = [.35, .15]; b.air = r4(foul); a.air = r4(foul + airOf('air/grating/b-aft-pantry')); }
  duct(o(1), from, [.6, FLAT], X, [[XF, y, h], [XF, y, TOP], [XF, F.y, TOP], [XF, F.y, F.h]], foul, {main: true}); mouth(bath(4), o(1), XF, 5.45, TOP);
  duct(o('main'), o(1), [P ? .25 : .3, .15], Y, [[XF, F.y, F.h], [126, F.y, F.h], [130, F.y, F.h], [134, F.y, F.h], [bay(138.6), F.y, F.h]], airOf(...fore), {main: true}); duct(o('aft'), o(1), [.2, .15], Y, [[XF, F.y, F.h], [bay(117.4), F.y, F.h]], airOf(bath(3)), {main: true});
  over('bath-3', o('aft'), bay(117.4), 5.35, [[bath(3), 5.35]], 'foul', .3); over('bath-5', o('main'), bay(130.4), 5.45, [[bath(5), 5.45]], 'foul', .3); over('bath-6', o('main'), bay(138.6), P ? 5.45 : 2.3, [[bath(6), 5.45], ...P ? [] : [[LAV, 2.3]]], 'foul', P ? .3 : .45);
  if (P) { over('stack-1', o('main'), bay(125.7), 1.85, [[stack(1), 1.85]], 'foul', .3); over('stack-4', o('main'), bay(135.8), 1.65, [[stack(4), 1.65]], 'foul', .3); }
  else { over('stack-3-2', o('main'), bay(125.7), .45, [[stack(3), 1.95], [stack(2), .45]], 'foul', .3); over('stack-6-5', o('main'), bay(135.8), .45, [[stack(6), 2.55], [stack(5), .45]], 'foul', .3); }
  { const x = bay(144.95); duct(o('suite'), trunk('2aft'), [.3, .15], Y, [[AXIS['2aft'], YS, 2.1], [143.4, 2.1, 2.1], [x, 2.1, 2.1]], airOf(suite)); duct(o('suite-2'), o('suite'), [.4, FLAT], X, [[x, 2.1, 2.1], [x, 2.1, TOP], [x, 4.9, TOP]], airOf(suite)); mouth(suite, o('suite-2'), x, 4.9, TOP); }

  // Aft. Two flat ducts from the shaft beside the engine casing, and mains aft and forward from them.
  const Q1 = bay(106.5), Q2 = bay(107.4), tail = P ? airOf(fr('1270')) : 0, back = cabs(84, 88, 90, 92, 86) + tail, half = (back + cabs(82)) / 2, west = P ? 95.65 : bay(98.25);
  duct(f(4), trunk('3aft'), [.58, FLAT], Y, [...foot('3aft', Q1), [Q1, M.y, TOP], [Q1, M.y, M.h]], half, {main: true}); duct(f(5), trunk('3aft'), [.55, FLAT], Y, [...foot('3aft', Q2), [Q2, M.y, TOP], [Q2, M.y, M.h]], half, {main: true, to: f('main-aft')});
  duct(f('main-aft'), f(4), [.48, .18], Y, [[Q2, M.y, M.h], [Q1, M.y, M.h], [102.75, M.y, M.h], [99.15, M.y, M.h], [west, M.y, M.h]], back, {main: true}); duct(f('fore'), f(5), [.2, .15], Y, [[Q2, M.y, M.h], [111.15, M.y, M.h]], cabs(82), {main: true});
  entry(84, 105.98, f('main-aft'), .22); entry(82, 111.15, f('fore'), .2); entry(88, 102.75, f('main-aft')); entry(90, 99.15, f('main-aft')); over('86', f('main-aft'), bay(105.57), 7.1, [[lv(86), 7.1]], 'fresh'); over('92', f('main-aft'), bay(98.25), 7.1, [[lv(92), 7.1]], 'fresh');
  if (P) { const e = find(fr('1270')), i = e.path.findIndex(p => p[1] > 9); e.path = [at(west, M.y, M.h), ...e.path.slice(i)]; e.from = [f('main-aft')]; }
  else {
    // The air of the café and of the three cabins beside it goes aft inside the engine casing, clear of the pipes that stand there at y 2.7,
    // and athwart over the panel. Over the wardrobe of B-89 it comes to its old way through the end of the suite passage.
    const s = find(fr('1251')), c = find(fr('1254-112-446')), [K1, K2] = [bay(97.3), bay(96.4)], yk = 7.815, E0 = c.path[0]; s.air = c.air; s.path = [...s.path.slice(0, -1), at(103.75, 2.35, 2.28)];
    duct(f('engine'), s.id, [.75, .25], Y, [[103.75, 2.35, 2.28], [103.0, 2.2, 2.28], [K1, 2.2, 2.28], [K2, 2.2, 2.28]], c.air, {main: true});
    duct(f(6), f('engine'), [.75, FLAT], X, [[K1, 2.2, 2.28], [K1, 2.2, TOP], [K1, yk, TOP], [K1, yk, 2.3]], c.air / 2, {main: true}); duct(f(7), f('engine'), [.65, FLAT], X, [[K2, 2.2, 2.28], [K2, 2.2, TOP], [K2, yk, TOP], [K2, yk, 2.3]], c.air / 2, {main: true, to: f('cafe')});
    duct(f('cafe'), f(6), [.58, .25], Y, [[K1, yk, 2.3], [K2, yk, 2.3], [E0[0], yk, 2.3]], c.air, {main: true}); c.from = [f('cafe')]; c.path = [at(E0[0], yk, 2.3), ...c.path.filter(p => p[1] > yk + .1)];
  }
  // Foul air of the two after baths, over the ceiling of the stewards' lobby and across.
  { const e = find(fo(P ? '1849' : '1858')), x = bay(104.66), Z = .45, y = P ? 2.05 : 1.72 /* clear of the café's air */; e.path = [...e.path.slice(0, 3), at(105.85, y, 2.003), at(105.35, y, 2.103), at(x, y, 2.103)]; e.air = airOf(bath(1), bath(2)); duct(o(2), e.id, [Z, FLAT], X, [[x, y, 2.103], [x, y, TOP], [x, F.y, TOP], [x, F.y, F.h]], e.air, {main: true});
    for (const [n, b] of [[1, 100.95], [2, 109.2]]) { duct(o('bath-main-' + n), o(2), [.2, .15], Y, [[x, F.y, F.h], [bay(b), F.y, F.h]], airOf(bath(n)), {main: true}); over('bath-' + n, o('bath-main-' + n), bay(b), 5.45, [[bath(n), 5.45]], 'foul', .3); } }
}

// ---- pipes ------------------------------------------------------------------------------------------
// Those that crossed at the height of a man's shin: down through the deck in the wall, across close under its plate between two
// beams over the ceiling of C, and up in the other wall.
const UNDER = -.042, rank = h => [.15, .22, .30, .38].reduce((b, v, i, l) => Math.abs(v - h) < Math.abs(l[b] - h) ? i : b, 0);
function shins() {
  // They come one over the other. The lowest goes down first and the highest furthest on, so none passes through another.
  for (const e of W) {
    if (!e.path || e.path.length < 2) continue; const P = e.path, out = [P[0]]; let n = 0;
    for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], h = high(a); if (a[0] > 96.2 && a[0] < 155.4 && Math.abs(a[0] - b[0]) < .02 && h > .05 && h < .6 && Math.abs(high(b) - h) < .03 && Math.min(a[1], b[1]) < 3.1 && Math.max(a[1], b[1]) > 4.15) { const Y1 = 4.487, [y0, y1] = a[1] < b[1] ? [3.12, Y1] : [Y1, 3.12], x = y => a[0] - .048 * rank(h) - (y > 4 ? .05 : 0); out.push(at(a[0], y0, h), at(x(y0), y0, h), at(x(y0), y0, UNDER), at(x(y1), y1, UNDER), at(x(y1), y1, h), at(a[0], y1, h)); if (Math.max(a[1], b[1]) < Y1) { if (b[1] > a[1]) b[1] = Y1; else a[1] = Y1; } n++; } out.push(b); }
    if (n) { lay(e, out); pipes += n; }
  }
}
// The air pipes of two closets amidships ended in the passage, as if its outer wall were the side of the ship. They go on over the panel to
// the side of the house like those of the closets outboard. A pipe of three inches does not fit over a panel: these are of two, enough for one closet (INFERRED).
function airPipe(side) {
  for (const name of SIDES[side].vents) { const id = 'waste/vent/' + name, e = need(WASTE, id), x = e.path[1][0], y = e.path[1][1]; vents.add(id); e.path = [e.path[0], at(x, y, 2.585), at(x, 3.1, 2.606), at(x, 4.53, 2.6115), at(x, 13.8, 2.6125)]; e.size = {d: .06}; e.bore = .051; e.flange = .11; const end = waste.ventEnds.find(v => v.id === id); if (end) end.at = [...e.path.at(-1)]; }
}

// ---- port, then starboard ----------------------------------------------------------------------------
let moved = 0;
// This one went down the after wall of an alley where the feeder of the fans lies now: it stays in the forward wall and goes over the mouth in its head.
{ const e = need(C, 'el/switch/cable/cabin-b-66'), i = e.path.findIndex(p => Math.abs(p[1] - 5.9903) < .01), j = e.path.findIndex(p => Math.abs(p[0] - 138.484) < .01 && p[2] > 24.9); if (i < 0 || j < 0) throw Error('cabin-b-66 lies otherwise now'); lay(e, [...e.path.slice(0, i), at(140.559, 4.512, 2.30), at(138.484, 4.512, 2.30), ...e.path.slice(j)]); }
moved += electric('p'); { const e = need(E, 'el/heater/cable/b58'); lay(e, e.path.map(p => Math.abs(p[0] - 140.5) < .01 && p[1] < 6.3 ? [140.559, p[1], p[2]] : p)); }
cabins('p'); ventilate('p'); shins(); airPipe('p');
// What branched off in the passage begins in the wall now, and goes along in it.
for (const e of W) if (e.path && Math.abs(e.path[0][0] - 121.3) < .02 && Math.abs(e.path[0][1] - 4.2) < .02 && high(e.path[0]) > .05 && high(e.path[0]) < .6) {
  // The mouth of an alley lies between: up in the wall, over it in the head, and down again.
  const h = high(e.path[0]), r = rank(h), Y1 = 4.487, x = 121.42 + .062 * (3 - r), X = 122.72 + .062 * r, up = 2.11 + .056 * r, i = e.path.findIndex(p => p[1] > 4.4); if (i < 0) throw Error(`${e.id} does not go on outboard`);
  lay(e, [[121.3, Y1, h], [x, Y1, h], [x, Y1, up], [X, Y1, up], [X, Y1, h], [123.3, Y1, h]].map(p => at(...p)).concat(e.path.slice(i))); pipes++;
}
// The air pipe of a closet went outboard at the height of the new mains: a hand lower, with the same fall.
{ const id = 'waste/vent/B.b-aft-port-suite-cabin-block-observed-wc-6.wc-1', e = need(WASTE, id); vents.add(id); e.path = e.path.map((p, i) => i === 2 || i === 3 ? [p[0], p[1], r4(p[2] - .165)] : p); }
// Beside the tray in the reception lie cables that turn outboard at the end wall. They do it before the feeders climb to the outer cove.
{ const early = (id, s, y, h1 = null, lap = 0 /* rises out of the way athwart, so that a flat cable comes out as it lay before */) => { const e = need(C, id), i = e.path.findIndex((p, k) => k && Math.abs(p[0] - 95.253) < .01 && e.path[k - 1][0] < 93), j = e.path.findIndex((p, k) => k >= i && Math.abs(p[1]) > 4.7); if (i < 0 || j < 0) throw Error(`${id} lies otherwise now`); const a = e.path[i], h = high(a), g = h1 ?? h, h2 = high(e.path[j]); lay(e, [...e.path.slice(0, i), at(93.2, a[1], h), at(93.2, a[1], g), at(93.2, s * y, g), at(95.253, s * y, g), at(95.253, s * (y + lap), g), at(95.253, s * (y + lap), h2), ...e.path.slice(j)]); };
  for (const n of ['heat-boat-s-1', 'heat-D-p-1', 'heat-A-p-1']) early('el/feeder/cable/' + n, 1, 4.62); early('el/switch/cable/cabin-b-90', 1, 4.62); early('el/feeder/cable/heat-B-s-5', -1, 4.62, null, .15); early('el/switch/cable/cabin-b-93', -1, 4.66, 2.08);
  // And on the end wall forward, where two go athwart through the ends of the coves: a hand lower, still over the door.
  const sink = (id, was, to) => { const e = need(C, id); let n = 0; lay(e, e.path.map(p => Math.abs(p[0] - 155.571) < .01 && Math.abs(high(p) - was) < .008 && p[1] < 4 ? (n++, at(p[0], p[1], to)) : p)); if (n < 2) throw Error(`${id} lies otherwise now`); }; sink('el/feeder/cable/heat-boat-s-1', 2.325, 2.232); sink('signal/bell/cable/cabin-c-104-3', 2.355, 2.258);
  const bell = need(C, 'signal/bell/cable/cabin-c-104-3'), i = bell.path.findIndex(p => Math.abs(p[1] - 4.323) < .01), j = bell.path.findIndex(p => Math.abs(p[1] - 4.743) < .01); if (i < 1 || j < i) throw Error('the bell of C-104 lies otherwise now'); lay(bell, [...bell.path.slice(0, i), at(155.571, 4.512, 2.475), at(155.571, 4.743, 2.475), ...bell.path.slice(j + 1)]);
  // The emergency feeder that rises there begins where the main lies now.
  // It leaves the main under the table of the girder of A that begins there, and rises beside it.
  const up = need(E, 'el/em/cable/boat-G-F-p'), main = need(E, 'el/em/cable/B-p-fore'), P = [...main.path], k = P.findIndex(p => p[0] > Z0 + .01); P.splice(k, 0, at(155.6, 3.21, 2.429)); lay(main, P); const m = cut(main.path, up.path[0][0]).p; lay(up, [m, at(m[0], up.path[1][1], high(m)), ...up.path.slice(1)]); }
// Two cables over C where the four pipes to the bath go under the cross passage now: under them.
{ const under = (id, was, x, to) => { const e = need(C, id), i = e.path.findIndex((p, k) => k && Math.abs(p[0] - 124.2) < .01 && e.path[k - 1][1] > .7 && p[1] < -1 && Math.abs(high(p) - was) < .02); if (i < 0) throw Error(`${id} lies otherwise now`); const x0 = e.path[i][0], h = high(e.path[i]); lay(e, [...e.path.slice(0, i), at(x0, .62, h), at(x, .62, h), at(x, .62, to), at(x, -.12, to), at(x, -.12, h), at(x0, -.12, h), ...e.path.slice(i)]); };
  under('el/switch/cable/cabin-c-67', -.298, 124.165, -.434); under('signal/bell/cable/cabin-b-102-3', -.389, 124.2, -.418); }
// Pipes to a bath that stood up in an alley and went across it: they go on under the beams of C and come up in the wall.
{ const s = k => k + '/soil-S59', to = k => k + '/to/B/b-aft-port-suite-cabin-block-observed-bath-2/bath-1', LOW = -.24;
  for (const [k, y] of [['fresh/cold', 6.152], ['salt/cold', 6.08], ['fresh/hot', 5.99], ['salt/hot', 5.90]]) { const a = need(W, s(k)), b = need(W, to(k)), x = a.path.at(-1)[0], h = high(a.path.at(-1)), i = b.path.findIndex(p => p[0] < 110.65); if (i < 0) throw Error(`${b.id} lies otherwise now`); const up = a.path.slice(0, -1); while (up.at(-1)[1] < y + .05) up.pop(); /* only the end of it: it begins at its main, further inboard */ lay(a, [...up, at(x, y, LOW)]); lay(b, [at(x, y, LOW), at(110.73, y, LOW), at(110.73, y, h), at(110.615, y, h), ...b.path.slice(i + (Math.abs(b.path[i][1] - b.path[i + 1][1]) > .02 ? 1 : 0))]); pipes++; }
  // The same across the way between the gentlemen's lavatory and the bath before it, and there under a soil pipe too.
  const SOIL = -.385; for (const [k, y] of [['fresh/cold', .335], ['salt/cold', .26], ['fresh/hot', .185], ['salt/hot', .11]]) { const e = need(W, k + '/on/B/b-central-bath-stacks-observed-bath-2/bath-1'), h = high(e.path[0]), j = e.path.findIndex(p => p[0] > 125.4); lay(e, [at(124.1, y, h), at(124.19, y, h), at(124.19, y, SOIL), at(125.154, y, SOIL), at(125.154, y, h), at(125.154, .378, h), at(125.419, .378, h), ...e.path.slice(j).filter(p => p[0] > 125.45 || Math.abs(p[1] - .378) > .02)]); pipes++; } }
// The hydrants keep their places on the wall; their pipes stand in it and no longer before it.
for (const [n, wall] of [['105p2', [1, 4.512]], ['101s7', [1, -4.512]], ['126s1', [1, -3.12]], ['153p12', [1, 4.512]], ['138s4', [0, 137.887]]]) { const e = need(W, 'salt/fire/to-B-' + n), end = e.path.at(-1), [k, v] = wall, to = p => p.map((q, i) => i === k ? v : q), P = e.path; if (Math.abs(end[k] - v) > .2) throw Error(`${e.id} stands otherwise now`); lay(e, [...P.slice(0, -1).map(p => Math.abs(p[k] - end[k]) < .01 ? to(p) : p), to(end), end]); pipes++; }
turn(); moved += electric('s'); cabins('s'); ventilate('s'); shins(); airPipe('s'); turn();
// The flushing water of two closets branched off in the passage and ran along it: now where the pipe to the bath has come through the wall.
{ const wc = (n, bath, start, on) => { const e = need(W, `salt/cold/to/B/b-aft-${n}/wc-1`), m = need(W, `salt/cold/to/B/b-aft-${bath}/bath-1`), p = cut(m.path, start[0] ?? m.path.at(-1)[0]); lay(e, [...on(p.p), ...e.path.slice(3)]); pipes++; };
  wc('port-suite-cabin-block-observed-wc-4', 'port-suite-cabin-block-observed-bath-4', [124.17], p => [p]);
  { const e = need(W, 'salt/cold/to/B/b-aft-starboard-suite-cabin-block-observed-wc-6/wc-1'); lay(e, [[138.9, -4.582, 22.6941], [137.5, -4.582, 22.682], ...e.path.slice(2)]); pipes++; } }
// Feeders that part from a neighbour in the tray at once, before they climb behind the cove.
{ const part = (id, i, x, y, h) => { const e = need(E, 'el/feeder/cable-in-tray/' + id), P = [...e.path], k = i < 0 ? P.length - 1 : 1; if (Math.abs(P[i < 0 ? k : 0][0] - (i < 0 ? Z1 : A0)) > .01) throw Error(`${id} lies otherwise now`); P.splice(k, 0, at(x, y, h)); lay(e, P); };
  part('B-G-F-p', 0, 93.64, 3.86, 2.273); part('A-K-J-p', 0, 93.64, 3.892, 2.273); part('B-J-H-p', 0, 93.64, 3.887, 2.295); part('A-J-H-p', 0, 93.66, 3.905, 2.17); part('B-E-D-s/cove', -1, 156.37, -3.591, 2.2); }
// A way that turned back on itself at the foot of a wall: straight down in the corner instead.
{ const short = (id, x, y0, y1) => { const e = need(C, id), i = e.path.findIndex(p => Math.abs(p[0] - x) < .02 && Math.abs(p[1] - y0) < .02 && p[2] > 23), j = e.path.findLastIndex(p => Math.abs(p[0] - x) < .02 && Math.abs(p[1] - y1) < .02 && p[2] > 23 && p[0] === e.path[i][0]); if (i < 0 || j <= i) throw Error(`${id} lies otherwise now`); lay(e, [...e.path.slice(0, i), ...e.path.slice(j + 1)]); };
  short('signal/bell/cable/cabin-b-101-1', 130.35, -2.848, -1.721); short('el/switch/cable/cabin-b-100', 124.19, -2.868, -2.868); }
// The switch cable of C-86 dives under a beam in the plane in which that of C-136 comes by, in both walls: a finger's breadth behind it.
{ const e = need(C, 'el/switch/cable/cabin-c-86'); let n = 0; lay(e, e.path.map(p => { const w = LINE.find(v => Math.abs(p[1] - v) < .004); if (!w || p[0] < 103.1 || p[0] > 103.215 || high(p) < 2.4) return p; n++; return [p[0], r4(w + .022), p[2]]; })); if (n < 6) throw Error('cabin-c-86 lies otherwise now'); }
// Three go over the end of the supply main in one partition: side by side in it, and the one that comes under the other two rises behind them.
for (const [id, x, y] of [['el/switch/cable/cabin-b-94', 95.945, 7.36], ['el/switch/cable/cabin-c-90', 95.918, 7.492], ['signal/bell/cable/cabin-b-98-2', 95.89]]) { const e = need(C, id); let n = 0; lay(e, e.path.flatMap((p, i, l) => { if (!i || i === l.length - 1 || Math.abs(p[0] - 95.918) > .003) return [p]; n++; return y && Math.abs(p[1] - y) < .01 && high(p) > 2.43 ? [[x, 7.6, l[i - 1][2]], [x, 7.6, p[2]]] : [[x, p[1], p[2]]]; })); if (n < 2) throw Error(`${id} lies otherwise now`); }
// What was put into the wall beside an alley goes along the ship past a beam now where it lay up between two before: under it.
for (const e of C) { const was = WAS.get(e.id); if (!e.path || e.inside) continue; const half = Math.max(...L(e.size), .012) / 2, low = 2.4635 - half, Q = [e.path[0]]; let n = 0;
  for (let i = 1; i < e.path.length; i++) { const a = e.path[i - 1], b = e.path[i], [x0, x1] = [a[0], b[0]].sort((p, q) => p - q), h = Math.max(high(a), high(b));
    if (x1 - x0 > .05 && x0 > 95.3 && x1 < 155.5 && Math.abs(a[1]) < 9 && h > low + .003 && h < 2.66 && B.some(v => [v - .457, v + .457].some(f => f + .092 > x0 - half && f - .092 < x1 + half)) && !was?.some((p, k) => k && [[p, was[k - 1]], [was[k - 1], p]].some(([p, q]) => Math.hypot(...p.map((v, j) => v - a[j])) < .003 && Math.hypot(...q.map((v, j) => v - b[j])) < .003))) { Q.push(at(a[0], a[1], low), at(b[0], b[1], low)); n++; } Q.push(b); }
  if (n) { lay(e, Q); ducked += n; } }

// ---- the leads of three lit signs ---------------------------------------------------------------------
{ const s = id => need(G, 'el/signs/b/' + id), a = s('turn-first-smoking-room-157-s3'), b = s('turn-first-smoking-room-93-s4'), c = s('b-ladies-lavatory-middle-service-core'), up = bay(154.5) - .38, tail = (e, f) => { const i = e.path.findIndex(f); if (i < 0) throw Error(`${e.id} lies otherwise now`); return e.path.slice(i); };
  lay(a, [a.path[0], at(154.4, 4.512, 2.3), at(up, 4.512, 2.3), at(up, 4.512, TOP), at(up, 3.09, TOP), at(up, 3.09, 2.443), at(155.6, 3.09, 2.443), ...tail(a, p => p[0] > 155.65 && p[1] > 3).slice(0, 2), at(155.9, -3.3, 2.59), at(156.08, -3.62, 2.59), ...tail(a, p => p[0] > 156.1)]);
  lay(b, [b.path[0], at(96.3, -4.512, 2.3), at(96.8, -4.512, 2.3), at(96.8, -4.512, TOP), at(96.8, -3.09, TOP), at(96.8, -3.09, 2.391), at(95.14, -3.09, 2.391), ...tail(b, p => p[0] < 95.05)]);
  lay(c, [c.path[0], at(140.559, -5.64, 2.33), at(140.559, -4.512, 2.33), at(140.04, -4.512, 2.33), at(140.04, -4.512, TOP), at(140.04, -3.12, TOP), at(140.04, -3.12, 2.3), at(137.886, -3.12, 2.3), at(137.886, -.54, 2.3), at(137.886, -.54, TOP), at(137.6, -.54, TOP), ...tail(c, p => p[0] < 137.7 && p[1] > -.5)]);
  // The marks of the casing count the legs of the old course. How high each stands, and on what wood, says signs-hang.mjs --clad afterwards.
  for (const e of [a, b, c]) { e.cased = e.path.slice(1).map((_, i) => i); delete e.tall; delete e.clad; } }
// When C gets its own passages, the lead to its foremost gentlemen's lavatory loses the false ceiling it hangs from. A way for it was
// found on 31 December, along the beam at x 192.1 under the trunk C-fresh-1218 and forward under the beams of B:
// [192.1, 6.86, 22.705], [192.1, 6.34, 22.71], [192.1, 6.26, 22.905], [192.1, 5.96, 22.905], [193.2, 5.96, 22.925], [194.1, 5.96, 22.945], [194.31, 6.16, 22.95], [194.7, 6.16, 22.958]
{ const left = ducts(), ids = new Set(left.map(e => e.id)); for (const e of left) if (Array.isArray(e.to)) e.to = e.to.filter(i => ids.has(i)); for (const e of left) for (const i of L(e.from)) if (i.startsWith('air/duct/B-') && !ids.has(i)) throw Error(`${e.id} hangs on ${i}, which is gone`); const fed = new Set(left.flatMap(e => L(e.from))); for (const e of left) if (/^air\/duct\/B-(fresh|foul)-/.test(e.id) && !fed.has(e.id) && !L(e.to).length) console.log('leads nowhere:', e.id); }

// Each list keeps the form it has: laid out in full, or a line to each run.
const put = (n, j, key) => { const row = a => '[\n' + a.map(e => JSON.stringify(e)).join(',\n') + '\n]'; writeFileSync(resolve(dir, n + '.json'), '{\n' + Object.entries(j).map(([k, v]) => JSON.stringify(k) + ': ' + (k === key ? row(v) : JSON.stringify(v))).join(',\n') + '\n}\n'); };
put('electrical', el, 'entries'); put('electrical-cabins', cab, cab.entries ? 'entries' : 'runs'); put('plumbing-fresh', fresh, fresh.entries ? 'entries' : 'runs'); put('ventilation', air, 'groups'); put('signs-wires', signs, 'entries');
writeFileSync(resolve(dir, 'plumbing-waste.json'), readFileSync(resolve(dir, 'plumbing-waste.json'), 'utf8').split('\n').map(l => { if (l.startsWith('"ventEnds": ')) return '"ventEnds": ' + JSON.stringify(waste.ventEnds) + (l.endsWith(',') ? ',' : ''); const id = l.match(/^\{"id":"(waste\/vent\/[^"]+)"/)?.[1]; return vents.has(id) ? JSON.stringify(WASTE.find(e => e.id === id)) + (l.endsWith(',') ? ',' : '') : l; }).join('\n'));
console.log(`${moved} feeders behind the coves, ${hops} crossings of cabin cables over the panel, ${across} over the mouths of cross passages, ${pipes} pipes under the deck, ${vents.size} air pipes, ${ducked} times under a beam`);
