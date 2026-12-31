// Stands with hand wheels abaft the windlass, by which its engines are worked from the deck.
// kind: 'tall' (cone), 'steam' (light wheel), 'brake' (black wheel with lugs). Page: crew/props/ground-tackle.md.
import {RAU, M153} from '../ground-tackle/numbers.mjs';
import {works} from '../works.mjs';
import {drawStand} from '../ground-tackle/deck.mjs';

const turn = works({driver: {part: 'wheel', unit: 'turns', from: 0, to: 6, rest: 0, secs: 12, by: 'hand'}, parts: {wheel: {turn: [0, 0, 1], at: [0, 0, 0]}}, touch: [['wheel', 'frame', 'spindle in the head of the stand', {at: [0, 0, .40], r: .06}], ['wheel', 'frame', 'spindle in the head of the stand', {at: [0, 0, .79], r: .06}]]});
export default {
  name: 'deck-stand', label: 'Hand wheel of the windlass gear', mount: 'floor', budget: 2600,
  evidence: `${RAU}: a tall stand and four low ones; ${M153} for wheels on deck with rods down to the valves`, status: 'photograph', ship: 'Olympic',
  note: 'Form and place from the plate, to about .15 in place. What each wheel worked is inferred', material: 'store/black-paint-cast', options: {kind: 'steam', handle: false, form: 'plain'},
  forms: {near: {with: {form: 'near'}, at: 4, budget: 6000}, far: {with: {form: 'far'}, at: 20, budget: 600}}, works: turn, draw: drawStand,
};
