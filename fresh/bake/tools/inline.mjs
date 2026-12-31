// Runs a trial bake in the same line as the builds (fresh/build.mjs --only), so
// that no more than four are at work at once.
//   node fresh/bake/tools/inline.mjs <program> [<argument> ...]
import {place, watched} from '../../shots.mjs';
const mine = () => place('bake', 4, console.log); let free = await mine();
const r = await watched(process.argv[2], process.argv.slice(3), {low: true, again: async () => { free(); free = await mine(); }});
free(); process.exit(r.status ?? 1);
