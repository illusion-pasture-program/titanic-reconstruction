# Problem: the page downloads the whole ship before the first step

This is a brief for whoever takes on the work. Nothing described under "Ways in" has been started.

## The problem

Someone who opens the page has to download about 3.1 GB before they can move. From a local disk that is tolerable. On a website it is not, so the ship cannot be put online.

**Wanted:** open a link, stand in a room within seconds, and walk anywhere while the rest arrives. She must look the same as now once a place has loaded.

## Proposed targets

The owner has not set numbers. These are a starting point to confirm with them.

| | Target |
| --- | --- |
| Downloaded before the first step | under 100 MB |
| First step on a 50 Mbit/s line | under 20 s |
| Downloaded in a ten-minute walk through the public rooms | under 500 MB |
| Walking or running into a new room | no hole, no floor to fall through, no long stop |
| A finished place | same picture as today, from the same camera |
| Hosting | free or nearly free, static files only |

## What is downloaded today

Measured on the full build of 31 December 2026. `renderer.ts`, `start()`, requests all of it at once and waits for all of it.

| File | MB | Holds |
| --- | --- | --- |
| `geometry.bin` | 1,100 | 24,978,374 vertices of 32 bytes, then 75,073,686 indices of 4 bytes: everything drawn in place |
| `kinds.bin` | 971 | 22,204,677 vertices and 65,026,347 indices: each object that is placed many times, once, with its simpler far forms |
| `light.bin` | 200 | 8 bytes of baked light to each vertex of `geometry.bin` |
| `kinds-light.bin` | 178 | The same for `kinds.bin` |
| `ship.json` | 29 | Everything else. 20 MB of it is `kinds`, 4.6 MB `parts`, 2.2 MB `stands` |
| `spots.bin`, `ends.bin`, `lamps.bin` | 24 | Where the 147,608 placed objects stand, their light, and which lamps reach where |
| Surfaces, `public/fresh/tex/*.bin` | 564 | 133 materials, a colour and a normal picture each, BC7. The PNG originals are 368 MB |
| `flood/flood.bin` | 83 | The sinking. Loaded even by someone who never starts it |
| **Total** | **about 3,150** | |

The people are extra, off by default, and their files are not in the public repository. `flood/frames.bin` (14 GB) is only for a test and is never sent to the page.

**Compression alone helps a good deal.** Plain deflate on a 100 MB piece from the middle of each file gave:

| File | Left of 100 MB |
| --- | --- |
| `geometry.bin` | 20 MB |
| `kinds.bin` | 24 MB |
| `light.bin` | 57 MB |

That would put the ship's 2.5 GB somewhere near 0.7 GB. It is an estimate from one piece of each, and still far too much to wait for. Smaller vertices and a mesh codec should do better.

## What stands in the way

1. **One buffer for everything.** `start()` makes one vertex, one index and one light buffer for the ship and the same three for the kinds. A stream needs room that can be handed out and taken back.
2. **Groups are too coarse for rooms.** `ship.json` has 310 `groups`, each a run of indices with a box (`lo`, `hi`) and the flags `out` and `glass`. Half of them are longer than 13 m. The largest, sections of the hull's outside, have 1.5 to 2 million indices. They are good for culling, but no group is one room.
3. **Walking needs the triangles on the processor.** `Solid` (`app/solid.ts`) reads the same two geometry files for floors, walls, doors and picking. A room whose triangles are missing has no floor. `Doors`, `Works` and `Forms` also read the full tables at the start.
4. **Indices and rows are global.** Triangles index into the whole vertex buffer. Light goes by vertex number. Doors, machines and lamps point at rows and parts by number. Cutting the files up means renumbering, or keeping a table from old to new.
5. **Rooms show each other.** Open doors, stairwells, windows and the lift shafts look into other rooms and decks. From outside, hundreds of windows can be seen into.
6. **Reflections, shadows and exposure look around.** Each room's reflection is a picture taken from its middle, and the sun's shadow needs the hull and decks above. Taken before the neighbours arrive, they are wrong and must be taken again.
7. **BC7 is not everywhere.** Many phones and tablets lack it. Then the page falls back to the PNGs, which take four times the graphics memory.
8. **Graphics memory.** Everything stays on the card today. A visitor with an ordinary laptop needs places to be dropped again as well as loaded.
9. **The site has limits.** GitHub Pages limits a published site to about 1 GB and refuses very large files in the repository. A bucket such as Cloudflare R2 has had a free tier of about 10 GB without download fees. Check the current terms of both first.

