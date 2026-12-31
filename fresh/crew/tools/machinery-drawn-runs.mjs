// The small feed pipes and the ash discharges of the boiler rooms, as runs of the ship's
// networks. Writes fresh/crew/runs/machinery-drawn.json
//   node fresh/crew/tools/machinery-drawn-runs.mjs [write]
//
// Their course is worked out in ship/rooms/machinery-stokehold.mjs and
// machinery-passages.mjs from the bunkers, doors, ladders and boilers (Shipbuilder 1911,
// Fig. 44 and Plate VI). It is not typed here a second time: the makers note the corners
// of every pipe they lay, and this takes them from there and joins them up:
//   a large feed main of Plate VI, its tap in each room, the hot line over the boilers,
//   the lines on the two bunker faces, a branch to each check valve, the boiler;
//   the cold line from under the engine-room plates, through room 1, and so forward
//   through the passages from room to room.
import fs from 'node:fs';
import {writeFileSync} from './runs-lock.mjs';
import {half} from '../../ship/sheets.mjs';
import {listOf} from '../../ship/networks.mjs';
import {deckZ} from '../../ship/plan.mjs';
import HOIST from '../../ship/props/ash-hoist.mjs';
import {pitOf} from '../../ship/rooms/machinery-ash.mjs';

process.env.FRESH_DRAWN = '0';
const {Ship} = await import('../../ship/core.mjs'), {assemble} = await import('../../ship/modules.mjs'), {LOG} = await import('../../ship/rooms/machinery-joints.mjs');
const r3 = p => p.map(v => +v.toFixed(3)), dynamos = [];
await dynamoRoom();
// The room beside it hangs its pipes on these runs, so they are put right before it is laid.
for (const {id, end, plus, ...o} of dynamos) Object.assign(listOf('electrical').get(id) ?? {}, o);
const ship = new Ship(); LOG.on = true; LOG.list.length = 0; await assemble(ship, {only: ['machinery']}); LOG.on = false;
const of = part => LOG.list.filter(e => e.what === 'course' && e.part === part);
const all = [], bad = [], M = listOf('machinery');
const FIG44 = 'Shipbuilder 1911, Fig. 44', VI = 'Shipbuilder 1911, Plate VI';
const thing = (id, sys, what, at, o) => all.push({id, sys, what, at: r3(at), fails: ['cut'], ...o});
const run = (id, sys, what, path, size, bore, o) => all.push({id, sys, what, path: path.map(r3), bend: +(o.bend ?? size * 1.05).toFixed(3), size: +size.toFixed(3), bore, hold: {by: 'bracket', every: 2.2, dir: [0, 0, -1], reach: .5}, through: [], seen: 'all', fails: ['cut'], ...o});
// The nearest place on a course.
function onto(pts, p, within, what) {
  let best = null, off = Infinity; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], d = pts[i].map((v, k) => v - a[k]), t = Math.max(0, Math.min(1, d.reduce((s, v, k) => s + v * (p[k] - a[k]), 0) / d.reduce((s, v) => s + v * v, 0))), q = a.map((v, k) => v + d[k] * t), o = Math.hypot(...q.map((v, k) => v - p[k])); if (o < off) { off = o; best = q; } }
  if (off > within) bad.push(`${what}: ${off.toFixed(2)} m from what it joins`); return best;
}
// The place on a course from which a branch leaves straight across the ship, also where the course runs at a slant.
function across(pts, p, within, what) {
  const i = pts.findIndex((b, i) => i && (b[0] - p[0]) * (pts[i - 1][0] - p[0]) <= 0); if (i < 1) return onto(pts, p, within, what);
  const a = pts[i - 1], b = pts[i], t = (p[0] - a[0]) / (b[0] - a[0]), q = a.map((v, k) => v + (b[k] - v) * t); if (Math.hypot(...q.map((v, k) => v - p[k])) > within) bad.push(`${what}: too far from what it joins`); return q;
}
const last = a => a[a.length - 1], is = (e, r) => Math.abs(e.r - r) < 1e-4, boilers = [...M.values()].filter(e => e.what === 'boiler');

