import {sections,readings,wallSection} from '../ship/wallM.js';
const $=id=>document.getElementById(id);
export function wallGuide({c,X,Y,w,h,s,step,panel}){
  const [key,,cx,cy]=panel,path=sections[key][step.id];
  const [a,b,d,e]=path.map(([u,v])=>[X(u),Y(v)]);
  const x=X(cx),y=Y(cy),r=48*s;
  c.save();
  c.beginPath();c.rect(0,0,w,h);c.roundRect(x-r,y-78*s,2*r,156*s,10);
  c.fillStyle='#0e263477';c.fill('evenodd');
  function stroke(points,tone,size,dash=[]){
    c.setLineDash(dash);c.beginPath();
    for(const p of points)c.lineTo(...p);
    c.lineJoin='round';c.lineCap='round';c.strokeStyle=tone;c.lineWidth=size;c.stroke();
  }
  // Show only the crossed continuation as a hypothetical straight wall.
  stroke([[b[0],b[1]+10],[b[0],h]],'#214c5790',2,[5,6]);
  const lead=(u,v)=>u.map((n,j)=>n+.19*(v[j]-n));
  const top=[a,lead(a,b)],corner=[lead(b,a),b,lead(b,d)],other=[lead(d,b),d,lead(d,e)],bottom=[lead(e,d),e];
  for(const part of [top,corner,other,bottom]){
    stroke(part,'#fff9ec',6);stroke(part,'#dc5708',3.6);
  }
  const dir=step.id==='top'?1:-1;
  const text=dir>0?'Right turn':'Left turn';
  const sign=dir>0?-1:1;
  const tx=Math.min(w-56,Math.max(56,x+sign*Math.min(w*.29,145)));
  const ty=Math.min(h-22,Math.max(64,y-42));
  const tip=[x,y-10];
  stroke([[tx,ty],[tx,y-24],tip],'#fff9ec',5);
  stroke([[tx,ty],[tx,y-24],tip],'#db5207',2.5);
  c.fillStyle='#db5207';c.beginPath();c.moveTo(x,y-3);c.lineTo(x-6,y-14);c.lineTo(x+6,y-14);c.fill();
  c.fillStyle='#ffa04d';c.beginPath();c.roundRect(tx-48,ty-14,96,28,5);c.fill();
  c.fillStyle='#301b09';c.font='bold 14px Segoe UI, sans-serif';c.textBaseline='middle';c.textAlign='center';
  c.fillText(text,tx,ty);
  c.restore();
}
export function wallEvidence(step){
  const model=wallSection();
  $('title').textContent=step.title+' · Bulkhead M';
  $('explain').textContent=step.detail;
  const cm=v=>Math.round(v*100)+' cm';
  const rows=readings.flatMap(p=>[[p.name+' · forward of M',cm(p.x-model.x)],
    [p.name+' · '+(step.id==='top'?'upper':'lower')+' ledge above keel',p[step.id==='top'?'high':'low'].toFixed(2)+' m']]);
  rows.push(['Accepted offset from M',cm(model.dx)],['Below the current orlop flat',cm(model.drop)]);
  $('metrics').replaceChildren(...rows.map(([label,v])=>{
    const row=document.createElement('div'),b=document.createElement('b');b.textContent=v;row.append(label,b);return row;
  }));
  $('limit').textContent='Both profiles place the middle face near station 65 m. The G and orlop plans independently put the turbine boundary near the same station. The preview shows a narrow section only. These readings cannot establish the width of the step or move the stair on D.';
  $('evidence').showModal();
}