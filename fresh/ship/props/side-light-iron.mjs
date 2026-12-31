// The side light of third class and crew: bronze light in an iron flange, hinge at the
// head, one bolt at the foot. After the one raised from Titanic and shown at the Ulster
// Transport Museum. Page: crew/props/side-light.md. With a storm cover: side-light-storm.mjs.
import {sizes, opening, round} from './_side-light.mjs';
const c = sizes('iron', .343);
export default {
  name: 'side-light-iron', label: 'Side light with an iron flange',
  evidence: 'A third-class light raised from Titanic, Ulster Transport Museum, seen from inside and outside: iron flange cut off at both sides, broad hinge above, one bolt below', status: 'photograph',
  note: 'Proportions from that light; its size from the holes in H1559 and H1569. Depths, thread and ring nut are inferred: the nut there is lost in rust.',
  mount: 'wall', up: 1.5, budget: 3000, wear: 3, material: 'store/bronze-dark', look: [.03, 0, 0],
  options: {form: 'plain', sea: false, paint: false, room: false, lean: 0},
  forms: {near: {with: {form: 'near'}, at: 1.2, budget: 9000}, far: {with: {form: 'far'}, at: 7, budget: 600}},
  photos: [{file: 'side-lights/third-class-light-inside.jpg', note: 'Inside',
    // The lower corners of the flange are left out: the clips of the stand hide them.
    points: [[c.tf, -c.flat, .121, 40, 243], [c.tf, c.flat, .121, 382, 250], [c.x1, -c.lid, 0, 55, 333], [c.x1, c.lid, 0, 356, 345], [c.x1, 0, -c.lid, 207, 496], [c.x0 + .015, -c.glass, 0, 88, 342], [c.x0 + .015, c.glass, 0, 324, 345], [c.x0 + .015, 0, c.glass, 206, 233], [c.x0 + .015, 0, -c.glass, 206, 459]]},
  {file: 'side-lights/third-class-light-outside.jpg', note: 'Outside, off the ship'}],
  works: opening(c), draw: (g, p) => round(g, p, c),
};
