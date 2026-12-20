// An optional, synthesised interpretation. Use the actual shaft angles to
// pulse the beds and valve noise. No music or sound recordings are sampled.
import {throwsDeg,rad} from '../ship/engineMotion.js';
export function engineSound(clock,plant){
  let ctx,master,voices,whine,draught,escape,chime,available=false;
  function source(freq,type,out){
    const o=ctx.createOscillator();o.frequency.value=freq;o.type=type;o.connect(out);o.start();return o;
  }
  function channel(out){
    const node=ctx.createGain();node.gain.value=0;node.connect(out);return node;
  }
  function init(){
    ctx=new AudioContext();
    const compressor=ctx.createDynamicsCompressor();compressor.connect(ctx.destination);
    master=channel(compressor);
    const length=ctx.sampleRate*3,buffer=ctx.createBuffer(1,length,ctx.sampleRate);
    const wave=buffer.getChannelData(0);
    for(let j=0;j<length;j++)wave[j]=Math.random()*2-1;
    const noise=(out,freq,type)=>{
      const node=ctx.createBufferSource();node.buffer=buffer;node.loop=true;
      const filter=ctx.createBiquadFilter();filter.frequency.value=freq;filter.type=type;
      node.connect(filter);filter.connect(out);node.start();
    };
    draught=channel(master);escape=channel(master);chime=channel(master);
    noise(draught,218,'lowpass');noise(draught,730,'bandpass');
    noise(escape,1240,'bandpass');
    // Approximate a chord. These pitches are illustrative.
    for(const hz of [126,159,190])source(hz,'triangle',chime);
    voices=clock.wings.map(w=>{
      const pan=ctx.createStereoPanner();pan.pan.value=-w.s*.52;pan.connect(master);
      const bed=channel(pan),hiss=channel(pan),clack=channel(pan);
      noise(bed,141,'lowpass');noise(hiss,940,'bandpass');noise(clack,296,'bandpass');
      const rumble=channel(pan),note=source(45,'sine',rumble);
      return {bed,hiss,clack,note,rumble,w,pan};
    });
    const g=channel(master);whine={gain:g,note:source(230,'sine',g)};
  }
  async function toggle(){
    if(!ctx)init();
    await ctx.resume();available=!available;
    master.gain.setTargetAtTime(available?.38:0,ctx.currentTime,.09);
    return available;
  }
  function update(listener,heading=0,watch,outside=false){
    if(!available)return;
    const at=ctx.currentTime;
    const set=(o,v,t=.035)=>o.gain.setTargetAtTime(v,at,t);
    const play=!clock.paused&&!document.hidden&&(!plant||listener?.d==='tankTop');
    const audible=!clock.paused&&!document.hidden;
    const deck=audible&&(outside||listener?.d==='boat');
    const signal=clock.elapsed-clock.whistle;
    set(chime,deck&&signal>=0&&signal<3.2&&watch?.groups.some(g=>g.fraction>0)?.115:0,.076);
    set(escape,deck?Math.max(clock.relief,watch?.state.lift??0)*.28:0,.14);
    let fire=0;
    if(play&&watch)for(const f of watch.fires){
      const d2=(listener.x-f.x)**2+(listener.y-f.y)**2;
      if(d2<25)fire+=(f.heat*(.047+.165*f.open)+.2*f.quench)/(1+d2);
    }
    set(draught,Math.min(.31,fire),.09);
    const position=bank=>{
      if(!plant||!listener||!play)return {gain:1,pan:0};
      const dx=Math.max(bank.a,Math.min(bank.b,listener.x))-listener.x,dy=bank.y-listener.y;
      const d=Math.hypot(dx,dy,bank.z-listener.z-1.65);
      return {gain:1/(1+(d/8)**2),pan:.81*(dx*Math.sin(heading)-dy*Math.cos(heading))/Math.max(1,d)};
    };
    for(const {bed,hiss,clack,note,rumble,w,pan} of voices){
      const loc=position(plant?.room.banks[w.s===1?0:1]);
      if(plant)pan.pan.setTargetAtTime(loc.pan,at,.104);
      const speed=play?Math.abs(w.rpm)*loc.gain/75:0;
      let beat=0,exhaust=0;
      for(const a of throwsDeg){
        const phase=w.phase-a*rad;
        beat+=Math.pow(Math.cos(phase),70);
        exhaust+=Math.pow(Math.cos(phase-.432*Math.sign(w.rpm)),10);
      }
      set(bed,(.26+.154*beat)*speed);
      set(hiss,(.012+.056*exhaust)*speed);
      set(clack,.193*beat*Math.sqrt(speed),.016);
      set(rumble,(.089+.048*beat)*speed);
      note.frequency.setTargetAtTime(31+28*speed,at,.048);
    }
    set(whine.gain,play?position(plant?.turbine).gain*clock.centre.rpm*.000092:0);
    whine.note.frequency.setTargetAtTime(114+clock.centre.rpm*1.49,at,.064);
  }
  document.addEventListener('visibilitychange',update);
  return {toggle,update,get enabled(){return available;}};
}
