# Deck calibration trial

[Open the four checks](http://localhost:5220/deck-fit.html). The four readings were approved at revision 234, version 7. The live model now incorporates those readings. The full 15-sheet projection remains a separate trial.

## Applied readings

The [receipt](../data/accepted/deck-fit.json) identifies the exact pixels. The [amendment](../alignment/deck-readings.mjs) applies on loading the workspace and respects later hand edits. The comparison report retains the earlier fit for reproducibility. The live rebuild is available through `node tools/deck-replay.mjs --live`. The new [compatibility manifest](../data/evidence/scope-map.json) binds the rebuilt code and evidence to the original decisions.

- The live G opening widens from 16.45 m to 17.03 m. All seven wall links hold. L and the turbine platform stay separate. G peak bend falls from 91 to 54 cm over 4 m. F falls from 73 to 66 cm. Residual distortion remains substantial.
- D now records the right edge of the short flight at pixel 3241, 3540. The old reading at 3202 is the near landing edge. Forcing the right edge to the main station of M drove peak bend from 48 to 92 cm. The approved reading remains a comparison with a 1.06 m forward discrepancy. The height to which M is watertight and the alignment of a wall above that deck are different questions.
- The two Grand drawings and two third-class drawings retain their fore-and-aft readings as comparisons. The F Grand pair differs by 103 and 93 cm from the projected model. The forward third-class centres differ by 88 and 79 cm on F and G. These are measured on the live sheets. The trial values farther down the page use separate axes.

## Next review

[Bulkhead M at the switchboard](http://localhost:5220/deck-fit.html?review=wall-m) compares NARA and 1911 Plate III. On their accepted profile axes the middle faces land at 65.04 and 64.99 m from AP. The upper and lower lines return within 9 cm of M. Two plan strokes on G and the orlop agree within 30 cm using the trial axes between N and L, without using M as a control. The two profile readings may share a design source.

The trial section carries the face forward 1.01 m at F and back below the switchboard. The lower ledge averages 6.34 m above keel, 46 cm below the modeled orlop flat. Only the path is up for review. The drawing evidence has yet to establish transverse extent, floor connections or the identity of the D partition. The preview leaves the live wall and flat untouched. Rebuild the native profile windows with `node tools/wall-m-windows.mjs`.

## Reproduction

Run `node tools/check-decks.mjs` from the project root with Node 25. It rebuilds the pre-amendment and trial models in separate processes and checks the saved report. The trial alone redirects the solver's projection dependency to `alignment/deck-projection.mjs` using Node module hooks. The same solver, reviewed settings, shared walls, plate builders and stair constructors run on both sides. The trial passes the deck projection through the fixed datum path. No local stair or hatch adjustment can pull those grids. Profile projections retain the approved calibration.

With the [optional full plates](../SOURCES.md), run `node tools/check-decks.mjs --write` to regenerate the six native scan windows with FFmpeg and the report after reviewing changes. Source locations are in `data/evidence/plan-registration.json`. The review checks a digest of its inputs, windows and report. A changed build requires fresh answers. Run `node tools/audit-registration.mjs --check` separately against the published model. Its baseline stays intact.

## What the axes mean

- Longitudinal stations come from marked bulkheads where available. Each wall retains its deck-specific station, including stepped walls. A robust median estimates transverse slant. Between stations the map interpolates linearly. Outside, the last measured interval extends to the end of the sheet.
- D adds the two intact runs of M from the turbine review. B uses the forward poop break. Where walls are sparse, centres of the first and third uptake cores and available end hatches transfer stations from the approved profile. No. 2 is withheld. Boat and A are especially weak beyond the two casing centres. NARA and 1911 drawings remain separate.
- Each sheet uses a smooth fit to its marked centreline and a single transverse scale. Two midbody outer spans use the documented 92 ft beam as a proxy. A third tests repeatability. Rails, plating conventions and the tank top outline limit accuracy. The lower orlop fragment borrows the F/G scale. The tank top adds three centreline readings across a 104 m gap. Two more positions check the result.
- The report records station omissions, withheld checks, shifts at both ends, changes to 326 existing marks and the 374 deck readings produced by approved reviews. Readings include repeated features and separate axes. Mark shifts include drawing guides. They are not all movements of physical structures.

## Findings at revision 234

The largest departure from a 4 m chord drops from 90.8 cm to 4.9 cm. The existing hull's RMS discrepancy at 70 dashed-line points improves from 24.9 to 22.1 cm. Those marks contributed to hull construction. This is a consistency check. The geometry still has substantial uncertainty.

A paper seam crosses Plate V beside L. Omitting L predicts it 30–52 cm forward on four lower sheets. This common offset supports keeping the actual marked wall at its documented station. The G casing's saved port corner also misses the wall by 41 px. The trial reads the intact sides on E, F and G, centres the openings and preserves the G turbine platform. The resulting G opening widens by 68 cm. The two interior test sections on each deck still show a common side offset of 13–21 cm.

The E uptake outline flares. Comparing its centroid with an entire profile enclosure gave a misleading 1.83 m discrepancy at No. 3. Intersecting the traced casing with E puts the two inner edges within 22 cm there. No. 1 and No. 2 still have individual edge discrepancies up to 66 cm. The largest change to a compiled boiler opening is 21 cm. The firemen’s shaft margin falls from 8.3 to 4.6 cm. These require follow-up before publication.

The other questions distinguish the second-class landing edge from M, test the nearly 1 m offset on the Grand Staircase's F cross flight, and compare the paired forward third-class readings on F and G. The trial preserves those residuals. A confirmed shift in printed ink does not establish a real stagger. Check uninterrupted lift and landing geometry, the F bunker heights, end extrapolation and the remaining 73 readings over 25 cm before promoting any axes. No room-level geometry depends on this trial.
