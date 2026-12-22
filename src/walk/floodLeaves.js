import {pose} from './doors.js';

// Ignore doors across the passage unless the visitor is crossing the sill.
export function approach(t,x,y,heading){
  const dx=t.cx-x,dy=t.cy-y;
  const aimed=dx*Math.cos(heading)+dy*Math.sin(heading)>.62*Math.hypot(dx,dy);
  const crossing=Math.abs(dx*t.nx+dy*t.ny)<.38&&Math.abs(dx*t.dx+dy*t.dy)<t.width/2;
  return aimed||crossing?pose(t,x,y,heading):0;
}

// Integral of the triangular (or fully submerged trapezoidal) pressure
// profile. Positive force points into the actual swing, including reversals.
export function doorThrust(t,edges,cells,field){
  let force=0,width=0;
  for(const e of edges){
    function head(i){
      const depth=Math.max(0,field.levelAt(cells[i],e.x,e.y,t.low)-t.low);
      const wet=Math.min(t.h,depth);
      return wet*(depth-.5*wet);
    }
    force+=e.width*(e.nx*t.nx+e.ny*t.ny)*(head(e.a)-head(e.b));
    width+=e.width;
  }
  return width?9810*t.span*force/width:0;
}

// This copy belongs to the walk. Never relatch a hydraulic link, or alter
// a scenario's fixed leaves, gates, or the time series held by the worker.
export function floodLeaves(map){
  const positions=new Map(),openings=new Map();
  for(const [t,free] of map.held){
    positions.set(t,0);
    if(free)openings.set(t.o,{t,edges:[]});
  }
  for(const e of map.links)if(e.kind==='door')openings.get(e.door)?.edges.push(e);
  let revision=0,last,stamp,blocked,deck,previousJump;
  function update(field,seconds,d,camera,time,jump,walkers=[]){
    const {x,y,z}=camera.position,heading=camera.rotation.y+Math.PI/2;
    const dt=Math.max(0,Math.min(.16,time-(last??time)));
    // A fast continuous replay may advance several seconds per frame.
    const reset=seconds<stamp||jump!==previousJump;
    previousJump=jump;
    last=time;stamp=seconds;
    const newDeck=deck!==d;
    let changed=false;
    deck=d;
    for(const {t,edges} of openings.values()){
      const prior=positions.get(t);
      const near=t.d===d&&Math.abs(y-t.z-1.5)<.94;
      let want=near?approach(t,x,-z,heading):0;
      if(t.d===d)for(const q of walkers){
        if(Math.abs(q.x-t.cx)>2||Math.abs(q.y-t.cy)>2||Math.abs(q.z-t.z)>.45)continue;
        want=Math.max(want,approach(t,q.x,q.y,q.yaw));
      }
      if(!prior&&!want)continue;
      const angle=reset?0:prior;
      // As in the local trials, pressure can sustain an unlatched
      // leaf but cannot unlatch it. The closing effort is an estimate.
      const hold=angle>0&&doorThrust(t,edges,map.cells,field)>70;
      const {sx,sy,stress}=field.pose;
      const bend=Math.abs(stress?.(t.x)?.mpa??0);
      // The gravity component normal to the leaf can keep it swinging.
      // Binding under hull strain slows travel but leaves a usable route.
      const binding=Math.max(0,Math.min(.7,(bend-33)*.018));
      const a=t.bearing+t.sign*t.travel*angle;
      const torque=t.sign*(-sx*Math.sin(a)+sy*Math.cos(a));
      const swing=Math.min(2.4,Math.max(-2.4,torque*20-1.26));
      const next=Math.max(want,Math.min(1,angle+dt*(hold?2.5:swing*(1-binding))));
      if(next===prior)continue;
      positions.set(t,next);changed=true;
    }
    if(changed)revision++;
    if(changed||newDeck){
      blocked=[];
      for(const [t,f] of positions)if(t.d===d&&f<.1)blocked.push(t);
    }
  }
  function fraction(e){
    const leaf=e.kind==='door'&&openings.get(e.door);
    return leaf?positions.get(leaf.t):1;
  }
  return {positions,update,fraction,get revision(){return revision;},get blocked(){return blocked;}};
}
