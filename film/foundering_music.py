"""02.18 | a nocturne for felt piano, strings and the sound of the ship.
Render the stereo score from scratch using additive synthesis and filtered noise.
"""
from pathlib import Path
from functools import lru_cache
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, oaconvolve, resample_poly

sr = 24000
dest = Path('dist/studio/foundering')
dest.mkdir(parents=True, exist_ok=True)
mix = np.zeros((2, 300*sr), np.float32)
send = np.zeros_like(mix)
rng = np.random.default_rng(218)

def time(d):
    return np.arange(round(d*sr))/sr

def add(at, x, level, pan=0, wet=.35):
    start = round(at*sr)
    x = x[:mix.shape[1]-start]
    for j,g in enumerate((1-pan,1+pan)):
        z=x*level*np.sqrt(.5*g)
        mix[j,start:start+len(x)] += z
        send[j,start:start+len(x)] += z*wet

def noise(t,a,b):
    x=sosfilt(butter(2,[a,b],btype='band',fs=sr,output='sos'),rng.normal(size=len(t)))
    return x/max(.0001,np.std(x))

def hz(m):return 440*2**((m-69)/12)

@lru_cache(None)
def hammer(m):
    t=time(8)
    f=hz(m)
    z=noise(t,180,2600)*.042*np.exp(-45*t)
    for i,g in enumerate([1,.62,.28,.105,.068,.089,.075,.032,.022,.013,.008],1):
        p=2*np.pi*f*i*t*np.sqrt(1+i*i*.000064)
        z+=g*(np.sin(p)*.56+np.sin(p*1.00123)*.44)*np.exp(-t*(.35+.00076*f+.159*i))
    return (z*(1-np.exp(-144*t))*np.clip(8-t,0,1)).astype('f')

def piano(at,m,lvl):
    add(at,hammer(m),lvl,np.clip((m-60)/58,-.5,.5),.62)

@lru_cache(None)
def string(m,part):
    t=time(9.8)
    z=noise(t,1100,3900)*.017
    for i in range(3):
        p=2*np.pi*hz(m)*(t*(1+rng.uniform(-.003,.003))+.000123*np.sin(t*rng.uniform(27,35)+i)
                         +.0004*np.sin(3.25*t+i)+.000078*np.sin(7.2*t+i))
        for h in range(1,14):
            f=hz(m)*h
            g=(1+np.exp(-((f-600)/200)**2)*.57)*np.exp(-f/2500)/h**1.19
            z+=g*np.sin(h*p+rng.uniform(0,6.28))*.42
    return z.astype('f')

