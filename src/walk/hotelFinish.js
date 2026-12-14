import {along} from './batch.js';
import {inside,length} from '../ship/partitions.js';
import {height} from './structure.js';
import {ceilingAt} from './joinery.js';
import {turned} from './cabinetry.js';
import {furnishedFirst,cabinLining} from './stateroom.js';

// Line one face of a common wall without filling its openings.
// The offset is measured inward from the actual edge, even at a return.
function lining(m,r,w){
  const {p,q}=w,l=length(p,q),[x,y]=along(p,q,.5);
  const end=[p,q].map(v=>r.ring.some(u=>length(u,v)<.0001));
  let i=(p[1]-q[1])/l,j=(q[0]-p[0])/l;
  if(!inside([x+i*.008,y+j*.008],r.ring)){i=-i;j=-j;}
  return (t,h,delta=.034)=>{
    // Keep end caps and enamel skins inside their own return.
    if(end[t])t+=Math.min(.006/l,.25)*(t===0?1:-1);
    const x=p[0]+(q[0]-p[0])*t,y=p[1]+(q[1]-p[1])*t;
    const z=h>=0?height(m,r.d,x,y):ceilingAt(m,r,x,y);
    return [x+i*delta,y+j*delta,z+h];
  };
}
function stems(b,v,at,seed,l){
  const tip=(h,s,dx=0)=>v(at+(.086*Math.sin(h*5+seed)+dx)/l,h,.091+s);
  for(let j=0;j<29;j++){
    const h=.289+j*.075,u=(j%2?1:-1),x=.142*u*Math.sin(j*4.65+.802);
    const a=tip(h,0),c=tip(h+.075,0);
    b.beam('leaf',a,c,.014,.01);
    const pt=(i,h2,z)=>v(at+(.086*Math.sin(h*5+seed)+i*u)/l,h+h2,.091+z);
    const end=pt(.128+.073*x,-.12,.053);
    const vein=pt(.066,-.026,.085);
    for(const t of [-1,1]){
      const p=pt(.032,.049*t,.063),q=pt(.081,.046*t-.031,.086);
      b.face('leaf',[a,p,vein],t===1?.88:1.1);
      b.face('leaf',[p,q,end,vein],t===1?1.3:.93);
    }
  }
}

// Fig. 116 shows a pair of eight-pane sash windows, a centre mullion,
// gathered curtains and a carved upper rail over the mahogany dado.
function libraryPanels(b,m,r,w){
  const at=lining(m,r,w),l=length(w.p,w.q),o=w.opening;
  const rail=(k,a,c,h,z,d=.051,t=.034)=>b.beam(k,at(a,h,d),at(c,z,d),t,t);
  const strip=(k,h,z,d=.014)=>b.face(k,[at(0,h,d),at(1,h,d),at(1,z,d),at(0,z,d)],1,null,null,[0,0,1]);
  strip('cream',o?o.sill+o.height:0,-.02);
  rail('fawn',0,1,-.164,-.164,.048,.081);
  rail('white',0,1,-.213,-.213,.072,.036);
  if(o?.type==='door')return true;
  strip('mahogany',.012,.887,.023);
  strip('cream',.887,1.026,.018);
  rail('walnut',0,1,.863,.863,.061,.081);
  rail('walnut',0,1,.093,.093,.058,.141);
  const n=Math.ceil(l/1.142);
  if(l/n>.28)for(let i=0;i<n;i++){
    const a=i/n+.066/l,c=(i+1)/n-.066/l;
    for(const x of [a,c])rail('dark',x,x,.18,.785);
    for(const h of [.18,.785])rail('dark',a,c,h,h);
    if(!o)for(const x of [a,c])rail('white',x,x,1.013,-.294);
  }
  if(!o)return true;
  const z=o.sill,h=o.height;
  for(const u of [0,.5,1])rail('cream',u,u,z,z+h,.051,u===.5?.039:.062);
  for(const f of [0,.25,.5,.75,1])rail('white',0,1,z+f*h,z+f*h,.047,.042);
  const nearest=m.houses.C.openings.find(t=>t!==o&&t.type==='window'&&t.owner===r&&
    Math.abs(t.k-o.k)<.001&&Math.abs(t.centre-o.centre)<1.09);
  if(!nearest)return true;
  const left=o.centre<nearest.centre;
  const mid=left?1.081:-.081;
  const pane=(u,v,d)=>at(left?u:1-u,z+h-v,d);
  const rod=(u,v,t,j,w=.051)=>b.beam('fawn',pane(u,v,.075),pane(t,j,.075),w,w);
  rod(-.1,0,-.1,h);rod(1.081,-.005,1.081,h,.086);
  rod(-.19,-.088,1.083,-.088,.117);
  rod(-.18,h+.058,1.083,h+.058,.099);
  for(let j=0;j<20;j++){
    const u=(j+.5)/18;
    b.beam('cream',pane(u,-.069,.125),pane(u,-.096,.134),.021,.024);
  }
  for(let j=0;j<10;j++){
    const cloth=(i,t)=>pane(.015+i*(.365-.217*Math.sin(t*2.83))*.1,t*h,.11+.048*(i%2));
    const valance=i=>pane(i*.112,.113+.07*Math.sin(i*.311),.174);
    b.face('floral',[pane(j*.112,0,.164),pane((j+1)*.112,0,.164),valance(j+1),valance(j)],.96);
    for(let k=0;k<6;k++)b.face('velvet',[cloth(j,k/6),cloth(j+1,k/6),cloth(j+1,(k+1)/6),cloth(j,(k+1)/6)],j%2?1.05:.82);
  }
  b.rod('gold',at(mid,z+h+.077,.139),at(mid,z+h+.077,.167),.057,12,.061,1,true);
  return true;
}

