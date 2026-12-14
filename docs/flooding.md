# Flooding aboard Titanic

## Follow the ship

Open the [six-space case](http://localhost:5220/walk.html?flood=ship) and press **Space**. The ship starts at the project’s April 14 draft. The strip above the clock shows the fraction of available volume filled in each compartment, stern at left. Hover to see the load. **Sequence** opens the calculated crossings and a table of loads on each side. **T** cycles from 1× to 300×. Drag the time slider to pause and inspect a moment. **R** starts again. **B** changes the experiment or dries the ship.

Choose **Watch inside** in the sequence to arrive four simulated seconds before the first spill. Try [a G berth](http://localhost:5220/walk.html?flood=ship&watch=g-forward-CB-16), [the mail stair](http://localhost:5220/walk.html?flood=ship&watch=mail), [D-7](http://localhost:5220/walk.html?flood=ship&watch=cabin-d-7) or [the lamp trimmer’s room](http://localhost:5220/walk.html?flood=ship&watch=c-lamp-keeper). Press **Space** to run at 1×. Switch to **Broadside** to keep the current time. In a supported room, **B → Watch this room flood** goes back to its first spill. For comparison, run [two holds](http://localhost:5220/walk.html?flood=contained) or [aft damage](http://localhost:5220/walk.html?flood=aft).

**Decks** shows the wet area on the selected floor. The blue overlay stays close to the floor so that water several decks higher cannot hide the section. Use **Walk** to see the water surface at its simulated height.

### Watertight doors

Press **B → Watch the tank-top doors close** or open the views from [boiler room 6](http://localhost:5220/walk.html?flood=ship&watch=gate-E) and [boiler room 5](http://localhost:5220/walk.html?flood=ship&watch=gate-E-aft). Press **Space**. The status next to the clock shows how much of the opening remains clear. A door can pass water after it stops passing a standing person. **Sequence** also offers [the crew reopening G](http://localhost:5220/walk.html?flood=ship&watch=gate-G&seconds=1725).

The [door timeline](../src/ship/floodDoors.js) controls the rendered plates, walking clearance and opening area at each flow step. It uses elapsed time from impact. A report of an open route does not give separate timestamps for each leaf.

| Evidence | Playback assumption |
| --- | --- |
| The [collision account](https://titanicinquiry.org/BOTInq/BOTReport/botRepCollision.php) places the bridge release around impact. The [structural description](https://titanicinquiry.org/BOTInq/BOTReport/botRepStructure.php) gives 25–30 seconds for the twelve ribbed vertical doors. | Release together at zero. Descent takes 27.5 seconds. Plate thickness, ribs, jamb dimensions and constant travel speed are illustrative. |
| [Dillon, questions 3770–3801](https://www.titanicinquiry.org/BOTInq/BOTInq05Dillon01.php) describes four doors reopened, stopping at boiler room 4. The [report](https://titanicinquiry.org/BOTInq/BOTReport/botRepGradEff.php) puts this around half an hour. | K, J, H and G wind up in sequence from minutes 25 to 30. F, E and both D doors stay down. |
| [Scott, questions 5553–5604 and 5627–5629](https://www.titanicinquiry.org/BOTInq/BOTInq06Scott01.php) describes a two-foot lift for a greaser, then full reopening aft. His clock estimates conflict with other testimony. | O opens 0.61 m at about 30 minutes. Full lifts at L, M, N and O start at 35, 37½, 40 and 42½ minutes. Manual winding durations are estimates. |
| The [inquiry observations](https://titanicinquiry.org/BOTInq/BOTReport/botRepObserv.php) give no confirmed second closure times. The doors could trip on water. | A reopened lower door drops if either side at the opening exceeds the sill by 4 cm. These events depend on simulated water depth. |
| [The description of the ship](https://titanicinquiry.org/BOTInq/BOTReport/botRepTitanic.php) distinguishes the other hand-worked horizontal doors. [Mackay, question 10693](https://www.titanicinquiry.org/BOTInq/BOTInq09Mackay01.php) gives about 15 minutes for an F deck order. The [report](https://titanicinquiry.org/BOTInq/BOTReport/botRepGradEff.php) notes two forward F deck doors still open on inspection. | The model starts E and F closures at 15 minutes, except forward F at C and D at 20 minutes. The Orlop door starts at zero. These group times, 45 seconds of travel and travel directions are inferred. |

The separate two-hold and aft experiments have no historical crew sequence. They close the doors from the beginning and leave them shut. The five bunker passages use the aft jambs on the [original Plate V](../evidence/magazine/pages_full/p0320.jpg), also visible in the [tank-top extract](../evidence/plans/tankTop.jpg). Their intervening bulkhead cutouts remain open. The two D doors lead to the isolated firemen’s passage. Its enclosed volume is excluded from the holds, and the calculation does not simulate a separate flood inside that trunk. No paper registration or reviewed doorway position changed.

### What the calculation represents

[Hull integration](../src/ship/floodHydro.js) samples the reconstruction’s sections, shell edge, tank top, named transverse divisions, lower M shoulders, bunker passages and F/G steps. It excludes superstructure buoyancy. The dry reference is [SHIP.hydrostatics.april14](../src/ship/shipDef.js). The discretized displacement is normalized once to that load, and the dry longitudinal centre of gravity is set at the computed buoyancy centre. The assumed intact metacentric height is 0.85 m. The upright start assumes zero initial list and trim.

Each two-second step exchanges water using the current pressure heads. The 16 bays each have port and starboard storage with limited transverse flow. A rising internal level can spill past a bulkhead at its deck height. Water can also enter over immersed shell edges. The solver counts incoming water as added weight and finds its centroid by re-solving the tilted free surface at fixed volume. It integrates the submerged hull and applies damped corrections for the differences in weight, buoyancy and their moments. The normal to the resulting waterplane determines both the exterior ship attitude and the horizon seen from inside.

The scenarios are sensitivity experiments. The first five starboard opening areas from the forepeak aft are 0.06, 0.14, 0.29, 0.31 and 0.26 m², adapted from the separate ocean-liner simulator. The sixth uses a nominal 0.00456 m² based on the [three-inch hose comparison](https://titanicinquiry.org/BOTInq/BOTReport/botRepObserv.php). This approximates the small initial leak into the No. 5 bunker. The bunker itself and the failure of its coal door are unresolved. The two-hold comparison retains only holds 1 and 2. The aft case uses 0.36 m² in the turbine engine room.

[Wilding’s flooding-plan allowances](https://titanicinquiry.org/lol/depositions/wilding05.php) supply 75% usable volume for cargo, 80% for machinery and boilers and 83⅓% for mail and baggage. The model extends these values over coarse regions, including the last value above the No. 3 hold Orlop. Other assumptions include vented spaces, 85% for tunnels, 94% for tanks, 0.72 m² effective transverse connection, 1.65 m spill width per side and an effective 18% of submerged rim length for downflooding. Flood times are calculated and remain approximate. For example, the computed mail stair spill still precedes the [reported G deck flooding](https://titanicinquiry.org/BOTInq/BOTReport/botRepGradEff.php) by several minutes.

[Room flow](../src/walk/shipFlow.js) refines the initial spill through the mail stair and supported small-room doorways. It samples the corresponding side of the bay, accounts for the slope across each sill and uses the same local floor solver as the experiments below. The door is held open during this calculation. It ends after 120 seconds for a cabin or 240 seconds for the mail group, or earlier at a 1.26 m inlet head above the sill. Other spaces and later times use compartment levels. The local calculation does not feed back into the bay or add a second water load. Switching views therefore leaves ship motion unchanged. This does not resolve every corridor, individual hatch, air pocket or failure path. Movement underwater remains a viewing control.

The clock stops at equilibrium, exhausted reserve buoyancy, a large-angle limit (trim slope 0.24 or heel slope 0.36), or three simulated hours. The model assumes a rigid hull, with no breakup or final plunge. For verification run `node --test tests/floodHydro.test.js tests/floodWalk.test.js`. Checks include unnormalized displacement, waterplane and transverse radius, symmetry, conservation, a finer integration, changed bulkheads, wetting onset and rewind.

## Local experiments

[Open C-102](http://localhost:5220/walk.html?flood=cabin-c-102). Press **J** to shut the door, **Space** to start, then **J** again after about ten simulated seconds. Look at the gap under the door and the edge of the carpet beside the settee. Compare the [shut](http://localhost:5220/walk.html?flood=cabin-c-102&seconds=11&doorTicks=0) and [open](http://localhost:5220/walk.html?flood=cabin-c-102&seconds=11) cases at the same time.

In the [post office](http://localhost:5220/walk.html?flood=mail), the water first reaches the open end of the Orlop stair. The [registered letters view](http://localhost:5220/walk.html?flood=letters) puts you behind the partition. Both run the same four-room simulation. The other branch goes from the post office through the landing to the baggage room. J controls the registered letters door only. The landing and baggage doors are held open.

| Control | Result |
| --- | --- |
| B | Choose a view or test the current room if it has a supported doorway |
| Space | Start, pause or resume the simulation while retaining walking controls |
| J | Shut or open the test door |
| T | Cycle through 1×, 2× and quarter speed |
| R | Start over with the current door setting |
| F / Shift+F | Pin an issue or revisit a pin with its recorded simulation time and door changes |
| Esc | Pause for the walk menu. Choose Flooding to end the test. |

The clock stops at two simulated minutes. Changing locations through the walk menu ends the local experiment. The depth readout samples the cell at your feet. The rate is net exchange with the imposed water source, across the whole test area.

## What drives the water

This is a local, fixed-hull experiment. No event time, breach, upstream water level or door state is a historical claim. The source supplies a prescribed rising head relative to the compiled sill. It crosses the cabin sill at 2 seconds and the mail stair at 4 seconds, with final upstream heads 1.05 m and 1.14 m above the respective sills. The Orlop stair starts partly full. The water visible beyond a cabin door represents a supplied passage or adjoining room. Those sources are outside the local volume budget.

The neighbouring sinkingOceanLiner project suggested pressure-driven exchange and simultaneous bookkeeping. The walk uses its own model and coordinate system. It does not import the generic hull or its room boxes.

- [floodGrid.js](../src/walk/floodGrid.js) samples the current room outlines, floor heights, apertures, stair cut and furniture. Target horizontal spacing is 85 mm for a single room or 145 mm for the mail group. Grid lines include the partition coordinates. Oblique edges are approximated by cell centres. Only named links cross room boundaries. Other exits are treated as sealed.
- [floodFlow.js](../src/walk/floodFlow.js) tracks volume in cells and discharge on edges. A local inertial approximation advances shallow flow with drag. A donor limiter shares the available water among all outgoing edges. The step is 1/90 s or 1/75 s for the mail group. Narrow cells limit wave speed for stability. The flow through an opening integrates submerged and free discharge with a nominal coefficient of 0.62. The opening is limited to the clearance below the leaf when shut. The calculation can reverse as heads change.
- The floor finish and threshold offsets are model assumptions. Open furniture and bulky storage use different effective water areas and drag. Furniture stays fixed, its detailed legs and drawers do not displace water individually. The model excludes air compression, door failure, structural damage, global flooding, ship motion and changes to how the visitor moves in water.
- [floodSurface.js](../src/walk/floodSurface.js) builds a continuous surface within each room. Reflection uses a local plane. With contact shading enabled, screen-space refraction reads the opaque scene and checks depth before displacing a sample. The fallback uses transparency. The falling sheet, foam and [droplets](../src/walk/floodSpray.js) illustrate the computed flow. They do not create additional water.
- [floodWalk.js](../src/walk/floodWalk.js) chooses a supported sight line and records door toggles at simulation steps. Saved views replay the input history on the current geometry. A changed reconstruction can therefore produce different results.

## Checks

Run `node --test tests/floodWalk.test.js` for sill and reverse-flow cases, a stationary pond over a slope, conservation, dry starts, door leakage, connectivity and the raised-deck test. The four-room layout follows [postOffice.js](../src/ship/postOffice.js). Its registered letters connection is inferred. The G and Orlop plans locate the mail stair, and the C Deck plan locates the cabin threshold. The experiment introduces no new alignment ties or adjustments. The adjacent D Deck drawing shows a different arrangement around the butcher shop and bar, so its locally shifted fit was not used to reposition the C Deck door.
