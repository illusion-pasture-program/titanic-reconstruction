// What one generator cannot know, because the other end belongs to another list:
// every link between the lists crew/runs/*.json, and the short pieces that make it a
// real joint. Called by runs-finish.mjs, which writes the lists. Each function may run
// on a list that has been through it before and then changes nothing.
//
// A piece laid here has `laid: 'links'` and is laid afresh each time. All of them are
// inferred: no source gives their course. The reason stands in each `note`.
import {FLOORS, SHOOTS, deckZ, plan, roomAt, roomOf} from '../../ship/plan.mjs';
import {DEPTH} from '../../ship/coaling.mjs';
import {FANS, surface} from '../../ship/topside.mjs';
import {FLUE} from '../../ship/funnels.mjs';
import {plating} from '../../ship/systems.mjs';
import {athwart, steelUnder} from '../../ship/lay.mjs';
import {CHANNEL} from '../../ship/steel.mjs';
import {drains} from './runs-drains.mjs';
import {auxiliaries} from './runs-aux.mjs';
import {toSide} from './runs-side.mjs';
import {hand} from './runs-hand.mjs';
import {steering, X as STEER_X, Z as STEER_Z} from './runs-steering.mjs';
import {groundTackle} from './runs-ground-tackle.mjs';
import {fanCables} from './runs-fans.mjs';

const r3 = p => p.map(v => Math.round(v * 1e3) / 1e3), len = (a, b) => Math.hypot(...a.map((v, k) => v - b[k])), list = v => v == null || v === '' ? [] : Array.isArray(v) ? v : [v];
const CLIP = {by: 'clip', every: 1.2, dir: [0, 0, 1], reach: .3}, HANG = {by: 'hanger', every: 2, dir: [0, 0, 1], reach: .5}, CLEAT = {by: 'cleat', every: .45, dir: [0, 0, 1], reach: .3};
// A way of level and upright legs, without the legs that have no length.
const way = (...P) => P.filter((p, i) => !i || len(p, P[i - 1]) > .02).map(r3);

