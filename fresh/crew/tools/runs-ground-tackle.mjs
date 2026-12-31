// Steam and exhaust of the windlass and capstan engines on C, led to the flanges the engines
// have: ship/ground-tackle/engine.mjs and winch.mjs, places ship/ground-tackle/places.mjs.
// Page crew/props/ground-tackle.md. Called at the end of runs-links.mjs; a second call changes
// nothing. By itself it works on a copy only:
//
//   FRESH_RUNS=<copy of crew/runs> node fresh/crew/tools/runs-ground-tackle.mjs [--dry]
//
// All ways are inferred. Forward the steam main comes up in the middle, between the wheels of
// the two cable holders, and goes along under the beams of B. The exhaust goes back beside the
// steam, through the firemen's passage, and up with the uptake of boiler room 6 into the open
// air, as the waste steam pipe of room 2 does; no source shows it. Aft both hang on the pipes
// of the steering engines.
import {readFileSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {deckZ} from '../../ship/plan.mjs';
import {MACHINES, PART, flanges} from '../../ship/ground-tackle/places.mjs';
import {RODS} from '../../ship/trades/ground-tackle.mjs';

const r3 = p => p.map(v => Math.round(v * 1e4) / 1e4), INF = {evidence: 'The Shipbuilder 1911, p0330: steam windlass and capstan engines on C; places NARA 5722336', status: 'inferred', part: 'ground-tackle/pipes'};
const S = x => deckZ('B', x) - .46, X = x => deckZ('B', x) - .70; // headers under the beams of B, steam and exhaust
const Z1 = x => deckZ('B', x) - .80, AFT = {steam: 239.875, exhaust: 240.1}; // to the after pair both pass under the air duct
// Where the pipes of the two windlass engines stand. Each has a branch piece of its own on the main, set
// apart (ship/pipe-nodes.mjs): no cross of cast iron is known for such a pipe. The exhausts lean into
// the main the way it flows, aft: International Marine Engineering, January 1910, p. 23.
const BY = {steam: {port: 244.9, stbd: 244.45}, exhaust: {port: 245.77, stbd: 245.2}};
const UP = {steam:[241.45, -.45], exhaust: [241.45, .15]}; // where they come up through C

export function groundTackle({row, add}) {
  const set = (id, o) => { const e = row(id); delete e.through; delete e.seen; delete e.unbuilt; Object.assign(e, o); delete e.laid; /* it was in the lists before: runs-finish.mjs takes out whatever is `laid: 'links'`, and nothing would bring this back */ return e; }, F = flanges();
  const run = (id, what, path, size, o) => { const e = {id, sys: 'steam', what, path: path.map(r3), size, bore: Math.round((size - .04) * 1e3) / 1e3, hold: {by: 'hanger', every: 2, dir: [0, 0, 1], reach: 1.6}, fails: ['cut'], hot: true, laid: 'links', ...INF, ...o, bend: Math.max(size, o.bend ?? 0)}; add('machinery', e); };
  const engine = (id, k, from, note) => add('machinery', {id, sys: 'steam', what: 'engine', at: r3(F[k].at), joints: {steam: r3(F[k].steam), exhaust: r3(F[k].exhaust)}, from, laid: 'links', ...INF, part: F[k].part, note});

  // --- forward -------------------------------------------------------------------------------------
  const W = row('steam/windlass'), i = W.path.findIndex(p => p[0] > 235), z = W.path[i][2], [sx, sy] = UP.steam, [ex, ey] = UP.exhaust;
  set(W.id, {path: [...W.path.slice(0, i), [sx, -1.12, z], [sx, sy, z], [sx, sy, S(sx)]].map(r3), bend: [...Array(i - 1).fill(.4), .33, .33], laid: 'links', to: undefined, note: 'Drawn in boiler room 6 and in the passage. Its way up from the passage to C, cased in at the after side of bulkhead B, is inferred.'}); delete row(W.id).to;
  run('steam/windlass-header', 'main', [[sx, sy, S(sx)], [244.9, sy, S(244.9)], [247.6, sy, S(247.6)]], .15, {from: [W.id], to: [], note: 'Under the beams of B, with a branch to every engine and that of the hawser winch at its end'});
  run('steam/hawser-winch-steam', 'branch', [[247.6, sy, S(247.6)], [248.35, sy, S(248.35)], [248.35, sy, F.winch.steam[2]], F.winch.steam], .07, {from: ['steam/windlass-header'], to: ['steam/hawser-winch'], bend: .12, note: 'Way inferred'});
  run('steam/hawser-winch-exhaust', 'branch', [F.winch.exhaust, [248.75, ey, F.winch.exhaust[2]], [248.75, ey, X(248.75)], [247.6, ey, X(247.6)]], .08, {from: ['steam/hawser-winch'], to: ['steam/windlass-exhaust'], bend: .12, note: 'Way inferred'});
  run('steam/windlass-exhaust', 'main', [[247.6, ey, X(247.6)], [245.2, ey, X(245.2)], [ex, ey, X(ex)], [ex, ey, z - .02], [240.9, ey, z - .02], [240.9, -.72, z - .02], [229.54, -.72, z - .02], [229.54, -.72, 3.5], [228.2, -1.08, 3.5], /* under the roof of the firemen's passage and round door D-aft */ [198.1, -1.08, 3.5], [198.1, -1.08, 4.6], [198.1, 1.84, 4.6], /* close down the bulkhead, clear of the looks at the furnace indicator */ [197.07, 1.84, 4.6], [197.07, 1.84, 8.40], [191.638, 1.84, 8.40], [191.638, 1.97, 8.90], [191.638, 1.97, 13.5]], .16, {bend: .24, from: ['steam/hawser-winch-exhaust'], to: ['open air'], note: 'Above z 13.5 it follows the uptake, like steam/waste-2. That it went there is a guess: no source shows where the forward deck machinery exhausted'});
  run('steam/windlass-aft', 'branch', [[sx, sy, Z1(sx)], [AFT.steam, sy, Z1(AFT.steam)]], .13, {from: [W.id], to: [], note: 'To the engines of the after pair of capstans'});
  run('steam/windlass-exhaust-aft', 'branch', [[AFT.exhaust, ey, F['fwd-port'].exhaust[2]], [AFT.exhaust, ey, Z1(AFT.exhaust) - .25], [ex, ey, Z1(ex) - .25]], .15, {from: ['steam/capstan-fwd-exhaust-port', 'steam/capstan-fwd-exhaust-stbd'], to: ['steam/windlass-exhaust'], note: 'From the engines of the after pair of capstans'});
  for (const [n, s] of [['port', 1], ['stbd', -1]]) {
    const f = F['windlass-' + n], c = F['fwd-' + n], w = `steam/windlass-engine-${n}`, id = n === 'port' ? 'steam/windlass-cross' : 'steam/windlass-stbd';
    set(w, {at: r3(f.at), joints: {steam: r3(f.steam), exhaust: r3(f.exhaust)}, from: [id], laid: 'links', ...INF, part: f.part, note: 'Works the cable holder over it and the foremost capstan of its side'});
    set(id, {what: 'branch', path: [[BY.steam[n], sy, S(BY.steam[n])], [BY.steam[n], f.steam[1], S(BY.steam[n])], [BY.steam[n] - (n === 'port' ? .35 : .1), f.steam[1], f.steam[2]], f.steam].map(r3), size: .12, bore: .09, bend: .12, from: ['steam/windlass-header'], to: [w], laid: 'links', hot: true, ...INF, note: 'Way inferred'});
    run(`steam/windlass-exhaust-${n}`, 'branch', [f.exhaust, [BY.exhaust[n] - .35, f.exhaust[1], f.exhaust[2]], [BY.exhaust[n], f.exhaust[1], X(BY.exhaust[n])], [BY.exhaust[n], ey + s * .4, X(BY.exhaust[n])], [BY.exhaust[n] - .4, ey, X(BY.exhaust[n] - .4)]], .15, {from: [w], to: ['steam/windlass-exhaust'], bend: .13});
    const k = `steam/capstan-engine-fwd-${n}`; engine(k, 'fwd-' + n, [`steam/capstan-fwd-${n}`], n === 'stbd' ? 'Works its capstan and the drum at a lower level beside it' : 'Works its capstan');
    run(`steam/capstan-fwd-${n}`, 'branch', [[AFT.steam, sy, Z1(AFT.steam)], [AFT.steam, c.steam[1], Z1(AFT.steam)], [AFT.steam, c.steam[1], c.steam[2]], c.steam], .10, {from: ['steam/windlass-aft'], to: [k]});
    run(`steam/capstan-fwd-exhaust-${n}`, 'branch', [c.exhaust, [AFT.exhaust, c.exhaust[1], c.exhaust[2]], [AFT.exhaust, ey, c.exhaust[2]]], .13, {from: [k], to: ['steam/windlass-exhaust-aft'], bend: .07});
  }
  engine('steam/hawser-winch', 'winch', ['steam/hawser-winch-steam'], 'Winch of the centre anchor’s hawser, two cylinders');

  // --- a stop valve to every engine, near it and in reach, so that one can be shut off and the rest work on.
  // The same article: a valve where the supply leaves the main is not needed, but no engine may put out the others.
  const stop = (id, run, at, turn) => add('machinery', {id: 'steam/stop/' + id, sys: 'steam', what: 'valve', at: r3(at), turn, from: [run], fails: ['cut'], laid: 'links', ...INF, evidence: 'International Marine Engineering, January 1910, p. 23: deck machinery arranged so that one can be shut off without the others', note: 'That each had its own, and its place, inferred'});
  for (const [n, s] of [['port', 1], ['stbd', -1]]) {
    stop('windlass-' + n, n === 'port' ? 'steam/windlass-cross' : 'steam/windlass-stbd', [243.95, F['windlass-' + n].steam[1], F['windlass-' + n].steam[2]], [0, s, 0]);
    stop('fwd-' + n, 'steam/capstan-fwd-' + n, [AFT.steam, s * .95, Z1(AFT.steam)], [-1, 0, 0]); // inboard of the rod to the change valve, so that a hand gets round the wheel
  }
  stop('winch', 'steam/hawser-winch-steam', [248.95, sy, F.winch.steam[2]], [0, 0, 1]);

  // --- the hand wheels on deck, each with its rod: straight lengths, a box of bevels at every corner,
  // and at the end what it moves: the change valve of an engine or the brake of a cable holder
  const DECK = {evidence: 'W. H. Rau 1911, forecastle of Olympic, for the wheels; The Shipbuilder 1907, Fig. 153 (Mauretania, same maker), for rods to the valves', status: 'inferred', laid: 'links'};
  for (const r of RODS) {
    const id = `signal/${r.kind === 'brake' ? 'brake' : 'valve'}-wheel/${r.to}`, P = r.path.map(r3), end = `${id}/${r.kind === 'brake' ? 'brake' : 'valve'}`; let from = id;
    add('machinery', {id, sys: 'signal', what: 'wheel', at: P[0], joints: {rod: P[0]}, from: ['hand'], fails: [], part: 'ground-tackle/stands', ...DECK});
    for (let i = 1; i < P.length; i++) {
      add('machinery', {id: `${id}/rod-${i}`, sys: 'signal', what: 'rod', path: [P[i - 1], P[i]], size: .029, bend: 0, hold: {by: 'hanger', every: 1.6, dir: [0, 0, 1], reach: 1.2}, fails: ['cut'], from: [from], part: 'ground-tackle/controls', ...DECK}); from = `${id}/rod-${i}`;
      if (i < P.length - 1) { add('machinery', {id: `${id}/bevel-${i}`, sys: 'signal', what: 'bevel box', at: P[i], from: [from], fails: ['cut'], part: 'ground-tackle/controls', ...DECK}); from = `${id}/bevel-${i}`; }
    }
    const m = MACHINES.find(m => m.id === r.to); add('machinery', {id: end, sys: 'signal', what: r.kind === 'brake' ? 'brake' : 'valve', at: P.at(-1), from: [from], fails: ['cut'], part: m ? PART(m) : 'ground-tackle/cable-holders', ...DECK, note: r.end});
    if (m) { const e = row({'windlass-port': 'steam/windlass-engine-port', 'windlass-stbd': 'steam/windlass-engine-stbd', 'fwd-port': 'steam/capstan-engine-fwd-port', 'fwd-stbd': 'steam/capstan-engine-fwd-stbd'}[r.to]); e.needs = [end]; e.joints = {...e.joints, valve: P.at(-1)}; }
  }

  // --- aft, from the pipes of the steering engines -------------------------------------------------
  const zs = row('steam/steering').path.at(-1)[2], ze = row('steam/steering-exhaust').path[0][2];
  for (const [n, s] of [['port', 1], ['stbd', -1]]) {
    const a = F['aft-' + n], b = F['poop-' + n], ys = s * 5.45, ye = s * 5.66, e1 = `steam/capstan-engine-aft-${n}`, e2 = `steam/capstan-engine-poop-${n}`, main = `steam/capstan-aft-${n}`, back = `steam/capstan-aft-exhaust-${n}`;
    const from = s > 0 ? [6.8, 4.3, zs] : row('steam/steering').path.at(-1), to = s > 0 ? [7.1, 4.72, ze - .35] : row('steam/steering-exhaust').path[0], fx = s > 0 ? 6.8 : 6.2; // to starboard round a cable that comes down at y -4.3
    run(main, 'branch', [from, ...(s > 0 ? [] : [[from[0], -3.70, zs], [6.2, -3.95, zs]]), [fx, ys, zs], [b.steam[0] - .2, ys, zs], [a.steam[0] - .2, ys, zs], [a.steam[0] - .2, a.steam[1], zs], [a.steam[0] - .2, a.steam[1], a.steam[2]], a.steam], .11, {from: ['steam/steering'], to: [e1], bend: .09});
    run(back, 'branch', [a.exhaust, [a.exhaust[0] - .45, a.exhaust[1], a.exhaust[2]], [a.exhaust[0] - .45, a.exhaust[1], ze], [a.exhaust[0] - .45, ye, ze], [7.1, ye, ze], ...(s > 0 ? [[7.1, ye, ze - .35]] : []), to], .14, {from: [e1], to: ['steam/steering-exhaust'], bend: .12});
    const [bx, by] = b.steam, xb = bx - .3; // over the engine to its outboard side, where the valve is
    run(main + '-fore', 'branch', [[bx, ys, zs], [bx, by + s * .22, zs], [bx, by + s * .22, b.steam[2]], b.steam], .11, {from: [main], to: [e2], bend: .09});
    run(back + '-fore', 'branch', [b.exhaust, [bx, by + s * .42, b.exhaust[2]], [xb, by + s * .42, b.exhaust[2]], [xb, by + s * .42, ze], [xb, ye, ze]], .13, {from: [e2], to: [back], bend: .1});
    stop('aft-' + n, main, [a.steam[0] - .2, s * 4.2, zs], [1, 0, 0]); stop('poop-' + n, main + '-fore', [bx, s * 6.4, zs], [0, 0, -1]); // this pipe lies 2.3 over C: spindle down, wheel in reach
    engine(e1, 'aft-' + n, [main], n === 'port' ? 'Works its capstan and the fifth drum, on the middle line' : 'Works its capstan'); engine(e2, 'poop-' + n, [main + '-fore'], 'Works its capstan');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = process.env.FRESH_RUNS, own = fileURLToPath(new URL('../runs/', import.meta.url)); if (!dir || resolve(dir) === resolve(own)) { console.error('Name a copy of crew/runs in FRESH_RUNS'); process.exit(2); }
  const file = join(dir, 'machinery.json'), text = readFileSync(file, 'utf8'), all = JSON.parse(text), L = all.runs, by = new Map(L.map(e => [e.id, e])), was = L.length;
  const {holes} = await import('./runs-finish.mjs');
  groundTackle({row: id => { if (!by.has(id)) throw Error('No run called ' + id); return by.get(id); }, add: (list, e) => { if (by.has(e.id)) Object.assign(by.get(e.id), e); else { L.push(e); by.set(e.id, e); } }});
  const mine = L.filter(e => e.part?.startsWith('ground-tackle/') || e.id === 'steam/windlass'); if (typeof holes === 'function') holes(mine.filter(e => e.path));
  if (!process.argv.includes('--dry')) writeFileSync(file, text.slice(0, text.indexOf('"runs"')) + '"runs": [\n' + L.map(e => '  ' + JSON.stringify(e)).join(',\n') + '\n ]\n}\n');
  console.log(`${mine.length} runs and engines of the ground tackle, ${L.length - was} of them new`);
}
