# Contributing

To propose a change, follow [the contributor guide](CONTRIBUTING.md). It covers exploring the ship, reporting what you find and opening a pull request.

# Reconstruction review

For alignment or geometry work, investigate paper distortion before presenting a review. Run `node tools/audit-registration.mjs --check` and inspect the affected areas in the original scan, the earlier alignment and the candidate. See [the audit](docs/registration-audit.md) for open findings and thresholds.

* Check beyond the outermost ties and on adjacent decks. Look for common shifts, different edge conventions, duplicated marks, reduced symbols and changes of datum. Verify the effects on pre-existing marks.
* Treat inferred geometry as a hypothesis. A fit to its own controls cannot establish its accuracy. Keep uncertain or duplicate readings visible as comparisons. Use independent dimensions, long runs or withheld evidence to test the model.
* Investigate and explain large changes before relying on them for more detail. Preserve review decisions and avoid resetting the audit baseline to silence a warning.

## Dependent geometry

Follow [the calibration and layout rules](docs/macro-calibration.md). Keep measured anchors and design constraints separate from compiled coordinates. Define sections by named bulkheads and deck surfaces, rooms by their section, and fittings and trim by their parent. Preserve fixed physical sizes, recompile the same source for 2D and 3D, and report conflicts by path and axis. Test a changed parent and an impossible fit when adding a new class of dependent geometry.

## Guided reviews

Use the approved [profile calibration review](macro.html) as the default pattern for new reviews. Put one observable question first. Give one short instruction for judging it. Frame the same feature on each drawing, dim unrelated ink, and point to the exact stroke. Leave a break in the overlay so the source remains legible. Label alternatives directly and keep a one-click ink-only view.

Offer answers in the terms of the question, including disagreement or uncertainty. A flag keeps the check open. Keep approval separate from individual answers. Put measurements, technical validation, free inspection and 3D comparison within reach without crowding the first view. Verify the calculations independently. Only ask the reviewer to decide what the evidence on screen lets them judge.
