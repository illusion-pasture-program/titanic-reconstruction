# Reciprocal HRC and the ship's lighting

[Orion Reed's Reciprocal HRC demo](https://orionreed.github.io/radiance/reciprocal-hrc/) is a useful reference for how much light should reach the far side of a screen or a partially obscured lamp. Its reciprocal property gives a useful check. Swap a source and receiver in a static medium and the transport between those points should agree. The [Holographic Radiance Cascades paper](https://arxiv.org/abs/2505.02041) covers the underlying 2D approach.

## Where it could help

The [lamp bake](../src/walk/lampField.js) currently sums lamps over a clipped range and stores their combined strength and direction. A boiler, screen or pipe inside that range can stand between the light and the surface. The furnace shader adds light per grate within an aisle and estimates haze along the view. A better occlusion estimate could help both the pools of light and the illuminated steam behind obstructions.

The cheapest useful trial would be an offline comparison in a single stokehold aisle. Render a section through a furnace door and a nearby screen. Compare transmission through the open door, at the screen edge and behind the screen with the existing field and a 3D visibility calculation. Test a second height at the overhead grating. A single plan slice cannot distinguish a grating from a ceiling or see light passing above a low obstruction. Preserve the existing 3D representation, dynamic grate intensity, outages and cooling. A static bake cannot respond by itself to moving steam.

## Runtime cost

The linked demo uses WebGPU compute and a square 2D emission and opacity grid. Its output is a light field. It does not simulate steam motion, free water surfaces, astronomical positions or specular reflections. The game uses one WebGL renderer. There is no added runtime, second canvas or inter-engine texture transfer.

From the reciprocal demo's buffer allocations, excluding cones, display textures and driver overhead, a single 256 by 256 solve needs at least 14.67 MiB of allocated buffers and 34 dispatches. At 512 by 512 this grows to 62.60 MiB and 38 dispatches. Buffers can be reused between slices, but each slice needs another solve. These are allocation estimates, not frame time measurements. For comparison the whole current 512 by 96 by 96 RGBA8 ship lamp texture takes 18 MiB on the GPU.

For a grid of side N the inspected implementation stores two 16-byte-per-pixel fields and two 8-byte-per-pixel leaves. At scales k = 2, 4, ..., N/2 it keeps 8 bytes per entry for (N/k)(2k+1)(N+1) entries. The two scratch buffers each take the larger of 12 bytes per entry at k and 8 bytes per entry at 2k for k = 1 and 2. There are two sweeps of 2 log2(N) + 1 passes, each with 256 parameter bytes. The demo can change independently of the game.
