# Filming the reconstruction

## From collision to 02:18

The five-minute film uses the walk's own WebGL renderer, ship clock and [flooding simulation](../docs/flooding.md). The [sky check](../docs/night-sky.md) uses a fixed camera and an independent Jupiter track. Generated footage stays in the local delivery folder.

Start the development server with `npm run dev`. In a second terminal from the project root, use Python with Playwright, NumPy, SciPy and SoundFile. The camera uses Edge and the final encode uses FFmpeg with libass and NVENC.

```sh
python film/foundering.py preview
python film/foundering.py shoot
python film/foundering_music.py
python film/foundering_finish.py
python film/night_watch.py
```

## RMS Titanic · A Walk Through 1912

The 2 minute 15 second film opens at the bow. It follows the printed profile into B Deck, matches the stair on the paper to the compiled ship, then tracks the decks as they settle into place. The rest of the tour runs from daylight above the bridge to the promenade at night. A separate two-minute cut presents only the model and score.

## Picture and sound

In the browser edition, all 24 model shots use the reconstruction's own walk scene, rendered at 2560 × 1440 on a fixed 24 fps clock and downsampled to 1920 × 1080. The camera, temporary deck separation and light changes operate entirely in memory. This cut predates the passenger lift and docking bridge revisions in the Cycles edition. The spaces, lighting and fittings show a reconstruction that includes interpretation where the historical record is incomplete.

The two printed images are direct views into the following original scans from the period publication.

- At 0:06, *The Shipbuilder*, June 1911 special number, Plate III, “The White Star Triple-Screw Steamers Olympic and Titanic”. File `film/scans/the_shipbuilder_special_numbers_0316.jp2`.
- At 0:12, *The Shipbuilder*, volume VI, April 1912, “The White Star Liner Titanic”, page 223, Fig. 2, forward part of the B Deck plan. File `film/scans/the_shipbuilder_vol6_0238.jp2`. The edit uses the published drawing directly. Its camera framing follows the comparison in `src/ship/titanicB.js`. The match cut illustrates the spatial correspondence and makes no change to the ship's calibration.

*Across the Water* was composed for the film at 80 beats per minute. The keys, harp, strings, chimes, low percussion and sea ambience are synthesized in `score.py` from oscillators and filtered noise with a seeded reverberation field. There are no third-party recordings, samples or music tracks. The stereo master is 48 kHz 24-bit PCM.

## Rebuild

The two original files listed above are included in `film/scans` under their original filenames. No complete magazine archive is needed. Run from the reconstruction root on Windows. Install the project dependencies and start `npm run dev` on port 5220. The camera uses Microsoft Edge through Playwright. The compositor uses the Windows fonts Baskerville Old Face, Gill Sans and Garamond Italic. FFmpeg and FFprobe must be available on PATH.

```powershell
python -m pip install playwright pillow opencv-python numpy soundfile scipy
python film/render.py shoot letters trace assemble chase over boats wheel deck grand hall cabin lounge cafe saloon turkish pool heat engine screws stern quarter approach nightprom night
python film/score.py
python film/finish.py
python film/finish.py clean
ffmpeg -y -i 'dist/negative/Across the Water.wav' -af 'volume=-3dB,afade=t=out:st=133.2:d=1.8' -c:a flac -sample_fmt s32 -metadata 'title=Across the Water' -metadata 'album=RMS Titanic | A Walk Through 1912' film/delivery/Across-the-Water.flac
ffmpeg -y -i 'dist/negative/Across the Water.wav' -af 'volume=-3dB,afade=t=out:st=133.2:d=1.8' -c:a libmp3lame -b:a 320k -metadata 'title=Across the Water' -metadata 'album=RMS Titanic | A Walk Through 1912' film/delivery/Across-the-Water.mp3
ffmpeg -y -ss 33 -i film/delivery/Titanic-A-Walk-Through-1912.mp4 -frames:v 1 -q:v 2 film/delivery/Titanic.jpg
```

