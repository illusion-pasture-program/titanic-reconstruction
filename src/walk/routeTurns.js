// A moving average of position over a stride turns a polyline corner
// into a quadratic arc. Express it as a correction to the straight walk
// so adjacent little grid turns blend together, including S bends.
import {levels} from '../ship/envelope.js';

function curve(q,turns,s){
  for(const b of turns){
    const delta=s-b.s,reach=b.r-Math.abs(delta);
    if(reach<=0)continue;
    const f=reach/(2*b.r),offset=.5*reach*f;
    q.x+=offset*b.dx;q.y+=offset*b.dy;
    const weight=delta<0?f:-f;
    q.vx+=weight*b.dx;q.vy+=weight*b.dy;
  }
}

export function steerTurn(q,turns,s,speed){
  q.vx/=speed;q.vy/=speed;
  curve(q,turns,s);
  q.vx*=speed;q.vy*=speed;
  q.yaw=Math.atan2(q.vy,q.vx);
}

// Validate the whole swept arc once per distinct approach. Never smooth
// across a change of deck, riser, wait, hydraulic gate or stopped route.
export function turnPlanner(nav,gates){
  const cache=new Map();
  return function plan(p){
    const {path,travel,at,pause}=p;
    const bends=[];
    if(!nav)return bends;
    const flat=i=>i>=0&&i+1<at.length&&i+1!==pause&&path[4*i+3]===path[4*i+7]&&
      travel[i+1]-travel[i]>.02&&Math.abs(path[4*i+6]-path[4*i+2])<65;
    for(let start=0;start<at.length-1;){
      if(!flat(start)){start++;continue;}
      let end=start+1;
      while(flat(end))end++;
      const d=levels[path[4*start+3]];
      let group=[],left,right;
      function commit(){
        if(!group.length)return;
        let lo=group[0].index-1,hi=group.at(-1).index+1;
        while(lo>start&&travel[lo]>left)lo--;
        while(hi<end&&travel[hi]<right)hi++;
        const key=path.slice(4*lo,4*hi+4).join(',');
        const clear=()=>{
          for(let i=lo;i<hi;i++){
            const k=i*4,length=travel[i+1]-travel[i];
            const a=Math.max(0,left-travel[i]),b=Math.min(length,right-travel[i]);
            const steps=Math.max(1,Math.ceil((b-a)/.065));
            for(let j=0;j<=steps;j++){
              const s=a+(b-a)*j/steps,u=s/length;
              const x=(path[k]+u*(path[k+4]-path[k]))/1000;
              const y=(path[k+1]+u*(path[k+5]-path[k+1]))/1000;
              const z=(path[k+2]+u*(path[k+6]-path[k+2]))/1000;
              const q={x,y,vx:0,vy:0};
              curve(q,group,travel[i]+s);
              if(Math.abs(q.x-x)+Math.abs(q.y-y)<.001)continue;
              if(gates[d]?.some(g=>Math.abs(q.x-g.x)<.55&&Math.abs(q.y-g.y)<g.width/2+.55))return false;
              const floor=nav.next({x,y,z,d},q.x,q.y);
              if(!floor||floor.d!==d||floor.kind==='step'||Math.abs(floor.z-z)>.047)return false;
            }
          }
          return true;
        };
        let scale=cache.get(key);
        if(scale==null){
          for(scale=1;scale>.11;scale*=.5){
            for(const t of group)t.r=t.limit*scale;
            if(clear())break;
          }
          if(scale<=.11)scale=0;
          cache.set(key,scale);
        }
        if(scale)for(const b of group){
          b.r=b.limit*scale;
          for(let i=lo;i<hi;i++)if(travel[i]<b.s+b.r&&travel[i+1]>b.s-b.r)
            (bends[i]??=[]).push(b);
        }
        group=[];
      }
      for(let i=start+1;i<end;i++){
        const k=i*4,s=travel[i],a=1000*(s-travel[i-1]),b=1000*(travel[i+1]-s);
        const dx=(path[k+4]-path[k])/b-(path[k]-path[k-4])/a;
        const dy=(path[k+5]-path[k+1])/b-(path[k+1]-path[k-3])/a;
        if(dx*dx+dy*dy<.001)continue;
        const limit=Math.min(.73,s-travel[start],travel[end]-s);
        if(group.length&&s-limit>right)commit();
        if(!group.length)left=s-limit;
        right=s+limit;
        group.push({dx,dy,index:i,s,limit,r:limit});
      }
      commit();
      start=end;
    }
    return bends;
  };
}
