# Panes: when the ship's glass leaks and breaks

Set aside on 25 December 2026, until after the film. Nothing here is switched on, and `fresh/flood` does not know of it.
No sinking has been run with panes.

## The table

Metres of sea water more on one side than on the other, even over the pane, held for a minute. In brackets lb per sq in.
The thicknesses are a **working assumption**, no source gives them, except the officers' cast window (1 in, raised from
the wreck). Leaks rest on assumed joints. Leaded lights and the inner dome are estimates without a test.

| Glass | Clear size, m | Thick, mm | Leaks at 1 m, l/min | 1 in 10 broken | Half | 9 in 10 |
|---|---|---|---|---|---|---|
| Round side light, small | 0.25 | 19 | 0.3 | 63 (91) | 86 (125) | 105 (153) |
| Round side light, large | 0.43 | 25.4 | 0.4 | 32 (47) | 44 (64) | 54 (79) |
| Pivoted side light, C and D | 0.38 x 0.51 | 25.4 | 1.2 | 35 (50) | 47 (69) | 58 (84) |
| Tall window, C aft | 0.57 x 0.70 | 15.9 | 21 | 5.7 (8.3) | 7.8 (11) | 9.5 (14) |
| Officers' cast window | 0.49 x 1.06 | 25.4 | 15 | 13 (18) | 17 (25) | 21 (31) |
| Closed promenade, A | 0.77 x 0.94 | 12.7 | 339 | 1.8 (2.6) | 2.5 (3.6) | 3.1 (4.5) |
| Ship's side, B | 0.70 x 0.85 | 12.7 | 204 | 2.3 (3.3) | 3.1 (4.6) | 3.8 (5.6) |
| Bridge front | 0.69 x 0.89 | 12.7 | 417 | 2.2 (3.2) | 3.0 (4.4) | 3.7 (5.4) |
| Grand staircase hall | 0.72 x 1.10 | 9.5 | 180 | 0.95 (1.4) | 1.3 (1.9) | 1.6 (2.4) |
| Outer window, public room | 0.88 x 1.57 | 9.5 | 404 | 0.5 (0.8) | 0.7 (1.1) | 0.9 (1.3) |
| Glass roof over the domes | 0.54 x 0.66 | 9.5 | 79 | 1.6 (2.4) | 2.2 (3.3) | 2.7 (4.0) |
| Inner doors, partitions | 0.45 x 0.90 | 6.35 | 133 | 0.7 (1.0) | 1.2 (1.7) | 1.7 (2.5) |
| Leaded light | 0.50 x 1.00 | 3.2 | 247 | 0.12 | 0.24 | 0.5 |
| Inner dome | 0.30 x 0.30 | 4.8 | 198 | 0.5 | 0.9 | 1.6 |

What hangs on the thickness, half broken, m: staircase hall 1/4 in 0.64, 3/8 in 1.3, 1/2 in 2.3.

## What works

- `glass.mjs` strength, leak, sizes and thicknesses by kind. It agrees with four worked examples printed in ASTM E1300-04 to
  within 3 %, and with Beason's forty tested panes to within 7 %. `check.mjs` shows it.
- `stock.mjs` lists 2,265 panes. `make.mjs` found water on both sides for 1,796 of them, in the slicing of fresh-v3.
- `water.cu` is a copy of the solver of `fresh/flood`, taken on 25 December, with panes added. It compiles. In small tanks a
  shut pane leaks, one with even or no water stays whole, one breaks at the head of the table, from either side alike.

## The two faults

1. Links laid through a pane ran the wrong way on one side of the ship. Mended in `make.mjs`; the tank pressed from both sides
   and with the pane turned about agrees. The `panes.bin` in `public/fresh-panes` is older than this: make it again.
2. Small leaks lost by rounding: there was no such fault, a cell counts in steps of 15 millionths of a millimetre. Nothing changed.

## Still open

- `cases.mjs`: 6 of 8 were right at its last run. The other two, `roof` and `again`, were wrong in the case as written (it filled the
  lower tank too; it asked for equality to the last digit). Both were rewritten and **not run since**.
- 469 panes had no water found on one side, or stand in the open; most are side lights on E, F and G.
- `openings.mjs` already leaves .0911 of the side lights' area open, fitted to the end of the ship. Settle how that goes with panes.
- `drawn.json` came from fresh-v6, the slicing from fresh-v3. Use one ship for both.
- No tests in `tests/`, no `FRESH_PANES` switch, no picture of a leak or a break, no comparison with the witnesses in a run.
- Sources: The Shipbuilder, June 1911, p. 106 (`p0299`, evidence/magazine of cleanTitanic2) names about 2,000 windows and side lights, ovals
  22 x 17 in, sliding windows in the closed promenade, and prism glass in the inner windows of dining saloon and reception.
  No thickness on what was read; the search of the volumes was broken off.

## How to run it

    node fresh/panes/table.mjs [weak|middle|strong] [seconds]    the table
    node fresh/panes/check.mjs                                   the method against tests and handbook
    python fresh/panes/plate.py                                  bending of plates, writes plate.json
    node fresh/panes/drawn.mjs                                   the glass drawn in a pack, writes fresh/out/panes/drawn.json
    node fresh/panes/stock.mjs                                   the panes by kind
    node fresh/panes/make.mjs <pack> [weak|middle|strong]        panes.bin and panes.json into the flood folder of that pack
    node fresh/panes/compile.mjs                                 the solver, into fresh/panes/target
    node fresh/panes/cases.mjs                                   the small tanks; needs the graphics card

The solver reads `panes.bin` only if its `run.txt` says `panes 1`.
`stand.mjs`, `heads.mjs`, `missed.mjs` and `read-shipbuilder.mjs` look things up; each says how in its first lines.
