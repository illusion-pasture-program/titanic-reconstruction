# Sources and reuse

## Original work

The contributors apply [CC0 1.0 Universal](LICENSE) to the rights they hold in the original code, model, research measurements, documentation, rendered footage, film edit and original music for this release. This includes the original material in the browser and Blender editions, the editable scene, stills, comparison page and *Across the Water*. No attribution or share-alike condition applies to these contributions.

The [Creative Commons summary](https://creativecommons.org/publicdomain/zero/1.0/) explains the waiver and its limits. Please keep the original available to everyone. Copyright in new contributions does not confer exclusive rights over the pre-existing material under [17 USC § 103(b)](https://www.law.cornell.edu/uscode/text/17/103). The dedication leaves third-party rights, patents and trademarks alone.

## Historical evidence

See the [wireless and C Deck source notes](docs/wireless-and-c-deck.md) and [engine study references](docs/engine-room.md). The new machinery comparison plates and figures are from the 1911 special number. Browne’s photograph, modern wreck imagery, reference books and third-party footage are excluded from the distribution.

| Material | Use and location |
| --- | --- |
| *The Shipbuilder*, 1911 special number on Olympic and Titanic | Shared profile, general arrangements, sections, machinery and interiors. Selected pages and details in `evidence/magazine`. Some illustrations show Olympic. |
| *The Shipbuilder*, April 1912, vol. VI, pp. 222–223, Fig. 2 | Titanic's revised B Deck in `evidence/shipbuilder-volumes`. The [film notes](film/README.md) identify the two original JP2 scans used on screen. |
| [United States National Archives, item 5722336](https://catalog.archives.gov/id/5722336) | Profile and upper-deck comparisons. See `alignment/nara.json`, the companion JPEGs and `evidence/plans`. |
| [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) | Simplified 1:110m coastline in `data/evidence/chart-coast.json`. |

The evidence collection also contains registered strips, comparison crops and overlays prepared from those records. The project claims no exclusive rights over the historical sources. Repository inclusion does not relicense any underlying third-party material. Check the source record for your intended use and jurisdiction.

The 1911 and 1912 issues are historical publications. For U.S. term guidance see the [Copyright Office](https://www.copyright.gov/help/faq/faq-duration.html). The [catalogued deck views](https://commons.wikimedia.org/wiki/File:Deck_Views_of_RMS_Titanic_-_DPLA_-_d1f1d1cb8d7c33ec4579d41f41f74802_(page_2).jpg) are marked public domain in the U.S. Archive custody alone does not establish copyright status. Natural Earth publishes its data as public domain.

## Derived measurements

* Samuel Halpern, [*A Matter of Stability and Trim*](https://titanicology.com/Titanica/Stability%26Trim.pdf), Appendix B, reproduces the Harland & Wolff body plan. Measured half-sections in [body-plan.json](data/evidence/body-plan.json) support the hull. [Ship dimensions](src/ship/shipDef.js) also cite the reported hydrostatics and sheer plan. The control view plots measured points on a metric grid. It does not supply an independent tracing check.
* Peter Davies-Garner, *RMS Titanic: A Modelmaker’s Manual* (2005), pp. 28 and 40–41, informs the [rudder](evidence/RUDDER_AND_STEERING.md), including the lower blade, hinge spacing, taper estimates and launch photograph readings. Other uses include hull markings, boats, anchors, rigging and lamps. See [walk notes](docs/walk.md). The comparison tools use original measurement plots and a schematic alongside period profiles.
* The [machinery reference](docs/references/README.md) describes discharge recesses. An annotated G Deck plan attributed to Paul Lee and a period-plan reproduction informed the interpretation of a possible hoist and platform. Neither supplies the registered coordinates. The comparison uses the 1911 G, F, orlop and tank-top drawings.
* The British inquiry report, White Star Line passenger accommodation plan (SSHS-FIRST-1912), Stuart departure photograph and other sources are identified with the applicable observations in the walk notes. Finishes and fittings include inferred features.

The publication citations identify the basis of the measurements. CC0 covers only the contributions described above. It cannot grant rights to the cited publications, photographs, drawings or any protected expression in derived material. No worldwide rights clearance is asserted.

## Reproduction

Run `npm ci` and `npm test` from the repository root. Use `node tools/measurement-plots.mjs` to check the plots or append `--write` to regenerate them. [Review identities](data/evidence/scope-map.json) connect exact rebuilt input hashes to unchanged accepted measurements. These are reproducibility records, not new reviews of substituted illustrations. Changing checked inputs invalidates the mapping. The source tests check the approved records and independent geometry tolerances.

Only optional scan extraction needs full source plates. [Registration](data/evidence/plan-registration.json) lists conventional names under `inputs/` for full-resolution PNGs with matching scan origins. Plates III, IV, V and VI, Fig. 14 and NARA 5722336 must match the registered pixel grids. A different scan or compression may require recalibration. Included rectified sheets and detail windows are sufficient for the app, comparisons, tests and films. The [film notes](film/README.md) give separate rendering instructions.

## Night sky and water

The [apparent stellar positions and diffuse sky map](data/evidence/atlantic-sky-1912.json) adapt David Nash / Astronexus's HYG v4.1 under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). See the [credits](public/sky-credits.txt) and [calculation and verification notes](docs/night-sky.md). The separate Jupiter check uses NASA/JPL Horizons.

The [water renderer](docs/water-rendering.md) includes adaptations from WateryJS and Swash. Retain the [MIT notices](public/water-licenses.txt). These contributions and the derived HYG data retain their own licenses.

## People and animation

The [population notes](docs/living-ship.md) describe the roster, boat assignments and inferred routes. The release contains anonymous simulation inputs. The external research workbook and source roster are separate.

The character models were created with Tripo and rigged with Meshy. Motion data includes offline work with NVIDIA Kimodo and SOMA. The model weights are not distributed here. See [passenger hands](docs/passenger-hands.md) for MakeHuman and Handcraft credits, [Humanoit](docs/motion-notices/humanoit.txt) for its notice, and [Three Procedural Locomotion](src/vendor/three-procedural-locomotion/LICENSE) for its license. Retain the applicable third-party notices.

## Software

[Three.js](https://github.com/mrdoob/three.js/blob/dev/LICENSE) and [Vite](https://github.com/vitejs/vite/blob/main/LICENSE) are external dependencies. npm installs the versions in `package-lock.json`. Respect their licences and the licences of any tools you redistribute. The film scripts use system fonts, Edge, Python packages, Blender and FFmpeg. Their binaries and font files are separate from the release.
