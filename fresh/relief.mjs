// Builds the trial of drawn relief by itself, and nothing of the ship:
//
//   node fresh/relief.mjs [--rays 1024] [--no-light]
//   fresh.html?pack=fresh-relief
//
// The trial is not in the list of modules, so it is never part of the ship. It
// is added here in memory, palette first, before build.mjs reads the lists.
const more = process.argv.slice(2);
process.argv = [...process.argv.slice(0, 2), '--only', 'relief', '--out', 'fresh-relief', ...more.includes('--rays') ? [] : ['--rays', '1024'], ...more];
const {PALETTES} = await import('./ship/palette/index.mjs');
PALETTES.push(await import('./ship/palette/relief.mjs'));
const {MODULES} = await import('./ship/modules.mjs');
MODULES.relief = () => import('./ship/trades/relief.mjs');
await import('./build.mjs');