const lines = {}; // hot-3-aft: its points
for (let n = 1; n <= 6; n++) for (const [what, r] of [['hot', .085], ['cold', .038]]) {
  const wide = of(`machinery-br${n}-pipes`).filter(e => is(e, r) && Math.abs(last(e.at)[1] - e.at[0][1]) > 15).sort((a, b) => a.at[0][0] - b.at[0][0]);
  if (wide.length !== (n === 1 ? 1 : 2)) bad.push(`room ${n}: ${wide.length} ${what} lines`);
  wide.forEach((e, i) => { lines[`${what}-${n}-${n === 1 || i ? 'fore' : 'aft'}`] = e.at; });
}
for (let n = 1; n <= 6; n++) for (const [what, r, z] of [['hot', .07, 6.20], ['cold', .038, 6.02]]) {
  // The line over the boilers, from bunker to bunker.
  const e = of(`machinery-br${n}-pipes`).find(e => is(e, r) && e.at.some(p => Math.abs(p[2] - z) < 1e-6)), y = e.at[1][1], id = `fresh/stoke-${what}-over-${n}`, A = lines[`${what}-${n}-aft`], B = lines[`${what}-${n}-fore`], pts = e.at.map(p => [...p]);
  const range = `fresh/feed-${what === 'hot' ? 'range-stbd' : 'cold'}`; if (n === 1) pts[0] = last(M.get(range).path); else { const p = onto(A, pts[0], .22, id); if (what === 'cold') pts[0] = p; else pts.unshift(p); }
  { const p = onto(B, last(pts), .22, id); if (what === 'cold') pts[pts.length - 1] = p; else pts.push(p); }
  // Taps from the two large mains of Plate VI come down onto the hot one.
  const from = []; if (n === 1) from.push(range); else if (what === 'cold') from.push(`fresh/stoke-cold-${n}-aft`);
  if (n > 1 && what === 'hot') for (const s of ['stbd', 'port']) { const t = M.get(`fresh/feed-tap-${s}-${n}`), k = `fresh/feed-lead-${s}-${n}`; run(k, 'fresh', 'branch', [t.at, [t.at[0], t.at[1], z], [t.at[0], y, z]], .14, .08, {from: [t.id], to: [id], evidence: `${VI}: the large feed mains lie over the boilers beside this line`, status: 'inferred', note: 'From the check valve of the room on the large main.', seen: []}); from.push(k); }
  run(id, 'fresh', 'main', pts.filter((p, i, a) => !i || Math.hypot(...p.map((v, k) => v - a[i - 1][k])) > .03).filter((p, i, a) => !i || i === a.length - 1 || Math.hypot(...[0, 1, 2].map(k => (p[k] - a[i - 1][k]) * (a[i + 1][(k + 1) % 3] - p[(k + 1) % 3]) - (p[(k + 1) % 3] - a[i - 1][(k + 1) % 3]) * (a[i + 1][k] - p[k]))) > 1e-6), r * 2, what === 'hot' ? .08 : .05, {from, evidence: `${VI}: feed pipes in the gap between the boilers`, status: 'inferred'});
  // The lines on the bunker faces, blanked past the last branch.
  for (const [side, L] of [['aft', A], ['fore', B]]) if (L) {
    const k = `fresh/stoke-${what}-${n}-${side}`, back = what === 'cold' && side === 'aft'; run(k, 'fresh', 'main', L, what === 'hot' ? .17 : .076, what === 'hot' ? .10 : .05, {bend: what === 'hot' ? .19 : .09, from: [back ? `fresh/stoke-pass-cold-${n - 1}` : id], evidence: `${FIG44}; ${VI}`, status: 'sister', note: 'Place on the bunker face inferred.'});
    for (const [j, p] of [['s', L[0]], ['p', last(L)]]) thing(`${k}/end-${j}`, 'fresh', 'cap', p, {from: [k], evidence: 'usual practice', status: 'inferred', note: 'Blank flange past the last branch.', part: `machinery-br${n}-pipes`});
  }
}
// Through the passages under the bunkers.
of('machinery-passages').forEach((e, i) => { const n = (i >> 1) + 1, what = is(e, .07) ? 'hot' : 'cold', id = `fresh/stoke-pass-${what}-${n}`, a = onto(lines[`${what}-${n}-fore`], e.at[0], .25, id), b = onto(lines[`${what}-${n + 1}-aft`], last(e.at), .25, id); run(id, 'fresh', 'main', [a, ...e.at.slice(1, -1), b], e.r * 2, what === 'hot' ? .08 : .05, {from: [`fresh/stoke-${what}-${n}-fore`], to: [`fresh/stoke-${what}-${n + 1}-aft`], evidence: `${VI}: feed pipes through the passages, rising at both ends`, status: 'inferred'}); });
// A branch to each check valve: the upper half is laid with the lines, the lower with
// the front of its boiler.
let checks = 0;
for (let n = 1; n <= 6; n++) for (const [what, r, z] of [['hot', .055, 6.42], ['cold', .035, 6.16]]) {
  const low = of(`machinery-br${n}-fronts`).filter(e => is(e, r) && Math.abs(last(e.at)[2] - z) < .01);
  for (const e of of(`machinery-br${n}-pipes`).filter(e => is(e, r) && Math.abs(last(e.at)[2] - z) < .01)) {
    const foot = last(e.at), mate = low.find(l => Math.hypot(...last(l.at).map((v, k) => v - foot[k])) < .06), side = n === 1 || Object.keys(lines).includes(`${what}-${n}-fore`) && Math.abs(e.at[0][0] - lines[`${what}-${n}-fore`][0][0]) < 1.2 ? 'fore' : 'aft'; if (!mate) { bad.push(`room ${n}: a ${what} branch at ${r3(foot)} goes to no check valve`); continue; }
    const v = mate.at[0], way = Math.sign(v[0] - mate.at[1][0]), face = [v[0] + way * .28, v[1], v[2]], b = boilers.reduce((m, b) => Math.hypot(b.at[0] - face[0], b.at[1] - face[1]) < Math.hypot(m.at[0] - face[0], m.at[1] - face[1]) ? b : m), id = `fresh/check-${what}/${b.id.slice(13)}/${side}`;
    const top = onto(lines[`${what}-${n}-${side}`], e.at[0], .22, id), down = mate.at.slice(1, -1).reverse();
    run(id, 'fresh', 'branch', [top, e.at[1], ...down, face], r * 2, what === 'hot' ? .064 : .038, {from: [`fresh/stoke-${what}-${n}-${side}`], evidence: `${FIG44}: feed checks at the shoulders of each boiler`, status: 'sister', note: 'Down between the boilers.'});
    thing(`${id}/valve`, 'fresh', 'valve', face, {from: [id], to: [b.id], evidence: FIG44, status: 'sister', note: 'Check valve on the front of the boiler; from it the feed goes into the boiler.', part: `machinery-br${n}-fronts`}); checks++;
  }
}
// What the ash ejectors throw goes over the water at the ship's side.
let ash = 0;
for (let n = 2; n <= 6; n++) for (const e of of(`machinery-br${n}-pipes`).filter(e => is(e, .10))) {
  // From the ejector in its recess straight up through the coal of the bunker (ship/rooms/machinery-ash.mjs), as far as
  // the trunk that the plan of G prints there; then out to the side.
  const p = pitOf(n, e.at[0][1]), s = p.side, q = p.q, a = e.at[0], up = Math.min(10.2, deckZ('G', p.px) + .9), d = [p.px, p.along(up), up], z = 11.1, xs = n === 4 ? 163.22 : d[0] /* in room 4 the last part, which is inferred, goes out midway between frames 37F and 38F */, end = [xs, q * (half(xs, z) + .03), z];
  run(`salt/ejector-out-${n}-${s}`, 'salt', 'branch', [a, d, end], .20, .15, {bend: .30, from: [`salt/ejector-${n}-${s}`], to: ['sea'], outlet: 'ash shoot through the shell above the water', evidence: `${FIG44}: rises straight, half a metre out for every metre up; ${VI}`, status: 'sister', seen: [], note: 'Plate V: it goes out inside the bunker. Drawn as far as the plate of the recess. The last part, to the side, is inferred.'}); ash++;
}
// Steam to each ash hoist and its exhaust (owner's note 115), as the stokehold lays them.
let hoists = 0;
for (const h of ship.placed.filter(p => /^prop\/ash-hoist/.test(p.kind))) {
  const J = HOIST.joints, mouth = k => J[k].map((v, i) => v + h.p[i]), far = (p, q) => Math.hypot(...p.map((v, i) => v - q[i])), room = [2, 3, 4, 5].find(n => Math.abs(lines[`hot-${n}-aft`][0][0] - h.p[0]) < 2), id = `steam/ash-hoist-${room}`, main = `steam/main-stbd-${room}`, L = of(`machinery-br${room}-pipes`); hoists++;
  const s = L.find(e => far(last(e.at), mouth('steam')) < .02), e = L.find(e => far(e.at[0], mouth('exhaust')) < .02); if (!s || !e) { bad.push(`the hoist of room ${room} has no pipe on its valves`); continue; }
  const why = {evidence: 'Shipbuilder 1911, Fig. 48: a stop valve for steam and one for exhaust', status: 'inferred'};
  run(id, 'steam', 'branch', [across(M.get(main).path, s.at[0], .6, id), ...s.at.slice(0, -1), mouth('steam')], .048, .032, {from: [main], ...why, note: 'Its way from the main over the stokehold is inferred.'});
  thing(`${id}/engine`, 'steam', 'steam cylinder', [h.p[0] + .17, h.p[1], h.p[2] + .8], {from: [id], joints: {in: r3(mouth('steam')), out: r3(mouth('exhaust'))}, evidence: 'Shipbuilder 1911, Fig. 48; p. 240', status: 'maker', note: 'Steam ash hoist, for use in port.', part: `machinery-br${room}-gear`});
  run(`${id}-exhaust`, 'steam', 'branch', [mouth('exhaust'), e.at[1], [...last(e.at).slice(0, 2), 1.95]], .056, .04, {from: [`${id}/engine`], to: ['sea'], outlet: 'open end in the bilge under the plates, thrown out by the bilge pumps', ...why, note: 'Where the exhaust went is not known.'});
}
// The air trunks stand in the list of the ventilation. Their maker fits them to the beams
// of F, the hatch and the ladders; runs-links.mjs gives the list the way they really go.
const ducts = [];
for (let n = 1; n <= 6; n++) for (const [side, q] of [['p', 1], ['s', -1]]) {
  const T = LOG.list.filter(e => e.what === 'trunk' && e.part === `machinery-br${n}-air/duct` && e.at.some(p => p[1] * q > .1)).map(e => e.at), narrow = n === 6 && q > 0, c = T[0], v = listOf('ventilation'), get = k => v.get(`air/duct/stoke-${n}/${k}/${side}`), z = c[1][2], fan = [c[0][0], q * 1.4, get('cross').path[0][2]];
  const legs = T.slice(narrow ? 2 : 1), X = narrow ? T[1][0][0] : c[1][0], Y = narrow ? Math.max(...legs.map(l => Math.abs(l[0][1]))) : Math.abs(legs[0][0][1]), feet = legs.flatMap(l => [l[0], l.at(-1)].filter(p => p[2] < z - .5));
  ducts.push({id: `air/duct/stoke-${n}/cross/${side}`, path: [fan, [c[0][0], q * 1.4, z], ...(narrow ? [[X, q * 1.4, z]] : []), [X, q * Y, z]].map(r3)});
  for (const k of ['aft', 'fore']) if (get(k)) { const f = feet.reduce((m, p) => (k === 'fore' ? p[0] > m[0] : p[0] < m[0]) ? p : m), [m, ring] = LOG.list.filter(e => e.what === 'mouth' && e.part === `machinery-br${n}-air/duct` && e.at[0][1] * q > 0).map(e => e.at).reduce((a, b) => Math.abs(a[1][0] - f[0]) < Math.abs(b[1][0] - f[0]) ? a : b), z0 = ring[2]; ducts.push({id: `air/duct/stoke-${n}/${k}/${side}`, path: [[X, f[1], z], [f[0], f[1], z], [f[0], f[1], z0]].map(r3)}, {id: `air/duct/stoke-${n}/${k}/${side}/box`, path: [[f[0], f[1], z0], [m[0], f[1], z0 - .85], [m[0], f[1], m[2]]].map(r3)}); } // below the trunk the flat box on the bunker face, .28 deep: the feed lines pass before it
}
// The dynamo room: steam, exhaust and cables of the four sets stand in the list of the
// electricians, who had only the plan. The room is drawn after Fig. 122 and two
// photographs, so the runs go where those show them. runs-links.mjs puts it in the list.
async function dynamoRoom() {
  const {SETS, EXHAUST: ze} = await import('../../ship/rooms/machinery-electric.mjs'), zs = 5.80, M1 = 65.9 /* clear of the watertight door in M and its gear */, d = .057, R = .342, X = 61.42, up = 6.637, set = (id, o) => dynamos.push({id, ...o});
  for (const [n, q] of [['port', 1], ['stbd', -1]]) {
    const mine = SETS.filter(s => Math.sign(s.y) === q), S = q * 4.85, E = q * 4.15, s0 = Math.min(...mine.map(s => s.steam[0])) - .35, xe = s => s.x + s.k * 1.52, e0 = Math.min(...mine.map(xe)) - .45;
    set(`steam/el-main-${n}`, {path: [[65.6, q * 8, 10.1], [65.6, q * 8, 9.3], [66.2, q * 8, 9.3], [66.2, q * 8, zs], [66.2, S, zs], [s0, S, zs]].map(r3), size: .25, bore: .19, bend: .28, end: 1});
    set(`steam/el-exhaust-${n}`, {path: [[e0, E, ze], ...(q > 0 ? [[M1, E, ze]] : [[64.0, E, ze], [64.0, -5.1, ze], [M1, -5.1, ze]] /* past the gear of the door */), [M1, -1.05, ze]].map(r3), size: .38, bore: .32, bend: .40, end: 0});
    for (const s of mine) {
      const k = s.n, [x, y, z] = s.steam, y1 = s.y + q; set(`steam/el-set-${k}`, {path: [[x, S, zs], [x, y, zs], [x, y, z + .02]].map(r3), size: .17, bore: .12, bend: .17});
      set(`steam/el-exhaust-set-${k}`, {path: [[xe(s), y1, ze], [xe(s), E, ze]].map(r3), size: .31, bore: .26, bend: 0});
      const joints = {steam: r3([x, y, z + .02]), exhaust: r3([xe(s), y1, ze])}, board = {}, [cx, cy, cz] = s.cables, pk = {3: 4, 4: 3}[k] ?? k, yp = {1: -3.14, 2: -1.34, 3: .36, 4: 2.16}[pk]; // the pillars of the electricians' list; to port they are changed, or the cables of set 3 would lie across the ladder to the board
      // Three cables out and three back, in two rows, each from its own cleat on the dynamo.
      ['out-a', 'out-b', 'out-c', 'back-a', 'back-b', 'back-c'].forEach((name, i) => {
        const a = (i % 3 - 1) * .066, j = i < 3 ? 1 : -1, c = [cx + a, cy + q * j * .06, cz]; let path;
        if (s.k > 0) { // the after set: to the tray beside the well, along it, and to its pillar under the board
          const z = 5.940 - j * .029 /* under the beams of the orlop, 6.00 */, u = q * (4.492 - a * .94), x2 = X + .22 /* on the far side of the cables of the fore set, which stand up through this row to the pillar beside */ - a, y2 = yp - q * j * .029;
          path = [c, [c[0], c[1], z], [c[0], u, z], [x2, u, z], [x2, y2, z], [x2, y2, up]];
        } else { const z = 5.805 + j * .029; /* under those of the after set */ const t = a * Math.tan(Math.atan2(X - cx, .3) / 2) /* so the three stay as far apart on the slant as on the upright */; path = [c, [c[0], c[1], 4.95 - t], [X + a, c[1], 5.25 - t], [X + a, c[1], z], [X + a, yp + q * j * .029, z], [X + a, yp + q * j * .029, up]]; }
        set(`el/dynamo/cable/${k}-${name}`, {path: path.map(r3), size: d, bend: R, to: [`el/pillar-${pk}`]}); joints[name] = r3(c); board[name] = r3(path.at(-1));
      });
      set(`el/dynamo-${k}`, {joints}); set(`el/pillar-${pk}`, {from: ['a', 'b', 'c'].map(v => `el/dynamo/cable/${k}-out-${v}`), plus: board});
    }
  }
  set('el/dynamo-exhaust', {path: [[M1, -1.05, ze], [M1, -1.05, 5.92]].map(r3), bend: 0});
}
console.log(dynamos.length, 'runs of the dynamo room;', ducts.length, 'air trunks;', all.length, 'entries;', checks, 'check valves,', ash, 'ash pipes,', hoists, 'ash hoists;', bad.length, 'complaints'); for (const b of bad) console.log(' ', b);
if (process.argv[2] === 'write') writeFileSync(new URL('../runs/machinery-drawn.json', import.meta.url), JSON.stringify({role: 'machinery-drawn', about: 'Small feed pipes and ash discharges of the boiler rooms, as machinery-stokehold.mjs and machinery-passages.mjs draw them. Written by crew/tools/machinery-drawn-runs.mjs. "ducts" and "dynamos" are courses for entries of other lists.', ducts, dynamos, runs: []}).replace('"runs":[]', () => '"runs":[\n' + all.map(e => JSON.stringify(e)).join(',\n') + '\n]'));
process.exit(bad.length ? 1 : 0);
