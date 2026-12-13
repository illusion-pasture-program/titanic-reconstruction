# Stairs and landings · working assembly

[Seven decisions](/access.html) · [Whole ship](/access.html?view=ship) · [Working bay atlas](/bays.html?access=1&bay=K-J&deck=E&feature=stewards-D) · [Published atlas](/bays.html?bay=K-J&deck=E)

This pass follows the [accepted escape study](../data/accepted/escapes.json) and [inter-deck inventory](../data/accepted/interdeck.json) at revision 234. It retains the court, restaurant shaft, upper turbine trunk and proposed A and B returns. The working assembly adds **43 straight flights with 545 trial treads**. It reuses seven open B edges. The 36 proposed openings remove 89.88 m² in horizontal projection from eight levels. The published ship is unchanged.

## Reviewing the trial

The [working acceptance](../data/accepted/access.json) records all 43 flight decisions. [Replay](../src/ship/acceptedAccess.js) verifies the preserved envelope, inventory, escape and stair chain without requiring the local notebooks. It leaves master publication separate.

**NARA C at the firemen’s mess.** Rechecking the reported port offset against NARA 5722336 puts the two rails near rows 9472 and 9525. The former box reached down to the passage wall. The new strip rectangle spans columns 7202.5–7280 and rows 370.5–410. The [orange reading](/access.html?run=fire-p) now follows the stair. The largest corner difference to the trial increases from 13 to 21 cm. Starboard and the short D symbol were checked independently. Both registrations and the prior reading remain in the export. No tie, cut, approval or passage width changed.

Each drawing has its own deck menu and up/down buttons. Click a drawing and press Q to go up or A to go down, keeping the same ship position and zoom. **+ Third plan** keeps both drawings and 3D visible while you inspect another level. [Try G, F and E together](/access.html?run=second-g&plans=G,F,E). Blue dashes alone mark the same position on a reference sheet. Only the source readings get orange marks. **Restore pair** returns the first two panels to the evidence for this question. Shift+Q and Shift+A jump to a nearby trial flight. The URL and notebook retain the chosen sheets.

The seven questions cover new decisions. The remaining 36 flights are available individually. Orange outlines follow drawing readings. The arrow shows the proposed uphill direction on both sheets, even on the upper sheet where the printed arrow may point down. **Model fit** overlays the shared opening in blue. **Connected** shows nearby levels. **Test reverse** changes only the selected flight and checks its two approaches and overlapping treads again. A comment made in reverse records that choice. A flag blocks acceptance until resolved. The batch decision accepts a working proposal only.

**Whole ship** has a clickable overview and five regional views. The green paths are floor tests. The six green door frames mark jamb locations with symbolic heights. **Checks** includes the original leads that still lack a trial, the large drawing differences and a JSON download of the current compiled coordinates. The export indexes each trial against the same climbs, floor faces, spans, cuts and bay parents used for display. It carries open routes separately. The published export is unchanged.

## What the geometry tests

| Group | Flights | Constraint and remaining uncertainty |
| --- | ---: | --- |
| Well ladders | 7 | Terminate at the actual poop, bridge or forecastle lip. The aft bridge pair inherits the reviewed mirrored placement. |
| Forward bridge | 4 | Two aftward climbs on each side. The opening on A and foot of the next flight leave 1.21 m between them. |
| No. 3 funnel | 2 | The A arrows indicate forward climbs. Port and starboard have different distances from the centreline. |
| Firemen’s mess | 2 | The C arrows descend forward. The trial uses the longer C bank clear of the separate round shafts. |
| Aft second class | 1 | The single G flight arrives forward under the port return. Overlapping tread surfaces are 3.28 m apart at minimum, compared with 1.43 m reversed. The long G bank and shorter F symbol need different interpretations. |
| Boiler wings | 3 | The first two numbered casings have a wall crossing in the reverse approach. These stairs are outside the machinery trunks. |
| Stewards | 5 | E to Boat has one transverse axis 55 cm aft of the most restrictive No. 3 rim, leaving a nominal 6 cm gap. Reversing one flight produces a tread conflict. B has a much shorter symbol. The direction and walk around the aft side are inferred. |
| Stores and mail | 6 | The lower stores flights share a projection. F and G turns use separate lanes. The D store run is separate across M. The mail turn favours G with a large residual on F. |
| Service and aft pair | 7 | Includes the narrow transverse run beside M, the court side stair, offices, two E to D flights and two port runs near the aft second-class stair. Door and landing readings inform direction. |
| Squash gallery | 1 | Transverse flight immediately aft of D. It keeps G and the adjacent court opening separate. The physical gallery structure is unresolved. |
| Forward promenade | 5 | Four upper lanes and one lower port flight. The E port pattern combines overlapping banks. Its orange perimeter shows the group. Lane boundaries there are assumptions. The lower F row remains a baggage lead. |

