import {Batch} from './batch.js';
import {hangingBower} from '../ship/hawse.js';
import {studCable} from './studCable.js';
import {shellBreadth} from '../ship/sidelights.js';
import {xFwd} from '../ship/hull.js';

function cap(b,key,pts,shade=1){
  const ids=[];
  for(let i=2;i<pts.length;i++)ids.push(0,i-1,i);
  b.face(key,pts,shade,null,ids);
}

// The shell ends on the lip. The tube above is a closed trunk, so the
// forecastle space cannot be seen through the black of the mouth.
export function hawse(b,p){
  const {rim,axis,side}=p;
  const outside=rim(),inside=rim(.76,-.224);
  const rings=[outside,rim(1.184,.035),rim(1.166,.085),rim(1.092,.122),rim(.995,.136),rim(.915,.108),rim(.877,.071),inside];
  for(let i=1;i<rings.length;i++)b.loft(i===4?'gunmetal':'iron',rings[i-1],rings[i],i===7?.37:1);
  cap(b,'void',inside,.69);
  const top=inside.map((_,i)=>[axis[0]+.252*Math.cos(i*Math.PI/16),axis[1]-side*.252*Math.sin(i*Math.PI/16),axis[2]-.084]);
  b.loft('iron',inside,top);
  return outside;
}

// Cast stockless pattern after the two profile symbols, Fig. 142 and
// the model book. Dimensions of the shank and fluke sections are inferred.
function casting(b,p,drop){
  const {side}=p,[cx,cy,cz]=(drop??p).crown;
  const P=(u,v,d=0)=>{
    if(drop)return [cx+.94*u-.341*d,cy+side*(.341*u+.94*d),cz+v];
    const x=.955*u-.295*v,z=.295*u+.955*v;
    return [cx+x,cy+side*(d-.355*x+.224*z),cz+z];
  };
  const section=(u,v,d,w,h,r,angle=0)=>{
    const c=Math.cos(angle),s=Math.sin(angle);
    return Array.from({length:12},(_,i)=>{
      const t=i*Math.PI/6,a=Math.sin(t)*h,off=Math.cos(t)*r;
      return P(u+c*w-s*a,v+s*w+c*a,d+off);
    });
  };
  function cast(rings){
    cap(b,'iron',rings[0]);
    for(let i=1;i<rings.length;i++)b.loft('iron',rings[i-1],rings[i]);
    cap(b,'gunmetal',rings.at(-1));
  }
  const shank=(v,w,d)=>{
    const curve=drop?0:.102-v*.448;
    return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,c])=>P(a*w,v,curve+c*d));
  };
  const L=drop?drop.pin[2]-cz:1.192;
  cast([shank(.02,.139,.116),shank(.38,.132,.101),shank(L,.104,.085)]);
  if(drop){
    const at=t=>P(.165*Math.cos(t),L+.283+.165*Math.sin(t));
    for(let j=0;j<10;j++)b.rod('iron',at(j*Math.PI/10),at((j+1)*Math.PI/10),.06,10);
    for(const s of [-1,1]){
      b.rod('iron',P(.165*s,L),P(.165*s,L+.285),.06,10);
      b.rod('iron',P(.083*s,L),P(.237*s,L),.124,14,.13,1,true);
    }
    b.rod('gunmetal',P(-.268,L),P(.268,L),.078,14,.078,1,true);
    studCable(b,drop.end,drop.top,1);
  }
  const ends=[-.446,-.389,-.214,.214,.389,.446];
  cast(ends.map(u=>section(0,0,0,u,Math.abs(u)<.32?.221:.182,Math.abs(u)<.42?.317:.183)));
  b.rod('iron',P(0,0,-.345),P(0,0,.364),.138,18,.151,1,true);
  b.rod('gunmetal',P(0,0,.364),P(0,0,.389),.086,12,.081,1,true);
  for(const s of [-1,1]){
    const steps=[[.16,0,0,.203,.27,0],[.48,.017,0,.174,.226,.104],[.715,.082,0,.164,.207,.46],
      [.851,.211,-.006,.151,.181,.97],[.933,.423,-.015,.124,.166,1.329],[.94,.711,-.046,.105,.154,1.63],
      [.93,.783,-.065,.12,.279,1.636],[.912,.892,-.088,.099,.22,1.701],[.834,1.116,-.121,.018,.024,1.74]];
    cast(steps.map(([u,v,d,h,r,a])=>section(s*u,v,d,0,h,r,s*a)));
    b.beam('iron',P(.11*s,-.137,-.171),P(.287*s,-.262,.156),.17,.167);
  }
}

export function bowerCastings(b,{stem,sides}){
  for(const p of sides)casting(b,p);
  // Visible bell of the extra centre pipe. The passage to its wire drum
  // and the internals of the raising gear are not resolved.
  // The lip is a narrow vertical eye faired back into the stem.
  // Every point on its seat meets the actual shell at that height.
  const ring=(width,height,forward,seat=false)=>Array.from({length:48},(_,j)=>{
    const t=j*Math.PI/24,s=Math.sin(t),z=stem.z+s*height;
    const y=Math.cos(t)*width*(1-.24*s*s),edge=xFwd(z);
    let x=edge+forward*(1-.48*s*s);
    if(seat){
      let a=edge-2,c=edge;
      for(let i=0;i<22;i++){
        const u=(a+c)/2;
        if(shellBreadth(u,z)>Math.abs(y))a=u;
        else c=u;
      }
      x=a-.024;
    }
    return [x,y,z];
  });
  const {w,h}=stem;
  const rims=[ring(w,h,0,true),ring(w*.94,h*.846,-.25),
    ring(w*.786,h*.735,.074),ring(w*.691,h*.663,.167),
    ring(w*.575,h*.591,.181),ring(w*.514,h*.538,.144),ring(w*.454,h*.494,.013)];
  for(let i=1;i<rims.length;i++)b.loft(i===4?'gunmetal':'iron',rims[i-1],rims[i],i===6?.42:1);
  cap(b,'void',rims.at(-1));
}

// Leave the walk with both anchors stowed. The study can show the
// starboard cable at the same hawse without drawing a second anchor.
export function anchorStudy(hull,gear,palette){
  const side=gear.sides.find(q=>q.side===-1);
  const make=(side,lower)=>{
    const b=new Batch();
    casting(b,side,lower?hangingBower(side):null);
    const part=b.finish(palette,lower?'Bower at waterline':side.side>0?'Port bower':'Starboard bower');
    hull.add(part);
    return part;
  };
  const home=make(side,false),port=make(gear.sides.find(q=>q.side>0),false);
  let lowered;
  return (active,bare)=>{
    if(active&&!lowered)lowered=make(side,true);
    home.visible=!active&&!bare;
    port.visible=!bare;
    if(lowered)lowered.visible=!!active;
  };
}
