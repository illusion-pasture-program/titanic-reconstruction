// The forward third-class saloon on F, piece by piece, as it would be put together: every
// member with its number, size, place, what it is fastened to and by what. Built from the
// steel list, lay.mjs and the networks, so it follows them. Then the proof: nothing hangs
// on nothing, loads go beam, girder, post, deck, and no run passes through steel or
// through another run.
//
//   node fresh/crew/tools/saloon-pieces.mjs           print the counts and what fails
//   node fresh/crew/tools/saloon-pieces.mjs --write   and write crew/runs/saloon-pieces.json
//
// Heights are those of the steel list; the room draws all of it `drop` lower (#2472).
import {realpathSync} from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {steelUnder, overPlate, faults} from '../../ship/lay.mjs';
import {SIZE} from '../../ship/bare-kit.mjs';
import {items} from '../../ship/structure/list.mjs';
import {roomOf} from '../../ship/plan.mjs';
import {lineOf} from '../../ship/networks.mjs';
import {dropOf} from '../../ship/rooms/second-third.mjs';

const ROOM = 'f-third-dining-forward', r3 = v => Array.isArray(v) ? v.map(r3) : Math.round(v * 1000) / 1000;
// Runs that show in RMG 20506 and are in the networks. The heights of the first are those of
// the steel list; the others were read off the print, so `low` says they are the room's.
const RUNS = [{id: 'waste/add.E.bath-11', what: 'lagged pipe', dots: '281-1138 x 308-326'}, {id: 'air/duct/third-saloon-forward/s', what: 'duct', dots: '75-655 x 399-438', low: true}, {id: 'el/feeder/cable/stoke-fans-3', what: 'cable', dots: '480-925 x 375-400', low: true}];
// Seen in the print, in no network yet: listed so that they are not lost.
export const MISSING = [
  {what: 'lagged pipe, bay 7F to 8F', dots: 'u 0-320, v 352-361', at: 'from the casing wall, turns up at u 320'},
  {what: 'lagged pipe outboard of the girder', dots: '1000-1265 x 393-407', at: 'x 137.3, z 13.40 (room), y -9.6 to -11.5; the network has waste/add.E.wc-8 at x 137.39'},
  {what: 'pipe beside the girder', dots: 'below the web, clips at 7F and 9F', at: 'y about -9.5, d .08 to .09'},
  {what: 'riser in a wide bend', dots: 'u 1000-1030', at: 'x 146.6, y -13.25 to -13.48'}, {what: 'plumb riser with collar at v 496', dots: 'near u 1025', at: 'd about .10'}, {what: 'riser with collar at v 512', dots: 'near u 1040', at: 'd not measured'}, {what: 'thin riser', dots: 'by the wide bend', at: 'd about .06'},
  {what: 'round bolted wall flange', dots: 'forward bulkhead', at: 'y -12.93, z 13.49 (room)'}, {what: 'about eleven more cables over the duct', dots: 'u 420-930', at: 'loose lengths'}, {what: 'single hooks under the beams', dots: '75,300 843,397 895,438 1003,420 1126,395', at: 'five'}, {what: 'curved brackets of the frames', dots: 'u 960-1045', at: 'at the ship\'s side'}];

