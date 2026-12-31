// Transmitter of the helm indicators, turned by the head of the rudder stock.
// Form: ship/steering/transmitter.mjs; page: crew/props/steering-gear.md.
import {works} from '../works.mjs';
import {SB, STOCK, headWorks} from '../steering/numbers.mjs';
import {BOX, drawTransmitter} from '../steering/transmitter.mjs';

const once = new Map();
const transmitterWorks = o => { const k = !!o?.idle; if (!once.has(k)) { const D = headWorks({}).drives.main; once.set(k, works({
  driver: {part: 'rudder', unit: 'degrees', from: D.from, to: D.to, rest: 0, secs: D.secs, log: D.log, by: 'the rudder'},
  parts: {rudder: {turn: [0, 0, 1], at: [STOCK, 0, 0]}, rod: {rod: [['rudder', BOX.pin], ['spindle', BOX.own]]}, spindle: {turn: [0, 0, 1], at: [BOX.at[0], 0, 0]}},
  links: [{rod: ['rudder', 'spindle'], pins: [BOX.pin, BOX.own], name: 'link of the transmitter'}],
  touch: [['rudder', 'rod', 'pin'], ['spindle', 'rod', 'pin'], ['spindle', 'frame', 'spindle in its bush']],
})); } return once.get(k); };
export default {
  name: 'steering-transmitter', label: 'Transmitter of the helm indicators', mount: 'ceiling', budget: 2200,
  evidence: SB, status: 'inferred', ship: 'Olympic', note: 'Indicators in wheelhouse and engine room are told of; the box, its place and the link are inferred',
  material: 'store/green-grey-paint', options: {form: 'plain'}, forms: {near: {with: {form: 'near'}, at: 3, budget: 2200}, far: {with: {form: 'far'}, at: 10, budget: 700}},
  works: transmitterWorks, draw: drawTransmitter,
};
