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

// A cross-passage can split the two parallel rows of cabin fronts.
// Bridge that gap only across clear, supported flooring on the same
// axis, with identical borders. Keep the lamp spacing independent.
export function runnerJoins(plan,nav){
  const runs=plan.alleyFinishes.filter(t=>t.luxury);
  const joins=[];
  for(const a of runs){
    const b=runs.find(t=>t.xAxis===a.xAxis&&t.k===a.k&&t.w===a.w&&t.start>a.end&&t.start-a.end<=2.05);
    if(!b)continue;
    const ring=rectangle(bounds([a.at(a.end,-a.w/2),a.at(b.start,a.w/2)]));
    let clear=true;
    for(let i=0;i<=20&&clear;i++)for(const side of [-.49,0,.49]){
      const [x,y]=a.at(a.end+i*(b.start-a.end)/20,side*a.w);
      const p=nav.at(x,y,a.d);
      if(!p||nav.blocked(x,y,p.z,.08,.048)){clear=false;break;}
    }
    if(clear&&!runs.some(t=>t.xAxis!==a.xAxis&&t.a<ring[2][0]&&t.b>ring[0][0]&&t.lo<ring[2][1]&&t.hi>ring[0][1]))
      joins.push({a,b});
  }
  return joins;
}

export function passageTrim(b,up,m,plan,floor,lamps,covering){
  for(const {a,b:next} of plan.runnerJoins??[]){
    const rect=bounds([a.at(a.end,-a.w/2),a.at(next.start,a.w/2)]);
    for(const p of covering(floor,{...rect,ring:rectangle(rect)}))
      b.face('runner',p.map(([x,y,z])=>[x,y,z+.007]),1,p.map(v=>[
        v[a.xAxis?0:1],(v[a.xAxis?1:0]-a.k)/a.w+.5]));
  }
  for(const r of plan.alleyFinishes??[]){
    const {xAxis,start,end,at,w,luxury}=r;
    const a=at(start,-w/2),c=at(end,w/2);
    const rect=bounds([a,c]);
    if(luxury){
      for(const p of covering(floor,{...rect,ring:rectangle(rect)})){
        b.face('runner',p.map(([x,y,z])=>[x,y,z+.007]),1,p.map(v=>[
          v[xAxis?0:1],(v[xAxis?1:0]-r.k)/w+.5]));
      }
    }else{
      for(const p of covering(floor,r)){
        b.face('lino',p.map(([x,y,z])=>[x,y,z+.005]),.82);
      }
    }
    for(const t of r.lamps){
      const {x,y,z}=t;
      if(luxury){
        const p=at(xAxis?x:y,-r.width/2),q=at(xAxis?x:y,r.width/2);
        for(const [k,h,d] of [['cream',.05,.178],['oak',.022,.074]]){
          up.beam(k,[...p,z+.302-h/2],[...q,z+.302-h/2],d,h);
        }
      }
      // Seat the plate against the beam soffit or the deck underside.
      lamps.push({...t,fixture:luxury?'gallery':'globe',mount:z+(luxury?.254:.307)});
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
