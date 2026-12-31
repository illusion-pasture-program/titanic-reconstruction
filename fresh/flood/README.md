# The night she sank

The water is worked out once, on the graphics card, from the ship as drawn. The
page plays the result back. It never moves water itself, so it can jump to any
moment, run at 300 times the speed, or go backwards, at the same cost.

```
node fresh/flood/compile.mjs                  slicer, baker (Rust) and solver (CUDA)
node fresh/flood/cases.mjs                    cases with known answers
node fresh/flood/night.mjs fresh .5           the night on a coarse grid, to try things
node fresh/flood/night.mjs fresh .25 save=5   the night as the page plays it
node --test tests/fresh-flood.test.js         checks the finished night
node fresh/flood/falls.mjs fresh fresh 40     every fall that is drawn, and what makes its edge
```

Building needs an NVIDIA card with CUDA and Visual Studio C++. Playing does not.
A run with `save=5` writes about 9 GB of frames to `public/fresh/flood/frames.bin`.
They may be deleted once `flood.bin` is made; the last test then cannot run.

## How it works

1. `prepare.mjs` writes down what the triangles do not say: plated decks, shell,
   bulkheads, and the openings of `openings.mjs`, each with its evidence.
2. `src/main.rs` stands a column on every 25 cm of the ship and splits it into
   **cells** of air: over a stair tread, under a table, up a boiler casing. The
   triangles are then cut on the line between neighbouring columns. What the cut
   leaves open is a **link** with a sill and a head. A wall holds water at any
   angle and thickness. Its place and direction are kept, so that the water drawn
   beside it is trimmed along it. `why.bin` keeps what each floor and link is made
   of. `cargo.mjs` then says what share of each cell in the holds is free.
3. `water.cu` moves the water in steps of 2.4 ms. Pressure, momentum and drag act
   at every link. Depths are whole numbers, so none is lost. The ship's sinkage,
   trim and list follow from what is aboard, and change where the water goes.
4. `src/bin/bake.rs` turns each cell's depth into the fewest points in time that
   keep it within about a centimetre.
5. `fresh/app/flood.ts` and its two shaders read that at one moment and draw it.

Water on a deck above runs to the opening it can reach, over the sill, and falls
to whatever stands below, tread by tread on a stair. No room has a script.

## What is assumed

The clock is not set anywhere. These are, and other choices give other nights:

| What | Value | Ground |
| --- | --- | --- |
| Wounds in six compartments | 1.10 m² in all | Fitted by the game to the inquiry's soundings; holds 2 and 3 fitted again here. Wilding reckoned 1.115 |
| Leak into No. 5's bunker | 0.0035 m² | Fitted, so that the door goes after an hour; "like a three-inch hose" would be 0.0046 |
| Coal door of No. 5 | yields at 2.9 m of water | Fitted here on fresh-v8, so that it goes before 70 min; Barrett says about an hour |
| Break in bulkhead E with it | 0.24 m² | **Disputed, and the size is fitted.** Without it she floats |
| Side lights open on E, D, C | 9.1% of their area | Fitted to the end, see `openings.mjs`. It decides how fast the end comes |
| List late on | held to 10° | About what was seen. Left alone the model rolls to 27° |
| Cargo | a quarter of each cell where it was stowed | Wilding's allowances. It takes up room and has no shape: nothing that is not drawn may dam water |
| Cabin doors | half left open at 20 to 90 min, the rest burst at 0.6 to 1.4 m | A guess |
| List before the collision | 0.3° to port | Beesley noted a list; the angle is a guess, small enough that she leans to starboard after the blow |
| Stability | GM 0.85 m | As in the game |

## What it does not do

- **She never breaks.** She broke at about 02:18. This ship stays whole until she
  is 18 degrees down by the head, at about 02:19. The columns stand upright in the ship, which is sound to about 15 degrees. The
  break needs the two halves sliced again at steeper angles.
- The first list to starboard is slight: a tenth of a degree in the first 15 minutes,
  where witnesses speak of several. The coal door and No. 4 stand close to the edge
  of what is wanted (68 and 80 min), so look at both again after each new build.
- Where the surface comes within about half a metre of the eye, gaps show in it.
- Water does not curl or splash in the solver. The drops and mist at a fall are
  drawn from its height and flow, not simulated drop by drop.
- Furniture stays where it is. Glass and joinery do not break, and no air is
  trapped under a deck.
