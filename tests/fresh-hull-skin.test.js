// The inner skin of the hull stands nowhere outside the shell as drawn. Where it did, it showed
// from the water as black and red rags (h1558#13, after-quay#9, stern#7, shell-quarter#21).
import test from 'node:test';
import assert from 'node:assert/strict';
import {Ship} from '../fresh/ship/core.mjs';
import {assemble} from '../fresh/ship/modules.mjs';

test('steel of the shell stands before every place of the inner skin', async () => {
  const s = new Ship(); await assemble(s, {only: ['hull', 'front']});
  const P = i => [s.pos[3 * i], s.pos[3 * i + 1], s.pos[3 * i + 2]], id = i => s.parts[s.vpart[s.idx[i]]].id, tri = i => [0, 1, 2].map(n => P(s.idx[i + n])), way = t => t[0][1] + t[1][1] + t[2][1] > 0 ? 1 : -1;
  const cells = new Map(), key = (x, z, k) => Math.floor(x * 2) + '/' + Math.floor(z * 2) + '/' + k, OUT = /^(hull\/(black|bottom|white)$|front\/shell)/;
  for (let i = 0; i < s.idx.length; i += 3) if (OUT.test(id(i))) {
    const t = tri(i), k = way(t), X = t.map(p => p[0]), Z = t.map(p => p[2]);
    for (let x = Math.floor(Math.min(...X) * 2); x <= Math.floor(Math.max(...X) * 2); x++) for (let z = Math.floor(Math.min(...Z) * 2); z <= Math.floor(Math.max(...Z) * 2); z++) { const c = `${x}/${z}/${k}`; if (!cells.has(c)) cells.set(c, []); cells.get(c).push(t); }
  }
  assert.ok(cells.size > 5000, 'no shell to compare with');
  // Breadth of the shell at a place, or -1 where it has none (a light, a door).
  const outer = (x, z, k) => { let m = -1; for (const [a, b, c] of cells.get(key(x, z, k)) ?? []) { const d = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]); if (Math.abs(d) < 1e-8) continue; const u = ((x - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (z - a[2])) / d, v = ((b[0] - a[0]) * (z - a[2]) - (x - a[0]) * (b[2] - a[2])) / d; if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) m = Math.max(m, Math.abs(a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1]))); } return m; };
  const bad = []; let asked = 0;
  for (let i = 0; i < s.idx.length; i += 3) if (id(i) === 'hull/inside') {
    const t = tri(i), k = way(t); if (t.every(p => Math.abs(p[1]) < .05)) continue;
    for (let a = 0; a <= 4; a++) for (let b = 0; a + b <= 4; b++) { const w = [a / 4, b / 4, 1 - (a + b) / 4], p = [0, 1, 2].map(c => w[0] * t[0][c] + w[1] * t[1][c] + w[2] * t[2][c]), o = outer(p[0], p[2], k); if (o < 0) continue; asked++; if (o - Math.abs(p[1]) < .002) bad.push(`x ${p[0].toFixed(1)} z ${p[2].toFixed(1)} by ${(Math.abs(p[1]) - o).toFixed(3)}`); }
  }
  assert.ok(asked > 1000, 'the inner skin was not met'); assert.deepEqual(bad.slice(0, 12), [], `${bad.length} places of ${asked}`);
});
