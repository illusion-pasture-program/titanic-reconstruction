// The rudder, about the line of its pintles. Two pieces that turn alike: `blade`
// up to the paint line at z 10.75, `head` above it (why: underwater.mjs). Below 0
// degrees the blade stands to port, which is what "hard a-starboard" asked for.
import {drawTurning} from '../underwater.mjs';
import {helm} from './_turning.mjs';

export default {
  name: 'rudder', label: 'Rudder', mount: 'floor', budget: 4600, material: 'antifoul',
  evidence: 'The Shipbuilder 1911, p0216, Fig. 17: five castings, stock 23 1/2 in, pintles 11 in; outline from NARA 5722336; H1557, Titanic, May 1911; H1513, Olympic in dock; modelbook b055_f2', status: 'measured',
  options: {piece: 'blade', form: 'plain'}, forms: {far: {with: {form: 'far'}, at: 45, budget: 650}},
  works: helm(),
  draw: (g, p) => p.move('rudder', () => drawTurning.rudder(g, p.with.form === 'far', p.with.piece)),
};
