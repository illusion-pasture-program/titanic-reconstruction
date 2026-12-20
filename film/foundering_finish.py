"""Finish the 24 fps camera negatives. From project root run after foundering.py shoot and foundering_music.py."""
import json,sys,subprocess,shutil
from pathlib import Path
out=Path('dist/studio/foundering')
delivery=Path('film/delivery')
delivery.mkdir(parents=True,exist_ok=True)
name=delivery/'Titanic-0218-Atlantic-Night.mp4'
shots=json.loads((out/'shots.json').read_text())
assert sum(s['count'] for s in shots)==7200 and shots[-1]['end']==9480
events=[r"""[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: Name,Baskerville Old Face,117,&H00DCF0FF,&H00FFFFFF,&H730C0806,&H99080503,0,0,0,0,100,100,25,0,1,0.7,3,5,0,0,0,1
Style: Small,Gill Sans MT,28,&H00A0CDF3,&H00FFFFFF,&H640C0806,&H97080503,0,0,0,0,100,100,6,0,1,0.8,2,5,0,0,0,1
Style: Clock,Georgia,42,&H00DDEFFF,&H00FFFFFF,&H3E0C0806,&H7A080503,0,0,0,0,100,100,1,0,1,1,2,4,0,0,0,1
Style: Caption,Gill Sans MT,28,&H00B1D5F3,&H00FFFFFF,&H430C0806,&H77080503,0,0,0,0,100,100,4,0,1,1,2,4,0,0,0,1
[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text"""]

def stamp(t):
    h,r=divmod(round(t*100),360000)
    m,r=divmod(r,6000)
    return f'{h}:{m:02}:{r//100:02}.{r%100:02}'

def cue(a,b,style,x,y,txt,extra=''):
    events.append(fr'Dialogue: 0,{stamp(a)},{stamp(b)},{style},,0,0,0,,{{\pos({x},{y})\blur1.2{extra}}}{txt}')

cue(1.8,13.8,'Small',963,81,'R M S',r'\fad(1850,1400)')
cue(2.3,14,'Name',972,164,'TITANIC',r'\fad(1900,1550)')
cue(4.1,13.6,'Small',963,250,'NORTH ATLANTIC     /     14–15 APRIL 1912',r'\fad(1400,1550)')
def shiptime(m):
    h,r=divmod(m%1440,60)
    return f'{h%12 or 12}:{r:02}'+r'{\fnGill Sans MT\fs25\fsp2}  '+('AM' if h<12 else 'PM')

# The clock follows the simulation time of each rendered frame including the final blackout.
last=None
for s in shots:
    first=s['at']/24
    key=s['key']
    title=s['title']
    if title:
        cue(first+.26,first+min(6.9,s['count']/24-.3),'Caption',287,980,r'{\p1\bord0\shad0\1a&H32&}m 0 0 l 2 0 2 36 0 36',r'\fad(650,940)')
        cue(first+.26,first+min(6.9,s['count']/24-.3),'Caption',337,983,title.upper(),r'\fad(650,940)')
    for i in range(s['count']):
        seconds=s['times'][i] if 'times' in s else s['start']+(s['end']-s['start'])*i/(s['count']-1)
        minute=1420+int(seconds//60)
        t=first+i/24
        if minute!=last:
            if last!=None:
                cue(begin,t,'Clock',91,980,shiptime(last),r'\fad(1000,0)' if begin==10 else '')
            begin=max(10,t)
            last=minute
cue(begin,300,'Clock',91,980,shiptime(last))

(out/'credits.ass').write_text('\n'.join(events)+'\n',encoding='utf8')
vf=('settb=1/24,setpts=N,scale=in_range=pc:out_range=tv:in_color_matrix=bt709:out_color_matrix=bt709,format=yuv420p,'
    'eq=gamma=1.116:saturation=1.025:contrast=1.029:brightness=0.006,'
    f'ass={out.as_posix()}/credits.ass,fade=in:st=0:d=1.8,fade=out:st=297.25:d=2.65')
def run(*args):
    subprocess.run(['ffmpeg','-y','-hide_banner','-loglevel','error',*args],check=True)
if 'test' in sys.argv:
    for s in shots:
        if s['key'] not in ['atlantic','gate','fire','berth','vent','fore','night','black']:continue
        file=out/(s['key']+'.h264')
        if not file.exists():continue
        idx=269 if s['key']=='atlantic' else s['count']//2
        run('-r','24','-f','h264','-i',file,'-vf',vf.replace('setpts=N',f"setpts=N+{s['at']}")+f",select=eq(n\\,{idx}),scale=960:-2",'-frames:v','1','-q:v','2',out/(s['key']+'grade.jpg'))
    sys.exit(0)
with (out/'reel.h264').open('wb') as roll:
    for s in shots:
        with (out/(s['key']+'.h264')).open('rb') as f:shutil.copyfileobj(f,roll)
run('-r','24','-f','h264','-i',out/'reel.h264','-i',out/'Nocturne.wav','-vf',vf,
    '-c:v','h264_nvenc','-preset','p6','-tune','hq','-cq','16','-b:v','0','-r','24','-g','48',
    '-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
    '-af','volume=-4.1dB','-c:a','aac','-b:a','256k','-movflags','+faststart',
    '-metadata','title=RMS Titanic | 11:40 PM to 2:18 AM','-metadata','comment=Time-compressed simulation. North Atlantic, 14-15 April 1912. Star field adapted from HYG v4.1 by David Nash / Astronexus (https://github.com/astronexus/HYG-Database), CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/).',
    out/'master.mp4')
meta=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',out/'master.mp4']))
v,a=meta['streams']
assert int(v['nb_frames'])==7200 and v['r_frame_rate']=='24/1'
assert float(v['duration'])==300 and abs(float(a['duration'])-300)<.03
shutil.copy2(out/'master.mp4',name)
run('-ss','7','-i',name,'-frames:v','1','-q:v','2',name.with_suffix('.jpg'))
print('Delivered',name,name.stat().st_size)
