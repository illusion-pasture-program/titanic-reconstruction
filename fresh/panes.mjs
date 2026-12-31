// The light of a room on the inner side of its obscured windows (build.mjs).

// `panes` are points of the ship, `light` the light found on the inner side of
// each. Points buried in the frame have next to none: they get the mean of the
// neighbours on their own sheet, from the open ones inwards. A point counts as
// buried when it has less than a quarter of the middle value of its sheet.
export function through(panes, light, indices) {
  const at = new Map(panes.map((p, j) => [p, j])), next = panes.map(() => new Set());
  for (let t = 0; t < indices.length; t += 3) {
    const a = at.get(indices[t]); if (a === undefined) continue;
    const b = at.get(indices[t + 1]), c = at.get(indices[t + 2]); if (b === undefined || c === undefined) continue;
    next[a].add(b).add(c); next[b].add(a).add(c); next[c].add(a).add(b);
  }
  const out = light.map(v => [...v]), sum = v => v[0] + v[1] + v[2], seen = new Uint8Array(panes.length);
  for (let s = 0; s < panes.length; s++) {
    if (seen[s]) continue;
    const sheet = [s]; seen[s] = 1; for (const i of sheet) for (const k of next[i]) if (!seen[k]) { seen[k] = 1; sheet.push(k); }
    // The buried ones may be the most of a small pane: the middle is taken of
    // those that have any light worth the name.
    const most = Math.max(...sheet.map(i => sum(out[i]))), lit = sheet.map(i => sum(out[i])).filter(v => v > most * .1).sort((a, b) => a - b), low = (lit[lit.length >> 1] ?? 0) * .25;
    let dark = sheet.filter(i => sum(out[i]) < low); const shut = new Set(dark);
    while (dark.length) {
      const now = []; for (const i of dark) { const near = [...next[i]].filter(k => !shut.has(k)); if (near.length) now.push([i, [0, 1, 2].map(a => near.reduce((v, k) => v + out[k][a], 0) / near.length)]); }
      if (!now.length) break;
      for (const [i, v] of now) { out[i] = v; shut.delete(i); }
      dark = dark.filter(i => shut.has(i));
    }
  }
  return out;
}
