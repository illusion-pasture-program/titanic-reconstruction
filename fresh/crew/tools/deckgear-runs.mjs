// Every load of the open decks followed to what holds it: stays, shrouds,
// funnel guys, aerial, boat falls, derrick, cable from anchor to locker.
// Writes fresh/crew/runs/deckgear.json (RULES 5) and prints what misses its hold
// in the present model. Heights come from the plan, so a moved deck moves the
// runs. Run: node fresh/crew/tools/deckgear-runs.mjs
import {writeFileSync} from './runs-lock.mjs';
import {plan, deckZ, deckHalf, CHAIN, chainAxis} from '../../ship/plan.mjs';
import {half} from '../../ship/sheets.mjs';
import '../../ship/photo-places.mjs'; // the feet of the guys where photographs have them, before the plan is read below

const r3 = v => Math.round(v * 1000) / 1000, P = p => p.map(r3), mix = (a, b, t) => a + (b - a) * t;
const dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const out = [], misses = [], crosses = [];
const JOINTS = [102.7, 172.9]; // expansion joints, runs/hull.json and #76
const {rig, poles, moorings, groundTackle, funnels, boats, cargo} = plan;
const NARA = 'NARA 5722336 profile', RP = 'Titanic rigging plan (yard no. 401)';
const mast = m => z => [m.base - (z - m.z0) * m.rake, 0, z];
const fore = mast(poles.fore), main = mast(poles.main);
const thing = o => out.push({sys: 'rig', ...o, at: P(o.at)});
const run = o => {
  const path = o.path.map(P); out.push({sys: 'rig', bend: .3, ...o, path});
  for (const j of JOINTS) if (Math.min(...path.map(p => p[0])) < j && Math.max(...path.map(p => p[0])) > j) crosses.push(`${o.id} over x ${j}`);
};
// A wire from an eye on something solid to a band on something solid.
function wire(id, foot, head, {d = .032, holds, band, evidence, status, note, fails = ['cut']}) {
  thing({id: id + '/eye', what: 'eyeplate', at: foot, from: ['open air'], fails, evidence, status: 'inferred', note: `On ${holds}. Place of the eye from the wire's end; form inferred.`});
  thing({id: id + '/band', what: 'band', at: head, from: ['open air'], fails, evidence, status: 'inferred', note: `On ${band}.`});
  run({id, what: 'wire', from: [id + '/eye'], needs: [id + '/band'], path: [foot, head], size: d, hold: {at: []}, fails, seen: [[0, r3(dist(foot, head))]], evidence, status, note});
}

// ---- standing rigging in the data
for (const s of rig.stays) {
  const [x, y, z] = s.foot, f = /foremast/.test(s.id), deck = deckZ(s.d ?? 'C', x, y), side = Math.abs(y) > 5;
  const where = side ? Math.abs(deckHalf(s.d ?? 'C', x) - Math.abs(y)) : 0;
  misses.push([s.id, 'foot over deck ' + (s.d ?? '?'), r3(z - deck), 'from deck edge', r3(where)]);
  wire('rig/' + s.id, s.foot, s.head, {d: /shroud/.test(s.id) ? .036 : .03, holds: side ? 'the deck or bulwark at the side' : 'the centreline of the deck', band: f ? 'the foremast' : 'the mainmast',
    evidence: `${NARA}; ${RP}` + (f && /shroud/.test(s.id) ? '; photograph st0311 (rattled pair at the forecastle break), st0343' : f ? '; photograph st0343' : '; photograph st0402'), status: 'measured'});
}
// ---- wires on the plans that the data lacks. Ends read at 30 px/m: about .3 m.
const roof = x => deckZ('boat', x) + 2.75;
for (const [n, foot, z] of [['hounds', [56.4, 0, roof(56.4)], poles.main.hounds], ['middle', [71, 0, roof(71)], 57], ['upper', [71, 0, roof(71)], poles.main.upper]])
  wire('rig/mainmast/forward stay ' + n, foot, main(z), {holds: 'the roof of the house', band: 'the mainmast', evidence: NARA + ', read at 30 px/m; ' + RP + ' full view', status: 'measured', note: 'Missing from fresh/data/ship.json. Foot height is the usual house roof; settle it on the built roof.'});
{ const f = funnels.stack.find(t => t.id === 'funnel 1'), z = f.collar, x = f.x - f.rake * (z - f.z0) + f.a;
  wire('rig/foremast/signal stay', [x, 0, z], fore(57), {d: .02, holds: 'the collar of funnel 1, fore side', band: 'the foremast', evidence: `${NARA}; ${RP}: "arc lamp halliards" hang from it`, status: 'measured', note: 'Missing from the model. End on the funnel is inferred at its collar.'}); }
