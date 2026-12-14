"""Check exported lamp seats independently of the renderer. Run after film/export.py."""
from pathlib import Path
from collections import Counter
import json, os
import numpy as np

base=Path(os.getenv('TITANIC_SET','dist/studio/mesh'))
scene=json.loads((base/'set.json').read_text(encoding='utf8'))
lights=[q for q in scene.get('lamps',[]) if q.get('fixture')]
if not lights:raise ValueError('Re-export the walk with fixture positions')

def raw(record):
 i,u,n=record
 return np.fromfile(base/f'mesh{i}.bin',dtype=np.float32,count=n,offset=u)

def triangles(o):
 g=scene['geometry'][o['geo']]
 assert 'idx' not in g and 'transforms' not in o
 m=np.array(o['matrix']).reshape(4,4).T
 return (raw(g['pos']).reshape(-1,3)@m[:3,:3].T+m[:3,3]).reshape(-1,3,3)

def intersect(objects):
 # Cast a vertical line through the complete exported triangle soup.
 # Include the lowest crossing of any beam below the nominal soffit.
 if not objects:return lambda x,y:np.empty(0)
 a,b,c=np.vstack([triangles(o) for o in objects]).transpose(1,2,0)
 u=b-a;v=c-a
 r=u[0]*v[1]-u[1]*v[0]
 keep=np.abs(r)>1e-8
 a,u,v,r=a[:,keep],u[:,keep],v[:,keep],r[keep]
 def at(x,y):
  w=x-a[0];t=y-a[1]
  i=(w*v[1]-t*v[0])/r;j=(u[0]*t-u[1]*w)/r
  mask=(i>=-.0001)&(j>=-.0001)&(i+j<=1.0001)
  return a[2,mask]+u[2,mask]*i[mask]+v[2,mask]*j[mask]
 return at

objects=scene['objects']
ceiling=intersect([o for o in objects if 'ceiling' in o['path']])
counts=Counter()
for deck in sorted({l['d'] for l in lights}):
 meshes=[o for o in objects if o['path'][0]==deck+' · Lighting']
 trim=intersect([o for o in meshes if 'transforms' not in o])
 for q in lights:
  if q['d']!=deck:continue
  x,y,z=q['x'],q['y'],q['mount']
  delta=np.r_[ceiling(x,y),trim(x,y)]-z
  gap=min(delta[np.abs(delta)<.24],default=np.inf)
  if abs(gap+.003)>.0001:
   raise ValueError(f'{deck} {x:.2f} {y:.2f} mounting discrepancy {gap:.4f} m')
  counts[q['fixture']]+=1
 for kind in {q['fixture'] for q in lights if q['d']==deck}:
  rows=[q for q in lights if q['fixture']==kind and q['d']==deck]
  pts=np.array([[q['x'],q['y'],q['mount']] for q in rows])
  parts=[o for o in meshes if 'transforms' in o and '/ '+kind+' · ' in o['path'][-1]]
  assert parts,(deck,kind)
  for o in parts:
   mats=np.array(o['matrix']).reshape(4,4).T@raw(o['transforms']).reshape(-1,4,4).transpose(0,2,1)
   assert len(mats)==len(rows)
   np.testing.assert_allclose(mats[:,:3,3],pts,atol=.00002,rtol=0)
   np.testing.assert_allclose(mats[:,:3,:3],np.tile(np.eye(3),(len(rows),1,1)),atol=1e-6)
print(len(lights),'ceiling fixtures verified',dict(counts))
# Each material in a prototype repeats the same matrices. Count once.
families={}
for o in objects:
 group=o['path'][0]
 if 'transforms' not in o or group not in ('Hinged doors','Room contents'):continue
 key=o['path'][-1].split(' · ')[0]
 n=o['transforms'][2]//16
 assert families.setdefault((group,key),n)==n
print(sum(n for (group,k),n in families.items() if group=='Hinged doors'),'door leaves')
print('Most frequent individual instanced designs',sorted(((n,k) for (_,k),n in families.items()),reverse=True)[:5])
