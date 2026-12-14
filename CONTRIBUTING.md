# Contributing

This is a reconstruction of Titanic built from period drawings and printed figures. It is unfinished, and parts of it are certainly wrong. The quickest way to help is to walk the ship and point at what looks wrong.

1. **Walk** the ship.
2. **Press F** on anything that looks wrong and write a note. That is a pin.
3. **Hand the pin to your agent.** It finds the cause and sends a pull request that quotes your note.

Nobody is asking you to fix anything. Saying "this looks busted" is the contribution, and a pin is a complete one. You need no permission and you never have to read the code. If you have no agent, [open an issue](#no-agent) with what you pinned.

## 1. Walk the ship

[Open the walk in your browser](https://illusion-pasture-program.github.io/titanic-reconstruction/). Click once to look around, use **WASD** to walk and press **Esc** for the menu.

Some places to start:

* [Cabin C-98 to dinner](https://illusion-pasture-program.github.io/titanic-reconstruction/?tour=cabin), down the Grand Staircase.
* [The firemen's route](https://illusion-pasture-program.github.io/titanic-reconstruction/?tour=fire) to the boiler rooms.
* [The mail stair as it floods](https://illusion-pasture-program.github.io/titanic-reconstruction/?flood=ship&watch=mail).

Press **I** in a room to see what it is and the evidence behind it. Press **M** to see where you are standing on a period drawing. The [coverage guide](docs/coverage.md) lists the gaps we already know about.

## 2. Press F

**F** freezes the view. Click the exact detail you mean, write a note and save. **Shift+F** lists your pins, so you can return to one, edit it or mark it resolved.

A pin records where you stood, the point you clicked, the part of the model under it and your note. A good note says:

* what you see;
* what you expected instead;
* why, if you know (a drawing, a plate, a photograph, a line of testimony).

Pin one problem at a time. "This door opens into the bunk" is a better pin than "this cabin is wrong". Doubts are worth pinning too: "Was there really a stair here?" is useful.

## 3. Hand the pin to your agent

Your agent needs the pin's data. There are two ways to give it.

**Walk a local copy.** This is the easier route if your agent works on your computer. Have it fork and clone the repository, run `npm ci` and `npm run dev`, then walk the ship at http://localhost:5220/walk.html. Each pin you save goes to `data/reviews/walk-pins.json`, where the agent can read it. That file is ignored by git, so your notes stay on your machine until the agent quotes them.

**Walk the published version.** Pins stay in your browser. To copy them out, open the browser console on the walk's page (F12, then Console) and run:

```js
copy(localStorage.getItem('titanic-walk-pins'))
```

Paste the result to your agent.

Then ask for the pull request. Something like this is enough:

> Read CONTRIBUTING.md in illusion-pasture-program/titanic-reconstruction. Turn each of my open pins into a pull request, one per pin. Ask me before you guess at anything historical.

<a id="no-agent"></a>

### No agent?

[Open an issue](https://github.com/illusion-pasture-program/titanic-reconstruction/issues/new). Give the place shown at the top of the pin, your note and a screenshot of the frozen view. That is a complete report.

## For the agent: from a pin to a pull request

The rest of this guide is addressed to the agent. Read [AGENTS.md](AGENTS.md) as well before touching alignment, geometry or a guided review.

### Set up

You need Node.js 22.12 or newer and the GitHub CLI.

```sh
gh repo fork illusion-pasture-program/titanic-reconstruction --clone
cd titanic-reconstruction
npm ci
npm run dev
```

The walk is then at http://localhost:5220/walk.html. The server writes pins and research edits to disk, so keep it on localhost.

### Read the pin

Pins are a JSON array. Work only on pins where `resolved` is `false`. One looks like this:

```json
{
  "id": "0b6c1d6e-5a0f-4c0e-9d5b-2f1f3c1a7e42",
  "place": "Tank top · Boiler room 6",
  "part": "tankTop structure / gunmetal",
  "point": [197.28, -0.91, 3.18],
  "note": "This gauge glass sits inside the furnace front. I would expect it on the boiler face above.",
  "resolved": false,
  "view": { "mode": "walk", "deck": "tankTop", "feet": [195.1, -0.4, 2.1], "heading": 1.2, "pitch": -0.1, "light": 0 }
}
```

| Field | Meaning |
| --- | --- |
| `note` | The person's own words. This is the request. |
| `place` | The deck and room they were in. |
| `part` | The named part of the model under the click, from the outermost group inwards. The last name is usually a material. |
| `point` | The clicked point in ship metres: X forward from the aft perpendicular, Y to port, Z up from the keel. |
| `view` | Where they stood and how they looked, so the view can be restored. |

### Look before you change

Open the pin at `http://localhost:5220/walk.html?pin=<id>`. The walk restores the person's view and marks the point. If the pin was pasted from the published version, add it to the array in `data/reviews/walk-pins.json` first, creating the file if it is missing.

Take a screenshot. Make sure you can see what the note describes. If you cannot, say so to the person and stop there.

### Find the cause

* Search `src/ship/` and `src/walk/` for the room named in `place` and for the names in `part`.
* Use `point` to tell apart repeated fittings in the same room.
* Press **I** in the room for its recorded evidence, and open http://localhost:5220/walk.html?log=1 for the conflicts the compiler already reports.
* Fix the thing that is wrong, not its symptom. Rooms follow their bulkheads and fittings follow their rooms, as [the calibration and layout rules](docs/macro-calibration.md) describe.

### Make the change

1. Create a branch for this pin alone.
2. Make the smallest change that answers the note.
3. Run `npm test`. It regenerates derived files, runs the tests and then runs the registration audit. All three must pass.
4. Open the pin again and take a second screenshot from the same view.
5. Commit only the files you meant to change. If the test run rewrote other files, leave them out.

### Write the pull request

The title is one plain sentence that says what the ship now does, as the existing history does: "Move the gauge glass in boiler room 6 onto the boiler face".

Open it against `main` with `gh pr create --repo illusion-pasture-program/titanic-reconstruction --base main`. Build the description from the pin:

```markdown
## The pin

> This gauge glass sits inside the furnace front. I would expect it on the boiler face above.

* Place: Tank top · Boiler room 6
* Part: tankTop structure / gunmetal
* Point: 197.28, -0.91, 3.18 (ship metres)

## What changed

One or two sentences, and the reason this was the cause.

## Evidence

The drawing, plate, page or testimony that supports the change. If the person gave none and you found none, say that the change rests on their observation alone.

## How it was checked

* `npm test` passed, or the output if it did not.
* Before and after screenshots from the pin's view.

## Unsure

Anything you could not verify or had to assume.

Prepared by an agent for @their-github-name.
```

Quote the note exactly. Do not tidy it, extend it or put claims in the person's mouth.

### When a pin should not become a pull request

Open an issue with the same pin details, or go back to the person, when:

* the note is a question or a doubt, not a defect;
* the fix needs historical evidence that neither of you has;
* the cause lies in alignment data, hand-made marks or an approved review;
* the change would be too large to review in a few minutes.

A clear issue is a good outcome. An invented fix is not.

### Conduct

* One pin, one pull request. Do not reformat or refactor code the pin does not concern.
* Report what you did not do. If a test fails, a step was skipped or you could not open the view, say so plainly.
* Leave tool credits, co-author trailers and "generated with" lines out of commits and descriptions. The closing line of the template is the only disclosure wanted.
* Do not push to `main`, force-push over someone else's work or merge your own pull request.
* If you notice a problem the pin does not mention, tell the person so they can pin it.

## Rules that protect the reconstruction

These are the things a well-meant change most often breaks.

* **Every number needs a source.** Each value in `src/ship/shipDef.js` has a `PROVENANCE` entry marked documented, inferred or invented. Say honestly which one yours is. An invented value is acceptable. An invented value labelled as documented is not.
* **Do not edit generated files.** `src/ship/fromMarks.js` and the alignment snapshots are written by the tools. Change the source and rerun.
* **Do not alter hand-made marks or review decisions** in `data/controls/`, `data/marks/`, `data/alignment-workspace.json` or the audit baseline unless that is the stated purpose of the pull request. Never reset a baseline to silence a warning.
* **Do not weaken a test to make it pass.** If a test looks wrong, say so in the pull request and leave it for review.
* **Keep disagreements visible.** Where two sources conflict, record both. Do not quietly pick one.

## Licence

The project is dedicated to the public domain under [CC0 1.0 Universal](LICENSE). By sending a pull request you place your contribution under the same dedication, so only send work that is yours to give.

Do not add scans, photographs, tracings or text from someone else's publication unless they may be redistributed. If you add or rely on a new source, record it in [SOURCES.md](SOURCES.md), which also explains what the dedication does and does not cover.

## How we treat each other

Be kind and specific. Criticise the evidence and the code, never the person. Nobody here is an authority on every part of this ship, and a correction is a contribution.
