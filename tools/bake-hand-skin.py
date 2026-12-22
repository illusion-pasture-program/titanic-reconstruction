"""Bake the MakeHuman right hand in the Handcraft wrist frame.
Run after bake-morning-hands.mjs. Input is the MakeHuman data directory
with 3dobjs/base.obj and rigs/default{.mhskel,_weights.mhw}. All CC0.
https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data
"""
from pathlib import Path
import sys, json
import numpy as np
from scipy.spatial.transform import Rotation

src=Path(sys.argv[1])
out=Path(__file__).resolve().parents[1]/'src/walk'
mesh=(src/'3dobjs/base.obj').read_text().splitlines()
s=json.loads((src/'rigs/default.mhskel').read_text())
w=json.loads((src/'rigs/default_weights.mhw').read_text())['weights']
vs=np.array([list(map(float,l.split()[1:])) for l in mesh if l.startswith('v ')])
b=s['bones']
j=s['joints']
def joint(k,l='head'):return vs[j[b[k+'.R'][l]]].mean(axis=0)
def norm(p):return p/np.linalg.norm(p)
origin=joint('wrist')
X=norm((joint('finger3-1')+joint('finger4-1'))*.5-origin)
Z=norm(np.cross(X,joint('finger2-1')-joint('finger5-1')))
Y=np.cross(Z,X)
M=np.stack((X,Y,Z)).T
def local(x):return (x-origin)@M*100
def finger(i):return local(np.stack([joint(f'finger{i}-{k}') for k in [1,2,3]]+[joint(f'finger{i}-3','tail')]))

# Take the connected skin only, with an overlap under the coat cuff.
xyz=local(vs)
region=(xyz[:,0]>-36)&(np.linalg.norm(xyz,axis=1)<211)
quads=[]
for line in mesh:
    if line.startswith('g '): body=line=='g body'
    if line.startswith('f ') and body:
        face=[int(k.split('/')[0])-1 for k in line.split()[1:]]
        if region[face].all():quads.append(face)
ids,faces=np.unique(np.array(quads),return_inverse=True)
faces=faces.reshape(-1,4)
weights={}
for key,items in w.items():
    values=np.zeros(len(xyz))
    for idx,a in items:values[idx]=a
    if values[ids].any():weights[key]=values[ids]
xyz=xyz[ids]
assert np.allclose(sum(weights.values()),1,atol=.01)
motions=json.loads((out/'handcraftGrips.json').read_text())

def targets(kind,i,angle=0):
    finger_set=motions[{'Book':'Card','Fan':'Card','Page':'Pinch','Deal':'Pinch'}.get(kind,kind)]
    raw=np.array(finger_set[(i+3)%5]).reshape(4,3)/10
    bind=finger(i)
    result=[bind[0]]
    # Keep the actor's bone lengths and joints. Transfer direction only.
    for a,d in zip(np.diff(bind,axis=0),np.diff(raw,axis=0)):
        result.append(result[-1]+norm(d)*np.linalg.norm(a))
    # Roll the distal thumb pad onto the page inside the raised cover rim.
    if kind=='Book' and i==1:
        result[-1]=result[-2]+Rotation.from_rotvec([0,-.35,0]).apply(result[-1]-result[-2])
    # Change opposition at the base of the digit. Applying one rotation
    # to its whole chain preserves every phalanx length and IP angle.
    return Rotation.from_rotvec([0,angle,0]).apply(np.array(result)-bind[0])+bind[0]

def pose(kind,angles):
    skin=xyz.copy()
    for i in range(1,6):
        src=finger(i)
        dst=targets(kind,i,angles[i-1])
        assert np.allclose(np.linalg.norm(np.diff(src,axis=0),axis=1),
                           np.linalg.norm(np.diff(dst,axis=0),axis=1))
        for k,(a,d) in enumerate(zip(np.diff(src,axis=0),np.diff(dst,axis=0))):
            axis=np.cross(norm(a),norm(d))
            angle=np.arctan2(np.linalg.norm(axis),norm(a)@norm(d))
            r=Rotation.from_rotvec(norm(axis)*angle)
            moved=r.apply(xyz-src[k])+dst[k]
            skin+=weights[f'finger{i}-{k+1}.R'][:,None]*(moved-xyz)
    # The sleeve is skinned by a separate forearm. Taper the hidden
    # overlap so a flexed wrist cannot poke back through the fabric.
    depth=np.clip((7-skin[:,0])/32,0,1)
    skin[:,1:]*=1-.83*depth[:,None]**2
    if kind in ('Book','Page'):
        # Extra wrist flexion with the palm up under a board.
        skin[:,1:]*=1-.45*np.clip((19-skin[:,0,None])/38,0,1)
    return skin

