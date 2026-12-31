// The iron doors from the working passage on E into the boiler casings, at the foot of the
// ladders: one to each of the six. Those of rooms 1 and 2 are measured (The Shipbuilder
// 1911, Plate VI), the others are carried over from them in the plan data.
//
// The plating within had its opening at every one, the wall towards the passage only at
// those of rooms 5 and 6: at the other four the ladder went down to a landing without a
// way out (note 70). Both walls and the leaf now take the place from here.
import {plan} from './plan.mjs';
import {listOf} from './networks.mjs';

export const WIDE = .70, HIGH = 2.0;
// In room 3 the air shaft of the stokehold fans fills the casing where the door was carried
// over to. The shaft is drawn on the plans, the place of this door is not: it stands at the
// fore end of the same landing, by the ladder. In room 4 the fore shaft, measured, comes down over
// the fore .15 of the door carried over to there: that one stands just clear of the shaft.
// Lists without that shaft (FRESH_RUNS on a folder that has none yet) have nothing to stand clear of.
const face = () => { const e = listOf('ventilation').get('air/duct/v-2fore/p'); return e ? e.path[0][0] - e.size[0] / 2 : Infinity; };
const place = f => f.room === 3 ? +(f.floors[0].b - .40).toFixed(3) : f.room === 4 ? +Math.min(f.door.x, face() - .43).toFixed(3) : f.door.x;
// `passage`: the wall there is that of trades/passage.mjs, which hangs the leaf itself.
export const FIDLEY_DOORS = plan.fidleys.map(f => ({id: f.id, room: f.room, x: place(f), y: f.door.y, z: f.door.z, measured: !!f.measured, passage: f.room > 4}));
// Those in a stretch of wall on E, for drawCasing().
export const doorsIn = (d, p, q) => d !== 'E' || Math.abs(p[1] - q[1]) > .01 ? [] : FIDLEY_DOORS.filter(t => !t.passage && Math.abs(p[1] - t.y) < .02 && t.x > Math.min(p[0], q[0]) && t.x < Math.max(p[0], q[0]));
