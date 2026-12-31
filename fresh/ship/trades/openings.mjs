// The watertight doors on the tank top, and the cuts in the decks that the way
// down to boiler room 6 needs. Hand doors higher up are still to be built.
//
// The doors are objects with works of their own, props/_watertight-door.mjs:
// evidence and sizes in crew/props/watertight-door.md. Here they are only hung.
// Which of them hangs where, and the side of its gear, stands in
// rooms/machinery-doors.mjs, which also keeps the room they need free.
import {plan} from '../plan.mjs';
import {HAND} from '../bulkhead-sides.mjs';
import {casingWalls, drawCasing} from '../casings.mjs';
import {take} from '../claims.mjs';
import {SITES} from '../rooms/machinery-doors.mjs';
import {WAY6, WAY_CUT} from '../rooms/machinery-way.mjs';

// Which doors are let down: names of `plan.machinery.doors`, or 'all'. They
// stood open until the collision. `WT_DOORS=D-aft node fresh/build.mjs …`
// shows one shut.
export const SHUT = new Set((process.env.WT_DOORS ?? '').split(',').filter(Boolean));
export const DOORS = plan.machinery.doors.map(w => {
  const id = w.ref === 'D' && w.x < 198 ? 'D-aft' : w.ref, face = HAND(w);
  // At D the plan data has a hole of 2.7 by 2.5 for the door of 1.2 by 2.03.
  return {id, x: w.x, y: w.y, base: w.base, face, w: id === 'D' ? 1.2 : w.width, h: id === 'D' ? 2.03 : w.height, hole: id === 'D' ? [w.width, w.height] : null};
});
// How far the floor plates lie over the sill of the plan: tunnels 1.63, vestibule at D 2.382.
export const SILL = {O: .03, N: .03, D: .02, 'D-aft': .02};
// That night all twelve were let go from the bridge at the blow (British inquiry,
// Wilding q20442 to 20456). Some were heaved up again by hand (Scott, Dillon); when
// is not told well enough to set it down here.
export const NIGHT = [{t: 0, drive: 'fall'}];

const CASINGS = ['G', 'F'], uptakes = d => plan.cuts.filter(c => c.deck === d && c.name === 'Uptake 1'); // two on F

export function before() {
  take('openings', 'machinery-doors');
  if (!plan.cuts.some(c => c.name === WAY_CUT.name)) plan.cuts.push(WAY_CUT);
  // One of the three fans of the plan data stands where the slot is. It goes to
  // the free corner forward, in the place that mirrors the second fan.
  const fans = plan.houses.F.items, fan = fans.find(i => i.id === 'F/f-third-no3-fan-room/ventilator-3'), twin = fans.find(i => i.id === 'F/f-third-no3-fan-room/ventilator-2');
  if (fan && twin) Object.assign(fan, {x: twin.x, y: -twin.y, angle: -Math.PI / 2, z: twin.z});
  // The casing of uptake 1 on F and G is drawn below, open where the way goes
  // through. Its outline on F gets corners where the slot begins, so that hull.mjs
  // puts no edge of the deck across the two openings where one runs on into the next.
  take('openings', CASINGS.map(d => `cabins/${d}/way-7#casing`));
  const up = uptakes('F').at(-1), [y0, y1] = [WAY6.slot[1], WAY6.slot[3]];
  up.outline = up.outline.flatMap((p, k, all) => { const q = all[(k + 1) % all.length]; return Math.abs(p[0] - up.b) < .01 && Math.abs(q[0] - up.b) < .01 && Math.abs(q[1] - p[1]) > 5 ? [p, ...(q[1] > p[1] ? [y0, y1] : [y1, y0]).map(y => [p[0], y])] : [p]; });
  // The after wall of the fan room on F stands between the casing and the slot.
  const [lo, hi] = WAY6.wallDoor;
  const walls = plan.houses.F.walls, i = walls.findIndex(w => w.room === 'f-third-no3-fan-room' && !w.opening && Math.abs(w.p[0] - w.q[0]) < .01 && Math.abs(w.p[0] - WAY6.slot[0]) < .02 && Math.min(w.p[1], w.q[1]) < lo - .1 && Math.max(w.p[1], w.q[1]) > hi);
  if (i < 0) return; // done before, or the plan has changed: the test says which
  // One piece keeps the middle of the wall: by that cabins.mjs knows that the
  // side of the casing has a wall already.
  const w = walls[i], x = w.p[0], cuts = [Math.min(w.p[1], w.q[1]), -lo, lo, hi, Math.max(w.p[1], w.q[1])];
  walls.splice(i, 1, ...[0, 1, 2, 3].map(k => ({...w, p: [x, cuts[k]], q: [x, cuts[k + 1]], ...(k === 2 ? {opening: {type: 'loading', sill: 0, height: 2.0, status: 'inferred', source: 'Way down to boiler room 6'}} : {})})));
}

