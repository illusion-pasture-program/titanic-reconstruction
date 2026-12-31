# The camera of a pair carried over to a larger copy of the same photograph.
#   python fresh/crew/tools/decks-scale.py <pair id of compare.json> <larger picture> <shot name>
# Finds scale and shift between the two copies by matching details (SIFT, similarity by RANSAC), prints
# how well they agree, and writes fresh/out/decks-close/shots/<shot>.pair.json: camera in dots of the larger.
import json, os, sys
import cv2, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); pid, big, name = sys.argv[1:]
p = next(p for p in json.load(open(os.path.join(HERE, '../compare.json'), encoding='utf8'))['pairs'] if p['id'] == pid); c = p['camera']
import subprocess, PIL.Image as I; I.MAX_IMAGE_PIXELS = None
def find(f):
    for q in (f, '../cleanTitanic2/' + f, '../titanic-references/' + f, '' + f):
        if os.path.exists(q): return q
    raise SystemExit('not found ' + f)
def load(f, wide):
    m = I.open(f); m = m.convert('L') if m.mode in ('RGB', 'L', 'P') else I.fromarray((np.asarray(m) / 256).astype(np.uint8)) if m.mode.startswith('I') else m.convert('L')
    W, H = m.size; k = min(1, wide / W); return np.asarray(m.resize((round(W * k), round(H * k)), I.LANCZOS)), k, (W, H)
f = find(p['file']); a, ka, A = load(f, 2000); b, kb, B = load(big, 2000)
w, h = c['crop'][2:]; ka *= A[0] / w      # to dots of the fit
s = cv2.SIFT_create(6000); (u, d), (v, e) = s.detectAndCompute(a, None), s.detectAndCompute(b, None)
m = [x for x, y in cv2.BFMatcher().knnMatch(d, e, k=2) if x.distance < .75 * y.distance]
P = np.float32([u[x.queryIdx].pt for x in m]) / ka; Q = np.float32([v[x.trainIdx].pt for x in m]) / kb
M, ok = cv2.estimateAffinePartial2D(P, Q, ransacReprojThreshold=6 * B[0] / 4000); ok = ok.ravel() > 0
k = float(np.hypot(M[0, 0], M[1, 0])); r = Q[ok] - (P[ok] @ M[:, :2].T + M[:, 2]); turn = float(np.degrees(np.arctan2(M[1, 0], M[0, 0])))
print(pid, A, '->', B, 'matches', len(m), 'agree', int(ok.sum()), 'scale', round(k, 4), 'turn', round(turn, 3), 'rms', round(float(np.sqrt((r ** 2).sum(1).mean())), 2))
mid = np.array(c['size']) / 2 @ M[:, :2].T + M[:, 2]
t0 = np.radians(-turn); F, U = np.array(c['forward']), np.array(c['up']); up = np.cos(t0) * U + np.sin(t0) * np.cross(F, U)
cam = {**c, 'up': [round(float(t), 6) for t in up], 'focal': round(c['focal'] * k, 1), 'size': [round(float(2 * t), 1) for t in mid], 'crop': [0, 0, *B]}
json.dump({'file': big, 'camera': cam, 'match': {'points': int(ok.sum()), 'scale': k, 'turn': turn}}, open(os.path.join(HERE, '../../out/decks-close/shots', name + '.pair.json'), 'w'), indent=1); print(cam)