export function hotelLining(b,m,r,w){
  if(furnishedFirst(r)){cabinLining(b,w,lining(m,r,w));return true;}
  if(r.id==='c-library')return libraryPanels(b,m,r,w);
  const cafe=r.id==='b-cafe',privateWalk=r.purpose==='private enclosed promenade';
  const dining=r.id==='b-restaurant',reception=r.id==='b-reception';
  if(!cafe&&!privateWalk&&!dining&&!reception)return false;
  const point=lining(m,r,w),l=length(w.p,w.q),o=w.opening;
  const skin=cafe?'lattice':privateWalk?'cream':r.skin;
  const bar=privateWalk?'dark':cafe?'cream':dining?'oak':'white';
  const rail=(z,thick=.054,h=.069)=>b.beam(bar,point(0,z),point(1,z),thick,h);
  const horizontal=(k,a,c,x,y,t=.024)=>b.beam(k,point(a,x,.047),point(c,y,.047),t,t);
  function face(z,top){
    const pts=[point(0,z,.016),point(1,z,.016),point(1,top,.016),point(0,top,.016)];
    const uv=pts.map(([x,y,z])=>[w.axis==='Y'?y:x,z]);
    b.face(skin,pts,1,dining?null:uv,null,[0,0,1]);
  }
  const head=o?o.height+o.sill:0;
  face(head,-.006);
  rail(-.113,.095,.116);rail(-.196,.086,.036);
  if(o?.type==='door')return true;
  if(o){
    face(0,o.sill);
    if(privateWalk){
      for(const t of [0,1])horizontal('dark',t,t,.081,-.083,.074);
      horizontal('dark',0,1,head,head,.09);
    }
    if(dining){
      for(const t of [.33,.67])horizontal('brass',t,t,o.sill,head,.013);
      for(const t of [.25,.5,.75])horizontal('brass',0,1,o.sill+t*o.height,o.sill+t*o.height,.014);
      const fall=(s,t)=>point(s,head+.116-t*(o.height+.239),.113);
      for(const side of [0,1]){
        const sign=side===1?-1:1;
        for(let j=0;j<9;j++){
          const at=(j,t)=>{
            const q=fall(side+sign*(j/8)*(.201+.117*Math.cos(t*4)),t);
            q[1]+=(j%2)*.023;
            return q;
          };
          for(let k=0;k<5;k++){
            const a=k/5,c=(k+1)/5;
            b.face('canvas',[at(j,a),at(j+1,a),at(j+1,c),at(j,c)],j%2?.778:.962);
          }
        }
      }
      horizontal('floral',-.05,1.05,head-.016,head-.016,.112);
    }
  }
  rail(.078,.072,.124);rail(.838,.078,.068);
  const n=Math.max(1,Math.round(l/(cafe?1.84:privateWalk?1.238:1.447)));
  for(let j=0;j<n;j++){
    const left=j/n,right=(j+1)/n;
    if(l/n<.181)continue;
    const pad=.062/l;
    if(privateWalk){
      horizontal('dark',left,left,.057,o?.sill??-.076,.085);
      const w=(right-left)*.258;
      for(const [a,t] of [[left,w],[right,-w]]){
        horizontal('dark',a,a+t,.424,.838,.049);
        if(!o)horizontal('dark',a,a+t,-.46,-.094,.056);
      }
    }else if(cafe){
      if(!o){
        horizontal('white',left,left,.08,-.109,.061);
        if((j%2===1&&l>1.74)||!w.axis&&j===0&&Math.floor(w.p[0]*7)%4===0)
          stems(b,point,(left+right)/2,w.p[0],l);
      }
    }else{
      const k=dining?'fawn':'white',d=dining?'gold':'cream';
      const a=left+pad,c=right-pad;
      for(const [low,hi] of o?[[.191,.741]]:[[.191,.741],[.959,-.295]]){
        for(const t of [a,c])horizontal(k,t,t,low,hi,.04);
        for(const h of [low,hi])horizontal(k,a,c,h,h,.04);
        for(const h of [low+.037,hi-.037])horizontal(d,a,c,h,h,.013);
      }
    }
  }
  return true;
}

