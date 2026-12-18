import {gathered} from './textiles.js';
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
    const width=Math.min(.146,l*.183);
    gathered(b,'linen',(u,v,f,z)=>{
      const x=(.012+u*width*(1-.52*Math.sin(v*2.62)))/l;
      return point(s<0?x:1-x,head-z,.071+f+.007*v);
    },{width,drop:o.height+.084,trim:'linen',tie:.62,folds:3,rows:8,depth:.016});
  }
}

export function bedding(b,w,d,cover='coverlet',skirt='damask',{top=.635,layers=1,pillowLift=.105,quilt=false,fullPillow=false,berth=false}={}){
  const width=w-.135,deep=d-(berth?.115:.062),puffed=quilt||berth;
  cushion(b,'linen',0,0,top-.188,width,deep,.148,.051);
  const end=-width*.5+.025;
  // Puffed pillows have a pinched edge and a slightly depressed crown.
  for(let layer=0;layer<layers;layer++)for(const sign of d>1&&!fullPillow?[1,-1]:[0]){
    const centre=sign*deep*.233,span=deep*(sign?.232:fullPillow?.468:.431);
    const pt=(u,v,k)=>{
      const fill=Math.pow(Math.max(0,(1-u*u)*(1-v*v)),.48);
      const ridge=Math.sin(19*v+.8*Math.sin(5*u));
      if(puffed){
        // Two full pillow slips, with the lower pair compressed by the
        // upper. The wrinkled edge sinks at the split and overhangs it.
        const p=Math.abs(u),q=Math.abs(v),fold=.004*Math.sin(32*v+2*u)*p**4;
        const bulge=Math.pow(Math.max(0,(1-u**4)*(1-v**4)),.32);
        if(berth){
          const lean=.017*(1-u)-layer*.028*u;
          return [end+.242+.244*u-.009*layer+fold,centre+span*1.095*v+.007*Math.sin(u*13+v*2),
            top+.069+pillowLift*layer+lean+k*bulge*(.074+.01*layer+.006*ridge)+fold];
        }
        return [end+.231+.246*u-.012*layer+fold,centre+span*v,
          top-.012+pillowLift*layer+.038*(1-u)+k*bulge*(.076+.015*layer+.004*ridge)+fold+.003*q*Math.sin(u*24)];
      }
      return [end+.215+.206*u-.023*layer,centre+span*v,top+.014+.113*layer+.028*(1-u)+k*fill*(.078+.023*u*u+.006*ridge)];
    };
    const n=berth?12:6,m=berth?15:8;
    const sample=t=>berth?Math.sin(t*Math.PI/2):t;
    for(const k of [1,-1])for(let i=-n;i<n;i++)for(let j=-m;j<m;j++){
      const a=sample(i/n),c=sample((i+1)/n),p=sample(j/m),q=sample((j+1)/m);
      b.face('linen',[pt(a,p,k),pt(c,p,k),pt(c,q,k),pt(a,q,k)],puffed?1.51:1);
    }
  }
  if(berth)cushion(b,'linen',end+.218,0,top-.063,.467,deep,.066,.026);
  if(quilt)cushion(b,'linen',end+.219,0,top-.063,.464,deep,.059,.022);
  const start=end+.453,last=width*.5;
  if(quilt){
    // A stitched perimeter, not a second floating sheet. The bolster
    // rolls continuously from the puffed field to the exposed linen.
    const pt=(t,j)=>{
      const u=Math.abs(j),v=Math.min(1,u/20);
      const edge=Math.min(8*t,8*(1-t),5*(1-v));
      const rib=Math.min(1,Math.max(0,(edge-.49)*12));
      const crease=.005*Math.sin(87*t+2*j)+.003*Math.sin(111*t+j);
      const p=Math.pow(Math.abs(Math.sin(t*7*Math.PI)*Math.cos(j*Math.PI/4)),.62);
      const puff=rib*.042*p+(1-rib)*.03*Math.sin(Math.PI*Math.min(1,edge*2));
      const roll=Math.max(0,u-20);
      const z=top+.006+puff+crease-[0,.014,.055,.087,.095][roll];
      return [start+(last-start)*t,Math.sign(j)*(v*(deep/2-.026)+[0,.026,.041,.037,.012][roll]),z];
    };
    for(let i=0;i<56;i++)for(let j=-24;j<24;j++){
      const a=i/56,c=(i+1)/56;
      b.face(cover,[pt(a,j),pt(c,j),pt(c,j+1),pt(a,j+1)],1.27);
    }
    for(const side of [-1,1]){
      const p=(t,h)=>[width*(t-.5),side*(deep/2+.003),top-h];
      b.face('linen',[p(0,.066),p(1,.066),p(1,.197),p(0,.197)],1.82);
    }
    bedSkirt(b,skirt,width,deep,top-.185,true);
    return;
  }
  // The same edge grid turns over the sides of the mattress.
  const point=(t,j)=>{
    const side=Math.sign(j),s=Math.abs(j),a=Math.min(1,s/10);
    const x=start+(last-start)*t;
    const rolled=s===11?.018:s===12?.083:s===13?.184:0;
    const ripple=.005*Math.sin(t*36+a*2)+.003*Math.sin(j*1.38+t*11);
    const z=top+.009*Math.cos(t*4.2)-.017*a**6-rolled+ripple;
    return [x,(a*deep*.5+(s===11?.013:s>11?.018:0))*side,z];
  };
  for(let i=0;i<30;i++)for(let j=-13;j<13;j++){
    const a=i/30,c=(i+1)/30;
    b.face(i<4?'linen':cover,[point(a,j),point(c,j),point(c,j+1),point(a,j+1)]);
  }
  cushion(b,'linen',start+.051,0,top-.001,.156,deep+.012,.037,.017);
  bedSkirt(b,skirt,width,deep,top-.129,false);
  if(berth){
    // A dark gathered flounce laps the lower valance in st0376.
    for(const side of [-1,1])gathered(b,skirt,(u,v,dz,fall)=>[
      width*(u-.5),side*(deep/2+.021+dz*v),top-.171-fall+.009*Math.cos(u*38)*v
    ],{folds:33,depth:.015,rows:5,tie:.05,width,drop:.173});
  }
}

