// On which face of its bulkhead the gear of a drop door hangs: 1 fore, -1 aft. Inferred: where there is room.
// openings.mjs, hull.mjs and bulkhead-bars.mjs take it from here.
export const HAND = w => 'NML'.includes(w.ref) ? 1 : -1;
