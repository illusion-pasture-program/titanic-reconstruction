import {dialMinutes,shipTime} from '../ship/sinkingTimeline.js';

// HUD dial after the staircase study in sceneReconstruction/film/staircase.
// Its proportions are in the survey's axle-centred coordinates. Slightly
// heavier hands and type keep the face legible at small screen sizes.
export function staircaseClock(canvas){
  const n=canvas.width=canvas.height=384;
  const base=document.createElement('canvas');
  base.width=base.height=n;
  const g=base.getContext('2d'),ctx=canvas.getContext('2d');
  const centre=c=>c.setTransform(n/40,0,0,n/40,n/2,n/2);
  centre(g);
  function circle(c,r,fill){
    c.fillStyle=fill;c.beginPath();c.arc(0,0,r,0,2*Math.PI);c.fill();
  }
  function gradient(v,...stops){
    stops.forEach((s,i)=>v.addColorStop(i/(stops.length-1),s));
    return v;
  }
  const gold=gradient(g.createConicGradient(.5,0,0),'#af7431','#ffe6a1','#94521a','#deb265','#fff0b0','#9a5b23','#af7431');
  const oak=gradient(g.createLinearGradient(-9,-19,8,19),'#d5a36a','#834221','#4a271c','#9e6534');
  circle(g,19.85,'#321d14');circle(g,19.55,oak);
  circle(g,18.65,'#5c311d');circle(g,18.2,gold);
  circle(g,17.2,'#382318');circle(g,16.6,gold);
  const face=g.createRadialGradient(0,1,9,0,1,17.6);
  face.addColorStop(0,'#fffbed');face.addColorStop(.63,'#f1f0df');face.addColorStop(1,'#99886c');
  circle(g,16.1,face);
  g.fillStyle='#281f19';g.textAlign='center';
  g.font='bold 5.6px "Times New Roman",serif';
  for(const numeral of ['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI']){
    g.fillText(numeral,0,-9.9,5.05);
    g.rotate(Math.PI/6);
  }
  circle(g,6.47,'#875625');circle(g,6.22,gold);
  for(let j=0;j<12;j++){
    g.rotate(Math.PI/6);
    g.strokeStyle='#7f4c21';g.lineWidth=.2;
    g.beginPath();g.moveTo(0,-1.2);g.lineTo(0,-5.8);g.stroke();
    g.beginPath();g.ellipse(0,-4.1,1,1.65,0,0,Math.PI*2);g.stroke();
  }
  return minutes=>{
    ctx.resetTransform();ctx.clearRect(0,0,n,n);ctx.drawImage(base,0,0);
    centre(ctx);
    for(const [angle,r,w] of [[minutes*Math.PI/360,9.5,1.18],[minutes*Math.PI/30,14.45,.64]]){
      ctx.save();ctx.rotate(angle);
      ctx.beginPath();
      for(const [x,y] of [[-.34,1.5],[-.38,-r*.56],[-w,-r*.69],[0,-r],[w,-r*.69],[.38,-r*.56],[.34,1.5]])ctx.lineTo(x,y);
      ctx.closePath();ctx.strokeStyle='#ffedbd';ctx.lineWidth=.26;ctx.stroke();
      ctx.fillStyle='#171817';ctx.fill();ctx.restore();
    }
    circle(ctx,1.1,'#292421');circle(ctx,.48,'#e8be68');
  };
}

