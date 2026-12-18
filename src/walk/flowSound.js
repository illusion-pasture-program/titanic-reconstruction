import {clearFraction} from '../ship/floodDoors.js';

// Propagate the wash along open paths. Closed steel removes that route.
// One filtered noise source, no downloads. Start only on a user action.
export function flowSound(map,run,camera){
  let ctx,gain,filter,pan,noise,enabled=false,last=-1;
  function toggle(){
    enabled=!enabled;
    if(enabled&&!ctx){
      ctx=new AudioContext();
      const sample=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate),data=sample.getChannelData(0);
      let brown=0;
      for(let i=0;i<data.length;i++){
        const white=Math.random()*2-1;
        brown=.98*brown+.055*white;
        data[i]=brown+.27*white;
      }
      noise=ctx.createBufferSource();noise.buffer=sample;noise.loop=true;
      filter=ctx.createBiquadFilter();filter.type='lowpass';
      pan=ctx.createStereoPanner();gain=ctx.createGain();gain.gain.value=0;
      noise.connect(filter).connect(pan).connect(gain).connect(ctx.destination);noise.start();
    }
    if(enabled)ctx.resume();else gain.gain.setTargetAtTime(0,ctx.currentTime,.045);
    return enabled;
  }
  function update(playing,under,pose,p,here){
    if(!enabled)return;
    const now=ctx.currentTime;
    if(now-last<.085)return;
    last=now;
    let power=0,bias=0;
    if(playing&&here){
      const right=camera.matrixWorld.elements;
      const visited=new Set([here.i]),seen=new Set(),todo=[[here,1,0]];
      for(const [c,through,n] of todo)for(const e of c.edges){
        if(seen.has(e.i))continue;
        seen.add(e.i);
        const opening=e.gate?clearFraction(e.gate,pose.time):1;
        if(!opening||!e.h||e.burst&&pose.time<run.burst[e.i])continue;
        const dist=Math.hypot(p.x-e.x,p.y-e.y,p.z-e.sill);
        const q=Math.abs(pose.discharge(e.i)),free=e.kind==='floor'?.18:1;
        const weight=free*through*opening*Math.min(1.5,Math.sqrt(q*9))/(1+.14*dist*dist);
        power+=weight;bias+=weight*((e.x-p.x)*right[0]-(e.y-p.y)*right[2])/(dist+1);
        const i=c.i===e.a?e.b:e.a;
        if(n<5&&i>=0&&!visited.has(i)&&dist<14){
          visited.add(i);todo.push([map.cells[i],through*opening*(free===1?.63:.91),n+1]);
        }
      }
    }
    const volume=playing?Math.min(.29,.24*power+(under?.095:0)):0;
    gain.gain.setTargetAtTime(volume,now,.12);
    filter.frequency.setTargetAtTime(under?235:Math.min(5700,680+power*2120),now,.15);
    pan.pan.setTargetAtTime(bias/(power+.05),now,.14);
  }
  return {toggle,update,dispose(){if(ctx){noise.stop();ctx.close();}}};
}
