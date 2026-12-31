// What hangs under D in the working passage does not stop where the drawn stretch of the
// passage does (trades/passage.mjs, x 156.60 to 204.83). Aft it goes on to bulkhead K, forward
// round the stair to D and through the walls of the third-class rooms. Until these were drawn
// each main, the tray and the casing ended there in a blunt disc in sight of anyone in the way.
//
// No course is typed here: every line is that of its run in crew/runs, cut off at the walls,
// the plating overhead and the deck. No photograph shows these two stretches; the way
// everything is hung follows H1598 (Olympic) as in the passage itself.
import {deckZ, headAt} from '../plan.mjs';
import {listOf} from '../networks.mjs';
import {overhead, cased, cut, leaving, tipOf, trayOf, X0, X1} from './passage-runs.mjs';
import {pipe} from './passage-kit.mjs';

const E = x => deckZ('E', x), top = x => headAt('E', x), Z = (x, up) => E(x) + up, SINK = .02;
const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
// Between which walls, by the plan of E: where a run comes to one it goes on SINK into it.
const AFT = {x: [102.41 - SINK, X0], up: [0, 2.643 + SINK], y: x => [x < 104.41 ? 4.52 - SINK : x < 106 ? -9 /* a way across to starboard */ : x > 123.66 && x < 125.59 ? 2.11 - SINK : x > 127.10 && x < 134.35 ? -9 : 3.09, x < 105.90 ? 8.96 + SINK : x < 106.76 ? 13.9 : x < 111.53 ? 7.42 + SINK : x < 112.47 + SINK ? 13.6 : 5.675 /* .015 behind its face: the drinking main, y 5.68, is in this wall from here on */]};
const FORE = {x: [X1, 213.94 + SINK], up: [0, 2.643 + SINK], y: x => [.2, x < 207.65 ? 8.92 + SINK /* the lobby, as far as the wall by its door */ : x < 211.24 ? 7.86 + SINK : x < 212.08 + SINK ? 6.70 + SINK : 4.59 - SINK]};
// Outboard of the end of the passage's own wall: the lobby behind it, open as far as x 202.15.
const LOBBY = {x: [202.15 - SINK, X1], up: FORE.up, y: () => [5.655, 8.92 + SINK]};
// Two cables go on across the ship to boards on the other side of the casing.
const ACROSS = [{x: [106, 109], up: AFT.up, y: () => [-6.99 - SINK, -5.71 + SINK]}, {x: [134.35, 137.87 + SINK], up: AFT.up, y: () => [-3.18, -.97]}];
const DOWN = [['mains', 'plumbing-fresh', /^(fresh|salt)\/(cold|hot)\/m3f$|^salt\/fire\/(port|to-D-105p15)$|^fresh\/drink\/m(1|3f)$/]];
const aft = overhead(AFT, DOWN).filter(r => r.line.some(p => p[1] > 3.05)), ours = new Set(aft.map(r => r.of)); // those of the starboard side are not of this way
export const ONWARD = [['aft', AFT, [...aft, ...ACROSS.flatMap(b => overhead(b, DOWN)).filter(r => ours.has(r.of))]], ['fore', FORE, [FORE, LOBBY].flatMap(b => overhead(b, DOWN))]].map(([end, box, runs]) => ({end, runs, tray: cut('el/tray/cable/E-p-fore', box)}));
const over = (line, x) => { for (let i = 1; i < line.length; i++) { const p = line[i - 1], q = line[i]; if ((p[0] - x) * (q[0] - x) <= 0 && Math.abs(q[0] - p[0]) > 1e-6) return p.map((v, k) => v + (q[k] - v) * (x - p[0]) / (q[0] - p[0])); } return null; };

