# RMS Titanic · A Walk Through 1912

**[▶ Play in your browser](https://illusion-pasture-program.github.io/titanic-reconstruction/)** · [Take a guided walk](https://illusion-pasture-program.github.io/titanic-reconstruction/?tour=cabin) · [Watch the flooding](https://illusion-pasture-program.github.io/titanic-reconstruction/?flood=ship&watch=mail)

**A walkable, room-by-room reconstruction of Titanic with a working flooding simulation.** The 3D model, source code and original research measurements are free to use under [CC0](#reuse).

![Daylight broadside of the reconstructed Titanic](film/Titanic.jpg)

Leave first-class cabin C-98, walk down the Grand Staircase and find your way to dinner. Then take the firemen’s route. Follow a spiral stair six turns down into the tunnel beneath the cargo holds and walk through all six boiler rooms.

Both walks take place in the same ship. From the Grand Staircase on A Deck you can reach **1,915 of 1,951 destinations** through the ship’s connected routes.

| Cabin C-98 | Grand Staircase | First-class dining saloon |
| --- | --- | --- |
| ![Beds, sofa and washstand in C-98](docs/aboard/cabin.jpg) | ![The clock and glass dome above the Grand Staircase](docs/aboard/grand.jpg) | ![Tables set for dinner on D Deck](docs/aboard/saloon.jpg) |

Across **11 levels**, the model records the purpose of **1,870 spaces**. Of those, **1,709 contain furniture or fittings**, from cabin washstands and bunks to the bottle racks in the wine store. There are 8,061 groups of fittings before counting the machinery.

Below decks you can stand beside the **29 boilers and 159 furnaces**, visit the dynamo gallery and trace the two reciprocating engines and the low-pressure turbine to the three propellers. The [engineering notes](docs/drive.md) show how the cylinder centres on one drawing line up with the shafts on another.

| Boiler room No. 5 | Between the reciprocating engines |
| --- | --- |
| ![Furnace fronts above the stokehold plates](docs/aboard/boiler.jpg) | ![The central passage between the engines](docs/aboard/engine.jpg) |

**You can watch the ship flood from inside.** Stand at the mail stair as water reaches G Deck, then switch to a broadside view at the same instant. As water moves between compartments and watertight doors close, the simulation recalculates the ship’s buoyancy, trim and heel.

| G Deck mail stair | Same view during simulated flooding |
| --- | --- |
| ![Dry stair opening beside the sorting office](docs/aboard/sorting.jpg) | ![Water spilling up the stair and across the floor](docs/aboard/mail.jpg) |

![Titanic at night, with the bow low in the water and the stern rising above the waterline](docs/aboard/one-hour.jpg)

*The image shows an earlier night view. The current model places Titanic 2.73° down by the bow one hour after impact. [Open this view in the simulator](https://illusion-pasture-program.github.io/titanic-reconstruction/?view=profile&light=2&flood=ship&seconds=3600).*

[Watch the night sky](https://illusion-pasture-program.github.io/titanic-reconstruction/?view=profile&light=2&flood=ship) as ship time advances. The [stars and planets](docs/night-sky.md) move above the horizon while the ship lists. [Follow the water](docs/water-rendering.md) through a stair opening or around the furniture, and [visit a firing aisle](docs/lighting.md) to see the boilers and steam plant at work.

**Work in progress.** We’re still checking fittings, finishes and access routes against the drawings. The [coverage guide](docs/coverage.md) lists the gaps. The [flooding notes](docs/flooding.md) explain which events come from testimony and which timings the simulation estimates.

## Start the walk

Choose **Explore Titanic** for 9:30 a.m. on Sunday, 14 April. Open **Places** and choose **Sunday morning** to visit the people on board. Choose **Start the Sinking** for the night approach. **Timeline** lets you jump to a particular time or event. The simulation ends at 2:18 a.m., before breakup.

The [ship’s company](docs/living-ship.md) includes 1,317 passengers and 890 crew. The simulation uses individual records and shared character models. Many locations, activities and routes are estimates. See [the ice encounter](docs/ice-watch.md) for the evidence behind the manoeuvre.

[Open Titanic](https://illusion-pasture-program.github.io/titanic-reconstruction/) in a desktop browser with WebGL 2. Click once to look around, use **WASD** to walk and press **Esc** for the menu. No installation required.

Write a telegram in the [Purser’s office](https://illusion-pasture-program.github.io/titanic-reconstruction/?place=c-purser-s-office&inspect=1), send it up the pneumatic tube and key it at the [wireless desk](https://illusion-pasture-program.github.io/titanic-reconstruction/?place=boat-marconi&inspect=1). The [Straus suite](https://illusion-pasture-program.github.io/titanic-reconstruction/?place=cabin-c-55&inspect=1) is next door to the Enquiry Office on C Deck. See [the evidence and the inferred details](docs/wireless-and-c-deck.md).

[Take the engine-room watch](https://illusion-pasture-program.github.io/titanic-reconstruction/engines.html?view=watch) or [walk onto the starting platform](https://illusion-pasture-program.github.io/titanic-reconstruction/?station=0&rpm=30).

Pick one of **12 guided walks**, including [C-98 to dinner](https://illusion-pasture-program.github.io/titanic-reconstruction/?tour=cabin), [the firemen’s route](https://illusion-pasture-program.github.io/titanic-reconstruction/?tour=fire) and [the machinery spaces](https://illusion-pasture-program.github.io/titanic-reconstruction/?tour=power). Or jump to [the mail stair just before it floods](https://illusion-pasture-program.github.io/titanic-reconstruction/?flood=ship&watch=mail) and press **Space** to start the clock.

| To | Use |
| --- | --- |
| Pause or resume a guided walk | Space |
| Move and look around | WASD and mouse, hold Shift to move faster |
| Restore controls after five seconds of walking | Right-click |
| Pause and open the menu | Esc or right-click with controls visible |
| Open the map or the directory | M or P |
| Inspect a room and its evidence | I |
| Operate wireless, explore a featured room or inspect machinery | E |
| Open engine controls | R, or Shift+R during flooding |
| Flag a spot or review saved pins | F or Shift+F |
| Open the [flooding experiments](docs/flooding.md) | B |

Pins save the view, the selected point on the ship and your note. On GitHub Pages, pins and their links work only in the browser where you saved them. For more controls and the evidence behind the model, see [the walk guide](docs/walk.md).

## Run locally

For the drawing editors and project files, use Node.js 22.12 or newer. From the repository root run

```sh
npm ci
npm run dev
```

Open [the walk](http://localhost:5220/walk.html) or [the drawing workspace](http://localhost:5220/). The local server saves pins and research edits to disk. Keep it on localhost.

To build the standalone walkthrough, run `npm run build` and serve `dist/aboard/` over HTTP. The [Pages workflow](.github/workflows/pages.yml) builds and publishes this directory on pushes to `main`.

## From ink to a ship

Press **M** while walking to see where you’re standing on a historical drawing. The model brings together plans published in *The Shipbuilder* in 1911 and 1912 and Titanic drawings held by the U.S. National Archives. You can inspect the original marks behind a measurement and compare how a stair, lift shaft or funnel casing lines up across decks.

The same relationships drive the 3D model. Move a bulkhead and recompile, and the rooms tied to it move with it. Their furniture follows. If a fixed-size bunk no longer fits, the compiler flags the conflict.

Explore [the walk](docs/walk.md), [calibration](docs/macro-calibration.md), [the registration audit](docs/registration-audit.md), [the evidence catalogue and exclusions](SOURCES.md) or [how to render the film and original score](film/README.md). Run `npm test` to regenerate the alignment outputs, test the model and check for new or growing registration discrepancies.

## Contribute

Look around, [tell us what seems wrong](https://github.com/illusion-pasture-program/titanic-reconstruction/issues/new) and send a pull request if you can fix it. Small corrections are welcome without asking first. [The contributor guide](CONTRIBUTING.md) explains how, for people and for agents.

## Reuse

The [star catalogue](public/sky-credits.txt) and [third-party water code](public/water-licenses.txt) have separate licenses. The contributors dedicate their original work in this release to the public domain under [CC0 1.0 Universal](LICENSE), to the extent permitted by law. Copy, adapt, publish or sell it without asking permission or giving credit. [Source and rights notes](SOURCES.md) cover the historical material, external software and the scope of this dedication.

<details>
<summary><strong>Technical reference · Drawing alignment, hull geometry and measurement tools</strong></summary>

## Drawing alignment

Open the dev server at http://localhost:5220/ for the unified drawing workspace.
Enter a feature name, choose Draw box, and drag around the ink. Switch drawings
to continue the same feature. Drag corners to refine a sighting. For a bowed
line, trace its intermediate points and press Enter. Use the observation
controls to specify what the geometry means. Withhold a sighting to measure
its discrepancy without using it to move a sheet.

The saved source is `data/alignment-workspace.json`. Observations stay in
native plate pixels. Both views use `solve` in `alignment/network.mjs`.
A robust smooth fit estimates paper distortion and shared coordinates.
Registered view applies those coordinates to the ink using a triangular mesh.
Orange dashes show a selected trace when the measured paper still misses a
constraint by more than 1 cm. The gap list reports the largest sampled axis
error per observation. The smooth fit error list shows disagreements before
local registration. Neither metric estimates historical accuracy.

Select a feature and use Locate. Choose a comparison sheet to slide between
the scans at the same position and scale. Q and A change decks. The 3D link
opens the same feature in isolation. Choose Whole ship to return to the hull.
Full ties spanning multiple deck levels create solids. A single wall or axis
can contribute to the fit without extending a solid. Untied changes in shape
remain visible as individual outlines. Withheld and pending observations
supply no geometry. Legacy reference structures are optional.

To share a boundary between different features, select a box or traced line,
choose **Share a wall**, pick a face, and select its counterpart on the same
drawing or another drawing. Blue marks the selected face. Orange marks the
candidate on this drawing. Choose **Link walls** to save. **Unlink** removes
the relationship and **Undo** restores the previous state.

Each link in `sharedWalls` uses two observation IDs, their sides, and one
ship axis. The solver carries that coordinate through existing ties and
reflections. A known station takes priority. Otherwise the fit uses the
confidence-weighted mean. The other dimensions remain independent unless
they have their own constraints. Withholding a linked endpoint suspends its
link and removing the sighting deletes it. Incompatible anchors or reversed
boxes leave the affected links inactive and show a warning. The smooth fit
remains a diagnostic of the separate drawings before registration.

The model viewer can display linked features together when you select one.
Shared coordinates constrain where walls stand. Their vertical extent, local
openings and recesses still require evidence of their own.

The editor export includes observations, plate transforms, smooth fields,
the registered mesh, and solved vertices by observation ID in ship metres.
Each mesh contains interleaved X and Y offsets from its lower left, ordered
by row with X increasing fastest. Use `reconciledMapping` for paper positions
and `geometry` for the intended model. The generated files from
`tools/sync-alignment.mjs` and `tools/export-reconcile-spec.mjs` are derived
snapshots. The live views do not load model coordinates from those caches.

## How the ship fits together

1. **Hull and decks.** [The hull model](src/ship/hull.js) sets the outer limits. [The structure model](src/ship/structures.js) places the double bottom, partial decks, bulkheads, casings and hatches.
2. **Connections between decks.** `python tools/find-stairs.py` locates tread patterns. `data/evidence/stair-verdicts.json` records the manual review, and `node tools/connections.mjs` converts the observations to ship coordinates. Open [the stair finder](http://localhost:5220/mark.html) to compare them with the drawings.
3. **Rooms and fittings.** [The walk compiler](src/walk/assembly.js) builds the spaces within those limits, checks door swings and furniture clearances, and creates the surfaces you walk on. [The ship log](http://localhost:5220/walk.html?log=1) lists individual conflicts.

Printed dimensions take priority where available. Measurements taken from the scans can differ by several decimetres. The registration audit tracks those differences as the model changes.

## Where the numbers come from

Figures that come from what was marked by hand are not written into the model
at all. `node tools/follow-marks.mjs` works them out from the marks and writes
`src/ship/fromMarks.js`, which the model reads: how wide each hatch trunk and
upright casing is, the casings' openings on E, F and G decks, where the bridge
deck begins and ends, and every stair found on the plans. It runs before the
tests (`npm test`), and the dev server runs it a few seconds after marks are
saved in the control-point tool, so the model follows the marks. An open page
is not reloaded under you: it has the new figures the next time it is loaded.

`src/ship/shipDef.js` is the single definition of the ship. Every value in it
has an entry in `PROVENANCE` with a tier:

- **documented**: printed as a number in a period source.
- **inferred**: read off a period drawing, or derived from documented values.
- **invented**: chosen to look and behave right; nothing records it.

A test fails if any value lacks one.

## The hull

A few dozen numbers define it. Two tools solve the ones that are not printed
anywhere:

- The 1911 plate measurements in `data/evidence/hull.json` include coarse deck outlines, deck lines, stem and midship section.
- `node tools/fit-hull.mjs` solves the sixteen waterline-shape numbers in one
  search: above the waterline against those deck outlines, below it against
  seven hydrostatic figures from Harland & Wolff's records (displacement at
  two draughts, tons per inch, waterplane area, centre of flotation,
  metacentric radius, centre of buoyancy).

Above the waterline the shape now comes from the hull lines on the deck plans
themselves, once the control marks have taken the distortion out of them (see
"Control points" below). Each plan draws the hull twice. The dashed line is
the hull at that deck's floor, and the hull is fitted to those. The solid
outline is the hull higher up in that deck's space, at no fixed height
(anywhere from a fifth of the way to all the way up to the next floor), so it
only sets limits.
`python tools/trace-hull-lines.py` follows both lines on a rectified plan,
`node tools/hull-lines.mjs` turns them into ship metres
(`data/evidence/hull-lines.json`), and `node tools/fit-hull.mjs` fits the hull
to them and to the hydrostatic figures together.

The stem, counter, rudder, propeller aperture and propeller positions are
read off the NARA profile drawing. Rudder, propellers and shaft bossings are
appendages: drawn, and tested for fit, but not part of the hull's volume.

## Level 2: what runs up through the decks

Three sources, each used for what it is good at:

- **The British inquiry report** for what is stated in words: the deck each
  bulkhead rises to, the length of each compartment, and which decks each
  stairway and lift joins.
- **The NARA profile drawing** for fore-and-aft position and height. It lands
  on all fifteen documented bulkheads, so positions are taken from it. The
  print is bent: its straight keel sags 0.8 m towards the bow. Height is
  therefore measured up from the drawn keel at each point along the ship
  (`data/evidence/profile-registration.json`, `tools/profile-registration.mjs`),
  never from one row of the scan.
- **The Shipbuilder's 1911 deck plans** for breadth and for what exists off
  the centreline. `python tools/rectify-plans.py` turns each scanned plan
  into a picture in ship coordinates (`evidence/plans`, 30 pixels a metre).
  The plans sit up to 2.5 m out fore and aft before they are tied to the
  profile, which is why position is not taken from them.

What was measured is kept as measured in `data/evidence/level2.json`, and the
tests hold the model to it. `python tools/plan-strip.py` cuts a metre-gridded
strip out of a rectified plan for reading positions off.

### Marking the plans

`http://localhost:5220/mark.html` shows each deck plan corrected by its control
marks (see below), so every deck is in the same ship metres, with the model's
openings for that deck drawn over it in dashed outline. The stairs found on
the plan are boxed (green: taken as a stair; orange: not settled), and thin
dashed boxes lettered with a deck show where that deck's plan draws the same
stair. Where the plans agree the boxes sit on top of each other; where they do
not, that is how far the corrections still disagree there. "corrected" turns
the correction off to show the plan as drawn.

Click a found box to take it over: it becomes a mark of your own in the same
place (`find` keeps which box it came from), to move, resize and tick as
**finalised**. "Same stair on every deck" is the one name a stair has on every
plan that draws it (`stair`); the list of finalised stairs shows how far apart
the decks have each one that is finalised on two or more. Finalised stairs are
not yet used by the correction.

Drag to mark a stair, ladder or shaft, name it, and say which decks it joins.
Marks are saved to `data/marks/<deck>.json`: in ship metres, as drawn on the
plan (`drawn`, which stays true when the correction changes) and in pixels of
the original plate (`scan`). A stair marked on two plans is the same place in
the ship, so once settled these can serve as further control points.

### Control points: taking the distortion out of the plans

`http://localhost:5220/control.html` lists, for each plan, the features whose
true place is known from a better source than the plan: the documented
bulkheads, the hatch trunks and casing walls drawn on the profile, and the
ends of the hull (`src/ship/controls.js`). Marking where each is drawn shows
how the plan is distorted, and the plan re-warps on screen after every mark.

The solver (`src/ship/planSolve.js`) works in two stages. First the sheet as
a whole: one projective map covering shift, scale, turn, skew and
perspective, fitted to every mark at once. Then the paper: uneven stretch
along the ship, taken only from what the first stage leaves over and only its
slowly varying part. A mark that disagrees with the rest is given less say,
so a feature the draughtsman drew out of place stays visibly out of place
instead of bending the plan round itself.

Sixteen drawings are in the tool, in three planes:

- **Deck plans** (along the ship and across it): boat and A decks (Shipbuilder
  Plate III), B to E (Plate IV), F, G, orlop, lower orlop and tank top
  (Plate V), and a large-scale plan of boiler rooms 1 and 2 (Plate VI).
- **Profiles** (along the ship and height): the NARA profile, the Shipbuilder
  profile (Plate III), and a large-scale elevation of boiler rooms 1 and 2
  (Plate VI).
- **The midship section** (across the ship and height): Shipbuilder Fig. 14.

Features carry the same names on every drawing that shows them, so they tie
the drawings together (`src/ship/ties.js`). Documented figures straighten the
NARA profile; hatches, casings and the main stairways are then measured on
it, and those measurements are where every deck plan expects them.

### A whole deck's plan: every mark at its word, in one solve

The decks are modelled one by one, and hatch trunks, casings and bulkheads
pass through all of them, so every plan has to have them in exactly the same
place and at the same size. On a whole deck's plan the two stages above only
put the plan roughly right as a whole (with its drawn centre line on the
ship's and its breadth held to the hull). Everything local is then done in
**one solve** (`src/ship/planSpline.js`), which takes every mark at once.

Each thing a mark says is one statement about how far drawn points must move,
along the ship or across it:

- **This point goes there.** A wall of a hatch or casing whose place you
  marked on the profile, and each bulkhead, goes to that place. A side of a
  hatch or upright casing goes its half-breadth out: the median of how wide
  every plan draws it (`node tools/trunk-breadths.mjs`). A point on the drawn
  centre line goes onto the centre line.
- **These two end up level.** The two corners of a wall of no known place end
  up the same distance along the ship; the two ends of a side, the same
  distance out. A point added on an edge ends up on that edge. The points of a
  line you drew along the ship end up the same distance out; the ends of one
  drawn across it, the same distance along.
- **These two end up opposite.** The two sides of a box of no known breadth,
  and the two ends of a line drawn across the ship, end up as far to port of
  the centre line as to starboard. (The tick box under a marked box turns this
  off for that box: `symmetric: false` in its mark.)

The plan is then bent by the smoothest movement for which all of those hold
(a thin-plate spline for each direction). It is exact at every mark, and
between marks no more bent than the marks require. There is no order among
the marks and no rule for how far each one reaches.

Three things it takes as given:

- A marked line is straight all the way along, not only at its marked points:
  what is asked of a bulkhead's ends or a box's corners is asked of a point
  every 4 m along the drawn line between them.
- Where nothing is marked the plan stays as the whole-sheet fit left it: the
  ship's side is held, lightly, where it is, so that a hatch drawn narrow does
  not drag the side in.
- Only what you have confirmed is a tie. A wall whose place is still only the
  model's is made square but not placed. A plain dragged box more than a
  metre out is taken as drawn out of place and left showing it; corners put on
  by hand are believed however far out.

A smooth bend cannot be a tear. Where marks either side of a rip ask for a
metre of movement within a metre or two (the G plan, between the turbine and
engine room openings), the plan is squeezed hard there and, at the worst
spot, folded over itself.

A box (a hatch, a casing, an opening) is marked by dragging a rectangle, and
then **each corner can be dragged on its own** onto the drawn corner, because
on paper the thing is often not quite rectangular. In the ship it is: its
walls are square to the centre line and its sides parallel to it. Shift-drag
on a corner resizes the box as a rectangle instead. The corners are saved as
`corners` (and `cornersScan`) beside the box's two-point `img`, which stays
the rectangle nearest them.

Where an edge of a box **bows or is torn** on the paper, Ctrl-click on the
edge adds a point there, to be pulled onto the drawn edge. The drawn edge is
then taken to run through it, and in the ship that edge is straight. Where
along the edge the point is put does not matter. Ctrl-click a point removes
it. They are saved as `edges` (and `edgesScan`), by edge: port, starboard,
after, forward.

Clicking a marked feature on the plan selects it: a line or point within
reach first, else the smallest box the click is inside.

Besides the known features, any drawing can be given **straight lines**: lines
you can see should run dead parallel to the centre line (or dead level, on a
profile), such as a long fore-and-aft wall. Where such a line is across the
ship is not asked, only that every point marked on it is the same distance
out. Each is pulled straight exactly, as the centre line is, and the plan
between it and the centre line follows in proportion.

Marks are saved to `data/controls/<deck>.json`, in ship metres and in pixels
of the original plate, so they survive the plans being re-cut.

Coordinates are in metres. X runs forward from the aft perpendicular, Y to port and Z up from the keel.

</details>
