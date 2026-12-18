import {mm,reachDistance,Survey} from './sceneAudit.js';
import {height} from '../walk/structure.js';
import {drawPool,poolFlights,stepGrip,depthMarks} from '../walk/pool.js';
import {shellBreadth} from '../ship/sidelights.js';

// Inspect the actual end caps of the swept rails. A bar behind the
// pillar can look connected along one camera ray and still miss it.
export function railJoints(tank,posts){
  const caps=['white','dark'].flatMap(key=>tank.find('face',key).filter(p=>p.pos.length===9));
  const missing=[];
  for(const [i,{args:[[x,y,z],,radius]}] of posts.entries()){
    for(const [level,key] of [[.31,'white'],[.615,'white'],[.94,'dark']]){
      for(const sign of [-1,1]){
        const points=new Map();
        for(const cap of caps){
          if(cap.key!==key||Math.abs(cap.lo[2]-z-level)>.06)continue;
          for(let k=0;k<cap.pos.length;k+=3){
            const [u,v,w]=cap.pos.slice(k,k+3);
            if((u-x)*sign>0&&Math.abs(u-x)<.08&&Math.abs(v-y)<.15)points.set([u,v,w].join(','),[u,v]);
          }
        }
        const ring=[...points.values()],r=key==='white'?radius:radius+.006;
        const offset=ring.reduce((s,[,v])=>s+v-y,0)/ring.length;
        if(ring.length<8||Math.abs(offset)>.0005||ring.some(([u,v])=>Math.hypot(u-x,v-y)>r+.0001))
          missing.push({post:i+1,level,side:sign>0?'fore':'aft'});
      }
    }
  }
  return missing;
}

export function surveyBath(model){
  const tank=new Survey(),base=new Survey();
  drawPool(tank,model,'F');
  drawPool(base,model,'G');
  return {tank,base};
}

