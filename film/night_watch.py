"""Fixed 141 degree true bearing. Run python film/night_watch.py with the film server up."""
import base64
import csv
from pathlib import Path
from math import cos, sin, tan, radians
import subprocess

FPS = 24
COUNT = 317  # 30 seconds of ship time per frame, both endpoints included
out = Path('dist/studio/foundering/night-watch')
delivery = Path('film/delivery/Titanic-Night-Watch.mp4')


def capture(page):
    out.mkdir(parents=True, exist_ok=True)
    page.evaluate(Path('film/foundering_camera.js').read_text())
    angle = radians(243.5-141)
    fixed = [134-225*cos(angle), -225*sin(angle), 29, 134, 0, 29+225*tan(radians(14)), 37]
    shot = dict(key='sky', d=None, start=0, end=9480, at=0, count=COUNT, a=fixed, b=fixed)
    with (out/'fixed.h264').open('wb') as f:
        for i in range(0, COUNT, FPS):
            batch = [shot, i, min(FPS, COUNT-i), i+FPS >= COUNT]
            f.write(base64.b64decode(page.evaluate('a=>roll(...a)', batch)))


def predictions():
    # Independent airless JPL Horizons points at one-minute intervals.
    # Apply the same near-sea-level refraction as the camera.
    with Path('film/jupiter-1912.csv').open() as file:
        table = [(float(r['azimuth']), float(r['altitude'])) for r in csv.DictReader(file)]
    for i in range(COUNT):
        left, right = table[i//2], table[(i+1)//2]
        az, alt = [(a+b)/2 for a, b in zip(left, right)]
        h = radians(alt+1.02/tan(radians(alt+10.3/(alt+5.11)))/60)
        a, aim = radians(az-141), radians(14)
        scale = 540/tan(radians(18.5))/(sin(h)*sin(aim)+cos(h)*cos(a)*cos(aim))
        x = 960+scale*cos(h)*sin(a)
        y = 540-scale*(sin(h)*cos(aim)-cos(h)*cos(a)*sin(aim))
        yield round(x), round(y), alt


def verify():
    # Detect the actual star in decoded frames before adding the pointer.
    import numpy as np
    with subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-i', out/'fixed.h264',
                           '-pix_fmt', 'gray', '-f', 'rawvideo', '-'], stdout=subprocess.PIPE) as p:
        errors = []
        for x, y, _ in predictions():
            frame = np.frombuffer(p.stdout.read(1920*1080), dtype=np.uint8).reshape(1080, 1920)
            roi = frame[y-6:y+6, x-6:x+6].astype(float)
            signal = np.maximum(0, roi-np.median(roi)-30)
            if signal.max() < 80:
                raise ValueError(f'Missing Jupiter at frame {len(errors)}')
            v, u = np.indices(roi.shape)-5.5
            errors.append(float(np.hypot((signal*u).sum(), (signal*v).sum())/signal.sum()))
        assert not p.stdout.read() and p.wait() == 0
    print('Jupiter error (pixels), median and maximum', np.median(errors), max(errors))
    assert max(errors) < 2


def stamp(i):
    s, cs = divmod(i*100//FPS, 100)
    return f'0:00:{s:02}.{cs:02}'


def finish():
    events = [r"""[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
YCbCr Matrix: TV.709
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: Note,Gill Sans MT,30,&H00D9E2EF,&H00000000,&H00201812,&H90060504,0,0,0,0,100,100,3,0,1,1,0,7,0,0,0,1
[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text"""]
    for i, (x, y, alt) in enumerate(predictions()):
        minutes = (1420+i//2) % 1440
        hour, minute = divmod(minutes, 60)
        label = f'{hour%12 or 12}:{minute:02} '+('PM' if hour >= 12 else 'AM')
        def cue(text):
            events.append(f'Dialogue: 0,{stamp(i)},{stamp(i+1)},Note,,0,0,0,,{text}')
        cue(r'{\pos(68,50)\fnGeorgia\fs52\fsp0}'+label)
        cue(r'{\pos(70,123)\fs24\c&H92C1DF&}SHIP TIME')
        cue(r'{\an9\pos(1850,59)\fs28}NORTH ATLANTIC    /    14-15 APRIL 1912')
        cue(r'{\an9\pos(1850,104)\fs24\c&H92C1DF&}FIXED VIEW    141'+chr(176)+' TRUE')
        cue(fr'{{\pos({x+13},{y-54})\bord0\c&HF1D589&\p1}}m 0 40 l 39 0 83 0 83 2 40 2 1 41')
        cue(fr'{{\pos({x+106},{y-71})\fs31\c&HF1D589&}}JUPITER')
    (out/'guide.ass').write_text('\n'.join(events)+'\n', encoding='utf8')
    delivery.parent.mkdir(exist_ok=True)
    def render(*args):
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *args], check=True)
    render('-r', '24', '-i', out/'fixed.h264', '-vf',
           f'settb=1/24,setpts=N,scale=in_range=pc:out_range=tv,ass={out.as_posix()}/guide.ass',
           '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '14', '-preset', 'fast', '-movflags', '+faststart',
           '-metadata', 'comment=Star field adapted from HYG v4.1 by David Nash / Astronexus (https://github.com/astronexus/HYG-Database), CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/). Jupiter guide from NASA/JPL Horizons.', delivery)
    render('-i', delivery, '-vf', r'select=eq(n\,0)+eq(n\,158)+eq(n\,316),scale=1088:612,tile=1x3:padding=4:color=0x292f31',
           '-frames:v', '1', '-q:v', '1', delivery.with_suffix('.jpg'))


if __name__ == '__main__':
    from render import stage
    with stage(1920,1080) as page:
        script = Path('film/native.js').read_text(encoding='utf8')
        script = script.replace(' const engine=view.propulsion.clock', ' window.filmFlow=flow; const engine=view.propulsion.clock')
        page.route('**/film/native.js*',lambda route:route.fulfill(content_type='text/javascript',body=script))
        page.evaluate("async()=> (await import('/film/native.js')).setup(window.production)")
        capture(page)
    verify()
    finish()
