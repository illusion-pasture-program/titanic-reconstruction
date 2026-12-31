// Taking up a paper: whether it is there, whether it is within reach, and what happens if it
// cannot be opened. No page and no data in here, so that tests can ask it.
export interface Place { id: string; prop: string; at: number[]; says: string }
export interface Standing { kind: string; lo: ArrayLike<number>; hi: ArrayLike<number> }

// The places whose paper really lies in this ship. One built without the office has none: by the
// objects that stand in the pack, each at its place.
export const laid = (places: Place[], stands: Standing[]): Place[] => places.filter(({prop, at}) => stands.some(s => s.kind.replace(/[@#].*/, '') === 'prop/' + prop && at.every((v, i) => v > s.lo[i] - .3 && v < s.hi[i] + .3)));

const REACH = 1.3, MIDDLE = .93;   // metres on the floor plan; cosine from the middle of the view
export function within(places: Place[], eye: ArrayLike<number>, dir: ArrayLike<number>): Place | null {
  let best: Place | null = null, most = MIDDLE;
  for (const p of places) {
    const d = [p.at[0] - eye[0], p.at[1] - eye[1], p.at[2] - eye[2]]; if (Math.hypot(d[0], d[1]) > REACH || Math.abs(d[2]) > 1.6) continue;
    const c = (d[0] * dir[0] + d[1] * dir[1] + d[2] * dir[2]) / Math.hypot(...d); if (c > most) { most = c; best = p; }
  }
  return best;
}

// Opens a paper. If that fails the visitor is told in one line, and `done` gives everything back.
export interface Reader { open(id: string, done: () => void): Promise<void> }
export async function takeUp(load: () => Promise<Reader>, id: string, say: (t: string) => void, done: () => void): Promise<boolean> {
  try { await (await load()).open(id, done); return true; } catch (e) { console.error(e); say('This paper cannot be opened just now.'); done(); return false; }
}
