// Short, deterministic, non-verbal cues from the same clocks as the
// animation. Don't replay missed contacts after a camera cut or seek.
export function seatCue(slot,from,to){
  if(!(to>from&&to-from<.3))return;
  const {person,game,prop}=slot;
  if(prop==='cards'){
    const at=4.78+6.2*game.i-game.start;
    if(Math.floor((to-at)/24.8)>Math.floor((from-at)/24.8))return 'card';
  }else if(prop==='book'){
    const {cadence,beat}=person.traits;
    const at=beat+person.id*1.47-4.89;
    if(Math.floor((to*cadence+at)/18.6)>Math.floor((from*cadence+at)/18.6))return 'paper';
  }
}

// A short chest-height probe is used only for nearby cues. A shoe in the
// next cabin shouldn't sound as close as one on the same promenade.
export function partition(nav,eye,q){
  if(!nav?.blocked)return false;
  const dx=q.x-eye.x,dy=q.y-eye.y;
  const n=Math.ceil(Math.hypot(dx,dy)/.125);
  for(let i=1;i<n;i++){
    const u=i/n;
    if(nav.blocked(eye.x+dx*u,eye.y+dy*u,eye.z-.38+u*(q.z+1.43-eye.z),0,.068,.21))return true;
  }
  return false;
}

const duration={wood:.225,soft:.165,card:.146,paper:.78,china:.345};

// Pre-synthesise the heel, follow-through and small impacts only once
// per audio context. Variation is per walker, independent of frame rate.
export function sampleCue(kind,rate){
  const data=new Float32Array(Math.ceil(rate*duration[kind]));
  let seed=57832,prev=0,slow=0;
  const tone=(hz,t)=>Math.sin(2*Math.PI*hz*t);
  for(let i=0;i<data.length;i++){
    const t=i/rate;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const noise=seed/2147483648-1;
    slow+=Math.min(.8,4400/rate)*(noise-slow);
    const air=noise-prev;
    prev=noise;
    let value;
    if(kind==='paper'){
      const flutter=.27+.13*tone(8,t)+.09*tone(13,t)+.08*tone(22,t);
      value=(.18*air+.22*noise)*flutter*Math.sin(Math.PI*t/.78)**1.3;
    }else if(kind==='card'){
      value=.42*noise*Math.exp(-85*t)+.19*air*Math.exp(-46*Math.abs(t-.074));
    }else if(kind==='china'){
      value=(.47*tone(1860,t)+.19*tone(2630,t)+.11*tone(3917,t))*Math.exp(-19*t);
    }else{
      const toe=Math.max(0,t-.082);
      value=.67*slow*Math.exp(-28*t)+.29*tone(kind==='wood'?133:91,t)*Math.exp(-47*t);
      if(kind==='wood')value+=.19*tone(307,t)*Math.exp(-93*t)+.29*noise*Math.exp(-122*t);
      if(toe>0)value+=.22*slow*Math.exp(-53*toe)+.105*noise*Math.exp(-131*toe);
    }
    data[i]=value*Math.min(1,t*1350,(data.length-1-i)/(.005*rate));
  }
  return data;
}

export function contactAudio(ctx,bus){
  const buffers=new Map();
  let last=-Infinity,count=0;
  return function play(events,p,right){
    if(!events?.length)return;
    const now=ctx.currentTime;
    if(now-last>.1){count=0;last=now;}
    for(const e of events){
      if(count>=4)break;
      const dx=e.x-p.x,dy=e.y-p.y,d=Math.hypot(dx,dy);
      if(p.d!==e.d||d>5.8)continue;
      let buffer=buffers.get(e.kind);
      if(!buffer){
        const samples=sampleCue(e.kind,ctx.sampleRate);
        buffer=ctx.createBuffer(1,samples.length,ctx.sampleRate);
        buffer.getChannelData(0).set(samples);
        buffers.set(e.kind,buffer);
      }
      const s=ctx.createBufferSource(),g=ctx.createGain(),pan=ctx.createStereoPanner();
      s.buffer=buffer;s.playbackRate.value=.91+((e.seed*17)%23)*.008;
      const volume={wood:.118,soft:.094,card:.084,paper:.073,china:.033}[e.kind];
      g.gain.value=volume*e.power/(1+.32*d*d);
      pan.pan.value=Math.min(.92,Math.max(-.92,(dx*right[0]-dy*right[2])/Math.max(.86,d)));
      s.connect(g).connect(pan).connect(bus);
      s.onended=()=>{s.disconnect();g.disconnect();pan.disconnect();};
      s.start(now+(e.kind==='china'?.05:0));count++;
    }
  };
}
