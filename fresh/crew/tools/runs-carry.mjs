// What a tool that lays a whole list afresh would lose of the list as it stands. On 25 December, at
// 08:05, one run rewrote five lists and the work of others in them was gone.
//
// Others add to a list (`laid`: lamps, links, cabin-wires) and mend what stands in it. So the live list
// is read first:
//   * what the tool has not laid is carried over as it is;
//   * what it has laid, but otherwise than it stands, is not decided here: it is named in `changed`,
//     and the tool stops, unless the caller has said by `renew` that these are to be laid anew;
//   * what is carried but hangs on something that is no longer there is named in `loose`.
const list = v => v == null ? [] : [v].flat(), known = v => typeof v === 'string';
// The order of the words in an entry does not count, nor words that say nothing.
const same = v => Array.isArray(v) ? `[${v.map(same)}]` : v && typeof v === 'object' ? `{${Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => `${k}:${same(v[k])}`)}}` : JSON.stringify(v);

export function carry(fresh, live, {renew = null, external = []} = {}) {
  const laid = new Map(fresh.map(e => [e.id, e])), had = new Set(live.map(e => e.id)), out = [...fresh], carried = [], changed = [];
  for (const e of live) {
    const f = laid.get(e.id); if (!f) { out.push(e); carried.push(e.id); continue; }
    if (same(f) !== same(e) && !renew?.test(e.id)) changed.push(e.id);
  }
  const ids = new Set([...out.map(e => e.id), ...external]), mine = new Set(carried);
  // Names of other lists were unknown before too: only what this list had, and has no more, is loose.
  const loose = out.filter(e => mine.has(e.id)).flatMap(e => [...list(e.from), ...list(e.to), ...list(e.needs), ...list(e.inside)].filter(n => known(n) && had.has(n) && !ids.has(n)).map(n => `${e.id} names ${n}`));
  // A thing laid anew may have forgotten what was joined to it: a master box its further leads.
  const by = new Map(out.map(e => [e.id, e])); for (const e of live) { const f = laid.get(e.id); if (f && renew?.test(e.id)) for (const n of list(e.from)) if (mine.has(n) && !list(f.from).includes(n)) loose.push(`${e.id} is no longer fed by ${n}`); }
  return {entries: [...by.values()], carried, changed, loose};
}

// What to say, and whether to stop.
export function verdict({carried, changed, loose}) {
  const some = l => l.slice(0, 12).join('\n  ') + (l.length > 12 ? `\n  and ${l.length - 12} more` : ''), say = [`${carried.length} entries of others carried over`];
  if (changed.length) say.push(`${changed.length} entries stand otherwise in the live list; somebody has mended them, and they would be lost:\n  ${some(changed)}\nTo lay them anew all the same: --renew "<pattern of their ids>"`);
  if (loose.length) say.push(`${loose.length} would hang loose:\n  ${some(loose)}`);
  return {stop: changed.length + loose.length > 0, text: say.join('\n')};
}
