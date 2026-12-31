// Steam, exhaust, water and oil of the auxiliary machines in the two engine rooms. Called
// by runs-links.mjs, which hands on its helpers. The machines and the joints of the pumps
// stand in ship/auxplan.mjs; rooms/machinery-aux.mjs draws what is laid here.
//
// Known, The Shipbuilder 1911, p. 243, 254 and 255: "electric engines exhaust through an
// independent pipe to the surface heater, and all other auxiliaries exhaust into the
// contact-heater. For port use a large auxiliary condenser is fitted"; "the only auxiliaries
// exhausting into the main condensers are the steering engines"; the auxiliary steam comes
// from the boilers of room 1 or from two in rooms 2 and 4, by a pipe on either side. Plates
// VII and VIII give the machines. No source draws one of these pipes: their ways are
// inferred, laid clear of what stands there and of each other.
//
// One order for both sides: steam lies at z 6.5, exhaust over it at z 7.1. What goes to a
// machine comes down on it, what leaves it goes up, and no two of them cross at one height.
import {AUX, COOLERS, EVAPORATORS, OIL_TANK, auxOf, mouths} from '../../ship/auxplan.mjs';
import {plan} from '../../ship/plan.mjs';

const M = 'machinery', W = 'plumbing-pumps', P8 = 'The Shipbuilder 1911, Plate VIII, for the machine; p. 243, 254 and 255 for what it did; the pipe is inferred';
// To port the elevation has a gallery outboard of the engine and a flight at either end of it
// (guide gallery, z 6.89). Range and exhaust stand outboard of both: RANGE and Y.port, HIGH.
const STEAM = 6.5, OUT = 7.1, HIGH = 7.75, RANGE = 8.42 /* inboard of the ladder to the cold flat, as the exhaust is */, r3 = v => Math.round(v * 1e3) / 1e3;

