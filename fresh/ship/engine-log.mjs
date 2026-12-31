// How fast the engines went that night: seconds after 23:40, turns a minute.
// One table for each shaft. Everything that turns with a shaft (cranks, valve
// gear, thrust shaft, tunnel shafting, screw) reads the same one, so none of it
// can come apart (works.mjs, `log`).
//
// Known, with the numbers of the questions of the British inquiry; the choice between the
// witnesses is that of crew/tools/damage-night.mjs, `engines-stop` and `engine-orders`:
//   75 turns were ordered that Sunday (Barrett, 2206-2216; Hendrickson was told 76).
//   A minute and a half after she struck the engines stopped (Dillon, 3720).
//   Half a minute later they went slowly astern for about two minutes, then ahead
//   again for about two, then stopped for good (Dillon, 3722-3729). Scott, in the turbine
//   room, had it otherwise (5609-5626); that is not played.
//   The turbine was shut off some two minutes after (Ranger, 3998-4002). It could not go
//   astern, and took no steam when the main engines went slowly.
//   The dynamos ran until the lights failed.
// Inferred: how many turns `slowly` was, and how long she took to stop, to be put about
// and to come up again.
export const FULL = 75, TURBINE_FULL = 165, SLOW = 30;
export const LIGHTS_OUT = 9480;
export const MAIN = [[0, FULL], [78, FULL], [96, 0], [120, 0], [132, -SLOW], [228, -SLOW], [238, 0], [250, 0], [262, SLOW], [348, SLOW], [362, 0], [363, 0]];
export const TURBINE = [[0, TURBINE_FULL], [102, TURBINE_FULL], [135, 0], [136, 0]];
export const mains = rpm => [[0, rpm], [LIGHTS_OUT, rpm], [LIGHTS_OUT + 25, 0], [LIGHTS_OUT + 26, 0]]; // what the ship's own current or steam drove; it runs down in the dark

// The links: degrees of the weigh shaft, thrown over by the reversing engine while the
// cranks stand still. AHEAD is how they are drawn.
export const AHEAD = 0;
export const links = astern => [[0, AHEAD], [102, AHEAD], [114, astern], [239, astern], [249, AHEAD], [250, AHEAD]];
