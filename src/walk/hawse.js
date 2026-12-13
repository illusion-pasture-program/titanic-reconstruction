import {along} from './batch.js';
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
function stowed(b,p){
  const {side,crown:[cx,cy,cz]}=p;
  const P=(u,v,d=0)=>{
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
    const curve=.102-v*.448;
    return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,c])=>P(a*w,v,curve+c*d));
  };
  cast([shank(.02,.139,.116),shank(.38,.132,.101),shank(1.192,.104,.085)]);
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
  for(const p of sides)stowed(b,p);
  // Visible bell of the extra centre pipe. The passage to its wire drum
  // and the internals of the raising gear are not resolved.
  const ring=(r,d)=>Array.from({length:36},(_,j)=>{
    const t=j*Math.PI/18,z=stem.z+Math.sin(t)*r;
    return [xFwd(z)+d,Math.cos(t)*r,z];
  });
  const rims=[ring(.602,-1.778),ring(.564,-.354),ring(.581,.04),ring(.526,.127),ring(stem.r,.14),ring(.45,.101),ring(.427,.012)];
  for(let i=1;i<rims.length;i++)b.loft(i===4?'gunmetal':'iron',rims[i-1],rims[i],i===6?.42:1);
  cap(b,'void',rims.at(-1));
}
