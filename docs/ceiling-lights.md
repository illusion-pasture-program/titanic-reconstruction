# Ceiling lights aboard Titanic

[Walk the A Deck corridor at night](http://localhost:5220/walk.html?place=a-corridor-from-forward-first-class-entrance-toward-lounge&light=2). Look up at the first bowl, then turn toward the forward entrance for the painted fitting.

## What repeats most often?

The original walk used one ceiling fitting in 2,443 places. There were 2,139 room placements, eight in the gymnasium and 296 in passages. Count one assembled fitting at each placement, once across all material passes. The same convention gives 1,840 hinged door leaves across three finishes (962 oak, 462 walnut and 416 painted) and 1,012 washstands. Structural members, rivets, individual pieces of trim and components inside other assets are outside this comparison.

The revised model has **2,446** of these ceiling lights. Replacing seven with ten in one A Deck passage accounts for the difference. Other lights such as chandeliers and promenade lights are separate. These are counts in the reconstruction. There is no surviving Titanic lighting plan in the material checked here that establishes a shipwide total for this fitting.

| Model design | Count | Diameter × drop | Basis |
| --- | ---: | --- | --- |
| Plain globe | 1,962 | 178 × 156 mm | Glazed ceramic seat, metal collar and opal shade. Profile and dimensions inferred. |
| Passage globe | 180 | 228 × 175 mm | Adds a mahogany back and four screws in the more elaborate cabin passages. Allocation and dimensions inferred. |
| Service lamp | 294 | 108 × 155 mm | Ceramic seat, bayonet holder and exposed filament lamp. Bulb based on a period specimen. Room allocation and socket inferred. |
| Cut-glass bowl | 9 | 220 × 150 mm | Overall size from fittings attributed to Olympic. Location and quantity by comparison with her inventory. |
| Painted globe | 1 | 178 × 156 mm | Inventory identifies a painted fitting. Its shape, colour and position are conjectural. |

## What the period records establish

The 1911 special number of *The Shipbuilder* describes [the electrical equipment](https://www.encyclopedia-titanica.org/the-electrical-equipment.html). Its roughly 10,000 incandescent lamps on Olympic include many kinds of use. Counting bulbs cannot give the number of ceiling fittings. The account describes mostly tantalum lamps, many majolica fittings in passenger spaces and special ormolu work by N. Burt & Co. Public rooms and suites had individual decorative schemes. A single elaborate design throughout the ship would be hard to justify.

The stateroom photographs in figures 107–111 show other electrical fittings, including a fan, gimballed lamps and a table lamp. They leave the everyday ceiling profile uncertain. A [surviving gimbal lamp](https://www.titanicmuseum.org/artefacts/white-star-line-first-class-gimbal-lamp/) is useful evidence for bedside lighting. It serves a different purpose. The 1911 Olympic photographs of a [second-class stateroom](https://www.rmg.co.uk/collections/objects/rmgc-object-20504) and [third-class entrance](https://www.rmg.co.uk/collections/objects/rmgc-object-20508) help establish the exposed overhead structure. Neither supplies dimensions for an ordinary cabin globe.

For the service lamp, the [Science Museum Group's Siemens & Halske example](https://collection.sciencemuseumgroup.org.uk/objects/co8420546) gives a 125 × 55 mm envelope including the cap. About 20 mm sits in the model holder. The [tantalum filament construction](https://lamptech.co.uk/IN%20Tantalum.htm) informed the wire cage. The wires are thickened for visibility. The specimen does not identify Titanic's supplier. The exposed lamp is a working assumption for crew, store and machinery spaces. Evidence for guards or enclosed shades in particular rooms should supersede it.

## A Deck, forward staircase to lounge

[Olympic's 1935 disposal catalogue, lot 373](https://www.encyclopedia-titanica.org/titanic-store/1935-olympic-auction.pdf#page=16) identifies this starboard corridor by its endpoints and lists nine gilt-bronze fittings with cut-glass bowls and one painted fitting. Its two illuminated indicators are a different item. Lot 372 lists seven fittings with globes elsewhere. Lots 222 and 339 group fittings from multiple rooms. None of those counts justifies repeating the cut-glass design in every passage.

The catalogue was made after years of service and refits on the sister ship. The reconstruction borrows the ten fixtures as a testable hypothesis for this corridor on Titanic in 1912. The passage on the A Deck plan has no legible lamp centres. The ten are spaced evenly over the compiled 22.64 m run, about 2.26 m apart. The painted fitting is at the forward end. Both order and spacing are inferred. The A, Boat and B Deck drawings were checked against the registered passage and its ends. No tie, deck height or boundary was changed to make the fittings fit.

[Anderson & Garland, lot 710](https://www.andersonandgarland.com/auction/lot/lot-710---rms-olympic-interest-a-fine-set-of-four-ormolu-and-cut-glass-ceiling-light-fittings/?lot=351491&sd=1) describes four single-bulb fittings attributed to Olympic. [Henry Aldridge, lot 198](https://www.easyliveauction.com/catalogue/lot/a556b5396a855178669c168838d714eb/0af8d24542e81eb9357e7ef448a6646f/auction-of-titanic-white-star-and-transport-memorabilia/) reports the same overall dimensions. Similar descriptions may refer to related objects. The attribution remains uncertain. The model uses the measured envelope, a wood base, gilt relief, four radial knobs, a ribbed diamond-cut bowl and a star underside. The finish under later paint, relief pattern, facet count and internal lamp are interpretations of the photographs. All geometry is generated in the project.

## How to revise and check it

The count belongs to the named passage in [promenadePlan.js](../src/ship/promenadePlan.js). [ceilingLights.js](../src/walk/ceilingLights.js) derives positions from the room, keeps the sizes fixed and checks the actual ceiling and trim triangles. The Boat Deck roof spans its corners while the local sheer curves. Using the deck formula alone had left 23 fittings up to 21 mm clear of their support. Ordinary placements can shift locally to clear obstructions. A blocked scheduled position reports a layout conflict. Light positions follow their fittings. The point sources sit below the shades to light the room. Their output, colour and the appearance of the glass are artistic approximations.

With the development server running, run `python film/export.py` then `python film/audit_lights.py`. The audit independently intersects the exported triangles at each mount centre, checks the 3 mm seating allowance and verifies the transforms of every material part. This tests construction and placement. Historical identification still depends on the evidence above. The [layout tests](../tests/ceilingLights.test.js) exercise a changed parent, obstructed fits and ceiling contact.
