# Independent structural reviews 09–14

[Open the queue](http://localhost:5220/index.html?review=queue) with the local Vite server running. Each group can be checked independently.

| Review | Checks | Active ties | Decision |
| --- | ---: | ---: | --- |
| [09 · Forward hatches](http://localhost:5220/index.html?review=forward-hatches) | 3 | 36 | Three existing footprints. Decide which levels have coamings only and which have continuous sides. |
| [10 · After hatches](http://localhost:5220/index.html?review=aft-hatches) | 3 | 18 | No. 5 shares its forward face with the existing stair. No. 6 is farther aft. Check the end of each trunk and the uncut orlop below G. |
| [11 · No. 4 wings](http://localhost:5220/index.html?review=wing-hatches) | 3 | 64 | Two openings related by reflection across the ship centreline. Check offsets, wall spans and lower limit. |
| [12 · Forward third class](http://localhost:5220/index.html?review=forward-third) | 4 | 43 | Paired upper banks, a starboard continuation and an inboard final flight. The profile suggests climbing aft. |
| [13 · After third class](http://localhost:5220/index.html?review=aft-third) | 4 | 32 | Four lanes at C, a narrower bottom flight and an ascent toward the bow. |
| [14 · Stern tunnels](http://localhost:5220/index.html?review=stern-tunnels) | 3 | 3 | The two partitions and short closing wall sit between the existing tank top and stepped flat. |

## Review workflow

Q moves up and A moves down. Hold Space to hide the drawing overlay. Use Original scan for unwarped pixels and Aligned to compare the fit before and after this review. Full plan opens the master drawing in a read-only preview. The review and its preview use the accepted baseline through 08 plus that one proposal. They exclude the other five decisions even if some have been approved.

Adjust offers dimensional controls and a Paper tab. Click a paper dot to exclude or restore the reading, or drag it along its axis. Use Undo, Redo and Reset before approving. The shared hatch footprints remain controlled by the original master marks. A lit interval in a hatch wall editor means the sides run down to the next level. Blue deck strips show local context. They are not additional full decks.

Use P to pin feedback on the drawing or model. Confirm records one check. The checklist offers approval only after every check has been confirmed and saved. Reopen withdraws that group from the master, leaving its edits and notes available. Drafts and notes live in separate files under data/reviews. The publication record for each group lives under data/accepted.

## Evidence and limits

The 1911 Shipbuilder plates describe the Olympic and Titanic design. [Page 121](http://localhost:5220/evidence/magazine/pages_full/p0314.jpg) supports the hatch numbering and the split No. 4 arrangement. Plates IV and V supply the deck plans. Plate III provides a second profile for the stern. The separate NARA 5722336 plan and profile provide independent comparisons. The windows in evidence/structures retain native pixels. Regenerate them with `python tools/structure-windows.py` using the source paths in data/evidence/plan-registration.json.

* No. 2 meets the orlop step at C. Its original aft face differs from the bulkhead by roughly 4 cm. The common footprint stays intact and the orlop height uses the forward side.
* [Plate V hatch convention](references/plate-v-hatches.md) records the source-specific rule for the overhead outlines. The proposed No. 5 orlop space has two clear openings to refrigerated cargo. Both use the same offset and width. The orlop remains intact by default.
* Stair symbols can be shorter than the run in profile. Plan ties use the symbol centre along the ship and its side edges. The profile supplies independent endpoint and height readings. The after stair uses the project's British report transcription of 16 ft for the treads inside the wider marked opening. The F symbol is offset and reduced, so only its longitudinal centre contributes a tie there. Riser counts, clear widths, rails and individual lane arrangements remain interpretations.
* Both elevations show the step at O. The two runs are traced separately, using the lower edge underneath the insulated room on the NARA profile. The 55 elevation readings, four station positions and six measurements at O and N on the tank top are comparisons only. Only the three measurements of the new closure constrain the sheet. Review 10 also leaves both disputed orlop heights out of the fit. See the [registration audit](registration-audit.md). An aft vertical lies about 1.25 m forward of P in both. Its longitudinal position is excluded pending identification. The drawings do not justify modelling the exact shafts, bearings or door cutouts. The crew centre stair and the short companionways abreast of the bunker hatch also remain unresolved.

## Independence and verification

Each model is built from its own definition and edits against the same earlier solution. The master fits all approved readings together in a fixed order, protecting established control axes. Shared paper can move when the set of active ties changes. Other groups' physical dimensions, readings and receipts do not depend on that movement. A small residual checks registration only.

The local ship replaces the corresponding generic hatch boxes only after approval. The export replaces the affected legacy apertures, keeps the other openings and includes the active models, controls and receipts. Reopening restores the prior representation. Openings constrain deck plating in the walk.

Run `node --test tests/structuralReviews.test.js` for the new checks. The tests use temporary decision files. With all six groups included the default fit uses 196 new ties and keeps 67 additional readings for comparison. Run `python tools/check-review-scans.py` with the server running to exercise partial downloads during resize. The check uses Edge through Python Playwright.