const EVID = 'British inquiry, table of doors in bulkheads; Harland and Wolff photographs H1471 and H1487; The Shipbuilder 1911, p0217 and Fig. 21';

export default function openings(s) {
  s.part({id: 'openings', name: 'Doors and hatches', parent: 'ship', region: 'machinery', material: 'machCast', evidence: EVID, status: 'inferred'});
  for (const w of DOORS) {
    const shut = SHUT.has('all') || SHUT.has(w.id), site = SITES.find(q => q.id === w.id);
    s.part({id: `openings/wt-${w.id}`, name: `Watertight door ${w.id}`, parent: 'openings', material: 'machCast', evidence: EVID, status: ['L', 'D-aft'].includes(w.id) ? 'sister' : 'inferred', ship: 'Olympic', note: `Drawn ${shut ? 'let down' : 'raised, as it stood until the collision'}. Which face of the bulkhead bears the gear, and on which side of the door it stands, is inferred${site.hand ? '' : '. Wheel, lever, magnet and float find no room beside it and are left out: unresolved'}`}, g => {
      g.put('prop/' + site.prop, site.x, site.y, site.base, site.turn, shut ? {pose: {fall: 1}} : {night: NIGHT});
      // Sill of the doorway, trodden bright, 8 mm over the plates: flush, as H1471 has it (note 136). Read by the plane
      // of the opening, the bearer of the floor beside that door ends 25 mm under the edge of the opening, to about
      // 17 mm either way, and a chequered plate of some 10 mm lies on it. Where the plates lie over the sill of the
      // plan (O and N .03, both of D .02) it sat in a groove, and at O light came up through it.
      const rise = SILL[w.id] ?? 0;
      g.mat('machSteel'); g.box([w.x - .055, w.y - w.w / 2, w.base - .03], [w.x + .055, w.y + w.w / 2, w.base + rise + .008], {step: .4});
      if (w.hole) { const [a, h] = w.hole, y = v => w.y + v; g.mat('machPlate'); for (const f of [-1, 1]) g.fill([[-a / 2 - .02, 0], [a / 2 + .02, 0], [a / 2 + .02, h + .02], [-a / 2 - .02, h + .02]], ([p, z]) => [w.x + f * .012, y(p), w.base + z], {holes: [[-w.w / 2, -.01, w.w / 2, w.h]], flip: f < 0, step: .5}); }
    });
  }
  // The plating of the casing stands where casings.mjs says, on plates. On F the after
  // wall of the fan room, measured at x 193.73, closes it forward, and the way goes
  // through there; so nothing of it is drawn across the slot.
  for (const d of CASINGS) s.part({id: `openings/casing-${d}`, name: `Casing of uptake 1 on deck ${d}`, parent: 'openings', material: 'steelWhite', evidence: 'Openings of the aligned deck plans', status: 'inferred', note: 'Open where the way down to boiler room 6 goes through'}, g => {
    for (const w of casingWalls(d)) if (w.name === 'Uptake 1') drawCasing(g, d, w);
  });
}
export const views = {};