// H1724, H1726 and the ordinary berths in Figs 107–109 have different
// covers but share a gathered skirt suspended from the mattress rail.
function bedSkirt(b,key,width,deep,high,full){
  const cols=full?168:108,rows=full?4:3;
  for(const side of [-1,1]){
    const fold=(i,k)=>{
      const f=i/cols,t=k/rows,a=2*Math.PI*(i/(full?6:4)+.13*t*Math.sin(i*.19));
      const depth=.012*Math.sin(a)+.004*Math.sin(2*a)+.003*Math.cos(i*.28+5*t);
      const hem=full?.028:.049;
      return [width*(f-.5)+.003*Math.sin(16*f+k),side*(deep/2-.009+depth),hem+.008*Math.cos(.37*i)*(1-t)+(high-hem)*t];
    };
    const tone=(u,v)=>(.83+.48*v/rows)*(.79+.24*Math.cos(2*Math.PI*u/(full?6:4))+.12*Math.sin(u*.285+v));
    for(let i=0;i<cols;i++)for(let k=0;k<rows;k++)
      b.face(key,[fold(i,k),fold(i+1,k),fold(i+1,k+1),fold(i,k+1)],
        [tone(i,k),tone(i+1,k),tone(i+1,k+1),tone(i,k+1)]);
  }
}

export function firstBed(b,w,d,suite=false){
  const x=w*.5-.051,y=d*.5-.045;
  b.box('dark',0,0,.373,w-.095,d-.137,.079);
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
  if(suite)bedding(b,w,d,'eider','linen',{top:.691,layers:2,quilt:true});
  else bedding(b,w,d);
}
