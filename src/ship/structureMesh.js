import * as T from 'three';
import {halfBreadth} from './hull.js';
import {bulkhead,tankTopZ} from './structures.js';
import {elevation} from './structureModel.js';

export const materials={
  jamb:[0x76e3cc,1],rim:[0xffb352,.97],wall:[0xe6a45f,.32],deck:[0x6fb9c8,.27],step:[0xf0b569,1],
  rail:[0xffdc95,1],arrow:[0xffffff,1],floor:[0x42bcaa,.54],roof:[0x78c9e5,.29],
  partition:[0xeabb73,.69],hull:[0x729ab6,.14],station:[0x8de2d1,.36]
};
const V=p=>new T.Vector3(...p);
export function structureParts(model,emit,context=false,frame){
  let key,d;
  const add=(geometry,kind)=>emit(geometry,kind,key,d);
  function box(x,y,z,w,b,h,kind){
    if(Math.min(w,b,h)<=0)return;
    add(new T.BoxGeometry(w,b,h).translate(x,y,z),kind);
  }
  function line(p,q,r,kind,tip=false){
    const a=V(p),b=V(q),dir=b.clone().sub(a);
    const g=tip?new T.ConeGeometry(r,dir.length(),12):new T.CylinderGeometry(r,r,dir.length(),8);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()));
    add(g.translate(...a.lerp(b,.5).toArray()),kind);
  }
  function surface(quads,kind){
    const pts=quads.flatMap(([a,b,c,d])=>[a,b,c,c,d,a].map(V));
    const g=new T.BufferGeometry().setFromPoints(pts);
    g.computeVertexNormals();add(g,kind);
  }
  function strip(a,b,left,right,kind,n=20){
    const quad=[];
    for(let i=0;i<n;i++){
      const x=a+(b-a)*i/n,u=a+(b-a)*(i+1)/n;
      quad.push([left(x),left(u),right(u),right(x)]);
    }
    surface(quad,kind);
  }
  // Review context is a local annulus only. Never stretch a new deck
  // across neighbouring openings or cover the interior of the hatch.
  function apron({a,b,lo,hi,z},margin=.6){
    const w=b-a,s=hi-lo;
    for(const sign of [-1,1]){
      box((a+b)/2,(sign<0?lo:hi)+sign*margin/2,z-.047,w,margin,.09,'deck');
      box((sign<0?a:b)+sign*margin/2,(lo+hi)/2,z-.047,margin,s+2*margin,.09,'deck');
    }
  }
  function ring(row,bottom,top,kind){
    const {a,b,lo,hi}=row,t=.045,z=(bottom+top)/2;
    for(const y of [lo+t/2,hi-t/2])box((a+b)/2,y,z,b-a,t,top-bottom,kind);
    for(const x of [a+t/2,b-t/2])box(x,(lo+hi)/2,z,t,hi-lo-2*t,top-bottom,kind);
  }
  for(const row of model.cuts){
    key=row.key;d=row.d;
    if(context)apron(row);
    ring(row,row.z-.08,row.z+row.lip,'rim');
  }
  if(model.cargoAccess){
    const {a,b,lo,hi,left,right,gauge,z,top,height}=model.cargoAccess;
    key='h5';d='orlop';
    const h=top-z;
    for(const x of [a-gauge/2,b+gauge/2])box(x,(lo+hi)/2,z+h/2,gauge,hi-lo,h,'wall');
    for(const y of [lo-gauge/2,hi+gauge/2]){
      for(const [u,v] of [[a-gauge,left],[right,b+gauge]]){
        box((u+v)/2,y,z+h/2,v-u,gauge,h,'wall');
      }
      box((left+right)/2,y,z+(h+height)/2,right-left,gauge,h-height,'wall');
      // Outline the two clear openings without inventing door leaves.
      for(const x of [left,right])box(x,y,z+height/2,.05,gauge+.01,height,'jamb');
      box((left+right)/2,y,z+height,right-left,gauge+.01,.05,'jamb');
    }
  }
  // Where a hatch is shown overhead, keep the orlop visibly intact.
  // This comparison patch belongs to the review only.
  if(context)for(const row of model.cuts){
    if(row.d!=='G'||model.cuts.some(q=>q.key===row.key&&q.d==='orlop'))continue;
    const {a,b,lo,hi}=row,x=(a+b)/2;
    key=row.key;d='orlop';
    box(x,(lo+hi)/2,elevation(d,x,frame)-.045,b-a+1.2,hi-lo+1.2,.09,'deck');
  }
  for(const row of model.walls)if(row.enclosed){
    key=row.key;d=row.d;
    const here=model.cuts.find(c=>c.key===key&&c.d===d);
    const below=model.cuts.find(c=>c.key===key&&c.z===row.bottom);
    ring(row,row.bottom+(below?.lip??0),here.z-.08,'wall');
  }
  for(const f of model.flights){
    key=f.key;d=f.d;
    const {start,end,y,clear,z,high,n,lanes}=f;
    const lo=y-clear/2,hi=y+clear/2;
    const dx=(end-start)/n,dz=(high-z)/n;
    if(context)apron({...f,z:high},.38);
    for(let i=0;i<n;i++){
      const x=start+i*dx,h=z+i*dz;
      box(x+dx/2,y,h+dz-.026,Math.abs(dx),hi-lo,.052,'step');
      box(x+Math.sign(dx)*.012,y,h+dz/2,.024,hi-lo,dz,'step');
    }
    for(let j=0;j<=lanes;j++){
      const u=lo+(hi-lo)*j/lanes;
      const coord=(t,h)=>[start+(end-start)*t,u,z+(high-z)*t+h];
      line(coord(0,1),coord(1,1),.029,'rail');
      for(const t of [0,.5,1])line(coord(t,0),coord(t,1),.021,'rail');
    }
    if(context)for(let j=0;j<lanes;j++){
      const point=t=>[start+(end-start)*t,lo+clear*(j+.5)/lanes,z+(high-z)*t+.48];
      line(point(.13),point(.74),.037,'arrow');
      line(point(.73),point(.89),.145,'arrow',true);
    }
  }
  if(model.divisions.length){
    key='fan';d='tankTop';
    for(const quad of model.divisions)surface([quad],'partition');
    if(!context)return;
    const [P,O,N]=['P','O','N'].map(id=>frame?frame.station(id):bulkhead(id).x);
    for(const [a,b] of [[P,O],[O,N]]){
      const bottom=x=>tankTopZ(x);
      const top=x=>elevation('orlop',Math.min(b-.00001,Math.max(a+.00001,x)),frame);
      const edge=(z,sign)=>x=>[x,sign*halfBreadth(x,z(x)),z(x)];
      strip(a,b,edge(bottom,-1),edge(bottom,1),'floor');
      strip(a,b,edge(top,-1),edge(top,1),'roof');
      for(const sign of [-1,1]){
        for(let i=0;i<10;i++){
          const z=t=>x=>bottom(x)+(top(x)-bottom(x))*t;
          strip(a,b,edge(z(i/10),sign),edge(z((i+1)/10),sign),'hull');
        }
      }
    }
    for(const x of [P,O,N]){
      const z0=tankTopZ(x),z1=elevation('orlop',x+.00001,frame);
      strip(z0,z1,z=>[x,-halfBreadth(x,z),z],z=>[x,halfBreadth(x,z),z],'station');
    }
  }else if(context){
    const rows=[...model.cuts,...model.flights],a=Math.min(...rows.map(c=>c.a)),b=Math.max(...rows.map(c=>c.b));
    const low=Math.min(...rows.map(c=>c.z),...model.cuts.filter(c=>c.d==='G').map(c=>elevation('orlop',(c.a+c.b)/2,frame))),high=Math.max(...rows.map(c=>c.high??c.z+c.lip));
    key=d=null;
    for(const sign of [-1,1]){
      const edge=z=>x=>[x,sign*halfBreadth(x,z),z];
      for(let j=0;j<12;j++)strip(a,b,edge(low+(high-low)*j/12),edge(low+(high-low)*(j+1)/12),'hull');
    }
  }
}