// ---- aerial with its halyards
const [A, B] = rig.endsOfAerial, S = [['aft', A, main(poles.main.upper), 'the mainmast'], ['fore', B, fore(poles.fore.upper), 'the foremast']];
for (const [n, e, h, on] of S) {
  thing({id: 'rig/aerial/spreader ' + n, what: 'spreader', at: e, from: ['open air'], fails: ['cut'], part: 'upper/aerial', evidence: NARA, status: 'measured'});
  thing({id: 'rig/aerial/block ' + n, what: 'block', at: h, from: ['open air'], fails: ['cut'], evidence: NARA, status: 'inferred', note: 'On ' + on + '.'});
  run({id: 'rig/aerial/halyard ' + n, what: 'halyard', from: ['rig/aerial/block ' + n], to: ['rig/aerial/spreader ' + n], path: [h, e], size: .02, hold: {at: []}, fails: ['cut'], seen: [[0, r3(dist(h, e))]], evidence: NARA, status: 'measured'});
  misses.push(['aerial ' + n, 'spreader to mast at its height', r3(dist(e, (n === 'aft' ? main : fore)(e[2]))), '', '']);
}
run({id: 'rig/aerial/wires', what: 'aerial, four wires', from: ['rig/aerial/spreader fore'], to: ['rig/aerial/spreader aft'], path: [B, A], size: [2.2, .01], side: [0, 1, 0], hold: {at: []}, fails: ['cut'], part: 'upper/aerial', evidence: NARA + '; British report, electrical page', status: 'measured', note: 'Chord; the sag is inferred.'});
// ---- funnel guys
for (const s of funnels.stays) {
  const [x, y, z] = s.foot;
  misses.push([s.id, 'foot over boat deck', r3(z - deckZ('boat', x, y)), 'inboard of edge', r3(deckHalf('boat', x) - Math.abs(y))]);
  wire('rig/' + s.id.replaceAll(' / ', '/'), s.foot, s.head, {d: .032, holds: z - deckZ('boat', x, y) > 1 ? 'the roof of the officers\' house (st0403)' : 'the boat deck, over a deck girder', band: 'the collar of funnel ' + s.number, fails: ['cut'], evidence: `${NARA}; photographs st0393, st0394, st0400`, status: 'measured'});
}
// ---- boat falls: treble blocks, down inboard over a sheave to a bollard
export const FALL = {head: 3.45, sheave: 1.2, in: 1.35, hook: .4508};
for (const b of boats) if (b.kind !== 'collapsible') for (const e of [1, -1]) {
  const s = Math.sign(b.y), x = b.x + e * FALL.hook * b.length, z = deckZ('boat', x), yb = Math.abs(b.y), up = b.placement === 'outboard' ? 2.9 : FALL.head, id = `rig/boat ${b.id}/${e > 0 ? 'fore' : 'after'} fall`;
  const head = [x, s * yb, z + up], hook = [x, s * yb, b.z + b.depth * 1.22], sheave = [x, s * (deckHalf('boat', x) - 3.05), z + FALL.sheave], cleat = [x, sheave[1], z + .35];
  const evidence = 'st0394, st0393; Shipbuilder 1911 p0330 Fig. 143; British report, boats: treble blocks (double for the cutters); q3291 staghorn in the deck', cut = b.kind === 'cutter';
  thing({id: id + '/head', what: 'davit head', at: head, from: ['open air'], fails: ['cut'], evidence, status: 'inferred', note: `Height ${up} m over the deck scaled from Fig. 143 (3.2 to 3.7).`});
  thing({id: id + '/bollard', what: 'bollard', at: cleat, from: ['open air'], fails: ['cut'], evidence, status: 'inferred'});
  run({id: id + '/parts', what: `fall, ${cut ? 4 : 6} parts`, from: [id + '/head'], path: [head, hook], size: [.2, .1], side: [1, 0, 0], hold: {at: []}, fails: ['cut'], seen: [[0, r3(dist(head, hook))]], evidence, status: 'inferred', note: 'Ends in the lifting hook of the boat. Round of the rope not given.'});
  run({id: id + '/lead', what: 'fall, hauling part', from: [id + '/head'], to: [id + '/bollard'], path: [head, sheave, cleat], size: .032, hold: {at: []}, fails: ['cut'], seen: [[0, 9]], evidence, status: 'inferred'});
}
// ---- derrick stowed up the mast, as she sailed
{ const L = 64 * .3048, z0 = deckZ('B', poles.fore.base - .7) + 8 * .3048, at = t => { const p = fore(z0 + L * t * Math.cos(Math.atan(poles.fore.rake))); return [p[0] - .72, 0, p[2]]; };
  thing({id: 'rig/derrick/step', what: 'step plate', at: at(0), from: ['open air'], fails: [], evidence: RP + ': step plate 8 ft up', status: 'measured'});
  thing({id: 'rig/derrick/clamp', what: 'strong clamp', at: at(.97), from: ['open air'], fails: [], evidence: RP + '; st0343', status: 'measured'});
  run({id: 'rig/derrick/spar', what: 'derrick, 64 ft', from: ['rig/derrick/step'], needs: ['rig/derrick/clamp'], path: [at(0), at(.97)], size: .4, hold: {at: []}, fails: [], part: 'upper/derrick', evidence: RP + ': 64 ft derrick stowed up mast; seen so on 10 April 1912 in st0343', status: 'photograph'}); }
