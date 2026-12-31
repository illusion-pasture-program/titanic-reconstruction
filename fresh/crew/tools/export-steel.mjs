// Writes her steel out for use elsewhere.
//   node fresh/crew/tools/export-steel.mjs [folder]      (fresh/out/steel-export)
//     steel.glb    one node a piece, named, grouped by kind; size, thickness, source, status in `extras`
//     steel.json   the same list without bodies: path, section, holes and what is riveted to what
//     parts.csv    one line a piece, for a spreadsheet
//     README.md    counts, weights, and what is NOT in it
// Metres. In the glb Y is up, as the format asks: (x, y, z) of the ship is (x, z, -y).
import {mkdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {items, solid, volume, DENSITY, MISSING} from '../../ship/structure/list.mjs';

const COLOUR = {'shell plate': [.16, .17, .19], frame: [.55, .27, .2], 'web frame': [.62, .3, .2], beam: [.6, .42, .22], 'strong beam': [.7, .45, .2], girder: [.35, .45, .55], pillar: [.8, .78, .7], 'side stringer': [.45, .5, .35], floor: [.4, .4, .45], 'watertight floor': [.3, .3, .5], 'centre keelson': [.6, .2, .2], 'intercostal girder': [.5, .35, .45], 'watertight longitudinal': [.35, .3, .55]};
const round = (v, n = 4) => typeof v === 'number' ? +v.toFixed(n) : Array.isArray(v) ? v.map(q => round(q, n)) : v;

export function glb(list) {
  const kinds = [...new Set(list.map(m => m.what))], bin = [], views = [], accessors = [], meshes = [], nodes = [], groups = kinds.map(name => ({name, children: []})); let at = 0;
  const push = (a, target) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength); views.push({buffer: 0, byteOffset: at, byteLength: b.length, target}); bin.push(b); at += b.length; const pad = -at & 3; if (pad) { bin.push(Buffer.alloc(pad)); at += pad; } return views.length - 1; };
  for (const {m, body} of list.map(m => ({m, body: solid(m)}))) {
    // Flat faces: steel has edges, so no corner is shared between two of them. The origin of
    // a piece is its own corner; 32 bits then hold a tenth of a millimetre and better.
    const P = body.pos.map(([x, y, z]) => [x, z, -y]), o = [0, 1, 2].map(k => P.reduce((a, p) => Math.min(a, p[k]), Infinity)), n = body.idx.length * 3, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; let i = 0;
    for (const t of body.idx) {
      const [a, b, c] = t.map(k => P[k]), u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]), N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...N) || 1;
      for (const p of [a, b, c]) { for (let k = 0; k < 3; k++) { pos[i + k] = p[k] - o[k]; nor[i + k] = N[k] / l; lo[k] = Math.min(lo[k], pos[i + k]); hi[k] = Math.max(hi[k], pos[i + k]); } i += 3; }
    }
    accessors.push({bufferView: push(pos, 34962), componentType: 5126, count: n, type: 'VEC3', min: lo, max: hi}, {bufferView: push(nor, 34962), componentType: 5126, count: n, type: 'VEC3'});
    meshes.push({name: m.id, primitives: [{attributes: {POSITION: accessors.length - 2, NORMAL: accessors.length - 1}, material: kinds.indexOf(m.what)}]});
    const {to, path, holes, ...own} = m; void to; void path; nodes.push({name: m.id, mesh: meshes.length - 1, translation: o, extras: {what: own.what, size: own.rolled, thickness: own.thick && round(own.thick), strake: own.strake, holes: holes?.length || undefined, status: own.status, evidence: own.evidence}}); groups[kinds.indexOf(m.what)].children.push(nodes.length - 1);
  }
  const first = nodes.length; nodes.push(...groups); const json = {asset: {version: '2.0', generator: 'export-steel.mjs', extras: {missing: MISSING}}, scene: 0, scenes: [{name: 'steel', nodes: groups.map((_, i) => first + i)}], nodes, meshes, accessors, bufferViews: views, buffers: [{byteLength: at}], materials: kinds.map(k => ({name: k, pbrMetallicRoughness: {baseColorFactor: [...(COLOUR[k] ?? [.5, .5, .5]), 1], metallicFactor: .2, roughnessFactor: .7}}))};
  const text = Buffer.from(JSON.stringify(json)), J = Buffer.concat([text, Buffer.alloc(-text.length & 3, 32)]), head = Buffer.alloc(20); head.writeUInt32LE(0x46546C67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + J.length + at, 8); head.writeUInt32LE(J.length, 12); head.writeUInt32LE(0x4E4F534A, 16);
  const mid = Buffer.alloc(8); mid.writeUInt32LE(at, 0); mid.writeUInt32LE(0x004E4942, 4); return Buffer.concat([head, J, mid, ...bin]);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = process.argv[2] ?? 'fresh/out/steel-export', L = items(); mkdirSync(out, {recursive: true});
  const tonnes = m => volume(solid(m)) * DENSITY / 1000, W = new Map(L.map(m => [m, tonnes(m)])), kinds = [...new Set(L.map(m => m.what))];
  writeFileSync(join(out, 'steel.glb'), glb(L));
  const clean = m => { const o = {}; for (const [k, v] of Object.entries(m)) if (!['aft', 'fore', 'holes'].includes(k)) o[k] = round(v); if (m.holes) o.holes = m.holes.map(h => ({x: round(h.x), z: round(h.z), ring: round(h.ring)})); if (m.aft) o.butts = [round(m.aft.x), round(m.fore.x)]; return {...o, tonnes: round(W.get(m))}; };
  writeFileSync(join(out, 'steel.json'), JSON.stringify({units: 'metres; x forward of the after perpendicular, y to port, z up; tonnes', missing: MISSING, items: L.map(clean)}));
  const cell = v => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  writeFileSync(join(out, 'parts.csv'), [['id', 'kind', 'size', 'x', 'tonnes', 'joined to', 'status', 'evidence'], ...L.map(m => [m.id, m.what, m.rolled, Array.isArray(m.x) ? round(m.x, 2).join(' to ') : round(m.x, 2), round(W.get(m), 3), m.to.length, m.status, m.evidence])].map(r => r.map(cell).join(',')).join('\n') + '\n');
  const row = k => { const q = L.filter(m => m.what === k), s = {}; for (const m of q) s[m.status] = (s[m.status] ?? 0) + 1; return `| ${k} | ${q.length} | ${Math.round(q.reduce((a, m) => a + W.get(m), 0))} | ${Object.entries(s).map(([a, n]) => `${a} ${n}`).join(', ')} |`; }, all = Math.round([...W.values()].reduce((a, b) => a + b, 0));
  writeFileSync(join(out, 'README.md'), `# Her steel, as exported\n\n${L.length} pieces, ${all} t. Each has a name, a size, a source and a status. \`inferred\` means that nobody has seen it: it follows from its neighbours or a rule.\n\n| kind | pieces | tonnes | status |\n|---|---|---|---|\n${kinds.map(row).join('\n')}\n\n## Not in it yet\n\n${MISSING.map(m => `- ${m}`).join('\n')}\n`);
  console.log(`${L.length} pieces, ${all} t, in ${out}`);
}
