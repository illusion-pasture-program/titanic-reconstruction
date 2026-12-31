// What the page has of the papers from the start: where they lie, and how one is taken up. The
// reading view itself comes when the first is opened. places.json is written by
// crew/tools/purser-papers.mjs from ship/purser-plan.mjs.
import places from './data/places.json';
import {laid, takeUp, within, type Place, type Reader, type Standing} from './reach';

let view: Reader | null = null, here: Place[] | null = null, told = '';
export let reading = false;        // from the key until the paper is put down
export const paperNear = (stands: Standing[], eye: ArrayLike<number>, dir: ArrayLike<number>): Place | null => within(here ??= laid(places, stands), eye, dir);
export const papersHere = (stands: Standing[]): boolean => (here ??= laid(places, stands)).length > 0;
// Says once, on coming up to a paper, that it can be read.
export function hint(p: Place | null, say: (t: string) => void) { if (p && p.id !== told) say(`E: read ${p.says}`); told = p?.id ?? ''; }
export function read(id: string, say: (t: string) => void, done: () => void): Promise<boolean> {
  if (reading) return Promise.resolve(false); reading = true;
  return takeUp(async () => view ??= new (await import('./index')).Papers(), id, say, () => { reading = false; done(); });
}