// `net`: {row(id), rows(list), add(list, row), drop(id), near(id, p)}
export function links(net) {
  const {row, rows, add, drop, near} = net, has = id => !!row(id);
  const run = (to, id, sys, what, path, size, o) => add(to, {id, sys, what, path: r3s(path), bend: o.bend ?? Math.round(Math.max(1.5 * size, .06) * 1e3) / 1e3, size, ...o.bore ? {bore: o.bore} : {}, hold: o.hold ?? (size < .06 ? CLIP : HANG), fails: ['cut'], status: 'inferred', evidence: o.evidence ?? 'No source gives its course', ...o, laid: 'links'});
  const r3s = P => way(...P), thing = (to, id, sys, what, at, o) => add(to, {id, sys, what, at: r3(at), fails: [], status: 'inferred', evidence: o.evidence ?? 'Follows from the runs that meet here', ...o, laid: 'links'});
  const from = (id, ...f) => { const e = row(id); if (e) e.from = f; return e; }, joint = (id, name, p) => { const e = row(id); if (!e) throw Error(`links: no ${id}`); e.joints = {...e.joints && Object.keys(e.joints).length ? e.joints : {at: e.at}, [name]: r3(p)}; };
  const instead = (id, key, old, now) => { const e = row(id); if (e?.[key]) e[key] = Array.isArray(e[key]) ? [...new Set(e[key].map(v => v === old ? now : v))] : e[key] === old ? now : e[key]; };
  const blank = (to, id, sys, end, why) => { const e = row(end); thing(to, id, sys, 'cap', e.path.at(-1), {from: [end], note: why}); };

  // --- the smoke of the ranges on D goes down between two beams ---------------------------
  // Between 47A and 48A, and 38A and 39A, not into them; both places lie within the range.
  for (const [n, x] of [[1, 86.5], [2, 94.39]]) { for (const s of 'ps') { const e = row(`galley/flue/range-${n}-${s}`); e.path = e.path.map(p => [x, p[1], p[2]]); } if (n === 2) row('galley/flue/main').path[0][0] = x; }

  // --- the feed goes into a boiler at each check valve on its fronts --------------------
  for (const v of rows('machinery-drawn')) if (v.what === 'valve') joint(v.to[0] ?? v.to, 'feed-' + v.id.split('/')[1].slice(6) + v.id.split('/').slice(3, -1).map(s => '-' + s).join('') + '-' + v.id.split('/')[2].split('-').slice(-1), v.at);

  // --- the trunks of the stokehold fans, as machinery-air.mjs lays them -----------------
  // Mitred plate, fitted under the beams of F. See crew/tools/machinery-drawn-runs.mjs.
  const trunks = () => { for (const {id, path} of net.raw('machinery-drawn')?.ducts ?? []) {
    // The flat box in which each drop ends, on the bunker face behind the feed lines.
    // Aft in room 6 it begins outboard of the main steam pipe (`neck` and `inn` in machinery-air.mjs: from y 4.70 out).
    if (id.endsWith('/box')) { const d = id.slice(0, -4), o = row(d) ?? row(d.slice(0, -2)), past = id.includes('stoke-6/aft') ? path.map((p, i) => i ? [p[0], Math.sign(p[1]) * 5.24, p[2]] : p) : path; net.add('ventilation', {id, sys: 'air', what: 'branch', path: past, mitre: true, size: [1.02, .28], side: [0, -1, 0], from: [d], hold: {by: 'bracket on the bunker plating', every: 1.5, dir: [1, 0, 0], reach: .7}, evidence: 'Plate VI and Fig. 44', status: o?.status === 'measured' ? 'measured' : 'inferred', note: 'The middle of the flat box, which spreads to either side; depth as machinery-air.mjs draws it.', under: .1, laid: 'links'}); continue; }
    // The new pairs of fans blow down at the middle line (|y| under .6). A list that has them so is right, and its
    // ways stand; those written in machinery-drawn.json begin at y 1.40, under the fans of before. The feet are the same.
    const cross = id.replace(/\/(cross|aft|fore)\/[ps]$/, '/cross'), one = row(cross + '/p') ?? row(cross); if (one && Math.abs(one.path[0][1]) < 1) continue;
    const e = row(id) ?? (id.endsWith('/p') ? row(id.slice(0, -2)) : null); if (e) { e.path = path; e.mitre = true; delete e.bend; delete e.through; } } for (let n = 1; n <= 6; n++) { const e = row(`air/duct/stoke-${n}/trunk`); e.mitre = true; } };

  // --- the dynamo room, as Fig. 122 and the photographs show it --------------------------
  for (const {id, end, plus, ...o} of net.raw('machinery-drawn')?.dynamos ?? []) {
    const e = row(id); if (!e) throw Error(`links: no ${id}`); Object.assign(e, o); if (o.path) { delete e.through; delete e.seen; delete e.inside; delete e.flange; }
    for (const [k, p] of Object.entries(plus ?? {})) joint(id, k, p);
    if (/^el\/dynamo\/cable/.test(id)) e.evidence = 'Shipbuilder 1911, Fig. 122; The Electrician, 28 July 1911: three cables out and three back; their way over the sets inferred';
    // A blank flange past the last branch.
    if (end !== undefined) thing('electrical', `${id}/after-end`, 'steam', 'cap', e.path.at(end ? -1 : 0), {from: [id], evidence: 'Shipbuilder 1911, Fig. 122', note: 'Blank flange.'});
  }
  for (const k of [1, 2, 3, 4]) if (row(`el/tray/cable/dynamo-${k}`)) drop(`el/tray/cable/dynamo-${k}`);

  // --- boards of A, and the telegraph wires under the bridge --------------------------
  // Four boards hung on the weather side of the house wall. They go into the nearest small
  // room of the plan: the two lockers by the after fan room and the starboard cloakroom; the
  // fourth to the other face of its wall, into the passage it serves. Out in the recess by the
  // deck ladder the leads of the promenade lamps began in the air, where no board is.
  // On C one hung in the porch before the poop, across a window of the general room: it goes to
  // the wall of the lobby beside it.
  for (const [b, room, x, y] of [['C-P-O-s', 'c-3lobby', 19.2, -4.18], ['A-K-J-p', 'a-aft-corridor', 111.3, 4.75], ['A-N-M-p', 'a-locker-1', 54.7, 4.48], ['A-N-M-s', 'a-locker--1', 54.7, -4.48], ['A-J-H-s', 'a-starboard-cloakroom-adjoining-lounge', 113.4, -8.24]]) {
    const B = row('el/box/' + b), M = row('el/em/box/' + b), z = deckZ(b[0], x) + (b === 'C-P-O-s' ? 1.70 : 1.89), at = r3([x, y, z]), em = r3([x - .4, y, z]);
    Object.assign(B, {at, joints: {in: at, em, out: r3([x + .2, y, z])}, room});
    if (M) Object.assign(M, {at: em, room});
    for (const [id, end] of [['el/feeder/cable/' + b, at], ['el/em/cable/' + b, em]]) { const e = row(id); if (!e) continue; const a = e.path[0]; e.path = r3s([a, [end[0], a[1], a[2]], [end[0], end[1], a[2]], end]); delete e.through; delete e.seen; }
    // Both pass under the trunk of the fan in that porch, one over the other, and through the
    // wall aft of the door beside it.
    if (b === 'C-P-O-s') for (const [id, end, X, y, Z] of [['el/feeder/cable/' + b, at, 20.4, -5, 22.27], ['el/em/cable/' + b, em, 20.27, -4.92, 22.31]]) { const e = row(id), a = e.path[0]; e.path = r3s([a, ...(X < a[0] ? [[X, a[1], a[2]]] : []), [X, a[1], Z], [X, y, Z], [end[0], y, Z], [end[0], end[1], Z], end]); }
  }
  // The way out of a board is not the place of the emergency board beside it.
  for (const e of rows('electrical')) if (/^el\/box\//.test(e.id) && e.joints?.out) { const m = row(e.id.replace('el/box', 'el/em/box')); if (m && len(m.at, e.joints.out) < .02) e.joints.out = r3(e.at.map((v, k) => 2 * v - m.at[k])); }
  // Bob Read reads the box across under the bridge (st0339) as the casing of the telegraph
  // gear, with a narrow one aft on the middle line. In three heights: out of the pedestal
  // into the box, across in it, and aft; each lies clear of the others.
  { const ORDER = ['main-starboard', 'emergency-starboard', 'emergency-port', 'main-port', 'steering', 'docking'];
    ORDER.forEach((n, i) => {
      const e = row('signal/telegraph/' + n), P = e.path, j = P.findIndex(p => Math.abs(p[1] + 1.12) < .01 && p[2] < 20), [x, y, top] = P[0], c = P[j][0], X = 201.05 + .1 * i, Y = .25 - .1 * i, z = (q, d) => deckZ('boat', q) - d;
      e.path = r3s([[x, y, top], [x, y, z(x, .24)], [X, y, z(X, .24)], [X, y, z(X, .35)], [X, Y, z(X, .35)], [X, Y, z(X, .46)], [c, Y, z(c, .46)], [c, -1.12, z(c, .46)], ...P.slice(j)]); delete e.through; delete e.seen;
      e.evidence = String(e.evidence).replace(/; st0339.*$/, '') + '; st0339 (Titanic) and Bob Read, Underside of the Boat Deck, for the casing';
    }); }
  // --- the baths on F ---------------------------------------------------------------
  // The hot-air plant and the radiator of the steam room are on Plate V, the two service
  // pipes along the ceiling of the swimming bath in H1550. None says where they lead.
  // Laid further down, when the mains they leave are there.
  const baths = () => {
    const F = 'plumbing-fresh', P5 = 'The Shipbuilder 1911, Plate V, for the plant and the radiator; the pipes are inferred', H = 'H1550, for the pipes along the ceiling; where they come from is inferred', steam = 'steam/turkish', X = 152, up = 10.4;
    run('machinery', steam, 'steam', 'main', [near('steam/main-stbd-4', [X, -4.51, 7.84]), [X, -4.51, up], [X, -6.55, up], [X, -6.55, 11.4]], .09, {bore: .05, bend: .1, from: ['steam/main-stbd-4'], to: ['air/turkish-plant'], evidence: P5, note: 'Up the after end of boiler room 4 and through F.'});
    run('machinery', steam + '-radiator', 'steam', 'branch', [near(steam, [X, -5.6, up]), [149.4, -5.6, up], [149.4, -12.1, up], [149.4, -12.1, 11.05], [149.12, -12.1, 11.05]], .06, {bore: .032, bend: .07, from: [steam], to: [steam + '-heater'], evidence: P5, note: 'Under F and up beside the radiator.'});
    thing('machinery', steam + '-heater', 'steam', 'radiator', [149.12, -12.1, 11.05], {from: [steam + '-radiator'], evidence: P5, part: 'baths/turkish/turkish-steam/fittings'});
    const duct = 'air/duct/turkish-hot', plant = 'air/turkish-plant', a = [151.808, -6.682, 12.476];
    run(F, 'fresh/cold/turkish-tank', 'fresh', 'branch', [near('fresh/cold/main-s', [150.112, -6.835, 16.11]), [150.112, -6.835, 15.9], [150.112, -7.604, 15.9], [150.112, -7.604, 12.8]] /* clear of the beam */, .1, {bore: .07, bend: .1, from: ['fresh/cold/main-s'], evidence: P5, note: 'Fills the tank of the hot-air plant.'});
    thing(F, 'fresh/tap/turkish-tank', 'fresh', 'ball cock', [150.112, -7.604, 12.8], {from: ['fresh/cold/turkish-tank'], evidence: P5});
    thing('ventilation', plant, 'air', 'fan and heater', a, {from: ['open air'], needs: [steam], joints: {out: a, steam: [X, -6.55, 11.4]}, evidence: P5, part: 'baths/turkish/hot-air-plant', note: 'Warms the air of its room over nine steam pipes and blows it into the hot room.'});
    run('ventilation', duct, 'air', 'duct', [a, [151.558, -6.682, 12.626], [151.508, -6.682, 13.5], [151.508, -9.2, 13.5]], .18, {bend: .18, from: [plant], evidence: P5, note: 'Through the wall into the hot room.'});
    thing('ventilation', 'air/outlet/turkish-hot', 'air', 'outlet', [151.508, -9.2, 13.5], {from: [duct], evidence: P5, note: 'Mouth in the hot room.'});
    // What served the rooms of Olympic's bath (Plate V), which Titanic had not (board #2829).
    for (const id of ['fresh/drink/soil-S76/low', 'fresh/drink/to/F/f-turkish-cooling/bubbler-9', 'fresh/tap/F/f-turkish-cooling/bubbler-9', 'salt/cold/soil-S79/low', 'salt/cold/to/F/f-bath-wc-below-shampoo/wc-1', 'fresh/tap/F/f-bath-wc-below-shampoo/wc-1', 'F/f-bath-wc-below-shampoo/wc-1', 'waste/F.f-bath-wc-below-shampoo.wc-1', 'waste/vent/F.f-bath-wc-below-shampoo.wc-1', 'waste/outlet/F.f-bath-wc-below-shampoo.wc-1']) if (row(id)) drop(id);
    // The basins of the two shampooing rooms (plan of F, March 1912, redrawn: turkish-plan.mjs),
    // each with its back to the wall before it. Hot and cold come down from the mains in the
    // passage of E inside that wall. The waste goes under F to the ship's side.
    const PLAN = 'Titanic, plan of F deck, March 1912 (redrawn: jmilford-titanic.com, Paul Lee)', sink = {evidence: PLAN + ', for the fixture; the pipes are inferred'};
    for (const [name, x, y, wall] of [['shampoo-aft', 159.11, -11.35, 159.4], ['shampoo-forward', 162.32, -11.55, 162.61]]) {
      const id = 'F/turkish-' + name, side = true, E = sink, down = -7.02, top = 13.56, z = 11.84, at = k => [wall - .05, y + k], in_ = [];
      for (const [kind, k] of [['cold', .09], ['hot', -.09]]) {
        const [u, v] = at(k), m = near(`fresh/${kind}/main-s`, [side ? u - (k > 0 ? 0 : .09) : u, kind === 'cold' ? -6.835 : -6.73, 16.3]), h = m[2] - (kind === 'cold' ? .16 : .26), t = top - (kind === 'cold' ? 0 : .07), w = m[0];
        in_.push([u, v, z]); run(F, `fresh/${kind}/to/${id}`, 'fresh', 'branch', [m, [w, m[1], h], [w, down, h], [w, down, t], [w, v, t], ...(Math.abs(w - u) > .005 ? [[u, v, t]] : []), [u, v, z]], .027, {bore: .019, bend: .027, from: [`fresh/${kind}/main-s`], ...E, note: 'Way inferred; not tried against other pipes.'});
      }
      thing(F, 'fresh/tap/' + id, 'fresh', 'tap', in_[0], {joints: {fc: in_[0], fh: in_[1]}, from: [`fresh/cold/to/${id}`, `fresh/hot/to/${id}`], ...E});
      const W = 'plumbing-waste', a = r3([x, y, 11.5]), z0 = 10.84, X0 = name === 'shampoo-aft' ? wall + .01 : x, o = p => r3([X0, -plating(X0, p) - .03, p]), out = o(z0 - .02 * (13.99 - Math.abs(y)));
      thing(W, id, 'waste', 'fixture', a, {from: ['fresh/tap/' + id], ...E}); thing(W, 'waste/outlet/F.turkish-' + name, 'waste', 'outlet', out, {from: ['waste/F.turkish-' + name], bore: .051, kind: 'storm valve with spindle to the deck above', ...E});
      net.raw(W).runs.push({g: 'basin', sys: 'waste', what: 'branch', id: 'waste/F.turkish-' + name, from: [id], to: 'waste/outlet/F.turkish-' + name, path: r3s(name === 'shampoo-aft' ? [a, [x, y, 11.2], [wall + .01, y, 11.194], [wall + .01, y, z0], out] /* into the wall behind it and down there: a beam lies under the basin */ : [a, [x, y, z0], out]), bend: .092, size: .061, bore: .051, fall: .02, ...E, note: 'Way inferred, under the deck to the ship’s side.', laid: 'links'});
      // The shower in the outboard after corner of the same room: from the pipes of the basin,
      // over the ceiling, down to its valve; the water leaves by a drain in the floor.
      const X = name === 'shampoo-aft' ? 156.327 + .5 : 159.4 + .5, Y = -13.5, s = `F/turkish-${name}-shower`, got = [];
      for (const [kind, k, t] of [['cold', .09, top + .12], ['hot', -.09, top + .02]]) { const b = row(`fresh/${kind}/to/${id}`), h = top - (kind === 'cold' ? 0 : .07), y0 = -10.6 + k, p = [b.path.find(q => Math.abs(q[2] - h) < .001)[0], y0, h], v = [X + k, Y, 12.2]; got.push(v); run(F, `fresh/${kind}/to/${s}`, 'fresh', 'branch', [p, [p[0], y0, t], [v[0], y0, t], [v[0], Y, t], v], .027, {bore: .019, bend: .027, from: [b.id], ...E, note: 'Way inferred.'}); }
      thing(F, 'fresh/tap/' + s, 'fresh', 'shower', got[0], {joints: {fc: got[0], fh: got[1]}, from: [`fresh/cold/to/${s}`, `fresh/hot/to/${s}`], ...E});
      const g = r3([X, Y + .1, 11.0]), q = r3([X - .17, -plating(X - .17, z0) - .03, z0 - .015]) /* clear of the frame */; thing(W, 'waste/drain/' + s, 'waste', 'drain', g, {from: ['hand'],...E, note: 'Drain in the floor under the shower.'}); thing(W, 'waste/outlet/' + s, 'waste', 'outlet', q, {from: ['waste/' + s], bore: .051, kind: 'storm valve with spindle to the deck above', ...E});
      net.raw(W).runs.push({g: 'basin', sys: 'waste', what: 'branch', id: 'waste/' + s, from: ['waste/drain/' + s], to: 'waste/outlet/' + s, path: r3s([g, [X, Y + .1, z0], q]), bend: .061, size: .061, bore: .051, fall: .02, ...E, note: 'Way inferred, under the deck to the ship’s side.', laid: 'links'});
    }
    // The drinking fountain on the inboard wall of the cooling room: down from the main in the
    // passage of E, through the wall behind; its waste under F to the side.
    { const x = 163.7, id = 'F/f-turkish-cooling/bubbler-21', m = near('fresh/drink/main-s', [x, -6.381, 16.22]), v = [x, -3.96, 11.84], W = 'plumbing-waste', g = r3([x + .1, -4.02, 11.5]), z0 = 10.86, q = r3([x + .1, -plating(x, 10.66) - .03, z0 - .21]);
      run(F, 'fresh/drink/to/' + id, 'fresh', 'branch', [m, [x, m[1], m[2] - .2], [x, -5.86, m[2] - .2], [x, -5.86, 13.62], [x, v[1], 13.62], v], .027, {bore: .019, bend: .027, from: ['fresh/drink/main-s'], ...sink, note: 'Way inferred.'});
      thing(F, 'fresh/tap/' + id, 'fresh', 'tap', v, {joints: {dw: v}, from: ['fresh/drink/to/' + id], room: id, ...sink}); thing(W, id, 'waste', 'fixture', g, {from: ['fresh/tap/' + id], ...sink}); thing(W, 'waste/outlet/' + id, 'waste', 'outlet', q, {from: ['waste/' + id], bore: .051, kind: 'storm valve with spindle to the deck above', ...sink});
      net.raw(W).runs.push({g: 'basin', sys: 'waste', what: 'branch', id: 'waste/' + id, from: [id], to: 'waste/outlet/' + id, path: r3s([g, [g[0], g[1], z0], q]), bend: .092, size: .061, bore: .051, fall: .02, ...sink, note: 'Way inferred, under the deck to the ship’s side.', laid: 'links'}); }
    // The drain in the floor before the electric bath had gone into the waste of the closet.
    { const d = row('waste/floor-drain/S79F'), a = d.path[0], z = 10.87, q = r3([a[0], -plating(a[0], z) - .03, z - .012]), o = 'waste/outlet/floor-drain/S79F'; d.to = o; q[0] -= .32; q[1] = -plating(q[0], z) - .03; d.path = r3s([a, [a[0], a[1], z], [q[0], a[1], z - .003], q]) /* abaft frame 41F and the stiffener of bulkhead F */; delete d.through; thing('plumbing-waste', o, 'waste', 'outlet', q, {from: [d.id], bore: .051, kind: 'storm valve with spindle to the deck above', evidence: 'No waste pipe within reach'}); }
    // The swimming bath: where the two pipes under its beams come from is not known, so each
    // comes down through E from the pipes of the bath, which lie under D there. Nothing is laid
    // abaft that: H1550 does not reach so far, and two lengths that ended blank by the after
    // bulkhead led nowhere.
    const hall = roomOf('f-swimming'), line = (y0, y1, r) => x => r3([x, y0 + (y1 - y0) * (x - 169.54) / 14, hall.floor(x) + hall.height - .05 - CHANNEL.deep - r - .003]);
    // The outer one ends before the coal shoot, for nothing runs through that. st0279 has a pale
    // pipe there that comes down inside the last frames and draws in to the side at the height of
    // the knee: taken for its end, so the steam pipe is drained overboard.
    const at = 182.72, foot = [at, -plating(at, 10.86) - .03, 10.86], S = line(-13.55, -13.42, .032), T = line(-7.42, -7.42, .024);
    for (const [id, sys, from_, by, l, r, end, to, more] of [
      ['steam/pool-service', 'steam', 'steam/pool-coil', [171.42, -9.5, 16.5], S, .032, [S(at), [at, S(at)[1], 12.2], [at, -13.7, 11.85], [at, -13.7, 10.88], foot], 'steam/outlet/pool-service', 'Down the side and overboard after st0279 (Titanic), a pale pipe inside the last frames; that it is this one is inferred.'],
      ['salt/pool-service', 'salt', 'salt/cold/pool', [171.343, -7.42, 16.716], T, .024, [T(183.54)], 'salt/pool-taps/a', 'Leads to the taps on bulkhead E.']]) {
      const s = near(from_, by), tee = l(s[0]);
      run(F, id, sys, 'branch', [s, [s[0], tee[1], s[2]], tee], r * 2, {bend: r * 2, from: [from_], evidence: H, note: 'From the pipe of the bath, under D, down through E.'});
      run(F, `${id}-fore`, sys, 'branch', [tee, ...end], r * 2, {bend: r * 2, from: [id], to: [to], evidence: H, status: 'sister', ship: 'Olympic', note: 'Held up to each beam by a strap. ' + more});
    }
    thing(F, 'steam/outlet/pool-service', 'steam', 'outlet', foot, {from: ['steam/pool-service-fore'], evidence: 'No source; the end of a steam pipe has to be drained', note: 'Valve on the ship’s side.'});
    // Two taps with a sink pipe under them on bulkhead E, port of the way in, and two black
    // plates over them: H1550 and st0279. H1550 shows two feeds, one down beside each stiffener
    // and in to its own tap: so two waters. The salt pipe along the hall ends beside the one,
    // the other is given the fresh water of the baths overhead.
    {
      const E = {evidence: 'H1550 (Olympic) and st0279 (Titanic): two taps with a sink pipe on bulkhead E, each fed from its own side', status: 'photograph', note: 'Taps, their two pipes and the sink pipe seen, about .85 over the deck; which water they gave, and the way of the pipes behind, are inferred.'}, W = 'plumbing-waste', x = 183.54, B = 183.72, z = 12.234, [, , top] = T(x);
      run(F, 'salt/pool-taps/a', 'salt', 'branch', [[x, -7.42, top], [x, -7.63, top], [B, -7.63, top], [B, -7.63, z], [B, -7.75, z]], .034, {bend: .05, from: ['salt/pool-service-fore'], to: ['salt/tap/pool-a'], ...E});
      const f = near('fresh/cold/to/E/e-bath-forward-gentlemen-2/bath-1', [193.6, -4.8, 14.815]);
      run(F, 'fresh/cold/to/F/pool-taps', 'fresh', 'branch', [f, [B, f[1], f[2]], [B, -8.19, f[2]], [B, -8.19, z], [B, -7.99, z]], .034, {bore: .019, bend: .05, from: ['fresh/cold/to/E/e-bath-forward-gentlemen-2/bath-1'], to: ['fresh/tap/F/pool-taps'], ...E});
      thing(F, 'salt/tap/pool-a', 'salt', 'tap', [B, -7.75, z], {from: ['salt/pool-taps/a'], ...E}); thing(F, 'fresh/tap/F/pool-taps', 'fresh', 'tap', [B, -7.99, z], {from: ['fresh/cold/to/F/pool-taps'], ...E});
      const id = 'F/pool-taps', a = r3([x, -7.87, 12.0]), z0 = 10.93, u = x - .98, o = p => r3([u, -plating(u, p) - .03, p]), out = o(z0 - .02 * 6.4);
      thing(W, id, 'waste', 'fixture', a, {from: ['salt/tap/pool-a', 'fresh/tap/F/pool-taps'], ...E}); thing(W, 'waste/outlet/F.pool-taps', 'waste', 'outlet', out, {from: ['waste/F.pool-taps'], bore: .051, kind: 'storm valve with spindle to the deck above', ...E, status: 'inferred'});
      net.raw(W).runs.push({g: 'basin', sys: 'waste', what: 'branch', id: 'waste/F.pool-taps', from: [id], to: 'waste/outlet/F.pool-taps', path: r3s([a, [x, -7.87, z0], [u, -7.87, z0 - .02], out]), bend: .092, size: .061, bore: .051, fall: .018, ...E, status: 'inferred', note: 'Down through F and under it to the ship’s side, aft of the coal shoot.', laid: 'links'});
    }
  };
  // --- the docking bridge and funnel 4, as photo-topside measured them (board #2426, #2431)
  {
    // Its floor stood at 25.878; what hangs under it, .2 lower.
    const low = z => Math.abs(z - 25.878) < .002 ? 25.628 : Math.abs(z - 25.678) < .002 ? 25.428 : z;
    for (const id of ['signal/telegraph/docking', 'signal/telegraph/steering', 'signal/phone/poop', 'signal/after-telegraph/docking', 'signal/after-telegraph/steering', 'signal/after-wheel', 'signal/after-wheel/rod-1', 'signal/after-wheel/rod-2','signal/after-wheel/bevel-1', 'signal/telephone/poop']) {
      const e = net.row(id); if (!e || ![...e.path ?? [], e.at ?? []].some(p => low(p[2]) !== p[2])) continue; const y = id.endsWith('docking') ? 1.563 : id.endsWith('steering') ? -1.77 : null, to = p => p[0] < 5.2 && y && Math.abs(Math.abs(p[1]) - 1.5) < .001 ? [p[0], y, low(p[2])] : [p[0], p[1], p[0] < 7 ? low(p[2]) : p[2]];
      if (e.path) { e.path = e.path.map(to); delete e.through; } if (e.at) e.at = to(e.at); if (e.joints) for (const k in e.joints) e.joints[k] = to(e.joints[k]);
    }
  }
  // --- the third-class dining saloon, by its photograph -----------------------------
  // RMG 20506, Olympic, forward saloon to starboard. Its places are read from the picture;
  // what each run is, and where it goes out of sight, is inferred from what stands there.
  {
    const RMG = 'RMG 20506, third-class dining saloon on F, forward, to starboard', SIS = {status: 'sister', ship: 'Olympic', evidence: RMG}, V = 'ventilation';
    // 1. The air trunk, from the side of the stokehold fan through the wall of its room.
    const X = 136.48, Z = 13.150 /* and the ends below: board #2512 */, S = 'air/duct/third-saloon-forward';
    { const f = net.raw(V).groups.flatMap(g => g.entries).find(e => e.id === 'air/fan/stoke-3'); f.joints = {...f.joints, saloon: [X, 2.75, Z]}; }
    const air = (id, what, o) => add(V, {id, sys: 'air', what, mirror: true, fails: [], ...o, laid: 'links'});
    air(S + '/fan', 'branch', {from: ['air/fan/stoke-3'], to: S, path: [[X, 2.75, Z], [X, 3.721, Z]], size: [.64, .22], side: [1, 0, 0], bend: .3, hold: {by: 'casing plating', every: 1, dir: [0, 1, 0], reach: .3}, status: 'inferred', evidence: RMG, note: 'Within the fan room, out of sight. The trunk is bolted to the wall of this room and the fan stands on its line, so it is taken to blow from the fan casing: the large third-class rooms had air from fans (Shipbuilder 1911, p. 298).'});
    air(S, 'branch', {from: [S + '/fan'], path: [[X, 3.721, Z], [X, 7.066, Z]], size: [.64, .22], side: [1, 0, 0], bend: .3, mouth: {v: 6.745, from: .46, to: .26, drop: .15}, hold: {by: 'flat bar and stays from the beam', every: 2.4, dir: [0, 0, 1], reach: .4}, ...SIS, note: 'Flat box with a half-round end. Starboard measured within .03 by the camera; port is its mirror, inferred.'});
    air('air/outlet/third-saloon-forward', 'outlet', {at: [X, 6.745, Z - .264], joints: {in: [X, 6.745, Z]}, from: [S], ...SIS, note: 'Round mouth under the trunk.'});
    air('air/end/third-saloon-forward', 'cap', {at: [X, 7.066, Z], from: [S], ...SIS, note: 'Half-round end of the box, closed.'});
    // 2. The lagged pipe: the waste of the baths on E, which stand right over it. It went to
    // port at x 133.73; that of the next bath went alone to starboard at 134.19.
    // Between the beams 6F and 7F, over the tables of both girders, never through a web; its
    // line by photo-third (board #2473). Its height comes from the steel, by ship/lay.mjs.
    { const X = 135, y = -14.051, laid = athwart({deck: 'E', d: .083, x: X, from: -1.15, to: -13.8}).path, z = q => laid[0][2] + .002 + (q + 1.15) * .005, b = row('waste/add.E.bath-11'), o = row('waste/outlet/add.E.bath-11'), c = row('waste/E.e-bath-gentlemen-1.bath-1'), w = row('waste/E.e-lavatory-gentlemen.wash-1'), P = 'plumbing-waste';
      if (b.path.at(-1)[1] > 0) {
        Object.assign(b, {size: .083, ...SIS, status: 'inferred', note: 'Lagged pipe athwart in the photograph, .083 over the lagging, all but level. That it is this waste is inferred: the baths on E stand over it, and pipes of the same make turn down at the ship’s side. Lagged, it seems, against drip on the tables.'}); delete b.through; delete b.seen;
        Object.assign(c, {to: b.id}); delete c.through; delete c.seen; drop('waste/outlet/E.e-bath-gentlemen-1.bath-1');
        const e = [134.646, 14.051, 13.333]; Object.assign(w, {path: r3s([[134.646, 2.76, 13.773], [134.646, 2.76, 13.563], [134.646, 13.8, 13.338], e]), to: 'waste/outlet/E.e-lavatory-gentlemen.wash-1'}); delete w.through; delete w.seen;
        add(P, {...o, id: w.to, at: e, bore: .038, from: [w.id]});
      }
      // Under its own bath in the bed of the floor on E: the photograph shows no branch below.
      Object.assign(b, {path: r3s([[133.731, -1.15, 13.766], [X, -1.15, 13.752], [X, -1.15, z(-1.15)], [X, -13.8, z(-13.8)], [X, y, z(y)]]), fall: .005}); o.at = r3([X, y, z(y)]);
      c.path = r3s([[134.189, -5.52, 13.769], [X, -5.52, 13.75], [X, -5.52, z(-5.52)]]); c.note = 'Trap under the bath, then in the bed of the floor to the hole over the lagged pipe: inferred, since RMG 20506 shows no branch under the deck.'; delete c.through; delete c.seen; }
    // The second lagged pipe outboard of the girder, x 137.3, middle 13.40: the soil pipe of
    // the closet over the next bay. Over the table of the girder, then down to that height.
    { const e = row('waste/add.E.wc-8'), o = row('waste/outlet/add.E.wc-8'), y = e.path.at(-1)[1], end = [137.39, y, 13.383]; e.path = r3s([[137.39, -.23, 13.795], [137.39, -.23, 13.515], [137.39, -9.35, 13.4665], [137.39, -9.75, 13.4045], [137.39, -13.8, 13.3842], end]); Object.assign(e, {fall: .005, ...SIS, status: 'inferred', note: 'Seen from y -9.6 to -11.5, middle 13.40 (board #2473). That it is this pipe, and its way over the girder, are inferred.'}); delete e.through; delete e.seen; o.at = r3(end); if (o.joints) delete o.joints; }
    // 3. The dark cables over the trunk go to the wall of the fan room: the feeder of its
    // motors. It leaves the tray on E, comes down in the cross passage and goes back inboard.
    { const t = row('el/feeder/cable-in-tray/stoke-fans-3'), e = row('el/feeder/cable/stoke-fans-3'), i = t.path.findIndex(p => p[0] > 133 && p[1] > -5), a = i > 0 ? t.path[i - 1] : t.path.at(-1);
      if (i > 0) { t.path = t.path.slice(0, i); delete t.through; }
      const z = 15.74, u = 13.38, q = 136.6; e.path = r3s([a, [a[0] + .6, a[1], a[2]], [a[0] + .6, a[1], z], [q, a[1], z], [q, -8.9, z], [q, -8.9, u], [q, -3.3, u], [134.8, -3.3, u], [134.8, -.74, u], row('el/box/stoke-fans-3').at]);
      Object.assign(e, SIS, {status: 'inferred', note: 'Lead and return bound together. Place and height under E by the photograph, y -3.7 to -8.3; that they are the feeder of the fans, and the way on E, is inferred. The picture shows about a dozen cables: the others are not traced.'}); delete e.through; delete e.seen; }
    // 4. The switch on that wall. No wire shows in the room, so it comes through from behind.
    { const B = row('el/box/stoke-fans-3'), o = B.joints.out, at = [136.1, -3.735, 12.6];
      thing('electrical', 'el/switch/fan-room-3', 'el', 'switch', at, {from: ['el/fixed/cable/fan-room-3-switch'], ...SIS, note: 'Switch on the casing, 1.43 over the floor. That it works the lights of the fan room behind it is inferred.'});
      run('electrical', 'el/fixed/cable/fan-room-3-switch', 'el', 'cable', [o, [o[0], -3.58, o[2]], [at[0], -3.58, o[2]], [at[0], -3.58, at[2]], at], .0129, {strand: .0065, bend: .04, hold: CLEAT, from: [B.id], to: ['el/switch/fan-room-3'], evidence: RMG, note: 'Behind the plating of the fan room, since the picture shows no wire on this side.'}); }
  }
  // --- the ship's side -----------------------------------------------------------
  // What ends in the sea or the open air at the plating goes through it, by .03 m.
  const skin = p => { const h = plating(p[0], p[2]); return h > .5 && Math.abs(Math.abs(p[1]) - h) < .16 ? r3([p[0], Math.sign(p[1]) * (h + .03), p[2]]) : p; }, shore = /^(sea|open air)$|^waste\/outlet\//;
  for (const n of ['machinery', 'plumbing-pumps', 'plumbing-fresh', 'plumbing-waste']) for (const e of rows(n)) if (e.path && !/^salt\/circ-in-/.test(e.id) /* from below, where the bilge turns: their own rule follows */) { if (list(e.from).some(v => shore.test(v))) e.path[0] = skin(e.path[0]); if (list(e.to).some(v => shore.test(v))) e.path[e.path.length - 1] = skin(e.path.at(-1)); }
  for (const e of rows('plumbing-waste')) if (e.what === 'outlet') e.at = skin(e.at); else if (e.path && !list(e.from).some(v => /scupper/.test(v)) /* they stand in the waterway */) { const n = e.path.length - 1, d = (e.size?.d ?? e.size) / 2 + .15; e.path = e.path.map((p, i) => { const h = plating(p[0], p[2]) - d, o = Math.abs(p[1]) - h; return h > .5 && o > 0 && o < .25 && !(list(e.to).some(v => shore.test(v)) && len(p, e.path[n]) < 1.2) ? r3([p[0], Math.sign(p[1]) * h, p[2]]) : p; }); }
  for (const e of rows('plumbing-waste')) if (e.path) { const t = row(list(e.from).find(v => /scupper/.test(v)) ?? ''); if (t?.at) e.path[0] = [...t.at]; }
  // Water pipes and taps laid by the outline of the deck stood between the frames, or aft,
  // where the hull draws in, outside them.
  for (const e of rows('plumbing-fresh')) { if (e.laid === 'fire') continue; /* laid to the side by its own rule, and out to the edge of A, beyond the line of the shell */ const d = (e.size ?? .03) / 2 + .125, k = p => { const h = plating(p[0], p[2]) - d; return p[2] > 5 && h > .5 && Math.abs(p[1]) > h ? r3([p[0], Math.sign(p[1]) * h, p[2]]) : p; }; if (e.path && !list(e.from).some(v => shore.test(v)) && !list(e.to).some(v => shore.test(v))) e.path = e.path.map(k); else if (!e.path) { e.at = k(e.at); if (e.joints) for (const n in e.joints) e.joints[n] = k(e.joints[n]); } }

  // --- clear of the ladders --------------------------------------------------------
  // RULES 4: a ladder and the man on it go before every run that no plan or picture places.
  // `blocked` in ship/networks.mjs finds them, tests/fresh-networks.test.js keeps it so.
  // Each of these was laid by a generator through the climber; the new way is as inferred
  // as the old one. Only a line still in its old place is moved.
  const aside = (id, was, path) => { const e = row(id); if (e && was(e.path)) e.path = r3s(path(e.path)); };
  // Dynamo 4 to its pillar: straight up behind the ladder of the switchboard gallery.
  for (const id of ['el/tray/cable/dynamo-4', ...'abc'.split('').flatMap(k => ['out', 'back'].map(w => `el/dynamo/cable/4-${w}-${k}`))]) aside(id, p => p.some(q => q[0] < 60.8 && q[1] < 2.3 && q[2] > 5.5), p => { const i = p.findIndex(q => q[0] > 61.3 && q[1] < 3), a = p[i], end = p.at(-1); return [...p.slice(0, i), [a[0], end[1] + (a[1] - 2.56), a[2]], [a[0], end[1] + (a[1] - 2.56), end[2] - .02], end]; });
  // The indicators' cable rises from the engine room beside the ladder, not through it.
  aside('signal/stokehold/main', p => p[1][0] < 99, p => [p[0], [p[0][0], p[0][1], p[2][2]], [p[0][0], p[3][1], p[3][2]], [p[0][0], p[4][1], p[4][2]], ...p.slice(5)]);
  // From the cold tank across the casing forward of the ladder's head.
  aside('fresh/cold/down', p => p[1][0] < 99, p => [p[0], [99.45, p[0][1], p[0][2]], [99.45, p[1][1], p[1][2]], ...p.slice(2)]);
  // The flue of the restaurant's ranges crosses to its main before it runs aft.
  aside('galley/flue/restaurant', p => p[2][1] < -1.5, p => [p[0], p[1], [p[1][0], p[3][1], p[1][2]], p[3]]);
  // Door cables through the casing over room 5: abaft the ladder.
  aside('signal/doors/cable/J', p => p[1][0] > 179.6, p => [p[0], [179.25, -2.19, p[1][2]], [179.25, 2.21, p[1][2]], ...p.slice(2)]);
  aside('signal/doors/cable/L', p => p[0][0] > 179.6, p => [[179.25, 1.5, p[0][2]], [179.25, 2.2, p[0][2]], ...p.slice(3)]);
  aside('signal/doors/cable/N', p => p[0][0] > 179.6, p => [[179.25, 1.2, p[0][2]], [179.25, 2.2, p[0][2]], ...p.slice(2)]);
  aside('signal/doors/cable/O', p => p[0][0] > 179.6 || p[0][1] < 1, p => [[179.25, 1.8, p[0][2]], [179.25, 2.1, p[0][2]], ...p.slice(2)]);
  // The trunks of room 6: to port, where the ladders are, they are narrow and take another
  // way than to starboard, as machinery-air.mjs draws them (PORT6). So the two are no twins.
  if (row('air/duct/stoke-6/aft')) {
    const z = 11.23, G = net.raw('ventilation').groups, port = {cross: {size: [.68, .54], path: [[195.23, 1.4, 12.09], [195.23, 1.4, z], [193.32, 1.4, z], [193.32, 5.63, z]]}, aft: {size: [.56, .51], path: [[193.32, 4.73, z], [186.75, 4.73, z], [186.75, 4.73, 5.7]]}, fore: {size: [.58, .51], path: [[193.32, 5.34, z], [196.933, 5.34, z], [196.933, 5.34, 5.7]]}};
    for (const g of [G[2], G[3]]) for (const [k, p] of Object.entries(port)) {
      const id = 'air/duct/stoke-6/' + k, e = g.entries.find(e => e.id === id); if (!e) continue; const ends = s => ({mirror: false, from: list(e.from).map(v => `${v}/${s}`)});
      g.entries.push({...e, ...ends('p'), id: id + '/p', ...p, bend: .42, note: 'Narrow, and clear of the men on the ladders: inferred'}, {...e, ...ends('s'), id: id + '/s', path: e.path.map(([x, y, z]) => [x, -y, z])}); drop(id);
    }
  }

  trunks();

  // --- machinery ----------------------------------------------------------------
  for (const [n, s] of [['port', 1], ['stbd', -1]]) {
    // The great inlets begin in the plating, which on this side of the bilge lies higher
    // than the tank top amidships.
    for (const k of 'ab') { const e = row(`salt/circ-in-${n}-${k}`), [x, y] = e.path[0]; let z = 0; while (z < 4 && plating(x, z) < Math.abs(y)) z += .005; e.path[0] = r3([x, y, z - .03]); }
    // Overboard through two valves abreast at y 12.5 (Plate VIII, x 77.45 and 78.44), one on each
    // side of frame 57A, which stands between them. Outside lies one square opening over both,
    // 1.3 by .65 at x 78, z 9.75: st0113, H1558, st0158, st0139 to port; st0249 to starboard.
    { const id = `salt/circ-out-${n}`, e = row(id), X = 77.95, Y = s * 12.1, z = 9.6; e.path = [e.path[0], e.path[1], [X, Y, z]].map(r3); e.to = ['a', 'b'].map(k => `${id}/${k}`); delete e.outlet; delete e.through;
      e.note = 'Divides before frame 57A into the two valves of the plate. The opening in the side is .4 higher than this pipe was laid; it now rises to it.';
      for (const [k, x] of [['a', 77.41], ['b', 78.34]]) run('machinery', `${id}/${k}`, 'salt', 'branch', [[X, Y, z], [x, s * 12.5, 9.7], [x, s * (plating(x, 9.75) + .03), 9.75]], .56, {bore: .5, bend: .3, from: [id], to: ['sea'], outlet: true, status: 'sister', evidence: 'Shipbuilder 1911, Plate VIII: two valves abreast at x 77.45 and 78.44, y 12.5; the opening outside: st0113, H1558, st0158, st0139, st0249', note: 'One of the two ends in one square opening. Bore inferred: as much as fits beside frame 57A.'}); }
    // The auxiliary main begins at its stop valve; what stood before it fed nothing.
    { const e = row(`steam/aux-${n}`), v = row(`steam/aux-valve-${n}`), q = v.at; e.path[0] = [...q];
      // It hangs under the strong beams 11A and 14A of room 1, .09 lower than it was read.
      if (e.path[1][0] < 114) e.path.splice(1, 0, r3([120.6, q[1], 8.02]), r3([115.4, q[1], 8.02])); }
    // So does the main of room 1: 8 to 10 cm lower, within the reading of the plate.
    { const e = row(`steam/main-${n}-2`); e.path = e.path.map(p => p[0] === 118.18 ? [p[0], p[1], 7.77] : p[0] === 113.386 ? [p[0], p[1], 7.91] : p); if (e.path.length === 4) e.path.splice(3, 0, r3([105.3, s * 2.826, 9.283])); delete e.through; }
    row(`steam/exhaust-${n}-lp2`).to = [`steam/exhaust-${n}-aft`];
    joint(`steam/engine-${n}`, 'fwdLP', row(`steam/exhaust-${n}-fwd`).path[0]); joint(`steam/engine-${n}`, 'aftLP', row(`steam/exhaust-${n}-lp2`).path[0]);
    blank('machinery', `fresh/feed-end-${n}`, 'fresh', `fresh/feed-main-${n}`, 'The feed main ends in a blank flange past the last boiler of room 6.');
  }
  joint('fresh/surface-heater', 'drains', [101.7, -6.3, 8.8]);
  // Steam for the pumps of the stokeholds, from the port range over the same room.
  for (let n = 2; n <= 6; n++) if (has(`bilge/pump-${n}`)) {
    const p = row(`bilge/pump-${n}`).joints.steam, [x, y, z] = near(`steam/main-port-${n}`, [p[0], 4.5, 7.84]);
    run('plumbing-pumps', `steam/pump-${n}`, 'steam', 'branch', [[x, y, z], [x, y, 7.45], [p[0], y, 7.45], [p[0], p[1], 7.45], p], .08, {bore: .038, bend: .09, from: [`steam/main-port-${n}`], to: [`bilge/pump-${n}`], evidence: 'Shipbuilder 1911: the ballast and bilge pumps are steam driven', note: 'Down from the main steam range of its own room.'});
  }
  // Whistles: a riser of its own from the boilers below, between fan trunk and uptake.
  for (const [n, x] of [[1, 189.1], [2, 153.6]]) {
    const v = row(`steam/whistle-valve/${n}`), [a, b, c] = v.at;
    run('machinery', `steam/whistle-${n}`, 'steam', 'riser', [[x, -2.2, 8.2], [x, -2.2, c - .9], [x, b, c - .9], [a, b, c - .9], [a, b, c]], .11, {bore: .057, bend: .12, from: ['boiler'], to: [v.id], evidence: 'Shipbuilder 1911: whistles on the two forward funnels, worked by steam', note: 'Up the boiler casing beside the ladder. Bore and way inferred.'});
    v.from = [`steam/whistle-${n}`]; v.status ??= 'inferred';
  }

  // --- steering gear -------------------------------------------------------------
  // From the end of the auxiliary main aft along the working passage on E, under the
  // deckhead, and up through D and C to the engines. The exhaust comes back beside it.
  {
    // The steam goes inboard of the five water mains (y 4.04 to 4.62), whose risers go up
    // through every lane over them: at y 3.93, .50 under the deck, between the cold main and
    // the air duct of E (to 3.71), over the cables and under what the risers send inboard.
    const LANE = 3.93, lane = (x, d) => [x, 4.3 + d, deckZ('D', x) - .55], steam = x => [x, LANE, deckZ('D', x) - .50], xs = [66.5, 56, 46, 36, 26, 16, 8.4];
    const line = d => [...xs.map(x => lane(x, d))], S = row('steam/steering-engine/port'), T = row('steam/steering-engine/starboard');
    const top = STEER_Z.steam, low = STEER_Z.exhaust, main = near('steam/aux-port', [66.5, 8, 10.1]);
    run('machinery', 'steam/steering', 'steam', 'main', [main, [main[0], LANE, main[2]], ...xs.slice(0, -1).map(steam), steam(9.4), [8.4, 4.3, steam(8.4)[2]], [8.4, 4.3, 20.12], [STEER_X.riser, 4.3, 20.12] /* up abaft the wall of the third-class smoking room */, [STEER_X.riser, 4.3, top], [STEER_X.steam, 4.3, top], [STEER_X.steam, -3.3, top]], .16, {bore: .102, bend: .24, from: ['steam/aux-port'], hot: true, evidence: 'Shipbuilder 1911: two steam steering engines on C aft, 100 lb', note: 'Bore and way inferred. One range for both engines, a stop valve at each: runs-steering.mjs.', to: ['steam/steering-branch/starboard', 'steam/steering-branch/port']});
    run('machinery', 'steam/steering-exhaust', 'steam', 'main', [[STEER_X.exhaust, -3.52, low], [STEER_X.exhaust, 4.72, low], [STEER_X.exhaust, 4.72, 20.09], [8.75, 4.72, 20.09], [8.75, 4.55, lane(8.4, 0)[2]], ...line(.25).slice(0, -1).reverse().map(p => [p[0] === 66.5 ? 66.85 : p[0], p[1], p[2]]), [66.85, 4.55, 9.6], [66.85, 6.2, 9.6], [67.86, 6.2, 9.6]], .2, {bore: .14, bend: .3, from: ['steam/steering-exhaust-branch/starboard', 'steam/steering-exhaust-branch/port'], to: ['steam/condenser-port'], hot: true, evidence: 'The Shipbuilder 1911: "the only auxiliaries exhausting into the main condensers are the steering engines"', note: 'Which of the two condensers, and the way, are inferred.'}); joint('steam/condenser-port', 'steering', [67.86, 6.2, 9.6]);
    // Branches, joints of the engines, telemotor and rudder head: runs-steering.mjs.
    void S; void T;
  }
  for (const e of rows('bridge')) if (!e.path && /^signal\/(bridge-telegraph|telemotor$|after-wheel)/.test(e.id) && !list(e.from).length) e.from = ['hand'];
  // The pneumatic tubes of the wireless room are in runs/purser.json: crew/tools/purser-tube.mjs.

  // --- electric plant --------------------------------------------------------------
  for (const e of rows('electrical')) if (e.what === 'dynamo' && list(e.needs).length) { e.from = [...new Set([...list(e.from), ...e.needs])]; delete e.needs; }
  // Outside width of one cable, where a run holds lead and return together.
  for (const e of rows('electrical')) if (e.path && e.sys === 'el' && !['tray', 'trunk'].includes(e.what) && typeof e.size === 'number') e.strand = Math.round((/together|return/i.test(e.note ?? '') ? e.size / 2 : e.size) * 1e4) / 1e4;
  // The cables from the pillars to the board are laid by switchboard-runs.mjs alone; runs-finish.mjs keeps them.
  // A thing that a cable was laid for is fed by that cable.
  for (const e of rows('electrical')) if (e.path && e.serves && /^el\/(bridge|fixed)\//.test(e.id)) { const o = row(e.serves); if (o) o.from = [e.id, ...list(o.from).filter(f => f === 'battery')]; }
  // One circuit for the doors: that of the electrical list, laid clear of everything. The
  // list of the doors had a second one, on straight lines; it is out.
  for (const e of rows('bridge-doors').filter(e => /^signal\/wt-doors\//.test(e.id))) drop(e.id);
  { const own = rows('electrical').find(e => e.id === 'signal/wt-doors'); if (own) own.id = 'signal/doors-board'; const B = row('signal/doors-board'), W = row('signal/wt-doors'), a = B.at, b = W.joints.out, z = deckZ('boat', a[0]) - .3;
    run('electrical', 'signal/doors/cable/switch', 'signal', 'cable', [a, [a[0] + .5, a[1], a[2]], [a[0] + .5, a[1], z], [b[0], a[1], z], [b[0], b[1], z], b], .02, {bend: .12, hold: CLEAT, from: [B.id], to: [W.id], evidence: W.evidence, note: 'From the board to the switch in the wheelhouse and back. Way inferred.'});
    W.from = ['signal/doors/cable/switch']; B.needs = [W.id]; instead('signal/doors/cable/bridge', 'from', W.id, B.id); joint(W.id, 'out', b); B.needs = []; }
  for (const e of rows('electrical')) if (/^signal\/doors\/cable\//.test(e.id) && e.serves && has(e.serves)) { row(e.serves).from = [e.id]; e.to = [e.serves]; }
  // Bridge lamps and signals hang on the board of the navigation lights.
  {
    const nav = row('el/navigation-lights').at, wh = row('signal/wheelhouse-phones').at; let k = 0;
    for (const id of ['el/masthead-light', 'el/side-light/port', 'el/side-light/starboard', 'signal/morse/port', 'signal/morse/starboard']) {
      const e = row(id); if (e.laidTo) { joint('el/navigation-lights', id.replace(/^\w+\//, ''), e.path[0]); continue; }
      const [, b, ...rest] = e.path, x = nav[0] + .03 * k++, a = [x, nav[1], nav[2]]; joint('el/navigation-lights', id.replace(/^\w+\//, ''), a); e.path = r3s([a, [x, nav[1], b[2]], [b[0], nav[1], b[2]], [b[0], b[1], b[2]], ...rest]); e.laidTo = 'el/navigation-lights';
    }
    for (const e of rows('bridge')) if (e.path && list(e.from).includes('signal/wheelhouse-phones')) { const p = [e.path[0][0], e.path[0][1], wh[2]]; if (Math.abs(e.path[0][2] - wh[2]) > .01) e.path = r3s([p, ...e.path.slice(1)]); joint('signal/wheelhouse-phones', e.id.split('/').at(-1), p); }
    for (const [n, x] of [['port', 191.6], ['starboard', 191.7]]) { const e = row('signal/submarine/' + n), R = row('signal/submarine-receiver'), p = [x, e.path[0][1], R.at[2]]; if (Math.abs(e.path[0][2] - p[2]) > .01) e.path = r3s([p, ...e.path.slice(1)]); joint(R.id, n, p); }
    for (const n of [1, 2]) joint('signal/whistle-switch', 'w' + n, row(`signal/whistle/${n}`).path[0]);
    joint('signal/bridge-telegraph/docking', 'steering', row('signal/telegraph/steering').path[0]);
    // In the engine room the wires come down right over the dials, as machinery-engines.mjs
    // sets them: the emergency pair stands .78 inboard of the other, not .53.
    for (const [n, y] of [['main-port', 1.83], ['main-starboard', -1.83], ['emergency-port', 1.05], ['emergency-starboard', -1.05]]) {
      const e = row('signal/telegraph/' + n), t = row('signal/engine-telegraph/' + n), i = e.path.findIndex(p => p[0] < 100), x = e.path.at(i)[0], top = e.path[i][2], X = 99.15, foot = [X, y, FLOORS.engine + 1.66];
      e.path = r3s([...e.path.slice(0, i + 1), [x, y, top], [x, y, 9.45], [X, y, 9.45], foot]); t.at = r3([X, y, t.at[2]]); t.joints = {...t.joints, wire: r3(foot)};
    }
    // The two regulators of the stoking indicators, on bulkhead K: their switch box stands
    // on the line of the stokehold telegraphs. The lead leaves that line under the upper
    // gallery, is held under the gallery as far as K and along the casing's uprights, x W,
    // and comes down K to the box.
    { const X = 102.328, W = 102.195, Y = 2.525, z = FLOORS.engine + 2.99, up = 10.0, over = 8.7; run('bridge', 'signal/stokehold/regulators', 'signal', 'cable', [near('signal/stokehold/main', [99.35, .8, up]), [W, .8, up], [W, .8, over], [W, Y, over], [W, Y, 8.15], [X, Y, 8.15 - (X - W)], [X, Y, z]], .024, {bend: .144, from: ['signal/stokehold/main'], evidence: 'Fredriksen, Kilroy’s Stoking Indicator: a switch box beside the regulators'}); thing('bridge', 'signal/stokehold/regulator-box', 'signal', 'switch box', [X, Y, z], {from: ['signal/stokehold/regulators'], part: 'machinery-er-stoking'}); }
    { const a = row('el/bridge-phones').at, z = deckZ('boat', 195) - .25; run('bridge', 'signal/phone/battery', 'signal', 'cable', [a, [a[0], a[1], z], [a[0], wh[1], z], [wh[0], wh[1], z], wh], .02, {bend: .12, hold: CLEAT, from: ['el/bridge-phones'], to: ['signal/wheelhouse-phones'], evidence: row('el/bridge-phones').evidence, note: 'Current for the telephones. Way inferred.'}); row('signal/wheelhouse-phones').from = ['signal/phone/battery']; }
    // What stands at the far end of each line.
    const last = (id, name, what, why, sys = 'signal') => { const e = row(id); if (!e?.path) return; thing('bridge', name, sys, what, e.path.at(-1), {from: [id], evidence: e.evidence, status: e.status ?? 'inferred', note: why}); };
    const room = row('signal/engine-room-board'); joint(room.id, 'phone', row('signal/phone/engine-room').path.at(-1));
    last('signal/phone/poop', 'signal/telephone/poop', 'telephone', 'On the docking bridge.'); last('signal/phone/nest', 'signal/telephone/nest', 'telephone', 'In the box of the crow’s nest.'); last('signal/phone/forecastle', 'signal/telephone/forecastle', 'telephone', 'Under the forecastle head.');
    last('el/masthead-light', 'el/lantern/masthead', 'lantern', 'Masthead light on the foremast.', 'el');
    for (const s of ['port', 'starboard']) { last('el/side-light/' + s, 'el/lantern/side-' + s, 'lantern', 'Side light in its box on the wing cab.', 'el'); last('signal/morse/' + s, 'signal/morse-lantern/' + s, 'lantern', 'Morse signalling light on the wing cab.'); }
    for (let n = 1; n <= 6; n++) { last('signal/stokehold/' + n, 'signal/stokehold-gong/' + n, 'telegraph and stoking indicator', 'Receiver on the bulkhead of the stokehold.'); last(`el/stoke/cable/br${n}-p`, 'el/stoke/box-' + n, 'box', 'Watertight box of the four lamp circuits.', 'el'); }
    for (const n of [1, 2]) { const s = row(`steam/whistle/${n}`), w = row(`signal/whistle/${n}`); thing('bridge', `signal/whistle-head/${n}`, 'signal', 'whistle', s.path.at(-1), {joints: {steam: s.path.at(-1), current: w.path.at(-1)}, from: [s.id], needs: [w.id], evidence: s.evidence, note: 'Triple chime whistle on the funnel, its valve worked by current or by hand.'}); }
    { const h = row('signal/helm-indicator').path[0]; thing('bridge', 'signal/helm-dial', 'signal', 'indicator', h, {from: ['signal/helm-indicator'], note: 'Helm indicator in the wheelhouse.'}); }
    for (const [e, w] of [['signal/aerial-lead', 'aerial change-over switch'], ['signal/wireless-key', 'Morse key']]) last(e, e + '-end', w, 'In the wireless room.');
    { const e = row('signal/rudder-stock'); e.sys = 'steel'; } // a forging of the hull, not a line of any service
    { const v = row('signal/rod-passage-valve'); v.at = near('bilge/suction/passage-special', v.at); }
  }
  // The transmitter at the rudder head: from the nearest box on C right aft.
  { const T = row('signal/helm-transmitter'), B = row('el/box/C-aftofP-p'), z = B.at[2] + .55; joint(B.id, 'helm', [B.at[0], B.at[1], B.at[2] + .2]);
    run('electrical', 'el/fixed/cable/helm-transmitter', 'el', 'cable', [[B.at[0], B.at[1], B.at[2] + .2], [B.at[0], B.at[1], z], [B.at[0], T.at[1], z], [T.at[0], T.at[1], z], T.at], .0212, {strand: .0106, bend: .11, hold: CLEAT, from: [B.id], to: [T.id], serves: T.id, evidence: T.evidence, note: 'Lead and return together. Way inferred.'}); T.from = ['el/fixed/cable/helm-transmitter']; }

  // --- pumps ----------------------------------------------------------------------
  { const e = row('bilge/ballast-main'); thing('plumbing-pumps', 'bilge/ballast-end-fwd', 'bilge', 'cap', e.path[0], {from: [e.id], note: 'Blank flange at the forepeak tank.'}); blank('plumbing-pumps', 'bilge/ballast-end-aft', 'bilge', e.id, 'Blank flange behind the last tank suction.'); }
  { const p = row('salt/cold/pool-inlet'), a = near('steam/emergency', [171.42, 4.7, 16.44]) /* between two beams */, s = [p.at[0], p.at[1] + .3, p.at[2]], z = deckZ('E', 172) - .3; joint(p.id, 'steam', s);
    run('plumbing-fresh', 'steam/pool-coil', 'steam', 'branch', [a, [a[0], a[1], deckZ('E', a[0]) + 2.47], [a[0], -9.5, deckZ('E', a[0]) + 2.47], [a[0], -9.5, z], [a[0], s[1], z], [s[0], s[1], z], s], .08, {bore: .038, bend: .12, from: ['steam/emergency'], to: [p.id], evidence: 'The bath was filled from the sea and heated: Shipbuilder 1911', note: 'Heating steam to the inlet of the swimming bath, across under D and down behind the bath. Way inferred.'}); p.needs = ['steam/pool-coil']; }

  // --- long runs follow the sheer ------------------------------------------------------
  // The finish stage once took the points of a long run for a straight line and dropped
  // them, so that it lay up to .24 m over or under its place amidships. A cable in a tray
  // has the points of its tray; others keep their height over the deck.
  {
    const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t), to = (p, a, b) => { const d = b.map((v, k) => v - a[k]), l = d.reduce((s, v) => s + v * v, 0) || 1, t = Math.max(0, Math.min(1, d.reduce((s, v, k) => s + v * (p[k] - a[k]), 0) / l)), q = mix(a, b, t); return {q, off: len(p, q)}; };
    const on = (T, p) => { let best = {off: 9}; for (let i = 1; i < T.length; i++) { const o = to(p, T[i - 1], T[i]); if (o.off < best.off - 1e-6) best = {...o, i}; } return best; };
    for (const e of rows('electrical')) {
      if (!e.inside || !e.path) continue; const T = row(e.inside).path;
      e.path = e.path.flatMap((p, k) => { const a = e.path[k - 1]; if (!a || Math.abs(p[0] - a[0]) < 5) return [p]; const u = on(T, a), v = on(T, p); if (!u.i || !v.i || u.i >= v.i) return [p]; const A = a.map((c, q) => c - u.q[q]), B = p.map((c, q) => c - v.q[q]); return [...T.slice(u.i, v.i).filter(t => (t[0] - a[0]) * (p[0] - t[0]) > .5).map(t => r3(t.map((c, q) => c + A[q] + (B[q] - A[q]) * (t[0] - a[0]) / (p[0] - a[0])))), p]; });
    }
    for (const [id, d] of [['fresh/drink/m3a', 'D'], ['signal/telegraph/docking', 'D'], ['air/duct/e-port-2', 'D']]) { const e = row(id) ?? null; if (e) e.path = e.path.flatMap((p, k) => { const a = e.path[k - 1], w = a ? Math.abs(p[0] - a[0]) : 0; if (w < 6 || Math.abs(p[1] - a[1]) > .01) return [p]; const n = Math.ceil(w / 5), A = a[2] - deckZ(d, a[0]), B = p[2] - deckZ(d, p[0]); return [...Array.from({length: n - 1}, (_, i) => { const t = (i + 1) / n, x = a[0] + (p[0] - a[0]) * t; return r3([x, p[1], deckZ(d, x) + A + (B - A) * t]); }), p]; }); }
  }

  // --- cable trays clear of the doors and the stiffeners -------------------------------
  // A tray is led anew between two of its places, and the cables in it keep theirs in its
  // section: `way(x)` gives its middle there. What leaves it on that length starts from its new place.
  {
    const led = (id, x0, x1, way, knots) => {
      const t = row(id), was = t.path.filter(p => p[0] > x0 && p[0] < x1); if (!was.length || t.led === String(knots)) return; const old = t.path;
      const mid = x => { for (let i = 1; i < old.length; i++) if ((old[i - 1][0] - x) * (old[i][0] - x) <= 0 && old[i][0] !== old[i - 1][0]) return old[i - 1].map((v, k) => v + (old[i][k] - v) * (x - old[i - 1][0]) / (old[i][0] - old[i - 1][0])); };
      const relay = P => { const i = P.findIndex(p => p[0] > x0), n = P.findIndex(p => p[0] >= x1), j = n < 0 ? P.length : n; if (i < 0 || i >= j) return P; const off = p => { const m = mid(p[0]); return m ? [p[1] - m[1], p[2] - m[2]] : [0, 0]; }, a = off(P[i]), last = n < 0 ? P.at(-1) : null, [y, z] = a, end = last ? last[0] : x1;
        return [...P.slice(0, i), ...knots.filter(x => x > x0 && x < (last ? end - .3 : x1)).map(x => { const m = way(x); return [x, m[0] + y, m[1] + z]; }), ...(last ? [[end, way(end)[0] + y, way(end)[1] + z]] : []), ...P.slice(j)].map(r3); };
      for (const e of rows('electrical')) if (e.inside === id && e.path) { const q = e.path.at(-1); e.path = relay(e.path); delete e.through; const p = e.path.at(-1), d = p.map((v, k) => v - q[k]); if (len(p, q) > .001) for (const b of rows('electrical')) if (b.path && list(b.from).includes(e.id) && len(b.path[0], q) < .03) { b.path = [p, ...b.path.slice(1).map((v, k) => k < 1 ? r3([v[0], v[1], v[2] + d[2]]) : v)]; delete b.through; } }
      t.path = relay(old); t.led = String(knots); delete t.through;
    };
    const E = x => deckZ('E', x);
    // Starboard, over the heads of the doors in bulkheads M, L and K (2.01) and between two
    // stiffeners, 6.83 and 7.59 from the middle. The door in L is the narrowest place.
    // The lines to the after bridge and the steering gear stood in the heads of the doors of
    // bulkheads N and O (y 3.35 to 4.23, 3.04 to 3.85): abaft x 47 they go .95 nearer to the middle of the ship, between two stiffeners.
    for (const id of ['signal/telegraph/docking', 'signal/telegraph/steering', 'signal/telemotor-pipe/a', 'signal/telemotor-pipe/b', 'signal/phone/poop', 'signal/helm-indicator']) { const e = row(id), y = p => p[1] > 3.4 && p[1] < 3.7, i = e.path.findIndex((p, k) => k && p[0] < 46.7 && y(p)); if (i < 0 || e.path[i - 1][0] < 46.7 /* led round N already, and back to its line farther aft: it went another .95 over */) continue; const a = e.path[i - 1], b = e.path[i], h = a[2] - E(a[0]), at = (x, d) => r3([x, a[1] - d, E(x) + h]);
      e.path = [...e.path.slice(0, i), at(46.75, 0), at(46.25, .95) /* between the doors at x 46.65 and at 45.4 to 46.05 */, ...e.path.slice(i).map(p => y(p) && p[0] < 46.7 ? r3([p[0], p[1] - .95, p[2]]) : p)]; delete e.through; }
    // The cable of the stokeholds stood in that of K to port (from y 7.5): beside the six others.
    { const e = row('signal/stokehold/main'); e.path = e.path.map(p => p[1] === 7.58 ? [p[0], 7.475, p[2]] : p);
      // In the working passage it lies in the boxed casing (trades/passage.mjs, 2.0 to 2.108 over
      // the deck, from H1598). When the runs were hung lower with their decks it came to lie
      // under the box, and the branches to two stokeholds began there in the air.
      e.path = e.path.map(p => p[0] > 150 && p[1] === 3.8 ? r3([p[0], p[1], deckZ('E', p[0]) + 2.019]) : p); delete e.through; }
    // The ballast main and the two bilge mains beside the door of K in the bunker passage
    // (y -3.27 to -2.29), and all of them between the stiffeners, which stand every .762.
    { const e = row('bilge/ballast-main'); e.path = e.path.flatMap(p => p[0] === 107.4 ? [p, [105.6, -2.71, 1.92], [104.8, -1.9, 1.95]] : p[0] === 103.6 || p[0] === 102.413 ? [[p[0], -1.9, p[2]]] : p[0] === 102.2 ? [] : p[0] === 45.2 ? [[45.4, 3.42, p[2]], [44.3, 3.42, p[2]]] : [p]); delete e.through; }
    { const e = row('bilge/main-aft-a'); e.path = e.path.flatMap(p => p[0] === 101.6 ? [[101.6, 2.78, p[2]], [100.8, 2.05, p[2]]] : p[0] === 45.2 ? [[45.4, -3.42, p[2]], [44.3, -3.42, p[2]]] : [p]); delete e.through; }
    { const e = row('bilge/main-aft-b'); e.path = e.path.map(p => p[1] === 2.42 ? [p[0], 1.9, p[2]] : p[0] === 110 && p[1] === 2 ? [110, 1.48, p[2]] : p).flatMap(p => p[0] === 101.6 ? [[101.6, 1.9, p[2]], [100.9, 1.35, p[2]]] : p[0] === 44.9 ? [[45.3, -4.18, p[2]], [44.4, -4.18, p[2]]] : p[0] === 44.4 ? [[43.8, -3.95, 2.12]] /* over the other */ : [p]); delete e.through; }
    // What ends on them goes with them.
    { const e = row('bilge/suction/tunnel-fwd'), p = e.path.at(-1); p[1] = -3.182; }
    { const e = row('bilge/ballast/room-1-centre-stbd'), x = e.path[0][0]; if (e.path.length === 3) e.path = [e.path[0], [x, -2.71, 1.2], [x, -1.9, 1.2], [x, -1.9, 1.962]]; delete e.through; }
    { const e = row('signal/stokehold/1'); e.path = e.path.map(p => p[1] === 7.58 ? [p[0], 7.475, p[2]] : p); delete e.through; }
    // The exhaust of the steering engines lay on a stiffener of four bulkheads, 4.55 from the
    // middle: it steps round each, over the cables, and comes back.
    { const e = row('steam/steering-exhaust'), at = (x, y, h) => r3([x, y, E(x) + h]); for (const X of [64.008, 44.806, 28.346, 10.973]) { const i = e.path.findIndex((p, k) => k && p[0] > X + 1 && e.path[k - 1][0] < X - 1 && p[1] === 4.55 && p[2] < 18); if (i > 0) { e.path.splice(i, 0, at(X - .95, 4.55, 2.2), at(X - .3, 4.87, 2.265), at(X + .3, 4.87, 2.265), at(X + .95, 4.55, 2.2)); delete e.through; } } }
    // Between them it lies outboard of the salt water and over the cables that cross; the rod of
    // the door in M passes between it and the wall. Its riser on D stands between two beams.
    { const e = row('steam/steering-exhaust'); if (e.path.some(p => p[1] === 4.55 && p[2] > 12 && p[2] < 18)) { const P = e.path, a = P[1][0]; e.path = P.map(([x, y, z], i) => r3([x > 8 && x < 9 ? 8.45 : x, y === 4.55 ? 4.64 : y === 4.87 ? 4.83 : y, i > 2 && z > 12 && z < 18 ? E(x > 8 && x < 9 ? 8.45 : x) + (x < 11.5 ? 2.2 : 2.275) : z === 20.09 ? 20.045 /* under the beams of C */ : z])); delete e.through; } }
    // The same tray at bulkhead B, between two stiffeners, and under beam 41F.
    { const T = row('el/tray/cable/E-s-fore'), low = p => p[0] > 165.3 && p[0] < 166.55 && p[2] - E(p[0]) > 2.28 && p[2] - E(p[0]) < 2.36; if (T.path.some(p => p[0] === 228.9 && p[1] === -3.64)) for (const e of [T, ...rows('electrical').filter(e => e.inside === T.id)]) { const q = e.path.at(-1); e.path = e.path.map(p => low(p) ? r3([p[0], p[1], p[2] - .02]) : p[0] > 227.3 ? r3([p[0], p[1] + .23, p[2]]) : p); delete e.through; const n = e.path.at(-1); if (len(n, q) > .001) for (const b of rows('electrical')) if (b.path && list(b.from).includes(e.id) && len(b.path[0], q) < .03) b.path[0] = [...n]; } }
    { const c = row('el/cap/cable/E-s-fore'), p = row('el/tray/cable/E-s-fore').path.at(-1); c.at = [...p]; if (c.joints) for (const k in c.joints) c.joints[k] = [...p]; }
    // nudge(tray, f): the tray and all that lies in it move where f(point) says so, and with
    // them the first point of what leaves it, and its end cap. Once only: `nudged` says it is done.
    const nudge = (id, why, f) => { const T = row(id); if (T.nudged?.includes(why)) return; (T.nudged ??= []).push(why);
      for (const e of [T, ...rows('electrical').filter(e => e.inside === id && e.path)]) { const ends = [e.path[0], e.path.at(-1)]; e.path = e.path.map(p => r3(f(p) ?? p)); delete e.through; for (const [q, n] of [[ends[1], e.path.at(-1)]]) if (len(q, n) > .001) for (const b of rows('electrical')) if (list(b.from).includes(e.id)) { if (b.path && len(b.path[0], q) < .03) b.path[0] = [...n]; else if (b.at && len(b.at, q) < .03) { b.at = [...n]; for (const k in b.joints) if (len(b.joints[k], q) < .03) b.joints[k] = [...n]; } } } };
    // RMG 20508 (Olympic) shows no tray under B in the third-class entrance on C: they pass it
    // behind its side walls, 4.29 from the middle, in the smoking room and the general room.
    { const lobby = 'behind the walls of the third-class entrance', by = (p, y) => p[0] > 14.6 && p[0] < 23.98 ? [p[0], y(p), p[2]] : null, b = row('el/feeder/cable/C-P-O-p'), m = row('el/em/cable/C-P-O-p');
      if (!row('el/tray/cable/C-p-aft').nudged?.includes(lobby)) {
        nudge('el/tray/cable/C-p-aft', lobby, p => by(p, p => p[1] + (p[1] > 3.4 ? .9 : 1.6))); nudge('el/em/cable/C-p-aft', lobby, p => by(p, p => p[1] + (p[1] > 3.4 ? .9 : p[1] > 1 ? 1.4 : 0)));
        const a = b.path[0], c = m.path[0], q = b.path.at(-1), k = m.path.at(-1); b.path = [a, [a[0], q[1], a[2]], [q[0], q[1], a[2]], q].map(r3); m.path = [c, [k[0], k[1], c[2]], k].map(r3).filter((p, i, P) => !i || len(p, P[i - 1]) > .02); for (const e of [b, m]) { e.bend = Math.min(e.bend ?? .06, .06); delete e.through; }
        const s = d => p => p[0] > 20.5 && p[0] < 23.98 && p[1] > -5.2 ? [p[1] < -4.4 ? 22.05 : p[1] < -4.1 ? 22.55 : p[0], -d, p[2]] : null; nudge('el/tray/cable/C-s-aft', lobby, s(4.64)); nudge('el/em/cable/C-s-aft', lobby, s(4.74));
      }
      if (len(m.path[0], near('el/em/cable/C-p-aft', m.path[0])) > .1) { const k = m.path.at(-1); m.path = [near('el/em/cable/C-p-aft', [k[0], k[1], 22.55]), k]; delete m.through; }
      // The one cable that it does show: along the deck to a flat box on the forward side of a
      // beam, 119A, beside the middle girder (#2631). What feeds it is out of the picture.
      if (!has('el/box/third-entrance')) {
        const o = near('el/em/cable/C-p-aft', [21.82, 4.56, 22.5]), at = r3([21.8, .3, 22.76]);
        run('electrical', 'el/em/cable/third-entrance', 'el', 'cable', [o, [o[0], o[1], at[2]], [o[0], at[1], at[2]], at], .0129, {strand: .0065, bend: .04, hold: CLEAT, from: ['el/em/cable/C-p-aft'], to: ['el/box/third-entrance'], evidence: 'RMG 20508, dots 1140 to 1250, 225 to 270', note: 'Its end at the box is seen on Olympic; where it comes from is inferred: the line for the emergency lamps on C.'});
        thing('electrical', 'el/box/third-entrance', 'el', 'box', at, {from: ['el/em/cable/third-entrance'], status: 'sister', evidence: 'RMG 20508, dots 1140 to 1250, 225 to 270'});
      } }
    // There the lines to the after bridge lie from 4.54 to 4.81: the tray goes outboard of them,
    // the emergency cable inboard, and neither crosses the other.
    { const why = 'clear of the lines to the after bridge', by = d => p => p[0] > 14.6 && p[0] < 23.98 && p[1] > 4.3 ? [p[0], p[1] + d, p[2]] : null, e = row('el/em/cable/C-p-aft');
      nudge('el/tray/cable/C-p-aft', why, by(.24));
      if (!e.nudged?.includes(why)) { nudge(e.id, why, p => p[0] > 14.6 && p[0] < 23.98 && p[1] > 4.3 ? [p[0], 4.44, p[2]] : null);
        const i = e.path.findIndex((p, k) => k && p[0] < 23.98 && e.path[k - 1][0] > 25); if (i > 0) { const a = e.path[i - 1], b = e.path[i], z = x => a[2] + (b[2] - a[2]) * (a[0] - x) / (a[0] - b[0]); e.path.splice(i, 0, r3([24.5, a[1], z(24.5)]), r3([23.5, b[1], z(23.5)])); }
        for (const id of ['el/em/cable/C-P-O-p', 'el/em/cable/third-entrance']) { const c = row(id); if (c) { c.path[0] = near(e.id, c.path[0]); if (c.path.length > 2 && Math.abs(c.path[1][1] - 4.56) < .01) c.path[1] = r3([c.path[1][0], c.path[0][1], c.path[1][2]]); delete c.through; } } } }
    // Both trays aft shift to the middle only behind bulkhead O, whose stiffener stands at 3.79.
    for (const id of ['el/tray/cable/E-p-aft', 'el/tray/cable/E-s-aft']) nudge(id, 'O', p => p[0] > 28.3 && p[0] < 28.95 ? [p[0] - 1, p[1], p[2]] : null);
    // The one forward to port, in bulkhead M, between the stiffeners at 6.07 and 6.83.
    nudge('el/tray/cable/E-p-fore', 'M', p => p[0] > 63.4 && p[0] < 76 && p[1] > 6.4 && p[1] < 6.9 ? [p[0], p[1] - .21, p[2]] : null);
    nudge('el/tray/cable/E-s-fore', '42F', p => p[0] > 167.1 && p[0] < 167.5 ? [p[0] + (p[0] > 167.3 ? .1 : 0), p[1], p[2] - .02] : p[0] > 167.6 && p[0] < 167.8 ? [p[0] + .08, p[1], p[2]] : null);
    // Those on D and B cross under the inner girder, not through its foot.
    { const D = x => deckZ('D', x), B = x => deckZ('B', x);
      nudge('el/tray/cable/D-p-fore', 'girder', p => p[0] > 102.7 && p[0] < 120.3 && p[2] - D(p[0]) > 2.7 ? [p[0], p[1], p[2] - .2] : null);
      nudge('el/tray/cable/D-s-fore', 'girder', p => p[0] > 116.4 && p[0] < 117.1 && p[2] - D(p[0]) > 2.56 ? [p[0], p[1], p[2] - (p[2] - D(p[0]) > 2.7 ? .3 : .15)] : null);
      nudge('el/tray/cable/D-s-fore', 'level before it climbs', p => p[0] > 117.2 && p[0] < 117.45 ? [p[0], p[1], p[2] - (p[2] - D(p[0]) > 2.755 ? .3 : .25)] : null);
      nudge('el/tray/cable/B-s-aft', 'girder', p => p[0] < 55.35 && p[2] - B(p[0]) > 2.38 ? [p[0], p[1], p[2] - .075] : null);
      nudge('el/tray/cable/B-s-aft', 'girder, its angles too', p => p[0] < 55.35 ? [p[0], p[1], p[2] - .04] : null); }
    // The direct suction of the circulating pump passes bulkhead L between two stiffeners.
    { const e = row('bilge/suction/er-circ-port'), t = row('bilge/strum/er-circ-port'); e.path = e.path.map(p => p[0] === 82.05 ? [p[0], 10.2, p[2]] : p); t.at[1] = 10.2; for (const k in t.joints) t.joints[k][1] = 10.2; delete e.through; }
    // The sea chests of pump rooms 3, 5 and 6 opened in a frame: they stand in the bay before it.
    for (const [n, x] of [[3, 135.355], [5, 169.881], [6, 186.429]]) { const e = row(`salt/sea-${n}`); if (Math.abs(e.path[0][0] - x) < .002) { e.path = e.path.map((p, i) => Math.abs(p[0] - x) < .002 ? r3([x + .4, i ? p[1] : Math.sign(p[1]) * (plating(x + .4, p[2]) + .03), p[2]]) : p); delete e.through; } }
    // The suction of the tanks passes bulkheads K and N between two stiffeners.
    { const e = row('fresh/tank-suction-fwd'), i = e.path.findIndex(p => p[0] === 101.2 && p[1] === 1.7); if (i > 0) { e.path.splice(i, 1, [101.6, 2.6, 2.315], [100.5, 1.7, 2.32]); delete e.through; } }
    { const e = row('fresh/tank-suction-aft'), i = e.path.findIndex(p => p[0] === 44.4 && p[1] === -3.05); if (i > 0) { e.path.splice(i, 1, [44.2, -2.66, 2.4], [44.9, -2.66, 2.4]); delete e.through; } }
    // The steam mains of room 6 lie straight, as they are drawn: what crosses them gives way.
    for (const n of ['port', 'stbd']) { const e = row('steam/main-' + n + '-6'); if (e.path.length > 2) { e.path = [e.path[0], e.path.at(-1)]; delete e.through; } }
    // The last riser of the hot main forward stands on the end of that main.
    { const e = row('fresh/hot/soil-S105'), m = row('fresh/hot/m1'), y = m.path.at(-1)[1], x = e.path[0][0]; if (e.path[0][1] !== y || m.path.at(-1)[0] < x) { const z = e.path[0][2]; for (const p of e.path) if (p[1] === e.path[0][1] && p !== e.path[0]) p[1] = y; e.path[0][1] = y; m.path[m.path.length - 1] = [x, y, z]; delete e.through; } }
    // The fire main aft turns inboard with the side, before the frames.
    { const e = row('salt/fire/m5'), i = e.path.findIndex(p => p[0] === 15.155); if (i > 0 && e.path.length > i + 5) { const q = e.path.at(-1), z = x => deckZ('D', x) - (deckZ('D', q[0]) - q[2]); e.path = [...e.path.slice(0, i + 1), r3([14.2, -7.6, z(14.2)]), r3([12, -6.98, z(12)]), q]; delete e.through; } }
    // The rods to the valve on bulkhead F lay in its stiffeners: they go before them.
    for (const e of rows('plumbing-pumps')) if (e.id.startsWith('signal/rod-F-bilge')) { for (const p of e.path ?? [e.at]) if (p[0] > 166.7) p[0] = 166.66 /* and clear of those to the ballast valve, 166.72 */; for (const k in e.joints) if (e.joints[k][0] > 166.7) e.joints[k][0] = 166.66; delete e.through; }
    // In room 6 the two large feed mains lie to either side of the line over the boilers, and go
    // up between the line on the bunker face and the first check.
    for (const [n, low, y, z] of [['stbd', -5.03, -5.086, 4.93], ['port', -5.89, -5.536, 4.17]]) { const e = row(`fresh/feed-main-${n}`), i = e.path.findIndex(p => p[0] > 186.9 && p[0] < 187.45); if (i > 0) { e.path = [...e.path.slice(0, i), [187.55, low, z], [187.55, low, 6.4], [187.85, y, 6.4], [193, y, 6.4]]; delete e.through; const t = row(`fresh/feed-tap-${n}-6`); t.at = [t.at[0], y, t.at[2]]; delete t.joints; } }
    // The feed main to port runs before the webs of the ship's side, not in them.
    { const e = row('fresh/feed-main-port'); e.path = e.path.map(p => p[1] === -13.27 ? [p[0], -13.14, p[2]] : p); delete e.through; }
    // What leaves that emergency cable, and what comes to the after bilge main, reaches to it.
    for (const n of ['low', 'F', 'E']) { const e = row(`el/em/cable/${n}-L-K-s`), p = e.path[0]; if (p[1] === -7.04) { e.path[0] = r3([p[0], -6.97, E(p[0]) + 1.973]); e.path[1] = r3(n === 'F' ? [p[0], -6.84, E(p[0]) + 1.973] : [p[0], -6.97, e.path[2][2]]); delete e.through; } }
    row('bilge/suction/flat-n-stbd').path.at(-1)[1] = -2.826; row('bilge/suction/flat-n-port').path.at(-1)[1] = -2.922;
    // The emergency cable to starboard lies inboard of the tray, the branch to G over it.
    { const e = row('el/em/cable/E-s-fore'); if (e.path.some(p => p[0] === 80.9)) { e.path = e.path.flatMap(p => p[0] === 80.9 || p[0] === 81.6 || p[0] === 81.7 ? [] : p[0] === 70.1 && p[1] < -6.9 ? [r3([70.1, p[1] === -6.94 ? -6.77 : -6.97, p[2]])] : p[0] === 71 ? [71, 76, 81.4, 88].map(x => r3([x, -6.97, E(x) + 1.973])) : p[0] === 94.4 ? [r3([94.4, -6.97, E(94.4) + 1.973])] : p[0] === 94.7 && p[1] === -7.04 ? [] : [p]); delete e.through; } }
    { const e = row('el/em/cable/G-N-M-s'), Q = e.path; if (Q[3][0] === 69.9 && Q[4][0] === 68.8) { const x = 69.9; e.path = [...Q.slice(0, 2), [x, -6.84, Q[2][2]], [x, -6.97, Q[2][2]], r3([68.8, -6.97, E(68.8) + 1.973]), r3([65.7, -6.97, E(65.7) + 1.973]), ...Q.slice(6)]; delete e.through; } }
    led('el/tray/cable/E-s-fore', 63.4, 104.2, x => [-7.24, E(x) + 2.27], [63.8, 68, 72, 76.5, 81.4, 87, 92.75, 98, 103.9]);
  }

  // --- the working passage on E, port ----------------------------------------------
  // trades/passage.mjs draws these runs where they lie, and there they have to miss each
  // other, the beams under D, the boxed casing on the inner wall and the lobby's door.
  {
    const E = x => deckZ('E', x), step = (id, a, b, dx) => { const e = row(id), P = e.path, i = P.findIndex((p, k) => k && Math.min(p[1], P[k - 1][1]) < a - .05 && Math.max(p[1], P[k - 1][1]) > b + .05 && p[0] === P[k - 1][0]); if (i < 0) return; const [p, q] = [P[i - 1], P[i]], at = (y, d) => r3([p[0] + d, y, p[2] + (q[2] - p[2]) * (y - p[1]) / (q[1] - p[1])]); P.splice(i, 0, at(a, 0), at(a + .4, dx), at(b - .4, dx), at(b, 0)); };
    // Two wastes of basins on D, which came down through hot-water branches.
    step('waste/D.cabin-d-44.wash-2', 4.1, 6.3, .15); step('waste/D.cabin-d-50.wash-2', 4.1, 6.3, -.13);
    { const e = row('waste/D.cabin-d-48.wash-2'), P = e.path; e.path = [P[0], P[1], [182.652, 5.03, E(182.652) + 2.358], [180.41, 5.03, E(180.41) + 2.356], [180.41, 6.35, E(180.41) + 2.33], P.at(-1)].map(r3); }
    // The duct hangs under the beams, and not in them.
    { const e = row('air/duct/e-port-1'); e.path = e.path.map(([x, y]) => r3([x, y, E(x) + 2.246])); }
    // The docking telegraph's wires follow the deck beside the others.
    { const e = row('signal/telegraph/docking'), m = row('signal/telegraph/main-starboard').path.filter(p => p[1] === 3.2 && p[0] < 194 && p[0] > 106).map(p => [p[0], 3.65, p[2]]), i = e.path.findIndex((p, k) => k && p[0] < 106 && e.path[k - 1][0] > 194); if (i > 0) e.path.splice(i, 0, ...m); }
    // The cables of two stokehold telegraphs had come down in the middle of the passage.
    // They go under the casing to the inner wall and down that.
    for (const [n, w] of [[5, 3.09], [6, 3.042]]) { const e = row(`signal/stokehold/${n}`), [a, b] = e.path, y = w + .024; if (b[0] !== a[0] || b[1] !== a[1]) continue; e.path = [a, [a[0], 3.69, a[2] - .046], [a[0], y, a[2] - .046], [a[0], y, b[2]], ...e.path.slice(2)].map(r3); delete e.through; }
    // The lamp cables of room 6 came out over the lobby's door: they go down behind the wall.
    { const e = row('el/stoke/cable/br6-p'), b = row('el/box/low-E-D-p'); b.joints.out[1] = 5.74; e.path = e.path.map(p => p[1] === 5.56 ? [p[0], 5.74, p[2]] : p); delete e.through; }
    // Two emergency cables cross over that duct, between the beams.
    for (const n of ['E', 'F']) { const e = row(`el/em/cable/${n}-E-D-p`), P = e.path, x = P[0][0], z = E(x) + 2.46; if (Math.abs(P[1][1] - 3.76) > .01) continue; e.path = [P[0], [x, 4.06, z], ...n === 'E' ? P.slice(5).map((p, i) => i ? p : [x, 4.4, z]).slice(1) : [[x, 2.96, z], ...P.slice(5)]].map(r3); if (n === 'E') e.path.splice(2, 0, r3([x, 5.9, z])); delete e.through; }
    { const e = row('el/em/cable/E-E-D-p'); e.path = e.path.map(p => Math.abs(p[2] - E(p[0]) - 2.46) < .002 ? r3([p[0], p[1], p[2] + .038]) : p); } // over the feeder of the same box
    // The emergency cables hang under the beams, 2.389 over E, and rise only between two.
    { const e = row('el/em/cable/E-p-fore'); e.path = e.path.map(([x, y, z]) => (y === 4.06 && x > 154.8 && x < 179.4) || (x > 189.6 && x < 190 && z - E(x) > 2.3) ? r3([x, y, E(x) + (x < 180 ? 2.355 : 2.366)]) : [x, y, z]); }
    // From there it stays up to the end of the passage: before the wall of the casing, then
    // between the air duct (to y 4.1) and the steam pipe (4.7), over the edge of the tray.
    { const e = row('el/em/cable/E-p-fore'), low = p => p[0] > 179.3 && p[0] < 205.4 && p[2] - E(p[0]) < 2.31, P = e.path;
      if (P.some(low)) { const i = P.findIndex(p => p[0] > 179.3), j = P.findIndex(p => p[0] > 206.3), up = (x, y, h = 2.355) => r3([x, y, E(x) + h]);
        // By 15 mm lower before the casing, for there the steam pipe comes out over it.
        e.path = [...P.slice(0, i), ...[179.6, 183, 186, 189.3].map(x => up(x, 3.86, 2.336)), ...[189.9, 193, 197, 201, 205.2].map(x => up(x, 4.43)), up(205.65, 4.06), up(206.1, 4.06, 2.023), ...P.slice(j)]; delete e.through;
        const b = row('el/em/cable/low-D-C-p'), Q = b.path; if (Q[0][0] === 205) { b.path = [up(206.3, 4.06, 2.023), up(206.3, 3.66, 2.023), up(205, 3.66, 2.023), ...Q.slice(2)]; delete b.through; } }
      // The branches start from its new place and cross over the duct, or the other way over the steam.
      const off = (id, f) => { const b = row(id), Q = b.path; if (Q[0][1] !== 4.06) return; b.path = f(Q, Q[0][0], Q[0][0], h => E(Q[0][0]) + h).map(r3); delete b.through; };
      off('el/em/cable/E-E-D-p', (Q, x, _, h) => [[x, 4.43, h(2.355)], [x, 4.65, h(2.46)], [x, 5.9, h(2.46)], ...Q.slice(3)]);
      off('el/em/cable/F-E-D-p', (Q, x, _, h) => [[x, 4.43, h(2.355)], [x, 4.2, h(2.46)], [x, 2.96, h(2.46)], ...Q.slice(3)]);
      off('el/em/cable/G-D-C-p', (Q, x, _, h) => [[x, 4.43, h(2.355)], [x, 4.2, h(2.46)], [x, 3.16, h(2.46)], ...Q.slice(4)]); }
    { const e = row('el/em/cable/low-E-D-p'); e.path = e.path.map(([x, y, z], i) => i && x < 190.4 && x > 188.7 ? r3([x, y, E(x) + 2.374]) : [x, y, z]); }
    { const e = row('el/feeder/cable/F-G-F-p'); e.path = e.path.map(([x, y, z]) => x === 161.1 ? r3([x, y, E(x) + 2.47]) : [x, y, z]); } // over the emergency cable
    // So does the steam for the emergency dynamos where it comes out of the casing.
    { const m = row('steam/emergency'), e = row('steam/emergency-riser-5'), P = e.path; if (m.path[0][0] === 180.1) { const [a, b] = m.path, x = 179.8, p = r3([x, 4.7, a[2] + (b[2] - a[2]) * (x - a[0]) / (b[0] - a[0])]); m.path[0] = p; e.path = [...P.slice(0, -2), p]; delete e.through; } }
    // A hydrant of the 1935 sale stands on the outer wall, on the cold salt main.
    const h = [186.45, 5.577, E(186.45) + 1.55], a = near('salt/cold/m1', [186.45, 5.39, E(186.45) + 2.21]);
    run('plumbing-fresh', 'salt/hydrant/passage/drop', 'salt', 'branch', [a, [a[0], a[1], a[2] - .20], [a[0], h[1], a[2] - .27], h] /* clear under the hot main */, .044, {bore: .032, bend: .06, from: ['salt/cold/m1'], to: ['salt/hydrant/passage'], evidence: 'Sale list of 1935, lots 2704 to 2710: four canvas hoses with nozzles', note: 'Which main fed the hoses of this passage is not recorded.'});
    thing('plumbing-fresh', 'salt/hydrant/passage', 'salt', 'valve', h, {from: ['salt/hydrant/passage/drop'], evidence: 'Sale list of 1935, lots 2704 to 2710', note: 'Place inferred.'});
    // Before bulkhead D five mains ran on through the well of the third-class stair up to D (x
    // 207.50 to 210.14, y 5.21 to 6.39). They pass inboard of it, beside the tray, in two tiers
    // under the beams: the three of salt water over the three of fresh.
    for (const [id, a, b, y, up] of [['fresh/hot/m1', 205.35, 211.3, 5.01, 2.14], ['salt/cold/m1', 205.65, 211.08, 4.715, 2.315], ['salt/hot/m1', 205.95, 210.85, 4.885, 2.32], ['fresh/drink/m1', 206.2, 210.62, 5.12, 2.14], ['salt/fire/port', 206.45, 210.4, 5.03, 2.32]]) {
      const e = row(id); if (e.note?.includes('Round the well')) continue; const P = e.path, on = x => { const i = P.findIndex((p, k) => k && (P[k - 1][0] - x) * (p[0] - x) <= 0 && p[1] > 5 && P[k - 1][1] === p[1] && p[0] !== P[k - 1][0]), [p, q] = [P[i - 1], P[i]], t = (x - p[0]) / (q[0] - p[0]); return r3(p.map((v, k) => v + (q[k] - v) * t)); }, back = P.findIndex(p => p[0] > 208) > P.findIndex(p => p[0] < 204) ? 1 : -1;
      const round = [on(a), ...[a, 208.3, b].map(x => r3([x, y, E(x) + up])), on(b)]; if (back < 0) round.reverse(); const far = P.findIndex(p => p[1] > 5 && (back > 0 ? p[0] > a : p[0] < b)); let past = P.length; for (let i = far; i < P.length; i++) if (back > 0 ? P[i][0] > b : P[i][0] < a) { past = i; break; }
      e.path = [...P.slice(0, far), ...round, ...P.slice(past)]; delete e.through; e.note = `${e.note ? e.note + ' ' : ''}Round the well of the stair to D: inferred.`;
    }
    // This one comes to its box from above, not from the side over the lid of it.
    { const e = row('el/em/cable/low-D-C-p'), P = e.path, [x, y, z] = P.at(-1), p = P.at(-2); if (p[1] === 3.26) { P[P.length - 2] = r3([x, y, z + .12]); delete e.through; } }
    { const e = row('el/feeder/cable/low-H-G-p'), P = e.path, end = P.at(-1), i = P.findIndex(p => p[0] === 136.8); if (i > 0) { e.path = [...P.slice(0, i + 1), [137, -1.34, 15.85], ...[[137.4, -1.34], [137.6, -1.14]].map(p => [...p, r3([0, 0, end[2] + .12])[2]]), end]; delete e.through; } }
    // Two cables to boards outboard rise beside the tray, over all of these.
    for (const id of ['el/feeder/cable/E-D-C-p', 'el/feeder/cable/F-D-C-p']) { const e = row(id); e.path = e.path.map(p => p[1] === 4.96 ? r3([p[0], 4.57, p[2]]) : p); delete e.through; }
    { const e = row('el/em/cable/F-D-C-p'); e.path = e.path.map(p => p[1] === 4.86 ? r3([p[0], 4.62, p[2]]) : p); delete e.through; }
    // Those two came down through E in the way at the foot of the stair to D (plan.runs
    // open-p/outer, y 6.47 to 7.65). They come down on the wall outboard of it, x 207.67, and go
    // back to their boxes under E, over the head of the door on F.
    for (const [id, y, under] of [['el/feeder/cable/F-D-C-p', 8.05, 14.66], ['el/em/cable/F-D-C-p', 8.13, 14.72]]) { const e = row(id), box = e.path.at(-1), k = e.path.findIndex(p => p[1] > 6.9), [x, , z] = e.path[k], X = id.includes('/feeder/') ? 207.5 : 207.4, more = X === x ? [] : [[X, y, z]]; e.path = r3s([...e.path.slice(0, k), [x, y, z], ...more, [X, y, under], [X, box[1], under], ...more.length ? [[x, box[1], under]] : [], box]); }
  }

  // --- galleys --------------------------------------------------------------------
  // The plant is things: fire fed by hand, or steam, or current.
  {
    // The breeches of a flue may stand in galley-branches.json; what is entered there stays there.
    const G = net.raw('galleys'), more = rows('galley-branches'), known = new Set([...rows('galleys'), ...more].map(e => e.id)), use = new Map();
    for (const e of [...rows('galleys'), ...more.filter(e => e.id.startsWith('galley/flue/'))]) if (e.path) for (const [k, i] of [['from', 0], ['to', -1]]) for (const id of list(e[k])) if (/^galley\//.test(id)) (use.get(id) ?? use.set(id, []).get(id)).push({e, i, k});
    for (const p of G.plant) if (use.has(p.id) && !known.has(p.id)) {
      const joints = {}, feeds = []; for (const {e, i, k} of use.get(p.id)) { joints[e.id.replace(/^\w+\//, '').replaceAll('/', '-')] = e.path.at(i); if (k === 'to') feeds.push(e.id); }
      add('galleys', {id: p.id, sys: feeds.length ? 'steam' : 'air', what: p.kind.split(',')[0], at: p.at, joints, from: feeds.length ? feeds : ['hand'], fails: ['wet'], status: p.status, evidence: p.evidence, note: feeds.length ? 'Worked by steam.' : 'Fired by hand; its smoke goes to the flue.', laid: 'links'});
    }
    { const e = row('steam/galley-third'), a = near('steam/aux-stbd', [108.6, -5.6, 10.1]); e.path = r3s([a, [a[0], a[1], 10.49], [109.6, a[1], 10.49] /* round the duct stoke-1/fore/s */, [109.6, -9.8, 10.49], [112.8, -9.8, 10.49], [112.8, -9.8, 11.257]]); } // under girder F/so-1, foot 10.581
    const f = row('salt/brine-flow'), b = row('salt/brine-return');
    // Plate VIII: the return tank on G, under it on their flat four evaporators and three
    // brine pumps. The brine goes from the tank through the evaporators to the pumps, and
    // from these to the chambers and back. The two mains had ended in the air at x 84, the
    // return in the wrong direction.
    const C = plan.machinery.drive.cold, T = C.returns, [px, , pz] = C.pumps[1], high = 8.45, under = 5.9, yc = C.units[0].evaporator[1] - 1.2, P8 = 'Shipbuilder 1911, Plate VIII, for the machines; their pipes are inferred', brine = (id, path, size, o) => run('galleys', id, 'salt', 'branch', path, size, {bore: Math.max(size - .03, .025), evidence: P8, ...o});
    // The place of the plate lies between two tanks, which the room holds (fixtures.json):
    // the after one ends at x 83.39, the fore one begins at 84.67. The pipes go to their sides.
    const tank = 83.38, fore = 84.68;
    if (b.path[0][0] > b.path.at(-1)[0]) b.path = b.path.toReversed();
    b.path = r3s([...b.path.slice(0, b.path.findIndex(p => p[0] === 84) + 1 || undefined), [84, b.path.at(-1)[1], high], [84, 12.6, high], [T[0], 12.6, high], [T[0], 12.6, 9.4], [tank, 12.6, 9.4]].filter((p, i, L) => !i || len(p, L[i - 1]) > .001)); b.bend = .19;
    // The pumps look aft: the two mouths of each are .27 abaft its middle, .056 to either
    // side, .32 over the flat (rooms/machinery-engines.mjs). Suction and delivery run past all three.
    const [xs, xd, zm, zd, mouth] = r3([px - .7, px - .5, pz + .322, pz + .7, px - .265]), ys = C.pumps.map(p => p[1]);
    // Up from the header half-way between the first two pumps; under its lagging it is
    // narrower than that. The lagging had stood on the header, blunt.
    const ym = (ys[0] + ys[1]) / 2; f.path = r3s([[xd, ym, zd], [xd, ym, 8.13], ...f.path.slice(f.path.findIndex(p => p[0] === 84))]); f.from = ['salt/brine-delivery'];
    const feed = [tank, 13, 9.1], link = [fore, 13, 8.9];
    thing('galleys', 'galley/brine-tanks', 'salt', 'tank', T, {from: ['tank'], joints: {in: [tank, 12.6, 9.4], out: feed, link}, evidence: P8, note: 'The brine goes round: tank, evaporators, pumps, chambers, tank.'});
    const ends = C.units.map(u => u.evaporator), a0 = Math.min(...ends.map(e => e[0])), a1 = Math.max(...ends.map(e => e[0]));
    brine('salt/brine-feed', [feed, [T[0], 13, 9.1], [T[0], 13, high]], .1, {from: ['galley/brine-tanks'], bend: .1, note: 'Down through G to the line over the evaporators.'});
    brine('salt/brine-link', [link, [T[0], 13, 8.9]], .07, {from: ['galley/brine-tanks'], to: ['salt/brine-feed'], bend: .07, note: 'From the fore tank, so that both stand at one level.'});
    brine('salt/brine-feed-fore', [[T[0], 13, high], [a1, 13, high], [a1, 13, 7.6], [a1, 12.86, 7.6]], .07, {from: ['salt/brine-feed'], bend: .07}); brine('salt/brine-feed-aft', [[T[0], 13, high], [a0, 13, high], [a0, 13, 7.6], [a0, 12.86, 7.6]], .07, {from: ['salt/brine-feed'], bend: .07});
    ends.forEach(([x, y], i) => { const id = `galley/evaporator-${i + 1}`, way = x === a1 ? 'salt/brine-feed-fore' : x === a0 ? 'salt/brine-feed-aft' : `salt/brine-feed-${i + 1}`, top = [x, y, C.z + 1.75];
      if (/\d$/.test(way)) brine(way, [[x, 13, high], [x, 13, 7.6], [x, 12.86, 7.6]], .07, {from: [x > T[0] ? 'salt/brine-feed-fore' : 'salt/brine-feed-aft'], bend: .07});
      thing('galleys', id, 'salt', 'evaporator', [x, y, C.z], {from: [way], joints: {in: [x, 12.86, 7.6], out: top}, evidence: 'Shipbuilder 1911, Plate VIII', status: 'sister', ship: 'Olympic', part: 'machinery-er-cold'});
      brine(`salt/brine-cooled-${i + 1}`, [top, [x, y, C.z + 2.05], [x, yc, C.z + 2.05], [x, yc, under]], .07, {from: [id], bend: .085, note: 'Over the evaporator and down through the flat.'}); });
    brine('salt/brine-cooled', [[a0, yc, under], [xs, yc, under], [xs, yc, zm]], .1, {from: ends.map((_, i) => `salt/brine-cooled-${i + 1}`), bend: .1, note: 'Under the flat to the pumps.'});
    brine('salt/brine-suction', [[xs, Math.max(...ys) - .056, zm], [xs, Math.min(...ys) - .2, zm]], .1, {from: ['salt/brine-cooled'], note: 'Along the three pumps.'});
    thing('galleys', 'salt/brine-delivery/after-end', 'salt', 'cap', r3s([[xd, Math.min(...ys) - .2, zd]])[0], {from: ['salt/brine-delivery'], note: 'Blank flange.'});
    brine('salt/brine-delivery', [[xd, Math.min(...ys) - .2, zd], [xd, Math.max(...ys) + .2, zd]], .14, {from: ys.map((_, i) => `salt/brine-pump-out-${i + 1}`), note: 'Along the three pumps.'});
    const joints = {}; ys.forEach((y, i) => { const a = r3([mouth, y - .056, zm]), b = r3([mouth, y + .056, zm]); joints[`in${i + 1}`] = a; joints[`out${i + 1}`] = b;
      brine(`salt/brine-pump-in-${i + 1}`, [[xs, a[1], zm], a], .07, {from: ['salt/brine-suction'], to: ['galley/brine-pumps'], bend: .07}); brine(`salt/brine-pump-out-${i + 1}`, [b, [xd, b[1], zm], [xd, b[1], zd]], .07, {from: ['galley/brine-pumps'], bend: .07}); });
    thing('galleys', 'galley/brine-pumps', 'salt', 'pump', C.pumps[1], {joints, from: ys.map((_, i) => `salt/brine-pump-in-${i + 1}`), evidence: P8, note: 'Three in a row, on one suction and one delivery.'});
    thing('galleys', 'galley/chambers', 'salt', 'grids', f.path.at(-1), {joints: {flow: f.path.at(-1), return: b.path[0]}, from: ['salt/brine-flow'], evidence: 'Shipbuilder 1911: cold chambers on G and the orlop, cooled by brine', note: 'Pipe grids on walls and ceiling, circuits interlaced; not laid out one by one.'});
  }

  // --- steam, exhaust, water and oil of the auxiliary machines --------------------------
  auxiliaries({row, drop, run, thing, joint, near});

  // --- air ------------------------------------------------------------------------
  {
    const L = 'ventilation', V = net.raw(L), fan = id => 'air/fan/roof-' + id, roof = new Map([...V.roofFans.list, ...V.roofFans.noMotor].map(([id, kind, x, y]) => [id, {kind, x, y}]));
    const outlet = (id, e, k, what, why) => thing(L, id, 'air', what, e.path.at(k), {[k ? 'from' : 'needs']: k ? [e.id] : [], ...k ? {} : {from: ['open air']}, note: why});
    // Deck A has the shafts at the sides of the after ventilator .52 further forward
    // (x 56.05 to 57.06) than the decks below. They step back between the floor of A and B.
    // Their heads are the two trunks on the roof of the second-class entrance (st0249, st0331).
    // On C their space is x 55.35 to 56.27 (NARA 5722336), on D 55.55 to 56.51: straight on, the
    // .90 on 56.03 its plate stood .21 before the oak of the entrance on C. What both decks leave
    // is 55.55 to 56.27, and the pipes of the after baths on E reach to 55.555 before them: so all
    // three are .69 deep, straight up on 55.91, between the beams 82A and 80A, and go forward on B
    // behind its wall. A step under C would show in the saloon on D.
    { const e = row('air/duct/v-aft/side'), [, y, z] = e.path.at(-1), u = 56.55, x = 55.91; e.path = r3s([[u, y, 31.2], [u, y, 24.9], [x, y, 23.5], [x, y, z]]); e.mitre = true; delete e.bend; }
    { const e = row('air/duct/v-aft/mid'), top = e.path[0], [, y, z] = e.path.at(-1), x = 55.91; e.path = r3s([top, [top[0], y, 24.1], [x, y, 23.5], [x, y, z]]); e.size = [.69, 2.8]; e.mitre = true; }
    // Two shafts read again beside the girders, which no shaft cuts (board #2632). The columns of
    // the saloon stand in the plan of D at 3.13; the outer wall of the shafts at the corners of
    // the boiler casings came .01 into the girder over them: they stand .02 further in. The one
    // at the sides of the after ventilator is as broad as it can be between the middle shaft and
    // the girder at 3.14: 1.51, not 1.60. Both within what the plans can be read to.
    for (const n of ['v-3aft', 'v-3fore', 'v-2aft', 'v-1aft', 'v-1fore']) { const e = row('air/duct/' + n); e.path = e.path.map(([x, y, z]) => [x, y === 2.41 ? 2.39 : y, z]); }
    { const e = row('air/duct/v-aft/side'); e.path = e.path.map(([x, , z]) => [x, 2.25, z]); e.size = [.69, 1.51]; }
    // The branch along E aft goes through bulkheads N and O between two stiffeners (3.04 and
    // 3.79) and beside the pillars of the inner line: so it is .47 by .30, not .80 by .25. Its
    // size and place are inferred.
    { const e = row('air/duct/e-aft'); e.size = [.47, .3]; e.path = e.path.map(([x, y, z]) => [x, y > 3.4 ? 3.475 : y, z]); }
    // What a shaft is fed by: fans on the roof whose casing stands on its head, and a hood
    // over the shaft through which all of them blow. A duct is no fan, though its name may
    // hold the name of one (air/duct/roof-34-down).
    for (const e of rows(L)) if (e.path && (e.fans ?? list(e.from)).some(f => /^air\/(fan|cowl)\/(roof-|a-fans)/.test(f))) for (const s of e.mirror || /\/[ps]$/.test(e.id) ? [1, -1] : [1]) {
      const top = e.path[0], hood = `air/hood/${e.id.split('/').slice(2).join('-')}${e.mirror ? s > 0 ? '/p' : '/s' : ''}`, names = e.fans ?? list(e.from); e.fans = names;
      const at = [top[0], s * top[1], top[2]], mine = names.filter(f => !/roof-/.test(f) || (roof.get(f.replace(fan(''), ''))?.y ?? 0) * s >= 0 || names.length < 3), J = {out: at};
      const use = mine.length ? mine : names; for (const f of use) { const r = roof.get(f.replace(fan(''), '')), id = f + (/a-fans/.test(f) && e.mirror ? s > 0 ? '/p' : '/s' : '') + (r && e.mirror && r.y * s < 0 ? s > 0 ? '/p' : '/s' : ''), p = r ? [r.x, r.y, top[2]] : [at[0], at[1] + .6, at[2]]; thing(L, id, 'air', r ? 'fan' : 'fan', p, {from: ['open air'], joints: {out: p}, note: r ? `${r.kind}; place from the keyed roof plans. Its height is taken as the head of the shaft it blows into.` : 'Fan in the house over the after shaft. Kind and place inferred.', evidence: V.roofFans.evidence}); J[f.replace('air/fan/', '')] = p; row(id).hood = hood; }
      thing(L, hood, 'air', 'hood', at, {joints: J, from: use.map(f => { const r = roof.get(f.replace(fan(''), '')); return f + (/a-fans/.test(f) && e.mirror ? s > 0 ? '/p' : '/s' : '') + (r && e.mirror && r.y * s < 0 ? s > 0 ? '/p' : '/s' : ''); }), note: 'Trunk under the roof plating that gathers the fans on the head of the shaft. Its shape is not recorded.'});
      if (!e.mirror) e.from = [hood];
    }
    for (const e of rows(L)) if (e.path && e.mirror && e.fans) e.from = [`air/hood/${e.id.split('/').slice(2).join('-')}`];
    // Stokehold fans: air from the trunk between them.
    for (let n = 1; n <= 6; n++) { const f = row(`air/fan/stoke-${n}`), t = row(`air/duct/stoke-${n}/trunk`), end = t.path.at(-1), room = `air/room/fans-${n}`; thing(L, room, 'air', 'fan room', end, {joints: {trunk: end, p: [f.at[0], f.at[1], f.at[2]], s: [f.at[0], -f.at[1], f.at[2]]}, from: [t.id], evidence: 'Plate VI and Fig. 44: the trunk opens into the fan room on F and both fans draw from it'}); f.joints = {...f.joints, in: f.at}; f.from = [room]; t.to = []; if (t.path.length > 2) t.bend = 1.6; }
    const word = s => s.replace(/^air\/duct\//, '').replaceAll('/', '-');
    for (const e of [...rows(L)]) if (e.path) {
      const both = e.mirror ? [1, -1] : [1], open = t => list(e[t]).length === 1 && !/^(air\/|open air|sea|hand)/.test(list(e[t])[0]);
      if (open('to')) { e.room = list(e.to)[0]; } if (open('from')) { e.draws = list(e.from)[0]; }
      if (e.room) { e.to = []; for (const s of both) { const p = e.path.at(-1); thing(L, `air/outlet/${word(e.id)}${e.mirror ? s > 0 ? '/p' : '/s' : ''}`, 'air', 'outlet', [p[0], s * p[1], p[2]], {from: [e.id + (e.mirror ? s > 0 ? '/p' : '/s' : '')], note: `Opens into ${e.room}.`}); } }
      if (e.draws && !/range/.test(e.draws)) { const id = `air/inlet/${word(e.id)}`, p = e.path[0]; thing(L, id, 'air', 'inlet', p, {from: ['open air'], note: `Draws from ${e.draws}, which the fans fill with fresh air.`}); e.from = [id]; }
    }
    // V shafts end over the fan-room deck; the last branch takes the rest of the air there.
    // Not where the foot is closed (air/end/...).
    for (const e of rows(L)) if (e.path && /^air\/duct\/v-/.test(e.id) && !row('air/end/' + word(e.id))) for (const s of e.mirror ? [1, -1] : [1]) { const p = e.path.at(-1); thing(L, `air/outlet/${word(e.id)}${e.mirror ? s > 0 ? '/p' : '/s' : ''}`, 'air', 'outlet', [p[0], s * p[1], p[2]], {from: [e.id + (e.mirror ? s > 0 ? '/p' : '/s' : '')], note: 'Foot of the shaft: a grating into the passage of the lowest deck it serves.'}); }
    // The galley shaft into the fourth funnel, and the flue beside it, as funnels.mjs lays
    // them over the roofs and into the casing of the funnel.
    row('air/duct/funnel-4').path = [[84.8, 2.35], [84.4, 2.35], [83.3, 2.55], [80.6, 2.45], [79, 1.9]].map(([x, y]) => [x, y, 31.52]);
    // The flue turns down through the roof of the casing before the funnel (st0393, st0256)
    // and draws up inside it, out of sight.
    { const {x0, r, end: [x, y, z]} = FLUE; Object.assign(row('air/duct/smoking-flue'), {path: r3s([[x0, 0, 26.6], [x0, 0, z], [x, y, z], [x, y, z - 1.05]]), bend: [.4, r3([2 * r])[0]]}); }
    { const a = row('air/duct/la-galley'), d = row('air/duct/funnel-4'), p = a.path.at(-1), q = d.path[0]; delete a.to; thing(L, 'air/box/la-galley', 'air', 'box', p, {joints: {in: p, p: q, s: [q[0], -q[1], q[2]]}, from: [a.id], evidence: 'Book b142 and b146: a box of plate on the roof, with a duct to each side of the funnel', note: 'Head of the galley shaft.'}); d.from = ['air/box/la-galley']; }
    // Fires.
    { const e = row('air/duct/smoking-flue'); thing(L, 'air/fire/smoking-room', 'air', 'fireplace', e.path[0], {from: ['hand'], evidence: 'Shipbuilder 1911: a coal fire in the first class smoking room', note: 'Laid and lit by hand.'}); e.from = ['air/fire/smoking-room']; }
    // Branches along E start in their shaft, not at its wall.
    for (const [id, s] of [['e-port-3', 'v-3fore'], ['e-port-2', 'v-2fore'], ['e-port-1', 'v-1fore'], ['e-aft', 'v-aft/side']]) { const e = row('air/duct/' + id), p = near('air/duct/' + s, e.path[0]); if (len(p, e.path[0]) > .5) e.path = r3s([[e.path[0][0], p[1], e.path[0][2]], ...e.path]), e.path[0] = p, e.path[1] = r3([p[0], e.path[1][1], p[2]]), e.bend = .55; e.side = [1, 0, 0]; }
    // The chimney of the ranges leans with the funnel from its foot on, as funnels.mjs draws it.
    { const e = row('galley/flue/main'), i = e.path.findIndex(p => p[2] > 32); e.path = [...e.path.slice(0, i), [78.4, -.5, 32.5], [77.375, 0, 37.412], [75.455, 0, 48.902]]; }
    // The flat branches along E and D hang under the beams all the way: the sheer is a curve,
    // a straight from end to end cuts it.
    for (const [id, deck] of [['e-aft', 'D'], ['e-port-3', 'D']]) {
      const e = row('air/duct/' + id), h = e.size[1] / 2, B = steelUnder(deck).beams, foot = x => Math.min(...B.filter(b => Math.abs(b.x - x) < 1.6).map(b => b.foot)), low = x => foot(x) - h - .022, i = Math.min(e.path.length - 2, e.path.findIndex(p => p[1] === e.path.at(-1)[1])) /* from where it turns along the ship */, [a, b] = [e.path[i], e.path.at(-1)], n = Math.ceil(Math.abs(b[0] - a[0]) / 4);
      e.path = r3s([...e.path.slice(0, i).map(p => [p[0], p[1], low(a[0])]), ...Array.from({length: n + 1}, (_, k) => { const x = a[0] + (b[0] - a[0]) * k / n; return [x, a[1], low(x)]; })]); delete e.through;
    }
    // Every other fan and cowl of the keyed roof plans blows into the room under it: a
    // neck through the roof with a mouth in the ceiling. topside.mjs has them where the
    // photographs put them, so the necks start there.
    for (const f of FANS.filter(f => !has(fan(f.no))).concat([['31a', 3.23], ['31b', -3.23]].map(([no, y]) => ({no, x: 94.6, y, kind: 'cowl without fan'})), {no: '38', x: 167, y: 0, kind: 'Gibbs extractor'})) {
      const [x, y] = f.tank ?? [f.x, f.y], top = surface(x, y), motor = /^(3[18])/.test(f.no) ? 'cowl' : 'fan', id = motor === 'fan' ? fan(f.no) : 'air/cowl/roof-' + f.no, duct = 'air/duct/roof-' + f.no, src = {evidence: V.roofFans.evidence, note: `${f.kind}. Place from topside.mjs, by the photographs.`};
      const lay = (path, size, room, o) => { run(L, duct, 'air', 'duct', path, .3, {size, from: [id], framed: true /* the place of its fan is that of the photographs: a beam under it is cut */, bend: .45, evidence: V.roofFans.evidence, hold: {by: 'coaming of the roof', every: 3, dir: [1, 0, 0], reach: .6}, note: `Blows into ${room}. The fan stands over it; no source gives the neck.`, ...o}); thing(L, 'air/outlet/roof-' + f.no, 'air', 'outlet', path.at(-1), {from: [duct], note: `Mouth in ${room}.`}); };
      if (f.no === '32') { const u = 100.325, P = [[u, 5.75, top + .87], [u, 4.46, top + .87], [u, 2.83, top + .36]]; thing(L, id, 'air', 'fan', [x, y, top], {from: ['open air'], joints: {out: P[0]}, ...src}); lay(P, [1.25, .46], 'the skylight over the engines', {side: [1, 0, 0], bend: .35, evidence: 'P394, scaled: the long sloping casing; the keyed roof plans, sirocco ducted to the engine skylight'}); continue; }
      const rise = top - deckZ('boat', x), under = roomAt('A', x, y), foot = rise > .9 && rise < 2 || /^33/.test(f.no) ? top - .35 : under ? roomOf(under.id).floor(x) + roomOf(under.id).height : deckZ('boat', x) - .15;
      thing(L, id, 'air', motor, [f.x, f.y, top], {from: ['open air'], joints: {out: [x, y, top]} /* of a thermotank: under its tank */, ...src}); lay([[x, y, top], [x, y, foot]], .3, /^33/.test(f.no) ? 'the light and air trunk of the turbine room' : under ? under.name : 'the passage under it');
    }
    // The chimney of the ranges is in the list of the galleys (galley/flue/main), laid
    // later and round the beams. Here it stood a second time.
    drop('air/duct/galley-chimney');
  }

  baths();

  // --- heaters and drains of the private promenades and the café -------------------------
  // The cases stand in the photographs (H1731; st0216); that they were electric is reasoned from the
  // makers' number, which gives electric heaters to the rooms of the first class. The low
  // casing along the foot of the wall between them (board #2751, #2769) then holds their cable.
  { const E = 'electrical', D = .012, B = x => deckZ('B', x), EV = 'the cases; Shipbuilder 1911: electric heaters in the rooms of the first class; that these were electric is inferred', hold = {by: 'cleat', every: .45, dir: [0, 0, 1], reach: .3}; let last = null;
    const lead = (id, box, ev, path) => { const from_ = last ?? box; run(E, `el/heater/cable/${id}`, 'el', 'cable', path, D, {bend: .036, hold, from: [from_], to: [`el/heater/${id}`], evidence: `${ev}, for ${EV}`, note: 'Lead and return together.'}); thing(E, `el/heater/${id}`, 'el', 'heater', path.at(-1), {from: [`el/heater/cable/${id}`], evidence: `${ev}, for ${EV}`}); last = `el/heater/${id}`; };
    for (const [s, box] of [[1, 'el/box/B-H-G-p'], [-1, 'el/box/B-H-G-s']]) { const side = s > 0 ? 'p' : 's', ev = s > 0 ? 'H1731' : 'H1731 for the port side; starboard as its mirror', o = row(box).joints.out, y = s * 10.06, zf = x => B(x) + .229 + .06, top = o[2] + .43, a = [144.67, y, zf(144.67)], b = [150.2, y, zf(150.2)]; last = null;
      lead(`promenade-${side}-1`, box, ev, [o, [o[0] + .16, o[1], o[2]], [o[0] + .16, o[1], top], [o[0] + .16, y, top], [a[0], y, top], a]); lead(`promenade-${side}-2`, box, ev, [a, b]); }
    { const o = row('el/box/B-M-L-s').joints.out, y = -8.69, z = x => B(x) + .06; last = null; let p = null; for (const [n, x] of [[1, 74.3], [2, 78.45], [3, 81.8]]) { const q = [x, y, z(x)]; lead(`cafe-${n}`, 'el/box/B-M-L-s', 'st0216', p ? [p, q] : [o, [o[0], y, o[2]], [o[0], y, z(o[0])], q]); p = q; } }
    // The gutter along the side of the promenade runs aft to a hood over its drain, which
    // goes down through B and out over the water, as the scuppers of the open decks do.
    for (const s of [1, -1]) { const side = s > 0 ? 'p' : 's', id = `promenade-${side}`, W = 'plumbing-waste', ev = {evidence: s > 0 ? 'H1731, for the gutter and the hood; the pipe under it is inferred' : 'H1731 for the port side; starboard as its mirror'}, x = 146.73, a = r3([x, s * 13.475, B(x) + .16]), z = B(x) - .42, q = r3([x, s * (plating(x, z) + .03), z - .03]);
      thing(W, 'waste/drain/' + id, 'waste', 'drain', a, {from: ['open air'], ...ev, note: 'Foot of the gutter, under the hood.'}); thing(W, 'waste/outlet/' + id, 'waste', 'outlet', q, {from: ['waste/' + id], bore: .051, kind: 'flap at the side', ...ev});
      net.raw(W).runs.push({g: 'basin', sys: 'waste', what: 'branch', id: 'waste/' + id, from: ['waste/drain/' + id], to: 'waste/outlet/' + id, path: r3s([a, [a[0], a[1], z], q]), bend: .061, size: .061, bore: .051, fall: .02, ...ev, note: 'Way inferred.', laid: 'links'}); }
  }
  // The heater of cabin B 58 stands alone: its lead comes from the fuse box of the block.
  { const E = 'electrical', q = row('el/box/B-H-G-p').at, h = [140.5, 9.75, 22.62], up = q[2] + .35; run(E, 'el/heater/cable/b58', 'el', 'cable', [q, [q[0] + .1, q[1], q[2]], [q[0] + .1, q[1], up], [q[0] + .1, h[1], up], h.with(0, q[0] + .1)], .012, {bend: .072, from: ['el/box/B-H-G-p'], hold: CLEAT, evidence: 'Shipbuilder 1911: electric heaters in the suites and special staterooms', note: 'Behind the panels of the inner wall.'}); thing(E, 'el/heater/b58', 'el', 'heater', h.with(0, q[0] + .1), {from: ['el/heater/cable/b58'], part: 'first/b58-furniture-unseen'}); }
  // Two cases with level slats at the window wall of the boat deck hall, starboard (LoC 8468,
  // Olympic; board #2577). No pipe goes to them in the picture; the ship's rooms had electric
  // heaters, so each has its lead: down from the board in this wall, along under the beams of
  // the deck and up behind the case. Above the ceiling of A nothing of it is seen.
  { const E = 'electrical', B = 'el/box/boat-G-F-s', q = row(B).at;
    for (const [k, n, x, by] of [[0, 1, 163.275, 'middle of the case'], [1, 2, 159.6, 'its forward edge at 159.9; the breadth of the other']]) {
      const X = q[0] + .1 + k * .04, Y = -7.93 + k * .04, z = v => 28.05 + (v - 158) * .012, id = `el/heater/cable/boat-hall-${n}`, end = [x, Y, 28.62];
      run(E, id, 'el', 'cable', [q, [X, q[1], q[2]], [X, q[1], z(X)], [X, Y, z(X)], [x, Y, z(x)], end], .012, {bend: .03, from: [B], hold: CLEAT, evidence: 'LoC 8468, Olympic: the cases; Shipbuilder 1911: electric heaters', note: 'That the case is an electric heater, and the way of its lead, are inferred.'});
      thing(E, `el/heater/boat-hall-${n}`, 'el', 'heater', end, {from: [id], evidence: `LoC 8468, Olympic, x by ${by}`, note: 'Case .61 broad, .93 to .95 high. Its form is not drawn yet.'});
    } }

  // --- doors ----------------------------------------------------------------------
  for (const e of rows('openings')) { if (!e.path && !list(e.from).length) e.from = ['hand']; if (typeof e.size === 'object' && !Array.isArray(e.size) && e.size?.d) e.size = e.size.d; if (e.path && e.path[0][2] - e.path.at(-1)[2] > 0 && /-rod$/.test(e.id) && !e.part?.startsWith('hand-doors/') /* crew/tools/hand-doors.mjs says these */) { const z = e.path[0][2], pl = row(e.from[0] ?? ''); const D = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'orlop'].map(d => deckZ(d, e.path[0][0])).sort((a, b) => Math.abs(a - z) - Math.abs(b - z))[0]; if (Math.abs(D - z) < .05) { const up = Math.round((D + .02) * 1e3) / 1e3; e.path[0][2] = up; if (pl) { pl.at[2] = up; } } } }

  // --- coal: from each coaling door on F down its shoot to the bunker, ship/coaling.mjs --
  for (const q of SHOOTS) {
    const side = q.side > 0 ? 'port' : 'starboard', n = `${side}-${q.x.toFixed(1)}`, z = q.door.z, y = v => q.side * Math.min(q.face(v) + .39, plating(q.x, v) - .56), at = [q.x, y(z), z] /* the clear way: .76 between the inboard plate and the frames, narrower at the foot where the side falls in */, E = {evidence: q.evidence, status: q.status, part: `coal-shoots/${n}`}, low = deckZ(q.down.at(-1), q.x) - .02;
    thing('openings', 'coal/door/' + n, 'coal', 'coaling door', [q.x, q.side * plating(q.x, z), z], {from: ['hand'], joints: {in: at}, ...E});
    const mid = q.down.length > 1 ? q.down.map(d => deckZ(d, q.x)).map(v => [q.x, y(v), v]) : [[q.x, y(low), low]]; mid[mid.length - 1] = [q.x, y(low), low];
    run('openings', 'coal/shoot/' + n, 'coal', 'shoot', [at, ...mid], 0, {size: [.88, .74], side: [1, 0, 0], mitre: true, bend: 0, from: ['coal/door/' + n], to: ['bunker'], hold: {by: 'riveted to frames and deck', every: .11, dir: [0, q.side, 0], reach: DEPTH}, note: `Ends in the ${q.ends}.`, ...E});
  }

  // --- waste ------------------------------------------------------------------------
  // A basin drains what its taps give; a scupper what rain and sea put on the deck; a
  // floor drain what is washed down by hand.
  {
    const W = 'plumbing-waste', taps = rows('plumbing-fresh').filter(e => !e.path && /^fresh\/tap\//.test(e.id)), byId = new Map(taps.map(e => [e.id, e])), D = net.raw(W), runs = rows('plumbing-fresh').filter(e => e.path && /^(fresh\/cold|salt\/cold)\//.test(e.id));
    for (const t of D.things) {
      if (t.what === 'scupper') t.from = ['open air'];
      else if (t.what === 'trap') t.from = ['hand'];
      else if (t.what === 'tank' && !list(t.from).length) t.from = ['tank'];
      else if (t.what === 'fixture' || t.what === 'closet') {
        let tap = byId.get('fresh/tap/' + t.id);
        if (!tap) { const c = taps.filter(e => /^fresh\/tap\/galley\//.test(e.id)).map(e => ({e, d: len(e.at, t.at)})).sort((a, b) => a.d - b.d)[0]; if (c && c.d < 2.6 && /^\w\/\w-(restaurant|galley|butch|bak|pantry|veg|scour|potato|third|thaw|second-pantry)/.test(t.id)) { tap = c.e; t.note = `The same fitting as ${tap.id.slice(10)} of the galleys, which stands ${c.d.toFixed(1)} m off its place in the register.`; } }
        if (!tap) {
          // No tap was laid: a branch from the nearest cold pipe of the deck.
          const soil = t.what === 'closet', kind = soil ? 'salt' : 'fresh', a = [t.at[0], t.at[1], t.at[2] + (soil ? .45 : .8)]; let best = null;
          for (const e of runs) if (e.id.startsWith(kind) && !e.laid) { const p = near(e.id, a), d = Math.abs(p[0] - a[0]) + Math.abs(p[1] - a[1]) + .5 * Math.abs(p[2] - a[2]); if (p[2] > t.at[2] - 3.2 && p[2] < t.at[2] + 3 && (!best || d < best.d)) best = {d, p, e}; }
          const id = `${kind}/cold/to/${t.id}`; run('plumbing-fresh', id, kind, 'branch', [best.p, [a[0], best.p[1], best.p[2]], [a[0], a[1], best.p[2]], a], soil ? .034 : .027, {bore: soil ? .025 : .019, bend: .05, from: [best.e.id], evidence: 'The fixture stands on the plan; its supply is not drawn', note: 'Laid as the shortest square way from the nearest pipe; not tried against other pipes.'});
          thing('plumbing-fresh', 'fresh/tap/' + t.id, 'fresh', soil ? 'valve' : 'tap', a, {from: [id]}); tap = row('fresh/tap/' + t.id);
        }
        t.from = [tap.id]; t.joints = {drain: t.at, tap: tap.at};
      }
    }
    // The bath: water runs from the inlet through the bath to the valve in its floor, and
    // the bilge pump of the room below draws it out, for it lies under the load line.
    { const v = row('waste/pool-valve'), i = row('salt/cold/pool-inlet'), [x, y, z] = v.at, m = near('bilge/main', [x, -2.4, 1.92]);
      thing('plumbing-fresh', 'salt/cold/pool-bath', 'salt', 'bath', [x, y, z + .3], {joints: {in: i.at, out: v.at}, from: [i.id], evidence: 'Shipbuilder 1911: swimming bath on F', note: 'The swimming bath itself.'}); v.from = ['salt/cold/pool-bath'];
      run('plumbing-pumps', 'bilge/pool-drain', 'bilge', 'suction', [v.at, [x, y, 5.2], [x, -9.8, 5.2], [x, -9.8, m[2] + .3], [m[0], m[1], m[2] + .3], m], .109, {bore: .089, bend: .16, from: [v.id], to: ['bilge/main'], evidence: 'The bottom of the bath lies a metre below the load line, so it cannot run out by itself', note: 'To the main bilge line; pumped by the pump of the stokehold. Way inferred.'}); }
    // A drain that was given the very place of the pipe it enters gets its own, a hand's
    // breadth beside it.
    const at = new Map(D.things.map(t => [t.id, t])), main = new Map(D.runs.map(r => [r.id, r]));
    for (const r of D.runs) { const m = main.get(r.to), p = r.path[0], q = r.path.at(-1); if (!m || r.path.length > 2 || len(m.path[0], p) > .02) continue; const s = r3([p[0] + .16, p[1], p[2]]); r.path = r3s([s, [s[0], s[1], q[2] + .008], q]); r.bend = r.size?.d ?? r.size; const t = at.get(list(r.from)[0]); if (t) { t.at = s; if (t.joints?.drain) t.joints.drain = s; } }
    // Sumps with their pumps.
    for (const t of D.things) if (/^waste\/tank\//.test(t.id)) { const p = at.get(t.id.replace('/tank/', '/pump/')), into = D.runs.filter(r => r.to === t.id); t.joints = {...Object.fromEntries(into.map((r, i) => ['in' + i, r.path.at(-1)])), out: p.at}; t.from = into.map(r => r.id); }
    if (D.groups.overflow.fall === undefined) D.groups.overflow.fall = 'over the lip';
    for (const t of D.things) if (t.what === 'outlet') t.from = D.runs.filter(r => list(r.to).includes(t.id)).map(r => r.id);
  }
  for (const e of rows('plumbing-fresh')) if (e.part && !/^[a-z-]+\//.test(e.part)) { e.room = e.part; delete e.part; }
  { const {laid, none} = fanCables({names: net.names, rows, joint, run, before: net.before}); console.log(`${laid} fans on their board${none.length ? '; without: ' + none.join(' ') : ''}`); }
  // --- the taps that nothing drained
  { const {laid, none} = drains(net, {lists: net.names}); if (laid || none.length) console.log(`${laid} taps given a drain${none.length ? '; no way found for ' + none.join(' ') : ''}`); }
  // --- the openings in the side that the photographs show
  { const n = toSide(net); if (n) console.log(`${n} runs led to their openings in the side`); }
  // --- the doors K, L and M stand on the floors of the engine rooms
  // The list had them at the tank top still, where there is a sill of plate now (FLOORS and
  // SILLS in ship/plan.mjs, Plates VI to VIII): whoever asked it for the opening got the plate
  // under it. The magnet and the float keep their places about the door; the cables follow
  // in runs-hand.mjs.
  for (const w of plan.machinery.doors) if ('KLM'.includes(w.ref)) { const s = w.y + w.width / 2 + .45; Object.assign(row('door/' + w.ref), {at: r3([w.x, w.y, w.base]), size: [w.width, w.height], joints: {signal: r3([w.x, s, w.base + 2.3]), float: r3([w.x, s, w.base - .3])}}); }
  // --- round single members of the steel, by hand
  hand(net);
  steering(net); // to the joints of the steering gear: runs-steering.mjs
  groundTackle(net); // and to the engines of windlass, capstans and hawser winch: runs-ground-tackle.mjs
  // `part` is the part of the ship in which the thing is drawn, by its own name. What no
  // hand has drawn yet says so: `unbuilt`, and why, instead of the name of a part to come.
  const PARTS = {'machinery/telegraph': 'machinery-er-controls', 'cabins/boat/silent-room': 'cabins/boat/boat-silent'};
  const UNBUILT = [[/^bilge\/pump-\d$/, 'The pump rooms between the bunkers have no room of their own yet'], [/^bilge\/leather-hose$/, 'Not drawn in the tunnel'], [/^(signal\/(telemotor$|wheelhouse-phones|submarine|whistle-switch|wt-doors))/, 'Not drawn']];
  for (const l of ['bridge', 'bridge-doors', 'openings', 'plumbing-fresh', 'plumbing-pumps']) for (const e of rows(l)) {
    if (!e.part) continue; if (PARTS[e.part]) e.part = PARTS[e.part]; const m = /^boat\/([^/]+)\/[^/]+$/.exec(e.part); if (m) e.part = `cabins/boat/${m[1]}`;
    const u = UNBUILT.find(([re]) => re.test(e.id)); if (u) { delete e.part; e.unbuilt = u[1]; }
  }
}
