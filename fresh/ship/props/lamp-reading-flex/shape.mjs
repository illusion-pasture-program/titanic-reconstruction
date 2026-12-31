// Sizes of the reading lamp of A-37 that both its drawing and the laying of its flex need.
// Millimetres; x out of the wall, y to the right, z up, from the holder on the wall.
// Read in st0375 through its solved camera (crew/photos/a37.json), at the depths named in
// crew/props/lamp-reading-flex.md.
const RAD = Math.PI / 180, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(...a);
const roll = 21 * RAD, tip = 6 * RAD;        // the shade: its head to the right, and back to the wall
const axis = (() => { const a = [-Math.sin(tip), Math.sin(roll) * Math.cos(tip), Math.cos(roll) * Math.cos(tip)], l = len(a); return a.map(v => v / l); })();

export const SHADE = {o: [130, 13, 243], axis, rim: 118, top: 27, high: 91, thick: 1.2};
export const BODY = {x: 32, y: -8, foot: -63, line: [[0, 0], [23.5, 0], [24.5, 3], [24, 7], [18, 13], [14, 20], [14.5, 32], [18, 58], [20, 86], [18.5, 112], [14, 138], [13, 147], [18, 153], [21.5, 160], [21.5, 171], [17, 179], [9, 184], [7.5, 187]]};
export const STEM = {a: [32, -8, 122], b: [116, -4, 243], ra: 8, rb: 5.4};
export const HOOK = {y: -118, z: 200, r: 2.6, line: [[0, 0], [30, 0], [66, -2], [82, 2], [89, 11], [88, 21]]};
export const STUD = {y: 72, z: 189};
export const PLUG = {y: -475, z: -55};
export const LAMP = {
  // Down the right side of the stem, as in the picture.
  lead: [[110, 9, 233], [92, 8.5, 206], [74, 8, 181], [59, 9, 156], [58, 16, 128]],
  plug: [[60, PLUG.y + 5, PLUG.z - 3], [47, PLUG.y, PLUG.z]],
};

// Shortest way between two links: distance, place on each, and the way from the second to the first.
export function seg(a, b, c, d) {
  const u = b.map((v, i) => v - a[i]), v = d.map((q, i) => q - c[i]), w = a.map((q, i) => q - c[i]), A = dot(u, u), B = dot(u, v), C = dot(v, v), D = dot(u, w), E = dot(v, w), k = A * C - B * B, cl = q => Math.min(1, Math.max(0, q));
  let s = k > 1e-9 ? cl((B * E - C * D) / k) : 0, t = cl((B * s + E) / C); s = cl((B * t - D) / A);
  const g = w.map((q, i) => q + s * u[i] - t * v[i]); return [len(g), s, t, g];
}

// What the flex may not enter: out(p, r) gives the way out for a ball of radius r, or nothing.
const rod = (name, a, b, r, free) => ({name, free, out(p, e) { const d = b.map((v, i) => v - a[i]), t = Math.min(1, Math.max(0, dot(p.map((v, i) => v - a[i]), d) / dot(d, d))), g = p.map((v, i) => v - a[i] - d[i] * t), l = len(g) || 1e-6, n = r + e - l; return n > 0 ? g.map(v => v * n / l) : null; }});
const box = (name, lo, hi) => ({name, out(p, e) { const inn = p.map((v, i) => Math.min(v - (lo[i] - e), hi[i] + e - v)); if (Math.min(...inn) <= 0) return null; const k = inn.indexOf(Math.min(...inn)), s = p[k] - lo[k] < hi[k] - p[k] ? -1 : 1; return [0, 1, 2].map(i => i === k ? s * inn[k] : 0); }});
// The headboard of bed-scroll: 85 to 118 from the wall, its head an arch. It is kept 5 mm
// farther off than the cord is thick, the hook 2.5, because a straight link cuts a corner.
const ARCH = [[-305, 44], [-265, 44], [-225, 44], [-185, 53], [-145, 67], [-105, 82], [-65, 90], [15, 92], [55, 90]];
const arch = y => { for (let i = 1; i < ARCH.length; i++) if (y <= ARCH[i][0]) { const [a, b] = [ARCH[i - 1], ARCH[i]]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); } return 90; };
const lead = i => i < 6;
export const SOLIDS = [
  rod('body', [BODY.x, BODY.y, BODY.foot], [BODY.x, BODY.y, 112], 21.5, lead),rod('stem', STEM.a, STEM.b, 6.2), rod('stud', [0, STUD.y, STUD.z], [14, STUD.y, STUD.z], 9),
  ...HOOK.line.slice(1).map(([x, z], i) => rod('hook ' + i, [HOOK.line[i][0], HOOK.y, HOOK.z + HOOK.line[i][1]], [x, HOOK.y, HOOK.z + z], HOOK.r + 2.5)),
  rod('post', [102, -347, -400], [102, -347, 130], 36), rod('plug', [16, PLUG.y, PLUG.z], [42, PLUG.y, PLUG.z], 10, (i, n) => i > n - 3),
  box('plug strip', [0, -520, -83], [16, -308, -23]), box('cap of the dado', [0, -900, -135], [34, 400, -85]), box('dado', [0, -900, -400], [10, 400, -100]),
  {name: 'headboard', out(p, e) { if (p[1] < -312 || p[1] > 60) return null; const w = e + 5, up = arch(p[1]) + w - p[2], back = p[0] - (85 - w), fore = 118 + w - p[0]; if (up <= 0 || back <= 0 || fore <= 0) return null; return up <= back && up <= fore ? [0, 0, up] : back < fore ? [-back, 0, 0] : [fore, 0, 0]; }},
  // The shade: a cone, kept clear of on its outside and below its rim.
  {name: 'shade', free: lead, out(p, e) { const q = p.map((v, i) => v - SHADE.o[i]), h = dot(q, SHADE.axis); if (h < -e || h > SHADE.high) return null; const r = len(q.map((v, i) => v - SHADE.axis[i] * h)), R = SHADE.rim + (SHADE.top - SHADE.rim) * Math.max(0, h) / SHADE.high; if (r > R + e) return null; const down = -(h + e); return SHADE.axis.map(v => v * down); }},
];