// ---- ground tackle, one side and its mirror
const item = k => moorings.items.filter(i => i.kind === k);
const LOCK = {a: 245.1, b: 248.86}; // chain locker, plan rooms f-, g-, orlop-chain-locker
for (const s of [-1, 1]) {
  const n = s < 0 ? 'starboard' : 'port', of = k => item(k).find(i => i.s === s), fl = x => deckZ('B', x), g = groundTackle.sides.find(t => t.side === s), id = 'rig/cable/' + n;
  const w = of('windlass') ?? {x: 242.351, y: s * 1.472}, pipe = of('pipe'), comp = of('compressor'), haw = of('hawse');
  const yl = s * .937, top = [pipe.x, pipe.y, fl(pipe.x)], way = chainAxis(s, 0, top).map(P), foot = way.at(-1), floor = P([foot[0], foot[1], deckZ('orlop', foot[0]) + .3]), wayAt = d => { const z = deckZ(d, 244.5), i = Math.max(1, way.findIndex(p => p[2] <= z)), [a, b] = [way[i - 1], way[i]], t = (a[2] - z) / (a[2] - b[2]); return P([mix(a[0], b[0], t), mix(a[1], b[1], t), z]); };
  const shell = [g.x, s * half(g.x, g.z), g.z];
  thing({id: id + '/clench', what: 'clench', at: floor, from: ['open air'], fails: [], evidence: 'Plan: chain locker, F to orlop, x 245.1 to 248.9', status: 'inferred', note: 'Bitter end. No drawing of it found.'});
  run({id: id + '/spurling pipe', what: 'cable in its pipe', from: [id + '/clench'], path: [floor, ...way.slice(1).reverse(), top], size: 2 * CHAIN.r, bore: 2 * CHAIN.bore, bend: .5, hold: {at: []}, through: ['B', 'C', 'D', 'E'].map(d => ({what: d + ' deck', at: wayAt(d), by: 'pipe', d: .6})), fails: [], part: 'upper/cable-locker', evidence: CHAIN.evidence, status: 'measured', note: 'The after of the two tubes in the casing on D and E. From the mouth to D inferred.'});
  run({id: id + '/forward tube', what: 'forward tube of the casing', from: ['open air'], path: chainAxis(s, 1).map(P), size: 2 * CHAIN.r, bore: 2 * CHAIN.bore, bend: .5, hold: {at: []}, through: ['D', 'E'].map(d => ({what: d + ' deck', at: P([...CHAIN[d][s][1], deckZ(d, CHAIN[d][s][1][0])]), by: 'pipe', d: .6})), fails: [], part: 'upper/cable-locker', evidence: CHAIN.evidence, status: 'measured', note: 'Beside the tube of the cable, a web between. Its use is not recorded.'});
  thing({id: id + '/holder', what: 'cable holder', at: [w.x, w.y, fl(w.x) + .5], joints: {out: P([w.x, yl, fl(w.x) + .5]), in: P(top)}, from: [id + '/spurling pipe'], fails: [], part: 'upper/windlass', evidence: 'NARA; Shipbuilder 1911 p0330', status: 'measured'});
  run({id, what: 'stud cable 3 3/8 in', from: [id + '/holder'], path: [[w.x, yl, fl(w.x) + .5], [comp.x, mix(yl, haw.y, .8), fl(comp.x) + .22], [haw.x, haw.y, haw.z + .1], shell], size: .31, bend: .31, hold: {at: []}, through: [{what: 'B deck', at: P([haw.x, haw.y, haw.z]), by: 'hawse pipe', d: .97}, {what: 'shell', at: P(shell), by: 'hawse pipe', d: 1.04}], fails: [], seen: [[0, r3(haw.x - w.x)]], evidence: 'NARA forecastle and profile; Shipbuilder 1911 p0329, p0330', status: 'measured', note: 'The straight pipe from deck to shell is missing from the model.'});
  thing({id: id + '/anchor', what: 'anchor, 7 3/4 tons', at: shell, from: [id], fails: [], part: 'upper/bower-anchors', evidence: 'Shipbuilder 1911 p0329; st0188', status: 'photograph'});
  misses.push(['hawse pipe ' + n, 'deck to shell, no pipe', r3(dist([haw.x, haw.y, haw.z], shell)), '', '']);
  misses.push(['spurling ' + n, 'pipe mouth to locker floor, nothing', r3(dist(top, floor)), '', '']);
}
{ const x = 250.5, c = deckZ('C', x), st = groundTackle.stem;
  thing({id: 'rig/hawser/drum', what: 'hawser drum', at: [x, 0, c + .9], from: ['open air'], fails: [], evidence: 'Shipbuilder 1911 p0330; NARA C deck, x 249 to 252', status: 'measured', note: 'Height inferred.'});
  run({id: 'rig/hawser', what: 'steel hawser 9 1/2 in, 175 fathoms', from: ['rig/hawser/drum'], path: [[x, 0, c + .9], [st.x, 0, st.z]], size: .077, hold: {at: []}, through: [{what: 'stem', at: P([st.x, 0, st.z]), by: 'stem hawse pipe', d: .4}], fails: [], evidence: 'Shipbuilder 1911 p0330', status: 'inferred', note: 'Straight lead; fairleads unknown.'}); }

