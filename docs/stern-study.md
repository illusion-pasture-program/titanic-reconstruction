# Stern and rudder · revision 234

[Open the five checks](http://localhost:5220/stern.html). [All five were approved](../data/accepted/stern-study.json). The [live model](http://localhost:5220/index.html?feature=rudder%20blade), master profile overlay and profile export use [one compiled blade](../src/ship/rudder.js). The pre-review blade remains available for comparison. The tables below use “Live” for the state at review time. The local post ruler stays out of the master grids.

## Follow-up decision · lower curve in service

The model uses the manual’s lower curve. The [live blade compiler](../src/ship/rudder.js) retains the NARA shoulder through the reading at (1385, 3520), about 9.96 m above the keel. It joins the manual at (309, 817) and passes through all eight original lower measurements. Four further readings carry the edge under the last hinge to (548, 1296.8). Shape-preserving interpolation avoids a second bulge near maximum width. The last short return to the mounting edge is inferred.

The widest reach from the post is 4.624 m. The 1911 issue gives 15 ft 3 in (4.648 m) for the width. The difference is about 2 cm if both measures start on the same face. The mounting edge of the live slab remains 30 cm aft of the post. The proposed assembly fills the connection. Plate III still turns inward earlier and differs by up to 50 cm at the seven sampled lower rows. The six launch-photo readings give a mean absolute gap of 2.4 native pixels for the updated outline. The manual-only polyline below used fewer points and linear interpolation. The photograph informed the choice of curve and no longer serves as a blind check.

## [Next review · rudder assembly](http://localhost:5220/rudder-fit.html)

Four visual checks cover the rib spacing, hinge pairs, taper at the third rib and heel support. “Whole assembly” adds the existing hull through bulkhead P. Use the [reference index](../evidence/RUDDER_AND_STEERING.md), [measurement plot](../evidence/stern/elevation.svg), [heel schematic](../evidence/stern/heel.svg), and the 1911 [dimensions](../evidence/magazine/pages/p0216.jpg) and [Fig. 17](../evidence/magazine/figures/p0213_fig_17.jpg). Olympic comparisons are for class features.

* The rib centre rows are midpoints of paired strokes on page 41. Matching only the outer ribs to Titanic's launch photograph leaves the middle three within 0.7 native pixels. The earlier silhouette test below used separate approximate centre readings. No photo measurement changes the assembly.
* Heights use the manual's load line, scale and ship draft. The pin and shaft diameters use the 1911 text. The 32 cm pivot offset, fixed seat depths, post cross section, pin caps, taper between sections and heel shape are inferred. These overlapping display solids establish the arrangement only. They do not verify manufacturing joints, steering motion or clearances.
* The NARA underside at (1545, 3900) and (1565, 3911) gives the slope from the aft end of the support to the post. The fixed keel rise sets its elevation. At the post, NARA reads 48 cm and Plate III at (870, 2856) reads 48 cm. The model reads 51 cm. Approximately 45 cm farther forward the two profiles give 34 and 33 cm, compared with 39 cm in the hull. The manual gives about 86 cm at the post. Its unscaled page 28 supplies the arrangement only. The master grid stays fixed.
* From stock head to heel, the manual spans about 20.03 m at the printed scale. The 1911 article gives 78 ft 8 in (23.98 m) overall. Starting that length at the visible heel would put the top above the modeled B deck, while the manual ends near C deck where the steering gear is drawn. The preview ends 26 cm into the counter. No new hole or internal stock has been assigned to the decks.
* Run `node --test tests/rudderFit.test.js tests/sternStudy.test.js` and `node tools/audit-registration.mjs --check`. Feedback and approval for this proposal use the separate `rudder-fit` endpoints. The live ship keeps the revised outline pending review.

## Comparison of the upper and lower profiles

The [upright readings](http://localhost:5220/stern.html?check=bend) identify a real residual on both drawings. The hull model carries the outermost station up the entire upright. The short overhangs on Plate III extend beyond the face between them. The ink at the sampled face is 19 cm forward of the teal line on Plate III and 23 cm forward on NARA. This is a comparison under the post ruler. It does not establish a 20 cm plating offset on the ship. Moving the entire stern to meet that line would also move the bend and the overhangs. No hull, length, tie or grid was changed.

[Compare the launch measurements](http://localhost:5220/stern.html?check=blade&photo=1). The caption on printed page 41 identifies Titanic just before launch, 31 May 1911, photographed by Harland & Wolff. The [photo check](../src/ship/sternPhoto.js) uses the apparent post, maximum width and visible height. It holds out six positions below the lower dark brace. The outlines are reversed horizontally to face the same way as the photograph. Neither the paper nor the photograph is locally warped.

| Lower curve | Mean absolute horizontal gap in source pixels |
| --- | ---: |
| Previous blade | 31.6 |
| Approved NARA trace | 15.1 |
| 1911 Plate III | 18.2 |
| Manual p. 41 | 3.0 |

The manual follows the later turn toward the heel more closely in all 108 combinations of the stated placement variations. A separate height check aligns the first and last light stiffeners on the manual and photograph. The three intervening stiffeners then miss by at most 1.1 pixels. With this height placement, the manual and approved trace miss the disputed edge by 1.4 and 13.3 pixels respectively. The rib check assumes the manual depicts the stiffener spacing correctly. These are different readings of one oblique view. Edge points near scaffolding are approximate, the camera is unsolved and the actual heel is partly hidden. The result supports a fuller lower curve but cannot justify a specific adjustment in metres. The original review therefore retained the NARA outline pending the follow-up decision above.

The 1911 *Shipbuilder* [Fig. 17](../evidence/magazine/figures/p0213_fig_17.jpg) shows the stern casting arrangement for the two ships. It also shows five light transverse features and a rounded heel. The issue describes both ships, so this figure does not provide an independently identified view of Titanic at launch.

## What the 96 cm measures

The 1911 Plate III mark at (501.6, 1949.8) lands on a short projecting lip. The straight face below it passes through (514, 1970). Using the live horizontal scale, the change in edge accounts for 34 cm. The live projection also carries the vertical through the aft perpendicular straight up the paper and extrapolates a short, unusually compressed interval from the perpendicular to bulkhead P. The top of the post on this scan leans to the left.

For a diagnostic comparison I measured the tilt from six samples in the lower part of the post. The longitudinal scale comes from the median pixel spacing per metre over P–O, O–N and N–M. Those three spans give 38.02 px/m on Plate III and 40.70 on NARA, compared with 36.23 and 39.84 at the last interval. The keel and vertical scale stay fixed. The top of the post, projecting edge, face and bend do not participate in this trial. The bend is the corner where the sloping underside changes direction. Its model position already draws on the NARA profile.

Signed differences below are ink station minus model station in centimetres, positive forward. The earlier grid is the pre-calibration snapshot. The trial is a ruler on the original pixels only. Using it as an unrestricted replacement grid would displace existing controls.

| Drawing and reading | Earlier grid | Live | Trial |
| --- | ---: | ---: | ---: |
| Plate III · lip | 0 | −96 | −13 |
| Plate III · upright | +34 | −62 | +19 |
| Plate III · post, upper sample | +31 | −26 | 0 |
| Plate III · bend | +81 | −75 | −9 |
| NARA · original tip | 0 | −16 | +17 |
| NARA · upright | +10 | −9 | +23 |
| NARA · post, upper sample | +3 | −7 | 0 |
| NARA · bend | −32 | −35 | −10 |

The old zero at the tip was imposed. The trial performs worse at NARA’s upright. Neither result establishes an as-built length. The B and C plans on Plate IV show rounded aft limits near column 380. NARA B and C show them near 1189 and 1196. The C plans show the steering gear inside those limits. They provide context but no independent identification of the perpendicular to centimetre precision. Retain the overall length and the current hull. Keep the original discrepancy in the audit.

## Blade comparison

[Native readings](../src/ship/sternReadings.js) retain the coordinates of all samples. [The outline generator](../src/ship/sternStudy.js) derives the trailing edge from 27 NARA samples. It interpolates to the live top and extends the last short segment to the live bottom. It retains the front edge, the thickness and the heights. The 3D comparison uses the same two outlines as the paper view. Neither the other profile nor the manual contributed blade points to the new shape.

Mean absolute horizontal gap in centimetres, using the same registration for both outlines on each drawing.

| Check | Samples | Live blade | NARA trace |
| --- | ---: | ---: | ---: |
| Plate III upper | 8 | 67 | 6 |
| Plate III lower | 7 | 69 | 11 |
| Manual upper | 9 | 59 | 10 |
| Manual lower | 8 | 90 | 30 |

Peter Davies-Garner’s manual, printed page 41 contains the rudder drawing and a launch photograph. The earlier page shows Olympic. The book is a secondary reconstruction. Its 10 m bar spans 625 pixels. The load line fixes the vertical origin using the design draft, assuming equal scales within the printed figure. Using the forward edges of the hinge bosses is provisional. Substituting their centres, about 32 cm away, gives upper gaps of 91 and 22 cm and lower gaps of 58 and 18 cm. The ordering holds. The launch photograph was held out of the original outline fit and is tested separately above.

The original profile proposal left the hinge locations, stock, blade sections, stiffeners and actual hull connection for separate work. These readings test a traced outline against related drawings and cannot certify clearance or movement of the rudder.

## Reproduction

Run `node tools/stern-windows.mjs` to extract the two 1:1 source windows with matching full-resolution source plates and FFmpeg (see [Sources](../SOURCES.md)). Run `node --test tests/sternStudy.test.js` and `node tools/audit-registration.mjs --check` for the geometry and regression checks. The decision and feedback use the separate `stern-study` review endpoints. Raw pinned coordinates are authoritative on the named plate or the measurement plot.
