// The ship's side as it stands behind a room: the knee that ties a beam to its frame, and the
// inner face of the plating. The list takes the knees from here (list.mjs), and the rooms that
// show bare steel draw the same form (lights-inside.mjs, bare()).
//
// The knee. The Shipbuilder 1911, Fig. 14, the maker's drawing for both ships, has one at every
// beam's end at B, C, D and E and round the corner at F. H1528 (Olympic, E deck) and H1550
// (Olympic, F deck), both May 1911, and RMG 20506 show it: a plate with a hollow edge, square at
// its inboard end with the upper corner cut off. So it is no work of the refit of 1912 to 1913.
// Its form is read on frames 52F and 53F of H1550 by its camera, +-.04, and laid over 17F and 18F
// of RMG 20506: points of the hollow edge .40/0, .30/.043, .18/.146, .064/.287, .007/.42 from the
// frame's edge inboard / under the beam. They lie on a quarter of an ellipse.
import {strakes, edges, twentieths, plates} from './plates.mjs';

const IN20 = .00127;
export const KNEE = {
  in: .47, down: .55,          // reach of the hollow: inboard of the frame, under the beam
  lap: .55, end: .10,          // inboard end of the plate, and how high it stands there
  cut: [.09, .10],             // the corner cut off over it
  thick: 10 * IN20,            // 10/20 in: scantlings.json, beam_knee
  // Heads, from the frame's inner edge and from the foot of the beam. On the beam three low and
  // three high, as in H1550; down the frame four to six are seen there: five are given.
  beam: [[.51, .055], [.33, .055], [.17, .055], [.42, .165], [.21, .165], [.02, .165]], frame: [-.05, -.16, -.27, -.38, -.49], gauge: -.10,
};
export const BELOW_B = ['B', 'C', 'D', 'E', 'F', 'G', 'orlop', 'lowerOrlop'];

// Its outline as [distance from the middle line, z]. `edge(z)`: the frame's inner edge, `out(z)`:
// its heel at the plating, `foot` and `head`: of the beam.
export function kneeRing({edge, out, foot, head}, n = 8) {
  const E = edge(foot), low = foot - KNEE.down, top = head - .012, [cx, cz] = KNEE.cut;
  const hollow = Array.from({length: n + 1}, (_, i) => { const t = i / n * Math.PI / 2, z = foot - KNEE.down * (1 - Math.sin(t)); return [edge(z) - KNEE.in * (1 - Math.cos(t)), z]; }).reverse();
  return {ring: [[out(low), low], [out(foot), foot], [out(top), top], [E - KNEE.lap + cx, top], [E - KNEE.lap, Math.min(top - .01, foot + KNEE.end)], [E - KNEE.lap, foot], ...hollow], hollow, cz};
}

// Every beam of B and below that ends on an ordinary frame has one. Left out where a coal shoot
// is riveted to that frame, and where the beam stops short of it at an opening.
// At the two ends of the ship a beam is shorter than two knees: there they ran over the middle
// line and out through the other side, by up to .36. `edge`: the frame's edge from the middle line.
export const roomFor = edge => edge > KNEE.lap + .02;
export function knees(M, tie, toe, shoots) {
  const out = [], by = new Map(M.map(m => [m.id, m]));
  for (const f of M) if (f.what === 'frame') for (const t of f.to) {
    const b = by.get(t.id); if (b?.what !== 'beam' || !BELOW_B.includes(b.deck)) continue;
    const s = f.port, x = f.x, deep = Math.max(...f.section.map(r => r[3])), h = b.path[0][2], V = b.section.flatMap(r => [r[1], r[3]]), foot = h + Math.min(...V), head = h + Math.max(...V), edge = z => toe(x, z) - deep;
    // Also where the ordinary frame only begins over the beam, on the head of a deep frame: there
    // the beam ends on that plate of 30 in.
    if (Math.max(...f.path.map(p => p[2])) < foot + .05 || Math.min(...f.path.map(p => p[2])) > foot - KNEE.down + .05) continue;
    const Y = b.path.map(p => s * p[1]), E = edge(foot); if (Math.max(...Y) < E - .02 || Math.min(...Y) > E - KNEE.lap - .05) continue;
    if (!roomFor(E)) continue;
    if (shoots.some(q => q.side === s && q.cuts.some(c => c.deck === UNDER_IT[b.deck]) && (Math.abs(q.a - x) < .02 || Math.abs(q.b - x) < .02))) continue;
    const k = Math.max(...b.section.map(r => r[2])) > .02 ? 1 : -1, w = KNEE.thick, x0 = k > 0 ? x - w : x, {ring} = kneeRing({edge, out: z => toe(x, z) - .004, foot, head});
    const seen = 'EF'.includes(b.deck) ? {status: 'sister', evidence: 'H1528, H1550 and RMG 20506, Olympic; The Shipbuilder 1911, Fig. 14'} : 'BCD'.includes(b.deck) ? {status: 'maker', evidence: 'The Shipbuilder 1911, Fig. 14; form H1550, Olympic'} : {status: 'inferred', evidence: 'as over F: H1550'};
    const m = {...seen, id: `beam knee/${b.deck}/${f.id.replace('frame/', '')}`, what: 'beam knee', deck: b.deck, x, port: s, thick: w, ring, holes: [], flip: s < 0, put: (y, z, back) => [x0 + w * (1 - back), s * y, z], rolled: 'plate 10/20 in, hollow edge, six rivets in the beam and five in the frame', to: []};
    out.push(m); tie(m, b, 'six rivets, on the back of the web'); tie(m, f, 'five rivets');
  }
  return out;
}
const UNDER_IT = {B: 'C', C: 'D', D: 'E', E: 'F', F: 'G', G: 'orlop', orlop: 'lowerOrlop'};

// --- inner face of the plating -------------------------------------------------
// In and out strakes by turns: from inside, an inner strake stands one plate farther into the
// room, its two edges bare, with the rivets of the lap along each. RMG 20506 has such an edge at
// z 12.62 to 12.64 by x 143, the rows below it; the list has that edge of strake S at 12.66.
// H1528 shows the same on E. Rows and pitch: three in the lap of .23, as counted in H1528.
export const LAPS = {rows: 3, deep: .23, pitch: .077, sheet: .117};
let inn; const inner = () => inn ??= strakes().filter(k => plates().find(p => p.strake === k)?.layer.startsWith('inner'));
export const thickAt = x => twentieths(x) * IN20;
// The edges of the inner strakes at x from `lo` to `hi`: {k, z(x), up}. `up`: the strake lies above.
export function seams(x, lo, hi) {
  const out = []; for (const k of inner()) { const [a, b] = edges(k, x).real; for (const [z, up, i] of [[a, true, 0], [b, false, 1]]) if (z > lo && z < hi) out.push({k, up, z: q => edges(k, q).real[i]}); }
  return out.sort((p, q) => p.z(x) - q.z(x));
}
// How much farther in than the outer strakes the plate stands at a place.
export const proud = (x, z) => inner().some(k => { const [a, b] = edges(k, x).real; return z > a && z < b; }) ? thickAt(x) : 0;
