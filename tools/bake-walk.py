"""Phase-align complete Kimodo strides around mid-stance and bake one periodic deck cycle."""
import argparse
import json
from pathlib import Path
import sys
import numpy as np

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('source',type=Path)
parser.add_argument('--check',action='store_true',help='verify without writing')
args=parser.parse_args()
source=args.source
take=np.load(source)
a=take['xyz'].astype(float)
assert a.shape==(181,77,3) and np.isfinite(a).all()
n=64
rows=[]
# Sample both sides as a left leading leg. Opposite limbs share the same
# clock half a cycle later. Align at the planted ankle passing the hips.
for sign,ankle,arm in [(1,69,12),(-1,74,40)]:
    x=a[:,ankle,2]-a[:,0,2]
    hit=np.where((x[:-1]>0)&(x[1:]<=0))[0]
    hit=hit+x[hit]/(x[hit]-x[hit+1])
    for k in range(1,len(hit)-1):
        if not 29<hit[k+1]-hit[k]<37:continue
        phase=np.arange(n)/n
        phase[phase>.49]-=1
        t=np.interp(phase,[-1,0,1],hit[k-1:k+2])
        p=a[t.astype(int)]*(1-t[:,None,None]%1)+a[t.astype(int)+1]*(t[:,None,None]%1)
        def delta(j,i):
            return (p[:,j]-p[:,i])[:,[2,0,1]]*[1,sign,1]
        foot=delta(ankle,0)
        toe=delta(ankle+2,ankle)
        hips=delta(67,72)
        shoulders=delta(12,40)
        root=p[:,0,0]
        lateral=sign*(root-np.interp(t,[t.min(),t.max()],[root[t.argmin()],root[t.argmax()]]))
        rows.append(np.column_stack((foot[:,0],p[:,ankle,1],np.arctan2(-toe[:,2],toe[:,0]),
            p[:,0,1],lateral,sign*hips[:,0],sign*hips[:,2],sign*shoulders[:,0],
            delta(arm+1,arm),delta(arm+2,arm))))
assert len(rows)>=5
c=np.mean(rows,axis=0)
# Remove root drift. Enforce bilateral symmetry in the trunk before filtering.
other=np.roll(c,n//2,axis=0)
c[:,3]=(c[:,3]+other[:,3])/2
c[:,4:8]=(c[:,4:8]-other[:,4:8])/2
c=(np.roll(c,1,axis=0)+2*c+np.roll(c,-1,axis=0))/4
c[:,3]-=c[:,3].max()
c[:,1]-=c[:,1].min()
c[:,2]-=c[0,2]
c[:,0]*=1.08/(float(take['speed'])*np.mean(np.diff(hit))/30)
clip=dict(source=source.name,seed=int(take['seed']),speed=float(take['speed']),samples=len(rows),
          frames=np.rint(c*10000).astype(int).tolist())
out=Path(__file__).resolve().parents[1]/'src/walk/promenade.json'
if args.check:
    if json.loads(out.read_text())!=clip:
        sys.exit('Promenade clip differs from the supplied Kimodo take')
else:
    out.write_text(json.dumps(clip,separators=(',',':'))+'\n')
