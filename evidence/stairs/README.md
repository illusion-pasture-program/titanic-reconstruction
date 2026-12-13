# Review 06 · Passenger stair connections

Open [the review](http://localhost:5220/index.html?review=stairs). Each check covers one climb between two deck surfaces. Q moves up, A moves down. Use the deck selector to compare the two ends of the same climb. Select **Profile** and **Stack** to see every landing at once. All arrows point uphill.

## From crop to full plan

**Aligned** projects the native scan through the registered sheet mesh. The model stays in ship coordinates at equal scale along both axes. **Before ties** keeps the previous full-sheet registration for comparison. **Original scan** opens the unwarped pixels. Feedback pins retain their native scan locations.

[Full plan](http://localhost:5220/alignment.html?deck=nara-a&stairs=grand&preview=stairs) opens the last saved draft in a read-only preview of the master drawing. Toggle **Apply stair ties** to compare the registrations. **Show stairs and measurements** controls the overlay separately. Use **Fit** for the whole ship or select the other stairwell to inspect it. Try the comparison divider with another drawing of the same deck.

The joint fit uses one soft observation per enabled measured axis. After that fit the registration enforces the straight measured spans locally and protects existing ties. Intermediate samples receive no extra votes in the joint fit. A small residual on a fitted measurement does not establish historical accuracy.

## Evidence and limits

* The Shipbuilder, Midsummer 1911, describes Olympic and Titanic before Titanic entered service. Use this as contemporary design evidence. The engraving of the Grand Staircase and descriptions of fittings cannot certify the state of Titanic in April 1912.
* Magazine scans [259](../magazine/pages_full/p0259.jpg), [260](../magazine/pages_full/p0260.jpg) and [300](../magazine/pages_full/p0300.jpg) describe the forward staircase from Middle (F) to Boat, with three adjacent passenger lifts serving E through A. The deck-to-deck height in this model is about 16.85 m (55.3 ft). The article's description of over 60 ft leaves the architectural endpoints uncertain. We have retained the ship's deck surfaces. The stated 16 ft width guides the broad foot of the stair. The envelope of both returns follows the marked lift bank.
* [Fig. 73](../magazine/figures/p0261_fig_73.jpg) suggests flared nosings and the central rail. [Fig. 76](../magazine/figures/p0264_fig_76.jpg) supplies a larger plan and two uphill arrows. Its caption places reception on C, in conflict with Plate IV and the profile. Only use it for the shape of the reception stair.
* [Scan 288](../magazine/pages_full/p0288.jpg) distinguishes the seven-level second-class stair from its six-stop lift. [Fig. 112](../magazine/figures/p0291_fig_112.jpg) gives a view of the side rail. The trunk is shown as marked, with no assumption about doors or calls.
* Plates III, IV and V provide the 1911 plans. NARA 5722336 provides separate plans for Boat through C and a longitudinal elevation. Compare the UP and DOWN labels in particular on A through C. The profile constrains the landing fractions and slopes. It cannot distinguish port from starboard on its own.
* On the forward Grand, ascend forward then out to both sides. The E central run is straight. The smaller F connection crosses toward port and turns aft. This last route is an interpretation of Plate V, the port strip on E and the dashed profile. The transverse run starts about 1 m aft of the E projection before registration. Inspect **Before ties** on [F to E](http://localhost:5220/index.html?review=stairs&check=grand.F).
* On the second-class stairs the starboard flight climbs forward. The landing crosses ahead of the lift and the port flight climbs aft. The lower levels inherit handedness from the labelled plans above. The short visible run on E leaves its continuation uncertain. The unconstrained landing would pass through M by about 13 cm, so the shared forward edge uses the marked bulkhead station. The gap control allows a setback.
* Individual riser counts, nosing curvature, rails and the local deck aprons in the review are schematic. 

## Repeating the measurements

Run `python tools/stair-windows.py` at the project root to export the native windows from the registered scans in `data/evidence/plan-registration.json`. Each PNG retains the original pixel spacing. `windows.json` gives its upper-left corner. [stairAnchors.js](../../src/ship/stairAnchors.js) contains full-sheet pixel readings, deck-level medians, unit geometry, flight directions and registration. Coordinates are metres forward from AP, port positive and Z up.

At workspace revision 234 the two units contribute 176 measured constraints on 11 plans and one profile. The solver fits the measured axis of each edge while guarding the prior registration. The tests check positive triangle areas, displacement below 0.1 mm at prior constraint points, and the contacts between steps, landings and deck levels. The maximum residual on the proposed ties is about 3 cm. These numbers describe the fitted registration only.

**Adjust → Stairwell** edits common dimensions. **This rise** changes counts, landing height, direction and any fan geometry. **Paper** edits a reading along its measured axis. Click a dot to exclude or restore it. Inspect the before and after residuals under **Evidence**. The reference dimensions stay fixed when correcting paper so that an individual reading cannot silently resize the entire stairwell.

Drafts and pinned feedback are saved under `data/reviews/stairs-draft.json` and `data/reviews/stairs.json`. Approval saves a versioned decision in `data/accepted/stairs.json`. The master alignment, ship and reconciliation export all read the same decision. Reopening withdraws the ties. Unrelated later marks can accumulate without discarding approval. Changes to the parent lift or M marks, source registration or stair rules require review again. The original workspace observations remain intact.
