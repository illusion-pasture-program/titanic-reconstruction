# Drawn surfaces: relief without triangles

The owner's direction, 22 December 2026: this "is the way to go for generating textures and things". Read this before you make a texture or model small relief.

**The example.** A science-fiction hatch by Utah teapot (@SkyeSharkie on X), kept in `../titanic-references/found/lead/` (`node fresh/crew/keep.mjs find hatch`). By its caption: 823 strokes, a 2048 x 2048 normal map, two triangles, no sculpt, no bake. The author says it was made with Python, numpy and numba, straight to pixels. Screws, louvres, cables and a perforated grille all read as solid. We have the picture and those words, not the code.

## How it works

Every stroke is a small formula for height: a rounded box, a bead, a rivet, a rope along a curve. Strokes are laid one over another into one height field. From that same list come all the maps, so they always agree:

| Map | From |
| --- | --- |
| Normal | slope of the height |
| Colour | the material of the top stroke, then wear on raised edges and dirt in hollows |
| Roughness, metal | the material of the top stroke |
| Occlusion | how deep a point lies below its surroundings |

## What we have and lack

`fresh/texlib.py` already draws in numpy: colour with roughness in its alpha, and normals with height in theirs. The page never read that height. numba is installed.

| Thing | State |
| --- | --- |
| A set of strokes with height and material (box, bead, moulding by profile, rivet, screw, louvre, grille, rope, pipe, dirt, chips) | Lacking. `relief`, in `fresh/strokes.py`; `architect` keeps `texlib.py` |
| Metal and occlusion for each pixel | There, by `speed`: next section |
| One-picture sheets of 2,048 | There, by `speed`; each counts as four: next section |
| Sheets holding many different things, each mapped 0 to 1, beside the repeating tiles of 1,024 | Can be used now. Leave 8 pixels of the same colour round each thing, or its neighbour shows from afar |

## How the maps are packed

Two PNG pictures a sheet, as before, `<name>.color.png` and `<name>.normal.png` in `public/fresh/tex`, both 8 bits a channel, four channels. Values run 0 to 1 and are written as value x 255, rounded.

| Picture | Channel | Old packing (`texlib.save`) | **New packing, for drawn sheets** |
| --- | --- | --- | --- |
| colour | red, green, blue | Colour, linear, times the material's `tint` | The same. Where metal is 1 it is the colour of the metal's reflection |
| colour | alpha | Roughness / 2, times the material's `rough` | The same. With `rough: .5` in the material, alpha is the roughness itself |
| normal | red | .5 + x / 2, x to the right | The same, but true slopes: see below |
| normal | green | .5 + y / 2, y **up** the picture | The same |
| normal | blue | .5 + z / 2 | **Occlusion**: 1 open, 0 shut in. The page works z out from x and y |
| normal | alpha | Height, read by nobody | **Metal**: 1 metal, 0 not. The material's own `metal` is not used |

**The mark.** The normal picture itself says that it is packed the new way: a PNG text chunk with the key `maps` and the words `occlusion metal`. Without it the page reads the old packing and the relief comes out wrong. In Python:

```python
from PIL import Image, PngImagePlugin
tag = PngImagePlugin.PngInfo(); tag.add_text('maps', 'occlusion metal')
Image.fromarray(normal_rgba).save(f'{OUT}/{name}.normal.png', pnginfo=tag)
```

Nothing has to be said in the palette or the build. A picture opened and saved again by another tool loses the mark. There is no place left for height: keep it in your script.

**What the maker must see to**
- **Slopes are true ones**, metres of height to a metre across the ship, in both directions: a door .8 wide and 2.1 high, mapped 0 to 1 both ways, has its height differences divided by .8 / width in pixels across and by 2.1 / height in pixels up. Then x = -slope across, y = -slope up, z = 1, brought to length 1. The page does not stretch relief with the mapping, as it does in the old packing.
- Set `bump: 1`, and `coat: 0` unless the whole sheet is varnished. `coat` lies over metal too.
- Slopes steeper than about 70 degrees are lost in rounding, and from afar the two walls of a groove cancel. That is why a groove also needs occlusion.
- **Occlusion dims soft light and mirrored surroundings.** It does not touch the sun, the highlights of lamps, or what comes straight from a lamp. Do not darken the colour in hollows a second time. Dirt is another matter.
- **Relief knows where the lamps are**, on sheets of the new packing only. The baked light of lamps is one sum. The page works out how much of it comes straight from the nearest lamps, at most twelve and within 9.5 m, never more than was baked, and lets that part fall on the relief from their side. It asks no wall in between, so a lamp in the next room can turn the light a little. Daylight still falls on relief as if from above.
- Do not repack old textures: their grooves would look a little different from afar. Old ones look exactly as they did.
- `remember` in `texlib.py` still wants the mean colour, for the light baker. The baker sees no metal inside a sheet and bounces that colour as paint.

**Size.** Both pictures 1,024 square, or both 2,048 square. The page sees which. What they cost on the card, all sizes included:

