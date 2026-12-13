"""Composite the archive footage, registered match cut, titles and final soundtrack.
Run from the root of the reconstruction after rendering the shots.
"""
import cv2 as cv
import numpy as np
from PIL import Image,ImageFont,ImageDraw
import os,math,sys,subprocess
from functools import lru_cache
from pathlib import Path
from sequence import shots

cv.setNumThreads(4)
W,H=1920,1080
fps=24
base=Path("dist/negative")
blender='blender' in sys.argv
renders=Path('dist/studio/frames')
base.mkdir(exist_ok=True,parents=True)
out=Path('film/delivery')
out.mkdir(exist_ok=True)
edit='letters profile plan trace assemble chase over boats wheel deck grand hall cabin lounge cafe saloon turkish pool heat engine screws stern quarter approach nightprom night end'.split()
clock={}
lengths={}
duration=0
for k in edit:
 clock[k]=duration
 lengths[k]=shots.get(k,{}).get('seconds',3 if k=='end' else 6)
 duration+=lengths[k]
assert duration==135
def smooth(t):
 t=min(1,max(0,t))
 return t*t*(3-2*t)
def fade(t,a,b,s=.5):
 return smooth((t-a)/s)*smooth((b-t)/s)
def between(a,b,t):return a+(b-a)*t

# Direct exposures of the two journal pages. The April half-plan uses
# the archive crop's measured origin and scale, without the tracing.
@lru_cache(2)
def archive(key):
 path=Path('film/scans')/('the_shipbuilder_special_numbers_0316.jp2' if key=='profile' else 'the_shipbuilder_vol6_0238.jp2')
 src=Image.open(path)
 assert src.size==((11019,5600) if key=='profile' else (3920,5600))
 a=cv.cvtColor(np.asarray(src.convert('RGB')),cv.COLOR_RGB2BGR)
 return cv.resize(a,(5510,2800),interpolation=cv.INTER_AREA) if key=='profile' else a[:2350].copy()
def folio(key,u):
 p=archive(key)
 if key=='profile':
  # Pull back to show the title and the complete profile.
  t=.3*u+.7*smooth(u)
  x=between(2730,2755,t); y=between(850,1536,t)
  width=between(2320,5470,t)
  angle=between(-1.7,0,t)
 else:
  t=smooth(u*1.22)
  x=between(1928,1461.5,t);y=between(1012,1220.6,t)
  width=between(3485,2649,t)
  angle=between(.77,0,t)
 M=cv.getRotationMatrix2D((x,y),angle,W/width)
 M[:,2]+=np.array([W/2-x,H/2-y])
 return cv.warpAffine(p,M,(W,H),flags=cv.INTER_CUBIC,borderMode=cv.BORDER_REPLICATE)

@lru_cache(None)
def font(name,size):
 return ImageFont.truetype(str(Path(os.environ['WINDIR'])/'Fonts'/(name+'.TTF')),size)
def script(g,p,s,fontname,size,gap,c,mid=False):
 f=font(fontname,size)
 widths=[f.getlength(ch) for ch in s]
 total=sum(widths)+gap*(len(widths)-1)
 x,y=p
 if mid:x-=total/2
 assert x+total<=W-30 and x>40,(x,total,s)
 if gap==0:
  g.text((x,y),s,font=f,fill=c,anchor='ls')
  return
 for ch,width in zip(s,widths):
  g.text((round(x),y),ch,font=f,fill=c,anchor='ls')
  x+=width+gap
def ornament(g,x,y,span,col):
 for k in (1,-1):
  g.line((x+k*17,y,x+k*span,y),fill=col,width=2)
 g.polygon([(x-9,y),(x,y-4),(x+9,y),(x,y+4)],fill=col)
white=(255,248,227,255);gold=(252,207,127,255)
# Understated chapter captions, with the picture clear for most of the running time.
cues=[
 (6.22,11.83,'THE SHIPBUILDER     /     JUNE 1911','One profile for two ships, Olympic and Titanic.'),
 (12.17,16.89,'THE SHIPBUILDER     /     APRIL 1912','Titanic’s private promenades appear on B Deck.'),
 (19.43,23.92,'FROM PAPER TO MODEL','Stairs and shafts anchor the decks to one another.'),
 (24.13,29.52,'ELEVEN LEVELS','Move a bulkhead and the rooms and fittings follow.'),
 (42.15,45.88,'BOAT DECK','Twenty boats, from cutters to collapsibles.'),
 (56.16,60.62,'A DECK','The Grand Staircase'),
 (64.69,68.81,'C DECK','First-class cabin C-98'),
 (78.16,82.44,'D DECK','First-class dining saloon'),
 (87.07,90.91,'F DECK','The swimming bath'),
 (91.66,96.59,'BELOW THE WATERLINE','Twenty-nine boilers supplied the steam.'),
 (104,107.9,'PORT OF REGISTRY','Liverpool')]