// The fixed piece contains the base. The top recompiles to the overhead
// at the post centre, just like the cross beams.
export function hotelCeiling(b,up,m,r){
  const cafe=r.id==='b-cafe',privateWalk=r.purpose==='private enclosed promenade';
  const dining=r.id==='b-restaurant',reception=r.id==='b-reception',smoke=r.id==='b-second-smoke';
  const library=r.id==='c-library',third=r.id==='c-3general'||r.id==='c-3smoke';
  const second=r.id==='d-second',open=r.id==='d3-promenade';
  if(!cafe&&!privateWalk&&!dining&&!reception&&!smoke&&!library&&!third&&!second&&!open)return;
  const at=(x,y,h=.042)=>[x,y,ceilingAt(m,r,x,y)-h];
  const piers=r.furnishings.filter(t=>t.kind==='pier');
  for(const {x,y,z} of piers){
    const h=ceilingAt(m,r,x,y);
    turned(b,'dark',x,y,0,[[z+2.043,.098],[h-.227,.091],[h-.186,.128],[h-.137,.127],[h-.102,.162],[h-.013,.17]],12);
    b.box('walnut',x,y,h-.068,.388,.388,.055);
    b.rod('gold',at(x,y,.167),at(x,y,.152),.136,12);
  }
  const beam=(k,x,y,u,v,w,h,d)=>up.beam(k,at(x,y,d),at(u,v,d),w,h);
  if(open)return;
  if(second){
    for(const y of new Set(piers.map(t=>t.y))){
      const u=Math.abs(y)>4?r.b:Math.min(...r.ring.filter(p=>p[0]>r.x&&Math.abs(p[1])<4).map(p=>p[0]));
      beam('walnut',r.a,y,u,y,.238,.155,.08);
      beam('oak',r.a,y,u,y,.193,.038,.172);
      for(const s of [-1,1])beam('dark',r.a,y+s*.117,u,y+s*.117,.038,.031,.129);
    }
    return;
  }
  const body=smoke||r.id==='c-3smoke'?'oak':privateWalk?'dark':'cream';
  const count=Math.round(r.w/(library||third?.657:smoke?.722:cafe?1.39:privateWalk?1.405:2.91));
  const step=r.w/count;
  const topAbove=m.ship.floors.find(t=>t.d===r.top);
  for(let i=0;i<count;i++){
    const x=r.a+step*i+.052;
    const cuts=[r.lo,r.hi];
    for(let k=0;k<r.ring.length;k++){
      const [a,c]=r.ring[k],[u,v]=r.ring[(k+1)%r.ring.length];
      if((a<x)!==(u<x))cuts.push(c+(v-c)*(x-a)/(u-a));
    }
    const openings=topAbove.holes.filter(t=>x>t.a-.083&&x<t.b+.083&&t.hi>=r.lo&&t.lo<=r.hi);
    for(const q of openings)cuts.push(Math.max(r.lo,q.lo-.07),Math.min(r.hi,q.hi+.07));
    cuts.sort((a,b)=>a-b);
    for(let j=1;j<cuts.length;j++){
      const a=cuts[j-1],u=cuts[j],y=(a+u)/2;
      if(u-a<.1||!inside([x,y],r.ring)||openings.some(t=>y>=t.lo-.068&&y<=t.hi+.068))continue;
      beam(body,x,a,x,u,.116,.082,.046);
      if(!privateWalk)beam(dining?'gold':body,x,a,x,u,.056,.024,.092);
    }
  }
  if(reception){
    const opening=topAbove.holes.find(h=>h.name==='aftGrand');
    for(const s of [-1,1]){
      for(const f of [0,.47,.96]){
        const y=s*(opening.hi+.24+(r.hi-opening.hi-.365)*f);
        beam('cream',r.b-.09,y,r.ring[3][0],y,.152,.096,.052);
        beam('white',r.b-.09,y,r.ring[3][0],y,.099,.018,.109);
      }
    }
  }
  if(privateWalk)beam(body,r.a,r.y,r.b,r.y,.112,.074,.036);
  if(cafe){
    for(let i=0;i<count;i++){
      const x=r.a+step*i+.052,u=Math.min(r.b,x+step);
      const y=r.lo+.085,v=r.hi-1.038;
      up.face('lattice',[at(x,y,.012),at(x,v,.012),at(u,v,.012),at(u,y,.012)],1);
    }
    beam('cream',r.a,r.hi-1.038,r.b,r.hi-1.038,.122,.056,.026);
  }
  if(library||third){
    const ys=[...new Set(piers.map(t=>t.y))];
    for(const y of ys)beam(body,library?r.ring.at(-1)[0]:r.a,y,library?r.ring[5][0]:r.b,y,.221,.155,.088);
  }
  if((dining||smoke)&&piers.length>=2){
    for(const y of [piers[0].y,piers.at(-1).y]){
      const a=smoke?r.a:r.ring.at(-1)[0];
      beam(body,a,y,r.b,y,.241,.108,.057);
      beam(dining?'fawn':'walnut',a,y,r.b,y,.129,.031,.117);
    }
  }
}
