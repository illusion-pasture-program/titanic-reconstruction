// Hot air before the open fire doors of the boilers. It comes out under the open door and
// rises along the front, and what lies behind it swims. Nothing is drawn for it: the last
// pass of the picture (fsTone in post.wgsl) reads what is there a little aside. So it costs
// nothing where no such door is near, and there only the few points it covers.
//
// Which doors stand open, and over what fire, is said by the makers of the stokeholds
// (ship/rooms/machinery-stokehold.mjs): it is read from the names of the things set down, so
// a door that is moved, opened or shut there is moved here too. When the fires of a room go
// out in the night is said in smoke.ts.
import {FIRES, fires} from './smoke.ts';

type V3 = [number, number, number];
export interface Hot { at: V3 /* the sill of the fire hole */; funnel: number /* that its boiler smokes through */ }
interface Pack { stands: {kind: string; first: number; count: number}[]; rooms?: {id: string; lo: number[]; hi: number[]}[] }
export const MOST = 6, FAR = 8.5, ROW = 228; // doors at once; metres from which it is seen; where they stand in the numbers of post.wgsl
export const OPEN = /^prop\/furnace-front@(?=[^!]*fire=(bright|banked))[^!]*!door=1$/;

export function hots(pack: Pack, spots: Float32Array): Hot[] {
  const rooms = (pack.rooms ?? []).filter(m => /^boiler-room-\d$/.test(m.id)), out: Hot[] = [];
  for (const s of pack.stands) if (OPEN.test(s.kind)) for (let n = s.first; n < s.first + s.count; n++) {
    const at = [...spots.subarray(n * 20, n * 20 + 3)] as V3, m = rooms.find(q => at[0] > q.lo[0] - 1.5 && at[0] < q.hi[0] + 1.5), no = m ? +m.id.slice(-1) : 0;
    const funnel = +(Object.keys(FIRES).find(k => FIRES[+k].rooms.includes(no)) ?? 0); if (funnel) out.push({at, funnel});
  }
  return out;
}
// Those that count from here: three numbers of place as the camera sees it (right, up, away), and how
// much. `V`: the camera's view, by columns. `night`: seconds after the blow, or null. `dry`: is the sill
// above the water? `drowned`: the fires forward of it are out (renderer.ts).
export function near(all: Hot[], eye: V3, V: ArrayLike<number>, night: number | null, drowned: number, dry: (p: V3) => boolean): number[][] {
  const out: {d: number; row: number[]}[] = [];
  for (const h of all) {
    const v = h.at.map((q, i) => q - eye[i]), d = Math.hypot(...v); if (d > FAR) continue;
    const z = -(V[2] * v[0] + V[6] * v[1] + V[10] * v[2]); if (z < .25) continue;
    const burns = Math.min(1, fires(h.funnel, night) / .15) * +!(drowned > 0 && h.at[0] > drowned) * Math.min(1, (FAR - d) / 2.5); if (burns < .01 || !dry(h.at)) continue;
    out.push({d, row: [V[0] * v[0] + V[4] * v[1] + V[8] * v[2], V[1] * v[0] + V[5] * v[1] + V[9] * v[2], z, burns]});
  }
  return out.sort((a, b) => a.d - b.d).slice(0, MOST).map(o => o.row);
}
