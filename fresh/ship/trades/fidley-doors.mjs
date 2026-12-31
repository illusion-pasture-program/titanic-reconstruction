// The four iron doors of the boiler casings abaft the finished part of the working passage
// (ship/fidley-doors.mjs), of the same pattern as the two within it.
import {place} from '../core.mjs';
import {deckZ} from '../plan.mjs';
import {FIDLEY_DOORS, WIDE, HIGH} from '../fidley-doors.mjs';
import {doorFrame, leafKind, FRONT} from './passage-kit.mjs';

const LOT = 'Iron doors to the engines in lot 2711 of 1935';
export function fidleyDoors(s) {
  for (const t of FIDLEY_DOORS.filter(t => !t.passage)) s.part({id: `ways/casing-door-${t.room}`, name: `Door of the boiler casing, room ${t.room}`, parent: 'ways', region: 'inner-ways', material: 'passageParts',
    evidence: `${t.measured ? 'The Shipbuilder 1911, Plate VI' : 'Carried over from Plate VI'} for the place; ${LOT}`, ...t.measured ? {status: 'sister', ship: 'Olympic'} : {status: 'inferred'},
    note: `Pattern as in the passage forward: inferred.${t.room === 3 ? ' It stands forward of the air shaft, which fills the casing where the plan data has it.' : ''}`}, g => g.at(place(0, t.y - .004, 0, Math.PI), () => {
    const x = -t.x, z = deckZ('E', t.x); doorFrame(g, x, z, WIDE, {h: HIGH, deep: .075, room: false});
    g.put('prop/casing-door-iron', x, 0, z + HIGH / 2, FRONT, {stand: leafKind(s, {iron: true, w: WIDE, h: HIGH, hand: -1, y: .002, evidence: LOT, note: 'Pattern inferred.'})}); // no name plate: the ceiling lies on the frame here
  }));
}
