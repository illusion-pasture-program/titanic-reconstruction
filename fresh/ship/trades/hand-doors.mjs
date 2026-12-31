// The twenty hand-worked watertight doors of E, F and the orlop, and their deck plates.
// Objects: props/_watertight-door-hand.mjs, props/door-deck-plate.mjs; where each hangs and
// why: hand-doors-sites.mjs. Page: crew/props/watertight-door-hand.md.
import {plan} from '../plan.mjs';
import {gates} from '../../flood/openings.mjs';
import {SITES, GEAR, boxesOf, keyOf} from './hand-doors-sites.mjs';
import {SX, SECS, FACE} from '../props/_watertight-door-hand.mjs';

// Here the plan data has the opening of the bulkhead a second time, as a common door in a
// partition, and a hinged leaf hung in it. The sliding plate is the door: the leaf goes.
const HINGED = ['orlop-N', 'F-J-stbd', 'F-J-port'];
// Two fittings give way: a basket of the bakers' coke stood on the deck plate of E-L-port, and
// the washstand of the purser's clerks in the way of the plate of E-N-port. No pipe leads to it.
const ASIDE = {'D/d-bakers-coke/basket-1': [.30, 0], 'E/e-purser/wash-3': [-.11, 0]}, moved = new Set();
// When each was shut that night: the gates of the flood, so that sea and plate agree.
// Known by a witness for the two at the Turkish bath only (Wheat q10909 to 10941).
export const shutAt = s => { const g = gates.find(g => g.d === s.d && Math.abs(g.a[0] - s.x) < .02 && Math.abs((g.a[1] + g.b[1]) / 2 - s.y) < .3); if (!g || Math.abs(g.takes - SECS) > .01) throw Error(`No gate of the flood fits hand door ${s.id}`); return g.from; };

// How each is set down: {door, plate}, each {at, turn, with}.
export function hang(s) {
  const turn = s.face > 0 ? 0 : Math.PI, r = v => +v.toFixed(4), key = keyOf(s), x = s.x + s.face * FACE, dx = key.at[0] - s.shaft[0], dy = key.at[1] - s.shaft[1], facing = r(key.facing * 180 / Math.PI);
  return {
    key, night: [{t: shutAt(s), drive: 'main'}],
    door: {at: [x, s.y, s.z], turn, with: {w: s.w, h: s.h, out: s.out, hand: s.go * s.face, plate: s.plate, rise: r(s.deck - s.z), kx: r(s.face * (key.at[0] - x)), ky: r(s.face * (key.at[1] - s.y)), lie: r(facing + (s.face > 0 ? 0 : 180)), arm: r(key.arm)}},
    plate: {at: [...s.shaft, s.deck], turn: 0, with: {kx: r(dx), ky: r(dy), facing}},
  };
}
if (Math.abs(GEAR.shaft[0] - FACE - SX) > 1e-9) throw Error('hand-doors-sites.mjs and the door do not agree where the shaft stands');

// Where a partition meets the bulkhead across the way of the plate, it is cut as deep as
// plate, racks and guides, up to above the guides: inferred. Once done it finds nothing more to do.
export function before() {
  for (const h of Object.values(plan.houses)) for (const i of h.items ?? []) if (ASIDE[i.id] && !moved.has(i)) { moved.add(i); i.x += ASIDE[i.id][0]; i.y += ASIDE[i.id][1]; }
  for (const s of SITES) {
    const B = boxesOf(s).gear, walls = plan.houses[s.d].walls, half = .05;
    if (HINGED.includes(s.id)) for (const w of walls) if (w.opening?.type === 'door' && Math.abs(w.p[0] - s.x) < .03 && Math.abs(w.q[0] - s.x) < .03 && Math.abs((w.p[1] + w.q[1]) / 2 - s.y) < .1) w.opening = {...w.opening, type: 'loading', source: `Hand door ${s.id}`};
    for (let i = walls.length - 1; i >= 0; i--) {
      const w = walls[i]; if (w.opening || Math.abs(w.p[1] - w.q[1]) > .01 || w.p[1] + half < B[1] + .02 || w.p[1] - half > B[4] - .02) continue;
      const flip = Math.abs(w.p[0] - s.x) > .03, [a, b] = flip ? [w.q, w.p] : [w.p, w.q]; if (Math.abs(a[0] - s.x) > .03 || (b[0] - s.x) * s.face < GEAR.slot + .05) continue;
      const m = [s.x + s.face * GEAR.slot, w.p[1]], gap = {...w, p: a, q: m, opening: {type: 'loading', sill: 0, height: s.h + GEAR.over + .03, status: 'inferred', source: `Way of the plate of hand door ${s.id}`}}, rest = {...w, p: m, q: b};
      walls.splice(i, 1, gap, rest);
    }
  }
}

const EVID = 'British report, table of doors in bulkheads, and class plates IV and V; British inquiry, Wilding q20429 to 20464; H1598 (Olympic); builder\'s model SLR3033, Greenwich';
export default function handDoors(s) {
  s.part({id: 'hand-doors', name: 'Watertight doors worked by hand', parent: 'ship', region: 'inner-bulkheads', material: 'steelWhite', evidence: EVID, status: 'inferred'});
  for (const q of SITES) {
    const h = hang(q), own = q.status === 'sister';
    s.part({id: `hand-doors/${q.id}`, name: `Watertight door ${q.id}`, parent: 'hand-doors', material: 'steelWhite', evidence: EVID, status: own ? 'sister' : 'inferred', ...own && {ship: 'Olympic'}, note: `Slides to ${q.go > 0 ? 'port' : 'starboard'} on the ${q.face > 0 ? 'forward' : 'after'} face: ${q.why}. Worked at the door and by a key from deck ${q.up}`}, g => {
      g.put('prop/watertight-door-hand', ...h.door.at, h.door.turn, {with: h.door.with, night: h.night});
      g.put('prop/door-deck-plate', ...h.plate.at, h.plate.turn, {with: h.plate.with});
    });
  }
}
export const views = {};
