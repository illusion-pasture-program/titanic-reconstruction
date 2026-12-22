// Match each plan outline to its hull elevation, including the counter at the stern.
// See tools/outline-evidence.mjs for the interpretation of the C and D deck plates.
import {deckZ} from './hull.js';

// The height at which a plan's outline shows the hull, at x.
export function outlineLevel(name, x) {
  if (name === 'D' && x < 20) return deckZ('C', x) - 0.4;
  if (name === 'C' && x < 12) return deckZ('B', x);
  return deckZ(name, x);
}
