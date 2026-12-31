// The own light of things that turn without end.
//
// A thing that repeats is lit once by itself, and the page multiplies that light with the
// light of the place, read for where each face now looks. The own light is kept at the
// corners, so it goes round with the metal: the armature of a dynamo, lit at rest, carried
// its dark lower side over the top five times a second and flashed. What a corner needs is
// the light it gets on its whole way round. So a running machine is lit in several places
// of one turn, all its rods and slides where they then are, and each corner keeps the mean. It is
// right for the frame too: the shade of the moving parts on it is the mean of theirs.
//
// What moves once and stops (a door, a davit, a boat, a lever) keeps the light it has where
// it stands for years. It cannot flash, and at the end of its travel it is a little off.
import {along, through, WORKS} from './ship/works.mjs';

export const POSES = 12; // a corner's light rises and falls once or twice a turn; twelve see that out evenly
export const running = part => !!part.works?.drives.main.runs;
// A counter: ten figures on each drum, of which one is seen, in the slot. Each is lit as it stands
// there (atFront). At rest only the noughts did, and shone out between figures lit inside the box.
export const counts = part => !!part.works?.spec.counter;
export const turns = part => running(part) || counts(part);

// Corners and faces of one piece at so much of a turn. `piece`: kept.mjs, pieces().
export function posed(s, piece, k, count = POSES) {
  const part = s.parts[s.vpart[piece.from]], W = part.works, D = W.drives.main, V = counts(part) ? Object.keys(W.drives).filter(n => /^drum/.test(n)).reduce((v, n) => W.at(Math.min(k, 9) / 10, {drive: n, start: v}), W.at(D.rest)) : W.at(D.rest + k / count, {time: 0}), P = W.pose(V), M = W.names.map(n => P[n]), n = piece.to - piece.from, pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const v = (piece.from + i) * 3, m = M[s.vleaf[piece.from + i] - WORKS]; let p = [s.pos[v], s.pos[v + 1], s.pos[v + 2]], d = [s.nrm[v], s.nrm[v + 1], s.nrm[v + 2]]; if (m) { p = through(m, p); d = along(m, d); } pos.set(p, i * 3); nrm.set(d, i * 3);
  }
  return {pos, nrm};
}
// The same as a ship of one piece, for the names of kept.mjs.
export const alone = (s, piece, {pos, nrm}) => [{pos, nrm, vmat: s.vmat.slice(piece.from, piece.to)}, {from: 0, to: piece.to - piece.from, idx: piece.idx.map(i => i - piece.from)}];

// Where to ask for the light of the place a running machine works in (stood.mjs, askedOn). The six
// points round its box are no good for it: those round a crank lie inside the columns, the bed and
// the cylinder, and rod and crosshead went black. So it is asked for on the metal itself, wherever
// that comes in a turn. It throws no shadow there, so nothing is divided by the own light (`own: 1`).
export function askedRound(s, piece, idx, own, askedOn, poses = 6, many = 16) {
  const tris = [];
  for (let k = 0; k < poses; k++) {
    const now = posed(s, piece, k, poses);
    for (let t = 0; t < idx.length; t += 3) {
      const v = [0, 1, 2].map(q => idx[t + q] - piece.from), [a, b, c] = v.map(q => now.pos.subarray(q * 3, q * 3 + 3)), e = [0, 1, 2].map(j => b[j] - a[j]), f = [0, 1, 2].map(j => c[j] - a[j]);
      const area = Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]) / 2; if (!(area > 1e-9)) continue;
      const n = [0, 1, 2].map(j => v.reduce((q, w) => q + now.nrm[w * 3 + j], 0)), l = Math.hypot(...n) || 1;
      tris.push({m: [0, 1, 2].map(j => (a[j] + b[j] + c[j]) / 3), rest: [0, 1, 2].map(j => v.reduce((q, w) => q + s.pos[(w + piece.from) * 3 + j], 0) / 3), n: n.map(x => x / l), a: area, own: v.reduce((q, w) => q + own(w + piece.from), 0) / 3});
    }
  }
  return askedOn(tris, many).map(l => l.map(q => ({...q, own: 1})));
}
// What was found there, less the places inside a bearing, a guide or a cylinder: they are dark, and nobody sees them.
export function inSight(asked, found) {
  const sum = c => c[0].reduce((a, b) => a + b, 0) + c[1].reduce((a, b) => a + b, 0), all = found.flat().map(sum).sort((a, b) => b - a), low = .06 * (all[Math.floor(all.length / 4)] ?? 0), keep = found.map(l => l.map(c => sum(c) > low));
  return [asked, found].map(q => q.map((l, j) => l.filter((_, i) => keep[j][i])));
}

// How far each corner of a running machine looks up, in the mean of the same places of a turn.
// Its own light is divided by what an open face would have (stood.mjs, overOpen), and that must
// be the mean of the turn as the light is. By the slope at rest, an evenly lit shaft became .77
// on top and 1.40 below, and that bright side came round with every turn (walk-2, note 134).
export function meanUp(s, piece) {
  const up = new Float32Array(piece.to - piece.from);
  if (counts(s.parts[s.vpart[piece.from]])) { const all = Array.from({length: 10}, (_, k) => posed(s, piece, k).nrm); return up.map((_, i) => all[atFront(all, i)][i * 3 + 2]); }
  for (let k = 0; k < POSES; k++) { const {nrm} = posed(s, piece, k); for (let i = 0; i < up.length; i++) up[i] += nrm[i * 3 + 2] / POSES; }
  return up;
}

// In which of these places a corner looks out at the reader. What stands still: in the first.
const atFront = (all, i) => all.reduce((b, n, k) => n[i * 3] > all[b][i * 3] + 1e-4 ? k : b, 0);
// One light out of those of all places: of a counter each corner's own in the slot, else the mean.
export function gathered(s, piece, list) {
  if (!counts(s.parts[s.vpart[piece.from]])) return mean(list);
  const all = Array.from({length: 10}, (_, k) => posed(s, piece, k).nrm), out = Buffer.alloc(list[0].length); for (let i = 0; i < out.length / 8; i++) list[atFront(all, i)].copy(out, i * 8, i * 8, i * 8 + 8); return out;
}

// Mean of several lights: 8 bytes a corner, by day and by lamp, each with one exponent.
export function mean(list) {
  const out = Buffer.alloc(list[0].length);
  for (let o = 0; o < out.length; o += 4) {
    const c = [0, 0, 0]; for (const b of list) { const k = b[o + 3] ? 2 ** (b[o + 3] - 136) / list.length : 0; for (let j = 0; j < 3; j++) c[j] += b[o + j] * k; }
    const top = Math.max(...c); if (!(top > 1e-30)) continue; let e = Math.floor(Math.log2(top)) + 1; if (Math.round(top * 2 ** (8 - e)) > 255) e++;
    for (let j = 0; j < 3; j++) out[o + j] = Math.round(c[j] * 2 ** (8 - e)); out[o + 3] = e + 128;
  }
  return out;
}
