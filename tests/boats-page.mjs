// The boats, davits and falls as the page has them at a time of the night: set down
// by hangBoats, moved by app/works.ts, read back from the rows the card gets.
// Shared by fresh-boats and fresh-launch.
import {readFileSync} from 'node:fs';
import {Ship} from '../fresh/ship/core.mjs';
import {SETTINGS, loadProps} from '../fresh/ship/props.mjs';
import {plan} from '../fresh/ship/plan.mjs';
import {readings} from '../fresh/ship/readings.mjs';
import {hangBoats} from '../fresh/ship/boats.mjs';
import {Works} from '../fresh/app/works.ts';

SETTINGS.sheets = 'own'; SETTINGS.mesh = true;
const NAMES = ['lifeboat', 'lifeboat-cutter', 'lifeboat-collapsible', 'lifeboat-number', 'lifeboat-chock', 'lifeboat-chock-left', 'lifeboat-gripe', 'deck-lead', 'davit-welin', 'davit-welin-left', 'davit-welin-twin', ...['', '-cutter'].flatMap(c => ['', '-left', '-twin-a', '-twin-b'].map(k => 'boat-falls' + c + k))];
export const propOf = u => u.kind.match(/^prop\/([^@!#]+)/)?.[1];

export async function hung() {
  const s = new Ship(); s.props = await loadProps({only: NAMES});
  for (const [id, parent] of [['front', 'ship'], ['front/boat-deck', 'front'], ['front/quarters-roof', 'front'], ['deck/boat', 'ship']]) s.part({id, parent, material: 'white', evidence: 'test', status: 'inferred'});
  hangBoats(s, readings.boats.filter(b => b.x >= 156), 'front/', 'front/boat-deck'); hangBoats(s, plan.boats.filter(b => b.x < 153), 'upper/', 'deck/boat');
  return s;
}

// Level, trim and list of the ship through the night, read from the flood of
// 23 December 2026 (tests/launch-poses.json: [seconds, level, trim, list]).
const P = JSON.parse(readFileSync(new URL('./launch-poses.json', import.meta.url)));
export function poseAt(t) { let i = 1; while (i < P.length - 1 && P[i][0] < t) i++; const [a, b] = [P[i - 1], P[i]], k = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))), m = j => a[j] + (b[j] - a[j]) * k; return {level: m(1), trim: m(2), list: m(3)}; }

// The page's side of it. `list`: the things in its order, `thing.n` their numbers.
export function paged(s, sea = poseAt) {
  const kinds = [...new Set(s.placed.map(u => u.kind))], list = kinds.flatMap(k => s.placed.filter(u => u.kind === k)), spots = new Float32Array(list.length * 20), table = new Float32Array((list.length + 1) * 4); table[0] = 1; table[1] = 1;
  list.forEach((u, n) => { u.n = n; spots.set([...u.p, u.turn, ...u.scale], n * 20); });
  const parts = s.kinds.parts, pack = JSON.parse(JSON.stringify({worked: list.flatMap((u, n) => u.night ? [[n, u.night]] : []), kinds: {parts: parts.map(({from, to, ...p}) => p), list: Object.fromEntries(kinds.map(k => [k, {part: parts.findIndex(p => p.kind === k)}]))}, stands: kinds.map(k => { const first = list.findIndex(u => u.kind === k); return {kind: k, first, count: list.filter(u => u.kind === k).length, lo: [0, 0, 0], hi: [0, 0, 0]}; })}));
  const doors = {table, changed: new Set()}, page = new Works(pack, spots.buffer, doors); page.sea = sea;
  // Where a point of the drawing is, of the part it belongs to, or null if it is not
  // there: as scene.wgsl does it.
  const at = (u, part, p) => {
    const t = doors.table, row = t[(1 + u.n) * 4 + 3], m = page.list.find(m => m.n === u.n); let q = p;
    if (row && part !== null) { const r = (row + m.W.names.indexOf(part) * 3) * 4; if (!t[r] && !t[r + 1] && !t[r + 2] && !t[r + 4] && !t[r + 5] && !t[r + 6]) return null; q = [0, 1, 2].map(i => t[r + i * 4] * p[0] + t[r + i * 4 + 1] * p[1] + t[r + i * 4 + 2] * p[2] + t[r + i * 4 + 3]); }
    const c = Math.cos(u.turn), k = Math.sin(u.turn); return [u.p[0] + q[0] * c - q[1] * k, u.p[1] + q[0] * k + q[1] * c, u.p[2] + q[2]];
  };
  // Its triangles, three corners each.
  const tris = u => { const {pos, idx, leaf} = s.props.made.get(u.kind).mesh, names = page.list.find(m => m.n === u.n)?.W.names, P = Array.from({length: pos.length / 3}, (_, i) => at(u, leaf?.[i] && names ? names[leaf[i] - 1] : null, [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]])), out = []; for (let i = 0; i < idx.length; i += 3) { const q = [P[idx[i]], P[idx[i + 1]], P[idx[i + 2]]]; if (q.every(Boolean)) out.push(q); } return out; };
  return {page, doors, list, at, tris, seek: t => page.night(t, () => Infinity), of: (what, id, end) => list.filter(u => { const l = u.night?.[0].launch; return l?.what === what && (id === undefined || l.id === id) && (end === undefined || l.end === end); })};
}