def sustained(at,m,d,lvl,pan):
    t=time(d+.95)
    env=np.interp(t,[0,.8,d*.72,d,d+.93],[0,.72,1,.69,0])
    offset=rng.integers(0,sr//2)
    add(at,string(m,int(pan>0))[offset:offset+len(t)]*env,lvl,pan,.65)

def strike(at,base,level,decay=1.4):
    t=time(6)
    z=sum(g*np.sin(t*2*np.pi*base*f)*np.exp(-t*decay*f**.4)
          for f,g in [(1,1),(1.003,.28),(2.01,.48),(2.76,.42),(4.71,.27),(6.14,.1),(8.73,.05)])
    add(at,z*(1-np.exp(-t*320)),level,.12,.85)

def impact(at,level):
    t=time(4)
    z=np.sin(2*np.pi*(33*t-1.4*np.exp(-9*t)))+.48*noise(t,31,94)
    add(at,z*np.exp(-1.82*t)*(1-np.exp(-t*42)),level,0,.28)

# Four-second bars. The same rising figure returns in different registers.
chords={
 'd':(38,45,53,57,62,64,69), 'b':(34,41,50,57,62,65,69),
 'g':(31,43,50,55,58,62,69), 'a':(33,45,52,57,61,64,67),
 's':(33,45,52,55,62,64,69), 'f':(29,41,48,53,57,60,67),
 'c':(36,43,52,55,60,62,67), 'e':(40,47,52,55,58,62,67),
 'm':(41,45,50,53,57,62,69), 'l':(34,46,53,58,62,64,69)
}
progression='dsbd'+'dddd'+'dbfcgsad'+'dbmgsagd'+'bfcdgbsa'+'dbfcgmba'+'bdgscmbs'+'dbfgmbsa'+'dgmbgasa'+'dbgmbeas'+'dd'
assert len(progression)==74
# Intensity, register and pulse follow the progression of flooding.
for i,name in enumerate(progression):
    at=i*4
    c=chords[name]
    intensity=np.interp(at,[0,12,16,30,42,65,78,90,109,123,138,158,174,198,207,224,238,254,272,287,295],
                           [.29,.4,.08,.23,.49,.29,.55,.72,.27,.61,.27,.71,.33,.62,.09,.73,.61,.89,.71,1,.77])
    for j in [0,1,2,3,4,6]:
        if j>1 and (intensity<.32 or 16<=at<32):continue
        if j==6 and intensity<.6:continue
        sustained(at+rng.uniform(.0,.18),c[j],4,intensity*[.19,.115,.093,.073,.092,.068,.07][j],[-.13,.21,-.45,.53,-.33,0,.28][j])
    if 16<=at<32 or 196<=at<212:continue
    piano(at,c[0],.092+intensity*.073)
    if 34<=at<68 or 96<=at<136 or 148<=at<196 or 212<=at<280:
        pattern=[1,3,4,2,3,4,5] if i%2==0 else [2,1,3,5,4,2,3]
        for k,j in enumerate(pattern):
            if k%2==0 and intensity<.56:continue
            piano(at+.5*(k+1)+rng.uniform(-.014,.02),c[j],(.042 if k%2==0 else .062)*(.72+intensity*.72))
    if at>=216 and at<289:
        for k in range(4):
            t=time(.91)
            z=string(c[1],0)[:len(t)]*np.interp(t,[0,.16,.39,.91],[0,1,.43,0])
            add(at+k,z,(.089 if k%2==0 else .052)*intensity,-.28,.47)
        if at>=244:impact(at,.14)
    if i in (0,8,14,20,28,36,40,46,54,62,70):strike(at+.05,hz(c[4]+12),.033)
# Melody. Dots leave room for the sound of water and machinery.
for bar,phrase in [
 (0,'62 .. 69 64 ... 65 . 62 .....'),
 (8,'... 69 74 .. 76 77 . 72 .. 67 . 64'),
 (12,'67 . 69 . 74 .. 76 73 . 69 . 62 ...'),
 (16,'.... 65 . 69 . 74 . 69 . 67 . 65 .'),
 (20,'64 ... 61 . 64 . 67 .. 65 62 ...'),
 (24,'.. 65 69 72 ... 76 . 72 67 69 ...'),
 (28,'67 . 70 . 74 .. 77 76 . 74 . 73 . 69 .'),
 (32,'62 ... 65 .. 69 72 . 69 . 67 ...'),
 (36,'... 62 65 . 69 . 70 . 69 . 64 . 61 .'),
 (40,'74 .. 69 65 . 62 . 58 ... 57 ...'),
 (44,'60 . 64 . 65 . 69 . 70 . 74 . 76 ...'),
 (52,'.... .... 69 . 72 . 74 . 70 .'),
 (56,'69 .. 65 62 . 65 . 69 . 67 . 64 ...'),
 (60,'74 . 76 . 79 .. 77 74 . 69 . 70 . 74 .'),
 (64,'79 .. 77 76 . 73 . 74 . 69 . 64 ...'),
 (68,'62 .. 69 70 . 74 . 76 ... 73 . 69 .'),
 (72,'62 ... 69 ...')]:
    seq=phrase.replace('.', ' . ').split()
    for beat,token in enumerate(seq):
        if token=='.':continue
        at=bar*4+beat
        piano(at,int(token),.184 if beat%4==0 else .132)
        if 216<=at<286 and beat%2==0:sustained(at,int(token),2.1,.072,.32)
print('Orchestra complete',flush=True)
# Hull strain, door gear and a low, distant impact.
for at,g in [(1,.18),(14.8,.23),(22.37,.37),(31,.19),(72.3,.14),(93.1,.38),(145,.15),(196,.2),(205,.25),(220,.23),(258,.19),(269,.3),(280,.29),(295.88,.32)]:
    impact(at,g)
for at,d,g in [(3,10,.06),(17,5.4,.042),(86,9,.043),(133,8,.065),(161,7,.042),(186,14,.059),(217,10,.063),(248,12,.072),(271,13,.061),(286,10,.105)]:
    t=time(d)
    phase=np.cumsum(2*np.pi*(rng.uniform(44,71)+3*np.sin(3*t)+.7*np.sin(11*t)+8*t/d)/sr)
    z=sum(np.sin(phase*h)*w for h,w in [(1,.7),(2.03,.4),(3.58,.18),(5.5,.12),(8.22,.08)])
    add(at,(z+.48*noise(t,48,120))*np.sin(np.pi*t/d)**1.4,g,rng.uniform(-.6,.6),.58)
for i in range(24):
    strike(16+i*.265,76+2*np.sin(i),.033,16)
strike(22.37,101,.19,2.35)
strike(22.46,197,.071,3)
# The coal door lets go just over a second into the bunker shot.
strike(93.08,84,.18,2.8)
strike(93.23,151,.095,3.7)
for i in range(6):impact(108.1+.92*i,.072)
# Short entrained bubbles pass the camera just after each immersion.
for at in (57.6,205.8):
    for j in range(55):
        t=time(.074)
        f=rng.uniform(190,1270)
        pulse=np.sin(2*np.pi*f*t*(1+1.1*t))*np.exp(-t*72)*(1-np.exp(-t*680))
        add(at+rng.uniform(-.12,1.29),pulse,.058,rng.uniform(-.92,.92),.22)

# Breaking water, currents through openings, steam. Each field has its own stereo envelope.
for at,end,g,lo,hi in [
 (0,16,.03,63,594),(16,23,.022,360,2450),(24,34,.042,124,3300),(34,47,.033,65,720),
 (47.7,57.9,.049,125,2200),(57.2,60,.066,45,175),(71.5,84,.065,130,2400),(84,92,.032,120,890),
 (85,91,.019,1200,5000),(92.95,100,.094,120,1650),(93,99.7,.04,710,3800),
 (101.35,107,.045,160,2250),(107,115,.046,75,790),(115,123,.032,71,775),
 (125,134,.046,88,1940),(136,148,.054,155,1430),
 (148,160,.03,60,680),(160,168,.062,114,2100),(168,182,.049,135,1840),(182,196,.049,95,1070),(196,205,.06,139,2260),
 (205.6,207.4,.076,51,173),(207,220,.036,72,834),(220,234,.051,87,1200),(234,245,.055,135,960),
 (245,256,.047,63,730),(256,262,.056,102,1740),(262,270,.072,110,2180),(269,280,.059,74,912),(280,296,.069,50,720)]:
    t=time(end-at)
    for pan in (-.79,.79):
        env=np.minimum(np.minimum(t*1.6,(end-at-t)*1.9),1)
        env*=.68+.22*np.sin(1.74*t+pan)+.115*np.sin(4.51*t+pan*2)
        add(at,(noise(t,lo,hi)+.28*noise(t,hi,hi*1.6))*env,g,pan,.23)
for j in range(2):
    t=time(5.2)
    ir=(noise(t,180,5200)*np.exp(-1.93*t)+noise(t,105,1800)*np.exp(-1.38*t))*(t>.056)
    ir/=np.linalg.norm(ir)
    mix[j]+=oaconvolve(send[j]*.91+send[1-j]*.36,ir.astype('f'))[:mix.shape[1]]
    mix[j]=sosfilt(butter(2,28,btype='highpass',fs=sr,output='sos'),mix[j])
    mix[j,:sr]*=time(1)
    mix[j,296*sr:]*=np.exp(-time(4)*2.4)
mix=np.tanh(1.65*mix)
mix*=.88/np.max(np.abs(mix))
sf.write(dest/'Nocturne.wav',resample_poly(mix,2,1,axis=1).T,sr*2,subtype='PCM_24')
