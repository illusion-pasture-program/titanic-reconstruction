// The auxiliary pumps of the two engine rooms: what each was, where it stood, which way
// it looks and where its pipes meet it. rooms/machinery-aux.mjs draws them and their
// pipes, crew/tools/runs-aux.mjs lays the runs.
//
// The Shipbuilder 1911, Plate VIII, read again at full size (REFERENCE_PNGS, 7861 by
// 5600). Every one of them is a duplex pump: two cylinders side by side along the ship and,
// on one side of them, a chest 1.1 long with a flange at EACH END. The plate says only
// "AUXILIARY PUMPS". So the pipes come along the ship to the chest, water in at one end
// and out at the other. Which end was which is not shown: inferred.
//
// What they were for: The Shipbuilder 1911, p. 243: "In the wings are placed the main feed
// and hotwell, bilge, sanitary, ballast, and fresh water pumps, the auxiliary condenser";
// in the turbine room "the forced lubrication pumps with two oil coolers, and a pump for
// circulating water through them, besides several pumps for bilge and other purposes". The
// British report, description of the ship: two ballast and two bilge pumps here, a bilge
// pump and a hot salt-water pump with an emergency suction from the bilge main. Which of
// them was which is inferred for all.
//
// `f`: the chest lies on this side of the cylinders, 1 to port. `k`, `kz`: its size against
// the object props/duplex-pump. `in`: the end at which the water comes, 1 forward.
// `rate`: double strokes a minute; `duty`: when it works (pump-gear.mjs), at sea by day and night
// unless it says otherwise. Both are inferred. Those that stand by are the second fire pump, the
// second bilge pump and the two ballast pumps; the last three were wanted that night.
const ER = 3.429, TR = 2.819, AFT = 2.362;
export const AUX = [
  // Reciprocating engine room, starboard. The two outer ones look at the two inner ones.
  {id: 'bilge/bilge-1', sys: 'bilge', label: 'Bilge pump 1', x: 83.221, y: -9.263, z: ER, f: -1, in: 1, rate: 17},
  {id: 'bilge/bilge-2', sys: 'bilge', label: 'Bilge pump 2', x: 85.961, y: -9.263 /* read -9.251: in one line with the other */, z: ER, f: -1, in: 1, rate: 24, duty: 'flood'},
  {id: 'salt/fire-pump-2', sys: 'salt', label: 'Fire and wash-deck pump, stand-by', x: 83.164, y: -11.439, z: ER, f: 1, in: 1, rate: 22, duty: 'idle'},
  {id: 'salt/sanitary-pump-2', sys: 'salt', label: 'Sanitary pump, stand-by', x: 86.011, y: -11.426, z: ER, f: 1, in: 1, rate: 20 /* it shares the water of 2,200 people with the other, day and night */},
  {id: 'salt/fire-pump', sys: 'salt', label: 'Fire and wash-deck pump', x: 88.405, y: -8.793, z: ER, f: -1, in: 1, rate: 18},
  {id: 'salt/sanitary-pump', sys: 'salt', label: 'Sanitary pump', x: 92.052, y: -9.224, z: ER, f: -1, in: 1, rate: 23},
  // Three small ones; The Shipbuilder p. 255: three Weir fresh-water pumps, 5,100 gallons an hour.
  {id: 'fresh/drink/pump', sys: 'fresh', label: 'Fresh-water pump, drinking water', x: 95.7, y: -9.1, z: ER, f: -1, in: 1, k: .42, kz: .6, rate: 26},
  {id: 'fresh/pumps', sys: 'fresh', label: 'Fresh-water pump 1', x: 96.7, y: -9.1, z: ER, f: -1, in: 1, k: .42, kz: .6, rate: 30},
  {id: 'fresh/pump-2', sys: 'fresh', label: 'Fresh-water pump 2', x: 97.6, y: -9.1, z: ER, f: -1, in: 1, k: .42, kz: .6, rate: 28},
  // To port, and the small one under the brine flat, outboard of the refrigerating engines.
  {id: 'bilge/ballast-1', sys: 'bilge', label: 'Ballast pump 1', x: 93.378, y: 9.077, z: ER, f: 1, in: -1, rate: 25, duty: 'flood'},
  {id: 'bilge/ballast-2', sys: 'bilge', label: 'Ballast pump 2', x: 97.643, y: 9.096, z: ER, f: 1, in: -1, rate: 23, duty: 'flood'},
  {id: 'salt/cold-pump', sys: 'salt', label: 'Circulating pump of the refrigerating engines', x: 87.26, y: 12.35, z: ER, f: -1, in: 1, k: .62, kz: .65, rate: 27},
  // Turbine room, two on a side.
  {id: 'salt/oil-water-pump', sys: 'salt', label: 'Circulating pump of the oil coolers', x: 77.4, y: 8.70, z: TR, f: -1, in: 1, k: .9, kz: .85, rate: 19},
  {id: 'oil/pump', sys: 'oil', label: 'Forced lubrication pump', x: 77.4, y: 6.90, z: TR, f: 1, in: 1, k: .9, kz: .85, rate: 24},
  {id: 'salt/hot-salt-pump', sys: 'salt', label: 'Hot salt-water pump', x: 77.4, y: -6.73, z: TR, f: -1, in: -1, k: .9, kz: .85, rate: 16},
  {id: 'bilge/turbine-pump', sys: 'bilge', label: 'Bilge pump of the turbine room', x: 77.4, y: -8.53, z: TR, f: 1, in: 1, k: .9, kz: .85, rate: 15},
  // The Shipbuilder p. 254: "An independent duplex steam feed pump supplies the evaporators
  // with feed water". Not on the plate; it stands in the only free place beside them.
  {id: 'salt/evaporator-pump', sys: 'salt', label: 'Feed pump of the evaporators', x: 65.75, y: -7.62, z: AFT, f: -1, in: 1, k: .5, kz: .55, rate: 14},
];
// The kind, in its own metres: x towards the chest.
export const FORM = {chest: .26, half: .595, flange: .45, steam: [.16, .13, 2.46]};
const r3 = p => p.map(v => Math.round(v * 1e3) / 1e3);
export const auxOf = id => { const p = AUX.find(q => q.id === id); if (!p) throw Error(`No auxiliary pump ${id}`); return p; };
// The joints of a pump on the ship: water at either end of the chest, steam on the fore
// stub over the cylinders, exhaust on the after one.
export function mouths(id) {
  const {x, y, z, f, k = 1, kz = 1, in: way} = auxOf(id), end = q => r3([x + q * FORM.half * k, y + f * FORM.chest * k, z + FORM.flange * kz]), [sx, sy, sz] = FORM.steam;
  return {in: end(way), out: end(-way), steam: r3([x + sy * k, y + f * sx * k, z + sz * kz]), exhaust: r3([x - sy * k, y + f * sx * k, z + sz * kz])};
}
// Two evaporators of Plate VIII; the third was withheld by the plan data.
export const EVAPORATORS = [-6.57, -8.67].map(y => [65.82, y, AFT]);
// The auxiliary condenser with its pumps: Plate VIII. The circulating pump is a small
// centrifugal one, its casing aft at x 89.0 and its engine forward; a pipe goes from the
// casing over into the after end of the condenser.
export const SMALL = {circ: {x: 89.4, y: -10.95, z: ER, k: [.38, .62, .55]}, air: {x: 92.051, y: -10.908, z: ER, k: [.42, .6, .6]}, condenser: {x: 90.766, y: -11.905, z: ER}};
// Oil coolers: "two oil coolers", The Shipbuilder p. 243. Their place and size are inferred.
export const COOLERS = [7.134, 7.95].map(y => ({x: 75.1, y, z: 3.2, r: .2, half: .65}));
export const OIL_TANK = {x: [75.2, 76.2], y: [1.5, 2.7], z: [1.62, 2.2]};