| | Memory, packed for the card | From the PNG | Time, passage on E with every wall drawn this way |
| --- | --- | --- | --- |
| Old packing, 1,024 | **2.8 MB** | 11.2 MB | 3.93 ms packed, 3.93 to 4.00 from PNG |
| New, 1,024 | **2.8 MB** | 11.2 MB | 4.00 ms from PNG |
| New, 2,048 | **11.2 MB**, as much as four of 1,024 | 44.7 MB | 3.80 ms from PNG |

**Room.** Count 1 for a sheet of 1,024 and 4 for one of 2,048. The whole ship may count **340**: that is the 973 MB which the 87 sheets took from PNG at full speed. The ship as built on 22 December counts 87, or 243 MB. So 253 are free: **63 more of 2,048, or 169 more of 1,024**, for the card takes at most 256 of one size. This holds while the card is not full of other things: every open page of the ship takes over 1 GB.

**Packing for the card.** After drawing, run

```
node fresh/pack.mjs            # or with the names of your sheets
```

It writes `<name>.color.bin` and `<name>.normal.bin` beside the PNGs: BC7 blocks with every smaller size, made the way the page makes them. Only pictures that changed are done. A sheet of 1,024 takes about 2 s, one of 2,048 about 8. The PNG stays the source; never edit a `.bin`.
- If one sheet in use is not packed, or its PNG has another length than when it was packed, the page takes **all** from PNG and says so in the console. That is right to look at but costs four times the memory. A PNG drawn anew that happens to have the very same length is not noticed by the page, only by `pack.mjs`: so always run it.
- What is lost: by eye nothing, in 55 pictures compared. Flat dark colours, varnish and gradients show no squares. Largest differences are single pixels at sharp edges of relief with a highlight.
- Best kept: smooth slopes, and metal and occlusion that change where the relief changes. Worst: noise of single pixels in all channels at once, as in carpet pile.

## When to draw and when to model

A normal map changes the light, not the shape. It is flat from the side, has no outline and hides nothing.

| Draw it | Model it |
| --- | --- |
| What stands out **up to about 8 mm**, or lies sunk up to about 12 mm with sloping sides: panel mouldings, pressed walls, plate laps, screws, plaster ornament, tile joints, cane, carpet pile | Anything seen against the light or in outline: cornices, handrails, handles, knobs, taps, lamps, chairs, the edge of an opening |
| Deeper things seen only straight on from 2 m or more: grilles above doors, bolts high up, distant ceilings | **Bolts and nuts near a walkway, 19 mm and up.** Drawn, they are flat stickers from the side, at 2 m as well |
| Louvres in doors, if nobody walks close along them | Louvres seen closely from the side: drawn gaps stay open where real slats close them. Pipes and cables standing clear of a wall |
| Wear, dirt, brush marks, grain | Everything that moves |

**Where these numbers come from.** The trial below, from .5 m and 2 m, straight on and at 70 degrees. Good at every view: ornament of 1 to 2 mm, a moulding 4 mm proud and 8 mm sunk, a rib of 8 mm. Bad along the wall: bolts of 25 mm, a knob of about 40 mm. Nothing between 8 and 19 mm proud was tried, so the true limit lies somewhere there.

**Drawing saves triangles, not memory.** The modelled door is 20,778 triangles and 1 MB. The drawn one is 176 triangles and two sheets, 5.6 MB packed. In memory the two pay only from about 6 different doors on (23 before packing), and copies of one modelled door (`placed`) take next to none. So draw what many different things share, or what cannot be modelled: wear, grain, brush marks.

Often both, and that was the best in the trial: the drawn door with a modelled knob, button and stop has 972 triangles, and only its slats give it away close along the wall.

## Rules

- Sizes come from evidence, in millimetres, and are turned into pixels. At 1,024 pixels to .8 m a pixel is .8 mm.
- Draw from the photograph. Never paste a photograph of a museum into a texture.
- Relief must catch the light from the right side: green up, as `texlib.py` writes it. Check with one lamp from above.
- Each sheet of 1,024 costs 2.8 MB on the card, packed. Share sheets all the same, and run `node fresh/pack.mjs` after drawing.
- The same strokes and seed give the same picture every time.

## First trial

Done by `relief`, 22 December 2026: the entry door of B-58 (H1728, *Titanic*) and a bolted door frame with pressed walls (H1598, *Olympic*), each drawn, modelled and mixed, in six equal cells. The lead has still to judge.

- Look: `fresh/out/stage3/relief-compare.png`, and every view in `relief-all-door.png` and `relief-all-frame.png`.
- Again: `python fresh/textures/relief.py` (10 to 60 s), `node fresh/relief.mjs` (half a minute), then `fresh.html?pack=fresh-relief`.
- The kit is `fresh/strokes.py`; `textures/relief.py` shows how to use it. Running the kit draws a specimen of every stroke.

What we learned for the next maker:
- **Do not cut a face in two sheets in the middle of plain paint.** The baked light of the two edges differed by up to 5 per cent and showed as a line. Cut at a real joint or moulding.
- Metal beside paint on one sheet works.
- A texel of 1 mm is a little soft from .5 m. The lock, at .6 mm, is crisp there. Give small things that people look at closely a finer place on the sheet.
- Compare with the photograph after the first drawing, not only before. The slats were too black, the corner squares half the size and the band too hard, and all three looked fine by themselves.
