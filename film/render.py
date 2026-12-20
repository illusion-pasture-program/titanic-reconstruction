"""Offline shot camera. Run from the project root with the Vite server up."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,base64,time,subprocess,os
from contextlib import contextmanager
dest=Path('dist/negative')
dest.mkdir(parents=True,exist_ok=True)
base=os.environ.get('TITANIC_URL','http://localhost:5220/')
@contextmanager
def stage(w,h):
 with sync_playwright() as p:
  b=p.chromium.launch(channel='msedge',args=['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--disable-gpu-watchdog'])
  t=b.new_page(viewport={'width':w,'height':h})
  t.set_default_timeout(90000)
  t.on('console',lambda m:print(m.text[:512],flush=True) if m.type=='error' else None)
  def fatal(e): print(str(e),flush=True)
  t.on('pageerror',fatal)
  t.route('**/offline.html',lambda route:route.fulfill(content_type='text/html',body='<style>body{margin:0}canvas{width:100vw;height:100vh}</style><canvas id="screen"></canvas><script type="module" src="/film/camera.js"></script>'))
  t.goto(base+'offline.html',wait_until='domcontentloaded')
  t.wait_for_function('()=>window.ready')
  print('Studio ready',flush=True)
  yield t
  b.close()

def frame(t,s,u,seconds):
 raw=t.evaluate('([s,u,clock])=>window.take(s,u,clock)',[s,u,seconds])
 return base64.b64decode(raw)

def bench():
 with stage(1920,864) as t:
  print(json.dumps(t.evaluate("()=>window.info()")),flush=True)
  s=dict(key='sun',a=[315,-100,13,190,0,27,40],b=[314,-99,13.2,189,0,27,40],light=1)
  for j in range(2):
   start=time.time()
   for i in range(12):
    f=frame(t,s,i/12,2+i/24)
   print('time per frame',(time.time()-start)/12,flush=True)
   (dest/'first.jpg').write_bytes(f)
if __name__=='__main__' and sys.argv[1]=='bench':bench()

from sequence import shots
if __name__=='__main__' and sys.argv[1]=='scout':
 with stage(640,360) as t:
  for k in sys.argv[2:] or shots:
   for j in range(3):
    (dest/(k+str(j)+'.jpg')).write_bytes(frame(t,shots[k],j/2,5+j))
   print(k,flush=True)
if __name__=='__main__' and sys.argv[1]=='shoot':
 with stage(2560,1440) as t:
  for k in sys.argv[2:] or shots:
   s=shots[k]
   n=int(24*s['seconds'])
   target=dest/(k+'.mp4')
   start=time.time()
   cmd=['ffmpeg','-hide_banner','-loglevel','error','-f','image2pipe','-vcodec','mjpeg','-framerate','24','-i','-','-vf','scale=1920:1080:flags=lanczos:out_color_matrix=bt709:in_range=pc:out_range=tv,format=yuv420p','-c:v','libx264','-crf','13','-preset','veryfast','-colorspace','bt709','-y',str(target)]
   ff=subprocess.Popen(cmd,stdin=subprocess.PIPE)
   for j in range(n):
    u=j/(n-1)
    u=(u*.65+.35*u*u*(3-2*u)) if k!='assemble' else u*u*(3-2*u)
    ff.stdin.write(frame(t,s,u,7+j/24))
   ff.stdin.close()
   assert ff.wait()==0
   print(k,n,round(time.time()-start,2),flush=True)
