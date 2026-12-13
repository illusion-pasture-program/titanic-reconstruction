"""Across the Water. Original music, generated entirely from oscillators and noise."""
from pathlib import Path
import numpy as np
from scipy.signal import butter,sosfilt,oaconvolve
import soundfile as sf
from functools import lru_cache
rng=np.random.default_rng(1912)
rate=48000
length=135
n=rate*length
track=np.zeros((2,n),np.float32)
air=np.zeros_like(track)
def times(d):
 return np.arange(round(d*rate))/rate
def envelope(t,*pairs):
 return np.interp(t,*zip(*pairs))
def band(v,a,b):
 return sosfilt(butter(2,[a,b],fs=rate,btype='band',output='sos'),v)
def put(t,v,gain,pan=0,wet=.3):
 offset=int(round(t*rate))
 if offset>=n:return
 if offset<0:v=v[-offset:];offset=0
 v=v[:n-offset]
 for k,g in enumerate([1-pan,1+pan]):
  z=v*(gain*np.sqrt(.5*g))
  track[k,offset:offset+len(z)]+=z
  air[k,offset:offset+len(z)]+=z*wet

def freq(m):return 440*2**((m-69)/12)
@lru_cache(None)
def keys(note,style):
 f=freq(note)
 harp=style=='harp'
 t=times(4 if harp else 6)
 v=np.zeros_like(t)
 for i,level in enumerate([1,.52,.215,.173,.108,.078,.092,.046,.028,.024,.011,.014,.008],1):
  h=f*i*np.sqrt(1+i*i*(.00004 if harp else .000108))
  if h>15500:break
  phase=h*t*2*np.pi
  atk=np.sin(phase)*.56+np.sin(phase*1.00089)*.44
  v+=level*atk*np.exp(-t*(.53+.00093*f+.218*i)*(1.46 if harp else 1))
 v*=1-np.exp(-t*134)
 v+=band(rng.standard_normal(len(t)),160,min(8100,f*3+475))*np.exp(-t*57)*.113
 return (v*np.minimum(1,(t[-1]-t)*9)).astype(np.float32)
def key(t,m,g,p=0,style='piano'):
 put(t,keys(m,style),g,p,.54)
def bow(t0,m,d,g,pan,horns=False):
 f=freq(m)
 t=times(d+.79)
 v=np.zeros_like(t)
 for i in range(4):
  vbr=rng.uniform(-.004,.004)
  a=t+vbr*t+.000125*np.sin(2*np.pi*t*rng.uniform(4.25,5.53)+rng.uniform(0,6.28))
  a+=.00041*np.sin(3.6*t+rng.random()*6.28)
  phase=2*np.pi*f*a+rng.random()*2*np.pi
  # Summed low harmonics, with a moving, soft upper formant.
  for j in range(1,14 if not horns else 8):
   k=f*j
   level=((1+.24*np.sin(j*1.37)+.62*np.exp(-((k-815)/390)**2)+.48*np.exp(-((k-2070)/395)**2))/(j**1.2))
   v+=np.sin(phase*j)*level*np.exp(-k/(1230 if horns else 3410))
 v*=.33
 w=np.minimum(t/(.51 if horns else .71),1)
 w*=envelope(t,(0,.71),(d*.64,1),(d,.805),(d+.39,.31),(d+.78,0))
 v+=band(rng.standard_normal(len(t)),833,3410)*.042
 put(t0,v*w,g,pan,.55)
def chime(at,m,g):
 t=times(6)
 v=sum(a*np.sin(2*np.pi*freq(m)*q*t)*np.exp(-t*(.47+.36*q)) for a,q in [(1,1),(.37,2.01),(.19,2.713),(.125,4.175),(.05,6.084)])
 put(at,v*(1-np.exp(-256*t)),g,.21,.74)
def low(at,v):
 t=times(4.2)
 rumble=band(rng.standard_normal(len(t)),30,82)
 z=.4*np.sin(2*np.pi*(36.7*t-.86*np.exp(-t*8)))+rumble*7
 put(at,z*np.exp(-t*1.83)*(1-np.exp(-t*32)),v,0,.42)
def sweep(at,power):
 t=times(6.3)
 for p in [-.78,.78]:
  noise=band(rng.standard_normal(len(t)),280,8200)+band(rng.standard_normal(len(t)),80,630)*4
  put(at-2.57,noise*envelope(t,(0,0),(1,.16),(2.5,1),(2.75,.8),(4,.18),(6.3,0)),power,p,.37)

# One measure every three seconds. Solo keys over an open fifth, strings
# entering at the deck reveal, a bass ostinato below and a quiet reprise.
voicings={
 'D':(38,45,54,57,64,66),'D3':(42,50,57,62,64,69),
 'G':(31,43,50,59,62,69),'G3':(35,43,50,57,62,67),
 'E':(40,47,55,59,62,66),'Bm':(35,42,50,54,57,62),
 'A':(33,45,52,57,61,64),'As':(33,45,52,57,62,64),
 'F':(30,42,49,57,61,64),'Bb':(34,41,50,53,60,65),
 'C':(36,43,52,55,62,67),'Dm':(38,45,53,57,62,65),
 'Ds':(38,45,52,57,62,69),'Gm':(31,43,50,58,62,67)}
prog=('Ds Ds G D3 E As Bm G E As '
      'D G D3 Bm E As A G D G D3 E As '
      'Bm F G D3 As Bb C Dm Bb C As A '
      'G Bm D3 G As E G D Ds D').split()
