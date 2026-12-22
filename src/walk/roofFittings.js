import {along,raise} from './batch.js';
import {height} from './structure.js';
import {cowl} from './deckFans.js';
import {roundRail} from './curves.js';

// Short runs on unoccupied roof tops have a single top wire in
// st0393/0394. The three-bar public guards are compiled with the stairs.
export function weatherHeads(b,m,plan){
  const at=(x,y,z)=>[x,y,height(m,'boat',x,y)+z];
  const guard=(r,pts,h=.915)=>{
    let prev;
    for(const p of pts){
      const base=at(...p,r.rise);
      const n=prev?Math.max(1,Math.ceil(Math.hypot(prev[0]-p[0],prev[1]-p[1])/1.81)):1;
      for(let j=1;j<=n;j++){
        const foot=prev?along(prev,base,j/n):base;
        b.rod('paint',foot,raise(foot,h+.014),.017,7);
        b.rod('white',foot,raise(foot,.072),.037,7,.031,1,true);
      }
      if(prev)b.rod('white',raise(prev,h),raise(base,h),.018,8);
      prev=base;
    }
  };
  const ladder=(x,y,s,base,cap)=>{
    const step=(u,h,d=.16)=>at(x+s*d,y+u,h);
    for(const i of [-1,1]){
      b.rod('steel',step(i*.181,base+.16),step(i*.181,cap+.064),.017,8);
      for(const h of [base+.229,cap-.131])
        b.rod('iron',step(i*.181,h),step(i*.181,h,0),.018,8);
    }
    const n=Math.round((cap-base)/.303);
    for(let j=1;j<=n;j++){
      const z=base+(cap-base)*j/n;
      b.rod('steel',step(-.181,z),step(.181,z),.013,7);
    }
  };
  const lamp=(x,y,dx,dy,h)=>{
    const point=u=>at(x+dx*u,y+dy*u,h);
    b.rod('iron',point(.001),point(.051),.125,16,.127,1,true);
    b.rod('frosted',point(.051),point(.146),.095,16,.083,1,true);
    for(const k of [-1,0,1]){
      const a=point(.148),v=.082*Math.sqrt(1-(.72*k)**2);
      b.rod('steel',[a[0]-dy*v,a[1]+dx*v,a[2]+k*.059],[a[0]+dy*v,a[1]-dx*v,a[2]+k*.059],.007,6);
    }
  };
  const g=plan.ids.get('games-store'),fan=plan.ids.get('fan-forward'),after=plan.ids.get('fan-flat');
  const top=g.rise;
  guard(g,[[after.b-.412,g.hi-.062],[g.a+.061,g.hi-.062],[g.a+.061,g.lo+.062],[after.b-.412,g.lo+.062]]);
  guard(fan,[[fan.a+.139,fan.hi-.061],[fan.b-.062,fan.hi-.061],[fan.b-.062,fan.lo+.061],[fan.a+.139,fan.lo+.061]]);
  ladder(g.a,g.lo+.783,-1,g.floorRise,top);
  ladder(fan.b,fan.hi-.519,1,0,top);
  lamp(g.a,-1.642,-1,0,top-.312);
  for(const s of [-1,1]){
    lamp(after.a+.226,s*g.hi,0,s,top-.323);
    lamp(fan.a+.162,s*g.hi,0,s,top-.312);
    lamp(g.a+.51,s*g.hi,0,s,top-.315);
    // The nearer heads hide one another in one view. The farther
    // pair over the engine casing are visible from both sides.
    // Opposite-side sightlines disagree with a mirrored pair. On
    // port keep the lower elbow tucked behind No. 4 in st0394.
    const x=s<0?fan.b-1.043:fan.a+.781,y=s<0?fan.lo+.73:fan.hi-2.075;
    cowl(b,x,y,at(x,y,top)[2],s<0?1.552:1.347,.345);
    const u=plan.cylinder.a+.07,v=s*(plan.cylinder.hi+.298);
    cowl(b,u,v,at(u,v,plan.engineRooms[1].rise)[2],2.144,.42);
    const box=plan.engineRooms[s<0?1:2];
    const rung=box.a;
    // The port ladder is at the side of the light and air trunk.
    ladder(rung,s*(plan.cylinder.hi-.031),-1,0,box.rise);
    const w=s*(Math.abs(box.y)+1.675);
    guard(box,[[box.a+.097,w],[box.a+.097,s*(plan.cylinder.hi+1.12)]],.695);
    const pipe=(j,k)=>at(g.b-.134-j*.345,s*1.062,top+k);
    for(let j=0;j<4;j++){
      b.rod('white',pipe(j,.182),pipe(j+1,.182),.145,15,.143,1,true);
      b.rod('paint',pipe(j,.016),pipe(j,.187),.033,8);
    }
  }
  // Similar light guards around the exposed ends of Nos. 2 and 3.
  for(const [i,r] of plan.uptake.entries()){
    if(!i)continue;
    for(const s of [-1,1]){
      const u=s>0?r.b-.089:r.a+.089,v=u-s*2.714;
      guard(r,[[v,r.lo+.081],[u,r.lo+.081],[u,r.hi-.081],[v,r.hi-.081]]);
    }
  }
}

// Shadowed grating faces on the coaming. These are recesses on the
// outside face. No assumed openings into the public room below.
export function coamingScreens(b,m,roof){
  const ring=roof.ring;
  const screen=(i,u,w,h,arch)=>{
    const a=ring[i],c=ring[(i+1)%ring.length];
    const l=Math.hypot(c[0]-a[0],c[1]-a[1]);
    const dx=(c[0]-a[0])/l,dy=(c[1]-a[1])/l;
    const pt=(v,z,d=.025)=>{
      const [x,y]=along(a,c,u+v/l);
      return [x-d*dy,y+d*dx,height(m,'boat',x,y)+z+.071];
    };
    const r=w/2,head=v=>arch?h-.267+.267*Math.sqrt(Math.max(0,1-(v/r)**2)):h;
    const frame=(p,q)=>b.rod('paint',p,q,.022,7);
    frame(pt(-r,0),pt(r,0));
    const path=[pt(-r,0),pt(-r,head(-r))];
    const n=arch?24:1;
    for(let j=0;j<n;j++){
      const x=arch?-r*Math.cos(j*Math.PI/n):-r,y=arch?-r*Math.cos((j+1)*Math.PI/n):r;
      b.face('void',[pt(x,0),pt(y,0),pt(y,head(y)),pt(x,head(x))]);
      path.push(pt(y,head(y)));
    }
    if(arch)roundRail(b,'paint',[...path,pt(r,0)],.022);
    else{
      frame(path[0],path[1]);
      frame(path[1],path[2]);
      frame(path[2],pt(r,0));
    }
    for(let j=1;j<17;j++){
      const v=(j/17-.5)*w;
      b.rod('gunmetal',pt(v,0,.039),pt(v,head(v),.039),.006,5);
    }
  };
  // st0367 resolves three low rectangular grilles just around the
  // forward corner and others on the port bay. st0368/0369 show
  // rounded heads on the flares further aft.
  for(const u of [.441,.582,.723])screen(12,u,.62,.251,false);
  for(const i of [8,10])screen(i,.49,.951,.255,false);
  for(const i of [3,5])screen(i,.51,.886,.414,true);
  for(const u of [.118,.28])screen(4,u,.908,.409,true);
}