## Ways in

Suggestions, cheapest first. Measure after each and stop when the targets are met.

1. **Do not load what is not asked for.** Fetch `flood/` when the sinking starts. Fetch the iceberg, the ice on deck and similar extras the same way.
2. **Compress what is there.** Compressed files, 16-bit positions within a cell, packed normals, 16-bit indices, a mesh codec. Take `kinds` out of `ship.json` or make it smaller.
3. **Cut the ship into cells** at the end of the build, by room, deck and section of the hull. `rooms` in `ship.json` has about 1,880 outlines with boxes, and every part has a parent. Each cell gets its geometry, its light, a list of the kinds it needs, and its own small collision mesh.
4. **Begin with a shell.** A light version of the whole ship (hull, decks, outer walls, funnels) comes first, so there is always something to see and stand on. `fresh/around.mjs` already keeps a simple form of the ship for drafts and may be a start.
5. **Fetch by need.** The room you are in, then what its doors and windows open on, then the rest of the deck. Doors shut by themselves here, so a door can stay shut for the moment it takes the next room to arrive.
6. **Sharpen surfaces.** Send the small levels of every picture first and the large ones when something is close.
7. **Fetch kinds one by one.** `kinds.list[name].ranges` already gives each object its own run of indices, and `forms.far` names its simpler form with the size in pixels at which it takes over. The far form can come first.

## What must not change

* The ship herself. This is about delivery. No detail, part or lamp may be dropped to save bytes. A loss from rounding must be too small to see, and be measured.
* Doors, stairs, ladders and machines go on working, also in a place that has just arrived.
* The local build and `?pack=<name>` go on working as they do now.
* Files keep a version in their address, as the `?v=` of `start()` does now, so that a new build is never mixed with an old one.

## How to know it works

* Bytes and seconds to the first step, with an empty cache and a throttled line. Write down today's numbers first, on the same computer.
* Pictures from the same camera, old and new, in at least: the bow outside, the Grand Staircase, the dining saloon, a B-deck passage, a third-class cabin, boiler room 6, the engine room. `node fresh/shots.mjs <pack> <view> …` takes them. Compare pixel by pixel.
* The walk itself: from the boat deck to the boiler rooms and back at a run. `node fresh/explore.mjs` and `node fresh/climb.mjs` walk the ship by themselves.
* Memory after ten minutes of walking. It must level off.
* One run with a room that fails to arrive. The visitor must not fall through the floor.

## Where to look

| File | What |
| --- | --- |
| `fresh/app/renderer.ts` | `start()` loads everything and makes the buffers |
| `fresh/app/solid.ts` | Floors, walls and rays |
| `fresh/app/doors.ts`, `works.ts`, `forms.ts` | Things that move or change their form |
| `fresh/app/flood.ts` | Loads the sinking |
| `fresh/build.mjs` | Writes the package |
| `fresh/pack.mjs`, `fresh/pack/` | BC7 surfaces |
| `fresh/around.mjs` | The simple form of the whole ship |
| `vite.fresh.config.ts` | How the files are served now |

A built package is not in the repository. Make one first: the README says how. A single room to try things on takes well under a minute once the tools are compiled:

```
node fresh/build.mjs --only smoking --rays 16 --alone --out fresh-try
```

Then open `http://localhost:5229/fresh.html?pack=fresh-try`. One room cannot show the hard part, though, which is going from one place to the next. Test that on the whole ship.
