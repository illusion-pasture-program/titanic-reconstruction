import {Survey,mm,sweepRange} from './sceneAudit.js';
import {doorHardware,doorStyle,leafGeometry} from '../walk/doors.js';
import {doorPoint} from '../walk/doorStudy.js';
import {trim} from '../walk/joinery.js';

// Project the moving leaf in hinge coordinates. Exclude the barrels and
// hinge plates (deliberate bearing contacts). Stop mouldings are separate
// from the deep jambs. This check concerns the two full-depth uprights.
export function jambGaps(t,frame,mesh){
  const c=Math.cos(t.bearing),s=Math.sin(t.bearing);
  const jambs=frame.parts.filter(p=>p.kind==='box'&&p.args[4]>=.05&&p.args[5]>t.h*.8)
    .map(({args:[x,y,,w,d]})=>({
      x:(x-t.x)*c+(y-t.y)*s,y:t.sign*((y-t.y)*c-(x-t.x)*s),w,d
    }));
  const right=jambs.find(p=>p.x>t.span);
  const left=jambs.filter(p=>p.x<0);
  if(!right||!left.length)return null;
  let start=Infinity,end=-Infinity;
  for(const [k,{pos}] of mesh.groups){
    for(let i=0;i<pos.length;i+=3){
      const u=pos[i],v=pos[i+1]*t.sign;
      if(k==='brass'&&u<=.041&&pos[i+2]>=.10&&Math.abs(v)<=.012)continue;
      const x=u*t.span,[a,b]=sweepRange(x,v,t.travel);
      // Minimum X for the moving stile is at one of the end poses.
      // Limit each half of a rebated jamb to its actual depth.
      for(const p of left){
        const gap=X=>X-p.x-p.w/2;
        if(Math.abs(v-p.y)<=p.d/2)start=Math.min(start,gap(x));
        const y=x*Math.sin(t.travel)+v*Math.cos(t.travel);
        if(Math.abs(y-p.y)<=p.d/2)start=Math.min(start,gap(a));
      }
      end=Math.max(end,b);
    }
  }
  return {hinge:start,latch:right.x-right.w/2-end};
}

export function auditDoors({model,nav},leaves,check,detail=()=>true){
  const cache=new Map(),rows=[],counts=new Map();
  for(const t of leaves){
    const {key,woods,faces}=doorStyle(model,t);
    if(!cache.has(key)){
      const args=[woods[0],woods[1]];
      cache.set(key,{mesh:leafGeometry(args[0],t.sign,args[1],t.span,t.h,faces),
        hardware:doorHardware(...args,faces)});
    }
    const {mesh,hardware}=cache.get(key),frame=new Survey();
    trim(frame,model,t.o,t);
    const gaps=jambGaps(t,frame,mesh);
    const parent=t.d+'/'+t.id;
    const index=(counts.get(parent)??0)+1;
    counts.set(parent,index);
    const path=parent+'/door-'+index;
    const row={t,gaps,path};
    rows.push(row);
    const detailed=detail(t);
    if(detailed)check('geometry',path+'/jambs',!!gaps&&Math.min(gaps.hinge,gaps.latch)>=-.00001,
      gaps?{hingeMm:mm(gaps.hinge),latchMm:mm(gaps.latch)}:{reason:'Unrecognized frame'},!gaps);
    // Recheck both handles and the body through motion against the final
    // navigation obstacles, including fittings registered after doorStudy.
    let hit='';
    const steps=Math.ceil(t.span*t.travel/.015);
    for(let i=0;i<=steps&&!hit;i++){
      const f=i/steps,a=t.bearing+f*t.sign*t.travel;
      const [x,y]=doorPoint(t,f,t.span*hardware.u);
      for(const s of [-1,1]){
        const d=s*.081;
        hit=nav.blocked(x-d*Math.sin(a),y+d*Math.cos(a),t.low+t.h*hardware.v-.034,0,.033,.068);
        if(hit)break;
      }
      for(let j=1;j<=20&&!hit;j++){
        const p=doorPoint(t,f,t.span*j/20);
        hit=nav.blocked(...p,t.low,0,.023,t.h);
      }
    }
    row.hit=hit||null;
    if(detailed)check('use',path+'/swing',!hit,{steps,hit:row.hit});
  }
  return rows;
}