for (const o of out) for (const k of Object.keys(o)) if (o[k] === undefined) delete o[k];
writeFileSync(new URL('../runs/deckgear.json', import.meta.url), '[\n' + out.map(o => JSON.stringify(o)).join(',\n') + '\n]\n');
const ids = new Set(out.map(o => o.id)), bad = out.flatMap(o => [...(o.from ?? []), ...(o.needs ?? []), ...(o.to ?? [])].filter(k => !ids.has(k) && k !== 'open air').map(k => o.id + ' -> ' + k));
// Do linked ends meet within .01 m?
const by = Object.fromEntries(out.map(o => [o.id, o])), ends = o => o.path ? [o.path[0], o.path.at(-1)] : [o.at, ...Object.values(o.joints ?? {})];
for (const o of out) for (const k of [...(o.from ?? []), ...(o.needs ?? []), ...(o.to ?? [])]) if (by[k]) { const m = Math.min(...ends(o).flatMap(a => ends(by[k]).map(b => dist(a, b)))); if (m > .01) bad.push(`${o.id} misses ${k} by ${r3(m)}`); }
console.log(out.length, 'entries,', out.filter(o => o.path).length, 'runs; faults:', bad.length ? bad : 'none');
if (ids.size !== out.length) console.log('DOUBLE IDS', out.length - ids.size);
if (process.argv.includes('--misses')) { for (const m of misses) console.log(m.join(' | ')); console.log(crosses.join('\n')); }