// A fixed sheet over a moving plan. Draw the stock, fold shadows and
// printer's rules once so the grain stays still while the player turns.
export function paperMap(canvas,clock,drawPlan){
  const w=canvas.width=864,h=canvas.height=536;
  const ctx=canvas.getContext('2d'),dial=staircaseClock(clock);
  const sheet=document.createElement('canvas');
  sheet.width=w;sheet.height=h;
  const g=sheet.getContext('2d');
  const wash=g.createLinearGradient(0,0,0,h);
  wash.addColorStop(0,'#fff4d5');wash.addColorStop(.52,'#f7ebca');wash.addColorStop(1,'#e7d6b4');
  g.fillStyle=wash;g.fillRect(0,0,w,h);
  for(const x of [w/3,2*w/3]){
    const crease=g.createLinearGradient(x-65,0,x+65,0);
    for(const [u,c] of [[0,'#74421b00'],[.48,'#75472222'],[.5,'#61371343'],[.51,'#fff9cdcc'],[1,'#fffad200']])
      crease.addColorStop(u,c);
    g.fillStyle=crease;g.fillRect(x-65,0,130,h);
  }
  const tint=g.getImageData(0,0,w,h);
  for(let i=0;i<tint.data.length;i+=4){
    const grain=12*(Math.random()-.5);
    for(let j=0;j<3;j++)tint.data[i+j]+=grain;
  }
  g.putImageData(tint,0,0);
  g.strokeStyle='#745233';g.lineWidth=3;g.strokeRect(13,13,w-26,h-26);
  g.lineWidth=1.6;g.strokeRect(21,21,w-42,h-42);g.strokeRect(21,98,w-42,h-119);
  g.fillStyle='#61462e';g.textAlign='center';
  g.font='bold 33px Georgia,serif';
  g.fillText('‹  A F T',110,71);g.fillText('B O W  ›',w-110,71);
  for(const x of [180,599]){
    g.fillRect(x,59,85,2);
    g.save();g.translate(x+42,60);g.rotate(Math.PI/4);g.fillRect(-6,-6,12,12);g.restore();
  }
  let last=-Infinity,prior='',lastTime,lastTrip;
  return (now,p,yaw,seconds,route)=>{
    if(!p||now-last<65)return;
    last=now;
    const minutes=dialMinutes(seconds);
    if(lastTime!==minutes){
      dial(minutes);lastTime=minutes;
      clock.title='Ship time · '+shipTime(seconds).slice(0,5);
    }
    const key=[p.d,p.x.toFixed(2),p.y.toFixed(2),yaw.toFixed(3),route?.time].join('/');
    if(key===prior&&lastTrip===route?.trip)return;
    prior=key;lastTrip=route?.trip;
    ctx.fillStyle='white';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#33251a';ctx.font='bold 48px Georgia,serif';ctx.textAlign='center';
    ctx.fillText(({boat:'BOAT DECK',tankTop:'TANK TOP',orlop:'ORLOP',lowerOrlop:'LOWER ORLOP',lookout:'LOOKOUT'})[p.d]??p.d+' DECK',w/2,76,304);
    ctx.save();
    ctx.beginPath();ctx.rect(23,100,w-46,h-123);ctx.clip();
    ctx.translate(w/2,(h+77)/2);
    ctx.fillStyle='#bacfd3';ctx.fillRect(-w/2,-h/2,w,h);
    ctx.strokeStyle='#688b8c65';ctx.lineWidth=1.7;
    for(let i=-216;i<=216;i+=14){
      ctx.beginPath();ctx.moveTo(-w/2,i);ctx.lineTo(w/2,i);ctx.stroke();
    }
    ctx.save();ctx.scale(21,-21);ctx.translate(-p.x,-p.y);
    ctx.lineJoin='round';ctx.lineCap='round';
    drawPlan(ctx,p,route);
    ctx.restore();
    ctx.rotate(-yaw);
    const glow=ctx.createRadialGradient(0,0,18,0,0,135);
    glow.addColorStop(0,'#ae351764');glow.addColorStop(1,'#b3351400');
    ctx.fillStyle=glow;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,135,-.62,.62);ctx.fill();
    ctx.beginPath();ctx.moveTo(43,0);ctx.lineTo(-31,26);ctx.lineTo(-18,0);ctx.lineTo(-31,-26);ctx.closePath();
    ctx.shadowColor='#38271e';ctx.shadowBlur=6;ctx.strokeStyle='#fffbea';ctx.lineWidth=9;ctx.stroke();
    ctx.fillStyle='#a6291c';ctx.fill();ctx.restore();
    ctx.save();ctx.globalCompositeOperation='multiply';
    ctx.drawImage(sheet,0,0);ctx.restore();
  };
}
