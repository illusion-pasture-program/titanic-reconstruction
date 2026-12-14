import {turned,cushion,oval} from './cabinetry.js';
import {length} from '../ship/partitions.js';

export const furnishedFirst=r=>r.purpose==='first-class stateroom';

// 1911 Shipbuilder Figs. 108 and 109. Tall panels with eased corners,
// smooth enamel and a continuous moulded cornice. Tile once on each
// stile bay. Keep the relief entirely on the inward side of the wall.
export function enamelPanel(g,n,rand){
  g.fillStyle='#fffdf3';g.fillRect(0,0,n,n);
  const sx=n/480,sy=n/2150;
  g.scale(sx,sy);
  const gradient=g.createLinearGradient(0,0,0,2150);
  for(const [at,c] of [[0,'#cec2ae'],[.046,'#f6f0e1'],[.4,'#fffdf4'],[.92,'#fbf8ed'],[1,'#ded2bf']])gradient.addColorStop(at,c);
  g.fillStyle=gradient;g.fillRect(0,0,480,2150);
  for(const [offset,colour,lw,dy] of [[15,'#cbc1ac',4,1],[19,'#fffff9',6,0],[24,'#ebdfcc',5,2],
    [28,'#aa9f8c',5,4],[32,'#fffef5',5,7],[37,'#e1d8c6',3,7]]){
    g.beginPath();
    g.roundRect(offset,offset+dy,480-2*offset,2150-2*offset,Math.max(12,66-offset));
    g.lineWidth=lw;g.strokeStyle=colour;g.stroke();
  }
  g.fillStyle='#b8ad9d';g.fillRect(0,0,2,2150);
  for(let i=0;i<2600;i++){
    g.fillStyle=rand()<.48?'#835a2e0d':'#fffffa17';g.fillRect(rand()*480,rand()*2150,2,3);
  }
}

export function cabinLining(b,w,point){
  const l=length(w.p,w.q),o=w.opening;
  if(l<.03)return;
  const bar=(h,d,a,c,key='white',v=1)=>b.beam(key,point(0,h,d),point(1,h,d),a,c,v);
  const plane=(k,h,z,n=1,off=.024)=>b.face(k,[point(0,h,off),point(1,h,off),point(1,z,off),point(0,z,off)],1,
    [[0,0],[n,0],[n,1],[0,1]]);
  if(o){
    plane('white',o.sill+o.height,-.01);
    if(o.type!=='door'&&o.sill>.05)plane('white',0,o.sill);
  }else if(l>.31)plane('enamel',.109,-.157,Math.max(1,Math.round(l/.48)));
  else plane('white',0,-.01);
  if(!o){
    plane('white',.003,.11);
    plane('white',-.16,-.009);
  }
  bar(-.085,.029,.057,.114,'cream');
  bar(-.145,.046,.045,.037,'white');
  bar(-.17,.042,.018,.011,'white',.84);
  if(o?.type==='door')return;
  bar(.054,.027,.049,.109,'white',.81);
  bar(.113,.036,.036,.022);
  if(!o||o.type!=='window'||o.sill<.65||l<.27)return;
  for(const h of [o.sill,o.sill+o.height])bar(h,.04,.07,.049,'white');
  const head=o.sill+o.height+.059;
  bar(head,.069,.052,.033,'brass');
  // Gathered edge panels. The centre remains open for the view.
  for(const s of [-1,1]){
    const pt=(u,t)=>{
      const flare=.96-.41*Math.sin(Math.PI*t);
      const x=(.012+u*Math.min(.146,l*.183))*flare/l;
      const d=.068+.018*Math.cos(u*6*Math.PI)+.007*t;
      return point(s<0?x:1-x,head-t*(o.height+.084),d);
    };
    for(let i=0;i<12;i++)for(let j=0;j<4;j++){
      const a=i/12,c=(i+1)/12,u=j/4,v=u+.25;
      b.face('linen',[pt(a,u),pt(c,u),pt(c,v),pt(a,v)],.91);
    }
  }
}

