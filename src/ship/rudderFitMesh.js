import * as T from 'three';
import {diameters,fit} from './rudderFit.js';

// Ship coordinates throughout. Each horizontal ring has matching vertices.
function loft(rings){
  const pos=rings.flat(2),idx=[],n=rings[0].length;
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<n;j++){
    const a=i*n+j,b=i*n+(j+1)%n;
    idx.push(a,b,a+n,b,b+n,a+n);
  }
  const k=(rings.length-1)*n;
  for(let i=1;i<n-1;i++)idx.push(0,i+1,i,k,k+i,k+i+1);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);
  const flat=g.toNonIndexed();flat.computeVertexNormals();return flat;
}
function section(x,end,z,thin,wide){
  return [[x,-thin,z],[end,-wide,z],[end,wide,z],[x,thin,z]];
}
export function parts(emit,f=fit){
  const {axis,radius,root,post,stock}=f;
  function round(role,x,r,a,b,id=0){
    const g=new T.CylinderGeometry(r,r,b-a,48);
    emit(role,id,g.rotateX(Math.PI/2).translate(x,0,(a+b)/2));
  }
  function box(role,a,b,hw,lo,hi,id=0){
    const g=new T.BoxGeometry(b-a,2*hw,hi-lo);
    emit(role,id,g.translate((a+b)/2,0,(lo+hi)/2));
  }
  box('post',post.x,post.end,post.width/2,f.bearings.at(-1).bottom,post.top);
  round('shaft',axis,stock.radius,stock.base,stock.top);
  function seat(lo,hi,id=0){
    round('seat',axis,radius,lo,hi,id);
    box('seat',axis,post.x+.1,post.width/2,lo,hi,id);
  }
  seat(f.collar,stock.base);
  for(const {id,top,joint,bottom} of f.bearings){
    const hw=diameters.pin/2;
    seat(bottom,joint,id);
    round('eye',axis,radius,joint,top,id);
    box('eye',root-.05,axis,.122,joint,top,id);
    round('cap',axis,hw*1.33,top,top+.04,id);
    round('pin',axis,hw,bottom,top+.18,id);
  }
  const bottom=f.bearings.at(-1).bottom;
  const sole=new T.Shape([...f.sole,[post.end,bottom],[axis-radius,bottom]].map(p=>new T.Vector2(...p)));
  const shoe=new T.ExtrudeGeometry(sole,{depth:post.width,bevelEnabled:false});
  emit('heel',6,shoe.translate(0,0,-post.width/2).rotateX(Math.PI/2));
  const rows=[...f.edge,[f.tip(stock.base),stock.base],[f.tip(stock.base+.12),stock.base+.12]]
    .sort((a,b)=>a[1]-b[1]);
  emit('web',0,loft(rows.map(([x,z])=>{
    const end=root+.18*T.MathUtils.clamp((z-stock.base)/.12,0,1);
    return section(x,end,z,.034,Math.min(.124,(end-x)*.44));
  })));
  for(const r of f.ribs){
    const levels=[r.bottom,r.bottom+.05,r.top-.05,r.top];
    const rings=levels.map((z,i)=>{
      const bevel=(i===0||i===3) ? .036 : 0;
      // The horizontal section narrows to a rounded nose at each end.
      const x=f.tip(z),a=(r.id===1 ? .21 : .072)-bevel,b=.31-bevel;
      const u=Math.min(.22,a),v=.23;
      return [[x,0,z],[x+u*.24,-a*.68,z],[x+u,-a,z],[root-v,-b,z],
        [root-.05,-b*.8,z],[root,-b*.5,z],[root,b*.5,z],[root-.05,b*.8,z],
        [root-v,b,z],[x+u,a,z],[x+u*.24,a*.68,z]];
    });
    emit('rib',r.id,loft(rings));
  }
}
