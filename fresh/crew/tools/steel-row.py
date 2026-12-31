# Things along one straight line of a photograph, in frames, without a camera.
#   python steel-row.py '{"beams": [u...], "k": [0..], "read": {"pillars": [u...]}, "names": {"0": "50F"}}'
# A line seen in perspective is u = (a k + b) / (c k + 1). Beams at whole k give a, b, c;
# the error is the test that they are evenly spaced; the rest is read in frames.
import json, sys, numpy as np
from scipy.optimize import least_squares
q = json.loads(sys.argv[1]); u = np.array(q['beams'], float); k = np.array(q.get('k', range(len(u))), float)
f = lambda p, k: (p[0] * k + p[1]) / (p[2] * k + 1)
inv = lambda p, u: (p[1] - u) / (p[2] * u - p[0])
r = least_squares(lambda p: f(p, k) - u, [(u[1] - u[0]) * 1.2, u[0], .15]); p = r.x
print('off px', (f(p, k) - u).round(1), 'in frames', (inv(p, u) - k).round(3), 'rms m', round(float(np.sqrt(np.mean((inv(p, u) - k) ** 2)) * .9144), 3), 'vanishes at', round(p[0] / p[2], 1))
for n, v in q.get('read', {}).items():
    s = inv(p, np.array(v, float)); print(n, 'frames', s.round(2), 'steps', np.diff(s).round(2), 'm', (np.diff(s) * .9144).round(2))