export function auditBath({model:m,nav},check,{tank,base}=surveyBath(m)){
  const q=m.baths.pool,{a,b,lo,hi,bottom,rim}=q;
  const inspect=(name,ok,detail,category='geometry',review=false)=>
    check(category,'F/swimming/'+name,ok,detail,review);
  const close=(a,b)=>Math.abs(a-b)<.0001;
  const shell=base.find('face','steel').filter(t=>t.hi[2]-t.lo[2]>1);
  const plate=base.find('prism','steel')[0];
  const gaps=shell.map((p,i)=>{
    const next=shell[(i+1)%shell.length];
    return Math.hypot(...p.hi.map((v,j)=>Math.max(0,p.lo[j]-next.hi[j],next.lo[j]-v)));
  });
  inspect('tank/corners',gaps.length===4&&gaps.every(g=>g<.0001),{gapsMm:gaps.map(mm)});
  const offsets=shell.map(t=>Math.max(...[0,1].map(i=>Math.max(plate.lo[i]-t.lo[i],t.hi[i]-plate.hi[i]))));
  inspect('tank/plate',offsets.length===4&&offsets.every(v=>v<.0001),{overhangMm:offsets.map(mm)});
  const bearers=base.find('box','gunmetal');
  const clearance=Math.min(...bearers.map(p=>plate.lo[2]-height(m,'G',p.args[0],p.args[1])));
  inspect('tank/G',clearance>0&&bearers.length>1&&bearers.every(p=>
    close(p.lo[2],height(m,'G',p.args[0],p.args[1]))&&p.hi[2]>=plate.lo[2]),
    {supports:bearers.length,minClearMm:mm(clearance)});
  const hull=Math.min(...shell.flatMap(p=>[p.lo,p.hi].map(([x,y,z])=>shellBreadth(x,z)-Math.abs(y))));
  const casing=m.ship.cuts.find(t=>t.deck==='G'&&t.name==='Uptake 1');
  const free=casing.lo-Math.max(plate.hi[1],...shell.map(t=>t.hi[1]));
  inspect('tank/neighbours',hull>0&&free>0,{hullMm:mm(hull),uptakeMm:mm(free)});
  const room=m.houses.F.ids.get('f-swimming');
  for(const [name,c] of [['aft',room.aftReturn],['forward',room.poolReturn]]){
    const gap=Math.min(...room.sidelights.map(p=>Math.max(p.x-p.rx-c.b,c.a-p.x-p.rx)));
    const blocked=nav.reason(nav.at((c.a+c.b)/2,(c.lo+c.hi)/2,'F'));
    inspect(name+'/return',blocked==='F/swimming/return'&&gap>0&&Number.isFinite(gap),
      {nearestPortMm:mm(gap),obstruction:blocked});
  }
  const water=tank.find('face','bathWater'),gauge=tank.find('face','depthBoard')[0];
  const marks=depthMarks(q);
  inspect('water',water.length>0&&water.every(p=>close(p.lo[2],q.line)&&close(p.hi[2],q.line))&&
    q.line>bottom&&q.line<Math.min(...rim),{freeboardMm:rim.map(h=>mm(h-q.line))});
  inspect('gauge',!!gauge&&close(gauge.lo[2],bottom)&&close(gauge.hi[2],rim[1])&&marks.length===6&&
    marks.every((z,i)=>close(z,gauge.lo[2]+.3048*(i+1))),{marks:marks.length,sixAboveWaterMm:mm(marks.at(-1)-q.line)});
  const supports=tank.find('rod','brass').filter(p=>Math.abs(p.args[0][1]-lo)<.001);
  const loose=supports.filter(({args:[[x,,z]]})=>z>height(m,'F',x)+.09);
  inspect('grip/mounts',supports.length>0&&!loose.length,{unsupported:loose.length});
  const rails=tank.find('rod','white').filter(p=>p.hi[2]-p.lo[2]>.7);
  const barriers=nav.obstacles.filter(t=>t.id==='F/swimming/rail');
  const misses=rails.filter(({args:[[x,y]]})=>!barriers.some(w=>close(w.y,y)&&x>=w.x-.0001&&x<=w.x+w.dx+.0001));
  inspect('rail/collision',rails.length>0&&!misses.length,{uncoveredPosts:misses.length});
  const posts=tank.find('rod','paint').filter(p=>p.hi[2]-p.lo[2]>2);
  inspect('posts',posts.length===6&&posts.every(({args:[[x,y]]})=>nav.reason(nav.at(x,y,'F'))!==''),{count:posts.length});
  const missing=railJoints(tank,posts);
  inspect('rail/sockets',posts.length===6&&!missing.length,{ends:6*posts.length,missing});
  const path=stepGrip(q,poolFlights(q));
  // A mathematical centreline alone cannot support a hand. Check for
  // emitted tube sections on both sides of each station.
  const tube=tank.groups.get('china')?.pos??[];
  const stations=path.filter(p=>{
    const points=new Map();
    for(let i=0;i<tube.length;i+=3){
      const u=tube[i]-p[0],v=tube[i+1]-p[1],w=tube[i+2]-p[2];
      if(close(Math.hypot(u,v,w),.026))points.set([u,v,w].join(','),[u,v,w]);
    }
    return points.size>=8&&[0,1,2].every(i=>Math.abs([...points.values()].reduce((s,a)=>s+a[i],0))<.001);
  });
  inspect('grip/tube',stations.length===path.length,{found:stations.length,expected:path.length});
  for(const [index,end] of [a,b].entries()){
    const id=index?'forward':'aft',dir=index?-1:1,near=p=>Math.abs((p.lo[0]+p.hi[0])/2-end)<2;
    const treads=tank.find('box','dark').filter(p=>near(p)&&p.hi[0]-p.lo[0]>.12&&p.hi[1]-p.lo[1]>.5)
      .sort((p,r)=>r.hi[2]-p.hi[2]);
    const stringers=tank.parts.filter(p=>near(p)&&['dark','walnut'].includes(p.key)&&p.hi[2]-p.lo[2]>1);
    const toe=Math.min(...stringers.map(p=>p.lo[2]))-bottom;
    inspect(id+'/shoe',stringers.length>=2&&Math.abs(toe)<.001,{toeMm:mm(toe)});
    const strips=tank.find('box','brass').filter(near);
    const buried=strips.filter(p=>treads.some(t=>p.lo[0]>=t.lo[0]&&p.hi[0]<=t.hi[0]&&p.lo[2]>=t.lo[2]&&p.hi[2]<=t.hi[2]));
    inspect(id+'/tread-inlays',strips.length===2*treads.length&&!buried.length,{buried:buried.length});
    const top=[rim[index],...treads.map(p=>p.hi[2]),bottom];
    const rise=top.slice(1).map((z,i)=>top[i]-z);
    const clear=treads.map((p,i)=>i?dir*(p.args[0]-treads[i-1].args[0]):Math.abs(p.args[0]-end));
    inspect(id+'/rhythm',treads.length>2&&Math.min(...rise)>0&&Math.max(...rise)-Math.min(...rise)<.006&&
      Math.min(...clear)>0,{treads:treads.length,riseMm:rise.map(mm)});
    const going=Math.min(...clear);
    const depth=Math.min(...treads.map(p=>p.hi[0]-p.lo[0]));
    inspect(id+'/foot',Math.min(going,depth)>=.25,{minGoingMm:mm(going),boardMm:mm(depth),flatFootMm:250},'use',true);
    const returns=tank.find('rod','iron').filter(p=>near(p)&&p.hi[1]<lo&&p.hi[2]-p.lo[2]>.4)
      .map(p=>p.args.slice(0,2));
    const distances=treads.map(({args:[x,y],hi})=>{
      const shoulder=[x,y-.16,hi[2]+1.25];
      return Math.min(...[path,...returns].map(points=>reachDistance(shoulder,points)));
    });
    inspect(id+'/reach',distances.every(d=>d<=.70),{maxShoulderMm:mm(Math.max(...distances)),
      outside:treads.flatMap((_,i)=>distances[i]>.70?[i+1]:[])},'use',true);
    const landing=nav.reason(nav.at(end-dir*.38,lo+.44,'F'));
    inspect(id+'/approach',!landing,{obstruction:landing||null},'use');
  }
  for(const [name,y] of [['inboard',(hi+m.houses.F.ids.get('f-swimming').hi)/2],['outboard',lo-.52]]){
    const blocked=[];
    for(let i=0;i<=100;i++){
      const x=a-.38+(b-a+.76)*i/100;
      const hit=nav.reason(nav.at(x,y,'F'));
      if(hit)blocked.push(hit);
    }
    inspect(name+'/aisle',!blocked.length,{samples:101,blocked:[...new Set(blocked)]},'use');
  }
}
