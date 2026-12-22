# Passenger hands

The seated reader, card players and walking families use the same hand meshes in Explore and the Sunday film. A close actor has two additional draws. Each hand has a single continuous surface from the wrist through the thumb web and fingers. The geometry and release morphs are cached per grip. The far crowd keeps the existing instanced wardrobe. Tea uses its separately calibrated handle contacts.

## Rebuild

The sources are [Handcraft](https://github.com/kevintngo/handcraft) at af2c578 and the [MakeHuman data directory](https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data). Handcraft is covered by the [project](motion-notices/handcraft.txt) and [third-party](motion-notices/handcraft-third-party.txt) notices. MakeHuman released the [base mesh and rig assets under CC0](https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md). The mesh credits Data Collection AB, Joel Palmius and Jonas Hauquier.

Use the Handcraft checkout with its preview dependencies installed. Supply the MakeHuman data directory containing `3dobjs/base.obj`, `rigs/default.mhskel` and `rigs/default_weights.mhw`. Python needs NumPy and SciPy. From the game root run

```sh
node tools/bake-morning-hands.mjs ../TitanicMotionLab/refs/handcraft
python tools/bake-hand-skin.py ../makehuman/makehuman/data
node --test tests/crowdRigs.test.js tests/morningLife.test.js tests/population.test.js
```

The first bake samples Card, Pinch, Line and Rest in wrist coordinates at one tenth of a millimetre. The second transfers the finger directions to the weighted right hand, seats the pads against the props and subdivides the skin. Only `handSkin.json` is loaded in the game. The other side mirrors at the wrist.

## Fitting and review

- The wrist frame points X down the fingers, Y toward the right thumb and Z toward the back of the hand. The baker exports `mounts` with the skin. [grasp.js](../src/walk/grasp.js) uses those same wrist transforms at runtime. Keep the signed distances in `gaps` consistent with [prop geometry](../src/walk/morningProps.js). Fit each digit by rotating its chain at the base. Preserve segment lengths and the source curls, with a distal thumb adjustment for the book. Check the quantized surface after subdivision.
- The fan uses Card and its opposite grip Fan. Morph Fan into Deal on the way to the table. Keep the pinch closed throughout the lift and return. The book uses a mirrored Book grip with Page for the moving corner. Check both faces of the board and the lower corner of the moving leaf.
- Leave the cuff triangles weighted to the wrist. Some extend well past the imported hand joint. Reuse the original index when the pooled actor leaves the detailed pose.
- Inspect a full card draw and release from above and from the side. Check the thumb web, the wrist inside the sleeve, and the gap between the index pad and the paper. For the adult and child check both walking directions and the release at a turn. Measure reach to each wrist after subtracting its offset to the shared grip. Measuring to the knuckles can release the child mid-stride. The 31 cm lead is an animation choice. A shared ticket is evidence of a travelling party only.
- The film renderer must advance machinery elapsed time as well as passenger time for every shutter sample. Compare the smoke above the same funnel at the beginning and end of the opening shot.
