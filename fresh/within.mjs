// Is a surface indoors? The page asks this of every surface that has no picture
// of its room to mirror: out of doors it mirrors the sky. Until 23 December the
// answer went by whole parts, so the under side of the boat deck was "outdoors"
// all along, and by day the ceilings of the cabins on A shone like open sky.
// Now a surface that belongs to an outside part counts as indoors where it faces
// into a closed room of the plan.
import {rooms, roomOf, inside} from './ship/plan.mjs';
import {half, outward} from './ship/sheets.mjs';

// Rooms of the plan that stand open to the air or are mostly glass overhead.
export const OPEN = /promenade(?! access)|bridge lookout|skylight|verandah/i;
const CELL = 6, REACH = .2, OVER = .02; // how far before a surface to look. A ceiling looks down, so its own height hardly matters; more would take in what stands on the roof

// Made when it is first asked for, not on loading: plan.mjs keeps every room it has made,
// and the build loads this file before house-plan.mjs has mended the openings of the plan.
const cells = new Map(), key = (x, y) => Math.floor(x / CELL) * 4096 + Math.floor(y / CELL);
const fill = () => { for (const r of rooms) {
  if (OPEN.test(`${r.purpose} ${r.name}`)) continue;
  const m = roomOf(r.id), [x0, y0, x1, y1] = m.box, entry = {id: r.id, ring: m.ring, lo: m.z - .05, hi: m.z + m.height + OVER};
  for (let x = Math.floor(x0 / CELL); x <= Math.floor(x1 / CELL); x++) for (let y = Math.floor(y0 / CELL); y <= Math.floor(y1 / CELL); y++) { const k = x * 4096 + y; cells.has(k) ? cells.get(k).push(entry) : cells.set(k, [entry]); }
} };

// A mark for every point of the ship: 1 indoors. The page reads the mark of the
// first point of a triangle for all of it, so a triangle is judged as a whole,
// at its middle, and turned until its first point is one no neighbour of the
// other kind reads. Judged point by point, corners showed light and dark teeth.
export function marks(ship, isOut) {
  const {pos, nrm, idx, vpart} = ship, out = new Uint8Array(pos.length / 3), first = new Int8Array(out.length).fill(-1);
  for (let i = 0; i < out.length; i++) out[i] = isOut[vpart[i]] ? 0 : 1;
  const turn = (t, k) => { const v = [idx[t], idx[t + 1], idx[t + 2]]; for (let i = 0; i < 3; i++) idx[t + i] = v[(i + k) % 3]; };
  const shell = isOut.map((_, i) => SHELL.test(ship.parts?.[i]?.id ?? ''));
  let torn = 0;
  for (let t = 0; t < idx.length; t += 3) {
    if (!isOut[vpart[idx[t]]]) continue;
    const mid = [0, 0, 0], n = [0, 0, 0]; for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) { mid[k] += pos[idx[t + j] * 3 + k] / 3; n[k] += nrm[idx[t + j] * 3 + k] / 3; }
    const m = !(shell[vpart[idx[t]]] && atSea(mid, n)) && facing(mid, n) ? 1 : 0; let k = [0, 1, 2].find(j => first[idx[t + j]] === m) ?? [0, 1, 2].find(j => first[idx[t + j]] < 0);
    if (k === undefined) { torn++; continue; }
    if (k) turn(t, k); first[idx[t]] = m; out[idx[t]] = m;
  }
  return {marks: out, torn};
}

// Low in the ship the outline of a room is wider than the hull, so .2 m before her
// plates there was still "room": some 900 of them took the light of a boiler room and
// lay as dark red rags on her bottom (#2545). A plate that stands at the shell and
// looks the way the shell does is outdoors, whatever the outline says. The lips of
// side lights look along the shell or inward, and are still asked by the rooms.
const SHELL = /^hull\/(bottom|black|white)$/;
export function atSea(p, n) {
  const [x, y, z] = p, o = outward(x, z), side = y > 0 ? -1 : 1; // outward() is that of starboard
  const past = Math.abs(y) - half(x, z), away = n[0] * o[0] + n[1] * side * o[1] + n[2] * o[2];
  return past > -.12 && away > .6 || past > .002 && away > -.2 /* the edge of a plate that lies over the next */ || n[2] < -.8 && z < 1;
}

// The same for a thing set down (build.mjs asks at its place): is it indoors? A plate
// that closes a hole of the shell, the coaling doors of F, stands on the outline of
// the room behind it, and seven of twenty lay within: near by they mirrored what was
// about, from far off, where no room has its picture, they were black (#2546).
const LID = /^port-flush/;
export const stoodIn = (kind, p) => !LID.test(kind) && !!facing(p, [0, 0, 0]);

// The closed room a surface at p with normal n looks into, or null.
export function facing(p, n) {
  if (!cells.size) fill();
  const x = p[0] + n[0] * REACH, y = p[1] + n[1] * REACH, z = p[2] + n[2] * REACH;
  return cells.get(key(x, y))?.find(r => z > r.lo && z < r.hi && inside(r.ring, x, y))?.id ?? null;
}
