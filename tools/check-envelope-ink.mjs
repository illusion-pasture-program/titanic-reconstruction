// A dark pixel is necessary, not sufficient. Separate profile dashes and
// parallel strokes are checked explicitly below. Keep guide and fit apart.
import {envelopeSources,envelopeChecks} from '../src/review/envelopeChecks.js';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
for(const q of envelopeChecks.filter(q=>['frontage','wings','gallery'].includes(q.id))){
  for(const [id,,,,,a] of q.panels){
    const {path,window:[l,t,w,h]}=envelopeSources[id];
    const img=execFileSync('ffmpeg',['-v','error','-i','evidence/'+path,'-pix_fmt','gray','-f','rawvideo','-'],
      {windowsHide:true,maxBuffer:w*h+1024});
    const pixel=(u,v)=>img[(Math.round(v)-t)*w+Math.round(u)-l];
    let n=0,light=0,parallel=0,lower=0;
    for(let i=1;i<a.trace.length;i++){
      const [x,y]=a.trace[i-1],[u,v]=a.trace[i];
      const steps=Math.ceil(Math.hypot(u-x,v-y));
      for(let j=0;j<steps;j++){
        const U=x+(u-x)*j/steps,V=y+(v-y)*j/steps;
        n++;
        if(pixel(U,V)>158)light++;
        if(q.id==='frontage'){
          const hits=Array.from({length:24},(_,k)=>pixel(U,V+k-17)<150);
          const runs=hits.reduce((s,b,k)=>s+Number(b&&!hits[k-1]),0);
          if(runs===2){
            parallel++;
            if(hits[17]&&hits.slice(0,18).some((b,k)=>k>0&&b&&!hits[k-1]&&hits.slice(0,k).includes(true)))lower++;
          }
        }
      }
    }
    console.log(id,{n,light,parallel,lower});
    assert.ok(light/n<.06,id+' leaves the source ink');
    if(q.id==='frontage')assert.ok(parallel/n>.55&&lower/parallel>.90,id+' needs the cabin face');
    if(id==='gallery1')assert.ok(a.trace.every(([u])=>u>=417),'Stay off the dashed tank run');
  }
}