export function auxiliaries({row, drop, run, thing, joint, near}) {
  const o = more => ({evidence: P8, ...more}), feeds = {port: [], stbd: []};
  const live = (id, from, path, size = .07, more) => run(M, id, 'steam', 'branch', path, size, o({bore: r3(size - .03), from: [from], ...more}));
  const spent = (id, from, to, path, size = .09, more) => { run(M, id, 'steam', 'branch', path, size, o({bore: r3(size - .025), from: [from], to: [to], ...more})); return id; };
  const water = (id, sys, path, size, more) => run(W, id, sys, more.what ?? 'branch', path, size, o({bore: r3(size - .035), ...more}));
  const caps = (list, id, sys, ends = [1, 1]) => { const p = row(id).path; ends.forEach((want, i) => { if (want) thing(list, `${id}/${i ? 'fore' : 'after'}-end`, sys, 'cap', i ? p.at(-1) : p[0], {from: [id], note: 'Blank flange.'}); }); };
  const HEAD = {port: 'steam/aux-exhaust-port', stbd: 'steam/aux-exhaust-stbd'}, Y = {port: 8.44, stbd: -9.423}, Z = {port: HIGH, stbd: OUT};
  const into = (n, id, from, path, size, more) => feeds[n].push(spent(id, from, HEAD[n], path, size, more));
  // Steam in and exhaust out of a machine that has a row of its own.
  const needs = (id, key, ...names) => { const e = row(id); if (!e) throw Error(`runs-aux: no ${id}`); e.needs = [key]; for (const [n, p] of names) joint(id, n, p); };

  // --- the pumps of AUX -------------------------------------------------------------
  { const p = row('fresh/drink/pump'), q = auxOf(p.id), m = mouths(p.id), to = row('fresh/drink/rise');
    Object.assign(p, {at: [q.x, q.y, r3(q.z + .6)], from: ['fresh/pump-in-drink'], joints: {in: m.in, out: m.out}, part: 'machinery-er-pumps', evidence: P8, note: `${q.label}. Its duty is inferred.`});
    to.path = [m.out, [95.33, m.out[1], m.out[2]], [95.33, m.out[1], 3.1], [95.33, -7.9, 3.1], [95.33, -7.9, 5.55], [95.9, -7.9, 5.55], ...to.path.slice(to.path.findIndex(v => v[2] > 12))]; delete to.through; }
  for (const [id, from, start] of [
    ['fresh/cold/rise', 'fresh/pump-delivery', [[96.8, -8.55, 3.1], [96.8, -8.55, 5.4], [96.8, -7.6, 5.4]]],
    ['salt/cold/rise', 'salt/pump-delivery', [[90.7, -9.85, 3.08], [90.7, -8.55, 3.08], [90.7, -8.55, 5.55], [92.2, -8.55, 5.55], [92.2, -7.3, 5.55]]],
    ['salt/fire/rise', 'salt/pump-delivery', [[87.2, -9.85, 3.08], [87.2, -8.4, 3.08], [87.2, -8.4, 5.8], [88.4, -8.4, 5.8], [88.4, -7.75, 5.8]]]]) {
    const e = row(id), i = e.path.findIndex(v => v[2] > 7); e.path = [...start, ...e.path.slice(i)]; e.from = [from]; delete e.through;
  }
  for (const id of ['steam/drink-pump']) if (row(id)) drop(id);

  // --- steam to starboard -------------------------------------------------------------
  live('steam/pumps-stbd', 'steam/aux-stbd', [near('steam/aux-stbd', [90, -8, 10.1]), [90, -8, 8.9], [90, -8.32, 8.9], [90, -8.32, STEAM], [90, -10.1, STEAM]], .14, {what: 'main', bend: .15, note: 'Down past the exhaust of the dynamos to the range of the pumps.'});
  live('steam/pumps-range-stbd', 'steam/pumps-stbd', [[82.9, -10.1, STEAM], [98.0, -10.1, STEAM]], .14, {note: 'Over the pumps in the wing.'}); caps(M, 'steam/pumps-range-stbd', 'steam');
  live('steam/pumps-port', 'steam/aux-range-port', [near('steam/aux-range-port', [98.9, 8.9, 8.5]), [98.9, 8.9, STEAM], [98.9, RANGE, STEAM]], .12, {bend: .15, note: 'Down before the gallery, to the forward end of the range.'});
  live('steam/pumps-range-port', 'steam/pumps-port', [[82.3, RANGE, STEAM], [99.2, RANGE, STEAM]], .12, {note: 'Inboard of the refrigerating engines and the ballast pumps.'}); caps(M, 'steam/pumps-range-port', 'steam');

  const name = id => ({'oil/pump': 'oil', 'fresh/pumps': 'fresh-1', 'fresh/pump-2': 'fresh-2', 'fresh/drink/pump': 'drink'})[id] ?? id.replace(/^\w+\//, '').replace(/-pump/, '');
  { const id = 'salt/cold-pump', m = mouths(id), q = auxOf(id);
    thing(W, id, 'salt', 'pump', [q.x, q.y, r3(q.z + .4)], o({from: ['salt/cold-in'], joints: {in: m.in, out: m.out}, part: 'machinery-er-pumps', note: `${q.label}. Its duty is inferred from its place between the two.`})); }
  for (const {id, x, y, label} of AUX) {
    if (x < 81.4) continue; // the turbine room, below
    const n = y > 0 ? 'port' : 'stbd', at = n === 'port' ? RANGE : -10.1, {steam: s, exhaust: e} = mouths(id), small = /^fresh/.test(id), key = `steam/pump-${name(id)}`, size = small ? .05 : .07;
    if (id === 'salt/cold-pump') { // under the flat
      live(key, 'steam/refrigerator-1', [[s[0], RANGE, STEAM], [s[0], RANGE, 5.75], [s[0], s[1], 5.75], s], size, {from: ['steam/pumps-range-port'], note: `${label}: under the flat.`});
      into(n, `${key}-exhaust`, id, [e, [e[0], e[1], 5.35], [e[0], 8.72, 5.35], [e[0], 8.72, HIGH], [e[0], Y.port, HIGH]], .06); // up outboard of the range
    } else {
      live(key, `steam/pumps-range-${n}`, [[s[0], at, STEAM], [s[0], s[1], STEAM], s], size, {note: `${label}.`});
      // The riser of an exhaust stands clear of the steam; close to the main it makes a bow.
      const off = Math.abs(e[1] - Y[n]), bow = off > .001 && off < .3;
      into(n, `${key}-exhaust`, id, off <= .001 ? [e, [e[0], e[1], OUT]] : bow ? [e, [e[0], e[1], 6.2], [e[0], -8.9, 6.2], [e[0], -8.9, OUT], [e[0], Y[n], OUT]] : [e, [e[0], e[1], Z[n]], [e[0], Y[n], Z[n]]], small ? .06 : .09);
    }
    needs(id, key, ['steam', s], ['exhaust', e]);
  }

  // --- exhaust of the feed and hotwell pumps ---------------------------------------------
  // A pair of upright pumps each. A bow joins the chests, as it does for their steam.
  for (const q of plan.machinery.drive.gear.filter(q => /feed pump|hotwell pump/.test(q.id))) {
    const s = Math.sign(q.y), n = s > 0 ? 'port' : 'stbd', tag = q.id.toLowerCase().replaceAll(' ', '-'), face = r3(q.y - s * .4524), yb = r3(face - s * .13), x = r3(q.x), z = 5.51, bow = `steam/exhaust-bow-${tag}`;
    run(M, bow, 'steam', 'branch', [[x - .27, face, z], [x - .27, yb, z], [x + .27, yb, z], [x + .27, face, z]], .07, o({bore: .045, bend: .07, from: [1, 2].map(i => `steam/cylinder-${tag}-${i}`)}));
    [1, 2].forEach(i => joint(`steam/cylinder-${tag}-${i}`, 'exhaust', [x + (i === 1 ? -.27 : .27), face, z]));
    const last = / 4$/.test(q.id); // over the feed suction, and down before it
    into(n, `steam/exhaust-${tag}`, bow, last && s > 0 ? [[x, yb, z], [x, yb, 7.92], [99.55, yb, 7.92], [99.55, 9.2, 7.92], [99.55, Y.port, HIGH]] : last ? [[x, yb, z], [x, yb, 7.9], [99.55, yb, 7.9], [99.55, yb, OUT], [99.55, Y[n], OUT]] : [[x, yb, z], [x, yb, Z[n]], ...(s > 0 && / 3$/.test(q.id) ? [[x, 9.3, HIGH], [99.74, Y.port, HIGH]] : [[x, Y[n], Z[n]]])], .09, {note: 'Up from the bow and over the range of steam.'});
  }

  // --- the auxiliary condenser with its two pumps, for port use -------------------------
  const C = 'steam/aux-condenser', CP = 'salt/aux-circ-pump', AP = 'fresh/aux-air-pump', PART = 'machinery-er-pumps', ALONG = 'Plate VIII draws the condenser, both pumps and the pipe between them; heights inferred';
  thing(M, C, 'steam', 'condenser', [90.766, -11.905, 4.429], o({from: ['steam/aux-condenser-in'], needs: ['salt/aux-circ-out'], joints: {in: [91.066, -11.905, 5.31], wa: [89.23, -11.905, 4.429], wb: [92.306, -11.905, 4.429], drain: [91.2, -11.905, 3.829]}, part: PART, note: 'Takes the exhaust of the auxiliaries when the main engines stand.'}));
  live('steam/aux-condenser-in', HEAD.stbd, [[91.066, Y.stbd, OUT], [91.066, -11.905, OUT], [91.066, -11.905, 5.31]], .2, {to: [C], bend: .28, bore: .165, note: 'Stop valve at the main: shut at sea, when the contact heater takes it.'});
  thing(M, CP, 'salt', 'pump', [89.4, -10.95, 4.0], o({from: ['salt/aux-circ-in'], needs: ['steam/aux-condenser-circ'], joints: {in: [88.64, -10.95, 3.6], out: [88.86, -10.95, 4.723], steam: [89.76, -10.95, 4.76], exhaust: [89.76, -10.826, 4.53]}, part: PART}));
  thing(M, AP, 'fresh', 'pump', [92.051, -10.908, 4.1], o({from: ['fresh/aux-condensate'], needs: ['steam/aux-condenser-air'], joints: {in: [91.62, -10.908, 3.82], out: [92.471, -10.908, 3.99], steam: [91.82, -10.908, 5.2], exhaust: [91.82, -10.758, 4.97]}, part: PART}));
  water('salt/aux-circ-in', 'salt', [[88.64, -10.95, 3.6], [88.35, -10.95, 3.6], [88.35, -10.95, 2.75], [88.35, -10.35, 2.75]].reverse(), .18, {from: ['salt/sea-er-line'], to: [CP], bend: .18});
  water('salt/aux-circ-out', 'salt', [[88.86, -10.95, 4.723], [88.86, -10.95, 5.2], [88.86, -11.905, 5.2], [88.86, -11.905, 4.429], [89.23, -11.905, 4.429]], .18, {from: [CP], to: [C], bend: .18, evidence: ALONG});
  water('salt/aux-condenser-out', 'salt', [[92.306, -11.905, 4.429], [92.62, -11.905, 4.429], [92.62, -11.905, 5.6], [92.62, -13.1, 5.6], [92.62, -13.1, 9.7], [92.62, -14.03, 9.7]], .18, {from: [C], to: ['sea'], outlet: 'discharge valve on the shell', bend: .18});
  run(W, 'fresh/aux-condensate', 'fresh', 'branch', [[91.2, -11.905, 3.829], [91.2, -11.905, 3.1], [91.2, -10.908, 3.1], [91.2, -10.908, 3.82], [91.62, -10.908, 3.82]], .12, o({bore: .09, from: [C], to: [AP]}));
  run(W, 'fresh/aux-air-out', 'fresh', 'branch', [[92.471, -10.908, 3.99], [93.694, -10.908, 3.99]], .1, o({bore: .07, from: [AP], to: ['fresh/hotwell-stbd'], note: 'Into the hotwell tank.'})); joint('fresh/hotwell-stbd', 'aux', [93.694, -10.908, 3.99]);
  live('steam/aux-condenser-circ', 'steam/pumps-range-stbd', [[89.76, -10.1, STEAM], [89.76, -10.95, STEAM], [89.76, -10.95, 4.76]], .06, {to: [CP]});
  live('steam/aux-condenser-air', 'steam/pumps-range-stbd', [[91.82, -10.1, STEAM], [91.82, -10.908, STEAM], [91.82, -10.908, 5.2]], .06, {to: [AP]});
  into('stbd', 'steam/aux-condenser-circ-exhaust', CP, [[89.76, -10.826, 4.53], [89.76, -10.6, 4.53], [90.02, -10.6, 4.53], [90.02, -10.6, OUT], [90.02, Y.stbd, OUT]], .07, {bend: .1});
  into('stbd', 'steam/aux-condenser-air-exhaust', AP, [[91.82, -10.758, 4.97], [91.82, -10.53, 4.97], [91.56, -10.53, 4.97], [91.56, -10.53, OUT], [91.56, Y.stbd, OUT]], .07, {bend: .1});

  // --- the refrigerating engines ------------------------------------------------------------
  // Two carbonic machines, each with two steam cylinders and a chest beside each. The sea
  // cools their condensers in the bed; their brine is laid in runs-links.mjs.
  plan.machinery.drive.gear.filter(q => /^Refrigerating/.test(q.id)).forEach((q, i) => {
    const id = `steam/refrigerator-${i + 1}`, xs = r3(q.x - 1.85), xe = r3(q.x - 1.65), ya = r3(q.y - .86), yb = r3(q.y + .86), z = 4.549;
    const cx = i ? 88.9 : 85.0, rx = i ? 90.1 : 84.0, side = r3(q.y + 1.02);
    thing(M, `${id}-engine`, 'steam', 'engine', [r3(q.x), r3(q.y), 4.3], o({from: [id], needs: [`salt/cold-${i + 1}`], joints: {steam: [xs, yb, z], steam2: [xs, ya, z], exhaust: [xe, yb, z], exhaust2: [xe, ya, z], cold: [cx, side, 3.65], warm: [rx, side, 3.65]}, part: 'machinery-er-auxiliaries', evidence: 'The Shipbuilder 1911, Plate VIII and Fig. 72: two duplex carbonic machines of J. and E. Hall', note: 'Carbonic acid stays within the bed and the casings on the flat.'}));
    live(id, 'steam/pumps-range-port', [[xs, RANGE, STEAM], [xs, RANGE, 5.65], [xs, yb, 5.65], [xs, yb, z]], .07, {to: [`${id}-engine`], note: 'Under the flat.'});
    live(`${id}-b`, id, [[xs, ya, 5.65], [xs, ya, z]], .06, {to: [`${id}-engine`]});
    into('port', `${id}-exhaust`, `${id}-engine`, [[xe, yb, z], [xe, yb, 5.3], [xe, 8.72, 5.3], [xe, 8.72, HIGH], [xe, Y.port, HIGH]], .09);
    spent(`${id}-exhaust-b`, `${id}-engine`, `${id}-exhaust`, [[xe, ya, z], [xe, ya, 5.3]], .06);
    water(`salt/cold-${i + 1}`, 'salt', [[cx, 11.6, 3.0], [cx, 11.6, 3.65], [cx, side, 3.65]], .09, {from: ['salt/cold-line'], to: [`${id}-engine`], bend: .11});
    water(`salt/warm-${i + 1}`, 'salt', [[rx, side, 3.65], [rx, 11.6, 3.65], [rx, 11.6, 4.7]], .09, {from: [`${id}-engine`], to: ['salt/warm-line'], bend: .11});
  });
  { const m = mouths('salt/cold-pump'), q = auxOf('salt/cold-pump'), x = 88.24;
    water('salt/cold-in', 'salt', [[x, 12.86, 2.75], [x, m.in[1], 2.75], [x, m.in[1], m.in[2]], m.in], .13, {from: ['sea'], to: [q.id], outlet: 'sea valve on the shell'});
    water('salt/cold-out', 'salt', [m.out, [86.55, m.out[1], m.out[2]], [86.55, m.out[1], 3.0], [86.55, 11.6, 3.0]], .13, {from: [q.id], to: ['salt/cold-line'], bend: .13});
    water('salt/cold-line', 'salt', [[84.7, 11.6, 3.0], [89.2, 11.6, 3.0]], .13, {from: ['salt/cold-out']}); caps(W, 'salt/cold-line', 'salt');
    water('salt/warm-line', 'salt', [[83.7, 11.6, 4.7], [90.4, 11.6, 4.7]], .13, {from: ['salt/warm-1', 'salt/warm-2']}); caps(W, 'salt/warm-line', 'salt');
    water('salt/warm-out', 'salt', [[86.411, 11.6, 4.7], [86.411, 13.64, 4.7]], .13, {from: ['salt/warm-line'], to: ['sea'], outlet: 'discharge valve on the shell'}); }
  // The three brine pumps on the flat.
  { const x = 90.824, c = plan.machinery.drive.cold.pumps.map(p => p[1]).sort((a, b) => b - a), z = 7.73, ids = [];
    live('steam/brine-pumps', 'steam/aux-port', [near('steam/aux-port', [x, 8, 10.1]), [x, 8, 8.95], [x, 8.28, 8.95], [x, 8.28, 8.2], [x, c[0], 8.2], [x, c[0], z]], .06, {to: ['galley/brine-pumps']}); joint('galley/brine-pumps', 'steam1', [x, c[0], z]);
    c.slice(1).forEach((y, i) => { live(`steam/brine-pumps-${i + 2}`, 'steam/brine-pumps', [[x, y, 8.2], [x, y, z]], .05, {to: ['galley/brine-pumps']}); joint('galley/brine-pumps', `steam${i + 2}`, [x, y, z]); });
    c.forEach((y, i) => { const f = r3(y - .091), b = r3(y - .26), id = `steam/brine-pumps-exhaust-${i + 1}`; joint('galley/brine-pumps', `exhaust${i + 1}`, [x, f, 7.5]); ids.push(spent(id, 'galley/brine-pumps', 'steam/brine-pumps-exhaust', [[x, f, 7.5], [x, b, 7.5], [91.25, b, 7.5], [91.25, b, 7.9]], .05)); });
    row('galley/brine-pumps').needs = ['steam/brine-pumps'];
    into('port', 'steam/brine-pumps-exhaust', ids[0], [[91.25, r3(c[0] + .1), 7.9], [91.25, 9.2, 7.9], [91.25, Y.port, HIGH]], .08, {from: ids}); caps(M, 'steam/brine-pumps-exhaust', 'steam', [1, 0]); }

  // --- the turbine room ----------------------------------------------------------------------
  for (const [s, n] of [[1, 'port'], [-1, 'stbd']]) {
    const [inner, outer] = s > 0 ? ['oil/pump', 'salt/oil-water-pump'] : ['salt/hot-salt-pump', 'bilge/turbine-pump'], a = mouths(inner), b = mouths(outer), ka = `steam/pump-${name(inner)}`, kb = `steam/pump-${name(outer)}`, Yo = Math.abs(Y[n]) > 9 ? Y[n] : 9.45;
    live(ka, `steam/aux-circ-b-${n}`, [[78.9, 8 * s, 8.1], [a.steam[0], 8 * s, 8.1], [a.steam[0], 8 * s, 5.9], [a.steam[0], a.steam[1], 5.9], a.steam], .07, {to: [inner]});
    live(kb, ka, [[b.steam[0], 8 * s, 6.5], [b.steam[0], b.steam[1], 6.5], b.steam], .07, {to: [outer]});
    into(n, `${kb}-exhaust`, outer, [b.exhaust, [b.exhaust[0], b.exhaust[1], OUT], [b.exhaust[0], Yo, OUT]], .09);
    spent(`${ka}-exhaust`, inner, `${kb}-exhaust`, [a.exhaust, [a.exhaust[0], a.exhaust[1], 6.0], [a.exhaust[0], b.exhaust[1], 6.0]], .07);
    for (const [k, p] of [[inner, ka], [outer, kb]]) if (row(k)) needs(k, p, ['steam', mouths(k).steam], ['exhaust', mouths(k).exhaust]);
    // The engines of the circulating pumps: out of the side of the chest that lies inboard.
    for (const k of ['a', 'b']) { const e = row(`salt/circ-pump-${n}-${k}`), [x, y] = e.joints.steam, f = r3(y - s * .2), id = `steam/circ-exhaust-${k}-${n}`; joint(e.id, 'exhaust', [x, f, 4.1]); into(n, id, e.id, [[x, f, 4.1], [x, Yo, 4.1], [x, Yo, OUT]], .1, {bend: .15}); }
    // The two air pumps of a condenser: one pipe between their cylinders, under their steam.
    const S = row(`steam/airpump-steam-${n}`).path, y = S[0][1], z = 3.98, pair = `steam/airpump-exhaust-${n}`;
    [1, 2].forEach(i => joint(`fresh/airpump-${n}-${i}`, 'exhaust', [S[i - 1][0], y, z]));
    run(M, pair, 'steam', 'branch', [[S[0][0], y, z], [S[1][0], y, z]], .09, o({bore: .065, from: [1, 2].map(i => `fresh/airpump-${n}-${i}`)}));
    into(n, `steam/airpump-exhaust-out-${n}`, pair, [[70, y, z], [70, 5.3 * s, z], [67.35, 5.3 * s, z], [67.35, 5.3 * s, OUT], [67.35, Yo, OUT]], .09, {note: 'Aft under the condenser and up at its after end.'});
  }

  // --- the evaporators, starboard side aft ----------------------------------------------------
  { const E = mouths('salt/evaporator-pump'), q = auxOf('salt/evaporator-pump'), id = q.id, src = 'The Shipbuilder 1911, p. 254: "An independent duplex steam feed pump supplies the evaporators with feed water"; Plate VIII for the evaporators';
    const [A, B] = EVAPORATORS, inA = [65.82, r3(A[1] - .44), 2.95], inB = [65.82, r3(B[1] + .44), 2.95], EP = 'machinery-tr-pumps';
    thing(W, id, 'salt', 'pump', [q.x, q.y, r3(q.z + .4)], {from: ['salt/evaporator-in'], needs: ['steam/evaporator-pump'], joints: {in: E.in, out: E.out, steam: E.steam, exhaust: E.exhaust}, part: EP, evidence: src, note: 'Not on the plate; its place is the free one between the two. Inferred.'});
    water('salt/evaporator-in', 'salt', [[69.5, -10.184, 2.0], [69.5, -9.95, 2.0], [66.35, -9.95, 2.0], [66.35, E.in[1], 2.0], [66.35, E.in[1], E.in[2]], E.in], .08, {from: ['salt/circ-in-stbd-a'], to: [id], bend: .1, evidence: src, note: 'From the sea chest of the after circulating pump.'});
    [[A, inA, 'a'], [B, inB, 'b']].forEach(([v, p, k]) => { const door = [66.41, v[1], 3.31], top = [65.82, v[1], 5.045];
      thing(W, `fresh/evaporator-${k}`, 'fresh', 'evaporator', [v[0], v[1], 3.6], {from: [`salt/evaporator-feed-${k}`], needs: [`steam/evaporator-${k}`], joints: {in: p, steam: door, out: top}, part: EP, evidence: 'The Shipbuilder 1911, Plate VIII and Fig. 68', note: 'Makes up the loss of the boilers.'}); });
    water('salt/evaporator-feed-a', 'salt', [E.out, [65.25, E.out[1], E.out[2]], [65.25, E.out[1], 2.95], [65.25, r3((inA[1] + E.out[1]) / 2), 2.95], [65.82, r3((inA[1] + E.out[1]) / 2), 2.95], inA], .05, {from: [id], to: ['fresh/evaporator-a'], bend: .06, evidence: src});
    water('salt/evaporator-feed-b', 'salt', [[65.25, r3(E.out[1]), 2.8], [65.25, r3((inB[1] + E.out[1]) / 2), 2.8], [65.82, r3((inB[1] + E.out[1]) / 2), 2.8], [65.82, inB[1], 2.8]], .05, {from: ['salt/evaporator-feed-a'], to: ['fresh/evaporator-b'], bend: .06, evidence: src}); joint('fresh/evaporator-b', 'in', [65.82, inB[1], 2.8]);
    // Heating steam to the coils behind each door, and to the pump.
    live('steam/evaporators', 'steam/aux-circ-a-stbd', [near('steam/aux-circ-a-stbd', [66.6, -8, 8.2]), [66.6, -7.45, 8.2], [66.6, -7.45, 4.0], [66.6, -7.45, 3.31]], .07, {evidence: src});
    live('steam/evaporator-a', 'steam/evaporators', [[66.6, -7.45, 3.31], [66.6, A[1], 3.31], [66.41, A[1], 3.31]], .05, {to: ['fresh/evaporator-a'], bend: .06, evidence: src});
    live('steam/evaporator-b', 'steam/evaporators', [[66.6, -7.45, 3.6], [66.6, B[1], 3.6], [66.6, B[1], 3.31], [66.41, B[1], 3.31]], .05, {to: ['fresh/evaporator-b'], bend: .06, evidence: src});
    live('steam/evaporator-pump', 'steam/evaporators', [[66.6, -7.45, 4.5], [E.steam[0], -7.45, 4.5], [E.steam[0], E.steam[1], 4.5], E.steam], .05, {to: [id], bend: .06, evidence: src});
    into('stbd', 'steam/evaporator-pump-exhaust', id, [E.exhaust, [E.exhaust[0], E.exhaust[1], OUT], [E.exhaust[0], Y.stbd, OUT]], .06, {evidence: src});
    // Their vapour goes into the main condenser.
    joint('steam/condenser-stbd', 'vapour', [67.718, -7.62, 5.45]);
    run(M, 'steam/evaporator-vapour', 'steam', 'main', [[65.82, B[1], 5.45], [65.82, A[1], 5.45]], .16, o({bore: .13, from: ['steam/evaporator-vapour-a', 'steam/evaporator-vapour-b'], evidence: src})); // ends below
    for (const [v, k] of [[A, 'a'], [B, 'b']]) run(M, `steam/evaporator-vapour-${k}`, 'steam', 'branch', [[65.82, v[1], 5.045], [65.82, v[1], 5.45]], .14, o({bore: .11, from: [`fresh/evaporator-${k}`], evidence: src}));
    { const e = row('steam/evaporator-vapour'); e.path = [[65.82, B[1] - .25, 5.45], [65.82, A[1] + .25, 5.45]]; caps(M, e.id, 'steam'); }
    run(M, 'steam/evaporator-vapour-out', 'steam', 'main', [[65.82, -7.62, 5.45], [67.718, -7.62, 5.45]], .16, o({bore: .13, from: ['steam/evaporator-vapour'], to: ['steam/condenser-stbd'], evidence: src, note: 'Into the after end of the starboard condenser.'})); }

  // --- oil of the bearings, and the water that cools it ------------------------------------------
  { const src = 'The Shipbuilder 1911, p. 243: "the forced lubrication pumps with two oil coolers, and a pump for circulating water through them"; their pipes inferred', m = mouths('oil/pump'), wp = mouths('salt/oil-water-pump'), Q = auxOf('oil/pump'), V = auxOf('salt/oil-water-pump');
    const PARTS = 'machinery-tr-pumps', [c1, c2] = COOLERS, T = OIL_TANK, ends = c => [[c.x - c.half, c.y, c.z], [c.x + c.half, c.y, c.z]], tops = c => [[r3(c.x - .4), c.y, r3(c.z + c.r)], [r3(c.x + .4), c.y, r3(c.z + c.r)]];
    const oil = (id, path, size, more) => run(W, id, 'oil', more.what ?? 'branch', path, size, {bore: r3(size - .012), evidence: src, ...more});
    const [a1, f1] = ends(c1), [a2, f2] = ends(c2), [ta1, tf1] = tops(c1), [ta2, tf2] = tops(c2);
    thing(W, 'salt/oil-water-pump', 'salt', 'pump', [V.x, V.y, r3(V.z + .5)], {from: ['salt/oil-water-in'], joints: {in: wp.in, out: wp.out}, part: PARTS, evidence: src, note: `${V.label}. Which of the four pumps of Plate VIII it was is inferred.`});
    thing(W, 'oil/pump', 'oil', 'pump', [Q.x, Q.y, r3(Q.z + .5)], {from: ['oil/suction'], joints: {in: m.in, out: m.out}, part: PARTS, evidence: src, note: `${Q.label}. Which of the four pumps of Plate VIII it was is inferred.`});
    // Two shells side by side. Water through both from end to end, oil in and out on top.
    thing(W, 'oil/cooler-1', 'oil', 'cooler', [c1.x, c1.y, c1.z], {from: ['oil/delivery'], needs: ['salt/oil-water-between'], joints: {in: tf1, out: ta1, wa: a1, wb: f1}, part: PARTS, evidence: src, note: 'Place and size inferred.'});
    thing(W, 'oil/cooler-2', 'oil', 'cooler', [c2.x, c2.y, c2.z], {from: ['oil/between'], needs: ['salt/oil-water-out'], joints: {in: ta2, out: tf2, wa: a2, wb: f2}, part: PARTS, evidence: src, note: 'Place and size inferred.'});
    water('salt/oil-water-in', 'salt', [[78.86, 10.428, 2.4], [78.86, 9.4, 2.4], [78.2, 9.4, 2.4], [78.2, wp.in[1], 2.4], [78.2, wp.in[1], wp.in[2]], wp.in], .12, {from: ['salt/circ-in-port-b'], to: ['salt/oil-water-pump'], bend: .13, evidence: src, note: 'From the sea chest of the forward circulating pump, under the plates.'});
    water('salt/oil-water-out', 'salt', [wp.out, [76.15, wp.out[1], wp.out[2]], [76.15, c2.y, wp.out[2]], [f2[0], c2.y, c2.z]], .11, {from: ['salt/oil-water-pump'], to: ['oil/cooler-2'], bend: .12, evidence: src});
    water('salt/oil-water-between', 'salt', [a2, [74.05, c2.y, c2.z], [74.05, c1.y, c1.z], a1], .11, {from: ['oil/cooler-2'], to: ['oil/cooler-1'], bend: .12, evidence: src});
    water('salt/oil-water-home', 'salt', [f1, [76.05, c1.y, c1.z], [76.05, 6.5, c1.z], [76.05, 6.5, 9.2248], near('salt/circ-out-port', [76.05, 8.55, 9.2248])], .11, {from: ['oil/cooler-1'], to: ['salt/circ-out-port'], bend: .12, evidence: src, note: 'Overboard with the water of the condenser.'});
    oil('oil/delivery', [m.out, [76.45, m.out[1], m.out[2]], [76.45, m.out[1], 3.85], [tf1[0], m.out[1], 3.85], tf1], .08, {from: ['oil/pump'], to: ['oil/cooler-1'], bend: .1});
    oil('oil/between', [ta1, [ta1[0], c1.y, 3.85], [ta1[0], c2.y, 3.85], ta2], .08, {from: ['oil/cooler-1'], to: ['oil/cooler-2'], bend: .1});
    const X = tf2[0], BOW = {y: 6.1455, z: 4.498};
    oil('oil/supply', [tf2, [X, c2.y, 5.0], [X, 3.0, 5.0], [X, 3.0, 2.5], [X, 1.25, 2.5], [X, 1.25, 2.25]], .07, {what: 'main', from: ['oil/cooler-2'], bend: .1, note: 'Over the thrust block and down through the plates at the foot of the turbine.'});
    oil('oil/bearings', [[66.7, .715, 3.2], [66.7, 1.25, 3.2], [66.7, 1.25, 2.25], [76.2, 1.25, 2.25], [76.2, -1.25, 2.25], [77.1, -1.25, 2.25], [77.1, -1.25, 3.2], [77.1, -.715, 3.2]] /* to starboard at the fore end: the ladder of the gallery stands to port */, .05, {from: ['oil/supply'], to: ['oil/bearing-aft', 'oil/bearing-fwd'], note: 'To the bearings of the low-pressure turbine at both ends.'});
    oil('oil/to-thrust-port', [[X, BOW.y, 5.0], [X, BOW.y, BOW.z]], .04, {from: ['oil/supply'], to: ['oil/thrust-port']});
    oil('oil/to-thrust-stbd', [[74.9, 1.25, 2.25], [74.9, -6.78, 2.25], [74.9, -6.78, 5.0], [74.9, -BOW.y - .0068, 5.0], [74.9, -BOW.y - .0068, BOW.z]], .04, {from: ['oil/bearings'], to: ['oil/thrust-stbd'], note: 'Across under the plates.'});
    for (const [n, x, z] of [['fwd', 77.1, 3.2], ['aft', 66.7, 3.2]]) thing(W, `oil/bearing-${n}`, 'oil', 'bearing', [x, n === 'fwd' ? -.715 : .715, z], {from: ['oil/bearings'], joints: {in: [x, n === 'fwd' ? -.715 : .715, z], out: n === 'fwd' ? [77.5, -.715, 2.98] : [66.45, .715, 2.98]}, part: 'machinery-turbine', evidence: src});
    for (const [n, s, x] of [['port', 1, X], ['stbd', -1, 74.9]]) thing(W, `oil/thrust-${n}`, 'oil', 'bearing', [x, s > 0 ? BOW.y : -BOW.y - .0068, BOW.z], {from: [`oil/to-thrust-${n}`], joints: {in: [x, s > 0 ? BOW.y : -BOW.y - .0068, BOW.z], out: [75.9, 4.391 * s, 2.3]}, part: `machinery-thrust-${n === 'stbd' ? 'starboard' : n}`, evidence: src, note: 'The pipe along the block feeds the collars.'});
    const home = (id, from, path) => oil(id, path, .06, {from: [from], to: ['oil/tank'], bend: .08, fall: .005, note: 'Falls back to the tank.'});
    home('oil/drain-fwd', 'oil/bearing-fwd', [[77.5, -.715, 2.98], [77.5, -.95, 2.97], [77.5, -.95, 2.10], [77.5, 1.9, 2.07], [T.x[1], 1.9, 2.06]]);
    home('oil/drain-aft', 'oil/bearing-aft', [[66.45, .715, 2.98], [66.45, .95, 2.97], [66.45, .95, 2.04], [66.45, 1.9, 2.03], [T.x[0], 1.9, 1.96]]);
    home('oil/drain-thrust-port', 'oil/thrust-port', [[75.9, 4.391, 2.3], [75.9, 2.9, 2.26], [75.9, 2.9, 2.02], [75.9, T.y[1], 2.0]]);
    home('oil/drain-thrust-stbd', 'oil/thrust-stbd', [[75.9, -4.391, 2.3], [75.9, .9, 2.06], [75.9, T.y[0], 2.05]]);
    thing(W, 'oil/tank', 'oil', 'tank', [75.7, 2.1, 1.9], {from: ['tank', 'oil/drain-fwd', 'oil/drain-aft', 'oil/drain-thrust-port', 'oil/drain-thrust-stbd'], joints: {a: [T.x[1], 1.9, 2.06], b: [T.x[0], 1.9, 1.96], c: [75.9, T.y[1], 2.0], d: [75.9, T.y[0], 2.05], out: [T.x[1], 2.6, 1.75]}, part: PARTS, evidence: src, note: 'Drain tank under the plates. Place and size inferred.'});
    oil('oil/suction', [[T.x[1], 2.6, 1.75], [78.4, 2.6, 1.75], [78.9, 2.6, 2.25], [80.93, 2.6, 2.25], [80.93, 6.53, 2.25], [78.25, 6.53, 2.25], [78.25, m.in[1], 2.25], /* over the tank top, which rises to 1.85 there, and on the foot of the bed, between its casting (to 80.87) and the stiffeners of L (from 80.99) */ [78.25, m.in[1], m.in[2]], m.in], .09, {from: ['oil/tank'], to: ['oil/pump'], bend: .11, note: 'Round the fore end of the thrust block, whose bed is solid.'});
    for (const k of ['oil/pump', 'salt/oil-water-pump']) needs(k, `steam/pump-${name(k)}`, ['steam', mouths(k).steam], ['exhaust', mouths(k).exhaust]); }

  // --- hot salt water, from its pump to its tank --------------------------------------------------
  { const m = mouths('salt/hot-salt-pump'), end = [101.5, -4.07, 25.271];
    joint('salt/hot/tank', 'fill', end);
    run('plumbing-fresh', 'salt/hot/rise', 'salt', 'riser', [m.out, [78.25, m.out[1], m.out[2]], [78.25, m.out[1], 9.65], [100.2, m.out[1], 9.65], [100.2, m.out[1], 12.0], [101.5, m.out[1], 12.0], [101.5, -2.97, 12.0], [101.5, -2.97, 25.271], end], .11, {bore: .076, bend: .129, hot: true, from: ['salt/hot-salt-pump'], to: ['salt/hot/tank'], evidence: 'British report: a hot salt-water pump in the turbine room; the tank on the boat deck, NARA 5722336 and Plate III', note: 'Its way is inferred: along the engine room under G and up the casing beside the cold salt water.'}); }

  // --- the collecting mains, and the way to the contact heater --------------------------------------
  run(M, HEAD.stbd, 'steam', 'main', [[65.4, Y.stbd, OUT], [100, Y.stbd, OUT]], .22, o({bore: .18, from: feeds.stbd, note: 'All auxiliaries of this side.'})); caps(M, HEAD.stbd, 'steam');
  run(M, HEAD.port, 'steam', 'main', [[67.05, 9.45, OUT], [79.9, 9.45, OUT], [80.5, 8.66, HIGH], [81.8, 8.66, HIGH] /* through L between the stiffeners at 8.30 and 9.06 */, [82.5, Y.port, HIGH],[100.1, Y.port, HIGH], [100.1, 7.3, HIGH], [100.1, 7.3, 11.3], [102.1, 7.3, 11.3], [102.1, .7, 11.3], [101.38, .3, 11.9], [101.38, -1.5, 11.9]], .22, o({bore: .18, from: feeds.port, to: ['steam/heater-exhaust'], note: 'All auxiliaries of this side; across along K, over the main steam pipe and before the stop valve, to the pipe of the contact heater.'})); caps(M, HEAD.port, 'steam', [1, 0]);
  { const e = row('steam/heater-exhaust'); e.from = [HEAD.stbd]; e.path = [[99.2, Y.stbd, OUT], [99.2, -7.25, OUT], [99.2, -7.25, 11.3], [102.1, -7.25, 11.3], [102.1, -1.9, 11.3], [101.38, -1.5, 11.3], [101.38, -1.5, 18.5], [101.38, -.83, 18.5]]; e.evidence = 'The Shipbuilder 1911: "all other auxiliaries exhaust into the contact-heater"; Plate VIII for the heater'; e.note = 'Up the engine casing beside the feed. Way inferred.'; delete e.through; delete e.seen; }
}
