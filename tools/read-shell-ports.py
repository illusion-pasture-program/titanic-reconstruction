"""Reproduce the 1911 Plate III sidelight readings in ORIGINAL page pixels.
Run from repo root with python tools/read-shell-ports.py [--write].
The expanded band and roundness filters nominate candidates only. The
exceptions below came from checking full runs, including joints and folds.
"""
import json, cv2 as cv, numpy as np, sys
from pathlib import Path
im=cv.imread('evidence/magazine/pages_full/p0316.jpg',0)
assert im.shape == (5600,11019)
mac=json.load(open('data/accepted/macro.json'))['calibrated']['profileIII']
def interp(a,b,c,d,x):return b+(x-a)/(c-a)*(d-b)
def pos(u,v):
 st=mac['stations']
 i=min(len(st)-1,max(1,np.searchsorted([s[0] for s in st],u)))
 x=interp(*st[i-1][:2],*st[i][:2],u)
 z=(interp(*mac['keel'][0],*mac['keel'][1],u)-v)/mac['scale']
 return x,z

def datum(x):
 return 1.1*((105-x)/105)**2 if x<105 else 3.05*((x-105)/154.08)**2
def readings():
 candidates={}
 sample_angles=np.arange(28)*2*np.pi/28
 dx,dy=np.cos(sample_angles),np.sin(sample_angles)
 for th in (140,116,170,92):
  cnts,tree=cv.findContours((im[1660:2590]>th).astype('uint8'),cv.RETR_CCOMP,cv.CHAIN_APPROX_SIMPLE,offset=(0,1660))
  for i,c in enumerate(cnts):
   if tree[0,i,3]!=-1:continue
   x,y,w,h=cv.boundingRect(c)
   if w<4 or w>22 or h<4 or h>24 or min(w,h)/max(w,h)<.53:continue
   a=cv.contourArea(c)/((w-1)*(h-1))
   if not .41<a<.98:continue
   u=x+w/2;v=y+h/2
   X,Z=pos(u,v)
   L=Z-datum(X)
   if not -9.3<X<259 or not 10<L<22.2:continue
   def avg(q):
    return im[np.floor(v+dy*q).astype(int),np.floor(u+dx*q).astype(int)].astype(float)
   rad=(w+h)/4
   if rad<2.4:continue
   inner=avg(rad*.54)
   stroke=np.minimum(avg(rad+2),avg(rad+3.5))
   halo=np.maximum(avg(rad+8),avg(rad+10))
   score=min(1,np.mean(inner-stroke)/145)*.42+np.mean(stroke<128)*.24+np.mean(halo>146)*.18+min(w,h)/max(w,h)*.1+(.06 if a<.868 else 0)
   row=(u,v,w,h,round(a,2),round(X,2),round(L,2),round(score,3))
   k=next((key for key in candidates if abs(u-key[0])<5 and abs(v-key[1])<5),(u,v))
   if k not in candidates or score>candidates[k][-1]:candidates[k]=row
 return sorted(candidates.values())
rows=readings()

def band(q):
 return next((n for n,v,w in [('G',9.8,11.05),('F',12.5,13.6),('E',15.3,16.3),('D',17.6,19.27),('C',20.9,21.85)] if v<q[-2]<w),'-')
sel=[q for q in rows if q[-1]>=.80 and band(q)!='-']

# These two false circles are part of the crane foot in the forward well.
crane={(8740.5,1975.5),(8750.5,1968.)}
# Bigger square symbols missed by the circle pass. The middle one of the
# first group has a broken lower edge. Two full-height doors sit between
# groups on C (different object). The square caught at 2740 is kept once.
squares=[(2418.5,2017.5),(2470.5,2017.5),(2529,2017.5),(2585,2017.5),
         (2636,2017.5),(2688,2017.5),(2786,2018.5),
         (3013,2025),(3062,2025.5),(3107,2026)]
# Broken ink or an adjacent ruling interrupts a complete dark ring.
open_rings={'C':[(3868,2026)],'D':[(3662,2129)],'E':[(6655,2240),(7013,2236),(10300,2135)],'F':[(5501,2354)]}
data={d:[] for d in 'CDEFG'}
for q in sel:
 u,v,w,h=q[:4]
 if (u,v) in crane:continue
 d=band(q)
 square=d=='F' and w>13 or (d,u) in {('C',2740),('D',4273.5)}
 data[d].append([u,v,'box' if square else 'ring'])
for d,pts in open_rings.items():
 data[d].extend([u,v,'broken'] for u,v in pts)
data['C'].extend([u,v,'box'] for u,v in squares)
for points in data.values():points.sort()
counts=[len(p) for p in data.values()]
print('C through G:',counts)
assert counts==[118,173,108,131,38]
# Keep one line per mark to allow small reviewable corrections.
lines=['{','  "source": "The Shipbuilder, June 1911, Plate III, p0316.jpg",',
       '  "columns": ["native u px", "native v px", "printed symbol"],',
       '  "decks": {']
for d,pts in data.items():
 lines+=['    "'+d+'": [',',\n'.join('      '+json.dumps(p) for p in pts),'    ]'+(',' if d!='G' else '')]
text='\n'.join(lines+['  }','}',''])
target=Path('data/evidence/shell-ports.json')
if '--write' in sys.argv:target.write_text(text,encoding='utf8')
else:assert json.loads(target.read_text())==json.loads(text)