export function bedding(b,w,d){
  const width=w-.135,deep=d-.062;
  cushion(b,'linen',0,0,.447,width,deep,.148,.051);
  const end=-width*.5+.025;
  // Puffed pillows have a pinched edge and a slightly depressed crown.
  for(const sign of d>1?[1,-1]:[0]){
    const centre=sign*deep*.235,span=deep*(sign?.217:.431);
    const pt=(u,v,k)=>{
      const fill=Math.pow(Math.max(0,(1-u*u)*(1-v*v)),.48);
      const ridge=Math.sin(19*v+.8*Math.sin(5*u));
      return [end+.215+.206*u,centre+span*v,.639+.023*(1-u)+k*fill*(.073+.023*u*u+.006*ridge)];
    };
    for(const k of [1,-1])for(let i=-6;i<6;i++)for(let j=-8;j<8;j++){
      const a=i/6,c=(i+1)/6,p=j/8,q=(j+1)/8;
      b.face('linen',[pt(a,p,k),pt(c,p,k),pt(c,q,k),pt(a,q,k)]);
    }
  }
  const start=end+.453,last=width*.5;
  // The same edge grid turns over the sides of the mattress.
  const point=(t,j)=>{
    const side=Math.sign(j),s=Math.abs(j),a=Math.min(1,s/10);
    const x=start+(last-start)*t;
    const rolled=s===11?.018:s===12?.083:s===13?.184:0;
    const ripple=.005*Math.sin(t*36+a*2)+.003*Math.sin(j*1.38+t*11);
    const z=.635+.009*Math.cos(t*4.2)-.017*a**6-rolled+ripple;
    return [x,(a*deep*.5+(s===11?.013:s>11?.018:0))*side,z];
  };
  for(let i=0;i<30;i++)for(let j=-13;j<13;j++){
    const a=i/30,c=(i+1)/30;
    b.face(i<4?'linen':'coverlet',[point(a,j),point(c,j),point(c,j+1),point(a,j+1)]);
  }
  cushion(b,'linen',start+.051,0,.634,.156,deep+.012,.037,.017);
  for(const side of [-1,1]){
    const pt=(i,h)=>{
      const q=i*Math.PI/2;
      const f=.011*Math.sin(q)+.003*Math.sin(q*.32);
      return [width*(i/108-.5),side*(deep*.5-.021+f),h+.008*Math.cos(q*.5)];
    };
    for(let i=0;i<108;i++)b.face('damask',[pt(i,.083),pt(i+1,.083),pt(i+1,.473),pt(i,.473)]);
  }
}

export function firstBed(b,w,d){
  const x=w*.5-.051,y=d*.5-.045;
  b.box('dark',0,0,.373,w-.095,d-.072,.079);
  for(const sign of [-1,1]){
    const front=sign*x;
    const rail=(t,z)=>[front,y*t,z];
    const height=t=>(sign<0?.966:.835)-.056*Math.cos(t*Math.PI);
    for(const s of [1,-1]){
      const top=sign<0?1.023:.906;
      turned(b,'walnut',front,y*s,0,[[.001,.026],[.038,.037],[.061,.034],[.069,.025],[.282,.031],
        [.31,.038],[.397,.04],[.685,.035],[.71,.041],[.734,.038],[.783,.023],[top-.034,.037],[top,.028]],12);
      oval(b,'walnut',front,y*s,top+.016,.042,.042,.039,12);
    }
    b.beam('walnut',rail(-1,.422),rail(1,.422),.067,.117);
    const count=Math.round(d/.095);
    for(let j=1;j<count;j++){
      const u=2*j/count-1,z=height(u)-.047;
      turned(b,'walnut',front,y*u,.47,[[0,.021],[.047,.022],[.061,.017],[.081,.012],
        [z-.57,.015],[z-.553,.023],[z-.537,.019],[z-.47,.021]],8);
    }
    for(let j=0;j<24;j++){
      const a=j/12-1,c=a+1/12;
      b.beam('walnut',rail(a,height(a)-.03),rail(c,height(c)-.03),.058,.076);
      b.beam('mahogany',rail(a,height(a)+.009),rail(c,height(c)+.009),.069,.018);
      if(sign<0){
        const lower=t=>.582+.208*(1-t*t);
        b.beam('walnut',rail(a,lower(a)),rail(c,lower(c)),.059,.05);
      }
    }
  }
  bedding(b,w,d);
}