@lru_cache(None)
def lower(label,title):
 h=334
 tile=Image.new('RGBA',(W,h))
 g=ImageDraw.Draw(tile)
 for y in range(h):
  a=round(232*smooth(y/208))
  g.line((0,y,W,y),fill=(3,15,25,a))
 g.line((116,139,161,139),fill=gold,width=2)
 script(g,(184,148),label,'GIL_____',26,5,gold)
 script(g,(113,232),title,'BASKVILL',58,0,white)
 return np.asarray(tile)
@lru_cache(None)
def lockup(end=False):
 tile=Image.new('RGBA',(W,405));g=ImageDraw.Draw(tile)
 if end:
  ornament(g,W/2,86,173,gold)
  script(g,(W/2,192),'Step aboard.','BASKVILL',106,0,white,True)
  script(g,(W/2,269),'1,915 CONNECTED DESTINATIONS     /     12 GUIDED WALKS','GIL_____',27,5,gold,True)
  script(g,(W/2,361),'A digital reconstruction with some details inferred from period evidence.','GARAIT',34,0,white,True)
 else:
  ink=(11,37,50,255)
  script(g,(W/2,73),'R M S','GIL_____',28,9,ink,True)
  script(g,(W/2,211),'TITANIC','BASKVILL',145,37,ink,True)
  ornament(g,W/2,254,160,ink)
  script(g,(W/2,311),'A WALK THROUGH 1912','GIL_____',31,8,ink,True)
 return np.asarray(tile)
def composite(img,rgba,y,alpha):
 if alpha<=.001:return
 top=img[y:y+len(rgba)]
 a=(rgba[:,:,3].astype(np.float32)*(alpha/255))
 cv.blendLinear(cv.cvtColor(rgba,cv.COLOR_RGBA2BGR),top,a,1-a,dst=top)
def titles(a,t):
 for start,stop,label,body in cues:
  if start<t<stop:
   f=fade(t,start,stop,.53)
   layer=lower(label,body)
   composite(a,layer,H-len(layer),f)
 if 30<t<36:
  f=fade(t,30.18,35.94,.89)
  if f>.001:
   # Pale sky behind the lettering.
   strip=a[:500]
   shade=np.repeat(np.clip((500-np.arange(500))/240,0,1)[:,None],W,axis=1).astype(np.float32)*(.27*f)
   cv.blendLinear(np.full_like(strip,(239,241,242)),strip,shade,1-shade,dst=strip)
   composite(a,lockup(),round(29-14*smooth((t-30)/6)),f)
 if t>129.4:composite(a,lockup(True),330,fade(t,129.4,134.99,.8))

# Match the B-deck plate to the forward stair on the compiled deck.
@lru_cache(None)
def first(name):
 if blender:return negative(name,0)
 cap=cv.VideoCapture(str(base/(name+'.mp4')))
 ok,img=cap.read();cap.release()
 assert ok
 return img
paperEnd=None
def dissolve(a,b,f):
 return cv.addWeighted(a,1-f,b,f,0)
def join(k,y,t,clean):
 global paperEnd
 if not clean and k in ('plan','trace') and 16.99<t<19.26:
  if paperEnd is None:paperEnd=folio('plan',1)
  r=smooth((t-17)/2.25)
  x=int((W+152)*r-76)
  a=paperEnd.copy()
  dst=first('trace') if k=='plan' else y
  if x>0:a[:,:x]=dst[:,:x]
  if 0<=x<W:
   cv.line(a,(x,0),(x,H),(78,161,246),4)
   cv.line(a,(x-3,0),(x-3,H),(203,240,255),2)
  y=a
 if k=='assemble' and t>29.24:y=dissolve(y,first('chase'),smooth((t-29.24)/.76))
 if k=='end':y=nightEnd
 if t>128:
  y=dissolve(y,np.full_like(y,(26,17,7)),smooth((t-128.2)/3.8))
 if t<1.28:y=cv.convertScaleAbs(y,alpha=smooth(t/1.28))
 return y

# Print response, mild falloff and blue-black toe. Apply before the type.
def ramp(dark):
 knots=[0,28,64,98,157,202,255]
 bgr=[[10,32,64,97,155,199,244],[7,28,60,97,161,205,249],[4,24,57,96,165,210,255]]
 if dark:bgr=[[6,35,74,109,166,207,251],[4,31,69,105,164,207,252],[3,30,68,107,166,210,255]]
 return np.array([np.interp(np.arange(256),knots,c) for c in bgr],np.uint8).T.reshape(256,1,3)
