// What stands on the dials of the telegraphs, and what was rung on them that night. The bridge,
// the engine room and the docking bridge read this one table, so all ends of a wire agree.
// Dossier: crew/props/bridge-telegraph.md. Angles: degrees by which the handle leans FORWARD from
// upright. Ahead is towards the bow on either face, so on the port face it lies to the left.
//
// ENGINE  A period photograph of a dial by Ray: Oceanic (White Star, Harland & Wolff), in B. Read,
//   Titanic's Navigating and Docking Bridge Telegraph Dial Faces, Fig. 7. Dark dial, white letters,
//   STOP, STAND BY to both sides, DEAD SLOW, SLOW, HALF, FULL; eleven fields and a blank wedge of 60
//   degrees with the maker's name. Olympic's own dials have the same eleven fields and wedge
//   (Commons, Navigation Bridge of the Olympic, measured). Oceanic has SLOW, HALF, FULL, CLOSE W.T.
//   DOORS astern: that DEAD SLOW stood there on the Olympics is Read's and Sauder's reading (similar).
// DOCKING, ADVISORY  Words, fields and colours as Read reconstructs them (Figs 12 to 17), after Sauder
//   and Stephenson. No period photograph of these dials is known to me: status `similar`.
export const FIELD = 300 / 11;
const row = (field, middle, ahead, astern) => [[0, ...middle], ...ahead.map((w, i) => [(i + 1) * field, ...w]), ...astern.map((w, i) => [-(i + 1) * field, ...w])];
const LADDER = [['STAND', 'BY'], ['DEAD', 'SLOW'], ['SLOW'], ['HALF'], ['FULL']];
export const ENGINE = row(FIELD, ['STOP'], LADDER, LADDER);
export const DOCKING_FIELD = 240 / 7, ADVISORY_FIELD = 28;
const docking = side => row(DOCKING_FIELD, ['SET OFF', 'NIGHT', 'SIGNALS'], [['LET GO', 'ALL AFT'], ['ALL', 'CLEAR', side], ['HOLD', 'ON', side]], [['LET GO', 'TUG'], ['NOT', 'CLEAR', side], ['SLACK', 'AWAY', side]]);
export const ADVISORY = row(ADVISORY_FIELD, ['STOP'], [['SLOW'], ['FULL']], [['SLOW'], ['FULL']]);
// The steering orders on the inner rings of the starboard docking dial, by the same handle: Read, Fig. 13.
export const STEERING = [[0, 'COURSE'], [1, 'STEADY'], [2, 'STARBD'], [3, 'HARD'], [-1, 'STEADY'], [-2, 'PORT'], [-3, 'HARD']].map(([k, w]) => [k * DOCKING_FIELD, w]);
// By kind of stand and by face: P looks to port, S to starboard.
export const DIALS = {
  engine: {field: FIELD, fields: 11, P: ENGINE, S: ENGINE, bands: true},
  docking: {field: DOCKING_FIELD, fields: 7, P: docking('PORT'), S: docking('STARBD'), steering: true},
  advisory: {field: ADVISORY_FIELD, fields: 5, P: ADVISORY, S: ADVISORY, bands: true},
};
export const TRAVEL = Object.fromEntries(Object.entries(DIALS).map(([k, d]) => [k, d.field * (d.fields - 1) / 2]));

const at = (...say) => ENGINE.filter(([, ...w]) => w.join(' ') === say.join(' ')).map(([a]) => a), side = (w, s) => at(w).find(a => Math.sign(a) === s);
export const ORDER_OF = {stop: 0, aheadSlow: side('SLOW', 1), aheadFull: side('FULL', 1), asternSlow: side('SLOW', -1), asternFull: side('FULL', -1)};

// THE NIGHT, seconds after 23:40, when she struck. Every order with who says so (British inquiry).
//   Dillon, engine room, 3716-3719: the telegraph rang two seconds before the shock; which order he could not say.
//   Boxhall, 15346-15351: bells just before the shock; both telegraphs at Full speed astern when he came on the
//     bridge at once after it. Murdoch, by Boxhall 15355: I reversed the engines.
//   Scott, engine room, 5523-5545: all four telegraphs, main and emergency, rang Stop, AFTER the shock, and the
//     two greasers rang the answer back. Barrett, 1860: Stop was passed on to the stokeholds.
//   Dillon, 3720-3729: stopped 1 1/2 minutes after the shock, 1/2 minute later slow astern for 2, ahead for 2, stop.
//   Scott, 5609-5626, has slow ahead 10 minutes, then astern 5: not played, as in engine-log.mjs.
// So one order of events in which none of the first three is wrong: Full astern, then Stop. That Full
// astern was replaced by Stop within the half minute is INFERRED, and so are all seconds but the first;
// the later orders are set some seconds before engine-log.mjs has the engines obey.
export const NIGHT = [
  {t: -60, order: 'aheadFull', who: 'the bridge', source: '75 turns that evening, see engine-log.mjs', status: 'inferred'},
  {t: -2, order: 'asternFull', who: 'Murdoch', source: 'British inquiry 3716-3719 Dillon; 15346-15355 Boxhall', status: 'unresolved'},
  {t: 20, order: 'stop', who: 'the bridge', source: 'British inquiry 5523-5545 Scott; 1860 Barrett', status: 'inferred', emergency: true},
  {t: 97, order: 'asternSlow', who: 'the bridge', source: 'British inquiry 3722-3725 Dillon; 5613-5614 Scott', status: 'inferred'},
  {t: 226, order: 'stop', who: 'the bridge', source: 'British inquiry 3726 Dillon', status: 'inferred'},
  {t: 235, order: 'aheadSlow', who: 'the bridge', source: 'British inquiry 3727-3728 Dillon; 5609 Scott', status: 'inferred'},
  {t: 344, order: 'stop', who: 'the bridge', source: 'British inquiry 3729 Dillon; 5614-5615 Scott: no order after that', status: 'inferred'},
];
// What stands on every engine telegraph while she steams, before anything else is rung: by day, above
// and below, main and emergency. That the emergency pair stood with the others is INFERRED.
export const UNDER_WAY = ORDER_OF[NIGHT[0].order];
// How long the hand of the officer takes, and after how long the men below answer: inferred.
const SWING = 1.6, ANSWER = 4;
const played = (list, late) => list.flatMap(({t, order}, i) => i ? [[t + late, ORDER_OF[list[i - 1].order]], [t + late + SWING, ORDER_OF[order]]] : [[t, ORDER_OF[order]]]);
export const RUNG = played(NIGHT, 0), ANSWERED = played(NIGHT, ANSWER);
// The emergency telegraph speaks once, with the others (Scott 5535-5538), and stays at Stop.
const E = NIGHT.filter((n, i) => !i || n.emergency);
export const EMERGENCY_RUNG = played(E, 0), EMERGENCY_ANSWERED = played(E, ANSWER);