Camera paths are in `sequence.py`. Re-render individual shots by giving their keys after `shoot`. Use `python film/finish.py preview` to check the edit with stills. Intermediate shots and the WAV are under `dist/negative`. Keep the finished movies under `film/delivery` when rebuilding the site as a site build can clear `dist`. Both directories of rendered media are excluded from Git.

## Blender Cycles edition

The shell export includes the hull's smooth surface normals. If an older export reports missing normals, rerun `python film/export.py` before shooting. For a close inspection, render `letters` at `--still .5` and compare the white plating above the name with the black plating below. The porthole rims should cast short shadows. Long triangular streaks extending to the deck edges indicate a mesh or shading error.

These cuts use the same shot clock, music, archive scans and B Deck match cut. The model shots render directly at 1920 × 1080 and 24 fps with Cycles, AgX, an animated sea, separate daylight and evening skies, soft fill and local pools of light. Lighting is a visual interpretation. The propeller study uses a studio backdrop.

Run from the repository root with the local site running. Use Blender 4.5 LTS and FFmpeg. The tested GPU path uses OptiX. Add `--cpu` to the shoot command for CPU rendering. The Python packages listed below supplement the original film requirements. The browser exports the current compiled scene with its materials, texture coordinates, object transforms and instances. Run the export again after any model change.

```powershell
python -m pip install shapely
python film/export.py
python film/audit_lights.py
python film/audit.py
python film/score.py
python film/shoot.py --blender blender
python film/finish.py blender
python film/finish.py blender clean
```

`shoot.py` can take one or more shot keys, such as `grand`, for a partial render. Try `--still .5 --width 960 --out dist/studio/proofs` to check the midpoint of each shot. Day and sunset exterior views share a simplified set. The walking cameras and the night exterior use the full ship, including doors and furnishings, so long passages and reflections can see beyond the camera path. The assembly and plan views still use deliberate sections. Rendered PNGs under `dist/studio/frames` resume by filename. Use an empty frame directory after changing geometry, resolution, cameras or lighting. The two final movies go to `film/delivery`.

The Blender night shots use the lamp positions from the same compiled model as the walk. Re-export after moving a light, its host room or deck. The promenade uses A Deck fixtures. The last exterior uses all decks with brighter lamps to keep distant windows legible. Lamp power, colour and the choice of which rooms are lit are artistic interpretations. Clear single-surface panes transmit light straight through and reflect more at grazing angles. The decorated panes use their existing pattern to mask the opaque leading. Check `nightprom` near the start for the pattern, then near the end for the sea through the port screen and the furniture in the curved reading-room bay.

To check long sightlines, render `hall` and `nightprom` together. The runner in the C Deck passage should continue to a wall. The enclosed promenade should extend past the last bay window. Check the direction of the wood grain at a doorway too. The leaf panels and jambs run vertically, the head and cross rails run horizontally, and the handrail follows the passage.

The optional geometry audit checks axis-aligned triangles larger than 4 cm² across separate fixed meshes. It measures overlap greater than 10 mm² and omits indexed and instanced geometry as well as intentionally offset hull paint. The in-app compiler also handles oblique faces and reusable parts. These checks cannot certify every GPU, distance or moving part.

## Editable shot

For a portable six-second sunset shot, run the following command from the repository root after exporting the mesh.

```powershell
blender -b --factory-startup --python-exit-code 1 --python film/cycles.py -- approach --samples 36 --save --still .5 --out dist/studio/set
```

Open `dist/studio/set/approach.blend`. Before sharing a new scene, check the packed file records and saved file browser paths as well as the visible texture paths. The 144-frame camera move, lens, sea motion, lighting and packed textures are stored in the file. This set contains the exterior for that shot. The live ship model and its constraints remain in the reconstruction project. After a geometry change, run the exporter again and rebuild the shot.
