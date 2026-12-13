import {height} from './structure.js';
import {ceilingAt} from './joinery.js';
import {rectangle,bounds} from '../ship/paperRegions.js';

// An illustrative woven floor cloth. One repeat across the width,
// repeating in physical units along the run. Keep the borders continuous.
export function weave(g,n,random){
  const c=n/2;
  g.fillStyle='#673537';g.fillRect(0,0,n,n);
  const bands=[[0,.008,'#392c2c'],[.01,.016,'#bb9b67'],[.033,.063,'#344744'],
    [.098,.008,'#c39c5f'],[.113,.004,'#c39c5f'],[.13,.01,'#492428']];
  for(const s of [-1,1])for(const [d,h,k] of bands){
    g.fillStyle=k;g.fillRect(0,s<0?d*n:n-(d+h)*n,n,h*n);
  }
  function medallion(x,y,w,accent){
    g.save();g.translate(x,y);g.scale(w,w);
    g.fillStyle=accent?'#c19c6d':'#9b6650';g.beginPath();
    for(let j=0;j<16;j++){
      const a=j*Math.PI/8,r=j%2?.48:1;
      g.lineTo(Math.sin(a)*r,Math.cos(a)*r);
    }
    g.closePath();g.fill();
    g.fillStyle=accent?'#673537':'#533330';g.beginPath();g.arc(0,0,.29,0,Math.PI*2);g.fill();
    g.restore();
  }
  for(let i=0;i<12;i++){
    for(const y of [.063,.936])medallion((i+.5)*n/12,y*n,.026*n,true);
  }
  for(let i=0;i<=8;i++)for(let j=-2;j<=2;j++){
    const x=i*n/8,y=c+j*.144*n;
    if((i+j)%2===0){
      g.beginPath();g.strokeStyle='#aa7654';g.lineWidth=1.6;
      for(const [dx,dy] of [[0,-.039],[.033,0],[0,.039],[-.033,0]])g.lineTo(x+dx*n,y+dy*n);
      g.closePath();g.stroke();
      medallion(x,y,.024*n,true);
    }else medallion(x,y,.017*n,false);
  }
  for(let i=0;i<70000;i++){
    g.fillStyle=i%2?'#25191929':'#f7d99a20';g.fillRect(random()*n,random()*n,1.4,1.7);
  }
}

export function passageTrim(b,up,m,plan,floor,lamps,covering,ceilingLamp){
  for(const r of plan.alleyFinishes??[]){
    const {xAxis,start,end,at,w,luxury}=r;
    const a=at(start,-w/2),c=at(end,w/2);
    const rect=bounds([a,c]);
    if(luxury){
      for(const p of covering(floor,{...rect,ring:rectangle(rect)})){
        b.face('runner',p.map(([x,y,z])=>[x,y,z+.007]),1,p.map(v=>[
          v[xAxis?0:1]-start,(v[xAxis?1:0]-r.k)/w+.5]));
      }
    }else{
      for(const p of covering(floor,r)){
        b.face('lino',p.map(([x,y,z])=>[x,y,z+.005]),.82);
      }
    }
    for(const t of r.lamps){
      const {x,y,z}=t;
      ceilingLamp(up,x,y,z+.307);
      if(luxury){
        up.rod('walnut',[x,y,z+.273],[x,y,z+.3],.215,20,.253,.86,true);
        up.rod('brass',[x,y,z+.267],[x,y,z+.275],.198,20,.208,1,true);
        const p=at(xAxis?x:y,-r.width/2),q=at(xAxis?x:y,r.width/2);
        for(const [k,h,d] of [['cream',.05,.178],['oak',.022,.074]]){
          up.beam(k,[...p,z+.302-h/2],[...q,z+.302-h/2],d,h);
        }
      }
      lamps.push(t);
    }
    const seen=new Set();
    for(const fragment of r.segments)for(const side of [fragment.l,fragment.h]){
      const {w:wall,k}=side;
      if(seen.has(wall))continue;
      seen.add(wall);
      const from=Math.max(start,side.a),to=Math.min(end,side.b),l=to-from;
      if(l<.055)continue;
      const sign=side.side;
      const P=(u,z,d=.026)=>{
        const [x,y]=at(u,k-r.k+sign*d);
        return [x,y,z<0?ceilingAt(m,wall.owner,x,y)+z:height(m,r.d,x,y)+z];
      };
      const rail=(key,h,d,breadth,deep,shade=1)=>b.beam(key,P(from,h,d),P(to,h,d),breadth,deep,shade);
      if(ceilingAt(m,wall.owner,...P(from,0).slice(0,2))-P(from,0)[2]>2.317){
        rail('cream',-.079,.037,.078,.127,.95);
        if(luxury)rail('walnut',-.157,.04,.079,.037,.91);
      }
      if(wall.opening)continue;
      rail(luxury?'walnut':'paint',.081,.028,.043,.152,.8);
      rail(luxury?'oak':'paint',.926,.026,.042,.072);
      if(!luxury)continue;
      b.face('white',[P(from,.163,.008),P(to,.163,.008),P(to,.89,.008),P(from,.89,.008)], [.67,.67,.91,.91]);
      rail('white',.175,.027,.041,.036,.86);
      rail('brass',.951,.049,.014,.014);
      const n=Math.ceil(l/.794);
      if(l/n>.32)for(let i=0;i<n;i++){
        const left=from+i*l/n+.063,right=from+(i+1)*l/n-.063;
        for(const x of [left,right])b.beam('cream',P(x,.245),P(x,.803),.027,.025);
        for(const z of [.245,.803])b.beam('cream',P(left,z),P(right,z),.025,.026);
      }
      if(l>.54){
        const start=from+.089,end=to-.089;
        const rod=x=>P(x,1.006,.064);
        b.rod('walnut',rod(start),rod(end),.023,8,.023,1,true);
        const n=Math.ceil((end-start)/1.2);
        for(let j=0;j<=n;j++){
          const u=start+j*(end-start)/n;
          b.rod('brass',P(u,.935,.031),rod(u),.013,7);
          b.rod('brass',rod(u-.012),rod(u+.012),.026,9);
        }
      }
    }
  }
}
