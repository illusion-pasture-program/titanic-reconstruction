from pathlib import Path
import base64,time,json
FPS=24

def track_pose(stops,t):
    # Cubic interpolation with a flat tangent at each change of direction.
    def tangent(i,j):
        if i==0 or i==len(stops)-1:return 0
        a,b,c=stops[i-1:i+2]
        u=(b[1][j]-a[1][j])/(b[0]-a[0])
        v=(c[1][j]-b[1][j])/(c[0]-b[0])
        return 2*u*v/(u+v) if u*v>0 else 0
    for i,((start,a),(end,b)) in enumerate(zip(stops,stops[1:])):
        if t>end:continue
        dt=end-start
        u=(t-start)/dt
        return [x+(y-x)*u*u*(3-2*u)+dt*u*(1-u)*((1-u)*tangent(i,j)-u*tangent(i+1,j))
                for j,(x,y) in enumerate(zip(a,b))]
    return stops[-1][1]

def sequence(refs):
    shots=[]
    def shot(key,until,end,a,b,d=None,title='',track=False,floor=None):
        prev=shots[-1] if shots else None
        at=prev['at']+prev['count'] if prev else 0
        shots.append(dict(key=key,at=at,count=until*FPS-at,start=prev['end'] if prev else 0,end=end,
                          a=a,b=b,d=d,title=title,track=track,floor=floor))
    def watch(key,until,end,loc,eye,tilt,title):
        r=refs[loc]
        x,y,z,h=map(r.get,['x','y','z','heading'])
        shot(key,until,end,[x,y,z+eye,h-.065,tilt,65],[x,y,z+eye+.12,h+.045,tilt+.083,56],r['d'],title,floor=z)
    shot('atlantic',16,10,[249,-266,24,151,0,29,36],[182,-264,16,137,0,28,36])
    watch('gate',24,32,'gate-E',1.32,-.16,'Watertight door  E')
    shot('fire',34,240,[187,-3,3.8,1.44,-.19,67],[187,-2.4,3.45,1.66,-.3,59],'tankTop','Boiler room No. 6')
    shot('stem',47,570,[315,-79,15,217,0,24,36],[285,-49,12.7,231,0,21,39])
    shot('sill',52,614,[216.83,-6.02,11.49,-1.55,-.51,74],[216.83,-6.52,11.58,-1.55,-.61,72],'G','G deck')
    shot('berth',60,840,[216.78,-6.93,11.34,-1.52,-.32,70],[216.78,-6.93,11.34,-1.45,.005,65],'G')
    shot('dome',68,1693,[156.85,-.26,26.81,.06,.425,64],[159.19,0,27.39,0,.055,32],'A','Grand Staircase')
    shot('lip',76,1711,[208.52,-5.23,10.98,3.135,-.37,48],[207.98,-5.23,10.82,3.134,-.35,50],'G','Mail room')
    shot('mail',84,1890,[209.15,-5.22,10.92,3.08,-.32,65],[209.15,-5.22,11.54,3.17,-.15,60],'G')
    shot('vent',92,3285,[284,76,62,173,0,31,37],[211,72,55,150,0,32,42])
    shot('bank',100,3310,[179.18,-4.68,3.49,-.35,-.23,58],[179.18,-4.48,3.23,-.43,-.23,64],'tankTop','No. 5   /   Coal bunker')
    shot('trimmers',107,4075,[234.45,3.05,16.87,0,-.34,66],[234.82,3.05,16.86,.05,-.22,63],'E',"Trimmers' quarters")
    shot('boilers',115,4800,[180.16,-5.61,3.45,2.73,-.24,65],[180.18,-5.42,3.78,3.01,-.09,57],'tankTop','Boiler room No. 5')
    shot('cross',123,5375,[346,-32,15,172,0,29,32],[340,27,15,172,0,29,34])
    shot('waterline',134,5620,[253,14.85,11.39,229,9.43,11.86,42],[238,15.23,10.79,224,9.2,10.92,48])
    # Look along the low side of the hatch boards, then pick up
    # the stream on the passage side of the port watch doorway.
    shot('hatch',138,6055,[235.77,1.35,19.29,2.86,-.22,66],[234.56,1.51,19.20,2.84,-.19,66],'D','No. 1 cargo hatch')
    shot('watch',148,6930,[231.92,3.38,19.53,-.36,-.43,81],[235.87,3.24,20.29,.22,-.16,61],'D',"Firemen's quarters")
    stops=[
        (0,shots[-1]['a']),
        (1.7,[232.01,3.46,19.46,-.25,-.40,80]),
        (3.9,[232.44,3.51,19.43,-.12,-.45,80]),
        (5.5,[233.12,3.49,19.35,.055,-.31,73]),
        (8,[234.71,3.21,19.61,.06,-.23,66]),
        (239/FPS,shots[-1]['b'])]
    shots[-1]['poses']=[track_pose(stops,i/FPS) for i in range(240)]
    shot('quarter',160,7901,[-99,126,25,98,0,25,36],[-42,174,16,110,0,23,37])
    shot('service',168,7972,[198.43,-4.97,18.78,3.13,-.66,64],[198.27,-4.98,18.44,3.13,-.36,58],'D','Forward service stair')
    shot('passage',172,8020,[201.6,-10.1,18.44,1.57,-.27,66],[201.6,-9.15,18.29,1.57,-.11,64],'D','D deck')
    shot('cabin',182,8340,[201.56,-10.62,18.73,.0,-.46,76],[202.59,-10.62,18.85,-.32,-.16,69],'D','Cabin D-7')
    shot('wash',196,8519,[281,48,17,210,0,18,35],[265,37,13,221,0,15,39])
    shot('fore',207,8652,[239.31,6.43,25.28,.81,-.39,65],[238.81,6.02,25.70,.39,-.20,65],'B','Forecastle')
    shot('over',220,8930,[251,-52,62,201,0,14,44],[189,-49,80,179,0,16,46])
    shot('screws',234,9080,[-49,-58,14,9,0,11,38],[-58,-24,13,8,0,13,42],track=True)
    shot('port',245,9192,[225,69,14,161,0,20,36],[203,71,15,151,0,20,37])
    shot('heel',256,9273,[292,11,21,147,0,21,29],[279,-19,16,144,0,22,32])
    shot('bridge',262,9308,[221,-46,19,182,0,17,34],[199,-44,15,172,0,16,37])
    shot('promenade',270,9346,[178.08,10.23,26.84,3.67,-.36,66],[177.45,10.72,26.94,3.18,-.14,62],'A','Port promenade')
    shot('rise',280,9390,[-66,-112,36,43,0,36,42],[-28,-125,29,52,0,39,41])
    shot('night',296,9480,[125,-239,23,100,0,30,34],[103,-249,23,94,0,31,35])
    shot('black',300,9480,[103,-249,23,94,0,31,35],[98,-251,23,94,0,31,35])
    # Slow the camera's passage through the interface and the first spill.
    # Ship time and captions use this same series. No level is keyframed.
    # Give the first spill out of the winding a full second. Preserve
    # the reviewed ship times at 2:15 and 2:16 and ease into the runout.
    hatch=[(.5,5850),(1,5912),(1.75,5993),(2,6009+6/17),(2.65,6031)]
    rates={'berth':[(3.6,759),(5,781),(6.6,801)],'bank':[(5.2,3304)],
           'trimmers':[(1.35,3840)],'hatch':hatch,'watch':[(1.7,6069),(4,6086),(6,6108),(8,6180)],'service':[(4,7930)],'fore':[(1.3,8600),(7.4,8624),(9.5,8644)]}
    for s in shots:
        if s['key'] in rates:
            from numpy import interp
            points=[(0,s['start']),*[(round(a*FPS),b) for a,b in rates[s['key']]],(s['count']-1,s['end'])]
            s['times']=interp(range(s['count']),*zip(*points)).tolist()
    return shots

def work(page,out,job,refs):
    shots=sequence(refs)
    (out/'shots.json').write_text(json.dumps(shots,indent=2))
    print(page.evaluate(Path('film/foundering_camera.js').read_text()))
    for s in shots:
        key=s['key']
        if job[1:] and key not in job[1:]:continue
        start=time.time()
        if job[0] in ['preview','test','ends']:
            for j in ([0,2] if job[0]=='ends' else [1]):
                (out/f'{key}{j}.jpg').write_bytes(base64.b64decode(page.evaluate('a=>still(...a)',[s,int((s['count']-1)*j/2)])))
            print(key,round(time.time()-start,2))
            if job[0]!='test':continue
        n=48 if job[0]=='test' else s['count']
        file=out/('demo.h264' if job[0]=='test' else key+'.h264')
        if job[0]=='resume' and file.exists():continue
        with file.with_suffix('.part').open('wb') as f:
            for i in range(0,n,24):
                f.write(base64.b64decode(page.evaluate('a=>roll(...a)',[s,i,min(n-i,24),i+24>=n])))
                if (i+24)%120==0: print(key,i+24,round(time.time()-start,1))
        file.with_suffix('.part').replace(file)
        print('Recorded',key,n,round(n/(time.time()-start),2),'fps')