export function pieces() {
  const r = roomOf(ROOM), [x0, , x1] = r.box, S = steelUnder('E'), B = S.beams.filter(b => b.x > x0 + .05 && b.x < x1 - .05), out = [], put = p => { out.push(p); return p.id; };
  const seen = {status: 'sister', evidence: 'RMG 20506'}, inferred = {status: 'inferred', evidence: 'by the pieces beside it'};
  put({id: 'deck/F', what: 'deck', on: []});
  const G = S.girders.filter(g => g.b > x0 && g.a < x1 && Math.abs(g.y) > 8.9 && Math.abs(g.y) < 9.3), posts = items().filter(m => m.id.startsWith('pillar/F/') && m.x > x0 && m.x < x1 && Math.abs(Math.abs(m.path[0][1]) - 9.1) < .2);
  for (const m of posts) {
    const y = m.path[0][1], g = G.find(q => q.y * y > 0 && q.a - .1 < m.x && q.b + .1 > m.x); put({id: m.id, what: 'post', x: r3(m.x), y, z: r3([m.path[0][2], m.path.at(-1)[2]]), size: m.section, on: [['deck/F', 'foot plate, inferred']], ...seen});
    put({id: `tongue/${m.id}`, what: 'tongue', x: r3(m.x), y: r3(y), size: [.13, .029, .09], on: [[m.id, 'forged from the shaft'], ...g ? [[g.id, 'two rivets .075 apart, side by side']] : []], ...seen});
  }
  for (const g of G) put({id: g.id, what: 'girder', x: r3([Math.max(g.a, x0), Math.min(g.b, x1)]), y: g.y, size: [r3(g.half * 2), r3(g.top(B[0].x) - g.foot(B[0].x))], on: posts.filter(m => m.path[0][1] * g.y > 0).map(m => [`tongue/${m.id}`, 'two rivets']), ...seen});
  B.forEach((b, i) => {
    const over = G.filter(g => g.y > b.y0 && g.y < b.y1 && g.a < b.x + .02 && g.b > b.x - .02);
    put({id: b.id, what: 'beam', x: r3(b.x), y: r3([b.y0, b.y1]), z: r3([b.foot, b.head]), on: over.map(g => [`lug/${b.id}/${g.y > 0 ? 'p' : 's'}`, 'rivets']), ...seen});
    for (const g of over) { const s = g.y > 0 ? 'p' : 's', n = B[i + 1]; put({id: `lug/${b.id}/${s}`, what: 'lug', x: r3(b.x), y: g.y, z: r3(b.foot), size: [r3(g.half * 2), SIZE.lug.thick, SIZE.lug.high], on: [[g.id, 'riveted on the table, inferred']], ...seen}); if (n) { const p = overPlate(b, n); put({id: `plate/${b.id}/${s}`, what: 'plate over girder', x: r3([p.a, p.b]), y: g.y, z: r3([p.z0, p.z1]), on: [[b.id, 'angle or flange, inferred'], [g.id, 'stands on it']], ...(i < 2 ? seen : inferred)}); } }
  });
  const drop = dropOf(ROOM);
  for (const q of RUNS) { const L = lineOf(q.id); put({id: q.id, what: q.what, path: r3(L.line.filter((_, i, A) => !i || i === A.length - 1 || i % 8 === 0).map(p => [p[0], p[1], p[2] + (q.low ? drop : 0)])), size: L.sec, dots: q.dots, on: [], ...seen, network: q.id}); }
  const bay = x => B.filter(b => b.x < x).at(-1).id, pipe = RUNS[0].id;
  for (const y of [-5.37, -8.04]) out.find(p => p.id === pipe).on.push([put({id: `strap/${y}`, what: 'strap', x: 135, y, on: [['deck/E', 'ends turned out on the deck plate, inferred']], dots: y > -6 ? 'u 281' : 'u 900-907', ...seen}), 'goes round it']);
  put({id: 'collar/-7.14', what: 'collar', x: 135, y: -7.14, on: [[pipe, 'round the joint']], dots: 'u 693', ...seen}); put({id: 'deck/E', what: 'deck', on: B.map(b => [b.id, 'rivets .10 to .15 apart, uneven'])});
  const duct = out.find(p => p.id === RUNS[1].id); duct.on.push([put({id: 'duct/bar', what: 'flat bar', x: 136.16, y: -6.05, on: [[bay(136.48), 'inferred: bolt in the flange']], dots: 'u 481-492', ...seen}), 'bolts']);
  for (const y of [-5.95, -6.46]) duct.on.push([put({id: `duct/stay/${y}`, what: 'flat stay', x: 136.2, y, on: [[bay(136.48), 'one bolt']], dots: y > -6 ? 'u 460-480' : 'u 548-565', ...seen}), 'bolt']);
  duct.on.push([put({id: 'duct/angle', what: 'angle bar', x: 136.48, y: -3.73, on: [['wall/casing', 'small bolts']], dots: 'u 75, v 395-445', ...seen}), 'rivets']); put({id: 'wall/casing', what: 'bulkhead', on: [['deck/F', 'angle, inferred']]});
  out.find(p => p.id === RUNS[2].id).on.push([bay(136.6), 'clips, about each second beam; the clips are not in our drawing']);
  return out;
}

