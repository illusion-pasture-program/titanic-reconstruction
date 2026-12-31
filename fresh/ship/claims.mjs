// Rooms that a module draws itself. Filled in by the build before anything is
// drawn, so that decks and cabins know what to leave alone.
export const claimed = new Set();

// Surfaces that a trade draws in place of the module that has them now. A name
// is the id of a part, or `<part id>#<piece>` for a piece of a room of
// cabins.mjs: `cabins/C/cabin-c-86#floor`. See crew/RULES.md, section 2.
const names = new Map(), rules = [];
const clash = (name, a, b) => Error(`${name} is taken by two roles, ${a} and ${b}`);

// Takes made by others than the modules of a ship, such as a test that listens. The
// store of drawn ships knows nothing of them, so it stands aside (fresh/drawn).
export const OUTSIDE = {inside: 0, takes: false};
// `what` is a name, a list of names, or a test of a name.
export function take(by, what) {
  if (!OUTSIDE.inside) OUTSIDE.takes = true;
  if (!by || typeof by !== 'string') throw Error('A take needs the role that takes');
  if (Array.isArray(what)) { for (const w of what) take(by, w); return; }
  if (typeof what === 'function') { rules.push({by, test: what, met: false}); return; }
  if (!what || typeof what !== 'string') throw Error(`${by} takes something without a name`);
  const had = names.get(what);
  if (had && had.by !== by) throw clash(what, had.by, by);
  if (!had) names.set(what, {by, met: false});
}

// The role that has taken a name, or ''. Two roles on one name stop the build.
export function takenBy(name) {
  if (!names.size && !rules.length) return '';
  const own = names.get(name); let by = '';
  if (own) { own.met = true; by = own.by; }
  for (const r of rules) if (r.test(name)) { if (by && by !== r.by) throw clash(name, by, r.by); r.met = true; by = r.by; }
  return by;
}

// Takes that met nothing: a wrong name, or a surface that is no longer there.
export const untaken = () => [...[...names].filter(([, t]) => !t.met).map(([what, t]) => ({by: t.by, what})), ...rules.filter(r => !r.met).map(r => ({by: r.by, what: r.what ?? String(r.test)}))];
export function forgetTakes() { OUTSIDE.takes = false; names.clear(); rules.length = 0; }
// For a ship that comes drawn from the store (fresh/drawn): what was claimed and
// taken in it, and whether it was met. A test of a name cannot be kept, only what it said.
export const keepTakes = () => ({claimed: [...claimed], names: [...names].map(([n, t]) => [n, {...t}]), rules: rules.map(r => ({by: r.by, met: r.met, what: r.what ?? String(r.test)}))});
export function putTakes(k) {
  for (const id of k.claimed) claimed.add(id);
  for (const [n, t] of k.names) {
    const prev = names.get(n);
    if (prev) prev.met ||= t.met; else names.set(n, {...t});
  }
  for (const r of k.rules) if (!rules.some(q => (q.what ?? String(q.test)) === r.what && (q.met ||= r.met, true))) rules.push({...r, test: () => false});
}
