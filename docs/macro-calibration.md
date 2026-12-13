# Profile calibration and dependent geometry

[Open the four checks and 3D comparison](http://localhost:5220/macro.html). The four checks correspond to workspace revision 234. The calibration is live in the [ship](http://localhost:5220/index.html), [master drawings](http://localhost:5220/alignment.html?deck=profile) and exported inverse grids. The [F stair floor](#f-deck-and-stair-opening) has a local correction. The opening and the full extent of the step remain open. [Migration checks and conflicts](#migration-checks-and-conflicts) cover the effects on earlier work.

## What is measured

The model uses metres forward of the aft perpendicular and above the keel. The 1911 Shipbuilder midship section (Fig. 14) shows the deck ladder. The moulded depths to C and B are 64 ft 3 in and 73 ft 3 in. The C–D interval is 10 ft 6 in amidships. The existing transcription of the frame-offset note gives 9 ft 6 in at the transom and 9 ft at the stem. See [dimension sources](../src/ship/shipDef.js). The deck lines are side heights. The centreline camber, insulation, structural thickness and local steps are separate physical effects.

The two profile fits each use the marked keel as zero, interpolated between measured pixels and extended along the end slopes. The earlier extra 7.1 px offset was inferred by matching deck levels. It is not an independent measurement of keel depth. Longitudinal scale follows the average marked position of each bulkhead and the two perpendiculars. Leaving out each internal station in turn gives median errors of 9 cm on NARA and 8 cm on Plate III, with maxima of 18 and 29 cm. The profiles do not independently establish the positions of the actual bulkheads to centimetres.

The vertical fit uses the median of the per-deck mean pixel-to-height ratios near midships, holding the marked zero. This gives 41.196 vertical px/m for NARA and 39.048 for Plate III. Stairs, hatches, casing limits and rooms do not set either scale. The existing upper sheer and its low point stay in place. The live lower-deck rise blends smoothly from zero outside the end regions to the existing two endpoint values. Bulkheads N and C bound the trial transitions. Those locations are hypotheses selected after examining the first set of readings, not dimensions from the drawing. The original model approximates the aft endpoint at the aft perpendicular.

## Verification

The [reading table](../data/evidence/macro-profile-checks.json) contains 288 exploratory readings and a second pass of 135 readings at other stations. These are selected strokes from full-resolution source strips. They test interpolation on the same two drawings. The two drawings may share design information. Neither is an independent as-built survey. The first pass retains a coaming and two uptake junctions as labelled exceptions. The second pass keeps the F step in the totals.

| Verification set | Previous median | New registration alone | Live median | Live 90th percentile |
| --- | ---: | ---: | ---: | ---: |
| NARA, 54 points | 11 cm | 11 cm | 7 cm | 15 cm |
| Plate III, 81 points | 37 cm | 10 cm | 6 cm | 14 cm |

The worst midpoint deviation over 4 m of profile paper drops from 67 to 3 cm and 35 to 4 cm respectively. The tank-top comparison, previously pinned, now misses by up to 8 cm. The three verification discrepancies over 20 cm are all on Plate III at F between G and E bulkheads. They are 40, 48 and 55 cm low. NARA also shows a lower run. The current bunker roof has a local step. Check transverse extent and stair landings before changing the F floor. The absolute heights and edge identities of the aft orlop remain open. Other plan distortions from the [previous audit](registration-audit.md) are outside this profile pass.

Run `node tools/check-macro.mjs` for the current comparison or add `--json` for individual readings. Run `node --test tests/macro.test.js` and `node tools/audit-registration.mjs --check` before promotion.

## Migration checks and conflicts

[The accepted fit](../data/accepted/macro.json) stores the two station tables, marked keel samples and scales with the review receipt. The joint solve treats those projected pixels as fixed measurements. Observations still contribute to shared geometry and report their differences. A new stair, casing or floor reading cannot flex either profile. Both the galley and turbine floor are comparisons now. The boiler section uses the common grid. The 3D comparison isolates the deck curve change on the same footprints. The Before drawing uses the former paper grid saved at 0.1 mm resolution.

At revision 234, the largest D–G changes were 10.7 cm lower at 40.5 m and 24.3 cm lower at 219.0 m. The largest fore-and-aft change in a shared box wall was 4.5 cm on uptake 3. No deck-plan observation moved over 10 cm. On the profiles, 72 NARA and 40 Plate III observations moved more than 10 cm along at least one vertex. These include previously bent paper and the free ends of marks. The print correction alone is insufficient grounds to move the physical hull.

The six structural groups rebuilt from their saved settings. The forward C–D flight with 16 assumed risers changed from 176 to 190 mm each. In the No. 5 draft the available height fell from 2.38 to 2.29 m. The opening stayed 1.22 by 1.95 m. The aft tunnel draft stayed on its independent flat. The four earlier stair units have 18 positive deck rises. Shared walls and mesh fold checks reported no conflicts. This does not establish continuous clearance for every object.

### Open evidence

| Location | Measured disagreement | Interpretation to check |
| --- | --- | --- |
| Plate III stern tip | 96 cm aft of the model, compared with 16 cm on NARA | Outside the aft perpendicular. The marked projecting edge and the extrapolation of P–AP both need checking. Retain the length and hull. |
| Grand Staircase at F | Ink 42 cm below the general surface | The lower run continues into the stair drawing. Its transverse extent remains open. |
| Aft Grand Staircase | The former 38 and 48 cm profile misses are now within 8 cm | See the approved relative run below. The narrow strip next to the casing remains separate evidence. |
| No. 2 hatch at G | Reading 41 cm above the model | The point lies between two heights immediately beside a step. Follow the longer deck stroke separately from the rim. |
| Switchboard and orlop | Turbine G lower stroke up to 43 cm low, aft flat readings 17–22 cm low | Separate paired strokes and the level each represents. At N the lower orlop stroke remains about 62 cm below the assumed surface. |
| Firemen’s tunnel | The earlier roof readings are 12–21 cm below the nominal roof | Establish which face is drawn before moving the roof. |
| Stores stair, port | The legacy E and G symbols are 1.56 m apart across the ship | Multiple flights in the reference layer. Do not promote this average as a common shaft. |

The [review identity map](../data/evidence/scope-map.json) associates the exact release inputs with the unchanged calibration decisions. A changed digest invalidates the association.

## F deck and stair opening

The [12 approved readings](../data/accepted/structure-run.json) and [three qualifications](../data/accepted/structure-run-notes.json) distinguish floor height from plan boundaries. Use the difference between the observed floor and general F at NARA pixel 8236,3490 once. The two views of the stair are the same source. The [live assembly](../alignment/live-alignment.mjs) carries this local drop of about 41 cm with the deck. The F to E flight keeps its plan, counts, landing fraction and E attachment. The new bottom and landing are about 11.09 and 12.42 m above keel. The original registration audit still compares its control with general F.

The approved traces are comparisons on the master sheets. The G and orlop corners do not supply a transverse width for M. The paired orlop strokes remain separate at N. At No. 2 the old G point is beside a raised lip. Retain it for historical comparison and use the longer run beyond the lip to assess the floor.

The [F edge review](http://localhost:5220/deck-fit.html?review=f-edges) was approved at version 14. The [measurements](../data/evidence/f-edges.json) retain the previous fits. Rebuild the checks with `node tools/check-f-edges.mjs` and regenerate the native windows with `node tools/f-edge-windows.mjs` if needed.

The [published geometry](../alignment/published-edges.mjs) centres the last drawn 1911 F tread (1.763 m) on the existing landing axis. It keeps the local foot position across the ship and the accepted rise and count. The 2.26 m NARA projection and the lift wall remain separate observations. The floor opening is still unresolved. Each bunker roof section follows the step at G or E and the F deck elevation. Its ends use the mean offsets from the step in the two profiles. These are longitudinal sections drawn in the centre plane. The cross-ship extent is unknown. All 24 traces remain available in the master drawings.

## Approved stair junctions

The [12 readings](../data/accepted/stair-junctions.json) are preserved with the [earlier fits](../data/evidence/stair-junctions.json). Run `node tools/check-stair-junctions.mjs` to reproduce the survey. The [published stairs](../alignment/published-junctions.mjs) follow the same parent openings in the viewer, master plans and exported reconciliation. The master keeps all 24 traces as comparisons. Historical paper registration is unchanged.

* The two NARA profile runs from floor corner to turn give a mean of 2.726 m. Starting at the aft Grand foot gives a shared B and C turn at 91.934 m from AP, 40.5 cm aft of the old turn. Rebuilding the fan and both returns preserves the outside opening. The withheld B and C NARA posts are 8 and 3 cm away. The 1911 posts remain farther forward. Keep the strip beside the casing separate.
* The D–C flat is at row 3192, 32 cm below the earlier diagonal mark. Its measured height is 18.105 m. The E–D flat is at 15.144 m. Relative to the reviewed deck heights at the lift these represent 47.397% and 47.341% of the two rises. Their mean carries both landings with their decks. This lowers the former model by 21 and 4.5 cm respectively. Counts and directions are unchanged.
* D and E put the roughly metre-wide small stair on opposite sides of M. The lift edge shifts too. E and F agree on the through wall to within 2 cm. Keep M and the lift in place. The printed symbol does not establish which way the small stair climbs.

## Forward third-class stairs and No. 2 hatch

The [12 approved readings](../data/accepted/forward-bank.json) span C through G. Run `node tools/check-forward-bank.mjs` to verify the [paired measurements](../data/evidence/forward-bank.json). Both the stair and No. 2 hatch are withheld from the independent plan fit. Native coordinates come from the Review 09–14 windows. The profile uses the calibrated keel and stations. The earlier alignment remains available in the 3D comparison.

The forward hatch edge reads 220.94–221.06 m on all four plans against 220.93 m in the model. On C the gap to the first starboard bar is 2.14–2.17 m. On F and G the corresponding gaps are 0.88–0.89 m. The earlier model used 1.49 m. The G plan ends at 224.56 m while the NARA slope ends at 225.63 m. The F symbol is about twice as wide as the G symbol. These observations constrain different aspects of the stairs. The [published assembly](../alignment/published-bank.mjs) uses the NARA profile to measure the runs and offsets from the No. 2 rim. The three upper rises share a 3.49 m run starting 1.50 m beyond the hatch. The lowest runs 3.03 m starting 1.77 m beyond it. The earlier F endpoint used the edge of the sloping pair rather than the new mark between them. With the local rim as the parent the new G flight starts about 30 cm forward of that earlier reading. The disagreement with the plan symbols remains visible.

The mirrored D dividers set the upper centres and the inboard edge fixes the 2.38 m width. G keeps that edge and uses the mean of its two measured spans (1.25 m). Its far inboard corner agrees within a centimetre. Directions and counts come from the earlier review. The model, openings and master lines use the same rebuilt flights. At the sampled deck corners the smallest hull gap is about 78 cm. This check does not prove clearance of continuous geometry. All 24 traces remain available on the master sheets. The original registration has been preserved.

## Aft hatch limits and cargo access

The [approved review](http://localhost:5220/deck-fit.html?review=hatch-limits) checks the No. 4 wings down to G, the [Plate V overhead convention](references/plate-v-hatches.md) and the independent outline under No. 5. Run `node tools/check-hatch-limits.mjs` to reproduce the [readings](../data/evidence/hatch-limits.json). No. 4 and No. 5 are withheld from the independent axes. B on NARA is beyond the last aft control. E to orlop use N itself, so a nearby edge cannot independently validate N.

At No. 5, compare the orlop inner faces to G. The aft wall is 8 cm farther forward. The forward wall is 62 cm farther forward. The old registration brought both ends within 2 cm. The [enclosure](../src/ship/hatchAccess.js) follows O and the two decks with a separate 4.14 m by 5.44 m inside outline. The centreline and matching walls are modelling assumptions. Estimated wall depth is 42 cm. The two jamb spacings give a common 1.26 m opening. A [swing door](../src/ship/swingDoor.js) tracks its hinge, side, wall offset, clear opening and host floor. Moving both leaves tests the proposed inward swing. The 1.95 m height and initial display angle are provisional. The [approval](../data/accepted/hatch-limits.json) is recorded. Review 10 remains separate.

[Publication](../alignment/published-hatches.mjs) releases the original orlop wall box before solving. Its source pixels remain available. No. 5 now spans C through G, and its exported openings use the same footprint. The orlop under it stays intact. The No. 4 pair is unchanged. All 24 readings are comparisons on the master drawings. The door leaves and wall segments use the same dimensions in plan and 3D. The opening above is wider than the inside of the room by about 14 cm and its aft edge sits about 25 cm farther aft. The survey does not establish how the rim bears on those walls.

Run `node tools/check-hatch-publication.mjs` for the change against the previous publication. Only the orlop trips the displacement screen. The 83 cm peak lies at the released forward wall. At that wall the bend over a four-metre chord falls from 60 cm to under 1 cm. Both inner faces land within 3 cm of their independently projected positions. The largest coordinate change among retained observations is 2.89 cm. The standard audit still measures the historical registrations against their own baseline.

## Stern tunnel limits and the aft orlop

The [12 drawing checks](http://localhost:5220/deck-fit.html?review=tunnel-limits) return to both flags in Review 14. Run `node tools/check-tunnel-limits.mjs` to verify the [recorded projections](../data/evidence/tunnel-limits.json). The original pixels remain fixed. The side view compares the pre-calibration grids with the separate keel and vertical scale of each profile. The plan comparison uses the registered tank top and orlop versus axes fitted without tunnel marks.

Aft of O the profiles differ by 3 cm on average. Forward of O the single dashed line on Plate III differs from the upper NARA stroke by 5 cm on average and from the lower one by 26 cm. Both upper runs fall about 19 cm over their sampled lengths. All five runs depart from their own end chords by less than 3 cm at the measured points. These are comparisons between drawings. They cannot identify which face carried the cargo or prove the structure was built at the printed height.

The [approved readings](../data/accepted/tunnel-limits.json) now drive the [published roof](../alignment/published-tunnels.mjs). The ivory comparison averages the end chords of each drawing at the parent stations. This gives 5.97 m just aft of O, 6.68 m just forward and 6.46 m at N. The original blue 6.80 m line is retained for comparison in the review. No extra paper controls are used. The tank top and orlop use O and N as controls. Aft of O they extrapolate. The short cargo return is around 12.2 m from AP on the orlop, close to both elevations. The tunnel closure below is around 17.0 m from AP. These lines should stay distinct. A line continuing beyond N cannot establish a cut through the bulkhead.

The [model](http://localhost:5220/index.html?feature=Stern%20tunnel%20divisions) takes the return and closure as separate offsets from P. Port and starboard dividers share measured half-spans at the closure, O and N. The five faces terminate at the tank top and at their own roof limits. The lowest measured clearance to the hull at the floor is about 93 cm across the sampled runs. No. 6 remains an overhead reference, with the watertight flat continuous. No shaft position, access cut or detailed plating is inferred. Reviews 10 and 14 retain their original separate draft decisions.

The wall feet under No. 5 follow the slope. Each rigid leaf clears the higher jamb and has a level sill at 6.61 m. In the export, use the eight corners in each access section for the wall shape and the orlop runs for the station-specific level. The portion between N and M is a provisional interpolation to the approved switchboard shelf at 6.34 m. The earlier continuity checks support matching the ends. They cannot establish the material or transverse extent of that surface over the electric plant.

## Approved electric engine room

[12 checks](http://localhost:5220/deck-fit.html?review=electric-bay) use Plate V, the NARA profile and the [full resolution Figure 122](../evidence/magazine/pages_full/p0302.jpg). The [1911 text on p. 108](../evidence/magazine/pages_full/p0301.jpg) describes an approximately 63 ft long, 24 ft high compartment, four main generating sets and a gallery at orlop level. Figure 122 is design evidence for the sister ships. Its three views and the general arrangement are related sources. The cross-section lacks a known station and viewing direction.

Run `node tools/check-electric-bay.mjs` to reproduce the [paired readings](../data/evidence/electric-bay.json). Compare two single scales with N held fixed, using either the inner or outer wall at M as the forward end of 63 ft. The former misses the first and second tank divisions by 9 and 5 cm, the latter by 37 and 54 cm. The starboard forward machine end agrees within 2 cm on the inner fit. None of these checks set the figure scale. The height datum uses the local tank-top stroke. Figure 122 has no previous master warp. The original registered coordinates of Plate V remain in the report.

The [accepted readings](../data/accepted/electric-bay.json) and [published assembly](../alignment/published-electric.mjs) combine four approximate base outlines on Plate V with a common bed height read from the section. Each pair follows its own bulkhead. The upper extent of the stepped wall at M out to the shell is inferred. The return at M uses the local orlop endpoint directly because the stern flat already includes the drop. The machinery, steps and transverse section are comparisons only. One tank divider trace reaches 2.01 m outside the existing tank-top breadth in projection. The hull widens above that floor. This discrepancy and the diagonals crossing the tank edge are reasons to withhold the vertical partitions and shaft routes until the section is understood.

## Rules for downstream work

1. Keep scan pixels, chosen feature identity and any documentary dimension as evidence. Avoid using a result as an input to the fit that verifies it.
2. Give the ship frame responsibility for station and level lookups. A bay names the bulkheads and deck surfaces it depends on. Store local constraints on its components. For example, a section can fill a bay with two setbacks, a room can sit a fixed distance from the forward wall and a fitting can refer to that room. A fitting can have its own trim.
3. Use insets for dimensions that may stretch. Use fixed sizes from a named edge or centre for manufactured objects. A moving parent carries its children. A short interval raises a conflict with the full component path and axis. Never silently shrink a door, tread or furnishing.
4. Compile the same input for the plan, elevation, meshes and checks. [Relative layout](../src/ship/relativeLayout.js) resolves axis-aligned spans and deck references. The earlier cargo draft follows the surveyed No. 5 opening. The published enclosure uses the orlop wall measurements and the same orlop and G surfaces. Rebuild a measured anchor from its master when that measurement changes. The demonstration of a room, fitting and trim lives only in a test.
5. The six groups 09–14 use the live frame and support a previous frame for comparison. Their current dimensions, directions, settings and review status remain inputs. C–D stair rises change automatically while counts remain provisional. Older groups still use direct surface lookups. The relative layout compiler does not yet own all surveyed X/Y anchors. The layout compiler checks spans at the support station. It does not certify hull clearance, doors in motion or continuous surfaces between stations.

A future change to reference geometry should rebuild affected parts, compare the two versions, record the deltas and route conflicts for review. Keep accepted evidence and derived meshes separate throughout.
