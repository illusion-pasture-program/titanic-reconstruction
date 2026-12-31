<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="fresh/logo/opentitanic-logo-dark.svg">
    <img src="fresh/logo/opentitanic-logo.svg" alt="openTitanic Project" width="640">
  </picture>
</p>

<p align="center">RMS Titanic, rebuilt from her plans and photographs. Walk her from the bridge to the boiler rooms, then stay for the night she sank.</p>

![Titanic from the starboard bow in the evening, her side lights lit](docs/pictures/hero.jpg)

The whole ship is here: the hull, all her decks, about 1,880 rooms and passages, the engines and the boilers. The layout comes from period plans. The rooms were built against photographs of *Titanic*, and of her sister *Olympic* where none of *Titanic* survives. Each part carries a note of the evidence it rests on, including when that is a guess.

Every picture on this page was taken inside the running ship. None has been retouched.

## On board

| | |
| --- | --- |
| ![Grand Staircase](docs/pictures/stairs.jpg)<br>Forward Grand Staircase, A deck | ![First-class lounge](docs/pictures/lounge.jpg)<br>First-class lounge |
| ![Dining saloon](docs/pictures/dining.jpg)<br>First-class dining saloon | ![Smoking room](docs/pictures/smoking.jpg)<br>First-class smoking room |
| ![Café Parisien](docs/pictures/cafe.jpg)<br>Café Parisien | ![Turkish bath](docs/pictures/turkish.jpg)<br>Turkish bath, cooling room |
| ![Boat deck](docs/pictures/boatdeck.jpg)<br>Boat deck | ![Second-class library](docs/pictures/library.jpg)<br>Second-class library |
| ![Wheelhouse](docs/pictures/wheelhouse.jpg)<br>Wheelhouse | ![Wireless room](docs/pictures/marconi.jpg)<br>Wireless room |
| ![Third-class cabin](docs/pictures/third.jpg)<br>Third-class cabin | ![Boiler room 2](docs/pictures/boilers.jpg)<br>Stokehold, boiler room 2 |

![Between the reciprocating engines](docs/pictures/engines.jpg)

## The night of 14 April

The sinking is a simulation. Water enters through the damage and finds its own way through doorways, down stairs and over bulkheads. Her trim and list follow from the water aboard. You can watch in real time, speed it up, or jump to any minute.

| | |
| --- | --- |
| ![Mail room flooding](docs/pictures/mail-10.jpg)<br>Mail room, ten minutes after the collision | ![Down by the head](docs/pictures/sinking.jpg)<br>02:00, down by the head |

![The stern rising, 02:10](docs/pictures/stern.jpg)

## Where to walk her

**This version does not run online yet.** The page downloads about 3 GB before the first step. [What it takes to fix that](fresh/STREAMING.md) is written down and open to anyone. Until it is solved, [opentitanic.org](https://opentitanic.org/) still shows the earlier, much simpler version. Its source is [in the history](https://github.com/illusion-pasture-program/titanic-reconstruction/tree/a550af0).

To see the ship on this page, build her on your own computer.

### What you need

* Windows, with a recent graphics card. This is what she was built and tested on (GeForce RTX 4070 Ti). Other systems are untested.
* About 32 GB of memory and 25 GB of free disk space.
* [Node.js](https://nodejs.org/) 24 or later, [Rust](https://rustup.rs/), and Python 3.12 with `numpy`, `scipy`, `pillow` and `opencv-python`.
* Chrome or Edge, for WebGPU.

### Build her

```
git clone https://github.com/illusion-pasture-program/titanic-reconstruction.git
cd titanic-reconstruction
npm install
npm run setup
npm run build
npm run dev
```

Setup draws the textures and compiles the tools. The build then works out the light in every room, about 20 minutes on the computer above. Open <http://localhost:5229/fresh.html?pack=fresh>.

The sinking is worked out separately and needs an NVIDIA card with CUDA. See [the night she sank](fresh/flood/README.md).

### Controls

| Key | Does |
| --- | --- |
| Mouse, W A S D | Look and walk |
| Shift | Run |
| Left click | Say what a part is and what the evidence for it is |
| G and H | Turn the crank of a machine within reach, forward or back |
| M | Deck plan |
| R | All settings and controls |
| F | Write a note on whatever you are looking at |

## What is known, and what is not

* **From plans of Titanic:** the hull, decks, walls, doors, windows, stairs and bulkheads, and where the machinery stood.
* **From photographs of Titanic:** among others the bridge front, promenades, Café Parisien, gymnasium, swimming bath and several staterooms.
* **From pictures of Olympic:** the Grand Staircase, lounge, smoking room, dining saloon, Turkish bath and most second-class rooms.
* **Guesses, marked as such:** nearly all colours, because the photographs are grey. The fittings of ordinary cabins, most pipe routes and the pictures on the walls.

Some things are still wrong or missing:

* She does not break in two. The real ship did, at about 02:18.
* The people in some of these pictures are not in this repository, so a ship you build yourself is empty.
* Some passages and cabins still have rough joinery and lighting faults.

## Help

Found something wrong, or know a better source? [Open an issue](https://github.com/illusion-pasture-program/titanic-reconstruction/issues) with a screenshot and what you expected to see. [CONTRIBUTING.md](CONTRIBUTING.md) has the details, and [ROOMS.md](fresh/ROOMS.md) explains how a room is built.

## Reuse

The project's own work is in the public domain under [CC0](LICENSE). Use it for anything, no credit needed. A few parts have other owners or other terms: see [SOURCES.md](SOURCES.md).
