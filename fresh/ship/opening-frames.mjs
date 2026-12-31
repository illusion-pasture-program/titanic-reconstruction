// The steel round an opening in a deck for a stair, a ladder way, a lift or a round stair, as one sees it from below:
// a carling along each side, on which the beams that the opening cuts end, and a plate across each end that no beam
// closes. The owner's question (walk-2, 164): "you've just randomly cut a structural beam to throw in a staircase? how
// was this actually handled?" As at a hatchway: the cut beams became half beams, riveted to fore-and-aft carlings of the
// same depth, which reach to the whole beams at either end and give them the load.
//
// Where each stands is the one list of steel (crew/runs/hull.json, made by crew/tools/hull-runs.mjs), not this file.
// That these openings were framed so is inferred from the general practice; no drawing of one of them is known.
// Rooms that a maker draws himself, and closed ceilings, are left alone: there it is behind the lining.
import {pieces, sectionUnder} from './steel.mjs';
import {ours, placeOver, showsAt} from './bare-steel.mjs';
import {deckZ, headAt, stripsAt} from './plan.mjs';
import {rivet} from './bare-kit.mjs';

const UNDER_OF = {boat: 'A', A: 'B', B: 'C', C: 'D', D: 'E', E: 'F', F: 'G', G: 'orlop', orlop: 'lowerOrlop'}, STEP = .1, LUG = {wide: .076, thick: .010};
const own = r => r.id.split('/')[3].startsWith('ways-'), deckOf = r => r.id.split('/')[2];
export const frames = () => ['trunk carling', 'trunk coaming'].flatMap(w => pieces(w)).filter(r => own(r) && UNDER_OF[deckOf(r)]);
// The stretches [p, q] of a member, along its own axis, that a plain room or passage with bare steel sees.
// `id`: seen from this room, which a maker draws himself and shows its bare steel.
export function seen(r, id) {
  const deck = deckOf(r), d = UNDER_OF[deck], along = r.what === 'trunk carling' ? 0 : 1, [a, b] = [r.path[0][along], r.path.at(-1)[along]].sort((p, q) => p - q), at = v => along ? [r.path[0][0], v] : [v, r.path[0][1]];
  const bare = v => { const [x, y] = at(v), out = along ? [[.06, 0], [-.06, 0]] : [[0, r.look * .05]]; return out.some(([i, j]) => { const X = x + i, Y = y + j, R = placeOver(d, X, Y); if (!stripsAt(d, X).length) return false; if (id) return R?.id === id; return ours(d, R, X, Y) && showsAt(d, R, X, Y) === 'bare'; }); };
  const n = Math.max(1, Math.round((b - a) / STEP)), out = []; for (let i = 0; i < n; i++) if (bare(a + (b - a) * (i + .5) / n)) { const p = a + (b - a) * i / n, q = a + (b - a) * (i + 1) / n; if (out.length && Math.abs(out.at(-1)[1] - p) < 1e-6) out.at(-1)[1] = q; else out.push([p, q]); }
  return out.filter(([p, q]) => q - p > .12);
}
// The beams that end on a carling: their frames, and the way each comes from.
export const halfBeams = r => pieces('beam', r.path[0][0] - .02, r.path.at(-1)[0] + .02).filter(b => deckOf(b) === deckOf(r) && b.path.some(p => Math.abs(p[1] - r.path[0][1]) < .02)).map(b => b.path[0][0]);

// The steel laps over the cut edge of the deck above it and stands PROUD of it and of the ends of the half beams. With its top
// at the under side of the deck, in one plane with that edge, hair cracks stayed open between the two, and the sky came through
// as rows of white specks round every stair (notes 168, 169); so did its foot, in one plane with the feet of the beams.
const LAP = .03, PROUD = .002;
export const framesOver = d => frames().filter(r => UNDER_OF[deckOf(r)] === d);
export function drawFrame(g, r, {id, mat = 'deckhead', top = x => headAt(UNDER_OF[deckOf(r)], x)} = {}) {
  const deck = deckOf(r), S = sectionUnder(deck, r.path[0][0]), {flange, thick: t} = S, deep = S.deep + .003; let n = 0;
  for (const [p, q] of seen(r, id)) { n++; g.mat(mat);
    if (r.what === 'trunk coaming') { const x = r.path[0][0]; g.box([x - .005, p, top(x) - deep], [x + .005, q, top(x) + LAP], {step: .5, skip: '+z'}); continue; }
    // A channel with its web to the opening, following the deck where it rises.
    const y = r.path[0][1], k = r.look, body = (y0, y1, z0, z1) => { const [u, v] = [y + k * y0, y + k * y1].sort((a, b) => a - b), N = Math.max(1, Math.ceil((q - p) / .8)), rows = Array.from({length: N + 1}, (_, i) => { const x = p + (q - p) * i / N, z = top(x); return [[x, u, z + z0], [x, v, z + z0], [x, v, z + z1], [x, u, z + z1]]; }); g.loft(rows, {closeU: true, creaseCol: [0, 1, 2, 3, 4], flip: false}); };
    body(-PROUD, t, -deep, LAP); body(t, flange, -deep, -deep + t); body(t, flange, -t, -.001);
    // Each half beam is held to it by a lug of angle: a short leg on its web, three rivets through each.
    for (const x of halfBeams(r)) if (x > p + .05 && x < q - .05 && deckZ(deck, x)) { const z = top(x), a = y + k * t; g.mat(mat); for (const s of [-1]) { g.box([Math.min(x + s * LUG.thick, x), Math.min(a, a + k * LUG.wide), z - deep + .03], [Math.max(x + s * LUG.thick, x), Math.max(a, a + k * LUG.wide), z - .03], {step: .5}); for (const h of [.07, .127, .184]) { rivet(g, [x + s * LUG.thick, a + k * LUG.wide * .55, z - deep + h], [s, 0, 0], .011, 7); rivet(g, [x + s * .04, y - k * PROUD, z - deep + h], [0, -k, 0], .011, 7); } } }
  }
  return n;
}
export default function openingFrames(s) {
  s.part({id: 'opening-frames', name: 'Steel round the openings of stairs and lifts', parent: 'ceilings', material: 'deckhead', evidence: 'Plates IV and V of The Shipbuilder 1911 and NARA 5722336 for the openings; framed as a hatchway', status: 'inferred', note: 'Carlings along the sides, half beams riveted to them, a plate across the ends. Inferred from general practice; no drawing of one of these openings is known.'});
  // One part for each opening: rules.mjs allows none longer than 130 m.
  const by = new Map(); for (const r of frames()) { const k = UNDER_OF[deckOf(r)] + '/' + r.id.split('/')[3].replace(/^ways-/, '').replace(/-(p|s|fore|aft)$/, ''); if (seen(r).length) (by.get(k) ?? by.set(k, []).get(k)).push(r); }
  for (const [k, list] of by) { const [d, name] = k.split('/'); s.part({id: 'opening-frames/' + k, name: `Carlings and half beams at an opening, seen from ${d}: ${name.replaceAll('-', ' ')}`, parent: 'opening-frames', region: 'cabins-' + d, material: 'deckhead', evidence: 'as above: framed as a hatchway; places from the plans', status: 'inferred'}, g => { for (const r of list) drawFrame(g, r); }); }
}
