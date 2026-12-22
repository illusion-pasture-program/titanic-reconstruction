import {soundField} from '../ship/acoustics.js';
import {signalAt} from '../ship/evacuation.js';
import {ramp,unit} from '../ship/services.js';
import {SHIP} from '../ship/shipDef.js';
import {bellTimes,orders} from '../ship/manoeuvre.js';
import {contactAudio} from './companySound.js';

// A roof above a promenade or an open flight keeps rain off, but
// doesn't silence the sea. The listener's deck switches mid-flight.
export function seaExposure(p,cell,outside=false){
  if(outside||cell?.weather||cell?.waterway)return 1;
  if(p?.kind==='step'||p?.kind==='landing'){
    if(/^(bridge-|amid-|well-|forecastle|poop)/.test(p.id))return .76;
  }
  if(['A','B','boat'].includes(p?.d)&&Math.abs(p.y)>8&&
      (cell?.name==='Open floor'||/^bridge-/.test(cell?.name)))return .72;
  return 0;
}

// All voices share one noise buffer. Start only on a user gesture.
// The control graph follows the simulation, while carrier oscillations
// stay in real seconds at all playback speeds.
export function flowSound(map,run,camera,leaves){
  let ctx,bus,enabled=false,last=-1;
  const voices=[];
  let previous,revision,contacts;
  // Short inharmonic bronze partials with independent decay. Strike the
  // gong only on forward crossings, never when scrubbing past a cue.
  function strike(hz,volume,bias,delay){
    const onset=ctx.currentTime+delay,pan=ctx.createStereoPanner();
    pan.pan.value=Math.min(1,Math.max(-1,bias));pan.connect(bus);
    for(const [ratio,gain,life] of [[1,.47,2.2],[2.03,.31,1.45],[2.67,.18,1.1],[4.1,.16,.63],[6.14,.07,.22]]){
      const osc=ctx.createOscillator(),amp=ctx.createGain();
      osc.frequency.value=hz*ratio;
      amp.gain.setValueAtTime(0,onset);
      amp.gain.linearRampToValueAtTime(volume*gain,onset+.003);
      amp.gain.exponentialRampToValueAtTime(.00001,onset+life);
      osc.connect(amp).connect(pan);osc.start(onset);osc.stop(onset+life);
    }
  }
  function start(){
    ctx=new AudioContext();
    const sample=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate),data=sample.getChannelData(0);
    let seed=3811,brown=0;
    for(let i=0;i<data.length;i++){
      seed=Math.imul(seed,1664525)+1013904223>>>0;
      const white=seed/2147483648-1;
      brown=.984*brown+.043*white;data[i]=brown+.36*white;
    }
    bus=ctx.createGain();bus.gain.value=0;bus.connect(ctx.destination);
    contacts=contactAudio(ctx,bus);
    for(const type of ['lowpass','lowpass','bandpass','bandpass','sine','triangle','bandpass','lowpass']){
      const tone=type==='triangle'||type==='sine';
      const source=tone?ctx.createOscillator():ctx.createBufferSource();
      const gain=ctx.createGain(),pan=ctx.createStereoPanner();
      gain.gain.value=0;
      let pitch;
      if(tone){
        source.type=type;pitch=source.frequency;source.connect(gain);source.start();
      }else{
        const filter=ctx.createBiquadFilter();
        filter.type=type;filter.Q.value=type==='lowpass'?.74:1.6;
        pitch=filter.frequency;
        source.buffer=sample;source.loop=true;
        source.connect(filter).connect(gain);source.start(0,.613*voices.length);
      }
      gain.connect(pan).connect(bus);
      voices.push({source,set(volume,hz,bias=0,delay=.09){
        const now=ctx.currentTime;
        gain.gain.setTargetAtTime(volume,now,delay);
        pitch.setTargetAtTime(hz,now,.053);
        pan.pan.setTargetAtTime(Math.min(1,Math.max(-1,bias)),now,.09);
      }});
    }
  }
  function toggle(){
    enabled=!enabled;
    if(enabled){if(!ctx)start();ctx.resume();last=-1;previous=null;}
    else bus.gain.setTargetAtTime(0,ctx.currentTime,.036);
    return enabled;
  }
  function update(playing,under,pose,p,here,outside=false,jump=0,events){
    if(!enabled)return;
    // Contacts are single-frame events. Consume before throttling the
    // continuous sound field so the cadence doesn't depend on frame rate.
    if(events?.length&&playing&&!under&&!outside){
      contacts(events,p,camera.matrixWorld.elements);
      events.length=0;
    }
    const now=ctx.currentTime;
    if(now-last<.055)return;
    last=now;
    bus.gain.setTargetAtTime(playing?.83:0,now,.055);
    const from=revision===jump?previous:null;
    previous=pose.time;revision=jump;
    if(!playing)return;
    const right=camera.matrixWorld.elements,t=pose.time;
    const s=pose.systems;
    const field=soundField(map,run,pose,outside?null:here,p,right,leaves,under);
    const x=outside?camera.position.x:p.x;
    const z=outside?camera.position.y:p.z;
    if(run.historical&&!under&&from!=null&&from<t){
      const across=outside?camera.position.z:-p.y;
      const bellDistance=Math.hypot(224-x,across,36-z);
      const level=outside||p.id==='lookout'?1:p.d==='boat'?.86:seaExposure(p,here,false)?.47:.09;
      const pan=((224-x)*right[0]-across*right[2])/Math.max(4,bellDistance);
      let count=0;
      for(const time of bellTimes)if(from<time&&time<=t)
        strike(488,.3*level/(1+bellDistance/80),pan,.115*count++);
      for(const [time] of orders.slice(1))if(from<time&&time<=t){
        const room=Math.min(Math.hypot(201-x,29-z),Math.hypot(100-x,9-z));
        strike(815,.16/(1+room/9),0,0);
      }
    }
    const steel=outside?.08:1,open=outside?1:ramp((z-16)/10);
    const stress=unit(Math.abs(pose.stress(x).mpa)/75);
    const groan=ramp((Math.sin(t*.83+x*.15)+.71*Math.sin(t*1.781-x*.07)-.68)/1.03);
    const impact=run.historical&&t>=0?(Math.exp(-t/2.1)+.54*ramp(t*6)*ramp((7-t)/2)*
      (.76+.19*Math.sin(t*18)+.12*Math.sin(t*53)))*ramp((x+60)/245):0;
    const door=Math.exp(-Math.abs(t-27.5)*4);
    const sea=seaExposure(p,here,outside)*unit(58/(18+Math.abs(z-SHIP.draft)));
    const fan=field.fan;
    const launch=run.historical?signalAt(t-.32):null;
    const boom=launch&&launch.age>3.5?Math.exp(-launch.fall*3.5):0;
    const knocks=impact+.3*door+.24*groan*stress;
    const hum=under?.18:1;
    voices[0].set(Math.min(.33,.255*field.air+.08*sea)*hum,under?245:Math.min(6100,880+field.air*2180),field.airPan);
    voices[1].set(Math.min(.31,.15*field.water+(under?.16:.052*sea)),under?480:191,field.waterPan);
    voices[2].set(hum*Math.min(.21,.075*field.steam),2640+405*Math.sin(now*.74),field.plantPan);
    voices[3].set(fan*.084*hum,245+184*fan);
    voices[4].set(steel*(.007*s.bus+.016*fan+.027*unit(field.pump))*(.8+.2*Math.sin(now*8)),44+16*fan,field.plantPan);
    voices[5].set(steel*stress*groan*.037,83+18*groan+6*Math.sin(now*4.8),Math.sin(x*.21)*.42);
    voices[6].set(steel*Math.min(.37,knocks+.09*field.hull),102+39*groan,field.plantPan,.028);
    voices[7].set(.42*boom*(.18+.82*open)+.29*impact*(outside?.65:steel),under?120:260+open*530,0,.016);
  }
  return {toggle,update,dispose(){if(ctx){for(const v of voices)v.source.stop();ctx.close();}}};
}
