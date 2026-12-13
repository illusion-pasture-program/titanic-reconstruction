# Titanic aboard

[Start in C-98 and walk to dinner](http://localhost:5220/walk.html?tour=cabin) · [See the ship at night](http://localhost:5220/walk.html?view=launch&light=2) · [Inspect the live ship log](http://localhost:5220/walk.html?log=1)

The walk is accessible through **Walk aboard** in the [reconstruction viewer](http://localhost:5220/). The existing evidence and measurement tools remain available there. This build adds working geometry downstream of the accepted record. It does not grant historical approval to new work.

## A first visit

1. Take the C-98 tour. Press **Space** to pause inside the cabin. **I** opens the room record, including its purpose and the two published illustrations used for the fit-out. **M** shows the deck, with the option to put the actual registered paper under it. Switch from the NARA scan to the 1911 sheet and use Space to inspect just the ink. Escape returns to the walk.
2. Resume the walk. The small map is oriented with the bow right and port up. The amber pointer shows your heading, the green line follows your route on this level and the ochre treads connect to adjacent decks. **N** toggles the map. Click it to open the full plan. Change the pace with the speed button or take over with **WASD** and drag to turn. Shift walks faster. **H** hides the interface.
3. Press **P** and select **Walk there** to compute a path from the current position. A direct visit skips the journey. Use **K** to inspect the live inventory. **O** toggles the door leaves. **L** uses an available assisted climb. Page Up and Page Down jump between levels.
4. Try [evening from the water](http://localhost:5220/walk.html?view=launch&light=1), [the foremast](http://localhost:5220/walk.html?tour=watch), [the private promenade](http://localhost:5220/walk.html?tour=suite), [the baths](http://localhost:5220/walk.html?tour=baths), [the engineers](http://localhost:5220/walk.html?tour=engineers), [the machinery spaces](http://localhost:5220/walk.html?tour=power), [the firemen’s way](http://localhost:5220/walk.html?tour=fire) or [the stern below the waterline](http://localhost:5220/walk.html?mode=dock). There are 12 continuous itineraries.
5. For details at close range, inspect [a washstand mirror](http://localhost:5220/walk.html?mode=walk&deck=C&at=73.825,12.382,3.1416,-0.226), [cabin doors and passage trim](http://localhost:5220/walk.html?mode=walk&deck=C&at=99.67,7.85,0,-0.1), [a stowed bower](http://localhost:5220/walk.html?view=anchor) and [the stern lettering](http://localhost:5220/walk.html?view=sternname). Reflections in cabins require Shading, available with hardware support.

## Working coverage

| Level | Spaces with purpose | With fittings | Fitting groups | Fitted / requested sleeping places | Separate stops |
| --- | ---: | ---: | ---: | ---: | ---: |
| Boat | 59 | 41 | 107 | — | 0 |
| A | 90 | 65 | 544 | 47 / 47 | 0 |
| B | 255 | 214 | 1,000 | 183 / 183 | 3 |
| C | 320 | 300 | 1,163 | 313 / 313 | 0 |
| D | 227 | 215 | 1,900 | 381 / 393 | 0 |
| E | 405 | 395 | 1,119 | 1,003 / 1,005 | 4 |
| F | 324 | 322 | 1,466 | 853 / 877 | 4 |
| G | 142 | 131 | 444 | 371 / 371 | 13 |
| Orlop | 24 | 20 | 266 | — | 5 |
| Lower orlop | 1 | 1 | 14 | — | 2 |
| Tank top | 23 | 5 | 34 | — | 5 |
| **Total** | **1,870** | **1,709** | **8,057** | **3,151 / 3,189** | **36** |

Spaces include working areas, stores, machinery spaces and open regions. A fitting group may include several objects. The tally excludes other systems such as the machinery assemblies. A space with a fitting is not necessarily fully furnished. The berth denominator covers records with specified capacity, including provisional readings. It measures the fit against those readings, not a certified ship capacity.

The route replay from Grand A reached 1,915 of 1,951 stops, including stair landings and open deck locations. The longest verified path was about 318 m. The 36 outside that network are still available for individual visits. The walking index represents geometric passage, with inferred openings and crew routes. It does not establish historical permissions or accessibility. There are 97 ordinary stair flights in the working count. The signed trial and the additional proposed connections have distinct status.

## What remains open

* The ship log locates 426 omitted fittings across 349 spaces, including 17 spaces short by 38 sleeping places. The provisional door study fitted 1,840 moving leaves. Another 21 openings have swing conflicts and 74 wide, special or other openings are outside that test. Doors opening automatically and fading near the eye are aids to visiting.
* The 1,158 shell records include round openings and box symbols. Much of the port side mirrors starboard. Individual light positions, plating, fasteners and paint are at mixed levels of confidence. Rivets are represented by material detail without a verified fastener schedule. Weather, sea state, reflections, colours and interior dressing are visual interpretations.
* The six trial fidley routes above E have usable ladders. Extending straight down from E conflicts with flues. The lower escapes remain open questions. The engineering casing stair at L and the intermediate firemen’s spiral gates are trial interpretations. The isolated forecastle tip, cargo holds, tanks, cold rooms and some crew areas need independent evidence for access.
* The illustrated 1911 issue is a contemporary class reference, often depicting Olympic. Titanic-specific changes use the NARA sheets, 1912 material, passenger plans, inquiry and photographs where identified. Repeated cabin patterns do not establish the as-built contents of each room. The modelling book is a secondary check. See [walk notes](walk.md), [propulsion evidence](drive.md), [registration audit](registration-audit.md) and [calibration rules](macro-calibration.md).

## Reproducing the build

From the checkout run `npm run dev` if the local server is no longer running. Use a WebGL 2 browser. The first scene compiles on the client. Use a full refresh after changing evidence files.

[Assembly](../src/walk/assembly.js) replays the accepted measurements, then resolves hull and deck support, sections, spaces, openings, equipment, furniture, door swings and finishes. The plan and walker use these same objects. Fixed sizes are retained. The solver tries alternatives and records failed fits. An impossible structural change may stop compilation to expose the conflict. A changed macro assumption can require fresh research or sign-off.

The checked-in 125 mm walking grid is a derived cache. A signature mismatch invalidates it. After a clearance change regenerate it before the tests. Do not reset the registration baseline to hide a warning.

```powershell
node tools/walk-grid.mjs
node --test --test-concurrency=5 tests/*.test.js
node tools/audit-registration.mjs --check
node tools/audit-lining.mjs
node tools/audit-routes.mjs grand-A --replay
```
