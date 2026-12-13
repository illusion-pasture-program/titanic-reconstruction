"""Measure the unedited Review 04 mesh against the original NARA raster.

Run with python tools/check-boiler-profile.py (Pillow, numpy, scipy, Node).
Proximity to any dark stroke is a visual registration check. Lettering and
other marks can also count. It does not establish the historical geometry.
"""
import json
from pathlib import Path
import subprocess

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt

ROOT = Path(__file__).resolve().parents[1]
SAMPLE = """
import {workspaceStore} from './alignment/alignment-store.mjs';
import {reviewBay} from './src/ship/deckBay.js';
import {boilerBay} from './src/ship/boilerBay.js';
import {slice} from './src/ship/steppedBay.js';
import {rawPoint} from './src/ship/reviewEdges.js';
let state;
await workspaceStore(process.cwd())({method:'GET'},{writeHead(){},end(v){state=JSON.parse(v)}});
const bay=boilerBay(reviewBay(state),state);
const scan=state.plans.profile;
const samples=[];
for(const g of bay.geometry.slice(1,4)){
  for(const kind of ['walls','trunks']){
    for(const [[x,z],[X,Z]] of slice(g[kind],1,0)){
      if(Math.abs(Z-z)<.015)continue;
      const group=bay.boilers.groups.find(g=>x>=g.limits[0]&&x<g.limits[1]);
      const count=Math.ceil(Math.hypot(x-X,z-Z)*15);
      for(let i=0;i<count;i++){
        const t=(i+.5)/count;
        const [u,v]=rawPoint(bay.fit.reconciliation.profile,[x+t*(X-x),z+t*(Z-z)]);
        samples.push([group.n,kind,(u-scan.x0)*scan.pxPerM,(scan.yTop-v)*scan.pxPerM]);
      }
    }
  }
}
console.log(JSON.stringify(samples));
"""
samples = json.loads(subprocess.check_output(
    ['node', '--input-type=module'], cwd=ROOT, input=SAMPLE, text=True))
with Image.open(ROOT / 'evidence/plans/profile.jpg') as image:
    crop = np.asarray(image.crop((3350, 1400, 6500, 1950)).convert('L'))
distance = distance_transform_edt(crop >= 118)
print('F to C, non-horizontal centreline slices, distance to dark ink in pixels')
for n in [3, 2, 1]:
    for kind in ['walls', 'trunks']:
        hits = [(distance[int(v)-1400, int(u)-3350], int(u), int(v))
                for i, k, u, v in samples if i == n and k == kind]
        p95 = np.percentile([d for d, _, _ in hits], 95)
        worst, x, y = max(hits)
        print(f'{n} {kind:6}  n={len(hits)}  p95={p95:.1f}  max={worst:.1f}  at ({x}, {y})')
