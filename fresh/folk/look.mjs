// Pictures of people where they are: in the page's console, or through a tool that runs there,
//   const L = await import('/fresh/folk/look.mjs'); await L.one(1426, 'folk-one'); await L.room('b-restaurant', 'folk-room')
// Each is saved as fresh/out/<name>.png. `night` in the options puts everybody where he was when she struck.
const F = () => window.fresh, P = () => F().r.people;
const take = async (v, as, o) => { await F().shot({name: as, fov: 60, ...v, ...o.v}, o.w ?? 1500, o.h_ ?? 1000, 1, as); return `${as}: ${JSON.stringify(P().pictured)}`; };
/** One person, from `d` metres before his face, `turn` round him. */
export async function one(id, as, o = {}) {
  const s = P().all[o.night ? 'night' : 'day'].find(q => q.id === id); if (!s) return `${id} is not placed`; let d = o.d ?? 1.6, a = s.face + (o.turn ?? .35);
  // From where he can be seen, nearest to before his face; closer if the room is small.
  const c = [s.at[0], s.at[1], s.at[2] + s.high * .85], free = (b, l) => !F().r.cast(c, [Math.cos(b), Math.sin(b), .05], l + .25);
  if (o.turn === undefined) search: for (const l of [d, d * .75, d * .5]) for (const t of [.35, -.35, .8, -.8, 1.3, -1.3, 1.9, -1.9, 2.6, 3.5]) if (free(s.face + t, l)) { a = s.face + t; d = l; break search; }
  return take({eye: [s.at[0] + d * Math.cos(a), s.at[1] + d * Math.sin(a), s.at[2] + (o.h ?? (s.lying ? 1.1 : 1.45))], target: [s.at[0], s.at[1], s.at[2] + (o.th ?? (s.lying ? .1 : s.high * .8))]}, as, {...o, v: {...(o.night ? {day: .004, lamp: 1} : {}), ...o.v}});
}
/** A room from the eye the ship's own list has for it, or from `eye` to `target`. */
export async function room(id, as, o = {}) { const r = F().r.pack.rooms.find(q => q.id === id); if (!r) return `no room ${id}`; return take({eye: o.eye ?? r.eye, target: o.target ?? r.target, fov: o.fov ?? 75}, as, {...o, v: {...(o.night ? {day: .004, lamp: 1} : {}), ...o.v}}); }
/** Milliseconds a picture while turning round in a room (bench.ts), with the people and without them. */
export async function speed(ids, w = 1920, h = 1080, frames = 60) {
  const {bench} = await import('/fresh/app/bench.ts'), r = F().r, p = r.people, views = Object.fromEntries(ids.map(id => { const q = r.pack.rooms.find(q => q.id === id); return [id, {name: id, eye: q.eye, target: q.target}]; }));
  let seen = 0, splats = 0, ms = 0; const own = p.prepare; p.prepare = function (...a) { const out = own.apply(this, a); if (this.seen > seen) { seen = this.seen; splats = this.splats; } ms = Math.max(ms, this.ms); return out; }; // most of them in any one picture
  // The page's own view stands still meanwhile: it takes time of its own, and who is in sight there is not who is in sight here.
  const next = window.requestAnimationFrame, held = []; window.requestAnimationFrame = f => { held.push(f); return 0; }; let whole, bare;
  try { await new Promise(f => setTimeout(f, 300)); await bench(r, views, w, h, 12, ids); whole = await bench(r, views, w, h, frames, ids); delete p.prepare; r.people = null; bare = await bench(r, views, w, h, frames, ids); } finally { delete p.prepare; r.people = p; window.requestAnimationFrame = next; held.forEach(f => next(f)); }
  return Object.fromEntries(ids.map(id => [id, {with: [whole[id].usual, whole[id].slow, whole[id].worst], cpu: whole[id].cpu, without: [bare[id].usual, bare[id].slow], cpuWithout: bare[id].cpu, seen, splats, prepare: +ms.toFixed(1)}]));
}
