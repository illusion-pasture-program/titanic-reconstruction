# How to build one part of the ship

The ship is a set of modules listed in [`ship/modules.mjs`](ship/modules.mjs). Each draws one region from the aligned plans and the historical pictures. This page is for whoever writes one.

## Aim

Your own ship, made from the plans and the period pictures. Do not port the drawing code or furniture of the existing game. Its docs and evidence are useful; its shapes are at most a second opinion.

1. **Look first.** Open the plates for your rooms at full size. Write down what is there: wall design with its heights, ceiling, floor pattern, lamps, furniture, colours named in the text.
2. **Parts before pictures.** Everything is a part with a parent, a material, evidence and a status.
3. **Design the room as a room.** Order, proportion, moulding profiles, capitals, coffers. Relief must be geometry when it is deeper than about 5 mm.
4. **Compare.** Set a view to the camera of the photograph. Render, look at both, fix, repeat. At least three rounds.

## Places

`x` metres forward of the after perpendicular, `y` to port, `z` up. The bow is +x. Deck z amidships: tank top 1.6, orlop 6.4, G 8.7, F 11.1, E 13.7, D 16.5, C 19.6, B 22.4, A 25.1, boat 28.0.

`ship/plan.mjs` answers questions about the plans: `roomOf(id)`, `itemsIn(id)`, `deckZ(d, x)`, `floorOf`, `ceilingOf`, `wallsOf`. `plan` is the whole record (`fresh/data/ship.json`), with stairs, runs of treads, wells (`cuts`), domes, lifts, machinery and so on. Print what you need with a small script in the scratchpad.

## Who draws what

* Your module draws, for each room it claims: floor, ceiling, the inner face of every wall (at .05 m inside the middle line, which is what `wallsOf` does), linings, all doors and windows in those walls, columns, stairs inside the room, furniture and lamps. Keep everything inside the room's ring and below the deck above.
* The ship's general code draws the other side of the walls, the outside of the deckhouses, deck slabs, the hull and every room not claimed.
* Export `rooms = ['a-lounge', ...]` with the ids you claim.

## Drawing (`ship/core.mjs`, `ship/fittings.mjs`)

`ship/smoking.mjs`, with `joinery.mjs` and `furniture.mjs`, is the worked example. Import from them freely, but do not edit them.

* `s.part({id, name, parent, material, evidence, status, ship, note, region}, g => {...})`. Ids start with your module's name. `status` is one of `measured` (plans), `photograph`, `sister` (then `ship: 'Olympic'`), `maker` (catalogue or purchase record), `similar` (a like ship, named in `evidence`), `film` (with its time), `inferred`, `unresolved`. Below C deck the plans are class plates: use `sheetOf(deck, room)`. Heights of walls and ceilings come from `ship/section.mjs`. `region` is inherited. Use one region name for the module, not beginning with `front` or `out`.
* Shapes: `quad(p, du, dv)` faces du×dv; `box(a, b, {bevel})`; `loft(rows)`; `turn([[r, z], ...], segments)` for turned work; `tube(points, r)`; `mould([[out, up], ...], path, {closed, up})` with `out` to the right of travel; `fill(ring, lift, {holes, flip})`; `panel(p, q, z0, z1, {openings})` faces the right of travel; `at(place(x, y, z, turn), draw)` for a local frame. `g.mat(name)` changes material. `g.step` is the spacing of points: light is stored at points, so use .25–.4 m on large faces and no less than needed.
* `onWall(p, q, s, z)` gives a frame on a wall: x along, y into the room (left of travel), z up.
* **Anything repeated more than about four times is a kind**: `s.kind('dining/chair', {material, evidence, status, solid: true}, g => {...})` drawn once about its own origin, front to +x, foot at z = 0. Then, inside a part, `g.put('dining/chair', x, y, z, turn, {scale})`. Prefix kind names with your module's name. `solid` for things that block light, such as tables and chairs. Kinds cannot contain lamps; add `g.lamp(...)` beside each `put`.
* `g.lamp([x, y, z], [1, .72, .42], power, radius)`. A bracket is about 3, a small ceiling light 5, a large electrolier 15. Glow comes from a lamp material such as `lampGlass`. Rooms should be lit well but not flat.
* Budget: 700,000 triangles drawn once and 60,000 per kind at most, usually far less. A chair wants 2,000–6,000.

## Materials and surfaces

* Look through `ship/materials.mjs` and `ship/palette/ship.mjs` first. Add your own to `ship/palette/<module>.mjs`, which already exists. `tint` multiplies the texture and is linear, `size` is metres per repeat, `coat` is varnish, `metal`, `rough`, `bump`, `glow`, `kind: 'glass' | 'lamp' | 'view' | 'portOutside'`. Material names must be unique.
* New textures: write `fresh/textures/<module>.py` using `texlib.py`, as `fresh/textures/ship.py` does. Tiles are 1024 × 1024 and must repeat, unless they are a single picture mapped 0–1. Use at most eight. Texture names start with your module's name. Run only your own script.

## See it

```
node fresh/build.mjs --only <module> --out fresh-<module> --rays 32
```

Then open `http://localhost:5229/fresh.html?pack=fresh-<module>` in **your own new tab** of the built-in browser (`mcp__Claude_Browser__tabs_create`, always pass your `tabId`). Reload with `navigate` after each build. When `window.fresh?.ready` is true, `await fresh.shot('<view>', 1280, 720)` saves `fresh/out/<view>.png`, which you then open with Read. You can also pass a view of your own: `fresh.shot({eye, target, fov: 60}, 1280, 720, 1, '<module>-test')`. Prefix every picture with your module's name. Use `--no-light` for quick checks of shape. Close the tab when done. The server is already running. Do not start another.

Export `views` with two to five good places to stand, eye 1.6 m above the floor: `{lounge: {name: 'Lounge (Fig. 78)', group: 'Boat and A decks', eye, target, fov}}`. Groups: `Outside`, `Boat and A decks`, `B and C decks`, `D deck`, `E, F and G decks`, `Machinery and holds`. Leave `exposure` out, so that the page meters it. Export `probes = {'<module>-<room>': {lo, hi, probe}}` with the box of each room and a clear point near its middle. Polished surfaces mirror that box.

## Rules

* Evidence is in `../cleanTitanic2` (read only): `docs/photo-survey.md`, `docs/`, plates in `evidence/magazine/figures/` and `evidence/magazine/pages_full/`, `evidence/magazine-vol4/`, `evidence/shipbuilder-volumes/figures/`, photographs in `evidence/video-every-picture/sources/`.
* Figures 99 to 103 exist twice. Those of the 1911 number (`p0283` to `p0286`) show *Olympic*'s suites C 63, B 63, C 76, C 84 and C 80: use them as `sister`. Those on `p0108` to `p0111` are *Mauretania*: `similar`, with her name.
* Most interior pictures are of *Olympic*. Say so with `status: 'sister', ship: 'Olympic'`. Where Titanic is known to differ, build Titanic and note it.
* Say in `note` what is inferred. Never invent evidence. Name the figure or file you actually looked at.
* Edit only your own files: `ship/rooms/<module>.mjs` (more files with that prefix are fine), `ship/palette/<module>.mjs`, `textures/<module>.py`.
* Write files with the Write and Edit tools. No heredocs, no scripts that patch source. No git commands that change anything. Do not kill processes. Do not publish anything.
