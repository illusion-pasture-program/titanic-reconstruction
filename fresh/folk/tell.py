"""What poses.py measured on all bodies, in short: the worst per pose, and who is over a bound. Plain Python with numpy."""
import json
from pathlib import Path

import numpy as np

POSES = Path(__file__).resolve().parent.parent.parent / 'public' / 'fresh-people' / 'folk' / 'poses'
all_ = {}
for p in sorted(POSES.glob('*.npz')):
    with np.load(p) as z:
        all_[p.stem] = json.loads(str(z['about']))
        assert all(np.isfinite(z[k]).all() for k in z.files if k != 'about')
print(len(all_), 'bodies')
KEYS = ('under_thigh_from_seat_mm', 'lowest_mm', 'hand_skin_inside_percent', 'palm_and_fingers_clear_mm', 'joints_apart_mm', 'heel_up_degrees', 'feet_over_floor_mm', 'arm_short_mm', 'fastest_mm_a_picture', 'at_the_seam')
for pose in ('sit-42', 'sit-46', 'sit-50', 'lie', 'lie-side', 'write', 'sit-hang'):
    print(pose)
    for k in KEYS:
        v = {n: np.ravel(a[pose][k]) for n, a in all_.items() if pose in a and k in a[pose]}
        if v:
            q = np.array([[x.min(), x.max()] for x in v.values()])
            names = list(v)
            print('   %-28s least %7.1f %-13s most %7.1f %-13s middle %.1f' % (k, q[:, 0].min(), names[q[:, 0].argmin()], q[:, 1].max(), names[q[:, 1].argmax()], np.median(q[:, 1])))
    bad = [(n, a[pose]['hand_skin_inside_percent'], a[pose]['palm_and_fingers_clear_mm']) for n, a in all_.items() if pose in a and (max(a[pose]['hand_skin_inside_percent']) > 5 or np.max(a[pose]['palm_and_fingers_clear_mm']) > 9)]
    print('   hands not laid well:', bad)
