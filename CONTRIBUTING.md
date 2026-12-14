# Contributing

This is a reconstruction of Titanic built from period drawings and printed figures. It is unfinished, and parts of it are certainly wrong. Finding those parts is useful work, whether you are a person looking around or an agent working on someone's behalf.

You do not need permission to explore, to [open an issue](https://github.com/illusion-pasture-program/titanic-reconstruction/issues/new) or to send a small pull request.

## Look around

[Walk the ship in your browser](https://illusion-pasture-program.github.io/titanic-reconstruction/). Nothing needs installing. Click once to look around, use **WASD** to walk and press **Esc** for the menu.

Some places to start:

* [Cabin C-98 to dinner](https://illusion-pasture-program.github.io/titanic-reconstruction/?tour=cabin), down the Grand Staircase.
* [The firemen's route](https://illusion-pasture-program.github.io/titanic-reconstruction/?tour=fire) to the boiler rooms.
* [The mail stair as it floods](https://illusion-pasture-program.github.io/titanic-reconstruction/?flood=ship&watch=mail).

Press **I** in any room to see what it is and the evidence behind it. Press **M** to see where you are standing on a period drawing. Press **F** to pin a spot with a note. Pins stay in your own browser, so copy the note into an issue if you want us to see it.

The [README](README.md) describes the rest of the controls, and the [coverage guide](docs/coverage.md) lists the gaps we already know about.

## Tell us what you found

[Open an issue](https://github.com/illusion-pasture-program/titanic-reconstruction/issues/new) for anything that looks wrong, confusing or missing. A good report says:

* the deck and the room or feature, as **I** names it;
* what you saw and what you expected;
* a screenshot, if the problem is visual;
* the source, if you are correcting the ship itself (the drawing, plate, page or testimony).

Questions and first impressions are welcome too. "I could not work out how to do X" tells us as much as a bug report.

## Send a pull request

Small changes are the easiest to accept: a typo, a clearer sentence in the docs, a missing test, a fix for one bug, one corrected fitting. For anything larger, open an issue first so we can agree on the approach before you spend time on it.

You need Node.js 22.12 or newer.

1. Fork [the repository](https://github.com/illusion-pasture-program/titanic-reconstruction) and create a branch from `main`.
2. Run `npm ci`, then `npm run dev`, and open [the walk](http://localhost:5220/walk.html) or [the drawing workspace](http://localhost:5220/). The local server writes pins and research edits to disk, so keep it on localhost.
3. Make one change. Unrelated fixes go in separate pull requests.
4. Run `npm test`. It regenerates derived files, runs the tests and then runs the registration audit. All three must pass.
5. Commit only the files you meant to change. If the test run rewrote other files, leave them out.
6. Write the commit subject as one plain sentence that says what the ship or the tool now does, as the existing history does.
7. Open the pull request against `main`. A draft is fine if you want comments early.

With the GitHub CLI, the outline is:

```sh
gh repo fork illusion-pasture-program/titanic-reconstruction --clone
cd titanic-reconstruction
git switch -c fix-pantry-door
npm ci
npm test
git push -u origin fix-pantry-door
gh pr create --repo illusion-pasture-program/titanic-reconstruction --base main
```

In the description, say:

* what changed and why;
* the evidence for it, if it changes the ship;
* how you checked it (tests, the page you looked at, a screenshot before and after);
* anything you are unsure of.

## Licence

The project is dedicated to the public domain under [CC0 1.0 Universal](LICENSE). By sending a pull request you place your contribution under the same dedication, so only send work that is yours to give.

Do not add scans, photographs, tracings or text from someone else's publication unless they may be redistributed. If you add or rely on a new source, record it in [SOURCES.md](SOURCES.md), which also explains what the dedication does and does not cover.

## Rules that protect the reconstruction

These are the things a well-meant change most often breaks.

* **Every number needs a source.** Each value in `src/ship/shipDef.js` has a `PROVENANCE` entry marked documented, inferred or invented. Say honestly which one yours is. An invented value is acceptable. An invented value labelled as documented is not.
* **Do not edit generated files.** `src/ship/fromMarks.js` and the alignment snapshots are written by the tools. Change the source and rerun.
* **Do not alter hand-made marks or review decisions** in `data/controls/`, `data/marks/`, `data/alignment-workspace.json` or the audit baseline unless that is the stated purpose of the pull request. Never reset a baseline to silence a warning.
* **Do not weaken a test to make it pass.** If a test looks wrong, say so in the pull request and leave it for review.
* **Keep disagreements visible.** Where two sources conflict, record both. Do not quietly pick one.
* **Change the parent, not the child.** Rooms follow their bulkheads and fittings follow their rooms. Move the thing that is wrong and recompile. See [the calibration and layout rules](docs/macro-calibration.md).

## If you are an agent

Everything above applies to you. In addition:

* Explore first. Open the walk, go to the place your change affects and look at the result. Passing tests do not show that a room looks right.
* Read [AGENTS.md](AGENTS.md) before touching alignment, geometry or a guided review. It points to [the calibration and layout rules](docs/macro-calibration.md) and [the registration audit](docs/registration-audit.md).
* Keep the change small enough for a person to review in a few minutes. Do not reformat or refactor code you were not asked to change.
* Say in the pull request description that an agent prepared it, and for whom. Leave tool credits, co-author trailers and "generated with" lines out of commits and descriptions.
* Report what you did not do. If a test fails, a step was skipped or you could not check something in the browser, say so plainly in the description.
* Do not push to `main`, force-push over someone else's work or merge your own pull request.
* If you find a problem outside your task, open an issue for it and leave the code alone.

## How we treat each other

Be kind and specific. Criticise the evidence and the code, never the person. Nobody here is an authority on every part of this ship, and a correction is a contribution.