export default function onward(s) {
  if (!s.byId.has('hull')) return;
  for (const {end, runs, tray} of ONWARD) {
    const frames = range(0, 130, 130).map(i => 159.106 - 63 * .9144 + i * .9144).filter(x => end === 'aft' ? x > 105.4 && x < X0 - .1 : x > X1 + .1 && x < 211.9);
    const part = (id, name, material, evidence, status, note, net, draw) => s.part({id: `onward/${end}/${id}`, name, parent: 'hull', material, evidence, status, note, ...(status === 'sister' && {ship: 'Olympic'}), net}, draw), netOf = k => [...new Set(runs.filter(r => r.group === k).map(r => r.of))], WHERE = 'This stretch is seen in no photograph; line, bores and hangers inferred.';
    const strap = (g, [x, y, z], r, up = top(x)) => { g.mat('passageBand'); const a = range(0, 2 * Math.PI, 12).map(t => [y + (r + .002) * Math.sin(t), z + (r + .002) * Math.cos(t)]); g.loft([-.014, .014].map(o => a.map(([b, c]) => [x + o, b, c])), {both: true}); g.box([x - .013, y - .003, z + r], [x + .013, y + .003, up], {}); };
    // A bar under several pipes, on rods up to the plating; blocks under those that lie higher.
    // A block ends with the bar: the wall stands a finger's breadth outboard of it.
    const bar = (g, x, z, rods, held, hung = true) => { const [a, b] = [rods[0], rods.at(-1)]; g.mat('passagePaint'); g.box([x - .02, a - .013, z - .009], [x + .02, b + .013, z], {step: .4}); if (hung) for (const y of rods) g.tube([[x, y, z - .02], [x, y, top(x)]], .007, 6, {caps: true}); for (const [p, r] of held) if (p[2] - r - z > .004) g.box([x - .018, p[1] - .016, z], [x + .018, Math.min(b + .012, p[1] + .016), p[2] - r + .003], {}); };
    for (const [k, name, ev, st] of [['mains', 'Fresh and salt water mains', 'Runs of plumbing-fresh; H1598 for how they hang', 'sister'], ['steam', 'Emergency steam pipe', 'British inquiry q19908 and Shipbuilder 1911 on the emergency sets; runs of electrical', 'inferred'], ['branches', 'Branches to closets and basins', 'Runs of plumbing-fresh', 'inferred'], ['waste', 'Waste pipes from D deck', 'Runs of plumbing-waste', 'inferred']]) {
      const mine = runs.filter(r => r.group === k); if (!mine.length) continue;
      part('pipe/' + k, `${name}, ${end === 'aft' ? 'on to bulkhead K' : 'on forward'}`, 'passagePaint', ev, st, WHERE, netOf(k), g => {
        const thin = L => L.filter((p, i) => !i || i === L.length - 1 || i % 2 || Math.hypot(...p.map((v, q) => v - L[i - 1][q])) > .05);
        for (const r of mine) pipe(g, k === 'branches' ? thin(r.line) : r.line, r.d / 2, {mat: r.lag ? 'passageLag' : 'passagePaint', bands: r.lag && k !== 'branches' ? .915 : 0, ...(k === 'branches' && {n: r.d < .05 ? 6 : 8})});
        if (k === 'branches' || k === 'waste') return;
        for (let i = 1; i < frames.length; i += 3) {
          const x = frames[i] + .02, here = mine.map(r => [over(r.line, x), r.d / 2]).filter(([p]) => p); if (!here.length) continue;
          if (k !== 'mains') { for (const [p, r] of here) strap(g, p, r); continue; }
          if (end === 'fore' && x > 206.6 && x < 210.3) { const mid = Z(x, 2.23); for (const tier of [here.filter(([p]) => p[2] > mid), here.filter(([p]) => p[2] < mid)]) bar(g, x, Math.min(...tier.map(([p, r]) => p[2] - r)), [4.655, 5.165], tier, tier.every(([p]) => p[2] < mid) /* the rods of the lower bar carry the upper one too */); }
          else if (end === 'aft' || x < 205.2) { const pack = here.filter(([p]) => p[1] > 5), one = here.filter(([p]) => p[1] <= 5); bar(g, x, Math.min(...pack.map(([p, r]) => p[2] - r)), [5.012, 5.315, 5.628], pack); for (const [p, r] of one) strap(g, p, r); }
        }
      });
    }
    part('cable/tray', 'Cable tray, going on', 'passagePaint', 'Shipbuilder 1911, p. 0304: lead-covered cables in the passages; runs of electrical', 'inferred', WHERE, ['el/tray/cable/E-p-fore', ...netOf('tray')], g => {
      const h = .1; for (const {line: L} of tray) {
        g.mat('passagePaint'); g.mould([[h, .03], [h, 0], [-h, 0], [-h, .03]].reverse(), L, {step: .6}); g.mould([[h - .003, .03], [h - .003, .003], [-h + .003, .003], [-h + .003, .03]], L, {step: 1.2});
        g.mat('passageBand'); for (const x of frames) { const p = over(L, x); if (!p || (end === 'fore' && x > 211)) continue; const [, y, z] = p; g.box([x - .011, y - h - .004, z - .004], [x + .011, y + h + .004, z], {step: 1}); for (const k of [-1, 1]) g.box([x - .011, y + k * (h + .002) - .002, z - .004], [x + .011, y + k * (h + .002) + .002, top(x)], {step: 1}); }
      }
      g.mat('passageLead'); for (const r of runs) if (r.group === 'tray') for (const k of r.pair ? [-1, 1] : [0]) g.tube(r.line.filter((p, i, L) => !i || i === L.length - 1 || i % 2 || Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) > .05).map(([x, y, z]) => [x, y + k * r.d / 2, z]), r.d / 2, 4);
    });
    // The boards these cables go to, where they stand in the way itself.
    // [its wall: 0 across the ship, 1 along it, and where; from, to]; .8 high, as Fig. 127 gives a box.
    const boards = (end === 'fore' ? [['low-D-C-p', 0, 204.84, 2.52, 3.24], ['E-D-C-p', 0, 211.235, 6.72, 7.24]] : [['low-K-J-p', 0, 104.42, 1.55, 2.50], ['E-J-H-p', 1, 2.12, 123.67, 124.25], ['low-J-H-p', 1, 2.12, 124.33, 125.25], ['E-H-G-p', 0, 134.34, 2.40, 3.05], ['low-H-G-p', 1, -1.0, 137.2, 137.86]])
      .map(([id, k, wall, a, b]) => ({id: 'el/box/' + id, k, wall, a, b, at: listOf('electrical').get('el/box/' + id).at}));
    part('cable/feeders', 'Cables from the tray to the fuse boxes, and emergency cables', 'passageLead', 'Runs of electrical and bridge', 'inferred', WHERE, [...netOf('cables'), ...trayOf(runs.filter(r => r.group === 'cables')), ...boards.map(e => e.id)], g => {
      for (const r of runs) if (r.group === 'cables') { const way = leaving(r); pipe(g, way, r.d / 2, {mat: 'passageLead', tip: tipOf(r, way)}); if (Math.abs(r.line.at(-1)[0] - r.line[0][0]) > 2) for (const x of frames.filter((_, i) => i % 2)) { const p = over(r.line, x), up = p && runs.filter(q => q !== r && q.group === 'cables').map(q => [over(q.line, x), q.d / 2]).filter(([q]) => q && Math.abs(q[1] - p[1]) < .012 && q[2] > p[2] + .01).map(([q, r]) => q[2] - r); if (p) strap(g, p, r.d / 2, up.length ? Math.min(...up) : undefined /* one over the other: it hangs from that one */); } }
      g.mat('passageIron'); for (const {k, wall, a, b, at} of boards) { const o = Math.sign(at[k] - wall), f = at[k] + o * .055, box = (p, q, l, r, lo, hi, bevel) => g.box(k ? [l, Math.min(p, q), lo] : [Math.min(p, q), l, lo], k ? [r, Math.max(p, q), hi] : [Math.max(p, q), r, hi], {bevel, step: .4}); box(wall, f, a, b, at[2] - .8, at[2], .008); box(f, f + o * .012, a + .03, b - .03, at[2] - .77, at[2] - .03, .004); }
    });
    // The boxed casing: under the ceiling along the inner wall, as in the passage. Aft it turns
    // outboard before the stewards' room and goes through K; forward it ends in a box up the wall.
    part('cable/casing', 'Boxed casing of telegraph wires, telemotor pipes and telephones, going on', 'passageDuct', 'H1598 (Olympic) for the casing; runs of bridge for its course', 'sister', WHERE, cased().filter(id => cut(id, end === 'aft' ? AFT : FORE).length), g => {
      const y0 = 3.0, y1 = 3.835, low = x => end === 'aft' && x < 106.6 ? 2.0 - .07 * (106.6 - x) / 1.4 : 2.0, high = x => end === 'aft' && x < 106.6 ? 2.108 - .038 * (106.6 - x) / 1.4 : 2.108;
      const [a, b] = end === 'aft' ? [105.2, X0] : [X1, 213.28], xs = [...new Set([a, ...(end === 'aft' ? [106.6] : []), ...range(a, b, Math.ceil((b - a) / 1.4)), b])].sort((p, q) => p - q);
      g.mat('passageDuct'); g.loft(xs.map(x => [[y0, low(x)], [(y0 + y1) / 2, low(x)], [y1, low(x)], [y1, high(x)], [y0, high(x)], [y0, low(x)]].map(([y, u]) => [x, y, Z(x, u)])), {creaseCol: [2, 3, 4], flip: false});
      for (const x of frames.filter(x => x > a + .3 && x < b - .1)) { g.mat('passagePaint'); g.box([x - .025, y0, Z(x, low(x) - .006)], [x + .025, y1 + .006, Z(x, low(x))], {step: .5}); g.box([x - .025, y1, Z(x, low(x))], [x + .025, y1 + .006, Z(x, high(x))], {step: .5}); g.box([x - .012, y1 - .06, Z(x, high(x))], [x + .012, y1 - .054, top(x)], {step: 1}); }
      g.mat('passageDuct');
      if (end === 'aft') { g.box([104.42, y0, Z(105, 1.93)], [105.2, 7.55, Z(105, 2.07)], {step: .5}); g.box([102.40, 6.90, Z(103, 1.93)], [104.42, 7.55, Z(103, 2.07)], {step: .5}); }
      else g.box([213.28, y0, Z(213.4, 2.0)], [213.50, y1, top(213.4)], {step: .5});
    });
  }
}
