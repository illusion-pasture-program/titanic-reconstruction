// Materials belonging to one part of the ship each. The common ones are in
// ../materials.mjs. Every palette exports TEXTURES (names of layers made by
// fresh/textures/<palette>.py) and MATERIALS in the same form.
//
// A palette that cannot be read is reported and left out, so that work on one
// room does not stop another. Anything that needs it then fails by name.
import {existsSync} from 'node:fs';

const NAMES = ['ship', 'stairs', 'lounge', 'dining', 'restaurant', 'baths', 'machinery', 'second'];
// Palettes of the trades. They need not exist, and they come last, so that a
// new one leaves the numbers of the older materials as they were.
const TRADES = ['hull', 'openings', 'panelling', 'flooring', 'ceilings', 'furniture', 'first', 'lower', 'passage', 'galleys', 'crewspaces', 'fittings', 'bridge', 'deckgear', 'ventilation',
  'plumbing', 'plumbing-waste', 'plumbing-pumps', 'plumbing-fresh', 'lights', 'electrical', 'damage', 'deck-wood', 'suites', 'smoke-walls', 'art', 'store'].filter(n => existsSync(new URL(`./${n}.mjs`, import.meta.url)));
export const PALETTES = [];
for (const n of [...NAMES, ...TRADES]) {
  try {
    const p = await import(`./${n}.mjs`);
    PALETTES.push({TEXTURES: p.TEXTURES ?? [], MATERIALS: p.MATERIALS ?? {}});
  } catch (e) { console.warn(`Palette ${n} left out: ${e.message}`); }
}
