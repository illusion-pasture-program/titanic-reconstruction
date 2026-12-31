// The holds on the tank top and the height of what closes them, and the tunnels, overhead. Read by the
// rooms (rooms/machinery-holds.mjs) and by the stiffeners that end there (bulkhead-bars.mjs).
import {mix} from './core.mjs';
import {deckZ, plan, roomOf} from './plan.mjs';

// The orlop has sheer: a head of one height runs through it at the low places.
export const underOrlop = (x, high) => Math.min(high, deckZ('orlop', x) - .12);
// `over`: the deck that lies on the hold, and with it the hatch it is worked through.
export const HOLDS = [{key: 'no3', name: 'Cargo and reserve coal hold', a: 200.30, b: 213.90, h: 5.85, over: 'orlop', n: 3, coal: true, ids: ['tank-cargo-reserve-coal-port', 'tank-cargo-reserve-coal-starboard']}, {key: 'no2', name: 'No. 2 hold', a: 215.85, b: 231.29, h: 5.56, over: 'orlop', n: 2, ids: ['tank-no2-hold-port', 'tank-no2-hold-starboard']}, {key: 'no1', name: 'No. 1 hold', a: 231.40, b: 245.0, h: 3.81, over: 'lowerOrlop', n: 1, ids: ['tank-no1-cargo-hold']}]
  .map(q => ({...q, hatch: plan.cargo.hatches.find(h => h.d === q.over && h.n === q.n)}));
// The underside of a hold: below the deck over it at its lowest place. That of No. 1 went by the orlop, one deck
// too high: it stood through the plates of the lower orlop, up to .13.
export const ceilingOf = q => Math.min(...Array.from({length: 31}, (_, i) => Math.min(roomOf(q.ids[0]).z + q.h - .1, deckZ(q.over, mix(q.a + .02, q.b - .02, i / 30)) - .12)));
// The flat over the shaft tunnels, from the stern gland to bulkhead N.
export const TUNNELS = {a: 10.973, b: 28.346, c: 44.806}, tunnelHead = x => underOrlop(x, 6.35);
// What closes a space on the tank top overhead at x, where that is not simply the deck.
export function headAt(x) {
  if (x > TUNNELS.a && x < TUNNELS.c) return tunnelHead(x);
  const q = HOLDS.find(q => x > q.a && x < q.b); return q ? ceilingOf(q) : null;
}
