"""Independent overlap check on the fixed geometry in the Blender export.

Measures cross-mesh area at the exported pose. The ship builder also
checks oblique planes, same-mesh triangles and reusable instance geometry.
Keep original world coordinates for intersections. Shifting millions of
faces into a single 2D index can turn a shared edge into a false overlap.
"""
import os,json
import numpy as np
import shapely as geom
from collections import Counter
from pathlib import Path
base=Path(os.getenv('TITANIC_SET','dist/studio/mesh'))
data=json.loads((base/'set.json').read_text())
def read(t):
 i,s,n=t
 return np.fromfile(base/f'mesh{i}.bin',dtype=np.float32,count=n,offset=s)
points=[];tags=[];names=[]
for obj in data['objects']:
 g=data['geometry'][obj['geo']]
 mat=data['materials'][obj['mat']]['key']
 if 'transforms' in obj or 'idx' in g or mat=='letters':continue
 v=read(g['pos']).reshape(-1,3,3)
 m=np.array(obj['matrix']).reshape(4,4).T
 v=v@m[:3,:3].T+m[:3,3]
 area=np.linalg.norm(np.cross(v[:,1]-v[:,0],v[:,2]-v[:,0]),axis=1)*.5
 v=v[area>.0004]
 if not len(v):continue
 points.append(v)
 tags.append(np.full(len(v),len(names),np.int32))
 names.append(obj['path'][0]+'/'+mat)
p=np.concatenate(points);labels=np.concatenate(tags)
print(len(p),'triangles above 4 square centimetres, excluding instances, indexed meshes and offset lettering')
report=Counter();count=Counter()
for ax in range(3):
 select=np.ptp(p[:,:,ax],axis=1)<1e-6
 pts=p[select];ids=labels[select];offset=pts[:,0,ax]
 uv=np.delete(pts,ax,axis=2)
 # Separate planes only for the spatial index.
 shifted=uv.copy()
 shifted[:,:,0]+=np.unique(np.round(offset,5),return_inverse=True)[1][:,None]*400
 idx=geom.STRtree(geom.polygons(shifted))
 a,b=idx.query(idx.geometries)
 keep=(a<b)&(ids[a]!=ids[b])&(abs(offset[a]-offset[b])<1e-6)
 a,b=a[keep],b[keep]
 l=np.maximum(uv[a].min(axis=1),uv[b].min(axis=1))
 h=np.minimum(uv[a].max(axis=1),uv[b].max(axis=1))
 mask=(h-l>.00001).all(axis=1)
 a,b=a[mask],b[mask]
 if not len(a):continue
 areas=geom.area(geom.intersection(geom.polygons(uv[a]),geom.polygons(uv[b])))
 for i,j,v in zip(ids[a],ids[b],areas):
  if v<.00001:continue
  k=names[i]+' / '+names[j]
  report[k]+=v;count[k]+=1
print(sum(count.values()),'axis-aligned cross-mesh overlaps exceeding 10 square millimetres,',sum(report.values()),'square metres')
for k,v in report.most_common(34):print(round(v,6),count[k],k)
if count:raise SystemExit(1)
