# Pictures of an exported steel.glb, read back from the file itself.
#   python fresh/crew/tools/look-steel.py fresh/out/steel-export/steel.glb out.png x0 x1 [yaw pitch] [--without "shell plate,deck plate"] [--port]
# Shows the pieces whose middle lies between x0 and x1 (metres forward of the after
# perpendicular). --port leaves out the starboard half.
import json, struct, sys
import numpy as np
from PIL import Image

args = [a for a in sys.argv[1:]]
without = []
if '--without' in args:
    i = args.index('--without'); without = args[i + 1].split(','); del args[i:i + 2]
port = '--port' in args
if port: args.remove('--port')
src, out, x0, x1 = args[0], args[1], float(args[2]), float(args[3])
yaw, pitch = [np.radians(float(v)) for v in (args[4:6] or (35, 20))]
b = open(src, 'rb').read()
n = struct.unpack('<I', b[12:16])[0]
j = json.loads(b[20:20 + n]); body = b[28 + n:]
tris, cols = [], []
for node in j['nodes']:
    if 'mesh' not in node or node['extras']['what'] in without: continue
    p = j['meshes'][node['mesh']]['primitives'][0]; a = j['accessors'][p['attributes']['POSITION']]; v = j['bufferViews'][a['bufferView']]
    pos = np.frombuffer(body, '<f4', a['count'] * 3, v['byteOffset']).reshape(-1, 3) + np.array(node['translation'])
    m = pos.mean(0)
    if not x0 <= m[0] <= x1 or (port and m[2] > .3): continue
    tris.append(pos.reshape(-1, 3, 3)); c = np.array(j['materials'][p['material']]['pbrMetallicRoughness']['baseColorFactor'][:3]); cols.append(np.repeat(c[None], len(pos) // 3, 0))
T = np.concatenate(tris); C = np.concatenate(cols)
N = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); l = np.linalg.norm(N, axis=1); ok = l > 1e-9; T, C, N = T[ok], C[ok], N[ok] / l[ok][:, None]
d = np.array([np.sin(yaw) * np.cos(pitch), np.sin(pitch), np.cos(yaw) * np.cos(pitch)])  # toward the eye
r = np.array([np.cos(yaw), 0, -np.sin(yaw)]); u = np.cross(d, r)
face = N @ d > 0; T, C, N = T[face], C[face], N[face]
P = np.stack([T @ r, -(T @ u)], -1)
lo, hi = P.reshape(-1, 2).min(0), P.reshape(-1, 2).max(0); W = 2400; k = min(W / (hi[0] - lo[0]), 1500 / (hi[1] - lo[1])); P = (P - lo) * k + 20
light = np.array([.4, .8, .45]); light /= np.linalg.norm(light); shade = .35 + .75 * np.clip(N @ light, 0, 1)
rgb = (np.clip(np.sqrt(C) * shade[:, None], 0, 1) * 255).astype(int)
w, h = (int(v) for v in (hi - lo) * k + 40)
pic = np.full((h, w, 3), (232, 234, 236), np.uint8); far = np.full((h, w), -1e9, np.float32); Z = T @ d
A, B, D = P[:, 0], P[:, 1], P[:, 2]; area = (B[:, 0] - A[:, 0]) * (D[:, 1] - A[:, 1]) - (D[:, 0] - A[:, 0]) * (B[:, 1] - A[:, 1])
low = np.maximum(np.floor(P.min(1)).astype(int), 0); top = np.minimum(np.ceil(P.max(1)).astype(int) + 1, (w, h))
for i in np.flatnonzero(np.abs(area) > 1e-6):
    (ax, ay), (bx, by), (cx, cy) = P[i]; X = np.arange(low[i, 0], top[i, 0]) + .5; Y = (np.arange(low[i, 1], top[i, 1]) + .5)[:, None]
    u1 = ((X - ax) * (cy - ay) - (cx - ax) * (Y - ay)) / area[i]; u2 = ((bx - ax) * (Y - ay) - (X - ax) * (by - ay)) / area[i]
    z = Z[i, 0] + u1 * (Z[i, 1] - Z[i, 0]) + u2 * (Z[i, 2] - Z[i, 0]); s = np.s_[low[i, 1]:top[i, 1], low[i, 0]:top[i, 0]]
    m = (u1 >= -1e-6) & (u2 >= -1e-6) & (u1 + u2 <= 1 + 1e-6) & (z > far[s]); far[s][m] = z[m]; pic[s][m] = rgb[i]
# A dark line where depth jumps: plate edges a thickness apart are seen by it.
e = np.zeros((h, w), bool)
for ax in (0, 1): g = np.abs(np.diff(far, axis=ax, n=2)) > .02; e[(slice(1, -1), slice(None)) if ax == 0 else (slice(None), slice(1, -1))] |= g
pic[e & (far > -1e8)] = pic[e & (far > -1e8)] * .55
Image.fromarray(pic).save(out); print(len(T), 'faces', (w, h))
