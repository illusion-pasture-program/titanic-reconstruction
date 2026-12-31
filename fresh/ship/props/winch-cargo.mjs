// Electric cargo winch, 3 tons, Sunderland Forge: two at hatch 3, one each at 5 and 6. Drawing and sizes: _winch.mjs.
import {drive, draw, elAt} from './_winch.mjs';

export default {
  name: 'winch-cargo', label: 'Electric cargo winch, 3 tons',
  evidence: 'H1536, poop of Olympic from forward: winch 6 with its two drums outside two pedestals, split case between; The Shipbuilder 1911, p0314: four of 3 tons by the Sunderland Forge & Engineering Co., 100 feet a minute; Fig. 130 for what lies behind the case; NARA 5722336 for place, length and breadth of the bed',
  status: 'sister', ship: 'Olympic',
  note: 'Behind the coupling it is the machine of Fig. 130, a quarter larger; H1536 shows only its lid and the levers at the side. Inferred: 25 to 1 in one worm, 418 turns of the motor, a six-armed drum. In H1536 two flat bars stand up beside the lid and a dark flat round lies before it: not understood and not drawn.',
  mount: 'floor', budget: 60000, wear: 4, material: 'store/black-paint',
  options: {form: 'plain', hand: 1},
  forms: {near: {with: {form: 'near'}, at: 7}, far: {with: {form: 'far'}, at: 34}},
  joints: {el: elAt('cargo')}, // hand -1: elAt('cargo', -1)
  look: [0, 0, .65],
  works: w => drive('cargo', w),
  photos: [{file: 'harland-wolff/H1536.jpg', crop: [930, 660, 1190, 880], note: 'Olympic, poop, 1911', light: 'day',
    // The eye is where skylights, cowl and crane of the same poop put it. With only aim, roll and lens free, eight
    // readings of drum rims and case (nearly one plane, so no use for the eye itself) come to 4.7 of 1200 px, 4 cm;
    // their lens is 1.73 widths, that of the ship's fittings 1.775.
    // eye -4.352, -20.634, 4.519, target .073, -.490, .703, up -.0144, .0377, .9992, fov 5.86. Not given to the
    // bench: he stands behind its back wall. The picture is made in the ship instead.
  }],
  draw(g, p) { draw(g, p, 'cargo', drive('cargo', p.with)); },
};