# Subdivide once, sharing the same topology across morph targets.
edges=np.stack((faces,np.roll(faces,-1,axis=1)),axis=2).reshape(-1,2)
unique,inverse=np.unique(np.sort(edges,axis=1),axis=0,return_inverse=True)
inverse=inverse.ravel()
count=np.bincount(inverse)
neighbors=np.bincount(faces.ravel(),minlength=len(ids))
def smooth(points):
    centers=points[faces].mean(axis=1)
    mid=points[unique].mean(axis=1)
    e=mid*2
    np.add.at(e,inverse,np.repeat(centers,4,axis=0))
    e/=4
    e[count==1]=mid[count==1]
    result=np.zeros_like(points)
    np.add.at(result,faces.ravel(),np.repeat(centers,4,axis=0)+2*mid[inverse])
    result=points+(result/neighbors[:,None]-3*points)/neighbors[:,None]
    seam=unique[count==1].ravel()
    result[seam]=points[seam]
    return np.vstack((result,e,centers))

# Wrist mount in prop millimetres, Z yaw, palm-up flag and pitch.
# +Y here describes the unmirrored right hand. Book and Card hold
# the left side. The right board mirrors the same grasp at playback.
mounts={
    'Book':[-154,180,-18,-.77,True,.34],
    'Card':[-126,104,-7,-.8,True,.28],
    'Fan':[-126,104,-3,-.8,True,.28],
    'Deal':[-132,-48,33,.12,False,.14],
    'Page':[-184,-145,-32,.51,True,.14],
}
digits=np.stack([sum(weights[f'finger{i}-{j}.R'] for j in (1,2,3)) for i in range(1,6)])
digit=np.argmax(digits,axis=0)+1
digit[digits.max(axis=0)<.15]=0
labels=np.stack([smooth(np.broadcast_to((digit==i)[:,None],xyz.shape).astype(float))[:,0] for i in range(6)]).argmax(axis=0)

def gaps(kind,points):
    dx,dy,dz,yaw,up,pitch=mounts[kind]
    x,y,z=Rotation.from_rotvec([0,-pitch,0]).apply(points).T
    if kind=='Page':y=-y
    u=dx+x*np.cos(yaw)-y*np.sin(yaw)
    v=dy+x*np.sin(yaw)+y*np.cos(yaw)
    h=dz-z if up else dz+z
    # Each rectangle is tested independently, including overlapping cards.
    if kind=='Book':
        objects=[(u,v-67,112,67,-26,0)]
    elif kind=='Page':
        objects=[(u,v+63,105,63,0,9*np.sin(-v*np.pi/126))]
    else:
        objects=[]
        if kind=='Fan':v=-v
        for j in range(-2,3) if kind in ('Card','Fan') else (0,):
            c,t=np.cos(j*.19),np.sin(j*.19)
            a,b=u*c+(v-24*j)*t,(v-24*j)*c-u*t
            objects.append((a,b,44.5,29,j*1.7-1.6,j*1.7+1.3))
    result=np.full(len(points),np.inf)
    for a,b,w,d,lo,hi in objects:
        edge=np.maximum(abs(a)-w,abs(b)-d)
        side=np.where((labels==1)==up,h-hi,lo-h)
        result=np.minimum(result,np.maximum(edge,side))
    return result

def fit(kind):
    angles=np.zeros(5)
    if kind in mounts:
        # Move each pad to the first point of contact. Re-measure the
        # subdivided skin after each adjustment including the web.
        low=np.full(5,-.58)
        high=-low
        sign=np.array([-1,1,1,1,1])
        for _ in range(13):
            delta=(low+high)*.5
            gap=gaps(kind,smooth(pose(kind,sign*delta)))
            distances=np.array([gap[labels==i].min() for i in range(1,6)])
            low=np.where(distances>.25,delta,low)
            high=np.where(distances>.25,high,delta)
            # Only thumb and index must contact. Allow relaxed curl
            # on the free fingers of a pinch.
            high[2:]=np.minimum(high[2:],0)
            low[2:]=np.minimum(low[2:],0)
        angles=sign*low
    skin=smooth(pose(kind,angles))
    if kind in mounts:
        gap=gaps(kind,np.round(skin*10)/10)
        pad=[float(gap[labels==i].min()) for i in range(6)]
        assert min(pad)>0 and max(pad[1:3])<.8,(kind,pad)
        print(kind,angles.round(3),np.round(pad,2))
    return skin

idx=[]
for f,(q,t) in enumerate(zip(faces,inverse.reshape(-1,4)+len(ids))):
    c=f+len(ids)+len(unique)
    for k,a in enumerate(q):idx.extend([a,t[k],c,a,c,t[k-1]])
bank={'index':np.array(idx).tolist(),'mounts':mounts}
for key in ['Rest','Card','Fan','Deal','Page','Book','Line']:
    bank[key]=np.round(fit(key)*10).astype(int).ravel().tolist()
print('Hand vertices',len(bank['Rest'])//3,'triangles',len(idx)//3)
(out/'handSkin.json').write_text(json.dumps(bank,separators=(',',':'))+'\n')