The [flight definitions](../src/ship/accessRuns.js) keep the strip pixels, deck references, model dimensions and orientation apart. Longitudinal offsets follow a named wall, existing lip, hatch or stair. The [compiler](../src/ship/access.js) reads endpoint elevations from deck surfaces. A fixed trial count of 12 risers at well edges and 14 elsewhere divides the rise, with the destination deck as the last step. The small printed bars do not reliably encode as-built counts. No headroom, historical tread specification or complete evacuation claim follows from a successful trial.

Every opening must be fully covered by its uncut parent first. The seven existing well edges must have zero coverage over the run. Area accounting explicitly measures the change in shell chords as stations are added. It is below 0.001 m² per deck. The check also covers the existing flights, the full tread polygons against the floor above, the full 60 cm approach strips on both ends of every new run, deckhouse edges and transverse divisions. A 2 m separation between overlapping tread surfaces is a screening value only. The hull, finishes, structure under treads and above openings, railings, door movement and obstructions still require separate checks.

The 18 floor paths include six E-door approaches, four stewards’ turns and eight other transfers. The six approaches use the same E lane beside No. 3 and the same stair foot. Moving from the near-rim detector mark to the stair centre removes the earlier loss of floor at the last bend. Support is checked across the full 70 cm band including turns. These paths do not model ladders inside machinery trunks. The 20 documentary links from the escape study remain outside the traversable network.

## Registration and remaining work

The original NARA and Plate III–V scans were compared with the strips, earlier fit and master grid. The April 1912 B plan shows the forward house edge but lacks usable tread marks there. A reading of this drawing cannot determine the bridge stair length. The detailed evidence view gives the worst single-axis corner residual for each registration and the largest displacement of a corner between them.

Twenty flights have a current mismatch or a registration change over 50 cm. Several refer to the same evidence. These are review warnings. No new tie or local warp was introduced.

- The two aft bridge ladders inherit the earlier B/C lip and spacing discrepancies. The starboard poop ladder has a smaller transverse disagreement. Both upper bridge starboard legs and the pair beside No. 3 have substantial registration sensitivity. The present close fit on A beside No. 3 cannot independently validate the grid.
- The two mess runs, aft second-class stair, stewards’ bank and D stores show unequal symbol lengths or large changes in fit. The D stores symbol moves about a metre. D at the stewards’ stair moves about 90 cm. Keep those as comparisons.
- No. 1 wing and the mail stair have offsets of about 80 cm and 1.08 m on E and F respectively. The earlier fit leaves similar differences. The court side and the inner aft service stair also disagree. The trial gives priority to keeping the transverse wall clear and maintaining the paired turns.

Nine stair leads remain outside these flights. The aft iron ladders have search areas only. The dining bank at H and port pair at D need wall geometry. The crew bank, hospital flight, M crossing, L recess and baggage mark have unresolved identities, overlaps or endpoints. The court void, upper turbine and spiral base are already in the working geometry. The spiral flight itself, hoists, fittings and machinery escape ladders remain independent investigations.

Run `node --test tests/access.test.js`, `node --test tests/*.test.js` and `node tools/audit-registration.mjs --check`. A fresh checkout verifies the full published acceptance chain. When local escape events exist the live review also checks that notebook for the exact parent decision. Its own records use the inter-deck notebook with a separate unit and digest. Reopening the parent or changing its signed inputs blocks the working assembly.
