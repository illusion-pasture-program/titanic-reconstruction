"""Run from the repository root with Python, OpenCV and numpy.
Print [sheet, u, v, bar count] candidates outside the original finder boxes.
These are seeds for reading the plan, not measured centres or proof of stairs.
"""
import cv2,json,numpy as np
finds=json.load(open('data/evidence/stair-finds.json'))['finds']
allp=[]
for d in list(finds)+['nara-boat','nara-a','nara-b','nara-c']:
 im=cv2.imread(('alignment/' if d.startswith('nara') else 'evidence/plans/')+d+'.jpg',0)
 known=[(30*(f['x0']+12),30*(16-f['y1']),30*(f['x1']+12),30*(16-f['y0'])) for f in finds.get(d,[])]
 ps=[]
 for axis in [0,1]:
  a=np.ascontiguousarray(im.T if axis else im)
  bw=(a<145).astype('uint8')
  bars=(cv2.boxFilter(bw,cv2.CV_32F,(1,17))>.79).astype('int16')
  seq=(bars[:,1:]-bars[:,:-1]==1).astype('uint8')
  for y in range(10,a.shape[0]-10,4):
   xx=np.where(seq[y])[0]
   if len(xx)<4:continue
   steps=np.diff(xx)
   for j in np.where((steps>=4)&(steps<15))[0]:
    k=j
    while k<len(steps) and steps[k]>=4 and steps[k]<=15 and abs(steps[k]-steps[j])<=3:k+=1
    if k-j<3:continue
    x0,x1=int(xx[j]),int(xx[k])
    x=(x0+x1)//2
    u,v=(y,x) if axis else (x,y)
    if any(l-12<=u<=r+12 and t-12<=v<=b+12 for l,t,r,b in known):continue
    ps.append((k-j+1,u,v,axis))
 keep=[]
 for n,u,v,k in sorted(ps,reverse=True):
  if not any(abs(u-x)<48 and abs(v-y)<23 or abs(u-x)<24 and abs(v-y)<48 for _,x,y,_ in keep):keep.append((n,u,v,k))

 allp.extend([[d,x,y,int(n)] for n,x,y,k in keep])

print(json.dumps(allp))
