# Contributing

This ship is unfinished, and parts of her are certainly wrong. Pointing at one of them is a complete contribution.

## Report something

[Open an issue](https://github.com/illusion-pasture-program/titanic-reconstruction/issues) with:

* a screenshot, and where on the ship it is;
* what you see, and what you expected instead;
* why, if you know: a plan, a photograph, a line of testimony.

One problem to an issue. Questions are welcome too: "Was there really a door here?" is useful.

In a ship you built yourself, press **F** on the thing that looks wrong and write a note. It is saved with a picture and the exact place in `fresh/crew/feedback` on your computer. It is not sent anywhere, so attach it to the issue yourself.

## Send a change

* Read [how to build one part of the ship](fresh/ROOMS.md) first.
* **Every part needs its evidence.** Name the source, and choose the honest status: `measured`, `photograph`, `sister` (known from *Olympic*), `inferred` or `unresolved`. The build stops if a part known only from *Olympic* does not say so.
* If one thing is wrong, look for the same fault elsewhere and mend the cause.
* Run the checks for what you touched, such as `node --test tests/fresh-funnels.test.js`. Many need the textures from `npm run setup`, and some need a finished build. Say which you ran, and do not weaken a check to make it pass.
* Where two sources disagree, record both.
* Leave tool credits and "generated with" lines out of commits.

Comments in the code name files such as `crew/photos/…`, `crew/props/…` and `../titanic-references/…`. Many of those are working notes and pictures that are not published here.

## Licence

By sending a change you place it in the public domain under [CC0](LICENSE). Send only what is yours to give. Do not add scans, photographs or text from someone else's publication unless they may be redistributed, and list any new source in [SOURCES.md](SOURCES.md).
