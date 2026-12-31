// The switchboard gallery in figures: where things stand, which way serves which circuit,
// and what the instruments showed in the night. Drawn by rooms/machinery-switchboard.mjs;
// the cables are in crew/runs/electrical.json, laid by crew/tools/switchboard-runs.mjs.
import {readFileSync} from 'node:fs';
import {deckZ} from './plan.mjs';
import {listOf} from './networks.mjs';
import {WIDE, WAY, LUG, BARS} from './props/feeder-panel.mjs';
import emergency from './props/emergency-switchboard.mjs';

const r3 = v => +v.toFixed(3);
export const FLOOR = r3(deckZ('orlop', 62.7)), PANELS = 25;
// Face of the slabs at x 63.70, bars behind it: Fig. 122. `rise`: where the cables of the
// dynamos come up to the bars, `ret`: the bar of the returns, `trunk`: fore side of the casing at the foot of a trunkway.
export const BOARD = {face: 63.70, mid: -.713, light: [63.70 - BARS.light[0], BARS.light[1]], power: [63.70 - BARS.power[0], BARS.power[1]], rise: [63.81, 63.88], ret: [64.5, .25, .14] /* .09 until the feeders of the winches, the outermost at x 64.62; breadth inferred */, trunk: 64.155}; // bulkhead M steps aft to 64.05 under the gallery, so they rise before it
export const panelY = m => r3(BOARD.mid + (m - (PANELS + 1) / 2) * WIDE); // panel 1 at the starboard end
// The way of the board that is a or b of a panel. The board faces aft, so its right is to starboard.
export const wayAt = ({panel, way}) => ({x: r3(BOARD.face - LUG[0]), y: r3(panelY(panel) - (way === 'a' ? -WAY : WAY)), z: LUG[1]});
export const WAYS = Array.from({length: PANELS}, (_, i) => ['a', 'b'].map(way => ({panel: i + 1, way}))).flat();
// Pairs, as in Fig. 125, with the voltmeters between them, 2.8 m apart, middle to middle, as on
// Olympic (H1535, corners of the desks, good to .2 m). The two ladders of the engine room come up
// outboard of the pairs, about 2.6 m from the middle line: Fig. 122, GALLERY.up in
// rooms/machinery-electric.mjs. (They were taken to come up between the pairs, .66 from the
// middle line, and the outer pillars stood before their heads: owner's note 126.)
// The third pillar has dynamo 4 (see the list).
export const PILLARS = {1: {x: 61.75, y: -1.8025}, 2: {x: 61.75, y: -.9975}, 3: {x: 61.75, y: .9975}, 4: {x: 61.75, y: 1.8025}}, STAND = {x: 61.95, y: 0};
export const DYNAMO = {1: 1, 2: 2, 3: 4, 4: 3}, RESERVE = 4;                   // three sets ran at sea; that it was No. 4 which stood by is inferred

// The board of the emergency sets on D, before the forward bulkhead with its face aft, where
// the door in the after one looks at it. Inferred. `set-p`, `riser-s` and so on: sides of the ship.
export const EMERGENCY = {x: 75.55, y: 0, z: 16.479, turn: Math.PI};
export const emergencyAt = joint => { const [x, y, z] = emergency.joints[joint.endsWith('-p') ? joint.replace(/p$/, 's') : joint.replace(/s$/, 'p')]; return [EMERGENCY.x - x, EMERGENCY.y - y, EMERGENCY.z + z].map(r3); };

const circuits = JSON.parse(readFileSync(new URL('../crew/runs/damage-circuits.json', import.meta.url)));
export const read = (t, x) => { if (x <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (x <= t[i][0]) return t[i - 1][1] + (t[i][1] - t[i - 1][1]) * (x - t[i - 1][0]) / (t[i][0] - t[i - 1][0]); return t.at(-1)[1]; };
export const LAMPS_OUT = 9480, BREAK = 9450;                                   // she parts, and the last lamp is dead (night record)
export const volts = t => t >= LAMPS_OUT ? 0 : t >= BREAK ? .5 * (LAMPS_OUT - t) / (LAMPS_OUT - BREAK) : read(circuits.volts, t);
// The share of its boxes that a master box still feeds, deck by deck.
const share = (deck, side, t) => { const mine = circuits.boxes.filter(b => b.deck === deck && b.id.endsWith('-' + side)); if (!mine.length) return 1; return mine.reduce((a, b) => a + (!b.wet || t < b.wet ? b.lamps : 0), 0) / mine.reduce((a, b) => a + b.lamps, 0); };
const EVENING = .62; // of the full load of every lamp, fan and heater: inferred, about what three sets of four give

// Every way in use: its circuit, its box, its current by day and through the night.
export function ways() {
  const l = listOf('electrical'), on = [...l.values()].filter(e => e.id.startsWith('el/board/cable/') && e.id.endsWith('-out')), all = id => on.filter(e => e.serves === id).length;
  return on.map(e => { const m = l.get(e.serves), [, deck, side] = e.serves.match(/master\/(\w+)-([ps])/), full = m.amps / all(e.serves) || 60; return {id: e.id, panel: e.way[0], way: e.way[1], serves: e.serves, deck, side, full: Math.round(full), amps: t => EVENING * Math.min(full, 520) * volts(t) * (t < BREAK ? share(deck, side, t) : share(deck, side, BREAK - 1))}; });
}
export const total = t => ways().reduce((a, w) => a + w.amps(t), 0);
// When the instruments are read anew: often enough to follow the failing of the lights.
export const TIMES = [0, 1200, 3000, 4800, 6000, 7200, 8100, 8700, 9000, 9240, 9360, BREAK, LAMPS_OUT];