luts=[ramp(False),ramp(True)]
ys,xs=np.ogrid[-1:1:H*1j,-1:1:W*1j]
vignette=np.broadcast_to(np.maximum(.744,1-.083*(.84*xs*xs+ys*ys)**2)[:,:,None],(H,W,3)).copy().astype(np.float32)
def negative(name,i):
 path=renders/f'{name}-{i:04}.png'
 frame=cv.imread(str(path))
 if frame is None or frame.shape!=(H,W,3):raise ValueError(f'Bad frame: {path}')
 return frame

def grade(frame,dark):
 if blender:
  # Broad, soft halation around the brightest practicals and highlights.
  thumb=cv.resize(frame,(W//4,H//4),interpolation=cv.INTER_AREA)
  hot=cv.subtract(thumb,(158,169,185,0))
  glow=cv.GaussianBlur(hot,(0,0),4.2)
  frame=cv.addWeighted(frame,1,cv.resize(glow,(W,H)),.225 if dark else .087,0)
 picture=cv.LUT(frame,luts[int(dark)])
 return cv.multiply(picture,vignette,dtype=cv.CV_8U)

def run(preview=False,clean=False):
 global nightEnd
 music=base/'Across the Water.wav'
 name='Titanic-A-Walk-Through-1912'
 endfade='133.2:d=1.8'
 if clean:
  import soundfile as sf
  audio,rate=sf.read(music,dtype='float32')
  # Four bars shorter, with a crossfade into the orchestral pickup.
  r=np.arange(6*rate)/rate
  f=np.clip((r-5.17)/.81,0,1)[:,None]*math.pi/2
  a=audio[12*rate:132*rate].copy()
  a[:len(r)]=audio[:len(r)]*np.cos(f)+a[:len(r)]*np.sin(f)
  music=base/'Ship only.wav'
  sf.write(music,a,rate,subtype='PCM_24')
  name='Titanic-Ship-Only'
  endfade='116.7:d=3.3'
 if blender:name='Titanic-Blender'+('-Ship-Only' if clean else '')
 if not preview:
  cmd=['ffmpeg','-hide_banner','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s','1920x1080','-r','24','-i','-',
   '-i',str(music),'-map','0:v','-map','1:a','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
   '-color_primaries','bt709','-colorspace','bt709','-color_trc','bt709','-c:v','libx264','-preset','fast','-crf','16','-profile:v','high',
   '-af','volume=-3dB,afade=t=out:st='+endfade,'-c:a','aac','-b:a','320k','-movflags','+faststart',
   '-metadata','title=RMS Titanic | '+('Ship Only' if clean else 'A Walk Through 1912'),'-metadata','comment=Original score: Across the Water. Digital reconstruction.',
   '-y',str(out/(name+'.mp4'))]
  encoder=subprocess.Popen(cmd,stdin=subprocess.PIPE)
 for k in edit:
  if clean and k in ('plan','profile','end'):continue
  print(k,flush=True)
  n=int(lengths[k]*fps)
  cap=None
  if not blender and k not in ('profile','plan','end'):
   cap=cv.VideoCapture(str(base/(k+'.mp4')))
   assert int(cap.get(cv.CAP_PROP_FRAME_COUNT))==n,(k,n)
  sample=[int(n*j/6) for j in range(6)]
  for i in range(n):
   t=clock[k]+i/fps
   if preview and i not in sample and i!=n-1:continue
   if blender and k not in ('profile','plan','end'):
    img=negative(k,i)
    if k=='night':nightEnd=img
   elif cap:
    if preview:cap.set(cv.CAP_PROP_POS_FRAMES,i)
    ok,img=cap.read()
    assert ok
    if k=='night':nightEnd=img
   elif k=='end':img=None
   else:img=folio(k,i/(n-1))
   img=grade(join(k,img,t,clean),k in ('nightprom','night','end'))
   if not clean:titles(img,t)
   elif t>131:img=cv.convertScaleAbs(img,alpha=smooth(131.96-t))
   if t>134.26:img=cv.convertScaleAbs(img,alpha=smooth((134.96-t)/.7))
   if preview:
    cv.imwrite(str(base/('sample'+str(round(t*24))+'.jpg')),cv.resize(img,(850,478),interpolation=cv.INTER_AREA))
   else:encoder.stdin.write(img)
  if cap:cap.release()
 if not preview:
  encoder.stdin.close()
  assert encoder.wait()==0
if __name__=='__main__':run('preview' in sys.argv,'clean' in sys.argv)
