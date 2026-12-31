// Which number a cabin had. The ids of plan.mjs stay as they are; the number stands beside them.
//
// First class, and E 1 to 88 and 200 to 203: in the name of the room, from the White Star
// plans of first class. Second and third class: door-numbers.json, which says where each was
// read and which could not be. The figures on the Shipbuilder's plates are berths, not numbers.
import {readFileSync} from 'node:fs';

export const READ = JSON.parse(readFileSync(new URL('./door-numbers.json', import.meta.url), 'utf8'));
const NAMED = /^Cabin ([A-E])-(\d+)$/;

// {text: 'C62', status, note} or nothing. In first and second class with the letter of the
// deck, as tickets and passengers wrote it; in third class one series ran through the ship,
// without a letter: E had a 102 of each class.
export function numberOf(r) {
  const m = NAMED.exec(r.name); if (m) return {text: m[1] + m[2], status: 'measured', from: 'plan of first class'};
  const q = READ.rooms[r.id]; return q ? {text: String(q.number).replace(' ', ''), status: 'inferred', from: 'arrangement plan by Beveridge', ...q} : null;
}