melody=[
 '74 - - - - - 69 -','64 - - - - - - -','71 - - - 69 - - -','66 - - - 64 - 62 -',
 '67 - - - - - 66 -','64 - - 69 - - 73 -','74 - - 76 78 - - -','76 - - - 74 - 71 -',
 '69 - - 71 74 - 76 -','76 - - - - - - -',
 '78 - - 76 74 - 69 -','71 - - - 74 - 76 -','81 - - 78 76 - 74 -','73 - - 71 - - 69 -',
 '67 - - 69 71 - - -','74 - - 76 - - 74 -','73 - - - - - - -',
 '74 - - 71 69 - - -','66 - - 64 62 - 66 -','67 - - - 71 - 74 -','76 - - - 74 - - -',
 '71 - - 69 67 - - -','64 - - - 69 - - -',
 '74 - 73 - 71 - - -','69 - 66 - 64 - - -','62 - 67 - 69 - 71 -','74 - - 76 78 - - -',
 '76 - - - - - - -','77 - - - 74 - - -','72 - - - 67 - - -',
 '65 - - - - - 69 -','70 - - - - - - -','72 - - - 76 - 74 -','69 - - - 74 - - -',
 '73 - - - - - 69 -','71 - - - 74 - 76 -','78 - - - 76 - 74 -','81 - - 78 - - 76 -',
 '79 - - - 78 - 76 -','74 - - - 73 - 69 -','67 - - 69 71 - - -',
 '74 - - - 76 - - -','78 - - 76 74 - - -','69 - - - 64 - - -','62 - - - - - - -']
assert len(prog)==len(melody)==45
for i,(ch,notes) in enumerate(zip(prog,melody)):
 at=i*3; chord=voicings[ch]
 strength=envelope(i,(0,.19),(3,.35),(6,.43),(9,.82),(10,1.12),(13,.93),(16,.44),(18,.76),(20,.73),(22,.31),(26,.67),(29,.44),(32,.82),(34,.9),(36,1.17),(38,1.03),(40,.48),(42,.67),(44,.12))
 for j,m in enumerate(chord):
  if (i<4 or i>=43) and j not in [0,1,3]:continue
  bow(at-.18+j*.018,m,2.99,[.168,.109,.112,.107,.08,.091][j]*strength,[0,.23,.47,-.26,.38,-.54][j])
 if i in [9,10,11,12,13,18,19,20,26,31,32,33,34,35,36,37,38,39]:
  bow(at-.22,chord[2],3,.149*strength,.06,True)
 if i>=2:
  key(at,chord[0],.104+.088*strength,-.15)
 if i not in (0,1,4,9,16,22,28,29,30,31,32,33,34,40,42,43,44):
  for j,degree in enumerate([1,2,3,4,2,5,4,3]):
   if i<7 and j%2:continue
   key(at+j*.375+.018*rng.random(),chord[degree],.079*(1 if j%2 else 1.18),-.31+.08*degree,'harp')
 if 30<=i<=34:
  for k in range(4):
   low(at+.75*k,.195 if k%2 else .24)
   key(at+.75*k+.375,chord[(k%2)+1],.142,-.18,'harp')
 for j,m in enumerate(notes.split()):
  if m=='-':continue
  when=at+.375*j+.01*rng.random()
  m=int(m)
  key(when,m,(.214 if j==0 else .147)*(1.12 if i in [10,18,35,36,37,38] else 1),.08)
  if i in [10,11,12,13,14,18,19,20,26,35,36,37,38,39] and j==0:
   bow(when-.29,m-12,1.7,.178,-.18,True)
  if i in [0,6,10,18,26,36,42,44] and j==0:chime(when,m+12,.05)
for s in [6,18,24,30,36,55.5,78,91.5,99,108,114,124.5]:low(s,.385)
for s,p in [(6,.037),(18,.062),(24,.048),(30,.095),(55.5,.042),(78,.038),(91.5,.061),(108,.08),(124.5,.057)]:sweep(s,p)
# Distant water and a low air note, receding as the camera goes indoors.
t=np.arange(n,dtype=np.float32)/rate
outside=envelope(t,(0,.12),(1,1),(5,1),(7,0),(28,0),(30,1),(45,1),(47,.21),(51,.69),(55,.7),(56,0),(102,0),(104,.76),(111,1),(132,.75),(135,0))
for j in [0,1]:
 nse=rng.normal(0,1,n).astype(np.float32)
 sea=band(nse,54,386)*.20+band(nse,380,2700)*.032
 track[j]+=outside*sea*(.75+.195*np.sin(.893*t+j)+.145*np.sin(1.7*t+j))
for f in (73.42,110.1,147.02):
 for i in [0,1]:
  track[i]+=.035*np.sin((f+i*.17)*t*2*np.pi)*envelope(t,(0,0),(1.9,1),(4,.55),(6.5,0),(106,0),(109,.7),(113,0))
# Separate damped early reflections and a diffuse late field.
for j in [0,1]:
 t0=times(4.8)
 ir=band(rng.standard_normal(len(t0)),125,6140)*np.exp(-2.07*t0)
 ir+=band(rng.standard_normal(len(t0)),140,1750)*np.exp(-1.54*t0)*1.9
 ir[:1600]=0
 ir*=1/np.linalg.norm(ir)
 for i,r in [(1868,.16),(2901,-.18),(4040,.085),(6010,.071)]:ir[i]+=r
 track[j]+=oaconvolve(air[j]*.91+air[1-j]*.41,ir.astype(np.float32))[:n]
 track[j]=sosfilt(butter(2,29,'high',fs=rate,output='sos'),track[j])
track*=np.minimum(1,np.minimum(t/.45,(length-t)/3.72))
track=np.tanh(track*.98)
track*=.916/np.max(np.abs(track))
Path('dist/negative').mkdir(parents=True,exist_ok=True)
sf.write('dist/negative/Across the Water.wav',track.T,rate,subtype='PCM_24')