export function proof(P = pieces()) {
  const by = new Map(P.map(p => [p.id, p])), bad = [], drop = dropOf(ROOM), r = roomOf(ROOM);
  if (by.size !== P.length) bad.push('two pieces of one name');
  for (const p of P) { for (const [q] of p.on) if (!by.has(q)) bad.push(`${p.id} is fastened to ${q}, which is not there`); if (!p.on.length && p.id !== 'deck/F') bad.push(`${p.id} hangs on nothing`); }
  // Every piece comes down to the deck in the end.
  const down = (id, way = new Set()) => id === 'deck/F' || !way.has(id) && (way.add(id), (by.get(id)?.on ?? []).some(([q]) => down(q, way))); for (const p of P) if (!down(p.id)) bad.push(`${p.id} does not come down to the deck`);
  const runs = RUNS.map(q => { const L = lineOf(q.id), W = L.line.map(p => [p[0], p[1], p[2] + (q.low ? drop : 0)]).filter(p => p[0] > r.box[0] && p[0] < r.box[2] && p[2] < r.floor(p[0]) + r.height + drop && p[1] < -3.72); return {id: q.id, W, d: L.sec.d, h: L.sec.d ?? .22, w: L.sec.d ?? .64}; });
  for (const q of runs) if (q.d) for (const f of faults({path: q.W, size: q.d}, 'E')) bad.push(`${q.id} meets ${f.what} ${f.id}`);
  { const q = runs[1], top = Math.max(...q.W.map(p => p[2])) + .11, B = steelUnder('E').beams.filter(b => b.x > 136 && b.x < 137); for (const b of B) if (b.foot < top) bad.push(`the duct stands ${(top - b.foot).toFixed(3)} up in ${b.id}`); }
  for (let i = 0; i < runs.length; i++) for (let j = i + 1; j < runs.length; j++) if (runs[i].W.some(p => runs[j].W.some(q => Math.abs(p[0] - q[0]) < (runs[i].w + runs[j].w) / 2 && Math.abs(p[1] - q[1]) < .05 && Math.abs(p[2] - q[2]) < (runs[i].h + runs[j].h) / 2))) bad.push(`${runs[i].id} and ${runs[j].id} lie in each other`);
  return bad;
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const P = pieces(), bad = proof(P), n = {}; for (const p of P) n[p.what] = (n[p.what] ?? 0) + 1;
  console.log(P.length, 'pieces:', Object.entries(n).map(e => e.join(' ')).join(', ')); console.log(bad.length ? bad.join('\n') : 'proof: nothing fails'); console.log(MISSING.length, 'things in the print are in no network and not drawn');
  if (process.argv.includes('--write')) writeFileSync(join(import.meta.dirname, '../runs/saloon-pieces.json'), '{"by":"photo-third","made":"node fresh/crew/tools/saloon-pieces.mjs --write","room":"' + ROOM + '","datum":"heights of the steel list; the room draws ' + dropOf(ROOM).toFixed(3) + ' lower (#2472)",\n"missing":[\n' + MISSING.map(m => JSON.stringify(m)).join(',\n') + '],\n"pieces":[\n' + P.map(p => JSON.stringify(p)).join(',\n') + ']}\n');
}
